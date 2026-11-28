// Handles both standard date strings and Excel serial date numbers
export function parseDateValue(raw) {
  if (raw === null || raw === undefined || raw === '') {
    return { timestamp: 0, display: '—', valid: false };
  }

  // Excel serial date (e.g. 45612 or 45612.5)
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      const hasTime = raw % 1 !== 0;
      return {
        timestamp: d.getTime(),
        display: hasTime
          ? d.toISOString().replace('T', ' ').slice(0, 16)
          : d.toISOString().slice(0, 10),
        valid: true,
      };
    }
  }

  const str = String(raw).trim();
  const parsed = Date.parse(str);
  if (!Number.isNaN(parsed)) {
    return { timestamp: parsed, display: str, valid: true };
  }

  return { timestamp: 0, display: str, valid: false };
}

export function runEntityTrace({
  rows,
  entityCol,
  dateCol,
  statusCol,
  locationCol = '',
  notesCol = '',
  caseSensitiveKeys = false,
}) {
  const entityMap = new Map();
  let totalEvents = 0;

  // Group events by Entity ID - O(N)
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rawId = row[entityCol];
    if (rawId === null || rawId === undefined || String(rawId).trim() === '') continue;

    const displayId = String(rawId).trim();
    const normId = caseSensitiveKeys ? displayId : displayId.toLowerCase();
    const dateInfo = parseDateValue(row[dateCol]);

    const event = {
      rowIndex: i + 1,
      timestamp: dateInfo.timestamp,
      dateDisplay: dateInfo.display,
      status: statusCol ? String(row[statusCol] ?? '').trim() || '—' : '—',
      location: locationCol ? String(row[locationCol] ?? '').trim() : '',
      notes: notesCol ? String(row[notesCol] ?? '').trim() : '',
      rawRow: row,
    };

    if (!entityMap.has(normId)) {
      entityMap.set(normId, {
        entityId: displayId,
        events: [event],
      });
    } else {
      entityMap.get(normId).events.push(event);
    }
    totalEvents++;
  }

  const entities = [];
  const statusBreakdown = {};
  let multiEventCount = 0;

  // Sort each entity's timeline chronologically & compute latest status
  for (const entry of entityMap.values()) {
    entry.events.sort((a, b) => {
      if (a.timestamp !== b.timestamp) return a.timestamp - b.timestamp;
      return a.rowIndex - b.rowIndex;
    });

    const firstEvent = entry.events[0];
    const latestEvent = entry.events[entry.events.length - 1];
    const latestStatus = latestEvent.status;

    statusBreakdown[latestStatus] = (statusBreakdown[latestStatus] || 0) + 1;
    if (entry.events.length > 1) multiEventCount++;

    entities.push({
      entityId: entry.entityId,
      eventCount: entry.events.length,
      firstDate: firstEvent.dateDisplay,
      lastDate: latestEvent.dateDisplay,
      latestTimestamp: latestEvent.timestamp,
      latestStatus,
      latestLocation: latestEvent.location,
      firstStatus: firstEvent.status,
      events: entry.events,
    });
  }

  // Sort entities by most recently updated first
  entities.sort((a, b) => b.latestTimestamp - a.latestTimestamp);

  const summary = {
    totalEntities: entities.length,
    totalEvents,
    multiEventCount,
    avgEventsPerEntity:
      entities.length > 0 ? Number((totalEvents / entities.length).toFixed(2)) : 0,
    statusBreakdown,
  };

  return { entities, summary };
}

