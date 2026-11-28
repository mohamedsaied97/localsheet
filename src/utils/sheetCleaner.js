import * as XLSX from 'xlsx';

// Helper: Convert 0-based column index to Excel column letter (0 -> A, 25 -> Z, 26 -> AA)
function colToLetter(colIdx) {
  let letter = '';
  let n = colIdx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

const isNonEmpty = (cell) =>
  cell !== null && cell !== undefined && String(cell).trim() !== '';

// 1. Unmerge cells so merged headers/values don't turn into empty cells
function unmergeGrid(grid, merges = []) {
  const copy = grid.map((row) => (Array.isArray(row) ? [...row] : []));

  for (const merge of merges) {
    const { s, e } = merge;
    const val = copy[s.r]?.[s.c] ?? '';
    for (let r = s.r; r <= e.r; r++) {
      if (!copy[r]) copy[r] = [];
      for (let c = s.c; c <= e.c; c++) {
        if (!isNonEmpty(copy[r][c])) {
          copy[r][c] = val;
        }
      }
    }
  }
  return copy;
}

// 2. Recursive 2D Table Detector (splits by empty rows AND empty columns in any direction)
function splitRegion2D(grid, rStart, rEnd, cStart, cEnd, depth = 0) {
  if (rStart > rEnd || cStart > cEnd || depth > 8) return [];

  // Trim empty outer rows & columns of this region first
  let minR = rEnd + 1;
  let maxR = rStart - 1;
  let minC = cEnd + 1;
  let maxC = cStart - 1;

  for (let r = rStart; r <= rEnd; r++) {
    const row = grid[r];
    if (!row) continue;
    for (let c = cStart; c <= Math.min(cEnd, row.length - 1); c++) {
      if (isNonEmpty(row[c])) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  if (minR > maxR || minC > maxC) return [];

  // A. Try splitting vertically by completely empty rows inside [minR..maxR, minC..maxC]
  const rowBands = [];
  let bandStart = -1;
  for (let r = minR; r <= maxR; r++) {
    const row = grid[r] || [];
    let hasContent = false;
    for (let c = minC; c <= Math.min(maxC, row.length - 1); c++) {
      if (isNonEmpty(row[c])) {
        hasContent = true;
        break;
      }
    }
    if (hasContent) {
      if (bandStart === -1) bandStart = r;
    } else if (bandStart !== -1) {
      rowBands.push([bandStart, r - 1]);
      bandStart = -1;
    }
  }
  if (bandStart !== -1) rowBands.push([bandStart, maxR]);

  if (rowBands.length > 1) {
    return rowBands.flatMap(([rs, re]) =>
      splitRegion2D(grid, rs, re, minC, maxC, depth + 1)
    );
  }

  // B. Try splitting horizontally by completely empty columns inside [minR..maxR, minC..maxC]
  const colBands = [];
  let colStart = -1;
  for (let c = minC; c <= maxC; c++) {
    let hasContent = false;
    for (let r = minR; r <= maxR; r++) {
      if (isNonEmpty(grid[r]?.[c])) {
        hasContent = true;
        break;
      }
    }
    if (hasContent) {
      if (colStart === -1) colStart = c;
    } else if (colStart !== -1) {
      colBands.push([colStart, c - 1]);
      colStart = -1;
    }
  }
  if (colStart !== -1) colBands.push([colStart, maxC]);

  if (colBands.length > 1) {
    return colBands.flatMap(([cs, ce]) =>
      splitRegion2D(grid, minR, maxR, cs, ce, depth + 1)
    );
  }

  // Base case: single indivisible 2D table block
  return [{ minR, maxR, minC, maxC }];
}

function detectTablesInGrid(grid) {
  if (!grid || grid.length === 0) return [];

  let maxCols = 0;
  for (const row of grid) {
    if (row && row.length > maxCols) maxCols = row.length;
  }
  if (maxCols === 0) return [];

  const blocks = splitRegion2D(grid, 0, grid.length - 1, 0, maxCols - 1);

  // Sort tables top-to-bottom, then left-to-right
  blocks.sort((a, b) => (a.minR !== b.minR ? a.minR - b.minR : a.minC - b.minC));

  return blocks.map((blk, idx) => {
    const trimmedGrid = [];
    for (let r = blk.minR; r <= blk.maxR; r++) {
      const row = grid[r] || [];
      const sliced = [];
      for (let c = blk.minC; c <= blk.maxC; c++) {
        sliced.push(row[c] ?? '');
      }
      trimmedGrid.push(sliced);
    }

    const rowCount = blk.maxR - blk.minR + 1;
    const colCount = blk.maxC - blk.minC + 1;
    const rangeRef = `${colToLetter(blk.minC)}${blk.minR + 1}:${colToLetter(blk.maxC)}${blk.maxR + 1}`;

    return {
      index: idx,
      shortLabel: `T${idx + 1} (${rangeRef})`,
      label: `Table ${idx + 1} (${rangeRef}, ${rowCount}×${colCount})`,
      rowCount,
      colCount,
      score: rowCount * colCount,
      grid: trimmedGrid,
    };
  });
}

// 3. Auto-detect the most likely header row within the first 15 rows of a table
function detectHeaderRowIndex(tableGrid) {
  const scanLimit = Math.min(15, tableGrid.length);
  let bestIdx = 0;
  let bestScore = -1;

  for (let r = 0; r < scanLimit; r++) {
    const row = tableGrid[r] || [];
    const uniqueTexts = new Set();
    const uniqueAll = new Set();

    for (const cell of row) {
      const str = String(cell ?? '').trim();
      if (!str) continue;
      uniqueAll.add(str.toLowerCase());
      if (Number.isNaN(Number(str.replace(/,/g, '')))) {
        uniqueTexts.add(str.toLowerCase());
      }
    }

    // Ignore merged title banners (only 1 unique value across the row)
    if (uniqueAll.size <= 1) continue;

    const score = uniqueTexts.size * 3 + uniqueAll.size;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = r;
    }
  }
  return bestIdx;
}

// 4. Build clean headers and JSON rows from a table grid
export function extractTableData(tableGrid, headerRowIdx = 0, combineParentHeader = false) {
  if (!tableGrid || tableGrid.length === 0) {
    return { headers: [], rows: [], rowCount: 0 };
  }

  const headerRow = tableGrid[headerRowIdx] || [];
  const parentRow =
    combineParentHeader && headerRowIdx > 0 ? tableGrid[headerRowIdx - 1] || [] : null;
  const colCount = Math.max(
    headerRow.length,
    ...tableGrid.slice(headerRowIdx + 1, headerRowIdx + 10).map((r) => r.length)
  );

  const usedNames = new Map();
  const headers = [];

  for (let c = 0; c < colCount; c++) {
    const mainVal = String(headerRow[c] ?? '').trim();
    const parentVal = parentRow ? String(parentRow[c] ?? '').trim() : '';

    let name = '';
    if (parentVal && mainVal && parentVal.toLowerCase() !== mainVal.toLowerCase()) {
      name = `${parentVal} - ${mainVal}`;
    } else {
      name = mainVal || parentVal || `Column_${c + 1}`;
    }

    const count = usedNames.get(name) || 0;
    usedNames.set(name, count + 1);
    headers.push(count === 0 ? name : `${name} (${count + 1})`);
  }

  const rows = [];
  for (let r = headerRowIdx + 1; r < tableGrid.length; r++) {
    const rawRow = tableGrid[r] || [];
    const obj = {};
    let hasAnyValue = false;

    for (let c = 0; c < headers.length; c++) {
      const val = rawRow[c] ?? '';
      if (isNonEmpty(val)) hasAnyValue = true;
      obj[headers[c]] = val;
    }

    if (hasAnyValue) rows.push(obj);
  }

  return { headers, rows, rowCount: rows.length };
}

// 5. Parse all sheets in a workbook (auto-combines all sheets if > 1 sheet)
export async function parseSmartSpreadsheet(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const sheets = workbook.SheetNames.map((name) => {
    const ws = workbook.Sheets[name];
    const rawGrid = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const cleanGrid = unmergeGrid(rawGrid, ws['!merges'] || []);
    const tables = detectTablesInGrid(cleanGrid);

    let bestTableIdx = 0;
    let maxScore = -1;
    tables.forEach((t, idx) => {
      if (t.score > maxScore) {
        maxScore = t.score;
        bestTableIdx = idx;
      }
    });

    return {
      name,
      tables,
      defaultTableIdx: bestTableIdx,
    };
  });

  const hasMultipleSheets = sheets.length > 1;

  return buildParsedState({
    fileName: file.name,
    sheets,
    sheetIdx: hasMultipleSheets ? -1 : 0,
    selectedTables: hasMultipleSheets ? 'auto' : [sheets[0]?.defaultTableIdx ?? 0],
  });
}

// 6. Rebuild parsed state supporting multi-sheet append AND multi-table selection
export function buildParsedState({
  fileName,
  sheets,
  sheetIdx = 0,
  selectedTables = 'auto',
  headerRowIdx = null,
  combineParentHeader = false,
}) {
  const maxTablesAcrossSheets = Math.max(0, ...sheets.map((s) => s.tables.length));
  const targetSheets = sheetIdx === -1 ? sheets : [sheets[sheetIdx] || sheets[0]].filter(Boolean);
  const isMultiSheet = sheetIdx === -1;
  const isMultiTable = Array.isArray(selectedTables) && selectedTables.length > 1;

  const headerSet = new Set();
  if (isMultiSheet) headerSet.add('_Source_Sheet');
  if (isMultiTable) headerSet.add('_Source_Table');

  const combinedRows = [];
  let previewRows = [];
  let resolvedFirstHeaderIdx = 0;

  for (const sheet of targetSheets) {
    let indicesToUse = [];
    if (selectedTables === 'auto') {
      if (sheet.tables.length > 0) {
        indicesToUse = [sheet.defaultTableIdx ?? 0];
      }
    } else if (Array.isArray(selectedTables)) {
      indicesToUse = selectedTables.filter((idx) => idx >= 0 && idx < sheet.tables.length);
    }

    for (const tIdx of indicesToUse) {
      const table = sheet.tables[tIdx];
      if (!table) continue;

      const hIdx =
        headerRowIdx !== null
          ? Math.min(headerRowIdx, Math.max(0, table.grid.length - 1))
          : detectHeaderRowIndex(table.grid);

      if (previewRows.length === 0) {
        previewRows = table.grid.slice(0, 15);
        resolvedFirstHeaderIdx = hIdx;
      }

      const { headers, rows } = extractTableData(table.grid, hIdx, combineParentHeader);
      headers.forEach((h) => headerSet.add(h));

      for (const row of rows) {
        const enriched = {};
        if (isMultiSheet) enriched._Source_Sheet = sheet.name;
        if (isMultiTable) enriched._Source_Table = `Table ${tIdx + 1}`;
        combinedRows.push({ ...enriched, ...row });
      }
    }
  }

  const finalHeaders = Array.from(headerSet);
  const normalizedRows = combinedRows.map((r) => {
    const obj = {};
    for (const h of finalHeaders) {
      obj[h] = r[h] ?? '';
    }
    return obj;
  });

  const tableSummary =
    selectedTables === 'auto'
      ? 'Main Table'
      : selectedTables.map((i) => `T${i + 1}`).join('+');

  const sheetLabel = isMultiSheet
    ? `All ${sheets.length} Sheets (${tableSummary})`
    : `${targetSheets[0]?.name || 'Sheet1'} (${tableSummary})`;

  return {
    fileName,
    sheetName: sheetLabel,
    headers: finalHeaders,
    rows: normalizedRows,
    rowCount: normalizedRows.length,
    smartMeta: {
      sheets,
      sheetIdx,
      selectedTables,
      maxTablesAcrossSheets,
      headerRowIdx: resolvedFirstHeaderIdx,
      combineParentHeader,
      previewRows,
    },
  };
}