import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import {
  EventType,
  Language,
  GhatSector,
  EmergencyIncident,
  MissingPerson,
  HolyDipPass,
  ParkingFacility,
  TransitHub,
  VipHoldbackAlert,
  RumourVerification,
  AuditLogEntry,
  EmergencyHospital,
  DepartmentAgency,
  PushNotificationItem,
  PilgrimTag,
  TransitGhatRoute,
  CrowdPullUpdate,
  WeatherCondition,
  GhatCrowdPrediction,
  SafetyTtsLanguage,
  SosFeedbackReport,
  SosSentimentAnalysis,
  ShuttleBus,
  ShuttleStop,
  SavedEmergencyContacts,
  RitualReminder,
  GhatGateState,
  GhatAmenitiesStatus,
} from '../types';
import { ttsService } from '../services/ttsService';
import { createUniquePassIdentifiers } from '../lib/passQrUtils';
import {
  AuthorityOfficerRecord,
  GhatTelemetryOverridePayload,
  UserAccountProfileDoc,
  addAuthorityOfficerApi,
  checkAuthoritySession,
  checkUnifiedAuthSession,
  dispatchOrQueueSync,
  fetchAuthorityBootstrap,
  fetchCustomerMyRecords,
  fetchLiveBootstrap,
  flushOfflineSyncQueue,
  loadOfflineSyncQueue,
  mirrorGhatTelemetryToFirestore,
  mirrorIncidentToFirestore,
  mirrorPassToFirestore,
  removeAuthorityOfficerApi,
  subscribeFirestoreGhatTelemetry,
  subscribeFirestorePassesAndIncidents,
  subscribeLiveStream,
  updateIncidentStatusInFirestore,
  upsertUserAccountProfile,
} from '../lib/liveSyncService';
import {
  GODAVARI_GHATS,
  KUMBH_GHATS,
  INITIAL_INCIDENTS,
  INITIAL_MISSING_PERSONS,
  INITIAL_PASSES,
  PARKING_FACILITIES,
  TRANSIT_HUBS,
  INITIAL_VIP_HOLDBACK,
  RUMOUR_VERIFICATIONS,
  EMERGENCY_HOSPITALS,
  INITIAL_AUDIT_LOGS,
  TRANSIT_ROUTES_DATA,
  INITIAL_PILGRIM_TAGS,
  LIVE_PULL_NOTIFICATIONS,
  CURRENT_WEATHER_DATA,
  MOCK_CROWD_PREDICTIONS,
  INITIAL_SOS_FEEDBACK_REPORTS,
  INITIAL_SHUTTLE_STOPS,
  INITIAL_SHUTTLE_BUSES,
} from '../data/mockData';
import { TRANSLATIONS, TranslationStrings } from '../lib/translations';
import {
  DailyRitualItem,
  RitualProgressRecord,
  RitualReflectionMood,
  RitualMemoryPhoto,
  RitualAudioReflection,
  RitualJournalEntry,
  ActiveSankalpaSummary,
  SankalpaRitualMetrics,
  DailyGoalType,
  DailyGoalSetting,
  DailyGoalMetrics,
  DailyGoalLogEntry,
  DAILY_RITUALS_STORAGE_PREFIX,
  DAILY_GOAL_SETTING_STORAGE_KEY,
  SELECTED_SANKALPA_STORAGE_KEY,
  getTodayDateKey,
  getJournalKey,
  buildSankalpaOptions,
  getInitialRitualProgressRecord,
  getRitualProgressRecordForDate,
  hasRitualRecordContent,
  getCompletedMapForSankalpa,
  calculateSankalpaRitualMetrics,
  loadDailyGoalSetting,
  saveDailyGoalSetting,
  calculateDailyGoalMetrics,
  resolveGhatCoordinates,
  cacheJournalCoordinateEntry,
} from '../lib/dailyRituals';
import {
  OfflineSyncStats,
  StoredMemoryEntry,
  StoredAudioEntry,
  collectAllMemoryPhotosFromRecords,
  collectAllAudioReflectionsFromRecords,
  getAllLocalRitualRecords,
  loadCachedSyncStats,
  mirrorProfileToOfflineVault,
  restoreMissingPhotosFromIndexedDb,
  restoreMissingAudiosFromIndexedDb,
  restoreOfflineProfileArchive,
} from '../lib/offlineProfileSync';
import {
  RitualFocusMode,
  RITUAL_FOCUS_STORAGE_KEY,
  RITUAL_TIMEZONE_STORAGE_KEY,
  RITUAL_AUTO_NOTIFY_STORAGE_KEY,
  RITUAL_LEAD_MINS_STORAGE_KEY,
  RITUAL_FIRED_FOCUS_KEYS_STORAGE_KEY,
  GoalPushRule,
  GoalPushNotificationSettings,
  GOAL_FIRED_PUSH_KEYS_STORAGE_KEY,
  loadGoalPushSettings,
  saveGoalPushSettings,
  buildGoalPushNotificationPayload,
  detectDeviceTimeZone,
  getZonedClockParts,
  parseSlotTo24HMinutes,
  getRitualScheduledTime24H,
  resolveEffectivePhaseFromZonedClock,
  format24HDisplay,
} from '../lib/ritualNotifications';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  CloudSyncSnapshot,
  computeCloudSyncSnapshot,
  refreshCloudSyncHashes,
  syncRitualLogsToCloud,
} from '../lib/cloudProfileSync';

interface PushkarContextType {
  mode: 'pilgrim' | 'command';
  setMode: (mode: 'pilgrim' | 'command') => void;
  event: EventType;
  setEvent: (ev: EventType) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationStrings;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  ghats: GhatSector[];
  incidents: EmergencyIncident[];
  missingPersons: MissingPerson[];
  myPasses: HolyDipPass[];
  selectedGhat: GhatSector | null;
  setSelectedGhat: (ghat: GhatSector | null) => void;
  activeRouteGhat: GhatSector | null;
  setActiveRouteGhat: (ghat: GhatSector | null) => void;
  showSosModal: boolean;
  setShowSosModal: (show: boolean) => void;
  showBookingModal: boolean;
  setShowBookingModal: (show: boolean) => void;
  sirenActive: boolean;
  toggleSiren: (forceState?: boolean) => void;
  reportIncident: (incident: Omit<EmergencyIncident, 'id' | 'timestamp' | 'status'>) => void;
  dispatchQrtUnit: (incidentId: string, unitName: string) => void;
  resolveIncident: (incidentId: string) => void;
  reportMissingPerson: (person: Omit<MissingPerson, 'id' | 'reportedAt' | 'status'>) => void;
  updateMissingStatus: (id: string, status: 'searching' | 'located' | 'reunited') => void;
  bookDipPass: (data: Omit<HolyDipPass, 'id' | 'issuedAt' | 'qrCodeString' | 'status'>) => HolyDipPass;
  cancelPass: (passId: string) => void;
  markPassScanned: (passId: string, scannedBy: string) => void;
  simulateSurgeScenario: (type: 'kotilingala_surge' | 'gate_blockage' | 'reset_nominal') => void;
  updateGhatOperationalTelemetry: (
    ghatId: string,
    updates: {
      gateState?: GhatGateState;
      bathingSuspended?: boolean;
      riverFlowCumecs?: number;
      sdrfBoatsDeployed?: number;
      volunteersOnDuty?: number;
      amenitiesStatus?: Partial<GhatAmenitiesStatus>;
    }
  ) => void;
  activeSurgeName: string | null;
  totalPilgrimsToday: number;

  // Real-world Stampede Prevention & Multi-Agency Additions
  parkingLots: ParkingFacility[];
  transitHubs: TransitHub[];
  rumours: RumourVerification[];
  reportRumour: (rumourText: string) => void;
  verifyRumour: (id: string, verdict: 'FALSE_HOAX' | 'OFFICIAL_CONFIRMATION', fact: string) => void;
  vipAlert: VipHoldbackAlert;
  acknowledgeVipPulseRelease: () => void;
  hospitals: EmergencyHospital[];
  auditLogs: AuditLogEntry[];
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  activeAgencyFilter: DepartmentAgency | 'all';
  setActiveAgencyFilter: (agency: DepartmentAgency | 'all') => void;

  // Accessibility Mode (20px+ Minimum Type & High-Contrast for Elders)
  accessibilityMode: boolean;
  toggleAccessibilityMode: () => void;

  // Iconic Mode (Large Symbol-First Navigation without Text Labels for Illiterate & Visually Impaired)
  iconicMode: boolean;
  toggleIconicMode: () => void;

  // Live Full-Stack Connection & Offline Queue State
  isOnline: boolean;
  isLiveConnected: boolean;
  pendingSyncCount: number;

  // Unified Customer & Developer Authentication State
  authReady: boolean;
  customerProfile: UserAccountProfileDoc | null;
  isAuthenticatingCustomer: boolean;
  customerAuthError: string | null;
  isAuthModalOpen: boolean;
  authModalTab: 'customer' | 'developer';
  openAuthModal: (tab?: 'customer' | 'developer') => void;
  closeAuthModal: () => void;
  signInAsCustomer: () => Promise<void>;

  // Authority Authentication & RBAC Control
  authorityUser: AuthorityOfficerRecord | null;
  isAuthorityAuthorized: boolean;
  isCheckingAuthority: boolean;
  authorityAuthError: string | null;
  authorityOfficers: AuthorityOfficerRecord[];
  signInAsAuthority: () => Promise<void>;
  signOutAuthority: () => Promise<void>;
  refreshAuthoritySession: () => Promise<void>;
  addAuthorityOfficer: (
    officer: Omit<AuthorityOfficerRecord, 'addedBy' | 'updatedAt'>
  ) => Promise<{ error?: string }>;
  removeAuthorityOfficer: (email: string) => Promise<{ error?: string }>;

  // Real-time Push Notifications for Crowd Surges & Route Changes
  notificationsEnabled: boolean;
  requestNotificationPermission: () => Promise<boolean>;
  pushNotifications: PushNotificationItem[];
  sendLocalPushNotification: (
    title: string,
    message: string,
    type: PushNotificationItem['type'],
    ghatId?: string
  ) => void;
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;

  // Unique Digital Pilgrim Tags (Anti-Loss & Medical ICE Identity)
  pilgrimTags: PilgrimTag[];
  createPilgrimTag: (tag: Omit<PilgrimTag, 'tagId' | 'issuedAt' | 'qrCodeData'>) => PilgrimTag;

  // Clear Google Maps Walking Routes from Transit Points
  transitRoutes: TransitGhatRoute[];
  selectedTransitRoute: TransitGhatRoute | null;
  setSelectedTransitRoute: (route: TransitGhatRoute | null) => void;

  // Live Crowd Pull-Notifications & Telemetry Updates
  livePullUpdates: CrowdPullUpdate[];
  pullLatestUpdates: () => void;
  isPullingUpdates: boolean;
  googleMapsApiKey: string;

  // Real-time Weather Telemetry & Crowd Impact
  weather: WeatherCondition;
  crowdPredictions: GhatCrowdPrediction[];
  refreshWeather: () => void;
  isWeatherRefreshing: boolean;

  // Multilingual TTS (Text-to-Speech) for Elderly & Vision-Impaired Pilgrims
  ttsActiveAlertId: string | null;
  isTtsSpeaking: boolean;
  ttsLanguage: SafetyTtsLanguage;
  setTtsLanguage: (lang: SafetyTtsLanguage) => void;
  ttsSpeed: number;
  setTtsSpeed: (speed: number) => void;
  speakSafetyAlert: (text: string, lang?: SafetyTtsLanguage, alertId?: string) => Promise<void>;
  stopTts: () => void;

  // AI Sentiment Analysis & Threat Triage for SOS & Pilgrim Feedback
  sosFeedbackReports: SosFeedbackReport[];
  submitSosFeedbackReport: (
    report: Omit<SosFeedbackReport, 'id' | 'timestamp' | 'status' | 'sentimentAnalysis'>,
    options?: { runAiAnalysis?: boolean }
  ) => Promise<SosFeedbackReport>;
  analyzeReportSentiment: (
    text: string,
    ghatName?: string,
    reportType?: string,
    locationDetails?: string
  ) => Promise<SosSentimentAnalysis>;
  updateSosReportStatus: (id: string, status: SosFeedbackReport['status'], resolutionNotes?: string) => void;
  isAnalyzingSentiment: boolean;

  // Real-time Transport Shuttle Tracker
  shuttles: ShuttleBus[];
  shuttleStops: ShuttleStop[];
  selectedShuttle: ShuttleBus | null;
  setSelectedShuttle: (shuttle: ShuttleBus | null) => void;
  selectedShuttleStop: ShuttleStop | null;
  setSelectedShuttleStop: (stop: ShuttleStop | null) => void;
  findNearestShuttleStop: (coordsOrGhatId?: { x: number; y: number } | string) => ShuttleStop;

  // Saved Primary & Secondary Emergency Contacts (Pilgrim Profile <-> SOS Auto-Fill)
  emergencyContacts: SavedEmergencyContacts;
  updateEmergencyContacts: (contacts: SavedEmergencyContacts) => void;

  // Sankalpa-based Daily Ritual Push Notification Reminders
  ritualReminders: RitualReminder[];
  upsertRitualReminder: (reminder: Omit<RitualReminder, 'id'> & { id?: string }) => RitualReminder;
  upsertBatchRitualReminders: (items: (Omit<RitualReminder, 'id'> & { id?: string })[]) => void;
  removeRitualReminder: (id: string) => void;
  toggleRitualReminder: (id: string) => void;
  triggerRitualReminderNow: (reminder: RitualReminder) => void;

  // Shared Active Sankalpa & Daily Ritual Progress Metrics
  sankalpaOptions: ActiveSankalpaSummary[];
  activeSankalpaTagId: string;
  setActiveSankalpaTagId: (sankalpaId: string) => void;
  activeSankalpa: ActiveSankalpaSummary;
  selectedRitualDateKey: string;
  setSelectedRitualDateKey: (dateKey: string) => void;
  dailyRitualRecord: RitualProgressRecord;
  dailyRitualMetrics: SankalpaRitualMetrics;
  dailyRitualStorageError: string | null;
  toggleDailyRitual: (ritualId: string, sankalpaId?: string) => void;
  addCustomDailyRitual: (ritual: Omit<DailyRitualItem, 'id' | 'isCustom'>) => void;
  removeCustomDailyRitual: (ritualId: string) => void;
  resetDailyRitualsForSankalpa: (sankalpaId?: string) => void;
  saveRitualMemoryPhoto: (
    ritualId: string,
    dataUrl: string,
    caption: string,
    ghatName?: string
  ) => void;
  deleteRitualMemoryPhoto: (ritualId: string) => void;
  saveRitualJournalEntry: (
    ritualId: string,
    reflection: string,
    mood?: RitualReflectionMood,
    sankalpaId?: string,
    ghatName?: string,
    photo?: RitualMemoryPhoto | null,
    audio?: RitualAudioReflection | null
  ) => void;
  deleteRitualJournalEntry: (ritualId: string, sankalpaId?: string) => void;
  dailyGoalSetting: DailyGoalSetting;
  dailyGoalMetrics: DailyGoalMetrics;
  updateDailyGoalSetting: (updates: Partial<DailyGoalSetting>) => void;
  logDailyGoalProgress: (
    delta: number,
    typeOverride?: DailyGoalType,
    note?: string
  ) => void;
  resetDailyGoalProgressForDate: (typeOverride?: DailyGoalType) => void;

  // Offline Local Storage & IndexedDB Vault Sync for Remote Treks
  offlineSyncStats: OfflineSyncStats | null;
  isSyncingOfflineProfile: boolean;
  hasPendingLocalSync: boolean;
  offlineMemoryGallery: StoredMemoryEntry[];
  offlineAudioGallery: StoredAudioEntry[];
  syncOfflineProfileNow: () => Promise<OfflineSyncStats>;
  importOfflineProfileBackup: (
    rawJson: string
  ) => Promise<{ restoredDays: number; restoredPhotos: number }>;

  // Firestore Cloud Sync Status & Low-Connectivity Force Sync
  cloudUser: User | null;
  cloudSyncSnapshot: CloudSyncSnapshot;
  isSyncingCloud: boolean;
  cloudSyncError: string | null;
  forceSyncCloudNow: () => Promise<{
    uploadedCount: number;
    syncedAtDisplay: string;
  } | null>;
  signInForCloudSync: () => Promise<void>;
  signOutCloudSync: () => Promise<void>;

  // Focus & Time-Zone-Aware Local Ritual Notification System
  ritualFocus: RitualFocusMode;
  setRitualFocus: (focus: RitualFocusMode) => void;
  ritualTimeZone: string;
  setRitualTimeZone: (tz: string) => void;
  autoFocusNotifyEnabled: boolean;
  setAutoFocusNotifyEnabled: (enabled: boolean) => void;
  focusLeadMinutes: number;
  setFocusLeadMinutes: (mins: number) => void;
  activeRitualAlertToast: {
    id: string;
    title: string;
    message: string;
    triggeredAt: string;
    timeZone: string;
  } | null;
  dismissRitualAlertToast: () => void;
  triggerImmediateRitualReminder: (
    title: string,
    scheduledDisplay: string,
    ghatName: string,
    ghatId?: string
  ) => void;
  goalPushSettings: GoalPushNotificationSettings;
  updateGoalPushSettings: (
    goalType: DailyGoalType,
    updates: Partial<GoalPushRule>
  ) => void;
  setGoalPushActiveSync: (syncOnlyActive: boolean) => void;
  triggerGoalPushNotificationNow: (
    goalTypeOverride?: DailyGoalType,
    reason?: 'scheduled' | 'evening_pacing' | 'test'
  ) => void;
}

const PushkarContext = createContext<PushkarContextType | null>(null);

export const LANGUAGE_STORAGE_KEY = 'pushkar_language';

const isValidLanguage = (val: string | null): val is Language =>
  val === 'en' || val === 'te' || val === 'hi' || val === 'mr';

export const PushkarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<'pilgrim' | 'command'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlMode = (params.get('mode') || '').toLowerCase();
      if (urlMode === 'command' || urlMode === 'developer' || urlMode === 'authority') {
        return 'command';
      }
      if (urlMode === 'pilgrim' || urlMode === 'customer') {
        return 'pilgrim';
      }
    }
    return 'pilgrim';
  });
  const [event, setEvent] = useState<EventType>('godavari');

  // Persistent Language State with localStorage fallback
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isValidLanguage(saved)) {
        return saved;
      }
    } catch {}
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch (e) {
      console.warn('Could not save language to localStorage:', e);
    }
  }, [language]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === LANGUAGE_STORAGE_KEY && isValidLanguage(e.newValue)) {
        setLanguageState(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch (e) {
      console.warn('Could not save language to localStorage:', e);
    }
  };

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('pushkar_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'light'; // Clean light mode with neat light colors
  });
  const [selectedGhat, setSelectedGhat] = useState<GhatSector | null>(null);
  const [activeRouteGhat, setActiveRouteGhat] = useState<GhatSector | null>(null);
  const [showSosModal, setShowSosModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [sirenActive, setSirenActive] = useState(false);
  const [activeSurgeName, setActiveSurgeName] = useState<string | null>(null);
  const [totalPilgrimsToday, setTotalPilgrimsToday] = useState(384210);

  // Unique Digital Pilgrim Tags (Anti-Lost Child & Elder Identity)
  const [pilgrimTags, setPilgrimTags] = useState<PilgrimTag[]>(() => {
    try {
      const saved = localStorage.getItem('pushkar_pilgrim_tags');
      return saved ? JSON.parse(saved) : INITIAL_PILGRIM_TAGS;
    } catch {
      return INITIAL_PILGRIM_TAGS;
    }
  });

  // Saved Primary & Secondary Emergency Contacts synced between Profile and SOS Modal
  const [emergencyContacts, setEmergencyContacts] = useState<SavedEmergencyContacts>(() => {
    try {
      const saved = localStorage.getItem('pushkar_emergency_contacts_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as SavedEmergencyContacts;
        if (parsed && parsed.primary && parsed.secondary) {
          return parsed;
        }
      }
    } catch {}
    const defaultTag = INITIAL_PILGRIM_TAGS[0];
    return {
      primary: {
        name: defaultTag?.emergencyContactName || 'Ramesh Sharma',
        phone: defaultTag?.emergencyContactPhone || '+91 98480 12345',
        relation: 'Family Member',
      },
      secondary: {
        name: '',
        phone: '',
        relation: 'Group Coordinator',
      },
    };
  });

  const updateEmergencyContacts = (contacts: SavedEmergencyContacts) => {
    const stamped: SavedEmergencyContacts = {
      primary: {
        name: contacts.primary.name.trim(),
        phone: contacts.primary.phone.trim(),
        relation: contacts.primary.relation || 'Family Member',
      },
      secondary: {
        name: contacts.secondary.name.trim(),
        phone: contacts.secondary.phone.trim(),
        relation: contacts.secondary.relation || 'Group Coordinator',
      },
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setEmergencyContacts(stamped);
    try {
      localStorage.setItem('pushkar_emergency_contacts_v1', JSON.stringify(stamped));
    } catch (e) {
      console.warn('Could not save emergency contacts to localStorage:', e);
    }
  };

  // Transit Routes with Clear Google Maps Navigation
  const [transitRoutes] = useState<TransitGhatRoute[]>(() => TRANSIT_ROUTES_DATA);
  const [selectedTransitRoute, setSelectedTransitRoute] = useState<TransitGhatRoute | null>(null);

  // Live Crowd Pull-Notifications Telemetry Feed
  const [livePullUpdates, setLivePullUpdates] = useState<CrowdPullUpdate[]>(() => LIVE_PULL_NOTIFICATIONS);
  const [isPullingUpdates, setIsPullingUpdates] = useState(false);

  const googleMapsApiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '';

  // Ghats list initialized based on event
  const ghatOverridesRef = useRef<Record<string, GhatTelemetryOverridePayload>>({});
  const applyOverridesToGhatList = (
    list: GhatSector[],
    overrides: Record<string, GhatTelemetryOverridePayload>
  ): GhatSector[] => {
    return list.map((g) => {
      const ov = overrides[g.id];
      if (!ov) return g;
      return {
        ...g,
        ...(ov.gateState ? { gateState: ov.gateState } : {}),
        ...(typeof ov.bathingSuspended === 'boolean'
          ? { bathingSuspended: ov.bathingSuspended }
          : {}),
        ...(typeof ov.riverFlowCumecs === 'number'
          ? { riverFlowCumecs: ov.riverFlowCumecs }
          : {}),
        ...(typeof ov.sdrfBoatsDeployed === 'number'
          ? { sdrfBoatsDeployed: ov.sdrfBoatsDeployed }
          : {}),
        ...(typeof ov.volunteersOnDuty === 'number'
          ? { volunteersOnDuty: ov.volunteersOnDuty }
          : {}),
        ...(ov.amenitiesStatus
          ? {
              amenitiesStatus: {
                ladiesChanging: g.amenitiesStatus?.ladiesChanging || 'available',
                toilets: g.amenitiesStatus?.toilets || 'clean',
                drinkingWaterOrs: g.amenitiesStatus?.drinkingWaterOrs || 'available',
                annadanamFood: g.amenitiesStatus?.annadanamFood || 'serving',
                wheelchairsAvailable: g.amenitiesStatus?.wheelchairsAvailable ?? 6,
                ...ov.amenitiesStatus,
              },
            }
          : {}),
      };
    });
  };

  const [ghats, setGhats] = useState<GhatSector[]>(() => GODAVARI_GHATS);
  const [incidents, setIncidents] = useState<EmergencyIncident[]>(() => INITIAL_INCIDENTS);
  const [missingPersons, setMissingPersons] = useState<MissingPerson[]>(() => INITIAL_MISSING_PERSONS);
  const [myPasses, setMyPasses] = useState<HolyDipPass[]>(() => {
    try {
      const saved = localStorage.getItem('pushkar_passes');
      return saved ? JSON.parse(saved) : INITIAL_PASSES;
    } catch {
      return INITIAL_PASSES;
    }
  });

  // Stampede Prevention Datasets
  const [parkingLots, setParkingLots] = useState<ParkingFacility[]>(() => PARKING_FACILITIES);
  const [transitHubs, setTransitHubs] = useState<TransitHub[]>(() => TRANSIT_HUBS);
  const [rumours, setRumours] = useState<RumourVerification[]>(() => RUMOUR_VERIFICATIONS);
  const [vipAlert, setVipAlert] = useState<VipHoldbackAlert>(() => INITIAL_VIP_HOLDBACK);
  const [hospitals, setHospitals] = useState<EmergencyHospital[]>(() => EMERGENCY_HOSPITALS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => INITIAL_AUDIT_LOGS);
  const [activeAgencyFilter, setActiveAgencyFilter] = useState<DepartmentAgency | 'all'>('all');

  // Real-time Weather Telemetry
  const [weather, setWeather] = useState<WeatherCondition>(
    () => CURRENT_WEATHER_DATA[event] || CURRENT_WEATHER_DATA.godavari
  );
  const [isWeatherRefreshing, setIsWeatherRefreshing] = useState(false);

  // Sync weather with event change
  useEffect(() => {
    setWeather(CURRENT_WEATHER_DATA[event] || CURRENT_WEATHER_DATA.godavari);
  }, [event]);

  const refreshWeather = () => {
    setIsWeatherRefreshing(true);
    setTimeout(() => {
      const base = CURRENT_WEATHER_DATA[event] || CURRENT_WEATHER_DATA.godavari;
      const tempDelta = Math.random() * 0.8 - 0.4;
      setWeather({
        ...base,
        temperatureC: Math.round((base.temperatureC + tempDelta) * 10) / 10,
        feelsLikeC: Math.round((base.feelsLikeC + tempDelta) * 10) / 10,
        windSpeedKmh: Math.max(5, base.windSpeedKmh + Math.floor(Math.random() * 3 - 1)),
      });
      setIsWeatherRefreshing(false);
    }, 600);
  };

  // AI-Driven 3-Hour Predictive Crowd Density Forecast
  const crowdPredictions: GhatCrowdPrediction[] = useMemo(() => {
    return MOCK_CROWD_PREDICTIONS.map((pred) => {
      const currentGhat = ghats.find((g) => g.id === pred.ghatId);
      if (!currentGhat) return pred;
      const density = currentGhat.density;
      return {
        ...pred,
        currentDensity: density,
        currentCount: currentGhat.currentCount,
        status: currentGhat.status,
        predictions: pred.predictions.map((p) => {
          let factor = 1.0;
          if (p.hoursAhead === 1) factor = currentGhat.status === 'surge_critical' ? 1.15 : 1.05;
          if (p.hoursAhead === 2) factor = 0.85;
          if (p.hoursAhead === 3) factor = 0.55;
          const predDensity = +(Math.max(0.6, density * factor)).toFixed(1);
          return {
            ...p,
            predictedDensity: predDensity,
            predictedCount: Math.round(predDensity * (currentGhat.capacity / 3.5)),
            crowdStatus:
              predDensity >= 4.0
                ? 'surge_critical'
                : predDensity >= 2.6
                ? 'congested'
                : predDensity >= 1.8
                ? 'moderate'
                : 'nominal',
            isOptimalDipWindow: predDensity <= 1.8,
          };
        }),
      };
    });
  }, [ghats]);

  // Real-time Transport Shuttle Tracker (Free Government Electric Fleet)
  const [shuttles, setShuttles] = useState<ShuttleBus[]>(() => INITIAL_SHUTTLE_BUSES);
  const [shuttleStops, setShuttleStops] = useState<ShuttleStop[]>(() => INITIAL_SHUTTLE_STOPS);
  const [selectedShuttle, setSelectedShuttle] = useState<ShuttleBus | null>(null);
  const [selectedShuttleStop, setSelectedShuttleStop] = useState<ShuttleStop | null>(null);

  // Accessibility Mode State (20px+ Minimum Type & High-Contrast for Elders)
  const [accessibilityMode, setAccessibilityMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pushkar_accessibility') === 'true';
    } catch {
      return false;
    }
  });

  // Live Online/Offline & SSE Connection State
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() =>
    loadOfflineSyncQueue().length
  );

  // Unified Customer & Developer Auth Modal State
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [customerProfile, setCustomerProfile] = useState<UserAccountProfileDoc | null>(null);
  const [isAuthenticatingCustomer, setIsAuthenticatingCustomer] = useState<boolean>(false);
  const [customerAuthError, setCustomerAuthError] = useState<string | null>(null);
  const [authModalTab, setAuthModalTab] = useState<'customer' | 'developer'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const loginParam = (params.get('login') || params.get('mode') || '').toLowerCase();
      if (loginParam === 'developer' || loginParam === 'command' || loginParam === 'authority') {
        return 'developer';
      }
    }
    return 'customer';
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const loginParam = (params.get('login') || '').toLowerCase();
      return loginParam === 'customer' || loginParam === 'developer' || loginParam === 'authority';
    }
    return false;
  });

  const openAuthModal = (tab?: 'customer' | 'developer') => {
    const resolvedTab = tab || (mode === 'command' ? 'developer' : 'customer');
    setAuthModalTab(resolvedTab);
    setCustomerAuthError(null);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  // Authority Authentication & RBAC State
  const [authorityUser, setAuthorityUser] = useState<AuthorityOfficerRecord | null>(null);
  const [isCheckingAuthority, setIsCheckingAuthority] = useState<boolean>(false);
  const [authorityAuthError, setAuthorityAuthError] = useState<string | null>(null);
  const [authorityOfficers, setAuthorityOfficers] = useState<AuthorityOfficerRecord[]>([]);
  const isAuthorityAuthorized = Boolean(authorityUser && authorityUser.active);

  useEffect(() => {
    let active = true;

    const syncNow = async () => {
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      if (!active) return;
      setIsOnline(online);
      if (online) {
        const res = await flushOfflineSyncQueue();
        if (active) setPendingSyncCount(res.remaining);
      }
    };

    const handleOnline = () => {
      syncNow();
    };
    const handleOffline = () => {
      if (active) {
        setIsOnline(false);
        setIsLiveConnected(false);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial bootstrap + flush queued actions
    (async () => {
      await syncNow();
      const bootstrap = await fetchLiveBootstrap();
      if (!active || !bootstrap) return;

      if (Array.isArray(bootstrap.passes) && bootstrap.passes.length > 0) {
        setMyPasses((prev) => {
          const byId = new Map<string, HolyDipPass>();
          prev.forEach((p) => byId.set(p.id, p));
          bootstrap.passes.forEach((sp) => {
            const existing = byId.get(sp.id);
            if (!existing || sp.status === 'scanned_entered') {
              byId.set(sp.id, sp);
            }
          });
          return Array.from(byId.values());
        });
      }

      if (Array.isArray(bootstrap.missingPersons) && bootstrap.missingPersons.length > 0) {
        setMissingPersons((prev) => {
          const byId = new Map<string, MissingPerson>();
          prev.forEach((m) => byId.set(m.id, m));
          bootstrap.missingPersons.forEach((sm) => byId.set(sm.id, sm));
          return Array.from(byId.values());
        });
      }

      if (Array.isArray(bootstrap.incidents) && bootstrap.incidents.length > 0) {
        setIncidents((prev) => {
          const byId = new Map<string, EmergencyIncident>();
          prev.forEach((i) => byId.set(i.id, i));
          bootstrap.incidents.forEach((si) => byId.set(si.id, si));
          return Array.from(byId.values());
        });
      }

      if (bootstrap.ghatControl?.ghatOverrides) {
        ghatOverridesRef.current = {
          ...ghatOverridesRef.current,
          ...bootstrap.ghatControl.ghatOverrides,
        };
        setGhats((prevGhats) => applyOverridesToGhatList(prevGhats, ghatOverridesRef.current));
      }
    })();

    const unsubscribeFirestoreTelemetry = subscribeFirestoreGhatTelemetry((firestoreOverrides) => {
      if (!active) return;
      ghatOverridesRef.current = {
        ...ghatOverridesRef.current,
        ...firestoreOverrides,
      };
      setGhats((prevGhats) => applyOverridesToGhatList(prevGhats, ghatOverridesRef.current));
    });

    const unsubscribeStream = subscribeLiveStream({
      onConnect: () => {
        if (active) setIsLiveConnected(true);
      },
      onError: () => {
        if (active) setIsLiveConnected(false);
      },
      onPassUpdated: (serverPass) => {
        if (!active) return;
        setMyPasses((prev) => {
          const exists = prev.some((p) => p.id === serverPass.id);
          return exists
            ? prev.map((p) => (p.id === serverPass.id ? serverPass : p))
            : [serverPass, ...prev];
        });
      },
      onPassDeleted: (id) => {
        if (!active) return;
        setMyPasses((prev) => prev.filter((p) => p.id !== id));
      },
      onPassScanned: ({ pass, totalPilgrimsToday: serverTotal }) => {
        if (!active) return;
        setMyPasses((prev) => {
          const exists = prev.some((p) => p.id === pass.id);
          return exists ? prev.map((p) => (p.id === pass.id ? pass : p)) : [pass, ...prev];
        });
        if (typeof serverTotal === 'number') {
          setTotalPilgrimsToday((cur) => Math.max(cur, serverTotal));
        }
      },
      onMissingUpdated: (person) => {
        if (!active) return;
        setMissingPersons((prev) => {
          const exists = prev.some((m) => m.id === person.id);
          return exists
            ? prev.map((m) => (m.id === person.id ? person : m))
            : [person, ...prev];
        });
      },
      onIncidentUpdated: (incident) => {
        if (!active) return;
        setIncidents((prev) => {
          const exists = prev.some((i) => i.id === incident.id);
          return exists
            ? prev.map((i) => (i.id === incident.id ? incident : i))
            : [incident, ...prev];
        });
      },
      onGhatControlUpdated: (ctrl) => {
        if (!active) return;
        if (ctrl.activeSurgeName !== undefined) {
          setActiveSurgeName(ctrl.activeSurgeName);
        }
        if (typeof ctrl.vipHoldbackActive === 'boolean') {
          setVipAlert((prev) => ({
            ...prev,
            isOverLimit: ctrl.vipHoldbackActive,
          }));
        }
        if (ctrl.ghatOverrides) {
          ghatOverridesRef.current = {
            ...ghatOverridesRef.current,
            ...ctrl.ghatOverrides,
          };
          setGhats((prevGhats) => applyOverridesToGhatList(prevGhats, ghatOverridesRef.current));
        }
      },
      onRosterUpdated: (officers) => {
        if (!active) return;
        setAuthorityOfficers(officers);
      },
    });

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribeFirestoreTelemetry();
      unsubscribeStream();
    };
  }, []);

  useEffect(() => {
    if (accessibilityMode) {
      document.documentElement.classList.add('accessibility-mode');
    } else {
      document.documentElement.classList.remove('accessibility-mode');
    }
    try {
      localStorage.setItem('pushkar_accessibility', String(accessibilityMode));
    } catch {}
  }, [accessibilityMode]);

  const toggleAccessibilityMode = () => {
    setAccessibilityMode((prev) => !prev);
  };

  // Iconic Mode State (Symbol-First, Large Icon Navigation without Text Clutter)
  const [iconicMode, setIconicMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pushkar_iconic_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (iconicMode) {
      document.documentElement.classList.add('iconic-mode');
    } else {
      document.documentElement.classList.remove('iconic-mode');
    }
    try {
      localStorage.setItem('pushkar_iconic_mode', String(iconicMode));
    } catch {}
  }, [iconicMode]);

  const toggleIconicMode = () => {
    setIconicMode((prev) => !prev);
  };

  // Real-time Push Notification System for Crowd Surges & Route Changes
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  const [pushNotifications, setPushNotifications] = useState<PushNotificationItem[]>([
    {
      id: 'notif-init-1',
      title: 'Optimal Bathing Zone: Saraswati Ghat Open',
      message: 'Saraswati Ghat queue time is under 8 mins with shaded ramps and gentle 3.8ft water depth. Recommended for families.',
      timestamp: '10:30 AM',
      type: 'general',
      read: false,
    },
    {
      id: 'notif-init-2',
      title: 'Pedestrian Route Diversion Active',
      message: 'Inflow from Main Railway Flyover diverted toward South Bund to bypass central Clock Tower congestion.',
      timestamp: '10:15 AM',
      type: 'route_diversion',
      read: false,
    },
  ]);

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        const granted = perm === 'granted';
        setNotificationsEnabled(granted);
        if (granted) {
          sendLocalPushNotification(
            'Emergency Surge Alerts Active',
            'You will receive instant push notifications if sudden crowd surges or route changes occur near your location.',
            'general'
          );
        }
        return granted;
      } catch {
        return false;
      }
    }
    return false;
  };

  const sendLocalPushNotification = (
    title: string,
    message: string,
    type: PushNotificationItem['type'],
    ghatId?: string
  ) => {
    const newNotif: PushNotificationItem = {
      id: `notif-${Date.now()}`,
      title,
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type,
      ghatId,
      read: false,
    };
    setPushNotifications((prev) => [newNotif, ...prev]);

    // Trigger browser system notification if granted
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: message,
          icon: '/favicon.ico',
        });
      } catch (e) {
        console.warn('System notification error:', e);
      }
    }
  };

  const dismissNotification = (id: string) => {
    setPushNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const clearAllNotifications = () => {
    setPushNotifications([]);
  };

  // Sankalpa-based Daily Ritual Push Notification Reminders
  const [ritualReminders, setRitualReminders] = useState<RitualReminder[]>(() => {
    try {
      const saved = localStorage.getItem('pushkar_ritual_reminders_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pushkar_ritual_reminders_v1', JSON.stringify(ritualReminders));
    } catch (e) {
      console.warn('Could not persist ritual reminders:', e);
    }
  }, [ritualReminders]);

  const upsertRitualReminder = (
    input: Omit<RitualReminder, 'id'> & { id?: string }
  ): RitualReminder => {
    const id = input.id || `rem-${input.ritualId}-${input.sankalpaTagId}`;
    const entry: RitualReminder = {
      ...input,
      id,
    };
    setRitualReminders((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...entry, lastTriggeredDate: undefined };
        return copy;
      }
      return [entry, ...prev];
    });
    return entry;
  };

  const upsertBatchRitualReminders = (items: (Omit<RitualReminder, 'id'> & { id?: string })[]) => {
    setRitualReminders((prev) => {
      const map = new Map<string, RitualReminder>();
      prev.forEach((r) => map.set(r.id, r));
      items.forEach((item) => {
        const id = item.id || `rem-${item.ritualId}-${item.sankalpaTagId}`;
        map.set(id, { ...item, id, lastTriggeredDate: undefined });
      });
      return Array.from(map.values());
    });
  };

  const removeRitualReminder = (id: string) => {
    setRitualReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const toggleRitualReminder = (id: string) => {
    setRitualReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  // Focus, Time Zone & Auto-Notify Settings for Local Ritual Notifications
  const [ritualFocus, setRitualFocusState] = useState<RitualFocusMode>(() => {
    try {
      const saved = localStorage.getItem(RITUAL_FOCUS_STORAGE_KEY) as RitualFocusMode;
      if (saved && ['auto', 'morning', 'midday', 'evening', 'complete'].includes(saved)) {
        return saved;
      }
    } catch {}
    return 'auto';
  });
  const setRitualFocus = (focus: RitualFocusMode) => {
    setRitualFocusState(focus);
    try {
      localStorage.setItem(RITUAL_FOCUS_STORAGE_KEY, focus);
    } catch {}
  };

  const [ritualTimeZone, setRitualTimeZoneState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(RITUAL_TIMEZONE_STORAGE_KEY);
      if (saved) return saved;
    } catch {}
    return detectDeviceTimeZone();
  });
  const setRitualTimeZone = (tz: string) => {
    setRitualTimeZoneState(tz);
    try {
      localStorage.setItem(RITUAL_TIMEZONE_STORAGE_KEY, tz);
    } catch {}
  };

  const [autoFocusNotifyEnabled, setAutoFocusNotifyEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(RITUAL_AUTO_NOTIFY_STORAGE_KEY);
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });
  const setAutoFocusNotifyEnabled = (enabled: boolean) => {
    setAutoFocusNotifyEnabledState(enabled);
    try {
      localStorage.setItem(RITUAL_AUTO_NOTIFY_STORAGE_KEY, String(enabled));
    } catch {}
  };

  const [focusLeadMinutes, setFocusLeadMinutesState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(RITUAL_LEAD_MINS_STORAGE_KEY);
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed)) return parsed;
      }
    } catch {}
    return 15;
  });
  const setFocusLeadMinutes = (mins: number) => {
    setFocusLeadMinutesState(mins);
    try {
      localStorage.setItem(RITUAL_LEAD_MINS_STORAGE_KEY, String(mins));
    } catch {}
  };

  const [activeRitualAlertToast, setActiveRitualAlertToast] = useState<{
    id: string;
    title: string;
    message: string;
    triggeredAt: string;
    timeZone: string;
  } | null>(null);

  const dismissRitualAlertToast = () => setActiveRitualAlertToast(null);

  const triggerRitualReminderNow = (reminder: RitualReminder) => {
    const zoned = getZonedClockParts(ritualTimeZone);
    const leadText =
      reminder.leadMinutes > 0 ? ` (${reminder.leadMinutes}m advance notice)` : '';
    const title = `Ritual Reminder: ${reminder.ritualTitle}`;
    const message = `Scheduled at ${format24HDisplay(reminder.reminderTime)}${leadText} for ${reminder.sankalpaLabel} at ${reminder.ghatName} (${zoned.tzAbbrev}).`;
    sendLocalPushNotification(title, message, 'general', reminder.ghatId);
    setActiveRitualAlertToast({
      id: `toast-${Date.now()}`,
      title,
      message,
      triggeredAt: zoned.formattedTime12h,
      timeZone: `${zoned.timeZone} (${zoned.tzAbbrev})`,
    });
  };

  const triggerImmediateRitualReminder = (
    ritualTitle: string,
    scheduledDisplay: string,
    ghatName: string,
    ghatId?: string
  ) => {
    const zoned = getZonedClockParts(ritualTimeZone);
    const title = `Upcoming Ritual Reminder: ${ritualTitle}`;
    const message = `Upcoming at ${scheduledDisplay} (${zoned.tzAbbrev}) · ${activeSankalpa.pilgrimName} at ${ghatName}.`;
    sendLocalPushNotification(title, message, 'general', ghatId || activeSankalpa.ghatId);
    setActiveRitualAlertToast({
      id: `toast-${Date.now()}`,
      title,
      message,
      triggeredAt: zoned.formattedTime12h,
      timeZone: `${zoned.timeZone} (${zoned.tzAbbrev})`,
    });
  };

  // Switch ghats list when event changes while preserving live authority overrides
  useEffect(() => {
    const baseList = event === 'godavari' ? GODAVARI_GHATS : KUMBH_GHATS;
    const withOverrides = applyOverridesToGhatList(baseList, ghatOverridesRef.current);
    setGhats(withOverrides);
    setSelectedGhat(withOverrides[0]);
  }, [event]);

  // Persist passes
  useEffect(() => {
    try {
      localStorage.setItem('pushkar_passes', JSON.stringify(myPasses));
    } catch (e) {
      console.error(e);
    }
  }, [myPasses]);

  // Sync dark/light class on document element & persist theme
  useEffect(() => {
    try {
      localStorage.setItem('pushkar_theme', theme);
    } catch {}
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('pushkar_theme', next);
      } catch {}
      return next;
    });
  };

  // Persist pilgrim tags
  useEffect(() => {
    try {
      localStorage.setItem('pushkar_pilgrim_tags', JSON.stringify(pilgrimTags));
    } catch (e) {
      console.error(e);
    }
  }, [pilgrimTags]);

  const createPilgrimTag = (tagData: Omit<PilgrimTag, 'tagId' | 'issuedAt' | 'qrCodeData'>): PilgrimTag => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const tagId = `TAG-PK27-${event === 'godavari' ? 'GODA' : 'KUMB'}-${randomSuffix}`;
    const issuedAt = new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
    const qrCodeData = `${tagId}|NAME:${tagData.pilgrimName}|AGE:${tagData.age}|BLOOD:${tagData.bloodGroup}|ICE:${tagData.emergencyContactPhone}|GHAT:${tagData.assignedGhatName}|SLOT:${tagData.holyDipTimeSlot}${tagData.familyMeetingPoint ? `|MEET:${tagData.familyMeetingPoint}` : ''}${tagData.preferredLanguage ? `|LANG:${tagData.preferredLanguage}` : ''}`;

    const newTag: PilgrimTag = {
      ...tagData,
      tagId,
      issuedAt,
      qrCodeData,
    };

    setPilgrimTags((prev) => [newTag, ...prev]);

    sendLocalPushNotification(
      `Unique Pilgrim Tag Issued: ${tagId}`,
      `Safety badge registered for ${tagData.pilgrimName}. Offline QR & wristband ready for instant identification.`,
      'general',
      tagData.assignedGhatId
    );

    return newTag;
  };

  const pullLatestUpdates = () => {
    setIsPullingUpdates(true);
    setTimeout(() => {
      setLivePullUpdates((prev) => [
        {
          id: `PULL-${Date.now()}`,
          timestamp: 'Just now (' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ')',
          ghatId: ghats[0]?.id || 'pushkar-ghat',
          ghatName: ghats[0]?.name || 'Pushkar Ghat',
          crowdLevel: ghats[0]?.status || 'moderate',
          density: ghats[0]?.density || 2.4,
          heading: `Live Telemetry Sync: ${ghats[0]?.name.split('(')[0]} density at ${ghats[0]?.density} ppl/m²`,
          announcement: 'Updated via riverfront optical CCTV and turnstile pulse counters. Safe bathing buffer verified.',
          category: (ghats[0]?.density || 0) > 3.5 ? 'surge_warning' : 'detour_route',
          active: true,
          actionRecommendation: (ghats[0]?.density || 0) > 3.5 ? 'Proceed towards Saraswati Ghat to avoid wait times.' : 'Enjoy peaceful sacred dip.',
        },
        ...prev.slice(0, 8),
      ]);
      setIsPullingUpdates(false);
    }, 600);
  };

  // Web Audio API Siren Generator
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sirenIntervalRef = useRef<number | null>(null);

  const startWebAudioSiren = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0.15, ctx.currentTime);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      oscRef.current = osc;
      gainRef.current = gain;

      let up = true;
      let freq = 700;
      sirenIntervalRef.current = window.setInterval(() => {
        if (!oscRef.current || !audioCtxRef.current) return;
        if (up) {
          freq += 60;
          if (freq >= 1200) up = false;
        } else {
          freq -= 60;
          if (freq <= 650) up = true;
        }
        oscRef.current.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);
      }, 50);
    } catch (err) {
      console.warn('AudioContext not allowed without user gesture:', err);
    }
  };

  const stopWebAudioSiren = () => {
    if (sirenIntervalRef.current) {
      clearInterval(sirenIntervalRef.current);
      sirenIntervalRef.current = null;
    }
    if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
      } catch (e) {}
      oscRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (e) {}
      audioCtxRef.current = null;
    }
  };

  const toggleSiren = (forceState?: boolean) => {
    const nextState = forceState !== undefined ? forceState : !sirenActive;
    setSirenActive(nextState);
    if (nextState) {
      startWebAudioSiren();
    } else {
      stopWebAudioSiren();
    }
  };

  // Real-time subtle telemetry cadence
  useEffect(() => {
    const interval = setInterval(() => {
      setTotalPilgrimsToday((prev) => prev + Math.floor(Math.random() * 8) + 2);

      // Subtle fluctuation on parking & ghats
      setParkingLots((prev) =>
        prev.map((lot) => {
          const delta = Math.floor(Math.random() * 5) - 2;
          const nextOccupied = Math.max(50, Math.min(lot.totalSlots, lot.occupiedSlots + delta));
          const isFull = nextOccupied / lot.totalSlots >= 0.95;
          const isNear = nextOccupied / lot.totalSlots >= 0.8;
          return {
            ...lot,
            occupiedSlots: nextOccupied,
            status: isFull ? 'full' : isNear ? 'near_capacity' : 'available',
          };
        })
      );

      setGhats((prevGhats) => {
        return prevGhats.map((g) => {
          const delta = Math.floor(Math.random() * 30) - 14;
          const nextCount = Math.max(1000, Math.min(g.capacity * 1.05, g.currentCount + delta));
          const nextDensity = +(nextCount / (g.capacity / 3.5)).toFixed(1);
          let nextStatus: GhatSector['status'] = g.status;
          if (nextDensity >= 4.0) nextStatus = 'surge_critical';
          else if (nextDensity >= 2.6) nextStatus = 'congested';
          else if (nextDensity >= 1.8) nextStatus = 'moderate';
          else nextStatus = 'nominal';

          return {
            ...g,
            currentCount: Math.round(nextCount),
            density: nextDensity,
            status: nextStatus,
          };
        });
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Real-time Government Shuttle Fleet Movement & Live Telemetry Loop
  useEffect(() => {
    const shuttleTimer = setInterval(() => {
      setShuttles((prevShuttles) =>
        prevShuttles.map((bus) => {
          const nextWpIdx = (bus.currentWaypointIndex + 1) % bus.routeWaypoints.length;
          const targetWp = bus.routeWaypoints[nextWpIdx];
          const curr = bus.currentCoordinates;

          // Move along route waypoints smoothly
          const dx = targetWp.x - curr.x;
          const dy = targetWp.y - curr.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          let newX = curr.x;
          let newY = curr.y;
          let updatedWpIdx = bus.currentWaypointIndex;
          let newSpeed = bus.speedKmH;
          let newStatus = bus.status;

          if (dist < 1.2) {
            // Arrived at stop waypoint!
            newX = targetWp.x;
            newY = targetWp.y;
            updatedWpIdx = nextWpIdx;
            newSpeed = Math.random() > 0.4 ? 0 : 20; // Brief boarding pause
            newStatus = newSpeed === 0 ? 'boarding' : 'en_route';
          } else {
            const step = Math.min(dist, 0.75); // Controlled step
            newX = +(curr.x + (dx / dist) * step).toFixed(2);
            newY = +(curr.y + (dy / dist) * step).toFixed(2);
            newSpeed = Math.floor(18 + Math.random() * 12);
            newStatus = 'en_route';
          }

          // Subtle seat fluctuations as pilgrims board / disembark at ghats
          const seatDelta = Math.floor(Math.random() * 3) - 1;
          const updatedSeats = Math.max(3, Math.min(bus.totalSeats, bus.availableSeats + seatDelta));
          const updatedOcc = Math.round(((bus.totalSeats - updatedSeats) / bus.totalSeats) * 100);

          return {
            ...bus,
            currentCoordinates: { x: newX, y: newY },
            currentWaypointIndex: updatedWpIdx,
            speedKmH: newSpeed,
            status: newStatus,
            availableSeats: updatedSeats,
            occupancyPercent: updatedOcc,
            etaNextStopMins: Math.max(1, Math.min(6, Math.round(dist / 2) || 1)),
          };
        })
      );

      // Periodically update stop wait times and devotee counts
      setShuttleStops((prevStops) =>
        prevStops.map((stop) => {
          const delta = Math.floor(Math.random() * 3) - 1;
          return {
            ...stop,
            waitingDevotees: Math.max(5, stop.waitingDevotees + delta),
          };
        })
      );
    }, 2800);

    return () => clearInterval(shuttleTimer);
  }, []);

  const findNearestShuttleStop = (coordsOrGhatId?: { x: number; y: number } | string): ShuttleStop => {
    let target = { x: 42, y: 48 }; // Default: Pushkar Ghat
    if (typeof coordsOrGhatId === 'string') {
      const foundGhat = ghats.find((g) => g.id === coordsOrGhatId);
      if (foundGhat) target = foundGhat.coordinates;
    } else if (coordsOrGhatId && typeof coordsOrGhatId.x === 'number') {
      target = coordsOrGhatId;
    } else if (selectedGhat) {
      target = selectedGhat.coordinates;
    }

    let closestStop = shuttleStops[0];
    let minDistance = Infinity;

    shuttleStops.forEach((stop) => {
      const d = Math.sqrt(
        Math.pow(stop.coordinates.x - target.x, 2) + Math.pow(stop.coordinates.y - target.y, 2)
      );
      if (d < minDistance) {
        minDistance = d;
        closestStop = stop;
      }
    });

    return closestStop;
  };

  const reportIncident = (data: Omit<EmergencyIncident, 'id' | 'timestamp' | 'status'>) => {
    const newInc: EmergencyIncident = {
      ...data,
      id: `INC-2027-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'reported',
    };
    setIncidents((prev) => [newInc, ...prev]);
    dispatchOrQueueSync('/api/sos', 'POST', newInc).then((r) => setPendingSyncCount(r.queuedCount));
    mirrorIncidentToFirestore(newInc);

    // Also record into transparent multi-agency audit log
    addAuditLog({
      agency: 'police_sdrf',
      officerName: data.callerName || 'Patrol Unit',
      designation: 'Field Responder / Pilgrim SOS',
      action: `Emergency Incident Logged: ${data.type.toUpperCase()} at ${data.ghatName}`,
      sector: data.ghatName,
      justification: data.details,
    });
  };

  const dispatchQrtUnit = (incidentId: string, unitName: string) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId
          ? { ...inc, status: 'dispatched', assignedUnit: unitName }
          : inc
      )
    );
    dispatchOrQueueSync(`/api/sos/${encodeURIComponent(incidentId)}`, 'PATCH', {
      status: 'dispatched',
      assignedUnit: unitName,
    }).then((r) => setPendingSyncCount(r.queuedCount));
    updateIncidentStatusInFirestore(incidentId, { status: 'dispatched', assignedUnit: unitName });

    const inc = incidents.find((i) => i.id === incidentId);
    if (inc) {
      addAuditLog({
        agency: 'police_sdrf',
        officerName: authorityUser?.displayName || 'Command Duty Officer',
        designation: 'Central Dispatcher',
        action: `Dispatched ${unitName} to ${inc.ghatName}`,
        sector: inc.ghatName,
        justification: `Responding to ticket ${incidentId} (${inc.type})`,
      });
    }
  };

  const resolveIncident = (incidentId: string) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status: 'resolved' } : inc))
    );
    dispatchOrQueueSync(`/api/sos/${encodeURIComponent(incidentId)}`, 'PATCH', {
      status: 'resolved',
    }).then((r) => setPendingSyncCount(r.queuedCount));
    updateIncidentStatusInFirestore(incidentId, { status: 'resolved' });
  };

  const reportMissingPerson = (data: Omit<MissingPerson, 'id' | 'reportedAt' | 'status'>) => {
    const newPerson: MissingPerson = {
      ...data,
      id: `MIS-${Math.floor(100 + Math.random() * 900)}`,
      reportedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'searching',
    };
    setMissingPersons((prev) => [newPerson, ...prev]);
    dispatchOrQueueSync('/api/lost-found', 'POST', newPerson).then((r) =>
      setPendingSyncCount(r.queuedCount)
    );
  };

  const updateMissingStatus = (id: string, status: 'searching' | 'located' | 'reunited') => {
    setMissingPersons((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status } : p))
    );
    dispatchOrQueueSync(`/api/lost-found/${encodeURIComponent(id)}`, 'PATCH', { status }).then((r) =>
      setPendingSyncCount(r.queuedCount)
    );
  };

  const bookDipPass = (data: Omit<HolyDipPass, 'id' | 'issuedAt' | 'qrCodeString' | 'status'>) => {
    const uniqueIds = createUniquePassIdentifiers(event, data.ghatId, data.timeSlot, data.partySize);
    const newPass: HolyDipPass = {
      ...data,
      id: uniqueIds.id,
      verificationCode: uniqueIds.verificationCode,
      issuedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      qrCodeString: uniqueIds.qrCodeString,
      status: 'active',
    };
    setMyPasses((prev) => [newPass, ...prev]);
    dispatchOrQueueSync('/api/passes', 'POST', newPass).then((r) =>
      setPendingSyncCount(r.queuedCount)
    );
    mirrorPassToFirestore(newPass);
    return newPass;
  };

  const cancelPass = (passId: string) => {
    setMyPasses((prev) => prev.filter((p) => p.id !== passId));
    dispatchOrQueueSync(`/api/passes/${encodeURIComponent(passId)}`, 'DELETE').then((r) =>
      setPendingSyncCount(r.queuedCount)
    );
  };

  const markPassScanned = (passId: string, scannedBy: string) => {
    const scannedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setMyPasses((prev) =>
      prev.map((p) =>
        p.id === passId
          ? {
              ...p,
              status: 'scanned_entered',
              scannedAt,
              scannedBy,
            }
          : p
      )
    );
    dispatchOrQueueSync('/api/passes/verify', 'POST', {
      rawInput: passId,
      gateStation: scannedBy,
    }).then((r) => setPendingSyncCount(r.queuedCount));
  };

  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const newEntry: AuditLogEntry = {
      ...entry,
      id: `AUD-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  const reportRumour = (rumourText: string) => {
    const newRumour: RumourVerification = {
      id: `RUM-${Math.floor(10 + Math.random() * 90)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      rumourText,
      officialFact: 'Under active ground verification by Police Fact-Check Cell and Executive Magistrate.',
      verdict: 'INVESTIGATING',
      verifiedBy: 'Verification In Progress',
      source: 'Devotee / WhatsApp Alert',
      audioAnnouncementTe: 'ఈ సమాచారాన్ని అధికారులు పరిశీలిస్తున్నారు. నిర్ధారణ వచ్చేవరకు వదంతులను నమ్మవద్దు.',
      audioAnnouncementHi: 'इस सूचना की जांच प्रशासन द्वारा की जा रही है। पुष्टि होने तक अफवाहों पर विश्वास न करें।',
      audioAnnouncementEn: 'This report is being fact-checked by administration. Avoid circulating unconfirmed messages.',
    };
    setRumours((prev) => [newRumour, ...prev]);
  };

  const verifyRumour = (id: string, verdict: 'FALSE_HOAX' | 'OFFICIAL_CONFIRMATION', fact: string) => {
    setRumours((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              verdict,
              officialFact: fact,
              verifiedBy: 'District Collector & SP Verified',
            }
          : r
      )
    );
  };

  const acknowledgeVipPulseRelease = () => {
    setVipAlert((prev) => ({
      ...prev,
      isOverLimit: false,
      holdbackDurationMins: 4,
      requiredPulseRelease: 'Pulsed release initiated: 50 devotees passing through gate every 90 seconds without compression.',
    }));

    addAuditLog({
      agency: 'police_sdrf',
      officerName: 'Addl SP Traffic & Crowd Security',
      designation: 'Sector Incident Commander',
      action: 'Enforced Metered Pulse Release on Kotilingala Public Pen',
      sector: 'Kotilingala Ghat Pen 2',
      justification: 'Prevented compression wave by transitioning from full holdback to 50-person metered intervals.',
    });
  };

  const simulateSurgeScenario = (type: 'kotilingala_surge' | 'gate_blockage' | 'reset_nominal') => {
    if (type === 'kotilingala_surge') {
      setActiveSurgeName('VIP Convoy & Kotilingala Step Surge');
      setGhats((prev) =>
        prev.map((g) => {
          if (g.id === 'kotilingala-ghat' || g.id === 'qila-ghat') {
            return {
              ...g,
              currentCount: Math.round(g.capacity * 0.98),
              density: 4.8,
              status: 'surge_critical',
              waitTimeMins: 65,
            };
          }
          return g;
        })
      );
      setVipAlert((prev) => ({
        ...prev,
        isOverLimit: true,
        holdbackDurationMins: 22,
        estimatedHeldCrowd: 5800,
      }));
      reportIncident({
        ghatId: 'kotilingala-ghat',
        ghatName: 'Kotilingala Ghat',
        type: 'stampede_risk',
        priority: 'critical',
        callerName: 'Optical Density CCTV Alert',
        callerPhone: 'Internal System Alert',
        locationDesc: 'Central Steps Holding Pen 2',
        assignedUnit: 'Immediate SDRF Squad Required',
        details: 'Public gate held for 22 mins. High compression pressure detected. Immediate pulsed release required.',
      });
      sendLocalPushNotification(
        'CRITICAL SURGE ALERT: Kotilingala Ghat Steps',
        'Holding pen density reached 4.8 ppl/m². Inflow temporarily regulated. Divert immediately to Saraswati Ghat or Markandeya Ghat.',
        'surge_critical',
        'kotilingala-ghat'
      );
    } else if (type === 'gate_blockage') {
      setActiveSurgeName('Pushkar Ghat Main Gate Barrier Lock');
      setGhats((prev) =>
        prev.map((g) => {
          if (g.id === 'pushkar-ghat' || g.id === 'sangam-main') {
            return {
              ...g,
              currentCount: Math.round(g.capacity * 0.94),
              density: 4.4,
              status: 'surge_critical',
              waitTimeMins: 50,
            };
          }
          return g;
        })
      );
      sendLocalPushNotification(
        'ROUTE DIVERSION: Pushkar Ghat Gate Restricted',
        'Main entry gate barrier locked for crowd regulation. Follow illuminated North Bund pathway to Saraswati Ghat.',
        'route_diversion',
        'pushkar-ghat'
      );
    } else {
      setActiveSurgeName(null);
      setVipAlert(INITIAL_VIP_HOLDBACK);
      const baseList = event === 'godavari' ? GODAVARI_GHATS : KUMBH_GHATS;
      setGhats(applyOverridesToGhatList(baseList, ghatOverridesRef.current));
      sendLocalPushNotification(
        'Flow Nominal Restored',
        'All designated ghat sectors operating within normal crowd comfort thresholds.',
        'general'
      );
    }
  };

  const updateGhatOperationalTelemetry = (
    ghatId: string,
    updates: {
      gateState?: GhatGateState;
      bathingSuspended?: boolean;
      riverFlowCumecs?: number;
      sdrfBoatsDeployed?: number;
      volunteersOnDuty?: number;
      amenitiesStatus?: Partial<GhatAmenitiesStatus>;
    }
  ) => {
    const target = ghats.find((g) => g.id === ghatId);
    const nextGateState = updates.gateState ?? target?.gateState ?? 'open';
    const nextSuspended = updates.bathingSuspended ?? target?.bathingSuspended ?? false;

    setGhats((prevGhats) =>
      prevGhats.map((g) => {
        if (g.id !== ghatId) return g;
        return {
          ...g,
          ...(updates.gateState ? { gateState: updates.gateState } : {}),
          ...(typeof updates.bathingSuspended === 'boolean'
            ? { bathingSuspended: updates.bathingSuspended }
            : {}),
          ...(typeof updates.riverFlowCumecs === 'number'
            ? { riverFlowCumecs: updates.riverFlowCumecs }
            : {}),
          ...(typeof updates.sdrfBoatsDeployed === 'number'
            ? { sdrfBoatsDeployed: updates.sdrfBoatsDeployed }
            : {}),
          ...(typeof updates.volunteersOnDuty === 'number'
            ? { volunteersOnDuty: updates.volunteersOnDuty }
            : {}),
          ...(updates.amenitiesStatus
            ? {
                amenitiesStatus: {
                  ladiesChanging: g.amenitiesStatus?.ladiesChanging || 'available',
                  toilets: g.amenitiesStatus?.toilets || 'clean',
                  drinkingWaterOrs: g.amenitiesStatus?.drinkingWaterOrs || 'available',
                  annadanamFood: g.amenitiesStatus?.annadanamFood || 'serving',
                  wheelchairsAvailable: g.amenitiesStatus?.wheelchairsAvailable ?? 6,
                  ...updates.amenitiesStatus,
                },
              }
            : {}),
        };
      })
    );

    const prevOv = ghatOverridesRef.current[ghatId] || {};
    const mergedAmenities = updates.amenitiesStatus
      ? {
          ...(prevOv.amenitiesStatus || {}),
          ...updates.amenitiesStatus,
        }
      : prevOv.amenitiesStatus;
    ghatOverridesRef.current[ghatId] = {
      ...prevOv,
      ...updates,
      ...(mergedAmenities ? { amenitiesStatus: mergedAmenities } : {}),
    };

    dispatchOrQueueSync('/api/authority/ghat-control', 'POST', {
      ghatId,
      ghatOverride: updates,
    }).then((r) => setPendingSyncCount(r.queuedCount));

    mirrorGhatTelemetryToFirestore(ghatId, {
      gateState: nextGateState,
      bathingSuspended: nextSuspended,
      riverFlowCumecs: updates.riverFlowCumecs ?? target?.riverFlowCumecs,
      sdrfBoatsDeployed: updates.sdrfBoatsDeployed ?? target?.sdrfBoatsDeployed,
      volunteersOnDuty: updates.volunteersOnDuty ?? target?.volunteersOnDuty,
      ...(mergedAmenities ? { amenitiesStatus: mergedAmenities } : {}),
    });

    if (target) {
      if (updates.bathingSuspended === true) {
        sendLocalPushNotification(
          `RED FLAG WATER ALERT: ${target.name.split('(')[0].trim()}`,
          `Holy bathing temporarily suspended due to high river discharge (${updates.riverFlowCumecs ?? target.riverFlowCumecs ?? 45000} cumecs). Move safely above embankment.`,
          'surge_critical',
          ghatId
        );
      } else if (updates.gateState === 'closed_full') {
        sendLocalPushNotification(
          `GATE CLOSED: ${target.name.split('(')[0].trim()}`,
          'Entrance temporarily closed at capacity. Follow volunteer signs to Saraswati Ghat.',
          'route_diversion',
          ghatId
        );
      }

      addAuditLog({
        agency: 'police_sdrf',
        officerName: authorityUser?.displayName || 'Sector Incident Commander',
        designation: authorityUser?.role || 'commander',
        action: `Updated Ghat Control (${nextGateState}${nextSuspended ? ' · BATHING SUSPENDED' : ''})`,
        sector: target.name.split('(')[0].trim(),
        justification: `Discharge ${updates.riverFlowCumecs ?? target.riverFlowCumecs ?? 0} cumecs · ${updates.sdrfBoatsDeployed ?? target.sdrfBoatsDeployed ?? 4} SDRF Boats · ${updates.volunteersOnDuty ?? target.volunteersOnDuty ?? 50} Volunteers`,
      });
    }
  };

  // Multilingual TTS (Text-to-Speech) for Elderly & Vision-Impaired Pilgrims
  const [ttsActiveAlertId, setTtsActiveAlertId] = useState<string | null>(null);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState<boolean>(false);
  const [ttsLanguage, setTtsLanguageState] = useState<SafetyTtsLanguage>(() => {
    if (language === 'te' || language === 'hi' || language === 'mr') return language;
    return 'te';
  });
  const [ttsSpeed, setTtsSpeed] = useState<number>(0.82);

  useEffect(() => {
    if (language === 'te' || language === 'hi' || language === 'mr') {
      setTtsLanguageState(language);
    }
  }, [language]);

  const setTtsLanguage = (lang: SafetyTtsLanguage) => {
    setTtsLanguageState(lang);
  };

  const speakSafetyAlert = async (text: string, lang?: SafetyTtsLanguage, alertId?: string) => {
    const selectedLang = lang || ttsLanguage;
    if (alertId) setTtsActiveAlertId(alertId);

    try {
      await ttsService.speak(text, selectedLang, {
        speed: ttsSpeed,
        onStart: () => {
          setIsTtsSpeaking(true);
        },
        onEnd: () => {
          setIsTtsSpeaking(false);
          setTtsActiveAlertId(null);
        },
        onError: () => {
          setIsTtsSpeaking(false);
          setTtsActiveAlertId(null);
        },
      });
    } catch (e) {
      console.warn('speakSafetyAlert error:', e);
      setIsTtsSpeaking(false);
      setTtsActiveAlertId(null);
    }
  };

  const stopTts = () => {
    ttsService.stop();
    setIsTtsSpeaking(false);
    setTtsActiveAlertId(null);
  };

  // AI Sentiment Analysis & Threat Triage State
  const [sosFeedbackReports, setSosFeedbackReports] = useState<SosFeedbackReport[]>(() => {
    try {
      const saved = localStorage.getItem('pushkar_sos_feedback_reports');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_SOS_FEEDBACK_REPORTS;
  });

  const [isAnalyzingSentiment, setIsAnalyzingSentiment] = useState<boolean>(false);

  const analyzeReportSentiment = async (
    text: string,
    ghatName?: string,
    reportType?: string,
    locationDetails?: string
  ): Promise<SosSentimentAnalysis> => {
    setIsAnalyzingSentiment(true);
    try {
      const response = await fetch('/api/sentiment/analyze-sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          ghatName: ghatName || 'Pushkar Ghat',
          reportType: reportType || 'sos_distress',
          locationDetails: locationDetails || 'General Embankment',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return data;
      }
    } catch (err) {
      console.warn('Sentiment analysis network error:', err);
    } finally {
      setIsAnalyzingSentiment(false);
    }

    // Fallback deterministic analysis
    return {
      category: 'widespread_panic',
      categoryLabel: 'Stampede Panic Alert',
      sentimentLevel: 'HIGH_ANXIETY',
      panicScore: 75,
      rumorProbability: 10,
      escalationRisk: 'HIGH_ELEVATED',
      keyEmotionKeywords: ['రక్షణ (safety)', 'సహాయం (help needed)'],
      threatSummary: 'Emergency alert logged for on-scene verification.',
      recommendedImmediateAction: 'Dispatch nearest QRT team to inspect location.',
      dispatchAgency: 'police_sdrf',
    };
  };

  const submitSosFeedbackReport = async (
    reportData: Omit<SosFeedbackReport, 'id' | 'timestamp' | 'status' | 'sentimentAnalysis'>,
    options: { runAiAnalysis?: boolean } = { runAiAnalysis: true }
  ): Promise<SosFeedbackReport> => {
    let sentiment: SosSentimentAnalysis | undefined = undefined;

    if (options.runAiAnalysis !== false && reportData.rawText.trim().length > 3) {
      sentiment = await analyzeReportSentiment(
        reportData.rawText,
        reportData.ghatName,
        reportData.reportType,
        reportData.locationDetails
      );
    }

    const newReport: SosFeedbackReport = {
      ...reportData,
      id: `SOS-REPORT-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'pending_triage',
      sentimentAnalysis: sentiment,
      upvotesOrCorroborations: 1,
    };

    setSosFeedbackReports((prev) => {
      const updated = [newReport, ...prev];
      try {
        localStorage.setItem('pushkar_sos_feedback_reports', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    // If sentiment flagged critical panic or stampede risk, trigger high-priority push notification
    if (sentiment?.panicScore && sentiment.panicScore >= 80) {
      sendLocalPushNotification(
        `🚨 High Panic Signal Flagged (${sentiment.categoryLabel})`,
        `AI early warning detected acute surge at ${reportData.ghatName}: ${sentiment.threatSummary}`,
        'surge_critical',
        reportData.ghatId
      );
    }

    return newReport;
  };

  const updateSosReportStatus = (
    id: string,
    status: SosFeedbackReport['status'],
    resolutionNotes?: string
  ) => {
    setSosFeedbackReports((prev) => {
      const updated = prev.map((rep) =>
        rep.id === id
          ? {
              ...rep,
              status,
              ...(resolutionNotes ? { officialResolutionNotes: resolutionNotes } : {}),
            }
          : rep
      );
      try {
        localStorage.setItem('pushkar_sos_feedback_reports', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Shared Active Sankalpa & Daily Ritual Progress Tracking
  const todayRitualDateKey = getTodayDateKey();
  const sankalpaOptions = useMemo(
    () => buildSankalpaOptions(pilgrimTags, ghats),
    [pilgrimTags, ghats]
  );

  const [activeSankalpaTagId, setActiveSankalpaTagIdState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(SELECTED_SANKALPA_STORAGE_KEY);
      if (saved) return saved;
    } catch {}
    return INITIAL_PILGRIM_TAGS[0]?.tagId || 'default-sankalpa';
  });

  const activeSankalpa = useMemo(
    () => sankalpaOptions.find((s) => s.id === activeSankalpaTagId) || sankalpaOptions[0],
    [sankalpaOptions, activeSankalpaTagId]
  );

  const setActiveSankalpaTagId = (sankalpaId: string) => {
    setActiveSankalpaTagIdState(sankalpaId);
    try {
      localStorage.setItem(SELECTED_SANKALPA_STORAGE_KEY, sankalpaId);
    } catch {}
  };

  useEffect(() => {
    if (activeSankalpa?.id) {
      try {
        localStorage.setItem(SELECTED_SANKALPA_STORAGE_KEY, activeSankalpa.id);
      } catch {}
    }
  }, [activeSankalpa?.id]);

  const primarySankalpaId = sankalpaOptions[0]?.id || 'default-sankalpa';
  const [selectedRitualDateKey, setSelectedRitualDateKeyState] = useState<string>(todayRitualDateKey);
  const [dailyRitualRecord, setDailyRitualRecord] = useState<RitualProgressRecord>(() =>
    getInitialRitualProgressRecord(todayRitualDateKey, primarySankalpaId)
  );
  const [dailyRitualStorageError, setDailyRitualStorageError] = useState<string | null>(null);

  const setSelectedRitualDateKey = (nextDateKey: string) => {
    const cleanKey = nextDateKey || todayRitualDateKey;
    setSelectedRitualDateKeyState(cleanKey);
    setDailyRitualRecord(
      getRitualProgressRecordForDate(cleanKey, primarySankalpaId, todayRitualDateKey)
    );
  };

  useEffect(() => {
    const storageKey = `${DAILY_RITUALS_STORAGE_PREFIX}${dailyRitualRecord.dateKey}`;
    const shouldPersist =
      dailyRitualRecord.dateKey === todayRitualDateKey ||
      hasRitualRecordContent(dailyRitualRecord) ||
      Boolean(localStorage.getItem(storageKey));
    if (!shouldPersist) {
      setDailyRitualStorageError(null);
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(dailyRitualRecord));
      setDailyRitualStorageError(null);
    } catch {
      setDailyRitualStorageError(
        'Device storage limit reached for offline photos. Remove an older memory photo to save new ones.'
      );
    }
  }, [dailyRitualRecord, todayRitualDateKey]);

  const dailyRitualMetrics = useMemo(
    () =>
      calculateSankalpaRitualMetrics(
        dailyRitualRecord,
        activeSankalpa.id,
        primarySankalpaId
      ),
    [dailyRitualRecord, activeSankalpa.id, primarySankalpaId]
  );

  // Daily Sadhana Goal Setting (Circumambulations or Meditation Minutes)
  const [dailyGoalSetting, setDailyGoalSetting] = useState<DailyGoalSetting>(() =>
    loadDailyGoalSetting()
  );

  useEffect(() => {
    saveDailyGoalSetting(dailyGoalSetting);
  }, [dailyGoalSetting]);

  const dailyGoalMetrics = useMemo(
    () => calculateDailyGoalMetrics(dailyGoalSetting, dailyRitualRecord),
    [dailyGoalSetting, dailyRitualRecord]
  );

  const updateDailyGoalSetting = (updates: Partial<DailyGoalSetting>) => {
    setDailyGoalSetting((prev) => ({
      ...prev,
      ...updates,
      circumambulationsTarget: Math.max(
        1,
        Math.min(
          999,
          Math.round(Number(updates.circumambulationsTarget ?? prev.circumambulationsTarget) || 7)
        )
      ),
      meditationMinutesTarget: Math.max(
        1,
        Math.min(
          999,
          Math.round(Number(updates.meditationMinutesTarget ?? prev.meditationMinutesTarget) || 20)
        )
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const logDailyGoalProgress = (
    delta: number,
    typeOverride?: DailyGoalType,
    note?: string
  ) => {
    if (!delta || Number.isNaN(delta)) return;
    const goalType = typeOverride || dailyGoalSetting.goalType;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setDailyRitualRecord((prev) => {
      const current = prev.dailyGoalProgress || {
        circumambulationsDone: 0,
        meditationMinutesDone: 0,
        logs: [],
      };
      const prevVal =
        goalType === 'circumambulations'
          ? current.circumambulationsDone || 0
          : current.meditationMinutesDone || 0;
      const nextVal = Math.max(0, Math.min(9999, prevVal + Math.round(delta)));
      const appliedDelta = nextVal - prevVal;
      if (appliedDelta === 0) return prev;

      const existingLogs = Array.isArray(current.logs) ? current.logs : [];
      const newEntry: DailyGoalLogEntry = {
        id: `goal-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: goalType,
        amount: appliedDelta,
        note: note?.trim() ? note.trim() : undefined,
        loggedAt: nowTime,
      };

      return {
        ...prev,
        dailyGoalProgress: {
          circumambulationsDone:
            goalType === 'circumambulations' ? nextVal : current.circumambulationsDone || 0,
          meditationMinutesDone:
            goalType === 'meditation' ? nextVal : current.meditationMinutesDone || 0,
          lastLoggedAt: nowTime,
          logs: [newEntry, ...existingLogs].slice(0, 25),
        },
      };
    });
  };

  const resetDailyGoalProgressForDate = (typeOverride?: DailyGoalType) => {
    const goalType = typeOverride || dailyGoalSetting.goalType;
    setDailyRitualRecord((prev) => {
      const current = prev.dailyGoalProgress;
      if (!current) return prev;
      const existingLogs = Array.isArray(current.logs) ? current.logs : [];
      return {
        ...prev,
        dailyGoalProgress: {
          circumambulationsDone:
            goalType === 'circumambulations' ? 0 : current.circumambulationsDone || 0,
          meditationMinutesDone:
            goalType === 'meditation' ? 0 : current.meditationMinutesDone || 0,
          lastLoggedAt: current.lastLoggedAt,
          logs: existingLogs.filter((l) => l.type !== goalType),
        },
      };
    });
  };

  // Goal-Based Daily Push Notification Reminders (Meditation vs Circumambulation Goals)
  const [goalPushSettings, setGoalPushSettings] = useState<GoalPushNotificationSettings>(() =>
    loadGoalPushSettings()
  );

  useEffect(() => {
    saveGoalPushSettings(goalPushSettings);
  }, [goalPushSettings]);

  const updateGoalPushSettings = (
    goalType: DailyGoalType,
    updates: Partial<GoalPushRule>
  ) => {
    setGoalPushSettings((prev) => ({
      ...prev,
      [goalType]: {
        ...prev[goalType],
        ...updates,
      },
    }));
  };

  const setGoalPushActiveSync = (syncOnlyActive: boolean) => {
    setGoalPushSettings((prev) => ({
      ...prev,
      activeGoalSync: syncOnlyActive,
    }));
  };

  const triggerGoalPushNotificationNow = (
    goalTypeOverride?: DailyGoalType,
    reason: 'scheduled' | 'evening_pacing' | 'test' = 'test'
  ) => {
    const goalType = goalTypeOverride || dailyGoalSetting.goalType;
    const rule = goalPushSettings[goalType];
    const target =
      goalType === 'circumambulations'
        ? dailyGoalSetting.circumambulationsTarget
        : dailyGoalSetting.meditationMinutesTarget;
    const done =
      goalType === 'circumambulations'
        ? dailyRitualRecord.dailyGoalProgress?.circumambulationsDone || 0
        : dailyRitualRecord.dailyGoalProgress?.meditationMinutesDone || 0;

    const zoned = getZonedClockParts(ritualTimeZone);
    const { title, message } = buildGoalPushNotificationPayload({
      goalType,
      target,
      done,
      ghatName: activeSankalpa.ghatName,
      pilgrimName: activeSankalpa.pilgrimName,
      tzAbbrev: zoned.tzAbbrev,
      triggerReason: reason,
    });

    sendLocalPushNotification(title, message, 'general', activeSankalpa.ghatId);
    setActiveRitualAlertToast({
      id: `toast-goal-${Date.now()}-${goalType}`,
      title,
      message,
      triggeredAt: zoned.formattedTime12h,
      timeZone: `${zoned.timeZone} (${zoned.tzAbbrev})`,
    });

    if (rule?.speakVoiceAlert) {
      speakSafetyAlert(`${title}. ${message}`, ttsLanguage);
    }
  };

  // Time-Zone & Focus-Aware Background Ticker for Local Ritual & Goal Notifications
  const tickerStateRef = useRef({
    ritualTimeZone,
    ritualFocus,
    autoFocusNotifyEnabled,
    focusLeadMinutes,
    activeSankalpa,
    dailyRitualMetrics,
    dailyRitualRecordDateKey: dailyRitualRecord.dateKey,
    dailyRitualRecord,
    dailyGoalSetting,
    goalPushSettings,
    primarySankalpaId,
    ttsLanguage,
  });
  tickerStateRef.current = {
    ritualTimeZone,
    ritualFocus,
    autoFocusNotifyEnabled,
    focusLeadMinutes,
    activeSankalpa,
    dailyRitualMetrics,
    dailyRitualRecordDateKey: dailyRitualRecord.dateKey,
    dailyRitualRecord,
    dailyGoalSetting,
    goalPushSettings,
    primarySankalpaId,
    ttsLanguage,
  };

  useEffect(() => {
    const checkZonedReminders = () => {
      const {
        ritualTimeZone: tz,
        ritualFocus: focus,
        autoFocusNotifyEnabled: autoEnabled,
        focusLeadMinutes: leadMins,
        activeSankalpa: sankalpa,
        dailyRitualMetrics: activeViewMetrics,
        dailyRitualRecordDateKey,
        primarySankalpaId: currentPrimaryId,
      } = tickerStateRef.current;

      const zoned = getZonedClockParts(tz);
      const todayKey = zoned.dateKey;
      const nowMinutes = zoned.totalMinutes;

      const metrics =
        dailyRitualRecordDateKey === todayKey || !sankalpa
          ? activeViewMetrics
          : calculateSankalpaRitualMetrics(
              getRitualProgressRecordForDate(todayKey, currentPrimaryId, todayKey),
              sankalpa.id,
              currentPrimaryId
            );

      // 1. Check explicitly scheduled Sankalpa reminders in selected time zone
      setRitualReminders((prev) => {
        let changed = false;
        const next = prev.map((rem) => {
          if (!rem.enabled || rem.lastTriggeredDate === todayKey) return rem;
          const parts = rem.reminderTime.split(':');
          if (parts.length !== 2) return rem;
          const hh = parseInt(parts[0], 10);
          const mm = parseInt(parts[1], 10);
          if (Number.isNaN(hh) || Number.isNaN(mm)) return rem;

          const scheduledMins = hh * 60 + mm;
          let triggerMins = scheduledMins - (rem.leadMinutes || 0);
          if (triggerMins < 0) triggerMins += 24 * 60;

          if (nowMinutes >= triggerMins && nowMinutes <= scheduledMins + 1) {
            changed = true;
            const leadNote =
              rem.leadMinutes > 0
                ? `Starts in ${rem.leadMinutes} mins (${format24HDisplay(rem.reminderTime)})`
                : `Scheduled time reached (${format24HDisplay(rem.reminderTime)})`;
            const title = `Ritual Reminder: ${rem.ritualTitle}`;
            const message = `${leadNote} · ${rem.sankalpaLabel} at ${rem.ghatName} (${zoned.tzAbbrev}).`;
            sendLocalPushNotification(title, message, 'general', rem.ghatId);
            setActiveRitualAlertToast({
              id: `toast-${Date.now()}-${rem.id}`,
              title,
              message,
              triggeredAt: zoned.formattedTime12h,
              timeZone: `${zoned.timeZone} (${zoned.tzAbbrev})`,
            });
            return { ...rem, lastTriggeredDate: todayKey };
          }
          return rem;
        });
        return changed ? next : prev;
      });

      // 2. Check upcoming daily rituals matching user's selected Ritual Focus & Time Zone
      if (!autoEnabled || !sankalpa) return;

      let firedKeys: Record<string, string> = {};
      try {
        const raw = localStorage.getItem(RITUAL_FIRED_FOCUS_KEYS_STORAGE_KEY);
        if (raw) firedKeys = JSON.parse(raw);
      } catch {}

      const effectivePhase =
        focus === 'auto'
          ? resolveEffectivePhaseFromZonedClock(nowMinutes, metrics.rituals, metrics.completedMap)
          : focus;

      if (effectivePhase === 'complete') return;

      const dipSlotStartMins = parseSlotTo24HMinutes(sankalpa.slot || '06:00 AM', 360);
      let didFireNew = false;

      metrics.rituals.forEach((ritual) => {
        if (metrics.completedMap[ritual.id]) return;
        if (ritual.phase !== effectivePhase) return;

        const fireKey = `${todayKey}::${tz}::${sankalpa.id}::${ritual.id}`;
        if (firedKeys[fireKey]) return;

        const sched24 = getRitualScheduledTime24H(ritual, dipSlotStartMins);
        const [hhStr, mmStr] = sched24.split(':');
        const schedMins =
          (parseInt(hhStr || '6', 10) || 0) * 60 + (parseInt(mmStr || '0', 10) || 0);
        const triggerMins = (schedMins - leadMins + 24 * 60) % (24 * 60);

        const inWindow =
          triggerMins <= schedMins
            ? nowMinutes >= triggerMins && nowMinutes <= schedMins
            : nowMinutes >= triggerMins || nowMinutes <= schedMins;

        if (inWindow) {
          firedKeys[fireKey] = zoned.formattedTime12h;
          didFireNew = true;
          const remaining = Math.max(0, schedMins - nowMinutes);
          const timingNote =
            remaining > 0
              ? `Upcoming in ${remaining} min(s) (${format24HDisplay(sched24)} ${zoned.tzAbbrev})`
              : `Scheduled now (${format24HDisplay(sched24)} ${zoned.tzAbbrev})`;
          const title = `Focus Ritual Reminder: ${ritual.title.en}`;
          const message = `${timingNote} · ${sankalpa.pilgrimName} at ${sankalpa.ghatName}.`;
          sendLocalPushNotification(title, message, 'general', sankalpa.ghatId);
          setActiveRitualAlertToast({
            id: `toast-focus-${Date.now()}-${ritual.id}`,
            title,
            message,
            triggeredAt: zoned.formattedTime12h,
            timeZone: `${zoned.timeZone} (${zoned.tzAbbrev})`,
          });
        }
      });

      if (didFireNew) {
        try {
          localStorage.setItem(RITUAL_FIRED_FOCUS_KEYS_STORAGE_KEY, JSON.stringify(firedKeys));
        } catch {}
      }

      // 3. Check Meditation & Circumambulation Daily Goal Push Schedules in selected time zone
      const {
        dailyRitualRecord: liveRecord,
        dailyGoalSetting: goalCfg,
        goalPushSettings: pushCfg,
        ttsLanguage: voiceLang,
      } = tickerStateRef.current;

      const todayGoalRecord =
        liveRecord.dateKey === todayKey
          ? liveRecord
          : getRitualProgressRecordForDate(todayKey, currentPrimaryId, todayKey);

      const goalTypesToEvaluate: DailyGoalType[] = pushCfg.activeGoalSync
        ? [goalCfg.goalType]
        : ['circumambulations', 'meditation'];

      let firedGoalKeys: Record<string, string> = {};
      try {
        const rawGoalFired = localStorage.getItem(GOAL_FIRED_PUSH_KEYS_STORAGE_KEY);
        if (rawGoalFired) firedGoalKeys = JSON.parse(rawGoalFired);
      } catch {}

      let didFireGoalPush = false;
      goalTypesToEvaluate.forEach((gType) => {
        const rule = pushCfg[gType];
        if (!rule?.enabled) return;

        const target =
          gType === 'circumambulations'
            ? goalCfg.circumambulationsTarget
            : goalCfg.meditationMinutesTarget;
        const done =
          gType === 'circumambulations'
            ? todayGoalRecord.dailyGoalProgress?.circumambulationsDone || 0
            : todayGoalRecord.dailyGoalProgress?.meditationMinutesDone || 0;

        if (rule.onlyNotifyIfIncomplete && done >= target) return;

        const windows: { slotId: string; time24: string; reason: 'scheduled' | 'evening_pacing' }[] = [
          { slotId: 'primary', time24: rule.primaryTime24, reason: 'scheduled' },
        ];
        if (rule.eveningNudgeEnabled) {
          windows.push({
            slotId: 'evening',
            time24: rule.eveningTime24,
            reason: 'evening_pacing',
          });
        }

        windows.forEach((win) => {
          const [ghStr, gmStr] = win.time24.split(':');
          const gh = parseInt(ghStr || '', 10);
          const gm = parseInt(gmStr || '', 10);
          if (Number.isNaN(gh) || Number.isNaN(gm)) return;
          const schedMins = gh * 60 + gm;

          if (nowMinutes >= schedMins && nowMinutes <= schedMins + 1) {
            const goalFireKey = `${todayKey}::${tz}::goal::${gType}::${win.slotId}`;
            if (firedGoalKeys[goalFireKey]) return;

            firedGoalKeys[goalFireKey] = zoned.formattedTime12h;
            didFireGoalPush = true;

            const { title, message } = buildGoalPushNotificationPayload({
              goalType: gType,
              target,
              done,
              ghatName: sankalpa.ghatName,
              pilgrimName: sankalpa.pilgrimName,
              tzAbbrev: zoned.tzAbbrev,
              triggerReason: win.reason,
            });
            sendLocalPushNotification(title, message, 'general', sankalpa.ghatId);
            setActiveRitualAlertToast({
              id: `toast-goal-${Date.now()}-${gType}-${win.slotId}`,
              title,
              message,
              triggeredAt: zoned.formattedTime12h,
              timeZone: `${zoned.timeZone} (${zoned.tzAbbrev})`,
            });
            if (rule.speakVoiceAlert) {
              speakSafetyAlert(`${title}. ${message}`, voiceLang);
            }
          }
        });
      });

      if (didFireGoalPush) {
        try {
          localStorage.setItem(GOAL_FIRED_PUSH_KEYS_STORAGE_KEY, JSON.stringify(firedGoalKeys));
        } catch {}
      }
    };

    checkZonedReminders();
    const timer = window.setInterval(checkZonedReminders, 10000);
    return () => clearInterval(timer);
  }, []);

  const toggleDailyRitual = (ritualId: string, sankalpaId = activeSankalpa.id) => {
    setDailyRitualRecord((prev) => {
      const currentMap = getCompletedMapForSankalpa(prev, sankalpaId, primarySankalpaId);
      const nextForSankalpa = { ...currentMap };
      if (nextForSankalpa[ritualId]) {
        delete nextForSankalpa[ritualId];
      } else {
        nextForSankalpa[ritualId] = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      return {
        ...prev,
        completedIds: sankalpaId === activeSankalpa.id ? nextForSankalpa : prev.completedIds,
        completedBySankalpa: {
          ...(prev.completedBySankalpa || {}),
          [sankalpaId]: nextForSankalpa,
        },
      };
    });
  };

  const addCustomDailyRitual = (ritual: Omit<DailyRitualItem, 'id' | 'isCustom'>) => {
    const newRitual: DailyRitualItem = {
      ...ritual,
      id: `custom-${Date.now()}`,
      isCustom: true,
      sankalpaTagId: ritual.sankalpaTagId || activeSankalpa.id,
    };
    setDailyRitualRecord((prev) => ({
      ...prev,
      customRituals: [...prev.customRituals, newRitual],
    }));
  };

  const removeCustomDailyRitual = (ritualId: string) => {
    setDailyRitualRecord((prev) => {
      const nextCompletedIds = { ...prev.completedIds };
      delete nextCompletedIds[ritualId];
      const nextBySankalpa: Record<string, Record<string, string>> = {};
      Object.entries(prev.completedBySankalpa || {}).forEach(([sId, map]) => {
        const copy = { ...map };
        delete copy[ritualId];
        nextBySankalpa[sId] = copy;
      });
      return {
        ...prev,
        customRituals: prev.customRituals.filter((r) => r.id !== ritualId),
        completedIds: nextCompletedIds,
        completedBySankalpa: nextBySankalpa,
      };
    });
  };

  const resetDailyRitualsForSankalpa = (sankalpaId = activeSankalpa.id) => {
    setDailyRitualRecord((prev) => ({
      ...prev,
      completedIds: sankalpaId === activeSankalpa.id ? {} : prev.completedIds,
      completedBySankalpa: {
        ...(prev.completedBySankalpa || {}),
        [sankalpaId]: {},
      },
    }));
  };

  const saveRitualMemoryPhoto = (
    ritualId: string,
    dataUrl: string,
    caption: string,
    ghatName = activeSankalpa.ghatName
  ) => {
    const capturedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setDailyRitualRecord((prev) => ({
      ...prev,
      memories: {
        ...(prev.memories || {}),
        [ritualId]: {
          dataUrl,
          capturedAt,
          caption: caption || undefined,
          ghatName,
        },
      },
    }));
  };

  const deleteRitualMemoryPhoto = (ritualId: string) => {
    setDailyRitualRecord((prev) => {
      const nextMemories = { ...(prev.memories || {}) };
      delete nextMemories[ritualId];
      return {
        ...prev,
        memories: nextMemories,
      };
    });
  };

  const saveRitualJournalEntry = (
    ritualId: string,
    reflection: string,
    mood: RitualReflectionMood = 'Peaceful',
    sankalpaId = activeSankalpa.id,
    ghatName = activeSankalpa.ghatName,
    photo?: RitualMemoryPhoto | null,
    audio?: RitualAudioReflection | null
  ) => {
    const trimmed = reflection.trim();
    const jKey = getJournalKey(sankalpaId, ritualId);
    const updatedAt = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const matchedSankalpa = sankalpaOptions.find((s) => s.id === sankalpaId) || activeSankalpa;
    const resolvedCoords = resolveGhatCoordinates(
      { ghatId: matchedSankalpa?.ghatId, ghatName },
      ghats,
      event
    );
    if (resolvedCoords) {
      cacheJournalCoordinateEntry(
        `${dailyRitualRecord.dateKey || selectedRitualDateKey}::${jKey}`,
        resolvedCoords
      );
    }

    setDailyRitualRecord((prev) => {
      const existingEntry = prev.journals?.[jKey];
      const resolvedPhoto =
        photo === undefined ? existingEntry?.photo : photo === null ? undefined : photo;
      const resolvedAudio =
        audio === undefined ? existingEntry?.audio : audio === null ? undefined : audio;
      const finalCoords = resolvedCoords || existingEntry?.coordinates;
      if (!trimmed && !resolvedPhoto && !resolvedAudio) return prev;
      const updatedEntry: RitualJournalEntry = {
        ritualId,
        sankalpaTagId: sankalpaId,
        reflection: trimmed,
        mood,
        updatedAt,
        ghatName,
        ...(resolvedPhoto ? { photo: resolvedPhoto } : {}),
        ...(resolvedAudio ? { audio: resolvedAudio } : {}),
        ...(finalCoords ? { coordinates: finalCoords } : {}),
      };
      return {
        ...prev,
        journals: {
          ...(prev.journals || {}),
          [jKey]: updatedEntry,
        },
      };
    });
  };

  const deleteRitualJournalEntry = (ritualId: string, sankalpaId = activeSankalpa.id) => {
    const jKey = getJournalKey(sankalpaId, ritualId);
    setDailyRitualRecord((prev) => {
      const nextJournals = { ...(prev.journals || {}) };
      delete nextJournals[jKey];
      return {
        ...prev,
        journals: nextJournals,
      };
    });
  };

  // Offline Local Storage & IndexedDB Vault Sync for Remote Pilgrimage Treks
  const [offlineSyncStats, setOfflineSyncStats] = useState<OfflineSyncStats | null>(() =>
    loadCachedSyncStats()
  );
  const [isSyncingOfflineProfile, setIsSyncingOfflineProfile] = useState(false);
  const [hasPendingLocalSync, setHasPendingLocalSync] = useState(false);
  const syncSequenceRef = useRef(0);
  const [offlineMemoryGallery, setOfflineMemoryGallery] = useState<StoredMemoryEntry[]>(() =>
    collectAllMemoryPhotosFromRecords(getAllLocalRitualRecords())
  );
  const [offlineAudioGallery, setOfflineAudioGallery] = useState<StoredAudioEntry[]>(() =>
    collectAllAudioReflectionsFromRecords(getAllLocalRitualRecords())
  );

  const syncOfflineProfileNow = async (): Promise<OfflineSyncStats> => {
    const seq = ++syncSequenceRef.current;
    setHasPendingLocalSync(true);
    setIsSyncingOfflineProfile(true);
    try {
      const storageKey = `${DAILY_RITUALS_STORAGE_PREFIX}${dailyRitualRecord.dateKey}`;
      const shouldPersist =
        dailyRitualRecord.dateKey === todayRitualDateKey ||
        hasRitualRecordContent(dailyRitualRecord) ||
        Boolean(localStorage.getItem(storageKey));
      if (shouldPersist) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(dailyRitualRecord));
          setDailyRitualStorageError(null);
        } catch {
          setDailyRitualStorageError(
            'Device storage limit reached for offline media. Remove an older photo or audio clip to save new ones.'
          );
        }
      }
      const stats = await mirrorProfileToOfflineVault();
      setOfflineSyncStats(stats);
      const latestRecords = getAllLocalRitualRecords();
      setOfflineMemoryGallery(collectAllMemoryPhotosFromRecords(latestRecords));
      setOfflineAudioGallery(collectAllAudioReflectionsFromRecords(latestRecords));
      return stats;
    } finally {
      if (syncSequenceRef.current === seq) {
        setHasPendingLocalSync(false);
      }
      setIsSyncingOfflineProfile(false);
    }
  };

  const importOfflineProfileBackup = async (
    rawJson: string
  ): Promise<{ restoredDays: number; restoredPhotos: number }> => {
    const result = restoreOfflineProfileArchive(rawJson);
    if (result.activeDateRecord) {
      setDailyRitualRecord(result.activeDateRecord);
    } else {
      setDailyRitualRecord(getInitialRitualProgressRecord(todayRitualDateKey, primarySankalpaId));
    }
    try {
      const tagsRaw = localStorage.getItem('pushkar_pilgrim_tags');
      if (tagsRaw) setPilgrimTags(JSON.parse(tagsRaw));
      const contactsRaw = localStorage.getItem('pushkar_emergency_contacts_v1');
      if (contactsRaw) setEmergencyContacts(JSON.parse(contactsRaw));
      const remRaw = localStorage.getItem('pushkar_ritual_reminders_v1');
      if (remRaw) setRitualReminders(JSON.parse(remRaw));
      const passRaw = localStorage.getItem('pushkar_passes');
      if (passRaw) setMyPasses(JSON.parse(passRaw));
      const activeId = localStorage.getItem(SELECTED_SANKALPA_STORAGE_KEY);
      if (activeId) setActiveSankalpaTagIdState(activeId);
      setDailyGoalSetting(loadDailyGoalSetting());
    } catch {}
    await syncOfflineProfileNow();
    return { restoredDays: result.restoredDays, restoredPhotos: result.restoredPhotos };
  };

  // Recover any IndexedDB-backed memory photos & audio reflections on startup or date switch if localStorage was trimmed
  useEffect(() => {
    let mounted = true;
    Promise.all([
      restoreMissingPhotosFromIndexedDb(selectedRitualDateKey),
      restoreMissingAudiosFromIndexedDb(selectedRitualDateKey),
    ]).then(([photoResult, recoveredAudios]) => {
      const { memories: recoveredMemories, journalPhotos: recoveredJournalPhotos } = photoResult;
      if (
        !mounted ||
        (Object.keys(recoveredMemories).length === 0 &&
          Object.keys(recoveredJournalPhotos).length === 0 &&
          Object.keys(recoveredAudios).length === 0)
      ) {
        return;
      }
      setDailyRitualRecord((prev) => {
        if (prev.dateKey !== selectedRitualDateKey) return prev;
        const existingMemories = prev.memories || {};
        const missingMemKeys = Object.keys(recoveredMemories).filter(
          (k) => !existingMemories[k]
        );

        const existingJournals = prev.journals || {};
        const nextJournals = { ...existingJournals };
        let journalsChanged = false;
        Object.entries(recoveredJournalPhotos).forEach(([jKey, photo]) => {
          const currentEntry = nextJournals[jKey];
          if (currentEntry && !currentEntry.photo) {
            nextJournals[jKey] = { ...currentEntry, photo };
            journalsChanged = true;
          }
        });
        Object.entries(recoveredAudios).forEach(([jKey, audio]) => {
          const currentEntry = nextJournals[jKey];
          if (currentEntry && !currentEntry.audio) {
            nextJournals[jKey] = { ...currentEntry, audio };
            journalsChanged = true;
          }
        });

        if (missingMemKeys.length === 0 && !journalsChanged) return prev;
        return {
          ...prev,
          memories:
            missingMemKeys.length > 0
              ? { ...recoveredMemories, ...existingMemories }
              : existingMemories,
          journals: journalsChanged ? nextJournals : existingJournals,
        };
      });
    });
    return () => {
      mounted = false;
    };
  }, [selectedRitualDateKey]);

  // Firestore Cloud Sync State & Low-Connectivity Resilience
  const [cloudUser, setCloudUser] = useState<User | null>(() => auth.currentUser);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudMetaRevision, setCloudMetaRevision] = useState(0);
  const cloudSyncInFlightRef = useRef(false);
  const dailyRitualRecordRef = useRef(dailyRitualRecord);
  dailyRitualRecordRef.current = dailyRitualRecord;
  const activeSankalpaRef = useRef(activeSankalpa);
  activeSankalpaRef.current = activeSankalpa;

  const cloudSyncSnapshot = useMemo(
    () =>
      computeCloudSyncSnapshot({
        user: cloudUser,
        isOnline,
        isSyncing: isSyncingCloud,
        currentRecord: dailyRitualRecord,
        activeSankalpa,
        errorMessage: cloudSyncError,
      }),
    [
      cloudUser,
      isOnline,
      isSyncingCloud,
      dailyRitualRecord,
      activeSankalpa,
      cloudSyncError,
      cloudMetaRevision,
    ]
  );

  const runCloudSyncInternal = async (
    targetUser: User,
    forceAllRecent: boolean
  ): Promise<{ uploadedCount: number; syncedAtDisplay: string } | null> => {
    if (cloudSyncInFlightRef.current) return null;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setCloudSyncError(
        'Device is offline. Recent ritual logs and journal entries are safely saved locally — tap Force Sync when signal returns.'
      );
      return null;
    }

    cloudSyncInFlightRef.current = true;
    setIsSyncingCloud(true);
    setCloudSyncError(null);

    try {
      const res = await syncRitualLogsToCloud({
        user: targetUser,
        currentRecord: dailyRitualRecordRef.current,
        activeSankalpa: activeSankalpaRef.current,
        forceAllRecent,
      });
      setCloudMetaRevision((n) => n + 1);
      return {
        uploadedCount: res.uploadedCount,
        syncedAtDisplay: res.syncedAtDisplay,
      };
    } catch (err: any) {
      const msg =
        err?.message ||
        'Could not reach cloud storage due to weak connectivity. Local copy is safe — tap Force Sync to retry.';
      setCloudSyncError(msg);
      return null;
    } finally {
      cloudSyncInFlightRef.current = false;
      setIsSyncingCloud(false);
    }
  };

  const forceSyncCloudNow = async (): Promise<{
    uploadedCount: number;
    syncedAtDisplay: string;
  } | null> => {
    await syncOfflineProfileNow();
    const activeUser = cloudUser || auth.currentUser;
    if (!activeUser) {
      setCloudSyncError(
        'Sign in with Google to save ritual logs and journal entries to cloud storage.'
      );
      return null;
    }
    return runCloudSyncInternal(activeUser, true);
  };

  const hydrateCustomerRecordsAndProfile = async (
    targetUser: User,
    portalPreference: 'customer' | 'developer'
  ) => {
    if (!targetUser.emailVerified) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const [profile, myRecords] = await Promise.all([
        upsertUserAccountProfile({
          portalPreference,
          preferredLanguage: language,
          phone: emergencyContacts?.primary?.phone || undefined,
        }),
        fetchCustomerMyRecords(),
      ]);
      if (profile) {
        setCustomerProfile(profile);
      }
      if (myRecords) {
        if (myRecords.passes.length > 0) {
          setMyPasses((prev) => {
            const byId = new Map<string, HolyDipPass>();
            prev.forEach((p) => byId.set(p.id, p));
            myRecords.passes.forEach((sp) => {
              const existing = byId.get(sp.id);
              if (!existing || sp.status === 'scanned_entered') {
                byId.set(sp.id, sp);
              }
            });
            return Array.from(byId.values());
          });
        }
        if (myRecords.missingPersons.length > 0) {
          setMissingPersons((prev) => {
            const byId = new Map<string, MissingPerson>();
            prev.forEach((m) => byId.set(m.id, m));
            myRecords.missingPersons.forEach((sm) => byId.set(sm.id, sm));
            return Array.from(byId.values());
          });
        }
        if (myRecords.incidents.length > 0) {
          setIncidents((prev) => {
            const byId = new Map<string, EmergencyIncident>();
            prev.forEach((i) => byId.set(i.id, i));
            myRecords.incidents.forEach((si) => byId.set(si.id, si));
            return Array.from(byId.values());
          });
        }
      }
    } catch {
      // Safe offline/transient fallback
    }
  };

  const signInAsCustomer = async () => {
    setCustomerAuthError(null);
    setCloudSyncError(null);
    setIsAuthenticatingCustomer(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setCloudUser(cred.user);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        const session = await checkUnifiedAuthSession();
        if (!session.authenticated) {
          setCustomerAuthError(
            session.error || 'Could not verify your Google session with the backend.'
          );
          return;
        }
        await Promise.all([
          hydrateCustomerRecordsAndProfile(cred.user, 'customer'),
          refreshCloudSyncHashes(cred.user),
          refreshAuthoritySession(),
        ]);
        setCloudMetaRevision((n) => n + 1);
        await runCloudSyncInternal(cred.user, false);
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') return;
      const msg = err?.message || 'Customer Google sign-in failed. Please try again.';
      setCustomerAuthError(msg);
      setCloudSyncError(msg);
    } finally {
      setIsAuthenticatingCustomer(false);
    }
  };

  const signInForCloudSync = async () => {
    await signInAsCustomer();
  };

  const signOutCloudSync = async () => {
    try {
      await signOut(auth);
      setCloudUser(null);
      setCustomerProfile(null);
      setCustomerAuthError(null);
      setAuthorityUser(null);
      setAuthorityOfficers([]);
      setAuthorityAuthError(null);
      setCloudSyncError(null);
      setMode('pilgrim');
      setCloudMetaRevision((n) => n + 1);
    } catch (err: any) {
      const msg = err?.message || 'Could not sign out.';
      setCloudSyncError(msg);
      setCustomerAuthError(msg);
    }
  };

  const refreshAuthoritySession = async (): Promise<boolean> => {
    if (!auth.currentUser) {
      setAuthorityUser(null);
      setAuthorityOfficers([]);
      setAuthorityAuthError(null);
      return false;
    }
    setIsCheckingAuthority(true);
    setAuthorityAuthError(null);
    try {
      const session = await checkAuthoritySession();
      if (session.authorized && session.officer) {
        setAuthorityUser(session.officer);
        setAuthorityAuthError(null);
        const authBoot = await fetchAuthorityBootstrap();
        if (authBoot) {
          if (Array.isArray(authBoot.authorityOfficers)) {
            setAuthorityOfficers(authBoot.authorityOfficers);
          }
          if (Array.isArray(authBoot.passes) && authBoot.passes.length > 0) {
            setMyPasses((prev) => {
              const byId = new Map<string, HolyDipPass>();
              prev.forEach((p) => byId.set(p.id, p));
              authBoot.passes.forEach((sp) => byId.set(sp.id, sp));
              return Array.from(byId.values());
            });
          }
          if (Array.isArray(authBoot.missingPersons) && authBoot.missingPersons.length > 0) {
            setMissingPersons((prev) => {
              const byId = new Map<string, MissingPerson>();
              prev.forEach((m) => byId.set(m.id, m));
              authBoot.missingPersons.forEach((sm) => byId.set(sm.id, sm));
              return Array.from(byId.values());
            });
          }
          if (Array.isArray(authBoot.incidents) && authBoot.incidents.length > 0) {
            setIncidents((prev) => {
              const byId = new Map<string, EmergencyIncident>();
              prev.forEach((i) => byId.set(i.id, i));
              authBoot.incidents.forEach((si) => byId.set(si.id, si));
              return Array.from(byId.values());
            });
          }
        }
        return true;
      } else {
        setAuthorityUser(null);
        setAuthorityOfficers([]);
        setAuthorityAuthError(
          session.error || 'This Google account is not authorized for Developer & Authority Command access.'
        );
        return false;
      }
    } finally {
      setIsCheckingAuthority(false);
    }
  };

  const signInAsAuthority = async () => {
    setAuthorityAuthError(null);
    setIsCheckingAuthority(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setCloudUser(cred.user);
      const ok = await refreshAuthoritySession();
      if (typeof navigator === 'undefined' || navigator.onLine) {
        await Promise.all([
          hydrateCustomerRecordsAndProfile(cred.user, ok ? 'developer' : 'customer'),
          refreshCloudSyncHashes(cred.user),
        ]);
        setCloudMetaRevision((n) => n + 1);
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') return;
      setAuthorityAuthError(err?.message || 'Developer & Authority Google Sign-In failed.');
    } finally {
      setIsCheckingAuthority(false);
    }
  };

  const signOutAuthority = async () => {
    try {
      await signOut(auth);
      setCloudUser(null);
      setCustomerProfile(null);
      setCustomerAuthError(null);
      setAuthorityUser(null);
      setAuthorityOfficers([]);
      setAuthorityAuthError(null);
      setMode('pilgrim');
      setCloudMetaRevision((n) => n + 1);
    } catch (err: any) {
      setAuthorityAuthError(err?.message || 'Could not sign out.');
    }
  };

  const addAuthorityOfficer = async (
    officer: Omit<AuthorityOfficerRecord, 'addedBy' | 'updatedAt'>
  ) => {
    const res = await addAuthorityOfficerApi(officer);
    if (res.officers) setAuthorityOfficers(res.officers);
    return { error: res.error };
  };

  const removeAuthorityOfficer = async (email: string) => {
    const res = await removeAuthorityOfficerApi(email);
    if (res.officers) setAuthorityOfficers(res.officers);
    return { error: res.error };
  };

  // Subscribe to Firebase Auth changes and refresh verified Firestore hashes + Authority/Customer session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (user && (typeof navigator === 'undefined' || navigator.onLine)) {
        try {
          await Promise.all([
            refreshCloudSyncHashes(user),
            refreshAuthoritySession(),
            hydrateCustomerRecordsAndProfile(
              user,
              user.email?.toLowerCase() === 'saitagore348@gmail.com' ? 'developer' : 'customer'
            ),
          ]);
          setCloudMetaRevision((n) => n + 1);
        } catch {}
      } else {
        setCustomerProfile(null);
        setAuthorityUser(null);
        setAuthorityOfficers([]);
        setCloudMetaRevision((n) => n + 1);
      }
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to Firestore real-time passes & incidents for verified pilgrim/authority sync
  useEffect(() => {
    if (!cloudUser || !cloudUser.emailVerified || !isOnline) return;
    const unsubscribe = subscribeFirestorePassesAndIncidents({
      uid: cloudUser.uid,
      isAuthority: isAuthorityAuthorized,
      onPasses: (fsPasses) => {
        setMyPasses((prev) => {
          const byId = new Map<string, HolyDipPass>();
          prev.forEach((p) => byId.set(p.id, p));
          fsPasses.forEach((fp) => {
            const existing = byId.get(fp.id);
            if (!existing || fp.status === 'scanned_entered' || fp.status === 'cancelled') {
              byId.set(fp.id, { ...existing, ...fp });
            }
          });
          return Array.from(byId.values());
        });
      },
      onIncidents: (fsIncidents) => {
        setIncidents((prev) => {
          const byId = new Map<string, EmergencyIncident>();
          prev.forEach((i) => byId.set(i.id, i));
          fsIncidents.forEach((fi) => byId.set(fi.id, { ...byId.get(fi.id), ...fi }));
          return Array.from(byId.values());
        });
      },
    });
    return () => unsubscribe();
  }, [cloudUser?.uid, cloudUser?.emailVerified, isAuthorityAuthorized, isOnline]);

  // Auto-sync whenever profile ritual progress, photos, audio notes, tags, contacts, reminders, or passes update
  useEffect(() => {
    const latestRecords = getAllLocalRitualRecords();
    setOfflineMemoryGallery(collectAllMemoryPhotosFromRecords(latestRecords));
    setOfflineAudioGallery(collectAllAudioReflectionsFromRecords(latestRecords));
    const seq = ++syncSequenceRef.current;
    setHasPendingLocalSync(true);
    const timer = window.setTimeout(() => {
      mirrorProfileToOfflineVault().then((stats) => {
        setOfflineSyncStats(stats);
        if (syncSequenceRef.current === seq) {
          setHasPendingLocalSync(false);
        }
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [dailyRitualRecord, dailyGoalSetting, pilgrimTags, emergencyContacts, ritualReminders, myPasses]);

  // Debounced automatic Cloud Firestore sync whenever daily ritual logs / journals change while signed in & online
  useEffect(() => {
    if (!cloudUser || !isOnline) return;
    if (cloudSyncSnapshot.pendingDates.length === 0) return;

    const timer = window.setTimeout(() => {
      runCloudSyncInternal(cloudUser, false);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    cloudUser,
    isOnline,
    dailyRitualRecord,
    activeSankalpa,
    cloudSyncSnapshot.pendingDates.length,
  ]);

  // Listen to browser online/offline transitions and cross-tab localStorage updates
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      mirrorProfileToOfflineVault().then((stats) => setOfflineSyncStats(stats));
      const activeUser = auth.currentUser;
      if (activeUser) {
        setCloudSyncError(null);
        runCloudSyncInternal(activeUser, false);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleStorage = (ev: StorageEvent) => {
      if (!ev.key || !ev.newValue) return;
      try {
        if (ev.key === `${DAILY_RITUALS_STORAGE_PREFIX}${selectedRitualDateKey}`) {
          setDailyRitualRecord(JSON.parse(ev.newValue));
        } else if (ev.key === DAILY_GOAL_SETTING_STORAGE_KEY) {
          setDailyGoalSetting(loadDailyGoalSetting());
        } else if (ev.key === SELECTED_SANKALPA_STORAGE_KEY) {
          setActiveSankalpaTagIdState(ev.newValue);
        } else if (ev.key === 'pushkar_pilgrim_tags') {
          setPilgrimTags(JSON.parse(ev.newValue));
        } else if (ev.key === 'pushkar_emergency_contacts_v1') {
          setEmergencyContacts(JSON.parse(ev.newValue));
        } else if (ev.key === 'pushkar_ritual_reminders_v1') {
          setRitualReminders(JSON.parse(ev.newValue));
        } else if (ev.key === 'pushkar_passes') {
          setMyPasses(JSON.parse(ev.newValue));
        }
      } catch {}
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('storage', handleStorage);
    };
  }, [todayRitualDateKey, selectedRitualDateKey]);

  return (
    <PushkarContext.Provider
      value={{
        mode,
        setMode,
        event,
        setEvent,
        language,
        setLanguage,
        t,
        theme,
        toggleTheme,
        ghats,
        incidents,
        missingPersons,
        myPasses,
        selectedGhat,
        setSelectedGhat,
        activeRouteGhat,
        setActiveRouteGhat,
        showSosModal,
        setShowSosModal,
        showBookingModal,
        setShowBookingModal,
        sirenActive,
        toggleSiren,
        reportIncident,
        dispatchQrtUnit,
        resolveIncident,
        reportMissingPerson,
        updateMissingStatus,
        bookDipPass,
        cancelPass,
        markPassScanned,
        simulateSurgeScenario,
        updateGhatOperationalTelemetry,
        activeSurgeName,
        totalPilgrimsToday,
        parkingLots,
        transitHubs,
        rumours,
        reportRumour,
        verifyRumour,
        vipAlert,
        acknowledgeVipPulseRelease,
        hospitals,
        auditLogs,
        addAuditLog,
        activeAgencyFilter,
        setActiveAgencyFilter,
        accessibilityMode,
        toggleAccessibilityMode,
        iconicMode,
        toggleIconicMode,
        isOnline,
        isLiveConnected,
        pendingSyncCount,
        authReady,
        customerProfile,
        isAuthenticatingCustomer,
        customerAuthError,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        signInAsCustomer,
        authorityUser,
        isAuthorityAuthorized,
        isCheckingAuthority,
        authorityAuthError,
        authorityOfficers,
        signInAsAuthority,
        signOutAuthority,
        refreshAuthoritySession: async () => {
          await refreshAuthoritySession();
        },
        addAuthorityOfficer,
        removeAuthorityOfficer,
        notificationsEnabled,
        requestNotificationPermission,
        pushNotifications,
        sendLocalPushNotification,
        dismissNotification,
        clearAllNotifications,
        pilgrimTags,
        createPilgrimTag,
        transitRoutes,
        selectedTransitRoute,
        setSelectedTransitRoute,
        livePullUpdates,
        pullLatestUpdates,
        isPullingUpdates,
        googleMapsApiKey,
        weather,
        crowdPredictions,
        refreshWeather,
        isWeatherRefreshing,
        ttsActiveAlertId,
        isTtsSpeaking,
        ttsLanguage,
        setTtsLanguage,
        ttsSpeed,
        setTtsSpeed,
        speakSafetyAlert,
        stopTts,
        sosFeedbackReports,
        submitSosFeedbackReport,
        analyzeReportSentiment,
        updateSosReportStatus,
        isAnalyzingSentiment,
        shuttles,
        shuttleStops,
        selectedShuttle,
        setSelectedShuttle,
        selectedShuttleStop,
        setSelectedShuttleStop,
        findNearestShuttleStop,
        emergencyContacts,
        updateEmergencyContacts,
        ritualReminders,
        upsertRitualReminder,
        upsertBatchRitualReminders,
        removeRitualReminder,
        toggleRitualReminder,
        triggerRitualReminderNow,
        sankalpaOptions,
        activeSankalpaTagId,
        setActiveSankalpaTagId,
        activeSankalpa,
        selectedRitualDateKey,
        setSelectedRitualDateKey,
        dailyRitualRecord,
        dailyRitualMetrics,
        dailyRitualStorageError,
        toggleDailyRitual,
        addCustomDailyRitual,
        removeCustomDailyRitual,
        resetDailyRitualsForSankalpa,
        saveRitualMemoryPhoto,
        deleteRitualMemoryPhoto,
        saveRitualJournalEntry,
        deleteRitualJournalEntry,
        dailyGoalSetting,
        dailyGoalMetrics,
        updateDailyGoalSetting,
        logDailyGoalProgress,
        resetDailyGoalProgressForDate,
        offlineSyncStats,
        isSyncingOfflineProfile,
        hasPendingLocalSync,
        offlineMemoryGallery,
        offlineAudioGallery,
        syncOfflineProfileNow,
        importOfflineProfileBackup,
        cloudUser,
        cloudSyncSnapshot,
        isSyncingCloud,
        cloudSyncError,
        forceSyncCloudNow,
        signInForCloudSync,
        signOutCloudSync,
        ritualFocus,
        setRitualFocus,
        ritualTimeZone,
        setRitualTimeZone,
        autoFocusNotifyEnabled,
        setAutoFocusNotifyEnabled,
        focusLeadMinutes,
        setFocusLeadMinutes,
        activeRitualAlertToast,
        dismissRitualAlertToast,
        triggerImmediateRitualReminder,
        goalPushSettings,
        updateGoalPushSettings,
        setGoalPushActiveSync,
        triggerGoalPushNotificationNow,
      }}
    >
      {children}
    </PushkarContext.Provider>
  );
};

export const usePushkar = () => {
  const ctx = useContext(PushkarContext);
  if (!ctx) throw new Error('usePushkar must be used within PushkarProvider');
  return ctx;
};
