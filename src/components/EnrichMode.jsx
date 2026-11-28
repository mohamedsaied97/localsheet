import { useState, useMemo } from 'react';
import {
  Sparkles,
  Play,
  Download,
  Plus,
  Trash2,
  Search,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import FileDropzone from './FileDropzone';
import { parseSpreadsheetFile, exportEnrichReport } from '../utils/excelParser';
import { runSmartEnrich } from '../utils/enrichEngine';
import { SAMPLE_ENRICH_DATA } from '../utils/sampleData';

const PAGE_SIZE = 50;

export default function EnrichMode() {
  const [fileA, setFileA] = useState(null);
  const [fileB, setFileB] = useState(null);
  const [matchPairs, setMatchPairs] = useState([{ colA: '', colB: '' }]);
  const [qtyColA, setQtyColA] = useState('');
  const [qtyColB, setQtyColB] = useState('');
  const [allowSplitMatch, setAllowSplitMatch] = useState(true);
  const [pullColsB, setPullColsB] = useState([]);
  const [dateColA, setDateColA] = useState('');
  const [dateColB, setDateColB] = useState('');
  const [requireDateOnOrAfter, setRequireDateOnOrAfter] = useState(true);

  const [output, setOutput] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const handleUpload = async (file, side) => {
    try {
      setError('');
      const parsed = await parseSpreadsheetFile(file);
      if (side === 'A') {
        setFileA(parsed);
      } else {
        setFileB(parsed);
        setPullColsB(parsed.headers[0] ? [parsed.headers[0]] : []);
      }
      setOutput(null);
    } catch {
      setError('Could not read the file. Make sure it is a valid .xlsx or .csv file.');
    }
  };

  const handleLoadSample = () => {
    setError('');
    const { fileA: sA, fileB: sB, suggestedMapping } = SAMPLE_ENRICH_DATA;
    setFileA(sA);
    setFileB(sB);
    setMatchPairs(suggestedMapping.matchPairs);
    setQtyColA(suggestedMapping.qtyColA);
    setQtyColB(suggestedMapping.qtyColB);
    setAllowSplitMatch(true);
    setPullColsB(suggestedMapping.pullColsB);
    setDateColA(suggestedMapping.dateColA);
    setDateColB(suggestedMapping.dateColB);
    setRequireDateOnOrAfter(true);

    const res = runSmartEnrich({
      rowsA: sA.rows,
      rowsB: sB.rows,
      ...suggestedMapping,
      allowSplitMatch: true,
      requireDateOnOrAfter: true,
    });
    setOutput(res);
    setStatusFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const handleRun = () => {
    if (!fileA || !fileB) return;
    const validPairs = matchPairs.filter((p) => p.colA && p.colB);
    if (validPairs.length === 0) {
      setError('Please map at least one matching key pair (e.g., Branch Code, Item Code).');
      return;
    }
    if (pullColsB.length === 0) {
      setError('Please select at least one column to pull from File B (e.g., Transaction No).');
      return;
    }
    setError('');
    const res = runSmartEnrich({
      rowsA: fileA.rows,
      rowsB: fileB.rows,
      matchPairs: validPairs,
      qtyColA,
      qtyColB,
      allowSplitMatch,
      pullColsB,
      dateColA,
      dateColB,
      requireDateOnOrAfter,
    });
    setOutput(res);
    setStatusFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const updatePair = (idx, field, value) => {
    setMatchPairs((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const togglePullCol = (col) => {
    setPullColsB((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const filteredRows = useMemo(() => {
    if (!output) return [];
    const q = searchQuery.trim().toLowerCase();
    return output.enrichedRows.filter((row) => {
      if (statusFilter !== 'All' && row._matchStatus !== statusFilter) return false;
      if (q) {
        const hit = Object.values(row).some((v) =>
          String(v ?? '').toLowerCase().includes(q)
        );
        if (!hit) return false;
      }
      return true;
    });
  }, [output, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const previewHeaders = useMemo(() => {
    if (!output) return [];
    return [...output.baseHeaders.slice(0, 5), ...output.pulledHeaders];
  }, [output]);

  const statusBadge = (status) => {
    if (status === 'Matched') return 'bg-emerald-100 text-emerald-800';
    if (status === 'Matched (Split)') return 'bg-indigo-100 text-indigo-800';
    return 'bg-rose-100 text-rose-800';
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Smart Match & Enrich</h2>
          <p className="text-sm text-slate-500">
            Link orders to WMS transactions using multi-column matching (supports 1-to-1 & split transactions).
          </p>
        </div>
        <button
          onClick={handleLoadSample}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          Load Sample Data
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Upload Zone */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FileDropzone
          label="Base File (e.g. Oracle Dispatch Orders)"
          badge="Base (A)"
          fileData={fileA}
          onFileSelect={(f) => handleUpload(f, 'A')}
          onUpdateData={(updated) => {
            setFileA(updated);
            setOutput(null);
          }}
          onClear={() => {
            setFileA(null);
            setOutput(null);
          }}
        />
        <FileDropzone
          label="Lookup File (e.g. WMS Transactions)"
          badge="Lookup (B)"
          fileData={fileB}
          onFileSelect={(f) => handleUpload(f, 'B')}
          onUpdateData={(updated) => {
            setFileB(updated);
            setPullColsB(updated.headers[0] ? [updated.headers[0]] : []);
            setOutput(null);
          }}
          onClear={() => {
            setFileB(null);
            setOutput(null);
          }}
        />
      </div>

      {/* Mapping Panel */}
      {fileA && fileB && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-5">
          {/* 1. Composite Match Keys */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
                  1. Match Keys (Branch, Item, etc.)
                </h3>
                <p className="text-xs text-slate-500">
                  Columns that must match identically between both files.
                </p>
              </div>
              <button
                onClick={() => setMatchPairs((prev) => [...prev, { colA: '', colB: '' }])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Key Column
              </button>
            </div>

            {matchPairs.map((pair, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-center">
                <select
                  value={pair.colA}
                  onChange={(e) => updatePair(idx, 'colA', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Base (A) key column...</option>
                  {fileA.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                <select
                  value={pair.colB}
                  onChange={(e) => updatePair(idx, 'colB', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Lookup (B) key column...</option>
                  {fileB.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                {matchPairs.length > 1 && (
                  <button
                    onClick={() => setMatchPairs((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* 2. Quantity Column (Supports Split Transactions) */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            <div>
              <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
                2. Quantity Column (Supports Split WMS Transactions)
              </h3>
              <p className="text-xs text-slate-500">
                Select Quantity here instead of Step 1 so the engine can combine split transactions (e.g., 25 + 15 = 40).
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={qtyColA}
                onChange={(e) => setQtyColA(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Base (A) Quantity column...</option>
                {fileA.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              <select
                value={qtyColB}
                onChange={(e) => setQtyColB(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Lookup (B) Quantity column...</option>
                {fileB.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            {qtyColA && qtyColB && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSplitMatch}
                  onChange={(e) => setAllowSplitMatch(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>Allow combining multiple WMS transactions when an order quantity is split</span>
              </label>
            )}
          </div>

          {/* 3. Columns to Pull from File B */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
              3. Columns to Add from Lookup (B)
            </h3>
            <div className="flex flex-wrap gap-2">
              {fileB.headers.map((col) => {
                const selected = pullColsB.includes(col);
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => togglePullCol(col)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center border ${
                        selected
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {selected && <Check className="w-2.5 h-2.5" />}
                    </span>
                    {col}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Optional Date Rule */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
              4. Smart Date Rule (Optional)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={dateColA}
                onChange={(e) => setDateColA(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Base (A) Plan Date (Optional)...</option>
                {fileA.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              <select
                value={dateColB}
                onChange={(e) => setDateColB(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Lookup (B) Transaction Date (Optional)...</option>
                {fileB.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            {dateColA && dateColB && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireDateOnOrAfter}
                  onChange={(e) => setRequireDateOnOrAfter(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>Only match transactions dated ON or AFTER the Plan Date (closest first)</span>
              </label>
            )}
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleRun}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Match & Assign Transactions
            </button>
          </div>
        </div>
      )}

      {/* Results Section */}
      {output && (
        <div className="space-y-4">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Total Base Orders', val: output.summary.totalBase, filter: 'All', color: 'text-slate-900' },
              { label: 'Exact Matched', val: output.summary.exactMatched, filter: 'Matched', color: 'text-emerald-600' },
              { label: 'Split Matched', val: output.summary.splitMatched, filter: 'Matched (Split)', color: 'text-indigo-600' },
              { label: 'Unmatched Orders', val: output.summary.unmatchedBase, filter: 'Unmatched', color: 'text-rose-600' },
              { label: 'Unused WMS Rows', val: output.summary.unusedLookup, filter: null, color: 'text-amber-600' },
            ].map((card) => (
              <button
                key={card.label}
                disabled={!card.filter}
                onClick={() => {
                  if (card.filter) {
                    setStatusFilter(card.filter);
                    setPage(1);
                  }
                }}
                className={`text-left p-4 rounded-xl border transition ${
                  card.filter ? 'cursor-pointer' : 'cursor-default'
                } ${
                  card.filter && statusFilter === card.filter
                    ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className={`text-2xl font-bold mt-1 ${card.color}`}>
                  {card.val.toLocaleString()}
                </p>
              </button>
            ))}
          </div>

          {/* Results Table */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search any value..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                onClick={() =>
                  exportEnrichReport({
                    output,
                    fileAName: fileA.fileName,
                    fileBName: fileB.fileName,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Enriched Excel
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    {previewHeaders.map((h) => (
                      <th
                        key={h}
                        className={`px-4 py-3 font-semibold whitespace-nowrap ${
                          output.pulledHeaders.includes(h) ? 'bg-indigo-50 text-indigo-800' : ''
                        }`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={previewHeaders.length + 1} className="px-4 py-8 text-center text-slate-400">
                        No records match your current filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge(
                              row._matchStatus
                            )}`}
                          >
                            {row._matchStatus}
                          </span>
                        </td>
                        {previewHeaders.map((h) => (
                          <td
                            key={h}
                            className={`px-4 py-3 whitespace-nowrap ${
                              output.pulledHeaders.includes(h)
                                ? 'bg-indigo-50/30 font-mono font-semibold text-indigo-900'
                                : 'text-slate-700'
                            }`}
                          >
                            {String(row[h] ?? '') || '—'}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing {filteredRows.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filteredRows.length)} of{' '}
                {filteredRows.length.toLocaleString()} records
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-medium">
                  Page {page} of {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}