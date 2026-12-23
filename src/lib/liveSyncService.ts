import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { EmergencyIncident, GhatAmenitiesStatus, HolyDipPass, MissingPerson } from '../types';
import { getPassVerificationCode } from './passQrUtils';

const OFFLINE_QUEUE_KEY = 'pushkar_offline_sync_queue_v1';

export type SyncMethod = 'POST' | 'PATCH' | 'DELETE';

export interface AuthorityOfficerRecord {
  email: string;
  displayName: string;
  role: 'super_admin' | 'commander' | 'gate_volunteer' | 'medical_officer';
  agency:
    | 'police_sdrf'
    | 'health_medical'
    | 'municipal_corporation'
    | 'transport_apsrtc'
    | 'endowments_temple';
  assignedGhat?: string;
  active: boolean;
  addedBy: string;
  updatedAt?: string;
}

export interface AuthoritySessionResult {
  authorized: boolean;
  officer?: AuthorityOfficerRecord;
  email?: string;
  error?: string;
}

export interface QueuedSyncAction {
  id: string;
  endpoint: string;
  method: SyncMethod;
  body?: unknown;
  createdAt: string;
}

export interface GhatTelemetryOverridePayload {
  gateState?: 'open' | 'pulsed_entry' | 'closed_full' | 'vip_hold';
  bathingSuspended?: boolean;
  riverFlowCumecs?: number;
  sdrfBoatsDeployed?: number;
  volunteersOnDuty?: number;
  amenitiesStatus?: {
    ladiesChanging?: 'available' | 'busy' | 'full';
    toilets?: 'clean' | 'busy' | 'maintenance';
    drinkingWaterOrs?: 'available' | 'low';
    annadanamFood?: 'serving' | 'closed';
    wheelchairsAvailable?: number;
  };
}

export interface LiveBootstrapPayload {
  passes: HolyDipPass[];
  missingPersons: MissingPerson[];
  incidents: EmergencyIncident[];
  authorityOfficers?: AuthorityOfficerRecord[];
  ghatControl?: {
    activeSurgeName: string | null;
    vipHoldbackActive: boolean;
    diversionActive: boolean;
    ghatOverrides?: Record<string, GhatTelemetryOverridePayload>;
  };
  totalPilgrimsToday: number;
  serverTime: string;
  connectedClients?: number;
}

export async function getAuthBearerHeaders(
  extraHeaders?: Record<string, string>
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extraHeaders || {}) };
  try {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // ignore token lookup error
  }
  return headers;
}

export async function authorizedFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const baseHeaders: Record<string, string> = {};
  if (init.headers) {
    new Headers(init.headers).forEach((val, key) => {
      baseHeaders[key] = val;
    });
  }
  const mergedHeaders = await getAuthBearerHeaders(baseHeaders);
  return fetch(input, { ...init, headers: mergedHeaders });
}

export async function checkAuthoritySession(): Promise<AuthoritySessionResult> {
  if (!auth.currentUser) {
    return { authorized: false, error: 'Please sign in with your official Google account.' };
  }
  try {
    const res = await authorizedFetch('/api/authority/session');
    const data = (await res.json()) as AuthoritySessionResult;
    if (!res.ok) {
      return {
        authorized: false,
        email: data.email || auth.currentUser.email || undefined,
        error: data.error || `Access denied (HTTP ${res.status})`,
      };
    }
    return data;
  } catch {
    const email = auth.currentUser.email?.toLowerCase();
    if (email === 'saitagore348@gmail.com' && auth.currentUser.emailVerified) {
      return {
        authorized: true,
        officer: {
          email,
          displayName: auth.currentUser.displayName || 'Chief Incident Commander',
          role: 'super_admin',
          agency: 'police_sdrf',
          assignedGhat: 'All Sectors (Offline Verified)',
          active: true,
          addedBy: 'system',
        },
      };
    }
    if (email && auth.currentUser.emailVerified) {
      try {
        const inviteSnap = await getDoc(doc(db, 'authority_invites', email));
        if (inviteSnap.exists()) {
          const data = inviteSnap.data() as AuthorityOfficerRecord;
          if (data.active) {
            return {
              authorized: true,
              officer: data,
            };
          }
        }
      } catch {
        // ignore Firestore lookup failure when offline
      }
    }
    return {
      authorized: false,
      email: email || undefined,
      error: 'Unable to reach Authority verification server.',
    };
  }
}

export interface UnifiedAuthSessionResult {
  authenticated: boolean;
  portalRole?: 'customer' | 'developer';
  isAuthority?: boolean;
  officer?: AuthorityOfficerRecord | null;
  user?: {
    uid: string;
    email: string;
    emailVerified: boolean;
    name?: string;
  };
  error?: string;
}

export interface UserAccountProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  portalPreference: 'customer' | 'developer';
  preferredLanguage: 'en' | 'te' | 'hi' | 'mr';
  homeCity?: string;
  phone?: string;
}

export async function checkUnifiedAuthSession(): Promise<UnifiedAuthSessionResult> {
  if (!auth.currentUser) {
    return { authenticated: false, error: 'Not signed in.' };
  }
  try {
    const res = await authorizedFetch('/api/auth/session');
    const data = (await res.json()) as UnifiedAuthSessionResult;
    if (!res.ok) {
      return {
        authenticated: false,
        error: data.error || `Session verification failed (HTTP ${res.status})`,
      };
    }
    return data;
  } catch {
    return {
      authenticated: Boolean(auth.currentUser?.emailVerified),
      portalRole:
        auth.currentUser?.email?.toLowerCase() === 'saitagore348@gmail.com'
          ? 'developer'
          : 'customer',
      user: {
        uid: auth.currentUser.uid,
        email: auth.currentUser.email || '',
        emailVerified: auth.currentUser.emailVerified,
        name: auth.currentUser.displayName || undefined,
      },
    };
  }
}

export async function fetchCustomerMyRecords(): Promise<{
  passes: HolyDipPass[];
  missingPersons: MissingPerson[];
  incidents: EmergencyIncident[];
} | null> {
  if (!auth.currentUser || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return null;
  }
  try {
    const res = await authorizedFetch('/api/customer/my-records');
    if (!res.ok) return null;
    const data = await res.json();
    return {
      passes: Array.isArray(data.passes) ? data.passes : [],
      missingPersons: Array.isArray(data.missingPersons) ? data.missingPersons : [],
      incidents: Array.isArray(data.incidents) ? data.incidents : [],
    };
  } catch {
    return null;
  }
}

export async function upsertUserAccountProfile(params: {
  portalPreference: 'customer' | 'developer';
  preferredLanguage: 'en' | 'te' | 'hi' | 'mr';
  homeCity?: string;
  phone?: string;
}): Promise<UserAccountProfileDoc | null> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return null;

  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email.split('@')[0] || 'Pilgrim').slice(0, 100);
  const cleanLang = (['en', 'te', 'hi', 'mr'].includes(params.preferredLanguage)
    ? params.preferredLanguage
    : 'en') as 'en' | 'te' | 'hi' | 'mr';

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        displayName,
        portalPreference: params.portalPreference,
        preferredLanguage: cleanLang,
        ...(params.homeCity ? { homeCity: params.homeCity.slice(0, 100) } : {}),
        ...(params.phone ? { phone: params.phone.slice(0, 30) } : {}),
        lastLoginAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid: user.uid,
        email: user.email.slice(0, 150),
        displayName,
        portalPreference: params.portalPreference,
        preferredLanguage: cleanLang,
        ...(params.homeCity ? { homeCity: params.homeCity.slice(0, 100) } : {}),
        ...(params.phone ? { phone: params.phone.slice(0, 30) } : {}),
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    }
    return {
      uid: user.uid,
      email: user.email,
      displayName,
      portalPreference: params.portalPreference,
      preferredLanguage: cleanLang,
      homeCity: params.homeCity,
      phone: params.phone,
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Structured Firestore error logged; continue gracefully
    }
    return null;
  }
}

export async function fetchAuthorityBootstrap(): Promise<LiveBootstrapPayload | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  if (!auth.currentUser) return null;
  try {
    const res = await authorizedFetch('/api/authority/bootstrap');
    if (!res.ok) return null;
    return (await res.json()) as LiveBootstrapPayload;
  } catch {
    return null;
  }
}

export async function addAuthorityOfficerApi(
  officer: Omit<AuthorityOfficerRecord, 'addedBy' | 'updatedAt'>
): Promise<{ officers?: AuthorityOfficerRecord[]; error?: string }> {
  try {
    const res = await authorizedFetch('/api/authority/officers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(officer),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error || 'Could not update officer roster' };
    }
    // Mirror to Firestore authority_invites collection
    if (auth.currentUser && auth.currentUser.email?.toLowerCase() === 'saitagore348@gmail.com') {
      const normalizedEmail = officer.email.trim().toLowerCase();
      try {
        await setDoc(doc(db, 'authority_invites', normalizedEmail), {
          email: normalizedEmail,
          displayName: officer.displayName.slice(0, 100),
          role: officer.role,
          agency: officer.agency,
          assignedGhat: (officer.assignedGhat || 'All Sectors').slice(0, 100),
          active: officer.active,
          addedBy: auth.currentUser.email,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.warn('Firestore authority_invites sync skipped:', err);
      }
    }
    return { officers: data.officers };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function removeAuthorityOfficerApi(
  email: string
): Promise<{ officers?: AuthorityOfficerRecord[]; error?: string }> {
  const normalized = email.trim().toLowerCase();
  try {
    const res = await authorizedFetch(`/api/authority/officers/${encodeURIComponent(normalized)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error || 'Could not remove officer' };
    }
    if (auth.currentUser && auth.currentUser.email?.toLowerCase() === 'saitagore348@gmail.com') {
      try {
        await deleteDoc(doc(db, 'authority_invites', normalized));
      } catch (err) {
        console.warn('Firestore authority_invites delete skipped:', err);
      }
    }
    return { officers: data.officers };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Network error' };
  }
}

// Mirror Pilgrim/Authority actions into Firestore when authenticated
export async function mirrorPassToFirestore(pass: HolyDipPass): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `passes/${pass.id}`;
  try {
    await setDoc(
      doc(db, 'passes', pass.id),
      {
        passId: pass.id.slice(0, 64),
        userId: user.uid,
        pilgrimName: pass.pilgrimName.slice(0, 100),
        pilgrimPhone: (pass.pilgrimPhone || '').slice(0, 20),
        partySize: Math.max(1, Math.min(25, Number(pass.partySize) || 1)),
        date: pass.date.slice(0, 50),
        timeSlot: pass.timeSlot.slice(0, 50),
        ghatId: pass.ghatId.slice(0, 50),
        ghatName: pass.ghatName.slice(0, 100),
        verificationCode: getPassVerificationCode(pass).slice(0, 24),
        status: pass.status === 'scanned_entered' || pass.status === 'cancelled' ? pass.status : 'active',
        specialAssistance: Boolean(pass.specialAssistance),
        ...(pass.preferredLanguage ? { preferredLanguage: pass.preferredLanguage } : {}),
        ...(pass.familyMeetingPoint ? { familyMeetingPoint: pass.familyMeetingPoint.slice(0, 120) } : {}),
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged structured FirestoreErrorInfo; local + Express persistence remains intact
    }
  }
}

export async function mirrorGhatTelemetryToFirestore(
  ghatId: string,
  payload: {
    gateState: 'open' | 'pulsed_entry' | 'closed_full' | 'vip_hold';
    bathingSuspended: boolean;
    riverFlowCumecs?: number;
    sdrfBoatsDeployed?: number;
    volunteersOnDuty?: number;
    amenitiesStatus?: Partial<GhatAmenitiesStatus>;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanGhatId = ghatId.slice(0, 64);
  const path = `ghat_telemetry/${cleanGhatId}`;
  const cleanAmenities = payload.amenitiesStatus
    ? {
        ...(payload.amenitiesStatus.ladiesChanging
          ? { ladiesChanging: payload.amenitiesStatus.ladiesChanging }
          : {}),
        ...(payload.amenitiesStatus.toilets ? { toilets: payload.amenitiesStatus.toilets } : {}),
        ...(payload.amenitiesStatus.drinkingWaterOrs
          ? { drinkingWaterOrs: payload.amenitiesStatus.drinkingWaterOrs }
          : {}),
        ...(payload.amenitiesStatus.annadanamFood
          ? { annadanamFood: payload.amenitiesStatus.annadanamFood }
          : {}),
        ...(typeof payload.amenitiesStatus.wheelchairsAvailable === 'number'
          ? {
              wheelchairsAvailable: Math.max(
                0,
                Math.min(200, Math.round(payload.amenitiesStatus.wheelchairsAvailable))
              ),
            }
          : {}),
      }
    : undefined;

  try {
    await setDoc(
      doc(db, 'ghat_telemetry', cleanGhatId),
      {
        ghatId: cleanGhatId,
        gateState: payload.gateState,
        bathingSuspended: Boolean(payload.bathingSuspended),
        ...(typeof payload.riverFlowCumecs === 'number'
          ? { riverFlowCumecs: Math.max(0, Math.min(500000, Math.round(payload.riverFlowCumecs))) }
          : {}),
        ...(typeof payload.sdrfBoatsDeployed === 'number'
          ? { sdrfBoatsDeployed: Math.max(0, Math.min(100, Math.round(payload.sdrfBoatsDeployed))) }
          : {}),
        ...(typeof payload.volunteersOnDuty === 'number'
          ? { volunteersOnDuty: Math.max(0, Math.min(2000, Math.round(payload.volunteersOnDuty))) }
          : {}),
        ...(cleanAmenities && Object.keys(cleanAmenities).length > 0
          ? { amenitiesStatus: cleanAmenities }
          : {}),
        updatedBy: (user.email || user.uid).slice(0, 150),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Structured Firestore context logged; Express + SSE fallback continues
    }
  }
}

export function subscribeFirestoreGhatTelemetry(
  onTelemetry: (overrides: Record<string, GhatTelemetryOverridePayload>) => void
): () => void {
  const q = query(collection(db, 'ghat_telemetry'), limit(40));
  return onSnapshot(
    q,
    (snapshot) => {
      const overrides: Record<string, GhatTelemetryOverridePayload> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, any>;
        const ghatId = String(d.ghatId || docSnap.id);
        overrides[ghatId] = {
          gateState: d.gateState,
          bathingSuspended: Boolean(d.bathingSuspended),
          ...(typeof d.riverFlowCumecs === 'number' ? { riverFlowCumecs: d.riverFlowCumecs } : {}),
          ...(typeof d.sdrfBoatsDeployed === 'number' ? { sdrfBoatsDeployed: d.sdrfBoatsDeployed } : {}),
          ...(typeof d.volunteersOnDuty === 'number' ? { volunteersOnDuty: d.volunteersOnDuty } : {}),
          ...(d.amenitiesStatus && typeof d.amenitiesStatus === 'object'
            ? { amenitiesStatus: d.amenitiesStatus }
            : {}),
        };
      });
      if (Object.keys(overrides).length > 0) {
        onTelemetry(overrides);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'ghat_telemetry');
      } catch {
        // Offline or permission fallback continues via Express/SSE
      }
    }
  );
}

export function subscribeFirestorePassesAndIncidents(params: {
  uid: string;
  isAuthority: boolean;
  onPasses: (passes: HolyDipPass[]) => void;
  onIncidents: (incidents: EmergencyIncident[]) => void;
}): () => void {
  const passQuery = params.isAuthority
    ? query(collection(db, 'passes'), limit(120))
    : query(collection(db, 'passes'), where('userId', '==', params.uid), limit(50));

  const incidentQuery = params.isAuthority
    ? query(collection(db, 'incidents'), limit(120))
    : query(collection(db, 'incidents'), where('reporterUid', '==', params.uid), limit(50));

  const unsubPasses = onSnapshot(
    passQuery,
    (snap) => {
      const list: HolyDipPass[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, any>;
        list.push({
          id: String(data.passId || d.id),
          ghatId: String(data.ghatId || ''),
          ghatName: String(data.ghatName || data.ghatId || ''),
          timeSlot: String(data.timeSlot || ''),
          partySize: Number(data.partySize) || 1,
          date: String(data.date || ''),
          issuedAt: String(data.createdAt || 'Synced'),
          qrCodeString: String(data.verificationCode || data.passId || d.id),
          verificationCode: data.verificationCode ? String(data.verificationCode) : undefined,
          status:
            data.status === 'scanned_entered' || data.status === 'cancelled'
              ? data.status
              : 'active',
          pilgrimName: String(data.pilgrimName || 'Pilgrim'),
          pilgrimPhone: String(data.pilgrimPhone || ''),
          specialAssistance: Boolean(data.specialAssistance),
          preferredLanguage: data.preferredLanguage,
          familyMeetingPoint: data.familyMeetingPoint,
          scannedAt: data.scannedAt,
          scannedBy: data.scannedBy,
        });
      });
      if (list.length > 0) params.onPasses(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'passes');
      } catch {
        // Structured context logged
      }
    }
  );

  const unsubIncidents = onSnapshot(
    incidentQuery,
    (snap) => {
      const list: EmergencyIncident[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, any>;
        list.push({
          id: String(data.id || d.id),
          ghatId: String(data.ghatId || ''),
          ghatName: String(data.ghatName || ''),
          type: data.type || 'medical',
          priority: data.priority || 'high',
          timestamp: String(data.timestamp || ''),
          callerName: String(data.callerName || ''),
          callerPhone: String(data.callerPhone || ''),
          locationDesc: String(data.locationDesc || ''),
          status: data.status || 'reported',
          assignedUnit: data.assignedUnit,
          details: String(data.details || ''),
        });
      });
      if (list.length > 0) params.onIncidents(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'incidents');
      } catch {
        // Structured context logged
      }
    }
  );

  return () => {
    unsubPasses();
    unsubIncidents();
  };
}

export async function mirrorIncidentToFirestore(incident: EmergencyIncident): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `incidents/${incident.id}`;
  try {
    await setDoc(
      doc(db, 'incidents', incident.id),
      {
        id: incident.id.slice(0, 64),
        reporterUid: user.uid,
        ghatId: incident.ghatId.slice(0, 64),
        ghatName: incident.ghatName.slice(0, 100),
        type: incident.type,
        priority: incident.priority,
        callerName: (incident.callerName || '').slice(0, 100),
        callerPhone: (incident.callerPhone || '').slice(0, 30),
        locationDesc: (incident.locationDesc || '').slice(0, 200),
        details: (incident.details || '').slice(0, 1000),
        status: incident.status,
        ...(incident.assignedUnit ? { assignedUnit: incident.assignedUnit.slice(0, 100) } : {}),
        timestamp: incident.timestamp.slice(0, 50),
      },
      { merge: true }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged structured context; Express + local store preserves state
    }
  }
}

export async function updateIncidentStatusInFirestore(
  incidentId: string,
  updates: { status?: EmergencyIncident['status']; assignedUnit?: string }
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `incidents/${incidentId}`;
  try {
    await updateDoc(doc(db, 'incidents', incidentId), {
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.assignedUnit ? { assignedUnit: updates.assignedUnit.slice(0, 100) } : {}),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } catch {
      // Logged structured context
    }
  }
}

export function loadOfflineSyncQueue(): QueuedSyncAction[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOfflineSyncQueue(queue: QueuedSyncAction[]) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue.slice(-100)));
  } catch {
    // ignore quota limits
  }
}

export function enqueueOfflineSyncAction(
  endpoint: string,
  method: SyncMethod,
  body?: unknown
): QueuedSyncAction[] {
  const next: QueuedSyncAction = {
    id: `SYNC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    endpoint,
    method,
    body,
    createdAt: new Date().toISOString(),
  };
  const updated = [...loadOfflineSyncQueue(), next];
  saveOfflineSyncQueue(updated);
  return updated;
}

export async function dispatchOrQueueSync(
  endpoint: string,
  method: SyncMethod,
  body?: unknown
): Promise<{ synced: boolean; queuedCount: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const q = enqueueOfflineSyncAction(endpoint, method, body);
    return { synced: false, queuedCount: q.length };
  }

  try {
    const res = await authorizedFetch(endpoint, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return { synced: true, queuedCount: loadOfflineSyncQueue().length };
  } catch {
    const q = enqueueOfflineSyncAction(endpoint, method, body);
    return { synced: false, queuedCount: q.length };
  }
}

export async function flushOfflineSyncQueue(): Promise<{
  flushed: number;
  remaining: number;
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const q = loadOfflineSyncQueue();
    return { flushed: 0, remaining: q.length };
  }

  const queue = loadOfflineSyncQueue();
  if (queue.length === 0) {
    return { flushed: 0, remaining: 0 };
  }

  const remaining: QueuedSyncAction[] = [];
  let flushed = 0;

  for (const item of queue) {
    try {
      const res = await authorizedFetch(item.endpoint, {
        method: item.method,
        headers: item.body ? { 'Content-Type': 'application/json' } : undefined,
        body: item.body ? JSON.stringify(item.body) : undefined,
      });
      if (!res.ok) {
        remaining.push(item);
      } else {
        flushed += 1;
      }
    } catch {
      remaining.push(item);
    }
  }

  saveOfflineSyncQueue(remaining);
  return { flushed, remaining: remaining.length };
}

export async function fetchLiveBootstrap(): Promise<LiveBootstrapPayload | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const res = await fetch('/api/live/bootstrap');
    if (!res.ok) return null;
    return (await res.json()) as LiveBootstrapPayload;
  } catch {
    return null;
  }
}

export function subscribeLiveStream(handlers: {
  onConnect?: () => void;
  onPassUpdated?: (pass: HolyDipPass) => void;
  onPassDeleted?: (id: string) => void;
  onPassScanned?: (payload: { pass: HolyDipPass; totalPilgrimsToday?: number }) => void;
  onMissingUpdated?: (person: MissingPerson) => void;
  onIncidentUpdated?: (incident: EmergencyIncident) => void;
  onGhatControlUpdated?: (control: {
    activeSurgeName: string | null;
    vipHoldbackActive: boolean;
    diversionActive: boolean;
    ghatOverrides?: Record<string, GhatTelemetryOverridePayload>;
  }) => void;
  onRosterUpdated?: (officers: AuthorityOfficerRecord[]) => void;
  onError?: () => void;
}): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  let closed = false;
  let es: EventSource | null = null;

  try {
    es = new EventSource('/api/live/stream');

    es.addEventListener('connected', () => {
      if (!closed) handlers.onConnect?.();
    });

    es.addEventListener('pass_updated', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as HolyDipPass;
        handlers.onPassUpdated?.(data);
      } catch {}
    });

    es.addEventListener('pass_deleted', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as { id: string };
        if (data.id) handlers.onPassDeleted?.(data.id);
      } catch {}
    });

    es.addEventListener('pass_scanned', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          pass: HolyDipPass;
          totalPilgrimsToday?: number;
        };
        if (data.pass) handlers.onPassScanned?.(data);
      } catch {}
    });

    es.addEventListener('missing_updated', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as MissingPerson;
        handlers.onMissingUpdated?.(data);
      } catch {}
    });

    es.addEventListener('incident_updated', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as EmergencyIncident;
        handlers.onIncidentUpdated?.(data);
      } catch {}
    });

    es.addEventListener('ghat_control_updated', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          activeSurgeName: string | null;
          vipHoldbackActive: boolean;
          diversionActive: boolean;
          ghatOverrides?: Record<string, GhatTelemetryOverridePayload>;
        };
        handlers.onGhatControlUpdated?.(data);
      } catch {}
    });

    es.addEventListener('authority_roster_updated', (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as AuthorityOfficerRecord[];
        if (Array.isArray(data)) handlers.onRosterUpdated?.(data);
      } catch {}
    });

    es.onerror = () => {
      if (!closed) handlers.onError?.();
    };
  } catch {
    handlers.onError?.();
  }

  return () => {
    closed = true;
    es?.close();
  };
}
