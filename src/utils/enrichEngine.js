import { parseDateValue } from './traceEngine';

const normalizePart = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  if (str === '') return '';
  const num = Number(str.replace(/,/g, ''));
  if (Number.isFinite(num)) return String(num);
  return str.toLowerCase();
};

const toNumber = (val) => {
  if (val === null || val === undefined || val === '') return NaN;
  return Number(String(val).replace(/,/g, '').trim());
};

const buildCompositeKey = (row, cols) => cols.map((c) => normalizePart(row[c])).join('||');

// Find a subset of unused candidates whose quantities sum exactly to targetQty
function findExactSumSubset(candidates, targetQty, maxDepth = 5) {
  const EPS = 0.0001;
  // Limit search pool for performance while prioritizing earliest transactions
  const pool = candidates.filter((c) => !c.used && c.qty > 0 && c.qty <= targetQty + EPS).slice(0, 25);
  if (pool.length < 2) return null;

  let result = null;

  function dfs(startIdx, remaining, chosen) {
    if (result) return;
    if (Math.abs(remaining) <= EPS && chosen.length >= 2) {
      result = [...chosen];
      return;
    }
    if (remaining < -EPS || chosen.length >= maxDepth) return;

    for (let i = startIdx; i < pool.length; i++) {
      const item = pool[i];
      if (item.qty > remaining + EPS) continue;
      chosen.push(item);
      dfs(i + 1, remaining - item.qty, chosen);
      chosen.pop();
      if (result) return;
    }
  }

  dfs(0, targetQty, []);
  return result;
}

export function runSmartEnrich({
  rowsA,
  rowsB,
  matchPairs, // [{ colA, colB }] - e.g. Branch & Item
  pullColsB, // ['WMS_Tx_No', ...]
  qtyColA = '',
  qtyColB = '',
  allowSplitMatch = true,
  dateColA = '',
  dateColB = '',
  requireDateOnOrAfter = true,
}) {
  const colsA = matchPairs.map((p) => p.colA);
  const colsB = matchPairs.map((p) => p.colB);
  const useQty = Boolean(qtyColA && qtyColB);
  const useDates = Boolean(dateColA && dateColB);
  const EPS = 0.0001;

  // 1. Group File B (Lookup / WMS) into buckets by composite key
  const bucketsB = new Map();
  const indexedB = rowsB.map((row, idx) => ({
    idx,
    row,
    used: false,
    qty: useQty ? toNumber(row[qtyColB]) : NaN,
    dateTs: useDates ? parseDateValue(row[dateColB]).timestamp : 0,
  }));

  for (const item of indexedB) {
    const key = buildCompositeKey(item.row, colsB);
    if (!key.replace(/\|/g, '')) continue;
    if (!bucketsB.has(key)) bucketsB.set(key, []);
    bucketsB.get(key).push(item);
  }

  if (useDates) {
    for (const list of bucketsB.values()) {
      list.sort((a, b) => a.dateTs - b.dateTs || a.idx - b.idx);
    }
  }

  // 2. Prepare File A (Base / Oracle)
  const indexedA = rowsA.map((row, idx) => ({
    idx,
    row,
    qty: useQty ? toNumber(row[qtyColA]) : NaN,
    dateTs: useDates ? parseDateValue(row[dateColA]).timestamp : 0,
  }));

  const processingOrderA = useDates
    ? [...indexedA].sort((a, b) => a.dateTs - b.dateTs || a.idx - b.idx)
    : indexedA;

  const isDateEligible = (itemA, itemB) => {
    if (!useDates || !requireDateOnOrAfter || itemA.dateTs <= 0) return true;
    return itemB.dateTs === 0 || itemB.dateTs >= itemA.dateTs;
  };

  const matchedMap = new Map(); // idxA -> { type: 'Matched' | 'Matched (Split)', items: [] }
  let exactMatchedCount = 0;
  let splitMatchedCount = 0;

  // PASS 1: Exact 1-to-1 Match (same key + exact same qty if qty is enabled)
  for (const itemA of processingOrderA) {
    const key = buildCompositeKey(itemA.row, colsA);
    const candidates = bucketsB.get(key);
    if (!candidates || candidates.length === 0) continue;

    const chosen = candidates.find((c) => {
      if (c.used) return false;
      if (!isDateEligible(itemA, c)) return false;
      if (useQty) {
        if (!Number.isFinite(itemA.qty) || !Number.isFinite(c.qty)) return false;
        return Math.abs(c.qty - itemA.qty) <= EPS;
      }
      return true;
    });

    if (chosen) {
      chosen.used = true;
      matchedMap.set(itemA.idx, { type: 'Matched', items: [chosen] });
      exactMatchedCount++;
    }
  }

  // PASS 2: Split Match (1-to-Many: multiple WMS transactions summing to Oracle Order Qty)
  if (useQty && allowSplitMatch) {
    for (const itemA of processingOrderA) {
      if (matchedMap.has(itemA.idx)) continue;
      if (!Number.isFinite(itemA.qty) || itemA.qty <= 0) continue;

      const key = buildCompositeKey(itemA.row, colsA);
      const candidates = bucketsB.get(key);
      if (!candidates || candidates.length < 2) continue;

      const eligible = candidates.filter((c) => !c.used && isDateEligible(itemA, c));
      const subset = findExactSumSubset(eligible, itemA.qty);

      if (subset) {
        subset.forEach((c) => {
          c.used = true;
        });
        matchedMap.set(itemA.idx, { type: 'Matched (Split)', items: subset });
        splitMatchedCount++;
      }
    }
  }

  // 3. Build output rows in File A's original order
  const baseHeaders = rowsA.length > 0 ? Object.keys(rowsA[0]) : [];
  const baseHeaderSet = new Set(baseHeaders);
  const pulledHeaderMap = pullColsB.map((col) => ({
    src: col,
    dest: baseHeaderSet.has(col) ? `${col} (WMS)` : col,
  }));

  const enrichedRows = indexedA.map((itemA) => {
    const matchInfo = matchedMap.get(itemA.idx);
    const pulled = {};

    for (const { src, dest } of pulledHeaderMap) {
      if (!matchInfo) {
        pulled[dest] = '';
      } else if (matchInfo.items.length === 1) {
        pulled[dest] = matchInfo.items[0].row[src] ?? '';
      } else {
        // Join multiple split values cleanly (e.g. "TX-90041, TX-90042")
        pulled[dest] = matchInfo.items
          .map((m) => String(m.row[src] ?? '').trim())
          .filter(Boolean)
          .join(', ');
      }
    }

    return {
      _matchStatus: matchInfo ? matchInfo.type : 'Unmatched',
      _txCount: matchInfo ? matchInfo.items.length : 0,
      ...itemA.row,
      ...pulled,
    };
  });

  const unusedLookupRows = indexedB.filter((b) => !b.used).map((b) => b.row);
  const totalMatched = exactMatchedCount + splitMatchedCount;

  return {
    enrichedRows,
    unusedLookupRows,
    pulledHeaders: pulledHeaderMap.map((p) => p.dest),
    baseHeaders,
    summary: {
      totalBase: rowsA.length,
      matched: totalMatched,
      exactMatched: exactMatchedCount,
      splitMatched: splitMatchedCount,
      unmatchedBase: rowsA.length - totalMatched,
      totalLookup: rowsB.length,
      usedLookup: rowsB.length - unusedLookupRows.length,
      unusedLookup: unusedLookupRows.length,
    },
  };
}