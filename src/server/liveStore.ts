import fs from 'fs';
import path from 'path';
import type { Response } from 'express';

export interface ServerAuthorityOfficer {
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
  updatedAt: string;
}

export interface ServerPassRecord {
  id: string;
  userId?: string;
  pilgrimName: string;
  pilgrimPhone: string;
  partySize: number;
  date: string;
  timeSlot: string;
  ghatId: string;
  ghatName: string;
  qrCodeString: string;
  verificationCode?: string;
  specialAssistance: boolean;
  preferredLanguage?: 'en' | 'te' | 'hi' | 'mr';
  familyMeetingPoint?: string;
  issuedAt: string;
  status: 'active' | 'scanned_entered' | 'used' | 'cancelled';
  scannedAt?: string;
  scannedBy?: string;
}

export interface ServerMissingRecord {
  id: string;
  reporterUid?: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  lastSeenGhat: string;
  clothingDesc: string;
  contactPhone: string;
  status: 'searching' | 'located' | 'reunited';
  reportedAt: string;
  spokenLanguages: string[];
  nativePlace: string;
}

export interface ServerIncidentRecord {
  id: string;
  reporterUid?: string;
  ghatId: string;
  ghatName: string;
  type: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  timestamp: string;
  callerName: string;
  callerPhone: string;
  locationDesc: string;
  status: 'reported' | 'dispatched' | 'en_route' | 'on_scene' | 'resolved';
  assignedUnit?: string;
  details: string;
  reportedLatLong?: string;
}

export interface ServerScanLogRecord {
  scanId: string;
  passId: string;
  verificationCode: string;
  gateStation: string;
  volunteerName: string;
  result: 'VALID_ENTRY' | 'ALREADY_USED' | 'WRONG_GHAT' | 'INVALID_CODE';
  timestamp: string;
}

export interface ServerGhatOverride {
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

export interface ServerGhatControlSnapshot {
  activeSurgeName: string | null;
  vipHoldbackActive: boolean;
  diversionActive: boolean;
  ghatOverrides?: Record<string, ServerGhatOverride>;
  updatedBy?: string;
  updatedAt: string;
}

interface PersistedLiveState {
  authorityOfficers: ServerAuthorityOfficer[];
  passes: ServerPassRecord[];
  missingPersons: ServerMissingRecord[];
  incidents: ServerIncidentRecord[];
  scans: ServerScanLogRecord[];
  ghatControl: ServerGhatControlSnapshot;
  totalPilgrimsToday: number;
  updatedAt: string;
}

const CHIEF_ADMIN_EMAIL = 'saitagore348@gmail.com';
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'pushkar-live-state.json');

const DEFAULT_OFFICERS: ServerAuthorityOfficer[] = [
  {
    email: CHIEF_ADMIN_EMAIL,
    displayName: 'Chief Incident Commander',
    role: 'super_admin',
    agency: 'police_sdrf',
    assignedGhat: 'All Sectors (Central Command)',
    active: true,
    addedBy: 'system',
    updatedAt: new Date().toISOString(),
  },
];

const DEFAULT_STATE: PersistedLiveState = {
  authorityOfficers: DEFAULT_OFFICERS,
  passes: [
    {
      id: 'PS-2027-GD-8492',
      pilgrimName: 'K. Satyanarayana & Family',
      pilgrimPhone: '+91 98480 12345',
      partySize: 4,
      date: '14 July 2027 (Day 1)',
      timeSlot: '06:00 AM - 08:30 AM',
      ghatId: 'saraswati-ghat',
      ghatName: 'Saraswati Ghat',
      qrCodeString: 'PS2027-GD-8492-SARASWATI-4PAX-VALID',
      verificationCode: 'PK-849201',
      specialAssistance: false,
      issuedAt: 'Yesterday 08:00 PM',
      status: 'active',
    },
  ],
  missingPersons: [],
  incidents: [],
  scans: [],
  ghatControl: {
    activeSurgeName: null,
    vipHoldbackActive: false,
    diversionActive: false,
    ghatOverrides: {},
    updatedAt: new Date().toISOString(),
  },
  totalPilgrimsToday: 482450,
  updatedAt: new Date().toISOString(),
};

function ensureChiefAdmin(officers: ServerAuthorityOfficer[]): ServerAuthorityOfficer[] {
  const map = new Map<string, ServerAuthorityOfficer>();
  officers.forEach((o) => {
    if (o && o.email) {
      map.set(o.email.trim().toLowerCase(), {
        ...o,
        email: o.email.trim().toLowerCase(),
      });
    }
  });
  const existingChief = map.get(CHIEF_ADMIN_EMAIL);
  map.set(CHIEF_ADMIN_EMAIL, {
    ...(existingChief || DEFAULT_OFFICERS[0]),
    email: CHIEF_ADMIN_EMAIL,
    role: 'super_admin',
    active: true,
  });
  return Array.from(map.values());
}

function loadInitialState(): PersistedLiveState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedLiveState>;
      return {
        authorityOfficers: ensureChiefAdmin(
          Array.isArray(parsed.authorityOfficers) ? parsed.authorityOfficers : DEFAULT_OFFICERS
        ),
        passes:
          Array.isArray(parsed.passes) && parsed.passes.length > 0
            ? parsed.passes
            : DEFAULT_STATE.passes,
        missingPersons: Array.isArray(parsed.missingPersons) ? parsed.missingPersons : [],
        incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
        scans: Array.isArray(parsed.scans) ? parsed.scans : [],
        ghatControl: parsed.ghatControl || DEFAULT_STATE.ghatControl,
        totalPilgrimsToday:
          typeof parsed.totalPilgrimsToday === 'number'
            ? parsed.totalPilgrimsToday
            : DEFAULT_STATE.totalPilgrimsToday,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch (err) {
    console.warn('Live state load warning, starting with defaults:', err);
  }
  return { ...DEFAULT_STATE };
}

const liveState: PersistedLiveState = loadInitialState();
const sseClients = new Set<Response>();

function persistState() {
  liveState.updatedAt = new Date().toISOString();
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(liveState, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist live state file:', err);
  }
}

function maskPhone(phone: string | undefined): string {
  if (!phone) return 'Verified Help Desk';
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 3)}****${digits.slice(-2)}`;
}

export function lookupAuthorityOfficer(email: string): ServerAuthorityOfficer | null {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return null;
  const found = liveState.authorityOfficers.find(
    (o) => o.email.toLowerCase() === normalized && o.active
  );
  return found || null;
}

export function listAuthorityOfficers(): ServerAuthorityOfficer[] {
  return liveState.authorityOfficers;
}

export function upsertAuthorityOfficer(
  officer: Omit<ServerAuthorityOfficer, 'updatedAt'>
): ServerAuthorityOfficer {
  const normalizedEmail = officer.email.trim().toLowerCase();
  const isChief = normalizedEmail === CHIEF_ADMIN_EMAIL;
  const record: ServerAuthorityOfficer = {
    ...officer,
    email: normalizedEmail,
    role: isChief ? 'super_admin' : officer.role,
    active: isChief ? true : officer.active,
    updatedAt: new Date().toISOString(),
  };

  const idx = liveState.authorityOfficers.findIndex(
    (o) => o.email.toLowerCase() === normalizedEmail
  );
  if (idx >= 0) {
    liveState.authorityOfficers[idx] = record;
  } else {
    liveState.authorityOfficers = [...liveState.authorityOfficers, record];
  }
  liveState.authorityOfficers = ensureChiefAdmin(liveState.authorityOfficers);
  persistState();
  broadcastLiveEvent('authority_roster_updated', liveState.authorityOfficers);
  return record;
}

export function removeAuthorityOfficer(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized === CHIEF_ADMIN_EMAIL) return false;
  const prevLen = liveState.authorityOfficers.length;
  liveState.authorityOfficers = liveState.authorityOfficers.filter(
    (o) => o.email.toLowerCase() !== normalized
  );
  if (liveState.authorityOfficers.length !== prevLen) {
    persistState();
    broadcastLiveEvent('authority_roster_updated', liveState.authorityOfficers);
    return true;
  }
  return false;
}

export function addSseClient(res: Response) {
  sseClients.add(res);
  res.on('close', () => {
    sseClients.delete(res);
  });
}

export function broadcastLiveEvent(eventName: string, payload: unknown) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(frame);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function getLiveBootstrap() {
  return {
    passes: liveState.passes.map((p) => ({
      ...p,
      pilgrimPhone: maskPhone(p.pilgrimPhone),
    })),
    missingPersons: liveState.missingPersons.map((m) => ({
      ...m,
      contactPhone: maskPhone(m.contactPhone),
    })),
    incidents: liveState.incidents.map((inc) => ({
      ...inc,
      callerPhone: maskPhone(inc.callerPhone),
    })),
    ghatControl: liveState.ghatControl,
    totalPilgrimsToday: liveState.totalPilgrimsToday,
    updatedAt: liveState.updatedAt,
    serverTime: new Date().toISOString(),
    connectedClients: sseClients.size,
  };
}

export function getAuthorityBootstrap() {
  return {
    ...liveState,
    serverTime: new Date().toISOString(),
    connectedClients: sseClients.size,
  };
}

export function saveServerPass(pass: ServerPassRecord): ServerPassRecord {
  const idx = liveState.passes.findIndex((p) => p.id === pass.id);
  if (idx >= 0) {
    liveState.passes[idx] = { ...liveState.passes[idx], ...pass };
  } else {
    liveState.passes = [pass, ...liveState.passes].slice(0, 250);
  }
  persistState();
  broadcastLiveEvent('pass_updated', {
    ...pass,
    pilgrimPhone: maskPhone(pass.pilgrimPhone),
  });
  return pass;
}

export function removeServerPass(passId: string): boolean {
  const prevLen = liveState.passes.length;
  liveState.passes = liveState.passes.filter((p) => p.id !== passId);
  if (liveState.passes.length !== prevLen) {
    persistState();
    broadcastLiveEvent('pass_deleted', { id: passId });
    return true;
  }
  return false;
}

export function findServerPass(passId: string): ServerPassRecord | undefined {
  return liveState.passes.find((p) => p.id === passId);
}

export function getCustomerRecords(uid: string) {
  const safeUid = String(uid || '').trim();
  if (!safeUid) {
    return { passes: [], missingPersons: [], incidents: [] };
  }
  return {
    passes: liveState.passes.filter((p) => p.userId === safeUid),
    missingPersons: liveState.missingPersons.filter((m) => m.reporterUid === safeUid),
    incidents: liveState.incidents.filter((i) => i.reporterUid === safeUid),
  };
}

export function verifyServerPass(params: {
  rawInput: string;
  selectedGhatId?: string;
  gateStation?: string;
  volunteerName?: string;
}) {
  const raw = String(params.rawInput || '').trim();
  const candidates = new Set<string>();
  if (raw) candidates.add(raw.toUpperCase());

  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      if (obj.id) candidates.add(String(obj.id).trim().toUpperCase());
      if (obj.code) candidates.add(String(obj.code).trim().toUpperCase());
    } catch {
      // ignore parse failure
    }
  }

  const candidateArr = Array.from(candidates);
  const matched = liveState.passes.find((p) => {
    const code = (p.verificationCode || '').toUpperCase();
    const id = p.id.toUpperCase();
    const qrStr = (p.qrCodeString || '').toUpperCase();
    return candidateArr.some(
      (c) => c === code || c === id || (qrStr && (qrStr === c || qrStr.includes(c)))
    );
  });

  const nowStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const gateStation = params.gateStation || 'Express Turnstile 1';
  const volunteerName = params.volunteerName || 'Ghat Volunteer';

  if (!matched) {
    const scan: ServerScanLogRecord = {
      scanId: `SCN-${Date.now()}`,
      passId: 'UNKNOWN',
      verificationCode: candidateArr[0] || 'UNKNOWN',
      gateStation,
      volunteerName,
      result: 'INVALID_CODE',
      timestamp: nowStr,
    };
    liveState.scans = [scan, ...liveState.scans].slice(0, 100);
    persistState();
    return { status: 'invalid' as const, scan, timestamp: nowStr };
  }

  if (matched.status === 'scanned_entered') {
    const scan: ServerScanLogRecord = {
      scanId: `SCN-${Date.now()}`,
      passId: matched.id,
      verificationCode: matched.verificationCode || matched.id,
      gateStation,
      volunteerName,
      result: 'ALREADY_USED',
      timestamp: nowStr,
    };
    liveState.scans = [scan, ...liveState.scans].slice(0, 100);
    persistState();
    return { status: 'already_used' as const, pass: matched, scan, timestamp: nowStr };
  }

  if (params.selectedGhatId && matched.ghatId !== params.selectedGhatId) {
    const scan: ServerScanLogRecord = {
      scanId: `SCN-${Date.now()}`,
      passId: matched.id,
      verificationCode: matched.verificationCode || matched.id,
      gateStation,
      volunteerName,
      result: 'WRONG_GHAT',
      timestamp: nowStr,
    };
    liveState.scans = [scan, ...liveState.scans].slice(0, 100);
    persistState();
    return { status: 'wrong_ghat' as const, pass: matched, scan, timestamp: nowStr };
  }

  matched.status = 'scanned_entered';
  matched.scannedAt = nowStr;
  matched.scannedBy = `${volunteerName} (${gateStation})`;
  liveState.totalPilgrimsToday += matched.partySize || 1;

  const scan: ServerScanLogRecord = {
    scanId: `SCN-${Date.now()}`,
    passId: matched.id,
    verificationCode: matched.verificationCode || matched.id,
    gateStation,
    volunteerName,
    result: 'VALID_ENTRY',
    timestamp: nowStr,
  };
  liveState.scans = [scan, ...liveState.scans].slice(0, 100);
  persistState();
  broadcastLiveEvent('pass_scanned', {
    pass: { ...matched, pilgrimPhone: maskPhone(matched.pilgrimPhone) },
    scan,
    totalPilgrimsToday: liveState.totalPilgrimsToday,
  });

  return { status: 'valid' as const, pass: matched, scan, timestamp: nowStr };
}

export function saveServerMissingPerson(person: ServerMissingRecord): ServerMissingRecord {
  const idx = liveState.missingPersons.findIndex((m) => m.id === person.id);
  if (idx >= 0) {
    liveState.missingPersons[idx] = { ...liveState.missingPersons[idx], ...person };
  } else {
    liveState.missingPersons = [person, ...liveState.missingPersons].slice(0, 150);
  }
  persistState();
  broadcastLiveEvent('missing_updated', {
    ...person,
    contactPhone: maskPhone(person.contactPhone),
  });
  return person;
}

export function updateServerMissingStatus(
  id: string,
  status: 'searching' | 'located' | 'reunited'
): ServerMissingRecord | null {
  const target = liveState.missingPersons.find((m) => m.id === id);
  if (!target) return null;
  target.status = status;
  persistState();
  broadcastLiveEvent('missing_updated', {
    ...target,
    contactPhone: maskPhone(target.contactPhone),
  });
  return target;
}

export function saveServerIncident(incident: ServerIncidentRecord): ServerIncidentRecord {
  const idx = liveState.incidents.findIndex((i) => i.id === incident.id);
  if (idx >= 0) {
    liveState.incidents[idx] = { ...liveState.incidents[idx], ...incident };
  } else {
    liveState.incidents = [incident, ...liveState.incidents].slice(0, 150);
  }
  persistState();
  broadcastLiveEvent('incident_updated', {
    ...incident,
    callerPhone: maskPhone(incident.callerPhone),
  });
  return incident;
}

export function updateServerIncidentStatus(
  id: string,
  updates: {
    status?: 'reported' | 'dispatched' | 'en_route' | 'on_scene' | 'resolved';
    assignedUnit?: string;
  }
): ServerIncidentRecord | null {
  const target = liveState.incidents.find((inc) => inc.id === id);
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (typeof updates.assignedUnit === 'string') target.assignedUnit = updates.assignedUnit;
  persistState();
  broadcastLiveEvent('incident_updated', {
    ...target,
    callerPhone: maskPhone(target.callerPhone),
  });
  return target;
}

export function updateServerGhatControl(
  updates: Partial<ServerGhatControlSnapshot> & {
    ghatId?: string;
    ghatOverride?: ServerGhatOverride;
  },
  updatedBy: string
): ServerGhatControlSnapshot {
  const nextOverrides: Record<string, ServerGhatOverride> = {
    ...(liveState.ghatControl.ghatOverrides || {}),
    ...(updates.ghatOverrides || {}),
  };

  if (updates.ghatId && updates.ghatOverride) {
    const prevOverride = nextOverrides[updates.ghatId] || {};
    nextOverrides[updates.ghatId] = {
      ...prevOverride,
      ...updates.ghatOverride,
      amenitiesStatus: {
        ...(prevOverride.amenitiesStatus || {}),
        ...(updates.ghatOverride.amenitiesStatus || {}),
      },
    };
  }

  liveState.ghatControl = {
    ...liveState.ghatControl,
    ...(updates.activeSurgeName !== undefined ? { activeSurgeName: updates.activeSurgeName } : {}),
    ...(typeof updates.vipHoldbackActive === 'boolean'
      ? { vipHoldbackActive: updates.vipHoldbackActive }
      : {}),
    ...(typeof updates.diversionActive === 'boolean'
      ? { diversionActive: updates.diversionActive }
      : {}),
    ghatOverrides: nextOverrides,
    updatedBy,
    updatedAt: new Date().toISOString(),
  };
  persistState();
  broadcastLiveEvent('ghat_control_updated', liveState.ghatControl);
  return liveState.ghatControl;
}
