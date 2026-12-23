import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedGhatName, getLocalizedText } from '../lib/translations';
import {
  Ticket,
  Waves,
  WifiOff,
  Tag,
  LayoutGrid,
  ArrowRight,
  LogIn,
  HelpCircle,
} from 'lucide-react';

interface CustomerQuickStartBarProps {
  onNavigateTab: (tab: string) => void;
  onOpenServices: () => void;
}

export const CustomerQuickStartBar: React.FC<CustomerQuickStartBarProps> = ({
  onNavigateTab,
  onOpenServices,
}) => {
  const {
    ghats,
    myPasses,
    language,
    setShowBookingModal,
    setActiveRouteGhat,
    cloudUser,
    openAuthModal,
    iconicMode,
  } = usePushkar();

  if (iconicMode) return null;

  const calmestGhat = [...ghats].sort((a, b) => a.density - b.density)[0];
  const activePassesCount = myPasses.filter((p) => p.status === 'active').length;

  const actions = [
    {
      id: 'book-pass',
      title: getLocalizedText(
        {
          en: 'Book Free Holy Dip QR Pass',
          te: 'ఉచిత స్నాన QR పాస్ బుక్ చేయండి',
          hi: 'मुफ़्त पवित्र स्नान QR पास बुक करें',
          mr: 'मोफत पवित्र स्नान QR पास बुक करा',
        },
        language
      ),
      detail:
        activePassesCount > 0
          ? `${activePassesCount} active QR pass(es) saved on this device`
          : 'Reserve your bathing window & skip manual queues',
      cta: activePassesCount > 0 ? 'Book or View Pass' : 'Book Free Pass',
      icon: Ticket,
      toneClass: 'bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-900/50',
      onClick: () => setShowBookingModal(true),
    },
    {
      id: 'safe-ghat',
      title: getLocalizedText(
        {
          en: 'Go to Calmest Safe Ghat',
          te: 'తక్కువ రద్దీ గల సురక్షిత ఘాట్',
          hi: 'सबसे शांत व सुरक्षित घाट चुनें',
          mr: 'सर्वात शांत व सुरक्षित घाट पहा',
        },
        language
      ),
      detail: calmestGhat
        ? `${getLocalizedGhatName(calmestGhat, language).split('(')[0].trim()} · ${calmestGhat.waitTimeMins} min wait`
        : 'Compare live crowd levels and senior-friendly steps',
      cta: 'Smart Recommender',
      icon: Waves,
      toneClass: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50',
      onClick: () => {
        if (calmestGhat) {
          onNavigateTab('balancer');
        } else {
          onNavigateTab('ghats');
        }
      },
    },
    {
      id: 'offline-map',
      title: getLocalizedText(
        {
          en: 'Offline Map & Free Shuttle Bus',
          te: 'ఆఫ్‌లైన్ మ్యాప్ & ఉచిత బస్సు',
          hi: 'ऑफ़लाइन मानचित्र व मुफ़्त बस',
          mr: 'ऑफलाइन नकाशा व मोफत बस',
        },
        language
      ),
      detail: 'Works with zero internet — find water, toilets, and shuttles',
      cta: 'Open Offline Map',
      icon: WifiOff,
      toneClass: 'bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-900/50',
      onClick: () => onNavigateTab('offline-map'),
    },
    {
      id: 'family-tag',
      title: getLocalizedText(
        {
          en: 'Family & Elder Safety QR Tag',
          te: 'కుటుంబ QR భద్రతా ట్యాగ్',
          hi: 'परिवार व बुजुर्ग सुरक्षा QR टैग',
          mr: 'कुटुंब व ज्येष्ठ सुरक्षा QR टॅग',
        },
        language
      ),
      detail: 'Printable QR ID wristband for children & senior citizens',
      cta: 'Create Safety Tag',
      icon: Tag,
      toneClass: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700',
      onClick: () => onNavigateTab('sankalpa-tags'),
    },
  ];

  return (
    <section
      aria-label="Quick Start Pilgrim Actions"
      className="mb-6 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
            {getLocalizedText(
              {
                en: 'Quick Start: Choose What You Need',
                te: 'తక్షణ సహాయం: మీకు కావలసింది ఎంచుకోండి',
                hi: 'त्वरित शुरुआत: अपनी आवश्यकता चुनें',
                mr: 'त्वरित सुरुवात: तुम्हाला हवी ती सेवा निवडा',
              },
              language
            )}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Everything you need for a safe visit — live Ghats, free passes, offline navigation, and family support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!cloudUser && (
            <button
              type="button"
              onClick={() => openAuthModal('customer')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              <span>Sign In to Sync Passes</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenServices}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Browse All 16 Services</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900 hover:border-orange-500 transition-all text-left flex flex-col justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.toneClass}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-orange-700 dark:group-hover:text-orange-400">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs font-bold text-orange-700 dark:text-orange-400">
                <span>{item.cta}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Quiet secondary tools strip so zero features are hidden */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-semibold text-slate-800 dark:text-slate-200">More tools:</span>
          <button
            type="button"
            onClick={() => onNavigateTab('crowd-forecast')}
            className="hover:text-orange-700 dark:hover:text-orange-400 hover:underline font-medium cursor-pointer"
          >
            3-Hr Crowd Forecast
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigateTab('live-routes')}
            className="hover:text-orange-700 dark:hover:text-orange-400 hover:underline font-medium cursor-pointer"
          >
            Walking Routes
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigateTab('parking')}
            className="hover:text-orange-700 dark:hover:text-orange-400 hover:underline font-medium cursor-pointer"
          >
            Parking &amp; Free Buses
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigateTab('factcheck')}
            className="hover:text-orange-700 dark:hover:text-orange-400 hover:underline font-medium cursor-pointer"
          >
            Rumour Fact-Check
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigateTab('audio')}
            className="hover:text-orange-700 dark:hover:text-orange-400 hover:underline font-medium cursor-pointer"
          >
            Sacred Audio Guide
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigateTab('tts-alerts')}
            className="hover:text-orange-700 dark:hover:text-orange-400 hover:underline font-medium cursor-pointer"
          >
            Voice Alerts
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('help-faq')}
          className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-400 cursor-pointer whitespace-nowrap"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>User Guide &amp; FAQ</span>
        </button>
      </div>
    </section>
  );
};
