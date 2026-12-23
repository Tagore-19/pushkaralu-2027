import React, { useEffect, useMemo, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  X,
  Search,
  Waves,
  Ticket,
  WifiOff,
  Navigation,
  Bus,
  Users,
  HeartPulse,
  Tag,
  Compass,
  ShieldCheck,
  Headphones,
  Volume2,
  TrendingUp,
  User,
  HelpCircle,
  LogIn,
  AlertCircle,
  LayoutGrid,
  Radio,
  QrCode,
  ShieldAlert,
  BarChart3,
  Clock,
  Car,
  Building2,
  ArrowRight,
} from 'lucide-react';

interface ServicesDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: string) => void;
}

interface DirectoryItem {
  id: string;
  category: 'bathing' | 'navigation' | 'safety' | 'account' | 'command';
  title: string;
  description: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export const ServicesDirectoryModal: React.FC<ServicesDirectoryModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
}) => {
  const {
    mode,
    language,
    setShowBookingModal,
    setShowSosModal,
    openAuthModal,
    cloudUser,
    isAuthorityAuthorized,
    myPasses,
    accessibilityMode,
    toggleAccessibilityMode,
    iconicMode,
    toggleIconicMode,
  } = usePushkar();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    'all' | 'bathing' | 'navigation' | 'safety' | 'account' | 'command'
  >('all');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const navigateAndClose = (tab: string) => {
    onSelectTab(tab);
    onClose();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const items: DirectoryItem[] = useMemo(() => {
    if (mode === 'command') {
      return [
        {
          id: 'command-overview',
          category: 'command',
          title: 'Incident Command Overview',
          description: 'Live sector KPIs, gate controls, river discharge controls, and AI anomaly scanner.',
          keywords: 'overview dashboard command gates river discharge',
          icon: Radio,
          action: () => navigateAndClose('command-overview'),
        },
        {
          id: 'gate-scanner',
          category: 'command',
          title: 'Volunteer Gate QR Scanner',
          description: 'Scan pilgrim Holy Dip QR tickets at Ghat entry turnstiles.',
          keywords: 'qr scanner gate volunteer verify pass',
          icon: QrCode,
          action: () => navigateAndClose('gate-scanner'),
        },
        {
          id: 'sentiment-triage',
          category: 'command',
          title: 'AI Threat & SOS Sentiment Triage',
          description: 'Prioritize distress tickets, panic reports, and viral misinformation.',
          keywords: 'sos triage ai threat emergency',
          icon: ShieldAlert,
          action: () => navigateAndClose('sentiment-triage'),
        },
        {
          id: 'crowd-forecast',
          category: 'command',
          title: '3-Hour Crowd Forecast',
          description: 'Predictive crowd surge trends across every bathing sector.',
          keywords: 'forecast crowd prediction surge density',
          icon: TrendingUp,
          action: () => navigateAndClose('crowd-forecast'),
        },
        {
          id: 'crowd-analytics',
          category: 'command',
          title: 'Crowd Analytics Dashboard',
          description: 'Throughput charts, hourly arrivals, and capacity utilization.',
          keywords: 'analytics charts throughput capacity',
          icon: BarChart3,
          action: () => navigateAndClose('crowd-analytics'),
        },
        {
          id: 'lost-found',
          category: 'command',
          title: 'Lost & Found Command Desk',
          description: 'Match missing person & bag reports and update reunion statuses.',
          keywords: 'lost found missing child reunion',
          icon: Users,
          action: () => navigateAndClose('lost-found'),
        },
        {
          id: 'medical-corridors',
          category: 'command',
          title: 'Green Medical Corridors',
          description: 'Monitor 108 ambulance routes, trauma beds, and emergency lanes.',
          keywords: 'medical hospital ambulance green corridor',
          icon: HeartPulse,
          action: () => navigateAndClose('medical-corridors'),
        },
        {
          id: 'vip-movement',
          category: 'command',
          title: 'VIP Movement Regulator',
          description: 'Manage metered holding pen release cycles during VIP convoys.',
          keywords: 'vip convoy holding pen pulse release',
          icon: Car,
          action: () => navigateAndClose('vip-movement'),
        },
        {
          id: 'flow-scheduler',
          category: 'command',
          title: 'Crowd Flow Scheduler',
          description: 'Algorithmic turnstile pacing vs historical Pushkaralu crowd loads.',
          keywords: 'flow scheduler turnstile pacing gates',
          icon: Clock,
          action: () => navigateAndClose('flow-scheduler'),
        },
        {
          id: 'multi-agency',
          category: 'command',
          title: 'Multi-Agency Coordination & Audit',
          description: 'Police, SDRF, Municipal, Health, and Transport live audit trail.',
          keywords: 'police sdrf municipal agencies audit',
          icon: Building2,
          action: () => navigateAndClose('multi-agency'),
        },
      ];
    }

    return [
      {
        id: 'ghats',
        category: 'bathing',
        title: getLocalizedText(
          {
            en: 'Live Ghats & Crowd Problem Solver',
            te: 'లైవ్ ఘాట్లు & సహాయ కేంద్రం',
            hi: 'लाइव घाट व सहायता केंद्र',
            mr: 'थेट घाट व मदत केंद्र',
          },
          language
        ),
        description:
          'Check live crowd levels, queue wait times, water depth, and ask for instant help in your language.',
        keywords: 'ghats live crowd status water depth wait time home',
        icon: Waves,
        action: () => navigateAndClose('ghats'),
      },
      {
        id: 'passes',
        category: 'bathing',
        title: `My Holy Dip QR Passes (${myPasses.length})`,
        description:
          'View scannable entry QR tickets, enlarge for turnstiles, download PNG cards, or manage bookings.',
        keywords: 'qr pass ticket booking holy dip entry',
        icon: Ticket,
        action: () => navigateAndClose('passes'),
      },
      {
        id: 'book-now',
        category: 'bathing',
        title: 'Book a Free Holy Dip Slot',
        description:
          'Reserve a free bathing time slot for your family and get an instant offline QR ticket.',
        keywords: 'book reserve free slot dip pass',
        icon: Ticket,
        action: () => {
          onClose();
          setShowBookingModal(true);
        },
      },
      {
        id: 'balancer',
        category: 'bathing',
        title: 'Smart Safe Ghat Recommender',
        description:
          'Automatically finds the least crowded, safest Ghat right now based on your family needs.',
        keywords: 'recommender balancer calm safe ghat crowd',
        icon: Compass,
        action: () => navigateAndClose('balancer'),
      },
      {
        id: 'crowd-forecast',
        category: 'bathing',
        title: '3-Hour Crowd Forecast',
        description:
          'Plan your visit around peak rush hours with upcoming hourly crowd predictions.',
        keywords: 'forecast prediction best time quiet hour',
        icon: TrendingUp,
        action: () => navigateAndClose('crowd-forecast'),
      },
      {
        id: 'offline-map',
        category: 'navigation',
        title: 'Offline GPS Vector Map',
        description:
          'Navigate Ghats, drinking water, first-aid, toilets, and exits even with zero mobile internet.',
        keywords: 'offline map gps vector no internet directions',
        icon: WifiOff,
        action: () => navigateAndClose('offline-map'),
      },
      {
        id: 'live-routes',
        category: 'navigation',
        title: 'Live Google Walking Routes',
        description:
          'Turn-by-turn walking routes from Rajahmundry Railway Station, Bus Stand, and Parking hubs.',
        keywords: 'walking route google maps directions railway bus',
        icon: Navigation,
        action: () => navigateAndClose('live-routes'),
      },
      {
        id: 'parking',
        category: 'navigation',
        title: 'Parking Lots & Free Shuttle Buses',
        description:
          'Find open parking slots and track free government electric shuttles with live seat counts.',
        keywords: 'parking free electric shuttle bus stop transit',
        icon: Bus,
        action: () => navigateAndClose('parking'),
      },
      {
        id: 'sankalpa-tags',
        category: 'safety',
        title: 'Family & Elder Safety QR Wristband',
        description:
          'Create printable QR identity tags for children, elders, and group members with ICE phone numbers.',
        keywords: 'family child elder safety wristband qr tag sankalpa',
        icon: Tag,
        action: () => navigateAndClose('sankalpa-tags'),
      },
      {
        id: 'missing',
        category: 'safety',
        title: 'Lost & Found Helpdesk',
        description:
          'Report or search missing family members, elders, or belongings across all riverfront checkpoints.',
        keywords: 'lost found missing person bag helpdesk',
        icon: Users,
        action: () => navigateAndClose('missing'),
      },
      {
        id: 'emergency-guide',
        category: 'safety',
        title: 'Emergency Medical & First-Aid Guide',
        description:
          'Step-by-step first-aid instructions for heatstroke, drowning rescue, crowd crush, and hospital contacts.',
        keywords: 'first aid medical guide doctor hospital 108 1077',
        icon: HeartPulse,
        action: () => navigateAndClose('emergency-guide'),
      },
      {
        id: 'factcheck',
        category: 'safety',
        title: 'Official Rumour Fact-Check Desk',
        description:
          'Verify viral WhatsApp forwards and check official District Administration confirmations.',
        keywords: 'rumour hoax fact check verify official news',
        icon: ShieldCheck,
        action: () => navigateAndClose('factcheck'),
      },
      {
        id: 'tts-alerts',
        category: 'safety',
        title: 'Multilingual Voice Safety Reader',
        description:
          'Listen to safety announcements and Ghat crowd advisories aloud in Telugu, Hindi, Marathi, or English.',
        keywords: 'voice alerts audio speak listen telugu hindi marathi',
        icon: Volume2,
        action: () => navigateAndClose('tts-alerts'),
      },
      {
        id: 'audio',
        category: 'account',
        title: 'Sacred River & Heritage Audio Guide',
        description:
          'Listen to narrated history, Pushkaralu significance, and bathing mantras along the river.',
        keywords: 'sacred audio guide mantra history story',
        icon: Headphones,
        action: () => navigateAndClose('audio'),
      },
      {
        id: 'profile',
        category: 'account',
        title: 'My Pilgrim Profile, Rituals & Cloud Sync',
        description:
          'Track daily rituals, gratitude journals, emergency ICE contacts, and cloud-backup your pilgrimage.',
        keywords: 'profile ritual tracker journal cloud sync account',
        icon: User,
        action: () => navigateAndClose('profile'),
      },
      {
        id: 'help-faq',
        category: 'account',
        title: 'Help Guide, FAQs, Policies & Feedback',
        description:
          'Simple answers to common questions, offline usage tips, privacy/terms, and support feedback.',
        keywords: 'help faq tutorial policy terms privacy feedback support',
        icon: HelpCircle,
        action: () => navigateAndClose('help-faq'),
      },
    ];
  }, [mode, language, myPasses.length]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    });
  }, [items, activeCategory, searchQuery]);

  if (!isOpen) return null;

  const categories =
    mode === 'command'
      ? [{ id: 'all', label: 'All Command Tools' }]
      : ([
          { id: 'all', label: 'All Services' },
          { id: 'bathing', label: 'Bathing & Passes' },
          { id: 'navigation', label: 'Maps & Travel' },
          { id: 'safety', label: 'Safety & Family' },
          { id: 'account', label: 'Profile & Help' },
        ] as const);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="services-directory-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 id="services-directory-title" className="text-lg font-extrabold tracking-tight">
              {mode === 'command' ? 'All Command & Developer Tools' : 'All Pilgrim Services & Features'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Search or pick any service below — every tool works cleanly on mobile and desktop.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close services directory"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search services: e.g., QR pass, offline map, bus, lost child, first aid, FAQ..."
              aria-label="Search all app services"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as typeof activeCategory)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === cat.id
                      ? 'bg-slate-900 dark:bg-orange-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleAccessibilityMode}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  accessibilityMode
                    ? 'bg-amber-600 border-amber-700 text-white'
                    : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {accessibilityMode ? 'Big Text: ON' : 'A+ Big Text'}
              </button>
              <button
                type="button"
                onClick={toggleIconicMode}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  iconicMode
                    ? 'bg-amber-400 border-amber-500 text-slate-950'
                    : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span>{iconicMode ? 'Iconic Mode: ON' : 'Iconic Mode'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Service Cards Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No matching services found for &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
              >
                Show All Services
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900 hover:border-orange-500 transition-all text-left flex flex-col justify-between gap-3 cursor-pointer group min-h-[118px]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-orange-700 dark:group-hover:text-orange-400">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end text-xs font-bold text-orange-700 dark:text-orange-400">
                      <span className="inline-flex items-center gap-1">
                        Open <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Quick Actions */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {cloudUser ? (
              <span>
                Signed in as <strong className="text-slate-900 dark:text-white">{cloudUser.email}</strong>
                {isAuthorityAuthorized ? ' · Developer & Authority Access' : ' · Customer Account'}
              </span>
            ) : (
              <span>Sign in to sync your passes &amp; safety reports across devices.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal(mode === 'command' ? 'developer' : 'customer');
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{cloudUser ? 'Account Settings' : 'Customer / Developer Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                setShowSosModal(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Emergency SOS</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
