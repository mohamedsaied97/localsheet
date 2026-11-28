const normalizeKey = (val, caseSensitive = false) => {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  return caseSensitive ? str : str.toLowerCase();
};

const normalizeValue = (val) => {
  if (val === null || val === undefined) return '';
  return String(val).trim();
};

const tryParseNumber = (val) => {
  if (val === '' || val === null || val === undefined) return null;
  const cleaned = String(val).replace(/,/g, '').trim();
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

export function runReconciliation({
  rowsA,
  rowsB,
  keyColA,
  keyColB,
  comparePairs,
  caseSensitiveKeys = false,
}) {
  const mapA = new Map();
  const mapB = new Map();
  let duplicatesA = 0;
  let duplicatesB = 0;

  for (const row of rowsA) {
    const rawKey = row[keyColA];
    const normKey = normalizeKey(rawKey, caseSensitiveKeys);
    if (!normKey) continue;
    if (mapA.has(normKey)) {
      duplicatesA++;
    } else {
      mapA.set(normKey, { rawKey: String(rawKey).trim(), row });
    }
  }

  for (const row of rowsB) {
    const rawKey = row[keyColB];
    const normKey = normalizeKey(rawKey, caseSensitiveKeys);
    if (!normKey) continue;
    if (mapB.has(normKey)) {
      duplicatesB++;
    } else {
      mapB.set(normKey, { rawKey: String(rawKey).trim(), row });
    }
  }

  const results = [];
  const summary = {
    total: 0,
    matched: 0,
    mismatch: 0,
    onlyInA: 0,
    onlyInB: 0,
    duplicatesA,
    duplicatesB,
  };

  for (const [normKey, entryA] of mapA.entries()) {
    const entryB = mapB.get(normKey);

    if (!entryB) {
      summary.onlyInA++;
      results.push({
        key: entryA.rawKey,
        status: 'Only in A',
        diffs: comparePairs.map((p) => ({
          label: p.colA === p.colB ? p.colA : `${p.colA} ↔ ${p.colB}`,
          valA: normalizeValue(entryA.row[p.colA]),
          valB: '—',
          isDiff: true,
          numericDiff: null,
        })),
      });
      continue;
    }

    const diffs = [];
    let hasMismatch = false;

    for (const pair of comparePairs) {
      const valA = normalizeValue(entryA.row[pair.colA]);
      const valB = normalizeValue(entryB.row[pair.colB]);
      const numA = tryParseNumber(valA);
      const numB = tryParseNumber(valB);

      let isDiff = false;
      let numericDiff = null;

      if (numA !== null && numB !== null) {
        numericDiff = Number((numA - numB).toFixed(4));
        isDiff = numericDiff !== 0;
      } else {
        isDiff = valA.toLowerCase() !== valB.toLowerCase();
      }

      if (isDiff) hasMismatch = true;

      diffs.push({
        label: pair.colA === pair.colB ? pair.colA : `${pair.colA} ↔ ${pair.colB}`,
        valA,
        valB,
        isDiff,
        numericDiff,
      });
    }

    if (hasMismatch) {
      summary.mismatch++;
      results.push({ key: entryA.rawKey, status: 'Mismatch', diffs });
    } else {
      summary.matched++;
      results.push({ key: entryA.rawKey, status: 'Matched', diffs });
    }
  }

  for (const [normKey, entryB] of mapB.entries()) {
    if (!mapA.has(normKey)) {
      summary.onlyInB++;
      results.push({
        key: entryB.rawKey,
        status: 'Only in B',
        diffs: comparePairs.map((p) => ({
          label: p.colA === p.colB ? p.colA : `${p.colA} ↔ ${p.colB}`,
          valA: '—',
          valB: normalizeValue(entryB.row[p.colB]),
          isDiff: true,
          numericDiff: null,
        })),
      });
    }
  }

  summary.total = results.length;
  return { results, summary };
}