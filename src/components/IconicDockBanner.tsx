import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  Waves,
  Volume2,
  Navigation,
  Ticket,
  Tag,
  Users,
  Bus,
  Headphones,
  ShieldCheck,
  User,
  TrendingUp,
  MessageSquare,
  Compass,
  QrCode,
  HeartPulse,
  Radio,
  BarChart3,
  ShieldAlert,
  CalendarClock,
  Building2,
  Siren,
  LayoutGrid,
  WifiOff,
  Mic,
  BookHeart,
} from 'lucide-react';

interface IconicDockBannerProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenVoiceCommand?: () => void;
}

export const IconicDockBanner: React.FC<IconicDockBannerProps> = ({
  activeTab,
  setActiveTab,
  onOpenVoiceCommand,
}) => {
  const {
    iconicMode,
    toggleIconicMode,
    mode,
    language,
    ttsLanguage,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    stopTts,
    setShowSosModal,
    isAuthorityAuthorized,
  } = usePushkar();

  if (!iconicMode) return null;
  if (mode === 'command' && !isAuthorityAuthorized) return null;

  const pilgrimDestinations = [
    {
      id: 'ghats',
      icon: Waves,
      color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700',
      label: getLocalizedText(
        {
          en: 'Bathing Ghats and Pilgrim Help',
          te: 'స్నాన ఘాట్లు మరియు భక్తుల సహాయం',
          hi: 'स्नान घाट और सहायता केंद्र',
          mr: 'स्नान घाट आणि मदत केंद्र',
        },
        language
      ),
    },
    {
      id: 'passes',
      icon: Ticket,
      color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700',
      label: getLocalizedText(
        {
          en: 'My Free Bathing Pass QR',
          te: 'నా ఉచిత స్నాన QR పాస్',
          hi: 'मेरा मुफ़्त स्नान QR पास',
          mr: 'माझा मोफत स्नान QR पास',
        },
        language
      ),
    },
    {
      id: 'offline-map',
      icon: WifiOff,
      color: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700',
      label: getLocalizedText(
        {
          en: 'Offline Vector Map Without Internet',
          te: 'ఇంటర్నెట్ లేకుండా ఆఫ్‌లైన్ మ్యాప్',
          hi: 'बिना इंटरनेट के ऑफ़लाइन मैप',
          mr: 'इंटरनेटशिवाय ऑफलाइन नकाशा',
        },
        language
      ),
    },
    {
      id: 'parking',
      icon: Bus,
      color: 'text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-700',
      label: getLocalizedText(
        {
          en: 'Parking Lots and Free Shuttle Buses',
          te: 'పార్కింగ్ మరియు ఉచిత బస్సులు',
          hi: 'पार्किंग और मुफ़्त शटल बसें',
          mr: 'पार्किंग आणि मोफत शटल बस',
        },
        language
      ),
    },
    {
      id: 'missing',
      icon: Users,
      color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700',
      label: getLocalizedText(
        {
          en: 'Lost Person or Missing Bag',
          te: 'తప్పిపోయిన వారు లేదా బ్యాగు',
          hi: 'खोया व्यक्ति या सामान',
          mr: 'हरवलेली व्यक्ती किंवा बॅग',
        },
        language
      ),
    },
    {
      id: 'sankalpa-tags',
      icon: Tag,
      color: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700',
      label: getLocalizedText(
        {
          en: 'Family Safety QR Wristband',
          te: 'కుటుంబ QR రక్షణ ట్యాగ్',
          hi: 'परिवार सुरक्षा QR टैग',
          mr: 'कुटुंब सुरक्षा QR टॅग',
        },
        language
      ),
    },
    {
      id: 'emergency-guide',
      icon: BookHeart,
      color: 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700',
      label: getLocalizedText(
        {
          en: 'Offline First Aid and Emergency Guide',
          te: 'ఆఫ్‌లైన్ ప్రాథమిక చికిత్స & అత్యవసర గైడ్',
          hi: 'ऑफ़लाइन प्राथमिक चिकित्सा और आपात गाइड',
          mr: 'ऑफलाइन प्रथमोपचार व आणीबाणी मार्गदर्शक',
        },
        language
      ),
    },
    {
      id: 'profile',
      icon: User,
      color: 'text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-700',
      label: getLocalizedText(
        {
          en: 'My Pilgrim Profile and Daily Rituals',
          te: 'నా ప్రొఫైల్ మరియు నిత్య ఆచారాలు',
          hi: 'मेरी प्रोफ़ाइल और दैनिक अनुष्ठान',
          mr: 'माझे प्रोफाइल व दैनंदिन विधी',
        },
        language
      ),
    },
  ];

  const commandDestinations = [
    {
      id: 'command-overview',
      icon: Radio,
      color: 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700',
      label: 'Command Center Overview',
    },
    {
      id: 'crowd-forecast',
      icon: TrendingUp,
      color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700',
      label: '3-Hour Surge Forecast',
    },
    {
      id: 'gate-scanner',
      icon: QrCode,
      color: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700',
      label: 'Volunteer Gate Scanner',
    },
    {
      id: 'lost-found',
      icon: Users,
      color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700',
      label: 'Lost and Found Desk',
    },
    {
      id: 'medical-corridors',
      icon: HeartPulse,
      color: 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700',
      label: 'Green Medical Corridors',
    },
    {
      id: 'multi-agency',
      icon: Building2,
      color: 'text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
      label: 'Multi-Agency Coordination',
    },
  ];

  const items = mode === 'pilgrim' ? pilgrimDestinations : commandDestinations;

  const speakGuideOverview = () => {
    if (isTtsSpeaking && ttsActiveAlertId === 'iconic-dock-overview') {
      stopTts();
      return;
    }
    const overview = getLocalizedText(
      {
        en: 'Iconic visual mode is active. Tap large picture buttons to open bathing ghats, free buses, walking map, bathing pass, lost and found, or red emergency SOS.',
        te: 'చిత్రాల మోడ్ ఆన్‌లో ఉంది. స్నాన ఘాట్లు, ఉచిత బస్సులు, దారి మ్యాప్, స్నాన పాస్, తప్పిపోయిన వారి సహాయం లేదా ఎరుపు అత్యవసర SOS బొమ్మలను నొక్కండి.',
        hi: 'चित्र मोड चालू है। स्नान घाट, मुफ़्त बस, पैदल मार्ग, स्नान पास, खोया-पाया या लाल आपातकालीन SOS खोलने के लिए बड़े चित्र दबाएं।',
        mr: 'चिन्ह मोड सुरू आहे. स्नान घाट, मोफत बस, चालण्याचा मार्ग, स्नान पास, हरवले-सापडले किंवा लाल तात्काळ SOS साठी मोठे चिन्ह दाबा.',
      },
      language
    );
    speakSafetyAlert(overview, ttsLanguage, 'iconic-dock-overview');
  };

  return (
    <section
      aria-label="Iconic Visual Navigation Board"
      className="mb-6 p-4 bg-white dark:bg-slate-900 border-2 border-amber-500 dark:border-amber-500 rounded-2xl shadow-sm space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <LayoutGrid className="w-6 h-6" />
          </div>
          <Compass className="w-6 h-6 text-orange-600 dark:text-orange-400" aria-hidden="true" />
        </div>

        <div className="flex items-center gap-2">
          {onOpenVoiceCommand && (
            <button
              type="button"
              onClick={onOpenVoiceCommand}
              aria-label="Speak voice navigation command"
              title='Voice Commands: Say "Take me to the nearest Ghat" or "Open SOS"'
              className="min-w-[48px] min-h-[48px] px-3 rounded-xl border-2 border-orange-500 bg-orange-600 hover:bg-orange-500 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <Mic className="w-6 h-6" />
            </button>
          )}

          <button
            type="button"
            onClick={speakGuideOverview}
            aria-label="Listen to Iconic Mode audio guide"
            title="Listen to Iconic Mode audio guide"
            className={`min-w-[48px] min-h-[48px] px-3 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-colors ${
              isTtsSpeaking && ttsActiveAlertId === 'iconic-dock-overview'
                ? 'bg-red-600 border-red-700 text-white'
                : 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-slate-900 dark:text-amber-300 hover:bg-amber-200'
            }`}
          >
            <Volume2 className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => setShowSosModal(true)}
            aria-label="Open Emergency SOS 108"
            title="Emergency SOS 108"
            className="min-w-[56px] min-h-[48px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center gap-1.5 font-mono font-black text-base cursor-pointer"
          >
            <HeartPulse className="w-6 h-6" />
            <span>108</span>
          </button>

          <button
            type="button"
            onClick={toggleIconicMode}
            aria-label="Exit Iconic Mode and show text labels"
            title="Exit Iconic Mode"
            className="min-w-[48px] min-h-[48px] px-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white flex items-center justify-center gap-1 cursor-pointer"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const isSpeakingThis =
            isTtsSpeaking && ttsActiveAlertId === `dock-nav-${item.id}`;

          return (
            <div
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              role="button"
              tabIndex={0}
              aria-label={item.label}
              title={item.label}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveTab(item.id);
                }
              }}
              className={`relative min-h-[76px] rounded-2xl border-2 flex items-center justify-center cursor-pointer transition-all ${
                isActive
                  ? 'bg-orange-600 border-slate-950 dark:border-white text-white shadow-md scale-[1.02]'
                  : `${item.color} hover:scale-[1.02]`
              }`}
            >
              <Icon className="w-9 h-9" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isSpeakingThis) {
                    stopTts();
                  } else {
                    speakSafetyAlert(
                      item.label,
                      ttsLanguage,
                      `dock-nav-${item.id}`
                    );
                  }
                }}
                aria-label={`Speak ${item.label}`}
                title={`Speak: ${item.label}`}
                className={`absolute top-1.5 right-1.5 w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                  isSpeakingThis
                    ? 'bg-red-600 text-white'
                    : isActive
                    ? 'bg-black/25 text-white hover:bg-black/40'
                    : 'bg-white/85 dark:bg-slate-900/85 text-slate-800 dark:text-amber-300 border border-slate-300 dark:border-slate-700'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
