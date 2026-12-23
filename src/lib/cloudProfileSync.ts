import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ActiveSankalpaSummary,
  RitualProgressRecord,
  hasRitualRecordContent,
} from './dailyRituals';
import { getAllLocalRitualRecords } from './offlineProfileSync';

export type CloudSyncState =
  | 'synced'
  | 'syncing'
  | 'pending'
  | 'offline'
  | 'auth_required'
  | 'error';

export interface CloudSyncMetadata {
  userId: string;
  userEmail: string | null;
  lastCloudSyncedAt: string | null;
  lastCloudSyncedIso: string | null;
  syncedHashes: Record<string, string>; // dateKey -> payloadHash confirmed in Firestore
}

export interface CloudSyncSnapshot {
  state: CloudSyncState;
  isSignedIn: boolean;
  userEmail: string | null;
  userDisplayName: string | null;
  pendingDates: string[];
  syncedDates: string[];
  totalTrackedDates: number;
  totalJournalsCount: number;
  pendingJournalsCount: number;
  lastCloudSyncedAt: string | null;
  errorMessage: string | null;
}

const CLOUD_SYNC_META_STORAGE_KEY = 'pushkar_cloud_sync_meta_v1';
const LOW_CONNECTIVITY_TIMEOUT_MS = 10_000;

function truncateStr(val: unknown, maxLen: number): string {
  const s = typeof val === 'string' ? val.trim() : String(val ?? '').trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNum(val: unknown, min: number, max: number): number {
  const n = Math.round(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

function stableHash(input: string): string {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `h${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface SanitizedCloudRitualPayload {
  userId: string;
  dateKey: string;
  pilgrimName: string;
  ghatName: string;
  completedCount: number;
  journalCount: number;
  streakDays: number;
  circumambulationsDone: number;
  meditationMinutesDone: number;
  completedRitualIds: string[];
  journalEntries: Record<
    string,
    {
      ritualId: string;
      sankalpaTagId: string;
      reflection: string;
      mood: string;
      ghatName: string;
      updatedAt: string;
      hasPhoto: boolean;
      hasAudio: boolean;
    }
  >;
  payloadHash: string;
  clientUpdatedAt: string;
}

export function buildSanitizedCloudPayload(
  userId: string,
  rec: RitualProgressRecord,
  activeSankalpa: ActiveSankalpaSummary
): SanitizedCloudRitualPayload {
  const completedIdSet = new Set<string>(Object.keys(rec.completedIds || {}));
  if (rec.completedBySankalpa) {
    Object.values(rec.completedBySankalpa).forEach((sub) => {
      Object.keys(sub || {}).forEach((rid) => completedIdSet.add(rid));
    });
  }
  const completedRitualIds = Array.from(completedIdSet)
    .map((id) => truncateStr(id, 64))
    .filter(Boolean)
    .sort()
    .slice(0, 50);

  const sanitizedJournals: SanitizedCloudRitualPayload['journalEntries'] = {};
  Object.entries(rec.journals || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, 30)
    .forEach(([key, entry]) => {
      if (!entry) return;
      const safeKey = truncateStr(key, 80);
      if (!safeKey) return;
      sanitizedJournals[safeKey] = {
        ritualId: truncateStr(entry.ritualId, 64),
        sankalpaTagId: truncateStr(entry.sankalpaTagId, 64),
        reflection: truncateStr(entry.reflection || '', 1200),
        mood: truncateStr(entry.mood || '', 32),
        ghatName: truncateStr(entry.ghatName || activeSankalpa.ghatName, 100),
        updatedAt: truncateStr(entry.updatedAt || '', 40),
        hasPhoto: Boolean(entry.photo?.dataUrl),
        hasAudio: Boolean(entry.audio?.dataUrl),
      };
    });

  const baseBody = {
    userId: truncateStr(userId, 128),
    dateKey: truncateStr(rec.dateKey, 10),
    pilgrimName: truncateStr(activeSankalpa.pilgrimName || 'Pilgrim', 120),
    ghatName: truncateStr(activeSankalpa.ghatName || 'Sacred River Ghat', 120),
    completedCount: clampNum(completedRitualIds.length, 0, 200),
    journalCount: clampNum(Object.keys(rec.journals || {}).length, 0, 200),
    streakDays: clampNum(rec.streakDays, 0, 3650),
    circumambulationsDone: clampNum(
      rec.dailyGoalProgress?.circumambulationsDone,
      0,
      9999
    ),
    meditationMinutesDone: clampNum(
      rec.dailyGoalProgress?.meditationMinutesDone,
      0,
      9999
    ),
    completedRitualIds,
    journalEntries: sanitizedJournals,
  };

  const payloadHash = stableHash(JSON.stringify(baseBody));

  return {
    ...baseBody,
    payloadHash,
    clientUpdatedAt: new Date().toISOString().slice(0, 50),
  };
}

export function loadCloudSyncMeta(userId?: string | null): CloudSyncMetadata {
  if (typeof window === 'undefined' || !userId) {
    return {
      userId: userId || '',
      userEmail: null,
      lastCloudSyncedAt: null,
      lastCloudSyncedIso: null,
      syncedHashes: {},
    };
  }
  try {
    const raw = localStorage.getItem(`${CLOUD_SYNC_META_STORAGE_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudSyncMetadata>;
      return {
        userId,
        userEmail: parsed.userEmail || null,
        lastCloudSyncedAt: parsed.lastCloudSyncedAt || null,
        lastCloudSyncedIso: parsed.lastCloudSyncedIso || null,
        syncedHashes:
          parsed.syncedHashes && typeof parsed.syncedHashes === 'object'
            ? parsed.syncedHashes
            : {},
      };
    }
  } catch {}
  return {
    userId,
    userEmail: null,
    lastCloudSyncedAt: null,
    lastCloudSyncedIso: null,
    syncedHashes: {},
  };
}

export function saveCloudSyncMeta(meta: CloudSyncMetadata): void {
  if (typeof window === 'undefined' || !meta.userId) return;
  try {
    localStorage.setItem(
      `${CLOUD_SYNC_META_STORAGE_KEY}_${meta.userId}`,
      JSON.stringify(meta)
    );
  } catch {}
}

export function collectSyncableLocalRecords(
  currentRecord: RitualProgressRecord
): Record<string, RitualProgressRecord> {
  const all = getAllLocalRitualRecords();
  if (currentRecord?.dateKey && hasRitualRecordContent(currentRecord)) {
    all[currentRecord.dateKey] = currentRecord;
  }
  const filtered: Record<string, RitualProgressRecord> = {};
  Object.entries(all).forEach(([dateKey, rec]) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && rec && hasRitualRecordContent(rec)) {
      filtered[dateKey] = { ...rec, dateKey };
    }
  });
  return filtered;
}

export function computeCloudSyncSnapshot(params: {
  user: User | null;
  isOnline: boolean;
  isSyncing: boolean;
  currentRecord: RitualProgressRecord;
  activeSankalpa: ActiveSankalpaSummary;
  errorMessage: string | null;
}): CloudSyncSnapshot {
  const { user, isOnline, isSyncing, currentRecord, activeSankalpa, errorMessage } =
    params;

  const syncable = collectSyncableLocalRecords(currentRecord);
  const dateKeys = Object.keys(syncable).sort((a, b) => b.localeCompare(a));
  const totalJournalsCount = dateKeys.reduce(
    (sum, dk) => sum + Object.keys(syncable[dk]?.journals || {}).length,
    0
  );

  if (!user) {
    return {
      state: 'auth_required',
      isSignedIn: false,
      userEmail: null,
      userDisplayName: null,
      pendingDates: dateKeys,
      syncedDates: [],
      totalTrackedDates: dateKeys.length,
      totalJournalsCount,
      pendingJournalsCount: totalJournalsCount,
      lastCloudSyncedAt: null,
      errorMessage,
    };
  }

  const meta = loadCloudSyncMeta(user.uid);
  const pendingDates: string[] = [];
  const syncedDates: string[] = [];
  let pendingJournalsCount = 0;

  dateKeys.forEach((dk) => {
    const rec = syncable[dk];
    const payload = buildSanitizedCloudPayload(user.uid, rec, activeSankalpa);
    if (meta.syncedHashes[dk] === payload.payloadHash) {
      syncedDates.push(dk);
    } else {
      pendingDates.push(dk);
      pendingJournalsCount += Object.keys(rec.journals || {}).length;
    }
  });

  let state: CloudSyncState = 'synced';
  if (isSyncing) {
    state = 'syncing';
  } else if (errorMessage) {
    state = 'error';
  } else if (!isOnline) {
    state = pendingDates.length > 0 ? 'offline' : 'synced';
  } else if (pendingDates.length > 0) {
    state = 'pending';
  }

  return {
    state,
    isSignedIn: true,
    userEmail: user.email,
    userDisplayName: user.displayName,
    pendingDates,
    syncedDates,
    totalTrackedDates: dateKeys.length,
    totalJournalsCount,
    pendingJournalsCount,
    lastCloudSyncedAt: meta.lastCloudSyncedAt,
    errorMessage,
  };
}

async function withNetworkTimeout<T>(
  promise: Promise<T>,
  ms = LOW_CONNECTIVITY_TIMEOUT_MS
): Promise<T> {
  let timeoutId: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(() => {
          reject(
            new Error(
              'Low-connectivity timeout while reaching cloud storage. Local copy is safe — tap Force Sync when signal strengthens.'
            )
          );
        }, ms);
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  }
}

export async function syncRitualLogsToCloud(params: {
  user: User;
  currentRecord: RitualProgressRecord;
  activeSankalpa: ActiveSankalpaSummary;
  forceAllRecent?: boolean;
}): Promise<{
  uploadedCount: number;
  syncedAtDisplay: string;
  hashes: Record<string, string>;
}> {
  const { user, currentRecord, activeSankalpa, forceAllRecent = false } = params;

  if (!user.emailVerified) {
    throw new Error(
      'Your Google account email must be verified before cloud ritual sync can proceed.'
    );
  }

  const syncable = collectSyncableLocalRecords(currentRecord);
  const meta = loadCloudSyncMeta(user.uid);
  const nextHashes = { ...meta.syncedHashes };

  // Sort newest first; sync all pending OR up to 14 recent days if forceAllRecent
  const sortedDates = Object.keys(syncable).sort((a, b) => b.localeCompare(a));
  const targetDates = sortedDates.filter((dk, idx) => {
    const payload = buildSanitizedCloudPayload(user.uid, syncable[dk], activeSankalpa);
    const isDirty = meta.syncedHashes[dk] !== payload.payloadHash;
    return isDirty || (forceAllRecent && idx < 14);
  });

  let uploadedCount = 0;

  for (const dateKey of targetDates) {
    const rec = syncable[dateKey];
    const payload = buildSanitizedCloudPayload(user.uid, rec, activeSankalpa);
    const docPath = `users/${user.uid}/ritual_logs/${dateKey}`;
    const docRef = doc(db, 'users', user.uid, 'ritual_logs', dateKey);

    try {
      const existingSnap = await withNetworkTimeout(getDoc(docRef));
      if (!existingSnap.exists()) {
        await withNetworkTimeout(
          setDoc(docRef, {
            ...payload,
            createdAt: serverTimestamp(),
            syncedAt: serverTimestamp(),
          })
        );
      } else {
        await withNetworkTimeout(
          updateDoc(docRef, {
            pilgrimName: payload.pilgrimName,
            ghatName: payload.ghatName,
            completedCount: payload.completedCount,
            journalCount: payload.journalCount,
            streakDays: payload.streakDays,
            circumambulationsDone: payload.circumambulationsDone,
            meditationMinutesDone: payload.meditationMinutesDone,
            completedRitualIds: payload.completedRitualIds,
            journalEntries: payload.journalEntries,
            payloadHash: payload.payloadHash,
            clientUpdatedAt: payload.clientUpdatedAt,
            syncedAt: serverTimestamp(),
          })
        );
      }
      nextHashes[dateKey] = payload.payloadHash;
      uploadedCount += 1;
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('permission')) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
      throw err;
    }
  }

  const now = new Date();
  const syncedAtDisplay = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  saveCloudSyncMeta({
    userId: user.uid,
    userEmail: user.email,
    lastCloudSyncedAt: syncedAtDisplay,
    lastCloudSyncedIso: now.toISOString(),
    syncedHashes: nextHashes,
  });

  return {
    uploadedCount,
    syncedAtDisplay,
    hashes: nextHashes,
  };
}

export async function refreshCloudSyncHashes(user: User): Promise<Record<string, string>> {
  const path = `users/${user.uid}/ritual_logs`;
  try {
    const q = query(collection(db, 'users', user.uid, 'ritual_logs'), where('userId', '==', user.uid));
    const snap = await withNetworkTimeout(getDocs(q));
    const meta = loadCloudSyncMeta(user.uid);
    const updatedHashes = { ...meta.syncedHashes };
    snap.forEach((d) => {
      const data = d.data();
      if (typeof data?.payloadHash === 'string' && d.id) {
        updatedHashes[d.id] = data.payloadHash;
      }
    });
    saveCloudSyncMeta({
      ...meta,
      userId: user.uid,
      userEmail: user.email,
      syncedHashes: updatedHashes,
    });
    return updatedHashes;
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.toLowerCase().includes('permission')) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
    return loadCloudSyncMeta(user.uid).syncedHashes;
  }
}
