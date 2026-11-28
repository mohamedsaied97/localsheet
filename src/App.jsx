import { useState } from 'react';
import { ShieldCheck, ArrowRightLeft, Clock, Link2, FileSpreadsheet } from 'lucide-react';
import ReconcileMode from './components/ReconcileMode';
import TraceMode from './components/TraceMode';
import EnrichMode from './components/EnrichMode';

export default function App() {
  const [activeMode, setActiveMode] = useState('reconcile');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight text-slate-900">LocalSheet</h1>
              <p className="text-xs text-slate-500">Local-First Spreadsheet Auditor</p>
            </div>
          </div>

          {/* Privacy Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            <ShieldCheck className="w-4 h-4" />
            100% Client-Side • Your files never leave this device
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="max-w-6xl mx-auto px-4 flex gap-6 border-t border-slate-100 overflow-x-auto">
          <button
            onClick={() => setActiveMode('reconcile')}
            className={`inline-flex items-center gap-2 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeMode === 'reconcile'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            Reconcile & Diff
          </button>

          <button
            onClick={() => setActiveMode('trace')}
            className={`inline-flex items-center gap-2 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeMode === 'trace'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            Entity Trace & Timeline
          </button>

          <button
            onClick={() => setActiveMode('enrich')}
            className={`inline-flex items-center gap-2 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeMode === 'enrich'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Link2 className="w-4 h-4" />
            Smart Match & Enrich
          </button>
        </div>
      </header>

      {/* Main Content — Keep all tabs mounted so state persists when switching */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className={activeMode === 'reconcile' ? 'block' : 'hidden'}>
          <ReconcileMode />
        </div>
        <div className={activeMode === 'trace' ? 'block' : 'hidden'}>
          <TraceMode />
        </div>
        <div className={activeMode === 'enrich' ? 'block' : 'hidden'}>
          <EnrichMode />
        </div>
      </main>
    </div>
  );
}