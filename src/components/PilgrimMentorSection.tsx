import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Landmark,
  RefreshCw,
  Send,
  Volume2,
  MapPin,
  Sparkles,
  AlertCircle,
  Loader2,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  CalendarClock,
  Route,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import { buildPilgrimPath, getShortGhatName, PilgrimPathStop } from '../lib/pilgrimPath';
import { getZonedClockParts } from '../lib/ritualNotifications';

interface PilgrimMentorSectionProps {
  onNavigateTab: (tab: string) => void;
  onBookSlot: () => void;
  onOpenDailyRituals: () => void;
}

interface MentorGhatInsight {
  ghatName: string;
  historicalSignificance: string;
  ritualAdvice: string;
  culturalEtiquette: string;
}

interface AiMentorPayload {
  mentorGreeting: string;
  ghatInsights: MentorGhatInsight[];
  nextPathGuidance: string;
  answerToQuestion: string;
  traditionNote: string;
  language: string;
  generatedAt: string;
  model: string;
  isAiGenerated: true;
}

const AI_MENTOR_CACHE_KEY = 'pushkar_ai_pilgrim_mentor_cache_v1';

// Static verified non-AI heritage notes available only if explicitly requested while offline
const OFFLINE_GHAT_HERITAGE: Record<
  string,
  { history: string; advice: string; etiquette: string }
> = {
  kotilingala: {
    history:
      'Kotilingala Ghat in Rajahmundry derives its name from the ancient Kotilingeswara Swamy temple and centuries-old Satavahana-era river heritage along the Akhanda Godavari.',
    advice:
      'Perform morning Sankalpa facing east before sunrise and offer Bilva leaves peacefully at the riverside shrine.',
    etiquette:
      'Walk steadily along the wide stone embankment and avoid crowding narrow sanctum steps after bath.',
  },
  pushkar: {
    history:
      'Pushkar Ghat is the central ceremonial hub of Godavari Pushkaralu, traditionally linked with Brihaspati’s once-in-twelve-years sacred transit into Simha Rashi and ancestral Pinda Pradanam.',
    advice:
      'Pause for three slow breaths on the ghat steps and recite your family Gotra calmly before taking three sacred dips.',
    etiquette:
      'Keep footwear in designated racks and carry biodegradable leaf diyas for evening Sandhya Aarti.',
  },
  markandeya: {
    history:
      'Markandeya Ghat honors Sage Markandeya, who attained immortal grace through deep devotion to Lord Shiva along the sacred Godavari bank.',
    advice:
      'Dedicate 10 quiet minutes of Maha Mrityunjaya japa or silent breath meditation after completing your snanam.',
    etiquette:
      'Maintain quiet reverence near elders seated in meditation along the upper pavilion.',
  },
  saraswati: {
    history:
      'Saraswati Ghat celebrates sacred learning, Vedic chanting, and serene river contemplation south of the main Rajahmundry bathing corridor.',
    advice:
      'Journal one clear spiritual insight after morning rituals and dedicate your prayers to clarity and wisdom.',
    etiquette:
      'Use plastic-free cloth bags and leave temple flower offerings in the designated river-compost bins.',
  },
  gautami: {
    history:
      'Named after Sage Gautama Maharshi, whose austere penance brought the sacred Gautami branch of Mother Godavari to Earth.',
    advice:
      'Offer Arghyam with gratitude for ancestors and practice mindful pradakshina around the riverside courtyard.',
    etiquette:
      'Check lifeguard flags before entering deeper currents near the outer ghat boundary.',
  },
  sangam: {
    history:
      'Triveni Sangam at Prayagraj is the sacred confluence of the Ganga, Yamuna, and mythical Saraswati rivers revered in Puranic scripture as Tirtharaja.',
    advice:
      'Observe silent gratitude at the confluence before embarking on evening lamp offerings.',
    etiquette:
      'Board only registered safety-vest boats when crossing toward the confluence midstream.',
  },
};

function readMentorCache(): Record<string, AiMentorPayload> {
  try {
    const raw = localStorage.getItem(AI_MENTOR_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMentorCache(cacheKey: string, payload: AiMentorPayload) {
  try {
    const existing = readMentorCache();
    const updated: Record<string, AiMentorPayload> = {
      ...existing,
      [cacheKey]: payload,
    };
    const keys = Object.keys(updated);
    if (keys.length > 16) {
      keys
        .sort((a, b) =>
          (updated[a]?.generatedAt || '').localeCompare(updated[b]?.generatedAt || '')
        )
        .slice(0, keys.length - 16)
        .forEach((oldKey) => delete updated[oldKey]);
    }
    localStorage.setItem(AI_MENTOR_CACHE_KEY, JSON.stringify(updated));
  } catch {}
}

function lookupOfflineHeritage(ghatName: string) {
  const lower = ghatName.toLowerCase();
  const matchedKey = Object.keys(OFFLINE_GHAT_HERITAGE).find((k) => lower.includes(k));
  if (matchedKey) return OFFLINE_GHAT_HERITAGE[matchedKey];
  return {
    history: `${getShortGhatName(ghatName)} is a designated sacred bathing and prayer sector along the holy river embankment, welcoming pilgrims for traditional snanam, ancestral prayers, and evening aarti.`,
    advice:
      'Begin with calm Sankalpa breathing at the water’s edge and follow your daily ritual cadence without haste.',
    etiquette:
      'Keep river waters clean by placing garlands in riverbank bins and following volunteer lane signage.',
  };
}

export const PilgrimMentorSection: React.FC<PilgrimMentorSectionProps> = ({
  onNavigateTab,
  onBookSlot,
  onOpenDailyRituals,
}) => {
  const {
    language,
    event,
    ghats,
    dailyRitualRecord,
    dailyRitualMetrics,
    dailyGoalMetrics,
    activeSankalpa,
    myPasses,
    pilgrimTags,
    sosFeedbackReports,
    pushNotifications,
    ritualTimeZone,
    isOnline,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    stopTts,
    ttsLanguage,
  } = usePushkar();

  const pathSummary = useMemo(
    () =>
      buildPilgrimPath({
        ghats,
        currentRecord: dailyRitualRecord,
        myPasses,
        pilgrimTags,
        sosFeedbackReports,
        pushNotifications,
      }),
    [ghats, dailyRitualRecord, myPasses, pilgrimTags, sosFeedbackReports, pushNotifications]
  );

  const visitedStops = useMemo(
    () => pathSummary.visitedPathOrder.filter((s) => s.visitStatus === 'visited'),
    [pathSummary.visitedPathOrder]
  );

  const plannedStops = useMemo(
    () => pathSummary.visitedPathOrder.filter((s) => s.visitStatus === 'planned'),
    [pathSummary.visitedPathOrder]
  );

  const targetStops: PilgrimPathStop[] = useMemo(
    () => (visitedStops.length > 0 ? visitedStops : plannedStops),
    [visitedStops, plannedStops]
  );

  const [selectedGhatId, setSelectedGhatId] = useState<string>('all');
  const [questionInput, setQuestionInput] = useState('');
  const [activeQuestion, setActiveQuestion] = useState('');
  const [aiResponse, setAiResponse] = useState<AiMentorPayload | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showOfflineHeritage, setShowOfflineHeritage] = useState(false);

  // Keep selectedGhatId valid when visited stops change
  useEffect(() => {
    if (
      selectedGhatId !== 'all' &&
      !targetStops.some((s) => s.ghat.id === selectedGhatId)
    ) {
      setSelectedGhatId('all');
    }
  }, [selectedGhatId, targetStops]);

  const focusedStops = useMemo(() => {
    if (selectedGhatId === 'all') return targetStops;
    return targetStops.filter((s) => s.ghat.id === selectedGhatId);
  }, [selectedGhatId, targetStops]);

  const zonedClock = useMemo(
    () => getZonedClockParts(ritualTimeZone, new Date()),
    [ritualTimeZone]
  );

  const recentMood = useMemo(() => {
    const journals = Object.values(dailyRitualRecord.journals || {});
    if (journals.length === 0) return '';
    journals.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    return journals[0]?.mood || '';
  }, [dailyRitualRecord.journals]);

  const completedRitualNames = useMemo(
    () =>
      dailyRitualMetrics.rituals
        .filter((r) => dailyRitualMetrics.completedMap[r.id])
        .map((r) => getLocalizedText(r.title, 'en')),
    [dailyRitualMetrics]
  );

  const pendingRitualNames = useMemo(
    () =>
      dailyRitualMetrics.rituals
        .filter((r) => !dailyRitualMetrics.completedMap[r.id])
        .map((r) => getLocalizedText(r.title, 'en')),
    [dailyRitualMetrics]
  );

  const stopSignature = focusedStops
    .map((s) => `${s.ghat.id}:${s.verifiedCount}:${s.plannedCount}`)
    .join('|');

  const cacheKey = `${event}::${language}::${stopSignature}::${activeQuestion.trim().toLowerCase()}`;

  const fetchMentorAdvice = useCallback(
    async (options?: {
      forceRefresh?: boolean;
      overrideQuestion?: string;
      signal?: AbortSignal;
    }) => {
      if (focusedStops.length === 0) return;

      const forceRefresh = Boolean(options?.forceRefresh);
      const questionToSend =
        options?.overrideQuestion !== undefined
          ? options.overrideQuestion.trim()
          : activeQuestion.trim();

      const effectiveCacheKey = `${event}::${language}::${stopSignature}::${questionToSend.toLowerCase()}`;

      if (!forceRefresh) {
        const cached = readMentorCache()[effectiveCacheKey];
        if (cached) {
          setAiResponse(cached);
          setAiError(null);
          setShowOfflineHeritage(false);
          return;
        }
      }

      if (!isOnline) {
        setAiError(
          'You are currently offline. Reconnect to consult the AI Pilgrim Mentor, or view the offline heritage notes for your Ghats below.'
        );
        return;
      }

      setIsLoadingAi(true);
      setAiError(null);

      try {
        const ghatPayloads = focusedStops.map((s) => ({
          id: s.ghat.id,
          name: s.shortName,
          sector: `${s.ghat.river} · ${s.ghat.locationCity}`,
          verifiedCount: s.verifiedCount,
          activitySummary: s.events
            .slice(0, 3)
            .map((e) => `${e.kindLabel}: ${e.title}`)
            .join('; '),
        }));

        const response = await fetch('/api/mentor/advise', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: options?.signal,
          body: JSON.stringify({
            visitedGhats: visitedStops.length > 0 ? ghatPayloads : [],
            plannedGhats: visitedStops.length === 0 ? ghatPayloads : [],
            eventName:
              event === 'godavari'
                ? 'Godavari Pushkaralu 2027 (Rajahmundry)'
                : 'Maha Kumbh Prayagraj',
            pilgrimName: activeSankalpa.pilgrimName,
            activeGhatName: activeSankalpa.ghatName,
            language,
            completedRituals: completedRitualNames,
            pendingRituals: pendingRitualNames,
            dailyGoalSummary: `${dailyGoalMetrics.current}/${dailyGoalMetrics.target} ${dailyGoalMetrics.unitShort} (${dailyGoalMetrics.percentage}%)`,
            recentMood,
            customQuestion: questionToSend,
            timeOfDayDisplay: `${zonedClock.formattedTime12h} ${zonedClock.tzAbbrev}`,
            variationSeed: forceRefresh
              ? `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
              : '',
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data?.error || `Failed to fetch AI Pilgrim Mentor guidance (HTTP ${response.status}).`
          );
        }

        const payload: AiMentorPayload = {
          mentorGreeting: data.mentorGreeting,
          ghatInsights: Array.isArray(data.ghatInsights) ? data.ghatInsights : [],
          nextPathGuidance: data.nextPathGuidance || '',
          answerToQuestion: data.answerToQuestion || '',
          traditionNote: data.traditionNote || 'Sacred River Heritage',
          language,
          generatedAt: data.generatedAt || new Date().toISOString(),
          model: data.model || 'gemini-4-hydrogen',
          isAiGenerated: true,
        };

        writeMentorCache(effectiveCacheKey, payload);
        setAiResponse(payload);
        setShowOfflineHeritage(false);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setAiError(
          err?.message ||
            'Unable to reach the AI Pilgrim Mentor right now. Please try again.'
        );
      } finally {
        setIsLoadingAi(false);
      }
    },
    [
      focusedStops,
      visitedStops.length,
      activeQuestion,
      event,
      language,
      stopSignature,
      isOnline,
      activeSankalpa.pilgrimName,
      activeSankalpa.ghatName,
      completedRitualNames,
      pendingRitualNames,
      dailyGoalMetrics.current,
      dailyGoalMetrics.target,
      dailyGoalMetrics.unitShort,
      dailyGoalMetrics.percentage,
      recentMood,
      zonedClock.formattedTime12h,
      zonedClock.tzAbbrev,
    ]
  );

  // Auto-load from cache or generate on mount / Ghat selection change when Ghats exist
  useEffect(() => {
    if (focusedStops.length === 0) {
      setAiResponse(null);
      setAiError(null);
      return;
    }
    const controller = new AbortController();
    const cached = readMentorCache()[cacheKey];
    if (cached) {
      setAiResponse(cached);
      setAiError(null);
      setShowOfflineHeritage(false);
    } else {
      fetchMentorAdvice({ forceRefresh: false, signal: controller.signal });
    }
    return () => controller.abort();
  }, [cacheKey, focusedStops.length, fetchMentorAdvice]);

  const handleAskQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    setActiveQuestion(trimmed);
    fetchMentorAdvice({ forceRefresh: true, overrideQuestion: trimmed });
  };

  const handleQuickPrompt = (promptText: string) => {
    setQuestionInput(promptText);
    setActiveQuestion(promptText);
    fetchMentorAdvice({ forceRefresh: true, overrideQuestion: promptText });
  };

  const quickPrompts = useMemo(() => {
    const primaryName = focusedStops[0]?.shortName || activeSankalpa.ghatName;
    return [
      `What historical legends connect ${primaryName} to Pushkaralu?`,
      `Suggest a calm ritual order for my remaining ${pendingRitualNames.length || 1} step(s) today.`,
      `What offerings or temple etiquette should I keep in mind at ${primaryName}?`,
    ];
  }, [focusedStops, activeSankalpa.ghatName, pendingRitualNames.length]);

  const ttsId = `pilgrim-mentor-${cacheKey}`;
  const isReadingThis = isTtsSpeaking && ttsActiveAlertId === ttsId;

  const sectionTitle = getLocalizedText(
    {
      en: 'AI Pilgrim Mentor',
      te: 'AI యాత్రా మార్గదర్శి (Pilgrim Mentor)',
      hi: 'AI तीर्थ मार्गदर्शक (Pilgrim Mentor)',
      mr: 'AI तीर्थ मार्गदर्शक (Pilgrim Mentor)',
    },
    language
  );

  return (
    <section
      id="ai-pilgrim-mentor"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {sectionTitle}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-orange-600 dark:text-orange-400" />
              <span>
                Gemini Heritage &amp; Ritual Guide
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400 mt-1">
            <span className="font-mono tabular-nums">
              {visitedStops.length} Visited Ghat(s)
            </span>
            {plannedStops.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {plannedStops.length} Reserved Slot(s)
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              Sankalpa:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {activeSankalpa.pilgrimName}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {dailyRitualMetrics.completedCount}/{dailyRitualMetrics.totalCount} rituals done
            </span>
          </div>
        </div>

        {targetStops.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {aiResponse && (
              <button
                type="button"
                onClick={() => {
                  if (isReadingThis) {
                    stopTts();
                  } else {
                    const spokenParts = [
                      aiResponse.mentorGreeting,
                      ...aiResponse.ghatInsights.map(
                        (g) => `${g.ghatName}. ${g.historicalSignificance} ${g.ritualAdvice}`
                      ),
                      aiResponse.nextPathGuidance,
                    ].join(' ');
                    speakSafetyAlert(spokenParts, ttsLanguage, ttsId);
                  }
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isReadingThis
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{isReadingThis ? 'Stop Audio' : 'Listen'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={isLoadingAi}
              onClick={() => fetchMentorAdvice({ forceRefresh: true })}
              className="min-h-[38px] px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoadingAi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{isLoadingAi ? 'Consulting...' : 'Refresh Mentor Advice'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty State when no visited or planned Ghats are logged yet */}
      {targetStops.length === 0 ? (
        <div className="p-6 text-center bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl space-y-3">
          <Landmark className="w-9 h-9 text-orange-600 dark:text-orange-400 mx-auto" />
          <div className="max-w-lg mx-auto space-y-1">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Visit or Log Your First Ghat to Unlock AI Mentorship
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              As soon as you scan a Ghat QR, reserve a Holy Dip Pass, or save a Ritual Journal reflection or photo at any Ghat, your AI Pilgrim Mentor will share authentic historical heritage and tailored ritual advice for the exact Ghats on your path.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
            <button
              type="button"
              onClick={onOpenDailyRituals}
              className="min-h-[38px] px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Log Ritual Reflection</span>
            </button>
            <button
              type="button"
              onClick={onBookSlot}
              className="min-h-[38px] px-3.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Book Holy Dip Pass</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('map')}
              className="min-h-[38px] px-3.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Route className="w-3.5 h-3.5" />
              <span>Explore Ghat Map</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Interactive Filter by Visited / Planned Ghat */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter mentor guidance by visited Ghat"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
            >
              <button
                type="button"
                onClick={() => setSelectedGhatId('all')}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  selectedGhatId === 'all'
                    ? 'bg-slate-900 text-white dark:bg-orange-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All {visitedStops.length > 0 ? 'Visited' : 'Planned'} Ghats ({targetStops.length})
              </button>

              {targetStops.map((stop) => (
                <button
                  key={stop.ghat.id}
                  type="button"
                  onClick={() => setSelectedGhatId(stop.ghat.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 ${
                    selectedGhatId === stop.ghat.id
                      ? 'bg-slate-900 text-white dark:bg-orange-600'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{stop.shortName}</span>
                  <span className="font-mono tabular-nums text-[10px] opacity-80">
                    ({stop.verifiedCount > 0 ? stop.verifiedCount : stop.plannedCount})
                  </span>
                </button>
              ))}
            </div>

            {visitedStops.length === 0 && plannedStops.length > 0 && (
              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                Showing guidance for your reserved Ghat slot (no check-in logged yet)
              </span>
            )}
          </div>

          {/* Ask the AI Pilgrim Mentor Form */}
          <form onSubmit={handleAskQuestion} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={`Ask about rituals or history of ${
                  focusedStops[0]?.shortName || 'your visited Ghats'
                }...`}
                aria-label="Ask the AI Pilgrim Mentor a question"
                maxLength={300}
                className="flex-1 min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                disabled={isLoadingAi}
                className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ask Mentor</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                Suggested prompts:
              </span>
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={isLoadingAi}
                  onClick={() => handleQuickPrompt(qp)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-left cursor-pointer transition-colors disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>
          </form>

          {/* Honest Inline Error Banner */}
          {aiError && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-amber-950 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold">AI Pilgrim Mentor Unavailable</p>
                  <p className="text-amber-900/90 dark:text-amber-300/90 leading-relaxed">
                    {aiError}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isLoadingAi}
                  onClick={() => fetchMentorAdvice({ forceRefresh: true })}
                  className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg font-bold cursor-pointer whitespace-nowrap"
                >
                  Retry Mentor
                </button>
                {!showOfflineHeritage && (
                  <button
                    type="button"
                    onClick={() => setShowOfflineHeritage(true)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>View Offline Heritage Notes</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {isLoadingAi && !aiResponse && !showOfflineHeritage && (
            <div
              aria-busy="true"
              className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-orange-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Gathering heritage records &amp; ritual advice for {focusedStops.length}{' '}
                  Ghat(s)...
                </span>
              </div>
              <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6 animate-pulse" />
              <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded w-full animate-pulse" />
              <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded w-full animate-pulse" />
            </div>
          )}

          {/* Populated AI Mentor Insights */}
          {aiResponse && !showOfflineHeritage && (
            <div className="space-y-4">
              {/* Mentor Summary & Direct Question Answer */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                  {aiResponse.mentorGreeting}
                </p>

                {activeQuestion && aiResponse.answerToQuestion && (
                  <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="font-bold text-blue-700 dark:text-blue-400 block">
                      Response to “{activeQuestion}”
                    </span>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {aiResponse.answerToQuestion}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <div>
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      Next Path Step:
                    </strong>{' '}
                    {aiResponse.nextPathGuidance}
                  </div>
                  <span className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                    {aiResponse.traditionNote} · Gemini AI
                  </span>
                </div>
              </div>

              {/* Per-Visited-Ghat Historical Significance & Personalized Ritual Advice */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiResponse.ghatInsights.map((insight, idx) => {
                  const matchedStop =
                    focusedStops.find(
                      (s) =>
                        s.shortName.toLowerCase() === insight.ghatName.toLowerCase() ||
                        s.ghat.name.toLowerCase().includes(insight.ghatName.toLowerCase()) ||
                        insight.ghatName.toLowerCase().includes(s.shortName.toLowerCase())
                    ) || focusedStops[idx];

                  return (
                    <article
                      key={`${insight.ghatName}-${idx}`}
                      className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Landmark className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                            <span>{insight.ghatName}</span>
                          </h4>
                          {matchedStop && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                              {matchedStop.ghat.river} · {matchedStop.ghat.locationCity} ·{' '}
                              {matchedStop.verifiedCount > 0
                                ? `${matchedStop.verifiedCount} verified check-in(s)`
                                : `${matchedStop.plannedCount} reserved slot`}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={onOpenDailyRituals}
                          className="text-[11px] font-bold text-orange-700 dark:text-orange-400 hover:underline whitespace-nowrap cursor-pointer shrink-0"
                        >
                          Log Ritual →
                        </button>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 block">
                          Historical Significance
                        </span>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {insight.historicalSignificance}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 block">
                          Personalized Ritual Advice
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {insight.ritualAdvice}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-800 dark:text-slate-200">
                            Ghat Etiquette:
                          </strong>{' '}
                          {insight.culturalEtiquette}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* Explicit Offline Non-AI Heritage Fallback (Only shown when requested after AI error) */}
          {showOfflineHeritage && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {focusedStops.map((stop) => {
                const info = lookupOfflineHeritage(stop.shortName);
                return (
                  <article
                    key={stop.ghat.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {stop.shortName}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        Offline Heritage Archive
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                      <strong className="text-slate-900 dark:text-white">History:</strong>{' '}
                      {info.history}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        Ritual Advice:
                      </strong>{' '}
                      {info.advice}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      <strong className="text-blue-700 dark:text-blue-400">Etiquette:</strong>{' '}
                      {info.etiquette}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
};
