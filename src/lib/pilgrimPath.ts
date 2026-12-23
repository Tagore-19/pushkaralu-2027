import {
  GhatSector,
  HolyDipPass,
  PilgrimTag,
  PushNotificationItem,
  SosFeedbackReport,
} from '../types';
import {
  RitualProgressRecord,
  RitualReflectionMood,
  getTodayDateKey,
  hasRitualRecordContent,
  loadCachedJournalCoordinates,
} from './dailyRituals';
import { getAllLocalRitualRecords } from './offlineProfileSync';

export type GhatActivityKind =
  | 'gate_checkin'
  | 'dip_pass'
  | 'sankalpa_tag'
  | 'ritual_journal'
  | 'memory_photo'
  | 'geo_checkin'
  | 'safety_report';

export type GhatVisitStatus = 'visited' | 'planned' | 'unvisited';

export interface GhatActivityEvent {
  id: string;
  ghatId: string;
  ghatName: string;
  shortGhatName: string;
  kind: GhatActivityKind;
  kindLabel: string;
  title: string;
  detail: string;
  timestampDisplay: string;
  dateKey?: string;
  sortTimeMs: number;
  mood?: RitualReflectionMood;
  hasPhoto?: boolean;
  hasAudio?: boolean;
  isVerifiedCheckIn: boolean;
}

export interface PilgrimPathStop {
  ghat: GhatSector;
  shortName: string;
  corridorOrder: number;
  visitOrder: number | null; // 1-based chronological order among visited/logged stops
  visitStatus: GhatVisitStatus;
  verifiedCount: number;
  plannedCount: number;
  events: GhatActivityEvent[];
  firstVisitedDisplay?: string;
  lastVisitedDisplay?: string;
  moods: RitualReflectionMood[];
}

export interface PilgrimPathSummary {
  stops: PilgrimPathStop[];
  chronologicalEvents: GhatActivityEvent[];
  visitedPathOrder: PilgrimPathStop[];
  visitedCount: number;
  plannedOnlyCount: number;
  totalGhatsCount: number;
  explorationPercent: number;
  totalVerifiedEvents: number;
}

export function getShortGhatName(rawName: string): string {
  return rawName.split('(')[0].replace(/\s+/g, ' ').trim();
}

function normalizeToken(raw?: string): string {
  if (!raw) return '';
  return raw
    .split('(')[0]
    .toLowerCase()
    .replace(/\bpushkar\s+ghat\b/g, 'pushkar')
    .replace(/\bghat\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function matchGhatSector(
  ghats: GhatSector[],
  ghatId?: string,
  ghatName?: string
): GhatSector | null {
  if (ghatId) {
    const byId = ghats.find((g) => g.id === ghatId);
    if (byId) return byId;
  }
  const cleanRaw = ghatName?.trim().toLowerCase() || '';
  if (!cleanRaw) return null;

  const direct = ghats.find(
    (g) =>
      g.name.toLowerCase() === cleanRaw ||
      getShortGhatName(g.name).toLowerCase() === getShortGhatName(cleanRaw).toLowerCase()
  );
  if (direct) return direct;

  const targetNorm = normalizeToken(ghatName);
  if (!targetNorm) return null;

  return (
    ghats.find((g) => {
      const candNorm = normalizeToken(g.name);
      return (
        candNorm === targetNorm ||
        (targetNorm.length >= 4 &&
          (candNorm.includes(targetNorm) || targetNorm.includes(candNorm)))
      );
    }) || null
  );
}

function parseSortableTimeMs(raw?: string, fallbackDateKey?: string): number {
  if (raw) {
    // ISO date-time
    const iso = Date.parse(raw);
    if (!Number.isNaN(iso)) return iso;

    // Extract optional YYYY-MM-DD + HH:MM AM/PM
    const dateMatch = raw.match(/(\d{4}-\d{2}-\d{2})/);
    const timeMatch = raw.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    const baseDate = dateMatch?.[1] || fallbackDateKey || getTodayDateKey();
    const baseMidnight = Date.parse(`${baseDate}T00:00:00`);
    if (!Number.isNaN(baseMidnight) && timeMatch) {
      let hh = parseInt(timeMatch[1], 10);
      const mm = parseInt(timeMatch[2], 10) || 0;
      const mer = timeMatch[3]?.toUpperCase();
      if (mer === 'PM' && hh < 12) hh += 12;
      if (mer === 'AM' && hh === 12) hh = 0;
      return baseMidnight + (hh * 60 + mm) * 60_000;
    }
    if (!Number.isNaN(baseMidnight)) return baseMidnight;
  }

  if (fallbackDateKey) {
    const d = Date.parse(`${fallbackDateKey}T09:00:00`);
    if (!Number.isNaN(d)) return d;
  }
  return Date.now();
}

export function buildPilgrimPath(params: {
  ghats: GhatSector[];
  currentRecord: RitualProgressRecord;
  myPasses: HolyDipPass[];
  pilgrimTags: PilgrimTag[];
  sosFeedbackReports: SosFeedbackReport[];
  pushNotifications: PushNotificationItem[];
}): PilgrimPathSummary {
  const { ghats, currentRecord, myPasses, pilgrimTags, sosFeedbackReports, pushNotifications } =
    params;

  // Order ghats geographically along river corridor (top/upstream -> bottom/downstream)
  const orderedGhats = [...ghats].sort((a, b) => {
    const dy = (a.coordinates?.y ?? 50) - (b.coordinates?.y ?? 50);
    if (Math.abs(dy) > 2) return dy;
    return (a.coordinates?.x ?? 50) - (b.coordinates?.x ?? 50);
  });

  const eventsByGhatId = new Map<string, GhatActivityEvent[]>();
  const addEvent = (ev: GhatActivityEvent) => {
    const list = eventsByGhatId.get(ev.ghatId) || [];
    list.push(ev);
    eventsByGhatId.set(ev.ghatId, list);
  };

  // 1. Passes (Verified turnstile gate entries + reserved holy dip passes)
  myPasses.forEach((pass) => {
    if (pass.status === 'cancelled') return;
    const matched = matchGhatSector(orderedGhats, pass.ghatId, pass.ghatName);
    if (!matched) return;
    const isVerified = pass.status === 'scanned_entered' || pass.status === 'used';
    addEvent({
      id: `path-pass-${pass.id}`,
      ghatId: matched.id,
      ghatName: matched.name,
      shortGhatName: getShortGhatName(matched.name),
      kind: isVerified ? 'gate_checkin' : 'dip_pass',
      kindLabel: isVerified ? 'Gate Check-In' : 'Dip Slot Reserved',
      title: isVerified
        ? `Turnstile Check-In at ${getShortGhatName(matched.name)}`
        : `Holy Dip Slot Reserved at ${getShortGhatName(matched.name)}`,
      detail: `${pass.pilgrimName} · ${pass.partySize} devotee(s) · ${pass.timeSlot}${
        pass.scannedBy ? ` · ${pass.scannedBy}` : ''
      }`,
      timestampDisplay: pass.scannedAt || `${pass.date} · ${pass.timeSlot.split('-')[0].trim()}`,
      dateKey: pass.date,
      sortTimeMs: parseSortableTimeMs(pass.scannedAt || pass.issuedAt, pass.date),
      isVerifiedCheckIn: isVerified,
    });
  });

  // 2. Sankalpa Safety Tags assigned to specific Ghats
  pilgrimTags.forEach((tag) => {
    const matched = matchGhatSector(orderedGhats, tag.assignedGhatId, tag.assignedGhatName);
    if (!matched) return;
    addEvent({
      id: `path-tag-${tag.tagId}`,
      ghatId: matched.id,
      ghatName: matched.name,
      shortGhatName: getShortGhatName(matched.name),
      kind: 'sankalpa_tag',
      kindLabel: 'Sankalpa Tag',
      title: `Sankalpa Badge Linked · ${tag.pilgrimName}`,
      detail: `${tag.tagId} · Dip Window: ${tag.holyDipTimeSlot} · Home: ${tag.homeCityOrDistrict}`,
      timestampDisplay: tag.issuedAt || 'Registered',
      sortTimeMs: parseSortableTimeMs(tag.issuedAt),
      isVerifiedCheckIn: false,
    });
  });

  // 3. Ritual Journals & Photo Memories across all stored dates + live record
  const todayKey = getTodayDateKey();
  const storedRecords = getAllLocalRitualRecords();
  if (
    currentRecord?.dateKey &&
    (currentRecord.dateKey === todayKey ||
      Boolean(storedRecords[currentRecord.dateKey]) ||
      hasRitualRecordContent(currentRecord))
  ) {
    storedRecords[currentRecord.dateKey] = currentRecord;
  }

  Object.entries(storedRecords).forEach(([dateKey, rec]) => {
    if (!rec) return;

    if (rec.journals) {
      Object.entries(rec.journals).forEach(([journalKey, entry]) => {
        if (!entry) return;
        const matched = matchGhatSector(
          orderedGhats,
          entry.coordinates?.ghatId,
          entry.ghatName || entry.coordinates?.ghatName
        );
        if (!matched) return;

        addEvent({
          id: `path-journal-${dateKey}-${journalKey}`,
          ghatId: matched.id,
          ghatName: matched.name,
          shortGhatName: getShortGhatName(matched.name),
          kind: 'ritual_journal',
          kindLabel: 'Ritual Journal',
          title: `Journal Reflection at ${getShortGhatName(matched.name)}`,
          detail:
            entry.reflection?.trim() ||
            (entry.photo ? 'Captured photo reflection during daily ritual' : 'Logged ritual reflection'),
          timestampDisplay: `${dateKey} · ${entry.updatedAt || 'Saved'}`,
          dateKey,
          sortTimeMs: parseSortableTimeMs(entry.updatedAt, dateKey),
          mood: entry.mood,
          hasPhoto: Boolean(entry.photo?.dataUrl),
          hasAudio: Boolean(entry.audio?.dataUrl),
          isVerifiedCheckIn: true,
        });
      });
    }

    if (rec.memories) {
      Object.entries(rec.memories).forEach(([ritualId, mem]) => {
        if (!mem) return;
        const matched = matchGhatSector(orderedGhats, undefined, mem.ghatName);
        if (!matched) return;
        addEvent({
          id: `path-mem-${dateKey}-${ritualId}`,
          ghatId: matched.id,
          ghatName: matched.name,
          shortGhatName: getShortGhatName(matched.name),
          kind: 'memory_photo',
          kindLabel: 'Ghat Memory Photo',
          title: `Captured Sacred Moment at ${getShortGhatName(matched.name)}`,
          detail: mem.caption || 'Saved pilgrimage photo snapshot',
          timestampDisplay: `${dateKey} · ${mem.capturedAt || 'Captured'}`,
          dateKey,
          sortTimeMs: parseSortableTimeMs(mem.capturedAt, dateKey),
          hasPhoto: true,
          isVerifiedCheckIn: true,
        });
      });
    }
  });

  // 4. Cached Journal GPS/Map Coordinates check-ins (only add if not already covered by journal)
  const coordCache = loadCachedJournalCoordinates();
  Object.entries(coordCache).forEach(([cacheKey, coord]) => {
    const matched = matchGhatSector(orderedGhats, coord.ghatId, coord.ghatName);
    if (!matched) return;
    const existing = eventsByGhatId.get(matched.id) || [];
    const alreadyHasSameStamp = existing.some(
      (ev) => ev.kind === 'ritual_journal' && coord.cachedAt && ev.timestampDisplay.includes(coord.cachedAt)
    );
    if (alreadyHasSameStamp) return;
    addEvent({
      id: `path-coord-${cacheKey}`,
      ghatId: matched.id,
      ghatName: matched.name,
      shortGhatName: getShortGhatName(matched.name),
      kind: 'geo_checkin',
      kindLabel: 'Location Stamp',
      title: `Ghat Location Logged · ${getShortGhatName(matched.name)}`,
      detail:
        coord.geoLat && coord.geoLng
          ? `Pinned coordinates (${coord.geoLat.toFixed(4)}, ${coord.geoLng.toFixed(4)})`
          : `Corridor pin (${coord.x}%, ${coord.y}%)`,
      timestampDisplay: coord.cachedAt || 'Cached',
      sortTimeMs: parseSortableTimeMs(coord.cachedAt),
      isVerifiedCheckIn: true,
    });
  });

  // 5. Pilgrim SOS / Advisory reports linked to specific Ghats
  sosFeedbackReports.forEach((rep) => {
    const matched = matchGhatSector(orderedGhats, rep.ghatId, rep.ghatName);
    if (!matched) return;
    addEvent({
      id: `path-sos-${rep.id}`,
      ghatId: matched.id,
      ghatName: matched.name,
      shortGhatName: getShortGhatName(matched.name),
      kind: 'safety_report',
      kindLabel: 'Field Advisory',
      title: `${rep.reportType === 'sos_distress' ? 'SOS Alert' : 'Pilgrim Report'} · ${getShortGhatName(matched.name)}`,
      detail: rep.rawText.slice(0, 120) + (rep.rawText.length > 120 ? '...' : ''),
      timestampDisplay: rep.timestamp || 'Logged',
      sortTimeMs: parseSortableTimeMs(rep.timestamp),
      isVerifiedCheckIn: true,
    });
  });

  // Optional push notifications explicitly tied to a ghatId
  pushNotifications.forEach((notif) => {
    if (!notif.ghatId) return;
    const matched = matchGhatSector(orderedGhats, notif.ghatId);
    if (!matched) return;
    addEvent({
      id: `path-notif-${notif.id}`,
      ghatId: matched.id,
      ghatName: matched.name,
      shortGhatName: getShortGhatName(matched.name),
      kind: 'safety_report',
      kindLabel: 'Route Alert',
      title: notif.title,
      detail: notif.message,
      timestampDisplay: notif.timestamp,
      sortTimeMs: parseSortableTimeMs(notif.timestamp),
      isVerifiedCheckIn: false,
    });
  });

  // Build corridor stops
  const rawStops: PilgrimPathStop[] = orderedGhats.map((ghat, idx) => {
    const evs = [...(eventsByGhatId.get(ghat.id) || [])].sort(
      (a, b) => a.sortTimeMs - b.sortTimeMs
    );
    const verifiedCount = evs.filter((e) => e.isVerifiedCheckIn).length;
    const plannedCount = evs.filter((e) => !e.isVerifiedCheckIn).length;
    const visitStatus: GhatVisitStatus =
      verifiedCount > 0 ? 'visited' : plannedCount > 0 ? 'planned' : 'unvisited';

    const moods = Array.from(
      new Set(evs.map((e) => e.mood).filter((m): m is RitualReflectionMood => Boolean(m)))
    );

    return {
      ghat,
      shortName: getShortGhatName(ghat.name),
      corridorOrder: idx + 1,
      visitOrder: null,
      visitStatus,
      verifiedCount,
      plannedCount,
      events: evs,
      firstVisitedDisplay: evs[0]?.timestampDisplay,
      lastVisitedDisplay: evs[evs.length - 1]?.timestampDisplay,
      moods,
    };
  });

  // Assign chronological sequence order across visited/planned stops (visited prioritized first by earliest timestamp)
  const activeStopsChronological = rawStops
    .filter((s) => s.visitStatus !== 'unvisited')
    .sort((a, b) => {
      const aTime = a.events[0]?.sortTimeMs ?? Number.MAX_SAFE_INTEGER;
      const bTime = b.events[0]?.sortTimeMs ?? Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

  activeStopsChronological.forEach((stop, i) => {
    stop.visitOrder = i + 1;
  });

  const chronologicalEvents = rawStops
    .flatMap((s) => s.events)
    .sort((a, b) => b.sortTimeMs - a.sortTimeMs);

  const visitedCount = rawStops.filter((s) => s.visitStatus === 'visited').length;
  const plannedOnlyCount = rawStops.filter((s) => s.visitStatus === 'planned').length;
  const totalGhatsCount = rawStops.length;
  const totalVerifiedEvents = rawStops.reduce((acc, s) => acc + s.verifiedCount, 0);

  return {
    stops: rawStops,
    chronologicalEvents,
    visitedPathOrder: activeStopsChronological,
    visitedCount,
    plannedOnlyCount,
    totalGhatsCount,
    explorationPercent:
      totalGhatsCount > 0
        ? Math.round(((visitedCount + plannedOnlyCount) / totalGhatsCount) * 100)
        : 0,
    totalVerifiedEvents,
  };
}
