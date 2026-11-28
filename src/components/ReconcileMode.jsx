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
} from 'lucide-react';
import FileDropzone from './FileDropzone';
import { parseSpreadsheetFile, exportReconcileReport } from '../utils/excelParser';
import { runReconciliation } from '../utils/reconcileEngine';
import { SAMPLE_RECONCILE_DATA } from '../utils/sampleData';

const PAGE_SIZE = 50;

export default function ReconcileMode() {
  const [fileA, setFileA] = useState(null);
  const [fileB, setFileB] = useState(null);
  const [keyColA, setKeyColA] = useState('');
  const [keyColB, setKeyColB] = useState('');
  const [comparePairs, setComparePairs] = useState([{ colA: '', colB: '' }]);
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
        setKeyColA(parsed.headers[0] || '');
      } else {
        setFileB(parsed);
        setKeyColB(parsed.headers[0] || '');
      }
      setOutput(null);
    } catch {
      setError('Could not read the file. Make sure it is a valid .xlsx or .csv file.');
    }
  };

  const handleLoadSample = () => {
    setError('');
    setFileA(SAMPLE_RECONCILE_DATA.fileA);
    setFileB(SAMPLE_RECONCILE_DATA.fileB);
    setKeyColA(SAMPLE_RECONCILE_DATA.suggestedMapping.keyColA);
    setKeyColB(SAMPLE_RECONCILE_DATA.suggestedMapping.keyColB);
    setComparePairs(SAMPLE_RECONCILE_DATA.suggestedMapping.comparePairs);

    const res = runReconciliation({
      rowsA: SAMPLE_RECONCILE_DATA.fileA.rows,
      rowsB: SAMPLE_RECONCILE_DATA.fileB.rows,
      ...SAMPLE_RECONCILE_DATA.suggestedMapping,
    });
    setOutput(res);
    setStatusFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const handleRun = () => {
    if (!fileA || !fileB) return;
    if (!keyColA || !keyColB) {
      setError('Please select a Key Column for both files.');
      return;
    }
    const validPairs = comparePairs.filter((p) => p.colA && p.colB);
    if (validPairs.length === 0) {
      setError('Please map at least one column pair to compare.');
      return;
    }
    setError('');
    const res = runReconciliation({
      rowsA: fileA.rows,
      rowsB: fileB.rows,
      keyColA,
      keyColB,
      comparePairs: validPairs,
    });
    setOutput(res);
    setStatusFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const updatePair = (idx, field, value) => {
    setComparePairs((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const filteredResults = useMemo(() => {
    if (!output) return [];
    const q = searchQuery.trim().toLowerCase();
    return output.results.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (q && !r.key.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [output, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const paginatedRows = filteredResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const badgeStyle = (status) => {
    switch (status) {
      case 'Matched':
        return 'bg-emerald-100 text-emerald-800';
      case 'Mismatch':
        return 'bg-amber-100 text-amber-800';
      case 'Only in A':
        return 'bg-rose-100 text-rose-800';
      case 'Only in B':
        return 'bg-sky-100 text-sky-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Reconcile & Diff</h2>
          <p className="text-sm text-slate-500">
            Compare two spreadsheets by any key column and audit discrepancies instantly.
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
          label="Source / Reference File"
          badge="File A"
          fileData={fileA}
          onFileSelect={(f) => handleUpload(f, 'A')}
          onUpdateData={(updated) => {
            setFileA(updated);
            setKeyColA(updated.headers[0] || '');
            setOutput(null);
          }}
          onClear={() => {
            setFileA(null);
            setOutput(null);
          }}
        />
        <FileDropzone
          label="Target / Actual File"
          badge="File B"
          fileData={fileB}
          onFileSelect={(f) => handleUpload(f, 'B')}
          onUpdateData={(updated) => {
            setFileB(updated);
            setKeyColB(updated.headers[0] || '');
            setOutput(null);
          }}
          onClear={() => {
            setFileB(null);
            setOutput(null);
          }}
        />
      </div>

      {/* Column Mapping Panel */}
      {fileA && fileB && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-5">
          <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
            Column Mapping
          </h3>

          {/* Key Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 bg-slate-50 rounded-lg border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Key Column in File A (Unique ID)
              </label>
              <select
                value={keyColA}
                onChange={(e) => setKeyColA(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select column --</option>
                {fileA.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Key Column in File B (Unique ID)
              </label>
              <select
                value={keyColB}
                onChange={(e) => setKeyColB(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select column --</option>
                {fileB.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Compare Pairs */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Columns to Compare (Values / Quantities / Status)
              </span>
              <button
                onClick={() => setComparePairs((prev) => [...prev, { colA: '', colB: '' }])}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Pair
              </button>
            </div>

            {comparePairs.map((pair, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-center">
                <select
                  value={pair.colA}
                  onChange={(e) => updatePair(idx, 'colA', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">File A column...</option>
                  {fileA.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                <select
                  value={pair.colB}
                  onChange={(e) => updatePair(idx, 'colB', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">File B column...</option>
                  {fileB.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                {comparePairs.length > 1 && (
                  <button
                    onClick={() =>
                      setComparePairs((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleRun}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Run Reconciliation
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
              { label: 'Total Keys', val: output.summary.total, filter: 'All', color: 'text-slate-800' },
              { label: 'Matched', val: output.summary.matched, filter: 'Matched', color: 'text-emerald-600' },
              { label: 'Mismatched', val: output.summary.mismatch, filter: 'Mismatch', color: 'text-amber-600' },
              { label: 'Only in A', val: output.summary.onlyInA, filter: 'Only in A', color: 'text-rose-600' },
              { label: 'Only in B', val: output.summary.onlyInB, filter: 'Only in B', color: 'text-sky-600' },
            ].map((card) => (
              <button
                key={card.label}
                onClick={() => {
                  setStatusFilter(card.filter);
                  setPage(1);
                }}
                className={`text-left p-4 rounded-xl border transition cursor-pointer ${
                  statusFilter === card.filter
                    ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className={`text-2xl font-bold mt-1 ${card.color}`}>
                  {card.val.toLocaleString()}
                </p>
              </button>
            ))}
          </div>

          {/* Duplicate Warning */}
          {(output.summary.duplicatesA > 0 || output.summary.duplicatesB > 0) && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Duplicate keys detected (File A: {output.summary.duplicatesA}, File B:{' '}
              {output.summary.duplicatesB}). First occurrence was used for comparison.
            </div>
          )}

          {/* Table Controls */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by Key ID..."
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
                  exportReconcileReport({
                    results: output.results,
                    summary: output.summary,
                    fileAName: fileA.fileName,
                    fileBName: fileB.fileName,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Excel Report
              </button>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Key ID</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Comparison Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                        No records match your current filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((row) => (
                      <tr key={row.key} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                          {row.key}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeStyle(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {row.diffs.map((d, idx) => (
                              <div
                                key={idx}
                                className={`text-xs px-2.5 py-1 rounded-md border ${
                                  d.isDiff
                                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <span className="font-semibold">{d.label}:</span>{' '}
                                <span>{d.valA}</span>
                                {d.isDiff && (
                                  <>
                                    <span className="mx-1 text-slate-400">→</span>
                                    <span className="font-semibold">{d.valB}</span>
                                    {d.numericDiff !== null && (
                                      <span className="ml-1.5 font-mono text-rose-600">
                                        ({d.numericDiff > 0 ? `+${d.numericDiff}` : d.numericDiff})
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing {filteredResults.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filteredResults.length)} of{' '}
                {filteredResults.length.toLocaleString()} records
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