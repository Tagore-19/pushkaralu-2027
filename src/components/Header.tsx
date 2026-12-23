import React from 'react';
import { usePushkar } from '../context/PushkarContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { getLocalizedText } from '../lib/translations';
import {
  Shield,
  Radio,
  AlertCircle,
  Sun,
  Moon,
  Bell,
  Settings,
  Volume2,
  ShieldAlert,
  User,
  LayoutGrid,
  Waves,
  MessageSquare,
  TrendingUp,
  Navigation,
  Tag,
  Users,
  Compass,
  Bus,
  ShieldCheck,
  Ticket,
  Headphones,
  QrCode,
  BarChart3,
  CalendarClock,
  Building2,
  HeartPulse,
  Siren,
  PhoneCall,
  Eye,
  WifiOff,
  Mic,
  BookHeart,
  LogIn,
  UserCheck,
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenNotifications?: () => void;
  onOpenSettings?: () => void;
  onOpenVoiceCommand?: () => void;
  onOpenServices?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenNotifications,
  onOpenSettings,
  onOpenVoiceCommand,
  onOpenServices,
}) => {
  const {
    mode,
    setMode,
    theme,
    toggleTheme,
    setShowSosModal,
    incidents,
    accessibilityMode,
    toggleAccessibilityMode,
    iconicMode,
    toggleIconicMode,
    pushNotifications,
    language,
    t,
    isAuthorityAuthorized,
    cloudUser,
    authorityUser,
    openAuthModal,
  } = usePushkar();

  const accountFirstName = (
    authorityUser?.displayName ||
    cloudUser?.displayName ||
    cloudUser?.email?.split('@')[0] ||
    'Account'
  ).split(' ')[0];

  const criticalIncidentsCount = incidents.filter(
    (i) => i.status !== 'resolved' && (i.priority === 'critical' || i.priority === 'high')
  ).length;

  const iconicToggleLabel = getLocalizedText(
    {
      en: iconicMode ? 'Text Mode' : 'Iconic Mode',
      te: iconicMode ? 'పదాల మోడ్' : 'చిత్ర మోడ్',
      hi: iconicMode ? 'टेक्स्ट मोड' : 'चित्र मोड',
      mr: iconicMode ? 'मजकूर मोड' : 'चिन्ह मोड',
    },
    language
  );

  const pilgrimNavTabs: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass?: string;
  }[] = [
    { id: 'ghats', label: t.navGhats, icon: Waves },
    { id: 'passes', label: t.navPasses, icon: Ticket },
    { id: 'offline-map', label: t.navOfflineMap, icon: WifiOff, accentClass: 'text-emerald-600 dark:text-emerald-400' },
    { id: 'missing', label: t.navMissing, icon: Users },
    { id: 'profile', label: t.navMyProfile, icon: User },
  ];

  const commandNavTabs: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isAlert?: boolean;
  }[] = [
    { id: 'command-overview', label: t.navCommandOverview, icon: Radio },
    { id: 'crowd-forecast', label: t.navCrowdForecast, icon: TrendingUp },
    { id: 'gate-scanner', label: t.navGateScanner, icon: QrCode },
    { id: 'lost-found', label: t.navLostFoundDesk, icon: Users },
    { id: 'sentiment-triage', label: `${t.navAiThreatTriage} (${criticalIncidentsCount})`, icon: ShieldAlert, isAlert: true },
    { id: 'medical-corridors', label: t.navMedicalCorridors, icon: HeartPulse },
    { id: 'multi-agency', label: t.navMultiAgency, icon: Building2 },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
      {/* Official Government Top Bar */}
      <div className="bg-[#0B2545] text-white text-[11px] border-b border-blue-950 px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-3 font-sans">
        <div className="flex items-center gap-2">
          {iconicMode ? (
            <div className="flex items-center gap-2" aria-label={t.govPortalTitle} title={t.govPortalTitle}>
              <Shield className="w-4 h-4 text-amber-400" />
              <Waves className="w-4 h-4 text-sky-300" />
            </div>
          ) : (
            <>
              <span className="font-bold tracking-wide uppercase text-amber-400">
                ఆంధ్రప్రదేశ్ ప్రభుత్వం
              </span>
              <span className="text-blue-300">|</span>
              <span className="font-semibold text-slate-100 hidden sm:inline">
                {t.govPortalTitle}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4 text-slate-200">
          {iconicMode ? (
            <div className="hidden md:flex items-center gap-3">
              <span className="flex items-center gap-1" title={`${t.helplineLabel}: 1077`}>
                <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                <strong className="text-amber-300 font-mono">1077</strong>
              </span>
              <span className="flex items-center gap-1" title={`${t.policeLabel}: 112`}>
                <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
                <strong className="text-amber-300 font-mono">112</strong>
              </span>
              <span className="flex items-center gap-1" title={`${t.ambulanceLabel}: 108`}>
                <HeartPulse className="w-3.5 h-3.5 text-amber-300" />
                <strong className="text-amber-300 font-mono">108</strong>
              </span>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <span>{t.helplineLabel}: <strong className="text-amber-300 font-mono">1077</strong></span>
              <span className="text-blue-300">·</span>
              <span>{t.policeLabel}: <strong className="text-amber-300 font-mono">112</strong></span>
              <span className="text-blue-300">·</span>
              <span>{t.ambulanceLabel}: <strong className="text-amber-300 font-mono">108</strong></span>
            </div>
          )}

          <div className="flex items-center gap-1.5 pl-2 border-l border-blue-800">
            {/* Quick Text Resize A / A+ */}
            <button
              onClick={() => {
                if (accessibilityMode) toggleAccessibilityMode();
              }}
              className="px-1.5 py-0.5 rounded bg-blue-900 hover:bg-blue-800 text-[10px] font-bold cursor-pointer"
              title="Standard Font Size"
              aria-label="Standard Font Size"
            >
              A
            </button>
            <button
              onClick={() => {
                if (!accessibilityMode) toggleAccessibilityMode();
              }}
              className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 hover:bg-amber-300 text-[11px] font-black cursor-pointer"
              title="Large 20px+ Accessibility Size for Elders"
              aria-label="Large 20px+ Accessibility Size for Elders"
            >
              A+
            </button>
            <button
              onClick={() => setActiveTab('tts-alerts')}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] ml-1.5 cursor-pointer shadow-sm"
              title={t.audioAssistantLabel}
              aria-label={t.audioAssistantLabel}
            >
              <Volume2 className={`${iconicMode ? 'w-4 h-4' : 'w-3 h-3'} text-slate-950 shrink-0`} />
              {!iconicMode && <span className="whitespace-nowrap">{t.audioAssistantLabel}</span>}
            </button>
          </div>
        </div>
      </div>

      {/* Main Official Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Zone 1: Government Emblem & App Identity */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab(mode === 'pilgrim' ? 'ghats' : 'command-overview')}
            aria-label={t.appName}
            title={t.appName}
            className="flex items-center gap-3 text-left group cursor-pointer focus:outline-none"
          >
            <div className={`${iconicMode ? 'w-11 h-11' : 'w-10 h-10'} rounded-lg bg-orange-700 flex items-center justify-center text-white shadow-sm shrink-0`}>
              <Shield className={`${iconicMode ? 'w-7 h-7' : 'w-6 h-6'} text-white`} />
            </div>
            {!iconicMode && (
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white group-hover:text-orange-700 dark:group-hover:text-orange-400 transition-colors whitespace-nowrap">
                    {t.appName}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-300 rounded border border-orange-300 whitespace-nowrap">
                    {t.officialPortalBadge}
                  </span>
                </div>
                <span className="hidden sm:block text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  {t.appSubtitle}
                </span>
              </div>
            )}
          </button>
        </div>

        {/* Zone 2: Navigation Links (Text Labels in Standard Mode, Large Icons in Iconic Mode) */}
        <nav
          aria-label="Primary Header Navigation"
          className={`hidden xl:flex items-center ${
            iconicMode ? 'gap-1.5' : 'gap-3.5'
          } text-xs font-bold text-slate-700 dark:text-slate-300 min-w-0 overflow-x-auto`}
        >
          {mode === 'pilgrim'
            ? pilgrimNavTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                if (iconicMode) {
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-label={tab.label}
                      title={tab.label}
                      className={`min-w-[44px] min-h-[44px] p-2 rounded-xl border-2 transition-all flex items-center justify-center cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-orange-600 border-orange-700 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-orange-500'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </button>
                  );
                }

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? 'text-orange-700 dark:text-orange-400 border-orange-600'
                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {(tab.id === 'tts-alerts' || tab.id === 'profile') && (
                      <Icon className={`w-3.5 h-3.5 ${tab.accentClass || ''} shrink-0`} />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })
            : isAuthorityAuthorized
            ? commandNavTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                if (iconicMode) {
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-label={tab.label}
                      title={tab.label}
                      className={`min-w-[44px] min-h-[44px] p-2 rounded-xl border-2 transition-all flex items-center justify-center cursor-pointer shrink-0 relative ${
                        isActive
                          ? tab.isAlert
                            ? 'bg-red-600 border-red-700 text-white shadow-sm'
                            : 'bg-blue-700 border-blue-800 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                      {tab.id === 'incident-triage' && criticalIncidentsCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-red-600 text-[10px] font-black text-white rounded-full flex items-center justify-center">
                          {criticalIncidentsCount}
                        </span>
                      )}
                    </button>
                  );
                }

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-1 border-b-2 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? tab.isAlert
                          ? 'text-red-700 dark:text-red-400 border-red-600'
                          : 'text-blue-700 dark:text-blue-400 border-blue-600'
                        : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {(tab.id === 'tts-alerts' || tab.id === 'sentiment-triage') && (
                      <Icon
                        className={`w-3.5 h-3.5 ${
                          tab.id === 'tts-alerts' ? 'text-amber-500' : 'text-red-500'
                        } shrink-0`}
                      />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })
            : null}

          {/* All Services / Tools Drawer Trigger */}
          {onOpenServices && !iconicMode && (
            <button
              type="button"
              onClick={onOpenServices}
              className="py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-orange-500 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0"
              title="Browse all 16 services & features"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
              <span>All Services</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Prominent Iconic Mode Toggle, Mode Switcher & Quick Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Prominent Iconic Mode Toggle (Always visible on Mobile, Tablet & Desktop) */}
          <button
            type="button"
            role="switch"
            aria-checked={iconicMode}
            onClick={toggleIconicMode}
            aria-label={
              iconicMode
                ? 'Iconic Mode active. Tap to restore text labels.'
                : 'Switch entire app to Iconic Mode with large icons instead of text labels.'
            }
            title={
              iconicMode
                ? 'Iconic Mode ON — Tap to switch back to Text Labels'
                : 'Switch to Iconic Mode (Large icons without text for illiterate & visually impaired pilgrims)'
            }
            className={`min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl border-2 font-extrabold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all shrink-0 ${
              iconicMode
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-slate-950 shadow-sm'
                : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-950 dark:text-amber-200 border-amber-500'
            }`}
          >
            <LayoutGrid className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'} shrink-0`} />
            {iconicMode ? (
              <Eye className="w-4 h-4 shrink-0" />
            ) : (
              <span className="hidden sm:inline">{iconicToggleLabel}</span>
            )}
          </button>

          {/* Mode Switcher Segmented Control */}
          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setMode('pilgrim');
                setActiveTab('ghats');
              }}
              aria-label={t.pilgrimView}
              title={t.pilgrimView}
              className={`${
                iconicMode ? 'min-w-[40px] min-h-[38px] px-2.5 flex items-center justify-center' : 'px-2.5 py-1.5'
              } text-xs font-bold rounded-md transition-all whitespace-nowrap cursor-pointer ${
                mode === 'pilgrim'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {iconicMode ? <Users className="w-5 h-5" /> : t.pilgrimView}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('command');
                setActiveTab('command-overview');
              }}
              aria-label={t.commandDesk}
              title={t.commandDesk}
              className={`${
                iconicMode ? 'min-w-[40px] min-h-[38px] px-2.5 flex items-center justify-center' : 'px-2.5 py-1.5 flex items-center gap-1.5'
              } text-xs font-bold rounded-md transition-all whitespace-nowrap cursor-pointer ${
                mode === 'command'
                  ? 'bg-blue-800 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Radio className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'}`} />
              {!iconicMode && <span className="hidden md:inline">{t.commandDesk}</span>}
            </button>
          </div>

          {/* Multilingual Switcher (English, Telugu, Hindi, Marathi) */}
          <LanguageSwitcher layout="header" />

          {/* Compact All Services Trigger for Tablet / Mobile */}
          {onOpenServices && (
            <button
              type="button"
              onClick={onOpenServices}
              aria-label="Open All Services Directory"
              title="All Services & Tools"
              className={`xl:hidden rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 ${
                iconicMode ? 'min-w-[44px] min-h-[42px] p-2' : 'px-2.5 py-1.5'
              }`}
            >
              <LayoutGrid className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} text-orange-600 dark:text-orange-400`} />
              {!iconicMode && <span className="hidden sm:inline">Services</span>}
            </button>
          )}

          {/* Real-time Push Notification Bell with Badge */}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Crowd surge and route notifications"
            className={`relative text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 flex items-center justify-center ${
              iconicMode ? 'min-w-[42px] min-h-[42px] p-2' : 'p-2'
            }`}
            title="Real-time Crowd Surge & Route Alerts"
          >
            <Bell className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'}`} />
            {pushNotifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-orange-600 text-[10px] font-black text-white rounded-full flex items-center justify-center shadow-sm">
                {pushNotifications.length}
              </span>
            )}
          </button>

          {/* Settings Modal Trigger */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open safety settings"
            title="Platform Settings & Accessibility"
            className={`text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 flex items-center justify-center ${
              iconicMode ? 'min-w-[42px] min-h-[42px] p-2' : 'p-2'
            }`}
          >
            <Settings className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'}`} />
          </button>

          {/* Dark / Light Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title="Toggle Dark or Light Mode"
            className={`text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 flex items-center justify-center ${
              iconicMode ? 'min-w-[42px] min-h-[42px] p-2' : 'p-2'
            }`}
          >
            {theme === 'dark' ? (
              <Sun className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'} text-amber-400`} />
            ) : (
              <Moon className={`${iconicMode ? 'w-5 h-5' : 'w-4 h-4'} text-slate-600`} />
            )}
          </button>

          {/* Hands-Free Voice Navigation Command Trigger */}
          {onOpenVoiceCommand && (
            <button
              type="button"
              onClick={onOpenVoiceCommand}
              aria-label="Hands-free voice navigation commands"
              title='Voice Commands: Say "Take me to the nearest Ghat" or "Open SOS"'
              className={`${
                iconicMode ? 'min-w-[44px] min-h-[42px] px-2.5 py-2' : 'px-2.5 py-1.5'
              } text-xs font-bold rounded-lg border border-orange-300 dark:border-orange-700 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/60 dark:hover:bg-orange-900/70 text-orange-800 dark:text-orange-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
            >
              <Mic className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} shrink-0`} />
              {!iconicMode && <span className="hidden lg:inline">Voice</span>}
            </button>
          )}

          {/* Unified Customer & Developer Account Sign-In Trigger */}
          <button
            type="button"
            onClick={() => openAuthModal(mode === 'command' ? 'developer' : 'customer')}
            aria-label={cloudUser ? `Account signed in as ${accountFirstName}` : 'Sign in as Customer or Developer'}
            title={
              cloudUser
                ? `Signed in: ${cloudUser.email || accountFirstName} (Switch Customer / Developer Login)`
                : 'Sign In: Customer Account or Developer & Authority Command'
            }
            className={`min-h-[40px] ${
              iconicMode ? 'min-w-[44px] px-2.5 py-2' : 'px-3 py-1.5'
            } text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isAuthorityAuthorized
                ? 'border-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/70 text-blue-900 dark:text-blue-200'
                : cloudUser
                ? 'border-emerald-500 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            {cloudUser ? (
              <UserCheck className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} shrink-0`} />
            ) : (
              <LogIn className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'} shrink-0`} />
            )}
            {!iconicMode && (
              <span className="hidden md:inline">
                {isAuthorityAuthorized
                  ? `Dev: ${accountFirstName}`
                  : cloudUser
                  ? accountFirstName
                  : 'Sign In'}
              </span>
            )}
          </button>

          {/* 1-Tap Emergency SOS Trigger */}
          <button
            type="button"
            onClick={() => setShowSosModal(true)}
            aria-label={t.sosButton}
            title={t.sosButton}
            className={`${
              iconicMode
                ? 'min-w-[48px] min-h-[42px] px-3 py-2'
                : 'px-3 py-1.5'
            } text-xs font-bold text-white bg-red-600 hover:bg-red-700 active:scale-95 transition-all rounded-lg flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer`}
          >
            <AlertCircle className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'}`} />
            {!iconicMode && <span>{t.sosButton}</span>}
          </button>
        </div>
      </div>
    </header>
  );
};
