import * as XLSX from 'xlsx';
import { parseSmartSpreadsheet } from './sheetCleaner';

export async function parseSpreadsheetFile(file) {
  return parseSmartSpreadsheet(file);
}

export function exportReconcileReport({ results, summary, fileAName, fileBName }) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: 'Source File (A)', Value: fileAName },
    { Metric: 'Target File (B)', Value: fileBName },
    { Metric: 'Generated At', Value: new Date().toLocaleString() },
    { Metric: 'Total Unique Keys', Value: summary.total },
    { Metric: 'Matched', Value: summary.matched },
    { Metric: 'Mismatched', Value: summary.mismatch },
    { Metric: 'Only in File A', Value: summary.onlyInA },
    { Metric: 'Only in File B', Value: summary.onlyInB },
    { Metric: 'Duplicate Keys in A', Value: summary.duplicatesA },
    { Metric: 'Duplicate Keys in B', Value: summary.duplicatesB },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

  const formatRow = (item) => {
    const base = {
      Key: item.key,
      Status: item.status,
      Details: item.diffs.map((d) => `${d.label}: [A: ${d.valA}] vs [B: ${d.valB}]`).join(' | '),
    };
    item.diffs.forEach((d) => {
      base[`${d.label} (A)`] = d.valA;
      base[`${d.label} (B)`] = d.valB;
      if (d.numericDiff !== null) {
        base[`${d.label} (Diff)`] = d.numericDiff;
      }
    });
    return base;
  };

  const discrepancies = results.filter((r) => r.status !== 'Matched').map(formatRow);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(discrepancies.length > 0 ? discrepancies : [{ Message: 'No discrepancies found!' }]),
    'Discrepancies'
  );

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(results.map(formatRow)), 'All_Results');

  const timestamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `LocalSheet_Reconcile_${timestamp}.xlsx`);
}

export function exportTraceReport({ entities, summary, fileName }) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: 'Source File', Value: fileName },
    { Metric: 'Generated At', Value: new Date().toLocaleString() },
    { Metric: 'Total Unique Entities', Value: summary.totalEntities },
    { Metric: 'Total Tracked Events', Value: summary.totalEvents },
    { Metric: 'Entities with Multiple Events', Value: summary.multiEventCount },
    { Metric: 'Avg Events per Entity', Value: summary.avgEventsPerEntity },
    ...Object.entries(summary.statusBreakdown).map(([status, count]) => ({
      Metric: `Latest Status: ${status}`,
      Value: count,
    })),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

  const latestRows = entities.map((e) => ({
    Entity_ID: e.entityId,
    Latest_Status: e.latestStatus,
    Latest_Location: e.latestLocation || '—',
    Last_Event_Date: e.lastDate,
    First_Event_Date: e.firstDate,
    Total_Events: e.eventCount,
    Path: e.events.map((ev) => ev.status).join(' → '),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(latestRows), 'Latest_Status');

  const timelineRows = [];
  for (const e of entities) {
    e.events.forEach((ev, idx) => {
      timelineRows.push({
        Entity_ID: e.entityId,
        Step: idx + 1,
        Event_Date: ev.dateDisplay,
        Status: ev.status,
        Location: ev.location || '—',
        Notes: ev.notes || '',
      });
    });
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(timelineRows), 'Full_Timeline');

  const timestamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `LocalSheet_Trace_${timestamp}.xlsx`);
}

export function exportEnrichReport({ output, fileAName, fileBName }) {
  const wb = XLSX.utils.book_new();
  const { summary, enrichedRows, unusedLookupRows } = output;

  const summaryRows = [
    { Metric: 'Base File (A)', Value: fileAName },
    { Metric: 'Lookup File (B)', Value: fileBName },
    { Metric: 'Generated At', Value: new Date().toLocaleString() },
    { Metric: 'Total Base Orders', Value: summary.totalBase },
    { Metric: 'Matched & Assigned', Value: summary.matched },
    { Metric: 'Unmatched Orders', Value: summary.unmatchedBase },
    { Metric: 'Total Lookup Rows', Value: summary.totalLookup },
    { Metric: 'Unused Lookup Rows', Value: summary.unusedLookup },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

  const cleanExportRow = ({ _matchStatus, ...rest }) => ({
    Match_Status: _matchStatus,
    ...rest,
  });

  const allEnriched = enrichedRows.map(cleanExportRow);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(allEnriched), 'Enriched_Orders');

  const unmatchedOnly = enrichedRows
    .filter((r) => r._matchStatus === 'Unmatched')
    .map(cleanExportRow);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(unmatchedOnly.length > 0 ? unmatchedOnly : [{ Message: 'All orders matched!' }]),
    'Unmatched_Orders'
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(unusedLookupRows.length > 0 ? unusedLookupRows : [{ Message: 'All lookup rows used!' }]),
    'Unused_WMS'
  );

  const timestamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `LocalSheet_Enriched_${timestamp}.xlsx`);
}