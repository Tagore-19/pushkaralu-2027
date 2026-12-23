import React, { useState, useMemo } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  BellRing,
  CalendarClock,
  Sun,
  Sunrise,
  Sunset,
  AlertTriangle,
  Plus,
  CheckCircle2,
  MapPin,
  BookOpen,
  Camera,
  Mic,
  ArrowRight,
  History,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  DEFAULT_DAILY_RITUALS,
  DailyRitualItem,
  RitualJournalEntry,
  RitualProgressRecord,
  getCompletedMapForSankalpa,
  getRitualsForSankalpa,
  hasRitualRecordContent,
} from '../lib/dailyRituals';
import { getAllLocalRitualRecords } from '../lib/offlineProfileSync';
import { formatAudioDuration } from './RitualAudioRecorderModal';
import { SpiritualMoodTag } from './SpiritualMoodPicker';

interface RitualCalendarSectionProps {
  onBookSlot: () => void;
  onOpenDateInTracker?: (dateKey: string) => void;
}

interface FestivalDateEntry {
  dateKey: string; // YYYY-MM-DD
  name: { en: string; te: string; hi: string; mr: string };
  tithi: string;
  eventScope: 'both' | 'godavari' | 'kumbh';
  significance: { en: string; te: string; hi: string; mr: string };
  recommendedGhat: string;
  auspiciousWindow: string; // HH:MM - HH:MM display
  reminderTime24: string; // HH:MM for scheduling
  crowdLevel: 'Low' | 'Elevated' | 'Peak Surge';
}

const SACRED_FESTIVAL_DATES: FestivalDateEntry[] = [
  {
    dateKey: '2026-11-15',
    name: {
      en: 'Naga Panchami & Kartika Snanam',
      te: 'నాగ పంచమి & కార్తీక పుణ్యస్నానం',
      hi: 'नाग पंचमी एवं कार्तिक स्नान',
      mr: 'नाग पंचमी व कार्तिक स्नान',
    },
    tithi: 'Kartika Shukla Panchami',
    eventScope: 'both',
    significance: {
      en: 'Early dawn Godavari & Ganga snanam followed by Nagendra Archana.',
      te: 'తెల్లవారుజామున నదీ స్నానం మరియు ఆలయ దర్శనం.',
      hi: 'प्रातः पवित्र नदी स्नान एवं दीपदान पुण्य।',
      mr: 'पहाटे पवित्र नदी स्नान व दीपदान.',
    },
    recommendedGhat: 'Saraswati Ghat',
    auspiciousWindow: '05:15 AM – 06:45 AM',
    reminderTime24: '05:15',
    crowdLevel: 'Low',
  },
  {
    dateKey: '2026-11-20',
    name: {
      en: 'Utthana / Prabodhini Ekadashi',
      te: 'ఉత్థాన ఏకాదశి (క్షీరాబ్ధి ద్వాదశి ముందు)',
      hi: 'प्रबोधिनी / देवउठनी एकादशी',
      mr: 'प्रबोधिनी एकादशी',
    },
    tithi: 'Kartika Shukla Ekadashi',
    eventScope: 'both',
    significance: {
      en: 'Sacred Tulasi-Damodara worship and twilight Deepa Danam along calm ghats.',
      te: 'తులసి పూజ మరియు నదీ తీరంలో సాయంత్రం దీపదానం.',
      hi: 'तुलसी पूजन एवं संध्या नदी दीपदान।',
      mr: 'तुळशी पूजन व संध्याकाळी नदीकाठी दीपदान.',
    },
    recommendedGhat: 'Markandeya Ghat',
    auspiciousWindow: '05:30 AM – 07:10 AM',
    reminderTime24: '05:30',
    crowdLevel: 'Elevated',
  },
  {
    dateKey: '2026-11-24',
    name: {
      en: 'Kartika Purnima · Maha Deepotsavam',
      te: 'కార్తీక పౌర్ణమి · మహా దీపోత్సవం',
      hi: 'कार्तिक पूर्णिमा · महा देव दीपावली',
      mr: 'कार्तिक पौर्णिमा · महा दीपौत्सव',
    },
    tithi: 'Kartika Purnima',
    eventScope: 'both',
    significance: {
      en: 'Major sacred bathing day with 100,000+ evening leaf lamps floated on the river.',
      te: 'కోటి దీపోత్సవం మరియు కార్తీక పౌర్ణమి మహా స్నానం.',
      hi: 'प्रमुख पूर्णिमा महास्नान एवं नदी आरती दीपदान।',
      mr: 'प्रमुख पौर्णिमा महास्नान व नदी आरती.',
    },
    recommendedGhat: 'Saraswati Ghat (Low Wait Alternate)',
    auspiciousWindow: '04:48 AM – 06:30 AM',
    reminderTime24: '04:48',
    crowdLevel: 'Peak Surge',
  },
  {
    dateKey: '2026-12-04',
    name: {
      en: 'Utpanna Ekadashi Snanam',
      te: 'ఉత్పన్న ఏకాదశి స్నానం',
      hi: 'उत्पन्ना एकादशी स्नान',
      mr: 'उत्पन्ना एकादशी स्नान',
    },
    tithi: 'Margashirsha Krishna Ekadashi',
    eventScope: 'both',
    significance: {
      en: 'Auspicious Vishnu Sahasranama Parayanam and silent sunrise river dip.',
      te: 'విష్ణు సహస్రనామ పారాయణం మరియు సూర్యోదయ స్నానం.',
      hi: 'विष्णु सहस्रनाम पाठ व सूर्योदय स्नान।',
      mr: 'विष्णु सहस्रनाम पठण व सूर्योदय स्नान.',
    },
    recommendedGhat: 'Dowleswaram Barrage Ghat',
    auspiciousWindow: '05:25 AM – 06:50 AM',
    reminderTime24: '05:25',
    crowdLevel: 'Low',
  },
  {
    dateKey: '2026-12-20',
    name: {
      en: 'Mokshada Ekadashi & Gita Jayanti',
      te: 'మోక్షద ఏకాదశి & గీతా జయంతి',
      hi: 'मोक्षदा एकादशी एवं गीता जयंती',
      mr: 'मोक्षदा एकादशी व गीता जयंती',
    },
    tithi: 'Margashirsha Shukla Ekadashi',
    eventScope: 'both',
    significance: {
      en: 'Bhagavad Gita chanting at Vedic pavilions and Pitru Tarpanam.',
      te: 'వేద మండపాలలో గీతా పారాయణం మరియు పితృ తర్పణాలు.',
      hi: 'वैदिक मंडप में गीता पाठ व तर्पण।',
      mr: 'वैदिक मंडपात गीता पठण व तर्पण.',
    },
    recommendedGhat: 'Saraswati Ghat',
    auspiciousWindow: '05:40 AM – 07:15 AM',
    reminderTime24: '05:40',
    crowdLevel: 'Elevated',
  },
  {
    dateKey: '2027-01-14',
    name: {
      en: 'Makara Sankranti · Punya Snanam',
      te: 'మకర సంక్రాంతి · పుణ్య స్నానం',
      hi: 'मकर संक्रांति · महा पुण्य स्नान',
      mr: 'मकर संक्रांत · पुण्य स्नान',
    },
    tithi: 'Uttarayana Punyakalam',
    eventScope: 'both',
    significance: {
      en: 'Sun enters Capricorn (Uttarayana); sesame Til-Tarpanam and Annadanam.',
      te: 'ఉత్తరాయణ పుణ్యకాల స్నానం, తిల తర్పణం మరియు అన్నదానం.',
      hi: 'उत्तरायण पुण्यकाल स्नान, तिल दान व अन्नदान।',
      mr: 'उत्तरायण पुण्यकाळ स्नान, तीळ-तर्पण व अन्नदान.',
    },
    recommendedGhat: 'Pushkar Ghat / Arail Ghat',
    auspiciousWindow: '05:35 AM – 08:20 AM',
    reminderTime24: '05:35',
    crowdLevel: 'Peak Surge',
  },
  {
    dateKey: '2027-03-06',
    name: {
      en: 'Maha Shivaratri · Lingodbhava Snanam',
      te: 'మహా శివరాత్రి · పవిత్ర స్నానం',
      hi: 'महा शिवरात्रि · पवित्र संगम स्नान',
      mr: 'महाशिवरात्र · पवित्र स्नान',
    },
    tithi: 'Phalguna Krishna Chaturdashi',
    eventScope: 'both',
    significance: {
      en: 'All-night Shiva Abhishekam following dawn river purification.',
      te: 'ఉదయ స్నానం అనంతరం కోటిలింగాల క్షేత్రంలో రుద్రాభిషేకం.',
      hi: 'प्रातः स्नान के पश्चात रुद्राभिषेक एवं रात्रि जागरण।',
      mr: 'पहाटे स्नानानंतर रुद्राभिषेक व जागरण.',
    },
    recommendedGhat: 'Kotilingala Ghat (Express Slot)',
    auspiciousWindow: '05:10 AM – 06:40 AM',
    reminderTime24: '05:10',
    crowdLevel: 'Peak Surge',
  },
  {
    dateKey: '2027-07-14',
    name: {
      en: 'Godavari Pushkaralu · Prarambha Snanam',
      te: 'గోదావరి పుష్కరాలు · ప్రారంభ మహా స్నానం',
      hi: 'गोदावरी पुष्करालु · प्रथम महा स्नान',
      mr: 'गोदावरी पुष्कर · प्रथम महास्नान',
    },
    tithi: 'Brihaspati Simha Rashi Pravesham',
    eventScope: 'godavari',
    significance: {
      en: 'Opening day of once-in-12-years Godavari Pushkaralu. High surge expected at Pushkar Ghat.',
      te: 'పుష్కర ప్రారంభ దినం — తక్కువ రద్దీ గల సరస్వతి లేదా ధవళేశ్వరం ఘాట్ ఎంచుకోండి.',
      hi: '१२ वर्षों में एक बार आने वाले पुष्कर का प्रथम दिवस।',
      mr: 'पुष्कर पर्वाचा पहिला दिवस; सुरक्षित घाटाची निवड करा.',
    },
    recommendedGhat: 'Saraswati Ghat',
    auspiciousWindow: '04:30 AM – 06:30 AM',
    reminderTime24: '04:30',
    crowdLevel: 'Peak Surge',
  },
  {
    dateKey: '2027-07-22',
    name: {
      en: 'Pushkaralu Maha Shravana Snanam',
      te: 'పుష్కర మహా శ్రవణ పుణ్య స్నానం',
      hi: 'पुष्कर महा श्रवण पुण्य स्नान',
      mr: 'पुष्कर महा श्रवण पुण्य स्नान',
    },
    tithi: 'Ashadha Purnima / Guruvara Pushkar',
    eventScope: 'both',
    significance: {
      en: 'Peak auspicious Thursday Pushkaralu dip window with Vedic river aarti.',
      te: 'గురువార పుష్కర మహా స్నానం మరియు వేద నదీ హారతి.',
      hi: 'बृहस्पतिवार विशेष पुण्य स्नान एवं वैदिक महाआरती।',
      mr: 'गुरुवार विशेष पुण्य स्नान व महाआरती.',
    },
    recommendedGhat: 'Saraswati Ghat / Sangam',
    auspiciousWindow: '05:00 AM – 07:30 AM',
    reminderTime24: '05:00',
    crowdLevel: 'Peak Surge',
  },
  {
    dateKey: '2027-07-25',
    name: {
      en: 'Antya Pushkaralu · Samapti Snanam',
      te: 'అంత్య పుష్కర సమాప్తి పుణ్య స్నానం',
      hi: 'अन्त्य पुष्कर समाप्ति स्नान',
      mr: 'अन्त्य पुष्कर समाप्ती स्नान',
    },
    tithi: 'Pushkar Dwadasa Dina Samapti',
    eventScope: 'godavari',
    significance: {
      en: 'Closing day gratitude ritual and eco-friendly Deepa Danam.',
      te: 'పుష్కర ముగింపు కృతజ్ఞతా స్నానం మరియు దీపదానం.',
      hi: 'पुष्कर समापन कृतज्ञता स्नान एवं दीपदान।',
      mr: 'पुष्कर सांगता स्नान व दीपदान.',
    },
    recommendedGhat: 'Dowleswaram Barrage Ghat',
    auspiciousWindow: '05:20 AM – 07:00 AM',
    reminderTime24: '05:20',
    crowdLevel: 'Elevated',
  },
];

// Day-of-week Rahu Kalam (local solar reference)
const RAHU_KALAM_BY_DAY = [
  '04:30 PM – 06:00 PM', // Sunday
  '07:30 AM – 09:00 AM', // Monday
  '03:00 PM – 04:30 PM', // Tuesday
  '12:00 PM – 01:30 PM', // Wednesday
  '01:30 PM – 03:00 PM', // Thursday
  '10:30 AM – 12:00 PM', // Friday
  '09:00 AM – 10:30 AM', // Saturday
];

function toDateKey(year: number, monthIndex0: number, day: number): string {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayDateKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface CompletedRitualHistoryItem {
  ritualId: string;
  title: string;
  phase: 'morning' | 'midday' | 'evening';
  timestamp: string;
}

interface JournalHistoryItem {
  journalKey: string;
  ritualTitle: string;
  entry: RitualJournalEntry;
}

interface DayHistorySummary {
  dateKey: string;
  completedCount: number;
  completedItems: CompletedRitualHistoryItem[];
  journalCount: number;
  journalItems: JournalHistoryItem[];
  photoCount: number;
  audioCount: number;
  circumambulationsDone: number;
  meditationMinutesDone: number;
}

export const RitualCalendarSection: React.FC<RitualCalendarSectionProps> = ({
  onBookSlot,
  onOpenDateInTracker,
}) => {
  const {
    language,
    event,
    myPasses,
    ritualReminders,
    pilgrimTags,
    ghats,
    upsertRitualReminder,
    sendLocalPushNotification,
    activeSankalpa,
    sankalpaOptions,
    dailyRitualRecord,
    selectedRitualDateKey,
    setSelectedRitualDateKey,
  } = usePushkar();

  const todayKey = getTodayDateKey();
  const initialDate = useMemo(() => {
    const [y, m] = (selectedRitualDateKey || todayKey).split('-').map(Number);
    return { year: y || 2026, month: (m || 11) - 1 };
  }, [todayKey, selectedRitualDateKey]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month); // 0-indexed
  const [selectedDateKey, setSelectedDateKey] = useState(selectedRitualDateKey || todayKey);
  const [calendarFilter, setCalendarFilter] = useState<
    'all' | 'history' | 'festivals' | 'personal'
  >('all');
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);

  const primarySankalpaId = sankalpaOptions[0]?.id || 'default-sankalpa';

  // Aggregate real saved ritual & journal history by dateKey
  const historyByDate = useMemo(() => {
    const stored = getAllLocalRitualRecords();
    if (
      dailyRitualRecord?.dateKey &&
      (dailyRitualRecord.dateKey === todayKey ||
        Boolean(stored[dailyRitualRecord.dateKey]) ||
        hasRitualRecordContent(dailyRitualRecord))
    ) {
      stored[dailyRitualRecord.dateKey] = dailyRitualRecord;
    }

    const map = new Map<string, DayHistorySummary>();

    Object.entries(stored).forEach(([dateKey, rec]: [string, RitualProgressRecord]) => {
      if (!rec) return;
      const allRitualsForDate = getRitualsForSankalpa(
        rec.customRituals || [],
        activeSankalpa.id
      );
      const ritualLookup = new Map<string, DailyRitualItem>();
      DEFAULT_DAILY_RITUALS.forEach((r) => ritualLookup.set(r.id, r));
      (rec.customRituals || []).forEach((r) => ritualLookup.set(r.id, r));

      const activeCompletedMap = getCompletedMapForSankalpa(
        rec,
        activeSankalpa.id,
        primarySankalpaId
      );

      const completedItems: CompletedRitualHistoryItem[] = [];
      allRitualsForDate.forEach((r) => {
        const ts = activeCompletedMap[r.id];
        if (ts) {
          completedItems.push({
            ritualId: r.id,
            title: getLocalizedText(r.title, language),
            phase: r.phase,
            timestamp: ts,
          });
        }
      });

      const journalItems: JournalHistoryItem[] = [];
      let photoCount = Object.keys(rec.memories || {}).length;
      let audioCount = 0;

      Object.entries(rec.journals || {}).forEach(([jKey, entry]) => {
        if (!entry) return;
        const matchedRitual = ritualLookup.get(entry.ritualId);
        const ritualTitle = matchedRitual
          ? getLocalizedText(matchedRitual.title, language)
          : 'Sacred Pilgrimage Ritual';
        journalItems.push({
          journalKey: jKey,
          ritualTitle,
          entry,
        });
        if (entry.photo?.dataUrl) photoCount += 1;
        if (entry.audio?.dataUrl) audioCount += 1;
      });

      const circumambulationsDone = rec.dailyGoalProgress?.circumambulationsDone || 0;
      const meditationMinutesDone = rec.dailyGoalProgress?.meditationMinutesDone || 0;

      map.set(dateKey, {
        dateKey,
        completedCount: completedItems.length,
        completedItems,
        journalCount: journalItems.length,
        journalItems,
        photoCount,
        audioCount,
        circumambulationsDone,
        meditationMinutesDone,
      });
    });

    return map;
  }, [dailyRitualRecord, activeSankalpa.id, primarySankalpaId, todayKey, language]);

  const recordedHistoryDates = useMemo(() => {
    return Array.from(historyByDate.values())
      .filter(
        (d) =>
          d.completedCount > 0 ||
          d.journalCount > 0 ||
          d.circumambulationsDone > 0 ||
          d.meditationMinutesDone > 0
      )
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [historyByDate]);

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun

  const calendarCells = useMemo(() => {
    const cells: { day: number | null; dateKey: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, dateKey: toDateKey(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, dateKey: null });
    }
    return cells;
  }, [viewYear, viewMonth, daysInMonth, firstWeekday]);

  const visibleFestivals = useMemo(() => {
    return SACRED_FESTIVAL_DATES.filter(
      (f) => f.eventScope === 'both' || f.eventScope === event
    );
  }, [event]);

  const festivalByDate = useMemo(() => {
    const map = new Map<string, FestivalDateEntry>();
    visibleFestivals.forEach((f) => map.set(f.dateKey, f));
    return map;
  }, [visibleFestivals]);

  const passesByDate = useMemo(() => {
    const map = new Map<string, typeof myPasses>();
    myPasses.forEach((pass) => {
      const existing = map.get(pass.date) || [];
      map.set(pass.date, [...existing, pass]);
    });
    return map;
  }, [myPasses]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToDate = (dateKey: string) => {
    const [y, m] = dateKey.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
      setSelectedDateKey(dateKey);
    }
  };

  const selectedFestival = festivalByDate.get(selectedDateKey);
  const selectedDayPasses = passesByDate.get(selectedDateKey) || [];
  const selectedDayHistory = historyByDate.get(selectedDateKey);
  const selectedCompletedCount = selectedDayHistory?.completedCount ?? 0;
  const selectedJournalCount = selectedDayHistory?.journalCount ?? 0;

  const monthlySummary = useMemo(() => {
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let activeDays = 0;
    let totalCompleted = 0;
    let totalJournals = 0;
    let totalMedia = 0;
    historyByDate.forEach((summary, key) => {
      if (key.startsWith(monthPrefix)) {
        if (summary.completedCount > 0 || summary.journalCount > 0) activeDays += 1;
        totalCompleted += summary.completedCount;
        totalJournals += summary.journalCount;
        totalMedia += summary.photoCount + summary.audioCount;
      }
    });
    return { activeDays, totalCompleted, totalJournals, totalMedia };
  }, [historyByDate, viewYear, viewMonth]);

  const enabledReminders = useMemo(
    () => ritualReminders.filter((r) => r.enabled),
    [ritualReminders]
  );

  const formatClockTime = (hour24: number, minute: number) => {
    const totalMins = hour24 * 60 + minute;
    const h24 = Math.floor(totalMins / 60) % 24;
    const m = totalMins % 60;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  // Local solar auspicious times tailored by city (Rajahmundry vs Prayagraj) & weekday
  const localAuspiciousTimes = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const dt = new Date(y || 2026, (m || 11) - 1, d || 1);
    const weekday = dt.getDay();
    const isPrayag = event === 'kumbh';
    const minuteOffset = ((d || 1) % 4) * 2; // subtle authentic daily solar drift

    return {
      cityLabel: isPrayag ? 'Prayagraj Sangam (Local Panchang)' : 'Rajahmundry Godavari (Local Panchang)',
      brahmaMuhurta: `${formatClockTime(4, 42 + minuteOffset)} – ${formatClockTime(5, 30 + minuteOffset)}`,
      abhijitMuhurta: isPrayag
        ? `${formatClockTime(11, 50 + minuteOffset)} – ${formatClockTime(12, 38 + minuteOffset)}`
        : `${formatClockTime(11, 44 + minuteOffset)} – ${formatClockTime(12, 32 + minuteOffset)}`,
      sandhyaAarti: isPrayag
        ? `${formatClockTime(17, 38 + minuteOffset)} – ${formatClockTime(18, 45 + minuteOffset)}`
        : `${formatClockTime(17, 50 + minuteOffset)} – ${formatClockTime(18, 55 + minuteOffset)}`,
      rahuKalam: RAHU_KALAM_BY_DAY[weekday] || RAHU_KALAM_BY_DAY[0],
    };
  }, [selectedDateKey, event]);

  const handleScheduleFestivalReminder = (festival: FestivalDateEntry) => {
    const defaultTag = pilgrimTags[0];
    const targetGhat =
      ghats.find((g) => g.name.toLowerCase().includes(festival.recommendedGhat.split('(')[0].trim().toLowerCase())) ||
      ghats[0];
    const title = getLocalizedText(festival.name, language);

    upsertRitualReminder({
      ritualId: `fest-${festival.dateKey}`,
      ritualTitle: title,
      sankalpaTagId: defaultTag?.tagId || 'default-sankalpa',
      sankalpaLabel: defaultTag
        ? `${defaultTag.pilgrimName} · ${defaultTag.assignedGhatName}`
        : 'Festival Sankalpa',
      ghatId: targetGhat?.id || 'saraswati-ghat',
      ghatName: festival.recommendedGhat,
      reminderTime: festival.reminderTime24,
      leadMinutes: 15,
      enabled: true,
    });

    sendLocalPushNotification(
      `Festival Reminder Added: ${title}`,
      `Scheduled for ${festival.dateKey} at ${festival.auspiciousWindow} (${festival.recommendedGhat}).`,
      'general',
      targetGhat?.id
    );

    setScheduleNotice(`Push reminder scheduled for ${title} (${festival.auspiciousWindow}).`);
    window.setTimeout(() => setScheduleNotice(null), 4000);
  };

  const upcomingFestivals = useMemo(
    () => visibleFestivals.filter((f) => f.dateKey >= todayKey).slice(0, 4),
    [visibleFestivals, todayKey]
  );

  const headingText = getLocalizedText(
    {
      en: 'Ritual History Calendar & Auspicious Panchang',
      te: 'పుష్కర వ్రత చరిత్ర క్యాలెండర్ & శుభ ముహూర్తాలు',
      hi: 'दैनिक अनुष्ठान इतिहास कैलेंडर एवं शुभ मुहूर्त',
      mr: 'विधी इतिहास दिनदर्शिका व शुभ मुहूर्त',
    },
    language
  );

  return (
    <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
      {/* Top Section Header & Quick Navigation Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {headingText}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {localAuspiciousTimes.cityLabel}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Browse your monthly history of completed rituals and journal reflections alongside sacred bathing dates, or tap any past date to revisit and edit it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
            {(
              [
                { id: 'all', label: 'All Entries' },
                { id: 'history', label: 'Ritual History' },
                { id: 'festivals', label: 'Festivals Only' },
                { id: 'personal', label: 'My Schedule' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCalendarFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  calendarFilter === tab.id
                    ? 'bg-slate-900 text-white dark:bg-orange-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => jumpToDate(todayKey)}
            className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl font-bold whitespace-nowrap cursor-pointer"
          >
            Today
          </button>

          <button
            type="button"
            onClick={() => jumpToDate('2027-07-14')}
            className="min-h-[36px] px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold whitespace-nowrap cursor-pointer"
          >
            Pushkaralu Jul 2027
          </button>
        </div>
      </div>

      {/* Monthly History Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Active Days ({monthNames[viewMonth]})
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-slate-900 dark:text-white">
            {monthlySummary.activeDays}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 block">
            Days with rituals or notes
          </span>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Completed Rituals
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-emerald-700 dark:text-emerald-400">
            {monthlySummary.totalCompleted}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 block truncate">
            {activeSankalpa.pilgrimName}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Journal Reflections
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-blue-700 dark:text-blue-400">
            {monthlySummary.totalJournals}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 block">
            Saved entries in month
          </span>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Photos &amp; Audio Clips
          </span>
          <span className="font-mono tabular-nums text-lg font-black text-orange-700 dark:text-orange-400">
            {monthlySummary.totalMedia}
          </span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 block">
            Offline media attachments
          </span>
        </div>
      </div>

      {/* Main 12-Col Split: Interactive Calendar Grid (7 Cols) + Selected Day Schedule & Panchang (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Monthly Calendar Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {monthNames[viewMonth]} {viewYear}
            </h4>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="h-20 rounded-xl bg-slate-50/50 dark:bg-slate-950/40 border border-transparent"
                  />
                );
              }

              const fest =
                calendarFilter === 'all' || calendarFilter === 'festivals'
                  ? festivalByDate.get(cell.dateKey)
                  : undefined;
              const passes =
                calendarFilter === 'all' || calendarFilter === 'personal'
                  ? passesByDate.get(cell.dateKey) || []
                  : [];
              const dayHist =
                calendarFilter !== 'festivals' ? historyByDate.get(cell.dateKey) : undefined;
              const completedOnDay = dayHist?.completedCount ?? 0;
              const journalsOnDay = dayHist?.journalCount ?? 0;
              const hasMediaOnDay =
                (dayHist?.photoCount ?? 0) > 0 || (dayHist?.audioCount ?? 0) > 0;
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;
              const hasPersonalItem =
                passes.length > 0 ||
                completedOnDay > 0 ||
                journalsOnDay > 0 ||
                (isToday && enabledReminders.length > 0);

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey!)}
                  className={`h-22 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-500'
                      : journalsOnDay > 0
                      ? 'bg-blue-50/70 dark:bg-slate-950 border-blue-300 dark:border-blue-800 hover:border-blue-500'
                      : fest
                      ? 'bg-orange-50/70 dark:bg-slate-950 border-orange-300 dark:border-orange-800 hover:border-orange-500'
                      : hasPersonalItem
                      ? 'bg-emerald-50/60 dark:bg-slate-950 border-emerald-300 dark:border-emerald-800 hover:border-emerald-500'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`font-mono tabular-nums text-xs font-bold ${
                        isSelected
                          ? 'text-white'
                          : isToday
                          ? 'text-orange-700 dark:text-orange-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {cell.day}
                    </span>
                    <div className="flex items-center gap-1">
                      {hasMediaOnDay && (
                        <Camera
                          className={`w-2.5 h-2.5 ${
                            isSelected ? 'text-orange-200' : 'text-orange-600 dark:text-orange-400'
                          }`}
                        />
                      )}
                      {isToday && (
                        <span
                          className={`text-[10px] font-semibold ${
                            isSelected ? 'text-orange-200' : 'text-orange-700 dark:text-orange-400'
                          }`}
                        >
                          Today
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-0.5 w-full overflow-hidden">
                    {completedOnDay > 0 && (
                      <div
                        className={`text-[10px] font-mono tabular-nums font-semibold truncate flex items-center gap-1 ${
                          isSelected ? 'text-emerald-200' : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        <span>{completedOnDay} Done</span>
                      </div>
                    )}
                    {journalsOnDay > 0 && (
                      <div
                        className={`text-[10px] font-mono tabular-nums font-semibold truncate flex items-center gap-1 ${
                          isSelected ? 'text-blue-200' : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        <BookOpen className="w-2.5 h-2.5 shrink-0" />
                        <span>
                          {journalsOnDay} {journalsOnDay === 1 ? 'Note' : 'Notes'}
                        </span>
                      </div>
                    )}
                    {fest && (
                      <div
                        className={`text-[10px] font-semibold truncate ${
                          isSelected ? 'text-amber-200' : 'text-orange-800 dark:text-orange-300'
                        }`}
                      >
                        {getLocalizedText(fest.name, language)}
                      </div>
                    )}
                    {passes.length > 0 && completedOnDay === 0 && journalsOnDay === 0 && (
                      <div
                        className={`text-[10px] font-mono truncate ${
                          isSelected ? 'text-emerald-200' : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {passes.length} Dip Pass
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Clean Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
              <span>Completed Rituals</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
              <span>Journal Reflections</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" />
              <span>Sacred Festival Day</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 dark:bg-orange-400 inline-block" />
              <span>Selected Day</span>
            </span>
          </div>

          {/* Recorded Past & Today History Quick Jump List */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Recorded History Dates ({recordedHistoryDates.length})</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Click any date to inspect or open
              </span>
            </div>
            {recordedHistoryDates.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No completed rituals or journal entries recorded yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {recordedHistoryDates.slice(0, 12).map((d) => {
                  const isSel = d.dateKey === selectedDateKey;
                  return (
                    <button
                      key={`hist-jump-${d.dateKey}`}
                      type="button"
                      onClick={() => jumpToDate(d.dateKey)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono tabular-nums flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-500'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-blue-500'
                      }`}
                    >
                      <span className="font-bold">
                        {d.dateKey === todayKey ? `Today (${d.dateKey})` : d.dateKey}
                      </span>
                      <span className="opacity-75">
                        · {d.completedCount}R / {d.journalCount}J
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Selected Day Auspicious Times & Personal Schedule */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {selectedDateKey}
                  {selectedDateKey === todayKey
                    ? ' · Today'
                    : selectedDateKey < todayKey
                    ? ' · Past Date History'
                    : ' · Upcoming Date'}
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatReadableDate(selectedDateKey)}
                </h4>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRitualDateKey(selectedDateKey);
                    onOpenDateInTracker?.(selectedDateKey);
                  }}
                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Open Date in Tracker</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onBookSlot}
                  className="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Slot</span>
                </button>
              </div>
            </div>

            {/* Selected Day Completed Rituals & Journal Reflections History */}
            <div className="space-y-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Rituals &amp; Journal History</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400">
                  {selectedCompletedCount} Done · {selectedJournalCount} Notes
                </span>
              </div>

              {(selectedDayHistory?.circumambulationsDone || 0) > 0 ||
              (selectedDayHistory?.meditationMinutesDone || 0) > 0 ? (
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <span className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                    Daily Sadhana Goal Logged:
                  </span>
                  <span className="text-orange-700 dark:text-orange-400 font-bold">
                    {selectedDayHistory?.circumambulationsDone || 0} Parikrama ·{' '}
                    {selectedDayHistory?.meditationMinutesDone || 0}m Dhyana
                  </span>
                </div>
              ) : null}

              {selectedCompletedCount === 0 &&
              selectedJournalCount === 0 &&
              (selectedDayHistory?.circumambulationsDone || 0) === 0 &&
              (selectedDayHistory?.meditationMinutesDone || 0) === 0 ? (
                <div className="py-2 text-[11px] text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>No completed rituals or journal entries recorded for {selectedDateKey}.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRitualDateKey(selectedDateKey);
                      onOpenDateInTracker?.(selectedDateKey);
                    }}
                    className="text-blue-700 dark:text-blue-400 hover:underline font-bold whitespace-nowrap cursor-pointer text-left sm:text-right"
                  >
                    Log Rituals for {selectedDateKey} →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedDayHistory?.completedItems.map((item) => (
                    <div
                      key={`hist-ritual-${item.ritualId}`}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 min-w-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-emerald-700 dark:text-emerald-400 shrink-0">
                        {item.timestamp}
                      </span>
                    </div>
                  ))}

                  {selectedDayHistory?.journalItems.map(({ journalKey, ritualTitle, entry }) => (
                    <div
                      key={`hist-journal-${journalKey}`}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-blue-200 dark:border-blue-900 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-blue-700 dark:text-blue-400 truncate flex items-center gap-1">
                          <BookOpen className="w-3 h-3 shrink-0" />
                          <span className="truncate">{ritualTitle}</span>
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {entry.mood && <SpiritualMoodTag mood={entry.mood} />}
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {entry.updatedAt}
                          </span>
                        </div>
                      </div>

                      {entry.reflection && (
                        <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {entry.reflection}
                        </p>
                      )}

                      {entry.photo?.dataUrl && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <img
                            src={entry.photo.dataUrl}
                            alt={`Photo for ${ritualTitle}`}
                            className="w-12 h-9 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {entry.photo.caption || `Captured ${entry.photo.capturedAt}`}
                          </span>
                        </div>
                      )}

                      {entry.audio?.dataUrl && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <Mic className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                          <audio controls src={entry.audio.dataUrl} className="h-7 flex-1" />
                          <span className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                            {formatAudioDuration(entry.audio.durationSeconds)}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Festival Highlight if present */}
            {selectedFestival ? (
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-orange-300 dark:border-orange-800 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-orange-700 dark:text-orange-400 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{selectedFestival.tithi}</span>
                    </div>
                    <h5 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {getLocalizedText(selectedFestival.name, language)}
                    </h5>
                  </div>
                  <span
                    className={`text-[11px] font-bold whitespace-nowrap ${
                      selectedFestival.crowdLevel === 'Peak Surge'
                        ? 'text-red-700 dark:text-red-400'
                        : selectedFestival.crowdLevel === 'Elevated'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {selectedFestival.crowdLevel} Crowd
                  </span>
                </div>

                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {getLocalizedText(selectedFestival.significance, language)}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                  <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Recommended: {selectedFestival.recommendedGhat}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleScheduleFestivalReminder(selectedFestival)}
                    className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-lg font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <BellRing className="w-3 h-3" />
                    <span>Set Push Alert</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Regular Panchang observance day. Ideal for calm morning Sankalpa and uncrowded river snanam.
              </div>
            )}

            {scheduleNotice && (
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                {scheduleNotice}
              </div>
            )}

            {/* Local Auspicious Times (Muhurtams) */}
            <div className="space-y-2 text-xs">
              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                <span>Local Auspicious Times (Muhurtam)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Sunrise className="w-3.5 h-3.5 text-amber-600" />
                    <span>Brahma Muhurta</span>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                    {localAuspiciousTimes.brahmaMuhurta}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Sun className="w-3.5 h-3.5 text-orange-600" />
                    <span>Abhijit Muhurta</span>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                    {localAuspiciousTimes.abhijitMuhurta}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Sunset className="w-3.5 h-3.5 text-orange-700" />
                    <span>Sandhya Aarti Window</span>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                    {localAuspiciousTimes.sandhyaAarti}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Rahu Kalam (Avoid Start)</span>
                  </div>
                  <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                    {localAuspiciousTimes.rahuKalam}
                  </div>
                </div>
              </div>
            </div>

            {/* Personal Ritual Schedule & Booked Dip Passes for Selected Day */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Personal Schedule ({selectedDateKey})</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedDayPasses.length} Passes · {selectedCompletedCount} Rituals Done
                </span>
              </div>

              {selectedDayPasses.length > 0 && (
                <div className="space-y-1.5">
                  {selectedDayPasses.map((pass) => (
                    <div
                      key={pass.id}
                      className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          Holy Dip · {pass.ghatName}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {pass.timeSlot} · {pass.partySize} Devotee(s)
                        </div>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {enabledReminders.length > 0 ? (
                <div className="space-y-1.5">
                  {enabledReminders.slice(0, 4).map((rem) => (
                    <div
                      key={rem.id}
                      className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {rem.ritualTitle}
                      </span>
                      <span className="font-mono tabular-nums text-orange-700 dark:text-orange-400 whitespace-nowrap shrink-0">
                        {rem.reminderTime} · {rem.ghatName}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                selectedDayPasses.length === 0 && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    No personal dip slots or active ritual alerts scheduled on this date yet.
                  </p>
                )
              )}
            </div>
          </div>

          {/* Upcoming Religious Festival Jump List */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Upcoming Sacred Festival Dates (Tap to Inspect)
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {upcomingFestivals.map((fest) => (
                <button
                  key={fest.dateKey}
                  type="button"
                  onClick={() => jumpToDate(fest.dateKey)}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left text-xs hover:bg-white dark:hover:bg-slate-900 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {getLocalizedText(fest.name, language)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {fest.tithi} · {fest.auspiciousWindow}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] font-bold text-orange-700 dark:text-orange-400 whitespace-nowrap shrink-0">
                    {fest.dateKey}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
