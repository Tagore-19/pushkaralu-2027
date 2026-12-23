import React, { useEffect, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import { triggerFileDownload } from '../lib/offlineMapCache';
import {
  EMERGENCY_GUIDE_CARDS,
  EmergencyGuideCardData,
  EmergencyGuideStep,
  EmergencyGuideTopicId,
  OfflineEmergencyGuideSnapshot,
  buildCardVoiceScript,
  generateOfflineEmergencyGuideHtml,
  loadEmergencyGuideOfflineStatus,
  saveEmergencyGuideOffline,
} from '../data/emergencyGuideData';
import firstAidImg from '../assets/images/emergency_first_aid_1796467575055.jpg';
import missingPersonImg from '../assets/images/missing_person_desk_1796467576520.jpg';
import volunteerHelpImg from '../assets/images/local_volunteer_help_1796467576111.jpg';
import {
  BookHeart,
  HeartPulse,
  Users,
  ShieldCheck,
  WifiOff,
  CheckCircle2,
  Download,
  FileDown,
  Volume2,
  Square,
  PhoneCall,
  AlertTriangle,
  ArrowRight,
  Sun,
  Droplets,
  Activity,
  MapPin,
  Camera,
  Radio,
  BadgeCheck,
  Accessibility,
  MessageSquare,
  Contrast,
  Type,
  AlertCircle,
} from 'lucide-react';

interface EmergencyGuideSectionProps {
  onNavigateTab?: (tab: string) => void;
}

const CARD_IMAGES: Record<EmergencyGuideTopicId, string> = {
  'first-aid': firstAidImg,
  'missing-person': missingPersonImg,
  'volunteer-help': volunteerHelpImg,
};

function renderStepIcon(iconKey: EmergencyGuideStep['iconKey'], className: string) {
  switch (iconKey) {
    case 'shade':
      return <Sun className={className} />;
    case 'water':
      return <Droplets className={className} />;
    case 'recovery':
      return <Activity className={className} />;
    case 'medical':
      return <HeartPulse className={className} />;
    case 'stay':
      return <MapPin className={className} />;
    case 'photo':
      return <Camera className={className} />;
    case 'booth':
      return <Radio className={className} />;
    case 'police':
      return <PhoneCall className={className} />;
    case 'vest':
      return <ShieldCheck className={className} />;
    case 'badge':
      return <BadgeCheck className={className} />;
    case 'escort':
      return <Accessibility className={className} />;
    case 'desk':
    default:
      return <MessageSquare className={className} />;
  }
}

const SvgFallbackIllustration: React.FC<{ topicId: EmergencyGuideTopicId }> = ({
  topicId,
}) => {
  if (topicId === 'first-aid') {
    return (
      <svg
        viewBox="0 0 400 240"
        className="w-full h-full bg-red-50 dark:bg-slate-950"
        aria-hidden="true"
      >
        <rect width="400" height="240" fill="#FEF2F2" />
        <rect x="145" y="45" width="110" height="110" rx="18" fill="#DC2626" />
        <rect x="188" y="68" width="24" height="64" rx="4" fill="#FFFFFF" />
        <rect x="168" y="88" width="64" height="24" rx="4" fill="#FFFFFF" />
        <text
          x="200"
          y="196"
          textAnchor="middle"
          fontSize="24"
          fontWeight="800"
          fontFamily="monospace"
          fill="#991B1B"
        >
          108 FIRST AID
        </text>
      </svg>
    );
  }
  if (topicId === 'missing-person') {
    return (
      <svg
        viewBox="0 0 400 240"
        className="w-full h-full bg-blue-50 dark:bg-slate-950"
        aria-hidden="true"
      >
        <rect width="400" height="240" fill="#EFF6FF" />
        <circle cx="165" cy="92" r="26" fill="#1D4ED8" />
        <circle cx="235" cy="100" r="20" fill="#EA580C" />
        <path d="M125 162 C125 130 205 130 205 162" fill="#1D4ED8" />
        <path d="M205 162 C205 136 265 136 265 162" fill="#EA580C" />
        <text
          x="200"
          y="202"
          textAnchor="middle"
          fontSize="22"
          fontWeight="800"
          fontFamily="monospace"
          fill="#1E3A8A"
        >
          112 MISSING HELP
        </text>
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 400 240"
      className="w-full h-full bg-orange-50 dark:bg-slate-950"
      aria-hidden="true"
    >
      <rect width="400" height="240" fill="#FFF7ED" />
      <rect x="145" y="55" width="110" height="105" rx="16" fill="#EA580C" />
      <rect x="145" y="96" width="110" height="14" fill="#FDE68A" />
      <rect x="145" y="122" width="110" height="14" fill="#FDE68A" />
      <text
        x="200"
        y="198"
        textAnchor="middle"
        fontSize="21"
        fontWeight="800"
        fontFamily="monospace"
        fill="#9A3412"
      >
        SEVA VOLUNTEER 1077
      </text>
    </svg>
  );
};

export const EmergencyGuideSection: React.FC<EmergencyGuideSectionProps> = ({
  onNavigateTab,
}) => {
  const {
    language,
    accessibilityMode,
    iconicMode,
    speakSafetyAlert,
    stopTts,
    isTtsSpeaking,
    ttsActiveAlertId,
    setShowSosModal,
  } = usePushkar();

  const [selectedTopic, setSelectedTopic] = useState<'all' | EmergencyGuideTopicId>('all');
  const [largeTextBoost, setLargeTextBoost] = useState<boolean>(true);
  const [ultraContrast, setUltraContrast] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineStatus, setOfflineStatus] = useState<OfflineEmergencyGuideSnapshot | null>(
    () => loadEmergencyGuideOfflineStatus()
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onOn = () => setIsOnline(true);
    const onOff = () => setIsOnline(false);
    window.addEventListener('online', onOn);
    window.addEventListener('offline', onOff);
    return () => {
      window.removeEventListener('online', onOn);
      window.removeEventListener('offline', onOff);
    };
  }, []);

  // Automatically ensure offline vault snapshot exists in localStorage + CacheStorage
  useEffect(() => {
    saveEmergencyGuideOffline(language).then((snap) => {
      setOfflineStatus(snap);
    });
  }, [language]);

  const handleSaveOfflineNow = async () => {
    const snap = await saveEmergencyGuideOffline(language);
    setOfflineStatus(snap);
    setSaveNotice(
      getLocalizedText(
        {
          en: `Saved offline (${Math.max(1, Math.round(snap.sizeBytes / 1024))} KB) — works with zero signal.`,
          te: `ఆఫ్‌లైన్లో సేవ్ చేయబడింది (${Math.max(1, Math.round(snap.sizeBytes / 1024))} KB) — ఇంటర్నెట్ లేకపోయినా పనిచేస్తుంది.`,
          hi: `ऑफ़लाइन सहेजा गया (${Math.max(1, Math.round(snap.sizeBytes / 1024))} KB) — बिना नेटवर्क के भी चलेगा।`,
          mr: `ऑफलाइन जतन केले (${Math.max(1, Math.round(snap.sizeBytes / 1024))} KB) — नेटवर्कशिवायही चालेल.`,
        },
        language
      )
    );
    window.setTimeout(() => setSaveNotice(null), 5000);
  };

  const handleDownloadPocketHtml = () => {
    const html = generateOfflineEmergencyGuideHtml(language);
    triggerFileDownload(
      html,
      `pushkar-emergency-guide-${language}.html`,
      'text/html;charset=utf-8'
    );
  };

  const handleSpeakCard = (card: EmergencyGuideCardData) => {
    const alertId = `emergency-guide-${card.id}`;
    if (isTtsSpeaking && ttsActiveAlertId === alertId) {
      stopTts();
      return;
    }
    const { script, ttsLang } = buildCardVoiceScript(card, language);
    speakSafetyAlert(script, ttsLang, alertId);
  };

  const effectiveLarge = largeTextBoost || accessibilityMode;

  const visibleCards =
    selectedTopic === 'all'
      ? EMERGENCY_GUIDE_CARDS
      : EMERGENCY_GUIDE_CARDS.filter((c) => c.id === selectedTopic);

  const sectionTitle = getLocalizedText(
    {
      en: 'Offline Emergency Safety Guide',
      te: 'ఆఫ్‌లైన్ అత్యవసర భద్రతా గైడ్',
      hi: 'ऑफ़लाइन आपातकालीन सुरक्षा गाइड',
      mr: 'ऑफलाइन आणीबाणी सुरक्षा मार्गदर्शक',
    },
    language
  );

  const sectionSubtitle = getLocalizedText(
    {
      en: 'High-contrast, large-text illustrated instructions for first aid, reporting a missing person, and getting help from local volunteers — stored locally for 100% offline use.',
      te: 'ప్రాథమిక చికిత్స, తప్పిపోయిన వారిని నివేదించడం మరియు వాలంటీర్ల సహాయం పొందే స్పష్టమైన చిత్రాల గైడ్ — ఇంటర్నెట్ లేకపోయినా ఎప్పుడైనా పనిచేస్తుంది.',
      hi: 'प्राथमिक चिकित्सा, खोए हुए व्यक्ति की रिपोर्ट और स्वयंसेवकों से मदद लेने की बड़े अक्षरों व चित्रों वाली गाइड — बिना इंटरनेट के भी पूरी तरह उपलब्ध।',
      mr: 'प्रथमोपचार, हरवलेल्या व्यक्तीची तक्रार आणि स्वयंसेवकांची मदत यासाठी मोठ्या अक्षरांतील चित्रमय मार्गदर्शक — इंटरनेटशिवायही पूर्ण उपलब्ध.',
    },
    language
  );

  return (
    <section
      aria-label={sectionTitle}
      className="space-y-6 mb-12"
    >
      {/* Top Offline Guarantee & Accessibility Controls Banner */}
      <div
        className={`rounded-2xl p-5 sm:p-6 border-2 shadow-sm space-y-5 ${
          ultraContrast
            ? 'bg-slate-950 border-amber-400 text-white'
            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <BookHeart className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  className={`${
                    effectiveLarge ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                  } font-extrabold tracking-tight`}
                >
                  {iconicMode ? '108 · 112 · 1077' : sectionTitle}
                </h2>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    ultraContrast
                      ? 'text-emerald-300'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {isOnline ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <WifiOff className="w-4 h-4" />
                  )}
                  100% Offline Ready
                </span>
              </div>

              {!iconicMode && (
                <p
                  className={`${
                    effectiveLarge ? 'text-base' : 'text-sm'
                  } leading-relaxed max-w-3xl ${
                    ultraContrast
                      ? 'text-slate-200'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sectionSubtitle}
                </p>
              )}
            </div>
          </div>

          {/* Emergency SOS & Direct Toll-Free Dial Strip */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSosModal(true)}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer shadow-sm whitespace-nowrap"
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{iconicMode ? 'SOS' : 'Open Emergency SOS'}</span>
            </button>

            <a
              href="tel:108"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-mono font-extrabold text-sm flex items-center gap-1.5 border border-slate-700 whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4 text-emerald-400" />
              <span>108</span>
            </a>

            <a
              href="tel:112"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-mono font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4" />
              <span>112</span>
            </a>
          </div>
        </div>

        {/* Topic Filter Tabs + Contrast / Large Text / Offline Save Controls */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Interactive Topic Filter Controls */}
          <div
            role="tablist"
            aria-label="Emergency guide categories"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { id: 'all', label: 'All Guides', icon: BookHeart },
                { id: 'first-aid', label: 'Basic First Aid', icon: HeartPulse },
                { id: 'missing-person', label: 'Missing Person', icon: Users },
                { id: 'volunteer-help', label: 'Local Volunteers', icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = selectedTopic === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedTopic(tab.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap border ${
                    isSelected
                      ? 'bg-orange-600 text-white border-orange-500'
                      : ultraContrast
                      ? 'bg-slate-900 text-slate-100 border-slate-700 hover:bg-slate-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!iconicMode && <span>{tab.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Readability & Offline Vault Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLargeTextBoost((prev) => !prev)}
              aria-pressed={effectiveLarge}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                effectiveLarge
                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
              title="Toggle extra large text"
            >
              <Type className="w-4 h-4" />
              <span>A+ Large Text</span>
            </button>

            <button
              type="button"
              onClick={() => setUltraContrast((prev) => !prev)}
              aria-pressed={ultraContrast}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                ultraContrast
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
              title="Toggle high-contrast night/sunlight mode"
            >
              <Contrast className="w-4 h-4" />
              <span>High Contrast</span>
            </button>

            <button
              type="button"
              onClick={handleSaveOfflineNow}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Verify & refresh offline CacheStorage copy"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{offlineStatus ? 'Offline Saved' : 'Save Offline'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPocketHtml}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Download standalone HTML Emergency Guide file to phone"
            >
              <FileDown className="w-4 h-4 text-amber-300 shrink-0" />
              {!iconicMode && <span>.HTML Pocket Card</span>}
            </button>
          </div>
        </div>

        {(saveNotice || offlineStatus) && (
          <div
            className={`text-xs font-mono tabular-nums flex flex-wrap items-center gap-2 ${
              ultraContrast ? 'text-amber-300' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {saveNotice ? (
              <span className="font-sans font-bold text-emerald-600 dark:text-emerald-400">
                {saveNotice}
              </span>
            ) : offlineStatus ? (
              <>
                <span>
                  Offline vault synced ({Math.max(1, Math.round(offlineStatus.sizeBytes / 1024))} KB)
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {new Date(offlineStatus.savedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </>
            ) : null}
          </div>
        )}
      </div>

      {/* Illustrated High-Contrast Emergency Guide Cards */}
      <div
        className={`grid gap-6 ${
          selectedTopic === 'all'
            ? 'grid-cols-1 lg:grid-cols-3'
            : 'grid-cols-1 max-w-4xl mx-auto'
        }`}
      >
        {visibleCards.map((card) => {
          const alertId = `emergency-guide-${card.id}`;
          const isSpeakingThis = isTtsSpeaking && ttsActiveAlertId === alertId;
          const cardTitle = getLocalizedText(card.title, language);
          const cardSummary = getLocalizedText(card.summary, language);
          const cardWarn = getLocalizedText(card.doNotWarning, language);
          const helplineLabel = getLocalizedText(card.helplineLabel, language);
          const actionLabel = getLocalizedText(card.actionButtonLabel, language);
          const imageFailed = Boolean(failedImages[card.id]);

          const accentHeaderBg =
            card.accentColor === 'red'
              ? 'bg-red-700 text-white'
              : card.accentColor === 'blue'
              ? 'bg-blue-800 text-white'
              : 'bg-orange-700 text-white';

          return (
            <article
              key={card.id}
              className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between shadow-sm ${
                ultraContrast
                  ? 'bg-slate-950 border-amber-400 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
              }`}
            >
              <div>
                {/* High-Contrast Card Top Header */}
                <div className={`px-5 py-4 flex items-center justify-between gap-3 ${accentHeaderBg}`}>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold opacity-90 tabular-nums">
                      HELPLINE {card.badgeNumber}
                    </div>
                    <h3
                      className={`${
                        effectiveLarge ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'
                      } font-extrabold leading-snug mt-0.5`}
                    >
                      {cardTitle}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSpeakCard(card)}
                    aria-label={`Listen to ${cardTitle}`}
                    title={`Listen in ${language.toUpperCase()}`}
                    className={`min-w-[46px] min-h-[46px] px-3 rounded-xl border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isSpeakingThis
                        ? 'bg-slate-950 border-white text-amber-300'
                        : 'bg-white text-slate-950 border-white hover:bg-amber-100'
                    }`}
                  >
                    {isSpeakingThis ? (
                      <Square className="w-5 h-5" />
                    ) : (
                      <Volume2 className="w-6 h-6" />
                    )}
                  </button>
                </div>

                {/* Illustrated Artwork with Zero-Broken-Image SVG Fallback */}
                <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 overflow-hidden">
                  {imageFailed ? (
                    <SvgFallbackIllustration topicId={card.id} />
                  ) : (
                    <img
                      src={CARD_IMAGES[card.id]}
                      alt={cardTitle}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* Card Body: Large Readable Summary, Do-Not Warning, and Numbered Steps */}
                <div className="p-5 space-y-4">
                  {!iconicMode && (
                    <p
                      className={`${
                        effectiveLarge ? 'text-base sm:text-[17px]' : 'text-sm'
                      } leading-relaxed font-medium ${
                        ultraContrast
                          ? 'text-slate-100'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {cardSummary}
                    </p>
                  )}

                  {/* Critical DO-NOT Safety Warning */}
                  <div
                    className={`p-3.5 rounded-xl border-2 flex items-start gap-2.5 ${
                      ultraContrast
                        ? 'bg-red-950 border-red-400 text-red-100'
                        : 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700 text-red-950 dark:text-red-100'
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <p
                      className={`${
                        effectiveLarge ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                      } font-bold leading-snug`}
                    >
                      {cardWarn}
                    </p>
                  </div>

                  {/* Step-by-Step Illustrated Action List */}
                  <ol className="space-y-3">
                    {card.steps.map((step) => {
                      const stepTitle = getLocalizedText(step.title, language);
                      const stepDetail = getLocalizedText(step.detail, language);
                      return (
                        <li
                          key={step.stepNumber}
                          className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                            ultraContrast
                              ? 'bg-slate-900 border-slate-600'
                              : 'bg-slate-50 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-mono font-extrabold text-sm flex items-center justify-center shrink-0 tabular-nums">
                            {step.stepNumber}
                          </div>

                          <div className="space-y-1 min-w-0">
                            <div
                              className={`${
                                effectiveLarge ? 'text-base' : 'text-sm'
                              } font-extrabold flex items-center gap-2 leading-snug`}
                            >
                              {renderStepIcon(
                                step.iconKey,
                                'w-4 h-4 text-orange-600 dark:text-amber-400 shrink-0'
                              )}
                              <span>{stepTitle}</span>
                            </div>
                            {!iconicMode && (
                              <p
                                className={`${
                                  effectiveLarge ? 'text-sm sm:text-[15px]' : 'text-xs sm:text-sm'
                                } leading-relaxed ${
                                  ultraContrast
                                    ? 'text-slate-200'
                                    : 'text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {stepDetail}
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>

              {/* Card Bottom Call & Quick Action Bar */}
              <div
                className={`p-4 border-t flex flex-wrap items-center gap-2.5 ${
                  ultraContrast
                    ? 'bg-slate-900 border-slate-700'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <a
                  href={`tel:${card.helplineNumber}`}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <PhoneCall className="w-4 h-4 shrink-0" />
                  <span>{iconicMode ? card.helplineNumber : helplineLabel}</span>
                </a>

                {card.actionTargetTab && onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(card.actionTargetTab!)}
                    className={`flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      ultraContrast
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300'
                        : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <span>{iconicMode ? 'GO' : actionLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
