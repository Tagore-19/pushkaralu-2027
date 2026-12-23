import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Quote,
  RefreshCw,
  Volume2,
  Copy,
  Check,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Sparkles,
  AlertCircle,
  Loader2,
  Clock,
  BookOpen,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import { getZonedClockParts } from '../lib/ritualNotifications';

export type TimeOfDayPeriod = 'dawn' | 'morning' | 'midday' | 'evening' | 'night';
export type TimeOfDaySelection = 'auto' | TimeOfDayPeriod;

interface AiAffirmationPayload {
  affirmation: string;
  quote: string;
  attribution: string;
  practiceNote: string;
  themeTag: string;
  timeOfDay: TimeOfDayPeriod;
  language: string;
  generatedAt: string;
  model: string;
  isAiGenerated: true;
}

interface OfflineAffirmationEntry {
  id: string;
  period: TimeOfDayPeriod;
  affirmation: { en: string; te: string; hi: string; mr: string };
  quote: { en: string; te: string; hi: string; mr: string };
  attribution: string;
  practiceNote: { en: string; te: string; hi: string; mr: string };
}

const AI_AFFIRMATION_CACHE_KEY = 'pushkar_ai_affirmation_cache_v1';

const OFFLINE_SCRIPTURAL_POOL: OfflineAffirmationEntry[] = [
  {
    id: 'off-dawn-1',
    period: 'dawn',
    affirmation: {
      en: 'In the stillness of Brahma Muhurta before sunrise, I awaken with clarity, reverence, and a peaceful Sankalpa.',
      te: 'సూర్యోదయానికి ముందు బ్రహ్మముహూర్త నిశ్శబ్దంలో, ప్రశాంత సంకల్పంతో మేల్కొంటున్నాను.',
      hi: 'सूर्योदय से पूर्व ब्रह्ममुहूर्त की शांति में, मैं स्पष्ट संकल्प और श्रद्धा के साथ जागृत होता हूँ।',
      mr: 'सूर्योदयापूर्वीच्या ब्रह्ममुहूर्ताच्या शांततेत मी स्पष्ट संकल्पाने व श्रद्धेने जागा होत आहे.',
    },
    quote: {
      en: '“Let noble thoughts come to us from every side, unobstructed and overflowing with clarity.”',
      te: '“అన్ని దిశల నుండి శ్రేష్టమైన, పవిత్రమైన ఆలోచనలు మనకు లభించుగాక.”',
      hi: '“हमें चारों दिशाओं से श्रेष्ठ और कल्याणकारी विचार प्राप्त हों।”',
      mr: '“सर्व दिशांनी आपल्याकडे उत्तम व कल्याणकारी विचार येवोत.”',
    },
    attribution: 'Rigveda 1.89.1',
    practiceNote: {
      en: 'Pause for three slow breaths on the ghat steps as the river awakens.',
      te: 'ఘాట్ మెట్లపై మూడు సార్లు ప్రశాంతంగా శ్వాస తీసుకోండి.',
      hi: 'घाट की सीढ़ियों पर तीन बार शांत श्वास लें।',
      mr: 'घाटाच्या पायऱ्यांवर तीन वेळा शांत श्वास घ्या.',
    },
  },
  {
    id: 'off-morning-1',
    period: 'morning',
    affirmation: {
      en: 'As the sacred river flows with unhurried grace, I begin this morning with a calm heart and mindful steps.',
      te: 'పవిత్ర నది ప్రశాంతంగా ప్రవహించినట్లుగా, నా ఉదయాన్ని ప్రశాంత మనస్సుతో ప్రారంభించుచున్నాను.',
      hi: 'जैसे पवित्र नदी शांत गति से बहती है, मैं इस प्रभात की शुरुआत शांत मन से करता हूँ।',
      mr: 'पवित्र नदीच्या शांत प्रवाहाप्रमाणे मी आजची सकाळ शांत मनाने सुरू करत आहे.',
    },
    quote: {
      en: '“Waters cleanse the body; truthfulness purifies the mind; devotion and wisdom elevate the soul.”',
      te: '“నీరు శరీరాన్ని శుభ్రపరుస్తుంది; సత్యం మనస్సును పవిత్రం చేస్తుంది; భక్తి ఆత్మను ఉద్ధరిస్తుంది.”',
      hi: '“जल से तन शुद्ध होता है, सत्य से मन, और ज्ञान व भक्ति से आत्मा पवित्र होती है।”',
      mr: '“पाण्याने देह स्वच्छ होतो, सत्याने मन शुद्ध होते आणि भक्तीने आत्मा उन्नत होतो.”',
    },
    attribution: 'Manusmriti 5.109',
    practiceNote: {
      en: 'Recite family Gotra calmly before offering Arghyam to the rising Sun.',
      te: 'సూర్యునికి అర్ఘ్యం సమర్పించేటప్పుడు ప్రశాంతంగా గోత్రనామాలు స్మరించండి.',
      hi: 'सूर्य को अर्घ्य देते समय शांत मन से कुल-गोत्र का स्मरण करें।',
      mr: 'सूर्याला अर्घ्य देताना शांत मनाने गोत्र व पूर्वजांचे स्मरण करा.',
    },
  },
  {
    id: 'off-midday-1',
    period: 'midday',
    affirmation: {
      en: 'Service and shared kindness at midday are sacred worship; I carry patience amidst busy temple paths.',
      te: 'మధ్యాహ్న సేవ మరియు సహనమే ప్రత్యక్ష దైవారాధన.',
      hi: 'मध्याह्न की सेवा और धैर्य ही सच्ची ईश्वर आराधना है।',
      mr: 'दुपारची सेवा आणि संयम हीच खरी ईश्वरसेवा आहे.',
    },
    quote: {
      en: '“Be steadfast in yoga, perform your duties calmly without attachment, and remain balanced in all circumstances.”',
      te: '“స్థిరమైన బుద్ధితో, ప్రశాంతంగా కర్తవ్యాన్ని నిర్వర్తించడమే నిజమైన యోగం.”',
      hi: '“समत्व भाव में स्थित होकर शांत चित्त से अपने कर्तव्य का पालन करना ही योग है।”',
      mr: '“समत्व भावाने आणि शांत चित्ताने कर्तव्य पार पाडणे हाच खरा योग आहे.”',
    },
    attribution: 'Bhagavad Gita 2.48',
    practiceNote: {
      en: 'Hydrate well in midday warmth and offer shade or water to elders nearby.',
      te: 'మధ్యాహ్న ఎండలో తగినంత నీరు త్రాగి, పక్కనున్న పెద్దలకు సహాయపడండి.',
      hi: 'दोपहर में पर्याप्त जल पिएं और पास के बुजुर्गों की सहायता करें।',
      mr: 'दुपारच्या उन्हात पुरेसे पाणी प्या व ज्येष्ठांना मदत करा.',
    },
  },
  {
    id: 'off-evening-1',
    period: 'evening',
    affirmation: {
      en: 'As twilight lamps float upon the waters, I release today’s fatigue into gratitude and peace.',
      te: 'సాయంత్రం నదిపై దీపాలు తేలుతుండగా, నా అలసటను విడిచి సమస్త జీవుల శుభాన్ని కోరుకుంటాను.',
      hi: 'संध्या के दीप जब नदी पर तैरते हैं, मैं थकान त्यागकर सभी के मंगल की कामना करता हूँ।',
      mr: 'संध्याकाळचे दिवे नदीवर तरंगताना मी थकवा विसरून सर्वांच्या कल्याणाची प्रार्थना करतो.',
    },
    quote: {
      en: '“One small lamp lit in devotion dispels the darkness of a whole shoreline.”',
      te: '“భక్తితో వెలిగించిన ఒక్క చిన్న దీపం తీరమంతా వెలుగును నింపుతుంది.”',
      hi: '“श्रद्धा से प्रज्वलित एक छोटा दीप भी पूरे तट के अंधकार को दूर कर देता है।”',
      mr: '“श्रद्धेने लावलेला एक छोटा दिवा देखील संपूर्ण तीरावरील अंधार दूर करतो.”',
    },
    attribution: 'Nadi Aarti Tradition',
    practiceNote: {
      en: 'Offer biodegradable leaf lamps and stay with family along well-lit ghat exits.',
      te: 'పర్యావరణ అనుకూల ఆకు దీపాలను వాడండి మరియు వెలుతురు ఉన్న మార్గంలో నడవండి.',
      hi: 'पत्तों के दीप अर्पित करें व रोशनी वाले मार्ग से लौटें।',
      mr: 'पत्रावळीचे दिवे अर्पण करा व प्रकाशमान मार्गाने परता.',
    },
  },
  {
    id: 'off-night-1',
    period: 'night',
    affirmation: {
      en: 'Under the quiet night sky, I rest in gratitude for every safe step and sacred moment today.',
      te: 'నిశ్శబ్ద రాత్రి వేళ, ఈ రోజు పొందిన ప్రతి సురక్షిత అడుగుకు కృతజ్ఞతతో విశ్రాంతి తీసుకుంటాను.',
      hi: 'शांत रात्रि में, मैं आज के प्रत्येक सुरक्षित कदम और पावन अनुभव के प्रति कृतज्ञ होकर विश्राम करता हूँ।',
      mr: 'शांत रात्री, आजच्या प्रत्येक सुरक्षित पावलाबद्दल कृतज्ञता मानत मी विश्रांती घेत आहे.',
    },
    quote: {
      en: '“May peace pervade the waters, the earth, the sky, and every beating heart tonight.”',
      te: '“జలము, భూమి, ఆకాశం మరియు ప్రతి హృదయం శాంతితో నిండుగాక.”',
      hi: '“जल, पृथ्वी, आकाश और प्रत्येक हृदय में आज शांति का वास हो।”',
      mr: '“पाणी, पृथ्वी, आकाश आणि प्रत्येक हृदयात आज शांती नांदो.”',
    },
    attribution: 'Shukla Yajurveda 36.17',
    practiceNote: {
      en: 'Review tomorrow’s dip slot and set your morning alarm before resting.',
      te: 'విశ్రాంతి తీసుకునే ముందు రేపటి స్నాన సమయాన్ని ఒకసారి సరిచూసుకోండి.',
      hi: 'विश्राम से पूर्व कल के स्नान समय की जांच कर लें।',
      mr: 'विश्रांती घेण्यापूर्वी उद्याची स्नान वेळ तपासून घ्या.',
    },
  },
];

function detectPeriodFromClock(hours: number, totalMinutes: number): TimeOfDayPeriod {
  if (hours >= 4 && hours < 7) return 'dawn';
  if (hours >= 7 && hours < 12) return 'morning';
  if (hours >= 12 && hours < 17) return 'midday';
  if (totalMinutes >= 17 * 60 && totalMinutes < 20 * 60 + 30) return 'evening';
  return 'night';
}

function readCachedAffirmations(): Record<string, AiAffirmationPayload> {
  try {
    const raw = localStorage.getItem(AI_AFFIRMATION_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCachedAffirmation(cacheKey: string, payload: AiAffirmationPayload) {
  try {
    const existing = readCachedAffirmations();
    const updated: Record<string, AiAffirmationPayload> = {
      ...existing,
      [cacheKey]: payload,
    };
    const keys = Object.keys(updated);
    if (keys.length > 24) {
      keys
        .sort((a, b) =>
          (updated[a]?.generatedAt || '').localeCompare(updated[b]?.generatedAt || '')
        )
        .slice(0, keys.length - 24)
        .forEach((oldKey) => {
          delete updated[oldKey];
        });
    }
    localStorage.setItem(AI_AFFIRMATION_CACHE_KEY, JSON.stringify(updated));
  } catch {}
}

export const SankalpaAffirmationSection: React.FC = () => {
  const {
    language,
    event,
    activeSankalpa,
    dailyRitualRecord,
    dailyRitualMetrics,
    dailyGoalMetrics,
    ritualTimeZone,
    isOnline,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    stopTts,
    ttsLanguage,
  } = usePushkar();

  // Keep live zoned clock updated every 30s so time-of-day stays accurate
  const [clockTick, setClockTick] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClockTick(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const zonedClock = useMemo(
    () => getZonedClockParts(ritualTimeZone, new Date(clockTick)),
    [ritualTimeZone, clockTick]
  );

  const detectedTimeOfDay = useMemo(
    () => detectPeriodFromClock(zonedClock.hours, zonedClock.totalMinutes),
    [zonedClock.hours, zonedClock.totalMinutes]
  );

  const [selectedTimeMode, setSelectedTimeMode] = useState<TimeOfDaySelection>('auto');
  const effectiveTimeOfDay: TimeOfDayPeriod =
    selectedTimeMode === 'auto' ? detectedTimeOfDay : selectedTimeMode;

  const cacheKey = `${zonedClock.dateKey}::${effectiveTimeOfDay}::${language}::${activeSankalpa.id}`;

  const [aiAffirmation, setAiAffirmation] = useState<AiAffirmationPayload | null>(() => {
    const cached = readCachedAffirmations();
    return cached[cacheKey] || null;
  });
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showOfflineFallback, setShowOfflineFallback] = useState(false);
  const [copied, setCopied] = useState(false);

  const nextPendingRitual = useMemo(
    () => dailyRitualMetrics.rituals.find((r) => !dailyRitualMetrics.completedMap[r.id]),
    [dailyRitualMetrics]
  );

  const recentMood = useMemo(() => {
    const journals = Object.values(dailyRitualRecord.journals || {});
    if (journals.length === 0) return '';
    journals.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    return journals[0]?.mood || '';
  }, [dailyRitualRecord.journals]);

  const fetchAiAffirmation = useCallback(
    async (options?: { forceRefresh?: boolean; signal?: AbortSignal }) => {
      const forceRefresh = Boolean(options?.forceRefresh);

      if (!forceRefresh) {
        const cached = readCachedAffirmations()[cacheKey];
        if (cached) {
          setAiAffirmation(cached);
          setAiError(null);
          setShowOfflineFallback(false);
          return;
        }
      }

      if (!isOnline) {
        setAiError(
          'You are currently offline. Reconnect to generate a new AI affirmation, or view the saved offline scriptural library below.'
        );
        return;
      }

      setIsLoadingAi(true);
      setAiError(null);

      try {
        const response = await fetch('/api/affirmation/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: options?.signal,
          body: JSON.stringify({
            timeOfDay: effectiveTimeOfDay,
            zonedClockDisplay: `${zonedClock.formattedTime12h} ${zonedClock.tzAbbrev}`,
            dateKey: zonedClock.dateKey,
            language,
            pilgrimName: activeSankalpa.pilgrimName,
            ghatName: activeSankalpa.ghatName,
            eventName: `${event.charAt(0).toUpperCase() + event.slice(1)} Pushkaralu Pilgrimage`,
            nextRitualTitle: nextPendingRitual
              ? getLocalizedText(nextPendingRitual.title, 'en')
              : '',
            completedCount: dailyRitualMetrics.completedCount,
            totalCount: dailyRitualMetrics.totalCount,
            recentMood,
            dailyGoalSummary: `${dailyGoalMetrics.current}/${dailyGoalMetrics.target} ${dailyGoalMetrics.unitShort} (${dailyGoalMetrics.percentage}%)`,
            variationSeed: forceRefresh ? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` : '',
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data?.error || `Failed to generate AI affirmation (HTTP ${response.status}).`
          );
        }

        const payload: AiAffirmationPayload = {
          affirmation: data.affirmation,
          quote: data.quote,
          attribution: data.attribution || 'Pilgrimage Wisdom',
          practiceNote: data.practiceNote || '',
          themeTag: data.themeTag || `${effectiveTimeOfDay} reflection`,
          timeOfDay: effectiveTimeOfDay,
          language,
          generatedAt: data.generatedAt || new Date().toISOString(),
          model: data.model || 'gemini-4-hydrogen',
          isAiGenerated: true,
        };

        writeCachedAffirmation(cacheKey, payload);
        setAiAffirmation(payload);
        setShowOfflineFallback(false);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setAiError(
          err?.message ||
            'Unable to reach the AI affirmation generator right now. Please try again.'
        );
      } finally {
        setIsLoadingAi(false);
      }
    },
    [
      cacheKey,
      isOnline,
      effectiveTimeOfDay,
      zonedClock.formattedTime12h,
      zonedClock.tzAbbrev,
      zonedClock.dateKey,
      language,
      activeSankalpa.pilgrimName,
      activeSankalpa.ghatName,
      event,
      nextPendingRitual,
      dailyRitualMetrics.completedCount,
      dailyRitualMetrics.totalCount,
      recentMood,
      dailyGoalMetrics.current,
      dailyGoalMetrics.target,
      dailyGoalMetrics.unitShort,
      dailyGoalMetrics.percentage,
    ]
  );

  // Auto-load from cache or generate via AI when key changes
  useEffect(() => {
    const controller = new AbortController();
    const cached = readCachedAffirmations()[cacheKey];
    if (cached) {
      setAiAffirmation(cached);
      setAiError(null);
      setShowOfflineFallback(false);
    } else {
      setAiAffirmation(null);
      fetchAiAffirmation({ forceRefresh: false, signal: controller.signal });
    }
    return () => controller.abort();
  }, [cacheKey, fetchAiAffirmation]);

  const offlineEntry = useMemo(
    () =>
      OFFLINE_SCRIPTURAL_POOL.find((item) => item.period === effectiveTimeOfDay) ||
      OFFLINE_SCRIPTURAL_POOL[0],
    [effectiveTimeOfDay]
  );

  const periodLabel = useMemo(() => {
    switch (effectiveTimeOfDay) {
      case 'dawn':
        return getLocalizedText(
          {
            en: 'Brahma Muhurta · Dawn (4–7 AM)',
            te: 'బ్రహ్మముహూర్తం · ఉదయం (4–7 AM)',
            hi: 'ब्रह्ममुहूर्त · उषाकाल (4–7 AM)',
            mr: 'ब्रह्ममुहूर्त · पहाट (4–7 AM)',
          },
          language
        );
      case 'morning':
        return getLocalizedText(
          {
            en: 'Morning Snanam & Surya Focus (7 AM–12 PM)',
            te: 'ఉదయ పుణ్యస్నాన సమయం (7 AM–12 PM)',
            hi: 'प्रातः स्नान एवं सूर्य ध्यान (7 AM–12 PM)',
            mr: 'सकाळचे स्नान व सूर्य ध्यान (7 AM–12 PM)',
          },
          language
        );
      case 'midday':
        return getLocalizedText(
          {
            en: 'Midday Darshan & Seva Focus (12–5 PM)',
            te: 'మధ్యాహ్న దర్శనం & సేవ (12–5 PM)',
            hi: 'मध्याह्न दर्शन एवं सेवा (12–5 PM)',
            mr: 'दुपारचे दर्शन व सेवा (12–5 PM)',
          },
          language
        );
      case 'evening':
        return getLocalizedText(
          {
            en: 'Sandhya Aarti & Twilight (5–8:30 PM)',
            te: 'సంధ్యా హారతి & దీపదానం (5–8:30 PM)',
            hi: 'संध्या आरती एवं दीपदान (5–8:30 PM)',
            mr: 'संध्याकाळची आरती व दीपदान (5–8:30 PM)',
          },
          language
        );
      default:
        return getLocalizedText(
          {
            en: 'Night Contemplation & Rest (8:30 PM–4 AM)',
            te: 'రాత్రి ధ్యానం & విశ్రాంతి (8:30 PM–4 AM)',
            hi: 'रात्रि चिंतन एवं विश्राम (8:30 PM–4 AM)',
            mr: 'रात्रीचे चिंतन व विश्रांती (8:30 PM–4 AM)',
          },
          language
        );
    }
  }, [effectiveTimeOfDay, language]);

  const PeriodIcon =
    effectiveTimeOfDay === 'dawn' || effectiveTimeOfDay === 'morning'
      ? Sunrise
      : effectiveTimeOfDay === 'midday'
      ? Sun
      : effectiveTimeOfDay === 'evening'
      ? Sunset
      : Moon;

  // Displayed content: either AI-generated payload OR explicit offline pool only when user chose it
  const activeDisplay = useMemo(() => {
    if (aiAffirmation && !showOfflineFallback) {
      return {
        affirmation: aiAffirmation.affirmation,
        quote: aiAffirmation.quote,
        attribution: aiAffirmation.attribution,
        practiceNote: aiAffirmation.practiceNote,
        themeTag: aiAffirmation.themeTag,
        isAi: true,
        id: `${cacheKey}-${aiAffirmation.generatedAt}`,
      };
    }
    if (showOfflineFallback) {
      return {
        affirmation: getLocalizedText(offlineEntry.affirmation, language),
        quote: getLocalizedText(offlineEntry.quote, language),
        attribution: offlineEntry.attribution,
        practiceNote: getLocalizedText(offlineEntry.practiceNote, language),
        themeTag: 'Offline Scriptural Library',
        isAi: false,
        id: offlineEntry.id,
      };
    }
    return null;
  }, [aiAffirmation, showOfflineFallback, offlineEntry, language, cacheKey]);

  const handleCopy = () => {
    if (!activeDisplay) return;
    const fullText = `${activeDisplay.affirmation}\n\n${activeDisplay.quote} — ${activeDisplay.attribution}\n(${activeSankalpa.pilgrimName} · ${activeSankalpa.ghatName})`;
    navigator.clipboard?.writeText(fullText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const ttsId = `daily-affirmation-${activeDisplay?.id || 'none'}`;
  const isReadingThis = isTtsSpeaking && ttsActiveAlertId === ttsId;

  return (
    <section
      id="daily-spiritual-affirmation"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <PeriodIcon className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {getLocalizedText(
                {
                  en: 'Daily Spiritual Affirmation',
                  te: 'నేటి ఆధ్యాత్మిక స్ఫూర్తి వచనం',
                  hi: 'दैनिक आध्यात्मिक प्रेरणा वचन',
                  mr: 'दैनिक आध्यात्मिक प्रेरणा वचन',
                },
                language
              )}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-orange-600 dark:text-orange-400" />
              <span>AI Personalized · {periodLabel}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400 mt-1">
            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px]">
              <Clock className="w-3 h-3 text-slate-500" />
              {zonedClock.formattedTime12h} {zonedClock.tzAbbrev}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Sankalpa:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {activeSankalpa.pilgrimName}
              </strong>{' '}
              ({activeSankalpa.ghatName})
            </span>
            {recentMood && (
              <>
                <span aria-hidden="true">·</span>
                <span className="capitalize">Mood context: {recentMood}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div
            role="group"
            aria-label="Time of day period for affirmation"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            {(
              [
                { id: 'auto', label: `Auto (${detectedTimeOfDay})` },
                { id: 'dawn', label: 'Dawn' },
                { id: 'morning', label: 'Morning' },
                { id: 'midday', label: 'Midday' },
                { id: 'evening', label: 'Evening' },
                { id: 'night', label: 'Night' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedTimeMode(opt.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold capitalize whitespace-nowrap cursor-pointer transition-colors ${
                  selectedTimeMode === opt.id
                    ? 'bg-slate-900 text-white dark:bg-orange-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isLoadingAi}
            onClick={() => fetchAiAffirmation({ forceRefresh: true })}
            className="min-h-[36px] px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLoadingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{isLoadingAi ? 'Generating...' : 'New AI Quote'}</span>
          </button>
        </div>
      </div>

      {/* Inline AI Error Banner (Honest failure reporting without masking) */}
      {aiError && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-amber-950 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">AI Affirmation Unavailable</p>
              <p className="text-amber-900/90 dark:text-amber-300/90 leading-relaxed">
                {aiError}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isLoadingAi}
              onClick={() => fetchAiAffirmation({ forceRefresh: true })}
              className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg font-bold cursor-pointer whitespace-nowrap"
            >
              Retry AI Quote
            </button>
            {!showOfflineFallback && (
              <button
                type="button"
                onClick={() => setShowOfflineFallback(true)}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>View Offline Tradition Library</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoadingAi && !activeDisplay && (
        <div
          aria-busy="true"
          className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-orange-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Composing {effectiveTimeOfDay} spiritual reflection for {activeSankalpa.pilgrimName}...</span>
          </div>
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6 animate-pulse" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-4/6 animate-pulse" />
          <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4 animate-pulse mt-2" />
        </div>
      )}

      {/* Affirmation & Quote Display Container */}
      {activeDisplay && (
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-start gap-3">
            <Quote className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
            <div className="space-y-2.5 min-w-0 flex-1">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                {activeDisplay.affirmation}
              </p>
              <blockquote className="text-xs sm:text-sm italic text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeDisplay.quote}
              </blockquote>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-orange-700 dark:text-orange-400">
                  — {activeDisplay.attribution}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {activeDisplay.isAi
                    ? `AI Theme: ${activeDisplay.themeTag}`
                    : 'Offline Scriptural Pool (Non-AI)'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {dailyRitualMetrics.completedCount}/{dailyRitualMetrics.totalCount} rituals done
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-slate-700 dark:text-slate-300">
              <strong className="text-emerald-700 dark:text-emerald-400">Mindful Practice:</strong>{' '}
              {activeDisplay.practiceNote || 'Take three calm breaths and walk mindfully along the ghat.'}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isReadingThis) {
                    stopTts();
                  } else {
                    speakSafetyAlert(
                      `${activeDisplay.affirmation} ${activeDisplay.quote} ${activeDisplay.practiceNote}`,
                      ttsLanguage,
                      ttsId
                    );
                  }
                }}
                className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isReadingThis
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isReadingThis ? 'Stop Audio' : 'Listen'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const DailySpiritualAffirmationSection = SankalpaAffirmationSection;
