import { PilgrimTag, GhatSector, EventType } from '../types';

export interface DailyRitualItem {
  id: string;
  phase: 'morning' | 'midday' | 'evening';
  timeWindow: string;
  title: { en: string; te: string; hi: string; mr: string };
  subtitle: { en: string; te: string; hi: string; mr: string };
  safetyTip: { en: string; te: string; hi: string; mr: string };
  isCustom?: boolean;
  sankalpaTagId?: string;
}

export interface RitualMemoryPhoto {
  dataUrl: string;
  capturedAt: string;
  caption?: string;
  ghatName?: string;
}

export interface RitualAudioReflection {
  dataUrl: string;
  durationSeconds: number;
  recordedAt: string;
  mimeType?: string;
}

export type RitualReflectionMood =
  | 'Peaceful'
  | 'Grateful'
  | 'Devoted'
  | 'Reflective'
  | 'Overwhelmed';

export const SPIRITUAL_MOOD_OPTIONS: {
  id: RitualReflectionMood;
  label: string;
  description: string;
}[] = [
  { id: 'Peaceful', label: 'Peaceful', description: 'Calm, serene & centered' },
  { id: 'Grateful', label: 'Grateful', description: 'Thankful & blessed' },
  { id: 'Devoted', label: 'Devoted', description: 'Deeply focused in prayer' },
  { id: 'Reflective', label: 'Reflective', description: 'Thoughtful & introspective' },
  { id: 'Overwhelmed', label: 'Overwhelmed', description: 'Moved or seeking solace' },
];

export interface JournalLocationCoords {
  x: number;
  y: number;
  geoLat?: number;
  geoLng?: number;
  ghatId?: string;
  ghatName?: string;
  event?: EventType;
  cachedAt: string;
}

export interface RitualJournalEntry {
  ritualId: string;
  sankalpaTagId: string;
  reflection: string;
  mood?: RitualReflectionMood;
  updatedAt: string;
  ghatName?: string;
  photo?: RitualMemoryPhoto;
  audio?: RitualAudioReflection;
  coordinates?: JournalLocationCoords;
}

export type DailyGoalType = 'circumambulations' | 'meditation';

export interface DailyGoalSetting {
  goalType: DailyGoalType;
  circumambulationsTarget: number;
  meditationMinutesTarget: number;
  updatedAt?: string;
}

export interface DailyGoalLogEntry {
  id: string;
  type: DailyGoalType;
  amount: number;
  note?: string;
  loggedAt: string;
}

export interface DailyGoalProgress {
  circumambulationsDone: number;
  meditationMinutesDone: number;
  lastLoggedAt?: string;
  logs?: DailyGoalLogEntry[];
}

export interface RitualProgressRecord {
  dateKey: string;
  completedIds: Record<string, string>; // legacy & active-mirrored completion timestamps
  completedBySankalpa?: Record<string, Record<string, string>>; // sankalpaId -> { ritualId -> timestamp }
  customRituals: DailyRitualItem[];
  streakDays: number;
  memories?: Record<string, RitualMemoryPhoto>;
  journals?: Record<string, RitualJournalEntry>; // `${sankalpaTagId}::${ritualId}` -> journal reflection
  dailyGoalProgress?: DailyGoalProgress;
}

export function getJournalKey(sankalpaTagId: string, ritualId: string): string {
  return `${sankalpaTagId}::${ritualId}`;
}

export interface ActiveSankalpaSummary {
  id: string;
  label: string;
  pilgrimName: string;
  ghatId: string;
  ghatName: string;
  slot: string;
  isVulnerable: boolean;
}

export interface SankalpaRitualMetrics {
  rituals: DailyRitualItem[];
  completedMap: Record<string, string>;
  completedCount: number;
  totalCount: number;
  percentage: number;
  phaseStats: {
    morning: { done: number; total: number };
    midday: { done: number; total: number };
    evening: { done: number; total: number };
  };
}

export const DAILY_RITUALS_STORAGE_PREFIX = 'pushkar_daily_rituals_v1_';
export const SELECTED_SANKALPA_STORAGE_KEY = 'pushkar_selected_sankalpa_ritual_v1';
export const JOURNAL_COORDINATES_CACHE_KEY = 'pushkar_journal_coordinates_cache_v1';
export const DAILY_GOAL_SETTING_STORAGE_KEY = 'pushkar_daily_goal_setting_v1';

export const DEFAULT_DAILY_GOAL_SETTING: DailyGoalSetting = {
  goalType: 'circumambulations',
  circumambulationsTarget: 7,
  meditationMinutesTarget: 20,
};

export function loadDailyGoalSetting(): DailyGoalSetting {
  if (typeof window === 'undefined') return DEFAULT_DAILY_GOAL_SETTING;
  try {
    const raw = localStorage.getItem(DAILY_GOAL_SETTING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyGoalSetting>;
      if (parsed && typeof parsed === 'object') {
        const goalType: DailyGoalType =
          parsed.goalType === 'meditation' ? 'meditation' : 'circumambulations';
        const circ = Math.max(
          1,
          Math.min(999, Math.round(Number(parsed.circumambulationsTarget) || 7))
        );
        const med = Math.max(
          1,
          Math.min(999, Math.round(Number(parsed.meditationMinutesTarget) || 20))
        );
        return {
          goalType,
          circumambulationsTarget: circ,
          meditationMinutesTarget: med,
          updatedAt: parsed.updatedAt,
        };
      }
    }
  } catch {}
  return DEFAULT_DAILY_GOAL_SETTING;
}

export function saveDailyGoalSetting(setting: DailyGoalSetting): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DAILY_GOAL_SETTING_STORAGE_KEY, JSON.stringify(setting));
  } catch {}
}

export function loadCachedJournalCoordinates(): Record<string, JournalLocationCoords> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(JOURNAL_COORDINATES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, JournalLocationCoords>;
      }
    }
  } catch {}
  return {};
}

export function saveCachedJournalCoordinates(map: Record<string, JournalLocationCoords>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(JOURNAL_COORDINATES_CACHE_KEY, JSON.stringify(map));
  } catch {}
}

export function cacheJournalCoordinateEntry(
  cacheKey: string,
  coords: JournalLocationCoords
): void {
  const current = loadCachedJournalCoordinates();
  current[cacheKey] = coords;
  saveCachedJournalCoordinates(current);
}

function getOfflineCachedMapGhats(): { event: EventType; ghats: GhatSector[] }[] {
  if (typeof window === 'undefined') return [];
  const results: { event: EventType; ghats: GhatSector[] }[] = [];
  (['godavari', 'kumbh'] as EventType[]).forEach((ev) => {
    try {
      const raw = localStorage.getItem(`pushkar_offline_map_v1_${ev}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.ghats)) {
          results.push({ event: ev, ghats: parsed.ghats as GhatSector[] });
        }
      }
    } catch {}
  });
  return results;
}

export function resolveGhatCoordinates(
  target: { ghatId?: string; ghatName?: string },
  liveGhats: GhatSector[],
  activeEvent?: EventType
): JournalLocationCoords | undefined {
  const norm = (val?: string) => (val ? val.split('(')[0].trim().toLowerCase() : '');
  const targetName = norm(target.ghatName);

  const searchInList = (
    list: GhatSector[],
    ev?: EventType
  ): JournalLocationCoords | undefined => {
    const match = list.find((g) => {
      if (target.ghatId && g.id === target.ghatId) return true;
      if (targetName) {
        const gName = norm(g.name);
        if (gName === targetName || gName.includes(targetName) || targetName.includes(gName)) {
          return true;
        }
      }
      return false;
    });
    if (!match) return undefined;
    return {
      x: match.coordinates.x,
      y: match.coordinates.y,
      geoLat: match.geoCoordinates?.lat,
      geoLng: match.geoCoordinates?.lng,
      ghatId: match.id,
      ghatName: match.name.split('(')[0].trim(),
      event: ev,
      cachedAt: new Date().toISOString(),
    };
  };

  const fromLive = searchInList(liveGhats, activeEvent);
  if (fromLive) return fromLive;

  const offlinePackages = getOfflineCachedMapGhats();
  for (const pkg of offlinePackages) {
    const fromOffline = searchInList(pkg.ghats, pkg.event);
    if (fromOffline) return fromOffline;
  }

  return undefined;
}

export const DEFAULT_DAILY_RITUALS: DailyRitualItem[] = [
  {
    id: 'ritual-sankalpa-dawn',
    phase: 'morning',
    timeWindow: '05:00 – 06:00 AM',
    title: {
      en: 'Brahma Muhurta Sankalpa & River Vandanam',
      te: 'బ్రహ్మ ముహూర్త సంకల్పం & నదీ వందనం',
      hi: 'ब्रह्म मुहूर्त संकल्प एवं नदी वंदनम',
      mr: 'ब्रह्म मुहूर्त संकल्प व नदी वंदन',
    },
    subtitle: {
      en: 'Recite ancestral Gotra & family Sankalpa prayer before approaching the embankment steps.',
      te: 'ఘాట్ మెట్ల వద్దకు వెళ్ళే ముందు గోత్రనామాలతో పుష్కర సంకల్పం పఠించండి.',
      hi: 'घाट की सीढ़ियों पर जाने से पूर्व गोत्र व परिवार के कल्याण का संकल्प लें।',
      mr: 'घाटाच्या पायऱ्यांवर जाण्यापूर्वी गोत्र व कुटुंबाच्या कल्याणाचा संकल्प करा.',
    },
    safetyTip: {
      en: 'Verify Sankalpa safety wristband is fastened on elders & children.',
      te: 'పెద్దలు మరియు పిల్లలకు సంకల్ప భద్రతా ట్యాగ్ ఉందో లేదో సరిచూసుకోండి.',
      hi: 'बुजुर्गों व बच्चों की कलाई पर संकल्प सुरक्षा टैग जांच लें।',
      mr: 'ज्येष्ठ नागरिक व मुलांच्या हातावर संकल्प सुरक्षा टॅग तपासा.',
    },
  },
  {
    id: 'ritual-pavitra-snanam',
    phase: 'morning',
    timeWindow: '06:00 – 07:30 AM',
    title: {
      en: 'Pavitra Nadi Snanam (Consecrated 3-Dip Bath)',
      te: 'పవిత్ర నదీ స్నానం (మూడు మునకల పుణ్యస్నానం)',
      hi: 'पवित्र नदी स्नान (त्रिवेणी तीन डुबकी)',
      mr: 'पवित्र नदी स्नान (तीन पवित्र डुबक्या)',
    },
    subtitle: {
      en: 'Perform three sacred immersions inside designated shallow safety barricade chains.',
      te: 'భద్రతా గొలుసుల లోపల సురక్షిత నీటి లోతులో మూడు పుణ్య మునకలు వేయండి.',
      hi: 'सुरक्षा बैरिकेड चेन के भीतर निर्धारित जल स्तर में तीन पवित्र डुबकियां लगाएं।',
      mr: 'सुरक्षा साखळीच्या आत सुरक्षित पाण्याच्या खोलीत तीन पवित्र डुबक्या घ्या.',
    },
    safetyTip: {
      en: 'Prefer calm green-tier ghats (<2 ppl/m²) — spiritual merit is equal everywhere.',
      te: 'తక్కువ రద్దీ గల గ్రీన్ జోన్ ఘాట్‌లను ఎంచుకోండి — పుణ్యఫలం అన్నిటా సమానమే.',
      hi: 'कम भीड़ वाले शांत घाट चुनें — सभी प्रतिष्ठित घाटों का पुण्य समान है।',
      mr: 'कमी गर्दीचा हिरवा झोन घाट निवडा — सर्व घाटांवर पुण्य समान असते.',
    },
  },
  {
    id: 'ritual-surya-arghyam',
    phase: 'morning',
    timeWindow: '07:30 – 08:30 AM',
    title: {
      en: 'Surya Arghyam & Pitru Tarpanam',
      te: 'సూర్య అర్ఘ్యం & పితృ తర్పణం',
      hi: 'सूर्य अर्घ्य एवं पितृ तर्पण',
      mr: 'सूर्य अर्घ्य व पितृ तर्पण',
    },
    subtitle: {
      en: 'Offer sacred river water to the rising Sun and pay ancestral homage at designated Vedic pavilions.',
      te: 'ఉదయించే సూర్యునికి అర్ఘ్యం సమర్పించి, వేద మండపాలలో పితృ తర్పణాలు వదలండి.',
      hi: 'उगते सूर्य को जल अर्पित करें और निर्धारित वैदिक मंडप में तर्पण करें।',
      mr: 'उगवत्या सूर्याला अर्घ्य अर्पण करा व वैदिक मंडपात पितृ तर्पण करा.',
    },
    safetyTip: {
      en: 'Move out of wet steps promptly so incoming devotees do not slip or bottleneck.',
      te: 'స్నానం తర్వాత మెట్లపై నిలబడకుండా వేద మండపం వైపు కదలండి.',
      hi: 'स्नान के बाद सीढ़ियां खाली करें ताकि पीछे के श्रद्धालुओं को सुविधा हो।',
      mr: 'स्नानानंतर पायऱ्या मोकळ्या करा जेणेकरून गर्दी होणार नाही.',
    },
  },
  {
    id: 'ritual-temple-darshan',
    phase: 'midday',
    timeWindow: '09:30 – 11:30 AM',
    title: {
      en: 'Kshetra Devata Darshan & Archana',
      te: 'క్షేత్ర దేవతా దర్శనం & అర్చన',
      hi: 'क्षेत्र देवता दर्शन एवं अर्चना',
      mr: 'क्षेत्र देवता दर्शन व अर्चना',
    },
    subtitle: {
      en: 'Visit the riverfront shrine after changing into dry attire; carry drinking water.',
      te: 'పొడి వస్త్రాలు ధరించిన తర్వాత ఆలయ దర్శనం చేసుకోండి; మంచినీరు వెంట ఉంచుకోండి.',
      hi: 'सूखे वस्त्र धारण कर मंदिर दर्शन करें व पीने का पानी साथ रखें।',
      mr: 'कोरडे वस्त्र परिधान करून मंदिर दर्शन घ्या; सोबत पिण्याचे पाणी ठेवा.',
    },
    safetyTip: {
      en: 'Rest at shaded drinking water & ORS stalls every 30 minutes in midday heat.',
      te: 'మధ్యాహ్న ఎండలో ప్రతి 30 నిమిషాలకు చలివేంద్రాల వద్ద విశ్రాంతి తీసుకోండి.',
      hi: 'दोपहर की धूप में हर 30 मिनट में पेयजल व ORS केंद्र पर विश्राम करें।',
      mr: 'दुपारच्या उन्हात दर ३० मिनिटांनी पाणपोई व ORS केंद्रावर विश्रांती घ्या.',
    },
  },
  {
    id: 'ritual-annadanam-seva',
    phase: 'midday',
    timeWindow: '12:00 – 02:00 PM',
    title: {
      en: 'Annadanam, Go-Puja & Sacred Dakshina',
      te: 'అన్నదానం, గోపూజ & దానధర్మాలు',
      hi: 'अन्नदान, गौ-पूजा एवं दान-पुण्य',
      mr: 'अन्नदान, गोपूजन व दानधर्म',
    },
    subtitle: {
      en: 'Partake in community Annadanam prasadam and offer charitable donations at official Endowment counters.',
      te: 'అధికారిక అన్నదాన సత్రంలో ప్రసాదం స్వీకరించి ధార్మిక సేవలో పాల్గొనండి.',
      hi: 'आधिकारिक अन्नक्षेत्र में प्रसाद ग्रहण करें एवं धर्मार्थ दान करें।',
      mr: 'अधिकृत अन्नछत्रात प्रसाद घ्या व धर्मादाय सेवेत सहभागी व्हा.',
    },
    safetyTip: {
      en: 'Donate only at verified government Endowment kiosks with printed receipts.',
      te: 'రసీదు ఇచ్చే అధికారిక దేవాదాయ కౌంటర్లలో మాత్రమే విరాళాలు ఇవ్వండి.',
      hi: 'केवल आधिकारिक रसीद वाले देवस्थान काउंटर पर ही दान करें।',
      mr: 'केवळ पावती देणाऱ्या अधिकृत देवस्थान काऊंटरवरच दान करा.',
    },
  },
  {
    id: 'ritual-sandhya-aarti',
    phase: 'evening',
    timeWindow: '06:00 – 07:15 PM',
    title: {
      en: 'Maha Nadi Sandhya Aarti & Deepa Danam',
      te: 'మహా నదీ సంధ్యా హారతి & దీపదానం',
      hi: 'महा नदी संध्या आरती एवं दीपदान',
      mr: 'महा नदी संध्या आरती व दीपदान',
    },
    subtitle: {
      en: 'Float eco-friendly leaf lamps along the calm riverside promenade during evening Vedic chanting.',
      te: 'సాయంత్రం వేద మంత్రోచ్ఛారణల మధ్య పర్యావరణ అనుకూల దీపాలను నదిలో సమర్పించండి.',
      hi: 'संध्या वैदिक मंत्रोच्चार के बीच पर्यावरण-अनुकूल पत्तों के दीप अर्पित करें।',
      mr: 'संध्याकाळच्या वेदमंत्रांच्या घोषात पर्यावरणपूरक पत्रावळीचे दिवे अर्पण करा.',
    },
    safetyTip: {
      en: 'Keep children close during evening dusk and use well-lit arterial exit paths.',
      te: 'సాయంత్రం రద్దీలో పిల్లల చేయి పట్టుకొని వెలుతురు ఉన్న మార్గంలో బయటకు రండి.',
      hi: 'संध्या भीड़ में बच्चों का हाथ पकड़े रहें व रोशनी वाले निकास मार्ग से लौटें।',
      mr: 'संध्याकाळच्या गर्दीत मुलांचा हात धरा व प्रकाश असलेल्या मार्गाने बाहेर पडा.',
    },
  },
];

export function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function buildSankalpaOptions(
  pilgrimTags: PilgrimTag[],
  ghats: GhatSector[]
): ActiveSankalpaSummary[] {
  if (pilgrimTags.length > 0) {
    return pilgrimTags.map((tag) => ({
      id: tag.tagId,
      label: `${tag.pilgrimName} · ${tag.assignedGhatName}`,
      pilgrimName: tag.pilgrimName,
      ghatId: tag.assignedGhatId,
      ghatName: tag.assignedGhatName,
      slot: tag.holyDipTimeSlot,
      isVulnerable: tag.isVulnerable,
    }));
  }
  const defaultGhat = ghats[0];
  const defaultGhatName = defaultGhat?.name.split('(')[0].trim() || 'Saraswati Ghat';
  return [
    {
      id: 'default-sankalpa',
      label: `Family Sankalpa · ${defaultGhatName}`,
      pilgrimName: 'Family Sankalpa',
      ghatId: defaultGhat?.id || 'saraswati-ghat',
      ghatName: defaultGhatName,
      slot: '06:00 AM - 08:00 AM',
      isVulnerable: false,
    },
  ];
}

export function getInitialRitualProgressRecord(
  dateKey: string,
  primarySankalpaId: string
): RitualProgressRecord {
  const storageKey = `${DAILY_RITUALS_STORAGE_PREFIX}${dateKey}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved) as RitualProgressRecord;
      if (parsed && parsed.dateKey === dateKey) {
        return {
          ...parsed,
          customRituals: Array.isArray(parsed.customRituals) ? parsed.customRituals : [],
          completedIds: parsed.completedIds || {},
          completedBySankalpa: parsed.completedBySankalpa || {
            [primarySankalpaId]: parsed.completedIds || {},
          },
        };
      }
    }
  } catch {}

  const defaultMap: Record<string, string> = {
    'ritual-sankalpa-dawn': '05:40 AM',
  };
  return {
    dateKey,
    completedIds: defaultMap,
    completedBySankalpa: {
      [primarySankalpaId]: defaultMap,
    },
    customRituals: [],
    streakDays: 3,
  };
}

export function hasRitualRecordContent(record?: RitualProgressRecord | null): boolean {
  if (!record) return false;
  if (Object.keys(record.completedIds || {}).length > 0) return true;
  if (
    record.completedBySankalpa &&
    Object.values(record.completedBySankalpa).some((m) => Object.keys(m || {}).length > 0)
  ) {
    return true;
  }
  if ((record.customRituals || []).length > 0) return true;
  if (Object.keys(record.memories || {}).length > 0) return true;
  if (Object.keys(record.journals || {}).length > 0) return true;
  if (
    (record.dailyGoalProgress?.circumambulationsDone || 0) > 0 ||
    (record.dailyGoalProgress?.meditationMinutesDone || 0) > 0
  ) {
    return true;
  }
  return false;
}

export function getRitualProgressRecordForDate(
  dateKey: string,
  primarySankalpaId: string,
  todayKey = getTodayDateKey()
): RitualProgressRecord {
  if (dateKey === todayKey) {
    return getInitialRitualProgressRecord(dateKey, primarySankalpaId);
  }
  const storageKey = `${DAILY_RITUALS_STORAGE_PREFIX}${dateKey}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved) as RitualProgressRecord;
      if (parsed && parsed.dateKey === dateKey) {
        return {
          ...parsed,
          customRituals: Array.isArray(parsed.customRituals) ? parsed.customRituals : [],
          completedIds: parsed.completedIds || {},
          completedBySankalpa: parsed.completedBySankalpa || {
            [primarySankalpaId]: parsed.completedIds || {},
          },
        };
      }
    }
  } catch {}
  return {
    dateKey,
    completedIds: {},
    completedBySankalpa: {
      [primarySankalpaId]: {},
    },
    customRituals: [],
    streakDays: 0,
  };
}

export function getRitualsForSankalpa(
  customRituals: DailyRitualItem[],
  sankalpaTagId: string
): DailyRitualItem[] {
  const scopedCustom = (customRituals || []).filter(
    (r) => !r.sankalpaTagId || r.sankalpaTagId === sankalpaTagId
  );
  return [...DEFAULT_DAILY_RITUALS, ...scopedCustom];
}

export function getCompletedMapForSankalpa(
  record: RitualProgressRecord,
  sankalpaTagId: string,
  primarySankalpaId: string
): Record<string, string> {
  if (record.completedBySankalpa && record.completedBySankalpa[sankalpaTagId]) {
    return record.completedBySankalpa[sankalpaTagId];
  }
  if (sankalpaTagId === primarySankalpaId) {
    return record.completedIds || {};
  }
  return {};
}

export function calculateSankalpaRitualMetrics(
  record: RitualProgressRecord,
  sankalpaTagId: string,
  primarySankalpaId: string
): SankalpaRitualMetrics {
  const rituals = getRitualsForSankalpa(record.customRituals, sankalpaTagId);
  const completedMap = getCompletedMapForSankalpa(record, sankalpaTagId, primarySankalpaId);

  const phaseStats = {
    morning: { done: 0, total: 0 },
    midday: { done: 0, total: 0 },
    evening: { done: 0, total: 0 },
  };

  let completedCount = 0;
  rituals.forEach((ritual) => {
    const isDone = Boolean(completedMap[ritual.id]);
    phaseStats[ritual.phase].total += 1;
    if (isDone) {
      completedCount += 1;
      phaseStats[ritual.phase].done += 1;
    }
  });

  const totalCount = rituals.length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return {
    rituals,
    completedMap,
    completedCount,
    totalCount,
    percentage,
    phaseStats,
  };
}

export interface DailyGoalMetrics {
  goalType: DailyGoalType;
  target: number;
  current: number;
  remaining: number;
  percentage: number;
  achieved: boolean;
  unitLabel: string;
  unitShort: string;
  circumambulationsDone: number;
  circumambulationsTarget: number;
  meditationMinutesDone: number;
  meditationMinutesTarget: number;
  logs: DailyGoalLogEntry[];
  lastLoggedAt?: string;
}

export function calculateDailyGoalMetrics(
  setting: DailyGoalSetting,
  record?: RitualProgressRecord | null
): DailyGoalMetrics {
  const progress = record?.dailyGoalProgress;
  const circumambulationsDone = Math.max(0, progress?.circumambulationsDone || 0);
  const meditationMinutesDone = Math.max(0, progress?.meditationMinutesDone || 0);
  const goalType = setting.goalType;
  const target =
    goalType === 'circumambulations'
      ? Math.max(1, setting.circumambulationsTarget)
      : Math.max(1, setting.meditationMinutesTarget);
  const current =
    goalType === 'circumambulations' ? circumambulationsDone : meditationMinutesDone;
  const percentage = Math.min(100, Math.round((current / target) * 100));
  const remaining = Math.max(0, target - current);

  return {
    goalType,
    target,
    current,
    remaining,
    percentage,
    achieved: current >= target,
    unitLabel: goalType === 'circumambulations' ? 'Circumambulations' : 'Meditation Minutes',
    unitShort: goalType === 'circumambulations' ? 'rounds' : 'min',
    circumambulationsDone,
    circumambulationsTarget: setting.circumambulationsTarget,
    meditationMinutesDone,
    meditationMinutesTarget: setting.meditationMinutesTarget,
    logs: Array.isArray(progress?.logs) ? progress.logs : [],
    lastLoggedAt: progress?.lastLoggedAt,
  };
}
