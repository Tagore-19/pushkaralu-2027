import {
  DAILY_RITUALS_STORAGE_PREFIX,
  SELECTED_SANKALPA_STORAGE_KEY,
  DailyGoalSetting,
  JournalLocationCoords,
  RitualAudioReflection,
  RitualJournalEntry,
  RitualMemoryPhoto,
  RitualProgressRecord,
  getTodayDateKey,
  loadCachedJournalCoordinates,
  loadDailyGoalSetting,
  saveCachedJournalCoordinates,
  saveDailyGoalSetting,
  resolveGhatCoordinates,
} from './dailyRituals';
import { EventType, GhatSector } from '../types';

export const OFFLINE_SYNC_META_KEY = 'pushkar_profile_offline_sync_v1';
const IDB_NAME = 'pushkar_pilgrim_offline_vault_v1';
const IDB_VERSION = 2;
const STORE_RECORDS = 'ritual_records';
const STORE_PHOTOS = 'memory_photos';
const STORE_AUDIOS = 'journal_audios';

export interface StoredMemoryEntry {
  key: string; // `${dateKey}::${ritualId}` or `${dateKey}::journal::${journalKey}`
  dateKey: string;
  ritualId: string;
  photo: RitualMemoryPhoto;
  source?: 'memory' | 'journal';
  journalKey?: string;
}

export interface StoredAudioEntry {
  key: string; // `${dateKey}::audio::${journalKey}`
  dateKey: string;
  ritualId: string;
  journalKey: string;
  ghatName?: string;
  audio: RitualAudioReflection;
}

export interface OfflineSyncStats {
  lastSyncedAt: string;
  lastSyncedIso: string;
  daysTracked: number;
  totalCompletedEntries: number;
  memoryPhotosCount: number;
  audioReflectionsCount?: number;
  sankalpaTagsCount: number;
  remindersCount: number;
  passesCount: number;
  storageBytes: number;
  indexedDbMirrored: boolean;
}

export interface OfflineProfileArchivePayload {
  schemaVersion: 1;
  exportedAt: string;
  profileInfo: Record<string, unknown> | null;
  activeSankalpaId: string | null;
  pilgrimTags: unknown[];
  emergencyContacts: unknown | null;
  ritualReminders: unknown[];
  passes: unknown[];
  dailyRitualRecords: Record<string, RitualProgressRecord>;
  journalCoordinatesCache?: Record<string, JournalLocationCoords>;
  dailyGoalSetting?: DailyGoalSetting;
}

export interface ResolvedJournalMapMarker {
  key: string;
  dateKey: string;
  journalKey: string;
  entry: RitualJournalEntry;
  coordinates: JournalLocationCoords;
  svgX: number;
  svgY: number;
  offsetX: number;
  offsetY: number;
  cachedOffline: boolean;
}

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_RECORDS)) {
          db.createObjectStore(STORE_RECORDS, { keyPath: 'dateKey' });
        }
        if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
          db.createObjectStore(STORE_PHOTOS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_AUDIOS)) {
          db.createObjectStore(STORE_AUDIOS, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function getAllLocalRitualRecords(): Record<string, RitualProgressRecord> {
  const records: Record<string, RitualProgressRecord> = {};
  if (typeof window === 'undefined') return records;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(DAILY_RITUALS_STORAGE_PREFIX)) {
        const dateKey = key.slice(DAILY_RITUALS_STORAGE_PREFIX.length);
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as RitualProgressRecord;
          if (parsed && typeof parsed === 'object') {
            records[dateKey] = parsed;
          }
        }
      }
    }
  } catch {}
  return records;
}

export async function getAllIndexedDbRitualRecords(): Promise<
  Record<string, RitualProgressRecord>
> {
  const records: Record<string, RitualProgressRecord> = {};
  const db = await openVaultDb();
  if (!db) return records;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_RECORDS], 'readonly');
      const store = tx.objectStore(STORE_RECORDS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as RitualProgressRecord[];
        list.forEach((rec) => {
          if (rec && rec.dateKey) {
            records[rec.dateKey] = rec;
          }
        });
      };
      tx.oncomplete = () => {
        db.close();
        resolve(records);
      };
      tx.onerror = () => {
        db.close();
        resolve(records);
      };
    } catch {
      db.close();
      resolve(records);
    }
  });
}

export function collectAllMemoryPhotosFromRecords(
  records: Record<string, RitualProgressRecord>
): StoredMemoryEntry[] {
  const photos: StoredMemoryEntry[] = [];
  Object.entries(records)
    .sort(([a], [b]) => b.localeCompare(a))
    .forEach(([dateKey, rec]) => {
      if (rec?.memories) {
        Object.entries(rec.memories).forEach(([ritualId, photo]) => {
          if (photo && photo.dataUrl) {
            photos.push({
              key: `${dateKey}::${ritualId}`,
              dateKey,
              ritualId,
              photo,
              source: 'memory',
            });
          }
        });
      }
      if (rec?.journals) {
        Object.entries(rec.journals).forEach(([journalKey, entry]) => {
          if (entry?.photo?.dataUrl) {
            photos.push({
              key: `${dateKey}::journal::${journalKey}`,
              dateKey,
              ritualId: entry.ritualId,
              photo: entry.photo,
              source: 'journal',
              journalKey,
            });
          }
        });
      }
    });
  return photos;
}

export function collectAllAudioReflectionsFromRecords(
  records: Record<string, RitualProgressRecord>
): StoredAudioEntry[] {
  const audios: StoredAudioEntry[] = [];
  Object.entries(records)
    .sort(([a], [b]) => b.localeCompare(a))
    .forEach(([dateKey, rec]) => {
      if (rec?.journals) {
        Object.entries(rec.journals).forEach(([journalKey, entry]) => {
          if (entry?.audio?.dataUrl) {
            audios.push({
              key: `${dateKey}::audio::${journalKey}`,
              dateKey,
              ritualId: entry.ritualId,
              journalKey,
              ghatName: entry.ghatName,
              audio: entry.audio,
            });
          }
        });
      }
    });
  return audios;
}

export async function mirrorProfileToOfflineVault(): Promise<OfflineSyncStats> {
  const records = getAllLocalRitualRecords();
  const photos = collectAllMemoryPhotosFromRecords(records);
  const audios = collectAllAudioReflectionsFromRecords(records);

  let totalCompletedEntries = 0;
  Object.values(records).forEach((rec) => {
    if (rec.completedBySankalpa && Object.keys(rec.completedBySankalpa).length > 0) {
      Object.values(rec.completedBySankalpa).forEach((map) => {
        totalCompletedEntries += Object.keys(map || {}).length;
      });
    } else if (rec.completedIds) {
      totalCompletedEntries += Object.keys(rec.completedIds).length;
    }
  });

  // Compute localStorage footprint for Pushkar profile keys
  let storageBytes = 0;
  const parseLen = (k: string) => {
    try {
      const val = localStorage.getItem(k);
      return val ? (k.length + val.length) * 2 : 0;
    } catch {
      return 0;
    }
  };
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('pushkar_')) {
        storageBytes += parseLen(key);
      }
    }
  } catch {}

  const readArrayLen = (key: string): number => {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  };

  // Mirror daily ritual progress + memory photos + audio reflections into IndexedDB for extra offline durability
  let indexedDbMirrored = false;
  const db = await openVaultDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction([STORE_RECORDS, STORE_PHOTOS, STORE_AUDIOS], 'readwrite');
        const recStore = tx.objectStore(STORE_RECORDS);
        const photoStore = tx.objectStore(STORE_PHOTOS);
        const audioStore = tx.objectStore(STORE_AUDIOS);

        Object.values(records).forEach((rec) => {
          if (rec?.dateKey) {
            recStore.put(rec);
          }
        });

        // Clear & rewrite current memory photos so deletions stay synced
        const clearReq = photoStore.clear();
        clearReq.onsuccess = () => {
          photos.forEach((entry) => {
            photoStore.put(entry);
          });
        };

        // Clear & rewrite current audio reflections so deletions stay synced
        const clearAudioReq = audioStore.clear();
        clearAudioReq.onsuccess = () => {
          audios.forEach((entry) => {
            audioStore.put(entry);
          });
        };

        tx.oncomplete = () => {
          indexedDbMirrored = true;
          resolve();
        };
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {}
    db.close();
  }

  const now = new Date();
  const stats: OfflineSyncStats = {
    lastSyncedAt: now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    lastSyncedIso: now.toISOString(),
    daysTracked: Object.keys(records).length,
    totalCompletedEntries,
    memoryPhotosCount: photos.length,
    audioReflectionsCount: audios.length,
    sankalpaTagsCount: readArrayLen('pushkar_pilgrim_tags'),
    remindersCount: readArrayLen('pushkar_ritual_reminders_v1'),
    passesCount: readArrayLen('pushkar_passes'),
    storageBytes,
    indexedDbMirrored,
  };

  try {
    localStorage.setItem(OFFLINE_SYNC_META_KEY, JSON.stringify(stats));
  } catch {}

  return stats;
}

export async function restoreMissingPhotosFromIndexedDb(dateKey: string): Promise<{
  memories: Record<string, RitualMemoryPhoto>;
  journalPhotos: Record<string, RitualMemoryPhoto>;
}> {
  const db = await openVaultDb();
  if (!db) return { memories: {}, journalPhotos: {} };

  return new Promise((resolve) => {
    const memories: Record<string, RitualMemoryPhoto> = {};
    const journalPhotos: Record<string, RitualMemoryPhoto> = {};
    try {
      const tx = db.transaction([STORE_PHOTOS], 'readonly');
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as StoredMemoryEntry[];
        list.forEach((entry) => {
          if (entry.dateKey === dateKey && entry.photo?.dataUrl) {
            if (entry.source === 'journal' && entry.journalKey) {
              journalPhotos[entry.journalKey] = entry.photo;
            } else if (entry.ritualId) {
              memories[entry.ritualId] = entry.photo;
            }
          }
        });
      };
      tx.oncomplete = () => {
        db.close();
        resolve({ memories, journalPhotos });
      };
      tx.onerror = () => {
        db.close();
        resolve({ memories: {}, journalPhotos: {} });
      };
    } catch {
      db.close();
      resolve({ memories: {}, journalPhotos: {} });
    }
  });
}

export async function restoreMissingAudiosFromIndexedDb(
  dateKey: string
): Promise<Record<string, RitualAudioReflection>> {
  const db = await openVaultDb();
  if (!db || !db.objectStoreNames.contains(STORE_AUDIOS)) {
    db?.close();
    return {};
  }

  return new Promise((resolve) => {
    const journalAudios: Record<string, RitualAudioReflection> = {};
    try {
      const tx = db.transaction([STORE_AUDIOS], 'readonly');
      const store = tx.objectStore(STORE_AUDIOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as StoredAudioEntry[];
        list.forEach((entry) => {
          if (entry.dateKey === dateKey && entry.audio?.dataUrl && entry.journalKey) {
            journalAudios[entry.journalKey] = entry.audio;
          }
        });
      };
      tx.oncomplete = () => {
        db.close();
        resolve(journalAudios);
      };
      tx.onerror = () => {
        db.close();
        resolve({});
      };
    } catch {
      db.close();
      resolve({});
    }
  });
}

export function loadCachedSyncStats(): OfflineSyncStats | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(OFFLINE_SYNC_META_KEY);
    if (raw) return JSON.parse(raw) as OfflineSyncStats;
  } catch {}
  return null;
}

export function buildOfflineProfileArchive(): OfflineProfileArchivePayload {
  const safeParse = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    profileInfo: safeParse<Record<string, unknown> | null>('pushkar_pilgrim_profile', null),
    activeSankalpaId: localStorage.getItem(SELECTED_SANKALPA_STORAGE_KEY),
    pilgrimTags: safeParse<unknown[]>('pushkar_pilgrim_tags', []),
    emergencyContacts: safeParse<unknown | null>('pushkar_emergency_contacts_v1', null),
    ritualReminders: safeParse<unknown[]>('pushkar_ritual_reminders_v1', []),
    passes: safeParse<unknown[]>('pushkar_passes', []),
    dailyRitualRecords: getAllLocalRitualRecords(),
    journalCoordinatesCache: loadCachedJournalCoordinates(),
    dailyGoalSetting: loadDailyGoalSetting(),
  };
}

export function restoreOfflineProfileArchive(rawJson: string): {
  restoredDays: number;
  restoredPhotos: number;
  activeDateRecord: RitualProgressRecord | null;
} {
  const parsed = JSON.parse(rawJson) as OfflineProfileArchivePayload;
  if (!parsed || parsed.schemaVersion !== 1 || typeof parsed.dailyRitualRecords !== 'object') {
    throw new Error('Invalid Pilgrim Profile offline backup file.');
  }

  if (parsed.profileInfo) {
    localStorage.setItem('pushkar_pilgrim_profile', JSON.stringify(parsed.profileInfo));
  }
  if (parsed.activeSankalpaId) {
    localStorage.setItem(SELECTED_SANKALPA_STORAGE_KEY, parsed.activeSankalpaId);
  }
  if (Array.isArray(parsed.pilgrimTags) && parsed.pilgrimTags.length > 0) {
    localStorage.setItem('pushkar_pilgrim_tags', JSON.stringify(parsed.pilgrimTags));
  }
  if (parsed.emergencyContacts) {
    localStorage.setItem(
      'pushkar_emergency_contacts_v1',
      JSON.stringify(parsed.emergencyContacts)
    );
  }
  if (Array.isArray(parsed.ritualReminders)) {
    localStorage.setItem('pushkar_ritual_reminders_v1', JSON.stringify(parsed.ritualReminders));
  }
  if (Array.isArray(parsed.passes)) {
    localStorage.setItem('pushkar_passes', JSON.stringify(parsed.passes));
  }

  let restoredDays = 0;
  let restoredPhotos = 0;
  let activeDateRecord: RitualProgressRecord | null = null;
  const todayKey = getTodayDateKey();

  Object.entries(parsed.dailyRitualRecords).forEach(([dateKey, rec]) => {
    if (rec && typeof rec === 'object') {
      localStorage.setItem(`${DAILY_RITUALS_STORAGE_PREFIX}${dateKey}`, JSON.stringify(rec));
      restoredDays += 1;
      if (rec.memories) {
        restoredPhotos += Object.keys(rec.memories).length;
      }
      if (rec.journals) {
        Object.values(rec.journals).forEach((j) => {
          if (j?.photo?.dataUrl) restoredPhotos += 1;
        });
      }
      if (dateKey === todayKey || rec.dateKey === todayKey) {
        activeDateRecord = rec;
      }
    }
  });

  if (parsed.journalCoordinatesCache && typeof parsed.journalCoordinatesCache === 'object') {
    saveCachedJournalCoordinates({
      ...loadCachedJournalCoordinates(),
      ...parsed.journalCoordinatesCache,
    });
  }

  if (parsed.dailyGoalSetting && typeof parsed.dailyGoalSetting === 'object') {
    saveDailyGoalSetting(parsed.dailyGoalSetting);
  }

  return { restoredDays, restoredPhotos, activeDateRecord };
}

export function resolveAndCacheJournalMapMarkers(
  records: Record<string, RitualProgressRecord>,
  liveGhats: GhatSector[],
  activeEvent: EventType
): ResolvedJournalMapMarker[] {
  const coordCache = loadCachedJournalCoordinates();
  let cacheDirty = false;
  const ghatSlotCounters = new Map<string, number>();
  const markers: ResolvedJournalMapMarker[] = [];

  const norm = (val?: string) => (val ? val.split('(')[0].trim().toLowerCase() : '');

  Object.entries(records)
    .sort(([a], [b]) => b.localeCompare(a))
    .forEach(([dateKey, rec]) => {
      if (!rec?.journals) return;
      Object.entries(rec.journals).forEach(([journalKey, entry]) => {
        if (!entry) return;
        const cacheKey = `${dateKey}::${journalKey}`;
        let resolvedCoords: JournalLocationCoords | undefined =
          entry.coordinates || coordCache[cacheKey];

        if (!resolvedCoords) {
          resolvedCoords = resolveGhatCoordinates(
            { ghatName: entry.ghatName },
            liveGhats,
            activeEvent
          );
          if (resolvedCoords) {
            coordCache[cacheKey] = resolvedCoords;
            cacheDirty = true;
          }
        } else if (!coordCache[cacheKey]) {
          coordCache[cacheKey] = resolvedCoords;
          cacheDirty = true;
        }

        if (!resolvedCoords) return;
        const coords = resolvedCoords;

        // Only show markers belonging to the active event map (or matching one of its ghats)
        const matchesLiveGhat = liveGhats.some(
          (g) =>
            (coords.ghatId && g.id === coords.ghatId) ||
            (coords.ghatName && norm(g.name) === norm(coords.ghatName))
        );
        if (coords.event && coords.event !== activeEvent && !matchesLiveGhat) {
          return;
        }
        if (!matchesLiveGhat && coords.event !== activeEvent) {
          return;
        }

        const ghatGroupKey = coords.ghatId || norm(coords.ghatName) || 'default';
        const indexAtGhat = ghatSlotCounters.get(ghatGroupKey) || 0;
        ghatSlotCounters.set(ghatGroupKey, indexAtGhat + 1);

        // Orbit markers around the parent ghat rim so they stay readable and don't obscure density text
        const angle = -Math.PI * 0.65 + indexAtGhat * 0.68;
        const radius = 29 + Math.floor(indexAtGhat / 6) * 14;
        const offsetX = Math.round(Math.cos(angle) * radius);
        const offsetY = Math.round(Math.sin(angle) * radius);

        const baseSvgX = (coords.x / 100) * 1000;
        const baseSvgY = (coords.y / 100) * 600;

        markers.push({
          key: cacheKey,
          dateKey,
          journalKey,
          entry,
          coordinates: coords,
          svgX: Math.max(24, Math.min(976, baseSvgX + offsetX)),
          svgY: Math.max(24, Math.min(576, baseSvgY + offsetY)),
          offsetX,
          offsetY,
          cachedOffline: Boolean(coordCache[cacheKey] || entry.coordinates),
        });
      });
    });

  if (cacheDirty) {
    saveCachedJournalCoordinates(coordCache);
  }

  return markers;
}

export function formatStorageBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
