import { Upload, FileSpreadsheet, X, SlidersHorizontal, Check } from 'lucide-react';
import { useRef, useState } from 'react';
import { buildParsedState } from '../utils/sheetCleaner';

export default function FileDropzone({
  label,
  badge,
  fileData,
  onFileSelect,
  onUpdateData,
  onClear,
}) {
  const inputRef = useRef(null);
  const [showConfig, setShowConfig] = useState(false);

  const handleFile = (file) => {
    if (!file) return;
    setShowConfig(false);
    onFileSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const meta = fileData?.smartMeta;
  const isCombined = meta?.sheetIdx === -1;
  const currentSheet = !isCombined ? meta?.sheets?.[meta.sheetIdx] : null;
  const availableTableCount = isCombined
    ? meta?.maxTablesAcrossSheets || 0
    : currentSheet?.tables?.length || 0;

  const applyChange = (overrides) => {
    if (!meta || !onUpdateData) return;
    const updated = buildParsedState({
      fileName: fileData.fileName,
      sheets: meta.sheets,
      sheetIdx: meta.sheetIdx,
      selectedTables: meta.selectedTables,
      headerRowIdx: meta.headerRowIdx,
      combineParentHeader: meta.combineParentHeader,
      ...overrides,
    });
    onUpdateData(updated);
  };

  const toggleTableIndex = (tIdx) => {
    if (!meta) return;
    let next;
    if (meta.selectedTables === 'auto') {
      next = [tIdx];
    } else {
      const exists = meta.selectedTables.includes(tIdx);
      if (exists) {
        // Keep at least 1 table selected
        next = meta.selectedTables.filter((i) => i !== tIdx);
        if (next.length === 0) next = 'auto';
      } else {
        next = [...meta.selectedTables, tIdx].sort((a, b) => a - b);
      }
    }
    applyChange({ selectedTables: next, headerRowIdx: null });
  };

  const selectAllTables = () => {
    if (availableTableCount <= 0) return;
    const all = Array.from({ length: availableTableCount }, (_, i) => i);
    applyChange({ selectedTables: all, headerRowIdx: null });
  };

  const isAllSelected =
    Array.isArray(meta?.selectedTables) &&
    availableTableCount > 0 &&
    meta.selectedTables.length === availableTableCount;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 text-xs font-semibold rounded bg-indigo-50 text-indigo-700">
            {badge}
          </span>
          <h3 className="font-semibold text-slate-800 text-sm">{label}</h3>
        </div>
        {fileData && (
          <div className="flex items-center gap-2">
            {meta && (
              <button
                onClick={() => setShowConfig((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                  showConfig
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
                title="Configure sheet, tables, and header row"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Clean / Setup
              </button>
            )}
            <button
              onClick={() => {
                setShowConfig(false);
                onClear();
              }}
              className="text-slate-400 hover:text-rose-600 transition cursor-pointer"
              title="Remove file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {!fileData ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-lg p-6 text-center cursor-pointer transition"
        >
          <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            Drop Excel / CSV here or click to browse
          </p>
          <p className="text-xs text-slate-400 mt-1">
            .xlsx, .xls, .csv — auto-appends sheets & cleans locally
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>
      ) : (
        <div className="flex items-center gap-3 bg-emerald-50/60 border border-emerald-200 rounded-lg p-3">
          <FileSpreadsheet className="w-8 h-8 text-emerald-600 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 truncate">{fileData.fileName}</p>
            <p className="text-xs text-slate-600">
              {fileData.rowCount.toLocaleString()} rows • {fileData.headers.length} columns
              {meta && (
                <span className="text-emerald-700 font-medium"> • {fileData.sheetName}</span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Mini Power Query Panel */}
      {showConfig && meta && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            {/* Left: Sheet Selector + Append All */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                Sheet ({meta.sheets.length})
              </label>
              <select
                value={meta.sheetIdx}
                onChange={(e) => {
                  const nextSheetIdx = Number(e.target.value);
                  if (nextSheetIdx === -1) {
                    applyChange({ sheetIdx: -1, selectedTables: 'auto', headerRowIdx: null });
                  } else {
                    const nextDefaultTable = meta.sheets[nextSheetIdx]?.defaultTableIdx ?? 0;
                    applyChange({
                      sheetIdx: nextSheetIdx,
                      selectedTables: [nextDefaultTable],
                      headerRowIdx: null,
                    });
                  }
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
              >
                {meta.sheets.length > 1 && (
                  <option value={-1}>
                    ✨ Append All Sheets ({meta.sheets.length} stacked)
                  </option>
                )}
                {meta.sheets.map((s, idx) => (
                  <option key={s.name} value={idx}>
                    {s.name} ({s.tables.length} {s.tables.length === 1 ? 'table' : 'tables'})
                  </option>
                ))}
              </select>
            </div>

            {/* Right: Multi-Table Selector (Customize freely) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-600">
                  Tables to Include ({availableTableCount} detected)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyChange({ selectedTables: 'auto', headerRowIdx: null })}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      meta.selectedTables === 'auto'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    Auto
                  </button>
                  {availableTableCount > 1 && (
                    <button
                      type="button"
                      onClick={selectAllTables}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        isAllSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                      }`}
                    >
                      All
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 p-2 bg-white border border-slate-300 rounded max-h-24 overflow-y-auto">
                {availableTableCount === 0 ? (
                  <span className="text-slate-400">No tables found</span>
                ) : (
                  Array.from({ length: availableTableCount }).map((_, idx) => {
                    const isChecked =
                      Array.isArray(meta.selectedTables) && meta.selectedTables.includes(idx);
                    const labelText = isCombined
                      ? `Table ${idx + 1}`
                      : currentSheet?.tables[idx]?.shortLabel || `Table ${idx + 1}`;

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleTableIndex(idx)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium transition cursor-pointer ${
                          isChecked
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`w-3 h-3 rounded-sm flex items-center justify-center border ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isChecked && <Check className="w-2.5 h-2.5" />}
                        </span>
                        {labelText}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Combine 2-row merged headers option */}
          <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={meta.combineParentHeader}
              onChange={(e) => applyChange({ combineParentHeader: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Combine row above with header (for 2-row merged headers)</span>
          </label>

          {/* Clickable Row Preview to pick Header Row */}
          <div>
            <p className="font-semibold text-slate-600 mb-1.5">
              Click any row below to set it as the Header Row
              {isCombined ? ' (applies to all sheets)' : ''}:
            </p>
            <div className="max-h-44 overflow-auto border border-slate-200 rounded bg-white">
              <table className="w-full text-left border-collapse">
                <tbody>
                  {meta.previewRows.map((row, rIdx) => {
                    const isHeader = rIdx === meta.headerRowIdx;
                    return (
                      <tr
                        key={rIdx}
                        onClick={() => applyChange({ headerRowIdx: rIdx })}
                        className={`cursor-pointer border-b border-slate-100 transition ${
                          isHeader
                            ? 'bg-indigo-100/80 font-semibold text-indigo-900'
                            : rIdx < meta.headerRowIdx
                            ? 'bg-slate-50 text-slate-400 line-through'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <td className="px-2 py-1 border-r border-slate-200 whitespace-nowrap w-14">
                          {isHeader ? (
                            <span className="inline-flex items-center gap-0.5 text-indigo-700">
                              <Check className="w-3 h-3" /> Hdr
                            </span>
                          ) : (
                            `R${rIdx + 1}`
                          )}
                        </td>
                        {row.slice(0, 6).map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-2 py-1 border-r border-slate-100 truncate max-w-[110px]"
                          >
                            {String(cell ?? '') || '—'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}