import { useState, useMemo } from 'react';
import {
  Sparkles,
  Play,
  Download,
  Search,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Activity,
} from 'lucide-react';
import FileDropzone from './FileDropzone';
import { parseSpreadsheetFile, exportTraceReport } from '../utils/excelParser';
import { runEntityTrace } from '../utils/traceEngine';
import { SAMPLE_TRACE_DATA } from '../utils/sampleData';

const PAGE_SIZE = 50;

export default function TraceMode() {
  const [fileData, setFileData] = useState(null);
  const [entityCol, setEntityCol] = useState('');
  const [dateCol, setDateCol] = useState('');
  const [statusCol, setStatusCol] = useState('');
  const [locationCol, setLocationCol] = useState('');
  const [notesCol, setNotesCol] = useState('');

  const [output, setOutput] = useState(null);
  const [selectedEntityId, setSelectedEntityId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const handleUpload = async (file) => {
    try {
      setError('');
      const parsed = await parseSpreadsheetFile(file);
      setFileData(parsed);
      setEntityCol(parsed.headers[0] || '');
      setDateCol(parsed.headers[1] || '');
      setStatusCol(parsed.headers[2] || '');
      setLocationCol('');
      setNotesCol('');
      setOutput(null);
      setSelectedEntityId(null);
    } catch {
      setError('Could not read the file. Make sure it is a valid .xlsx or .csv file.');
    }
  };

  const handleLoadSample = () => {
    setError('');
    const { file, suggestedMapping } = SAMPLE_TRACE_DATA;
    setFileData(file);
    setEntityCol(suggestedMapping.entityCol);
    setDateCol(suggestedMapping.dateCol);
    setStatusCol(suggestedMapping.statusCol);
    setLocationCol(suggestedMapping.locationCol);
    setNotesCol(suggestedMapping.notesCol);

    const res = runEntityTrace({
      rows: file.rows,
      ...suggestedMapping,
    });
    setOutput(res);
    setSelectedEntityId(res.entities[0]?.entityId || null);
    setStatusFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const handleRun = () => {
    if (!fileData) return;
    if (!entityCol || !dateCol || !statusCol) {
      setError('Please select Entity ID, Date/Time, and Status/Action columns.');
      return;
    }
    setError('');
    const res = runEntityTrace({
      rows: fileData.rows,
      entityCol,
      dateCol,
      statusCol,
      locationCol,
      notesCol,
    });
    setOutput(res);
    setSelectedEntityId(res.entities[0]?.entityId || null);
    setStatusFilter('All');
    setSearchQuery('');
    setPage(1);
  };

  const filteredEntities = useMemo(() => {
    if (!output) return [];
    const q = searchQuery.trim().toLowerCase();
    return output.entities.filter((e) => {
      if (statusFilter !== 'All' && e.latestStatus !== statusFilter) return false;
      if (
        q &&
        !e.entityId.toLowerCase().includes(q) &&
        !e.latestLocation.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [output, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredEntities.length / PAGE_SIZE));
  const paginatedEntities = filteredEntities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const selectedEntity = useMemo(() => {
    if (!output || !selectedEntityId) return null;
    return output.entities.find((e) => e.entityId === selectedEntityId) || null;
  }, [output, selectedEntityId]);

  const uniqueStatuses = useMemo(() => {
    if (!output) return [];
    return Object.entries(output.summary.statusBreakdown).sort((a, b) => b[1] - a[1]);
  }, [output]);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Entity Trace & Timeline</h2>
          <p className="text-sm text-slate-500">
            Track the full chronological lifecycle and latest status of any item from a single log file.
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
      <FileDropzone
        label="Event / Movement Log File"
        badge="Single File"
        fileData={fileData}
        onFileSelect={handleUpload}
        onUpdateData={(updated) => {
          setFileData(updated);
          setEntityCol(updated.headers[0] || '');
          setDateCol(updated.headers[1] || '');
          setStatusCol(updated.headers[2] || '');
          setLocationCol('');
          setNotesCol('');
          setOutput(null);
          setSelectedEntityId(null);
        }}
        onClear={() => {
          setFileData(null);
          setOutput(null);
          setSelectedEntityId(null);
        }}
      />

      {/* Column Mapping Panel */}
      {fileData && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="font-semibold text-slate-800 text-sm uppercase tracking-wide">
            Log Column Mapping
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Entity ID *
              </label>
              <select
                value={entityCol}
                onChange={(e) => setEntityCol(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select --</option>
                {fileData.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Date / Timestamp *
              </label>
              <select
                value={dateCol}
                onChange={(e) => setDateCol(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select --</option>
                {fileData.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Status / Action *
              </label>
              <select
                value={statusCol}
                onChange={(e) => setStatusCol(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select --</option>
                {fileData.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Location (Optional)
              </label>
              <select
                value={locationCol}
                onChange={(e) => setLocationCol(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {fileData.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Notes / Details (Optional)
              </label>
              <select
                value={notesCol}
                onChange={(e) => setNotesCol(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {fileData.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleRun}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Build Timelines
            </button>
          </div>
        </div>
      )}

      {/* Results Section */}
      {output && (
        <div className="space-y-4">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <p className="text-xs font-medium text-slate-500">Unique Entities</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {output.summary.totalEntities.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <p className="text-xs font-medium text-slate-500">Total Events</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">
                {output.summary.totalEvents.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <p className="text-xs font-medium text-slate-500">Multi-Step Entities</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {output.summary.multiEventCount.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <p className="text-xs font-medium text-slate-500">Avg Events / Entity</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                {output.summary.avgEventsPerEntity}
              </p>
            </div>
          </div>

          {/* Latest Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setStatusFilter('All');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                statusFilter === 'All'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              All ({output.summary.totalEntities})
            </button>
            {uniqueStatuses.map(([status, count]) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  statusFilter === status
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {status} ({count})
              </button>
            ))}
          </div>

          {/* Master-Detail Split Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Paginated Latest-Status Table */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search Entity ID or Location..."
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
                    exportTraceReport({
                      entities: output.entities,
                      summary: output.summary,
                      fileName: fileData.fileName,
                    })
                  }
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export Excel
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Entity ID</th>
                      <th className="px-4 py-3 font-semibold">Latest Status</th>
                      <th className="px-4 py-3 font-semibold">Last Updated</th>
                      <th className="px-4 py-3 font-semibold text-center">Events</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedEntities.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No entities match your filter.
                        </td>
                      </tr>
                    ) : (
                      paginatedEntities.map((entity) => {
                        const isSelected = entity.entityId === selectedEntityId;
                        return (
                          <tr
                            key={entity.entityId}
                            onClick={() => setSelectedEntityId(entity.entityId)}
                            className={`cursor-pointer transition ${
                              isSelected
                                ? 'bg-indigo-50/70 border-l-4 border-l-indigo-600'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-4 py-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                              {entity.entityId}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                                {entity.latestStatus}
                              </span>
                              {entity.latestLocation && (
                                <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[160px]">
                                  {entity.latestLocation}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                              {entity.lastDate}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                                {entity.eventCount}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Showing {filteredEntities.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, filteredEntities.length)} of{' '}
                  {filteredEntities.length.toLocaleString()}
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
                    {page} / {totalPages}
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

            {/* Right: Selected Entity Timeline Panel */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-sm p-5 sticky top-28">
              {!selectedEntity ? (
                <div className="py-12 text-center text-slate-400">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Select any entity from the table to inspect its timeline.</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-400">Entity Timeline</p>
                      <h3 className="text-lg font-mono font-bold text-slate-900 mt-0.5">
                        {selectedEntity.entityId}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                      {selectedEntity.eventCount} events
                    </span>
                  </div>

                  {/* Vertical Chronological Timeline */}
                  <div className="mt-5 relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {selectedEntity.events.map((ev, idx) => {
                      const isLatest = idx === selectedEntity.events.length - 1;
                      return (
                        <div key={idx} className="relative">
                          <span
                            className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ring-white ${
                              isLatest
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          <div
                            className={`p-3 rounded-lg border ${
                              isLatest
                                ? 'bg-indigo-50/50 border-indigo-200'
                                : 'bg-slate-50/70 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-slate-900">
                                {ev.status}
                              </span>
                              {isLatest && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                                  Latest
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {ev.dateDisplay}
                              </span>
                              {ev.location && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5" />
                                  {ev.location}
                                </span>
                              )}
                            </div>

                            {ev.notes && (
                              <p className="text-xs text-slate-600 mt-2 pt-2 border-t border-slate-200/70">
                                {ev.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}