import React, { useState } from 'react';
import { PushkarProvider, usePushkar } from './context/PushkarContext';
import { Header } from './components/Header';
import { EventSelectorBanner } from './components/EventSelectorBanner';
import { GhatMap } from './components/GhatMap';
import { GhatCardList } from './components/GhatCardList';
import { SafeRouteModal } from './components/SafeRouteModal';
import { HolyDipBookingModal } from './components/HolyDipBookingModal';
import { SosModal } from './components/SosModal';
import { MissingPersonSection } from './components/MissingPersonSection';
import { CommandDashboard } from './components/CommandDashboard';
import { PilgrimAudioGuide } from './components/PilgrimAudioGuide';
import { MyPassesView } from './components/MyPassesView';
import { CrowdBalancerRecommender } from './components/CrowdBalancerRecommender';
import { TransitParkingTracker } from './components/TransitParkingTracker';
import { RumourBusterDesk } from './components/RumourBusterDesk';
import { GreenCorridorMedical } from './components/GreenCorridorMedical';
import { MultiAgencyCommandCenter } from './components/MultiAgencyCommandCenter';
import { NotificationTray } from './components/NotificationTray';
import { SettingsModal } from './components/SettingsModal';
import { VipMovementOverlay } from './components/VipMovementOverlay';
import { CrowdFlowScheduler } from './components/CrowdFlowScheduler';
import { VolunteerGateScanner } from './components/VolunteerGateScanner';
import { LostAndFoundPortal } from './components/LostAndFoundPortal';
import { CrowdAnalyticsDashboard } from './components/CrowdAnalyticsDashboard';
import { GoogleLiveGhatNavigator } from './components/GoogleLiveGhatNavigator';
import { UniquePilgrimTagGenerator } from './components/UniquePilgrimTagGenerator';
import { RealTimeWeatherWidget } from './components/RealTimeWeatherWidget';
import { CrowdForecastTab } from './components/CrowdForecastTab';
import { SafetyAlertsTtsModule } from './components/SafetyAlertsTtsModule';
import { AiSentimentThreatTriage } from './components/AiSentimentThreatTriage';
import { PilgrimProfileView } from './components/PilgrimProfileView';
import { PilgrimSahayakHub } from './components/PilgrimSahayakHub';
import { MobilePilgrimNav } from './components/MobilePilgrimNav';
import { IconicDockBanner } from './components/IconicDockBanner';
import { OfflineVectorMap } from './components/OfflineVectorMap';
import { VoiceCommandModal } from './components/VoiceCommandControl';
import { EmergencyGuideSection } from './components/EmergencyGuideSection';
import { AuthorityCommandGate } from './components/AuthorityCommandGate';
import { AuthPortalModal } from './components/AuthPortalModal';
import { OfflineModeToast } from './components/OfflineModeToast';
import { ServicesDirectoryModal } from './components/ServicesDirectoryModal';
import { CustomerQuickStartBar } from './components/CustomerQuickStartBar';
import { HelpFaqCenter, HelpCenterSection } from './components/HelpFaqCenter';
import { Shield, PhoneCall, ShieldAlert, HeartPulse } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { mode, incidents, theme, iconicMode } = usePushkar();
  const [activeTab, setActiveTab] = useState<string>(() =>
    mode === 'command' ? 'command-overview' : 'ghats'
  );
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isVoiceCommandOpen, setIsVoiceCommandOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [helpInitialSection, setHelpInitialSection] = useState<HelpCenterSection>('guide');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const openHelpCenter = (section: HelpCenterSection = 'guide') => {
    setHelpInitialSection(section);
    setActiveTab('help-faq');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Client-side Google Maps Quota Defense
  React.useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Keep activeTab aligned when switching between Customer (pilgrim) and Developer (command) portals
  React.useEffect(() => {
    if (mode === 'command' && activeTab === 'ghats') {
      setActiveTab('command-overview');
    } else if (mode === 'pilgrim' && activeTab === 'command-overview') {
      setActiveTab('ghats');
    }
  }, [mode, activeTab]);

  const criticalCount = incidents.filter(
    (i) => i.status !== 'resolved' && (i.priority === 'critical' || i.priority === 'high')
  ).length;

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
      theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-[#FDFBF7] text-slate-900'
    }`}>
      {/* Sticky Google Maps Quota Notice (if triggered) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenNotifications={() => setIsNotificationOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenVoiceCommand={() => setIsVoiceCommandOpen(true)}
        onOpenServices={() => setIsServicesOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <IconicDockBanner
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenVoiceCommand={() => setIsVoiceCommandOpen(true)}
        />
        {mode === 'pilgrim' ? (
          /* PILGRIM COMPANION VIEWS */
          <>
            <EventSelectorBanner />

            {activeTab === 'ghats' && (
              <>
                <CustomerQuickStartBar
                  onNavigateTab={setActiveTab}
                  onOpenServices={() => setIsServicesOpen(true)}
                />
                <RealTimeWeatherWidget compact={true} />
                <GhatCardList />
                <PilgrimSahayakHub onNavigateTab={setActiveTab} />
                <GhatMap />
              </>
            )}

            {activeTab !== 'ghats' && activeTab !== 'help-faq' && (
              <RealTimeWeatherWidget compact={true} />
            )}

            {activeTab === 'help-faq' && (
              <HelpFaqCenter
                initialSection={helpInitialSection}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'tts-alerts' && <SafetyAlertsTtsModule />}

            {activeTab === 'crowd-forecast' && <CrowdForecastTab />}

            {activeTab === 'live-routes' && (
              <GoogleLiveGhatNavigator onOpenOfflineMap={() => setActiveTab('offline-map')} />
            )}

            {activeTab === 'offline-map' && (
              <OfflineVectorMap onOpenVoiceCommand={() => setIsVoiceCommandOpen(true)} />
            )}

            {activeTab === 'emergency-guide' && (
              <EmergencyGuideSection onNavigateTab={setActiveTab} />
            )}

            {activeTab === 'sankalpa-tags' && <UniquePilgrimTagGenerator />}

            {activeTab === 'missing' && <LostAndFoundPortal />}

            {activeTab === 'balancer' && (
              <>
                <CrowdBalancerRecommender />
                <GhatCardList />
              </>
            )}

            {activeTab === 'parking' && <TransitParkingTracker />}

            {activeTab === 'factcheck' && <RumourBusterDesk />}

            {activeTab === 'passes' && <MyPassesView />}

            {activeTab === 'audio' && <PilgrimAudioGuide />}

            {activeTab === 'profile' && (
              <PilgrimProfileView onNavigateTab={setActiveTab} />
            )}
          </>
        ) : (
          /* AUTHORITY INCIDENT COMMAND & DISASTER CONTROL CENTER */
          <AuthorityCommandGate>
            <EventSelectorBanner />

            {activeTab === 'command-overview' && (
              <>
                <CommandDashboard onSelectTab={setActiveTab} />
                <GhatMap />
              </>
            )}

            {activeTab === 'tts-alerts' && <SafetyAlertsTtsModule />}

            {activeTab === 'sentiment-triage' && <AiSentimentThreatTriage />}

            {activeTab === 'crowd-forecast' && <CrowdForecastTab />}

            {activeTab === 'crowd-analytics' && <CrowdAnalyticsDashboard />}

            {activeTab === 'lost-found' && <LostAndFoundPortal />}

            {activeTab === 'live-routes' && (
              <GoogleLiveGhatNavigator onOpenOfflineMap={() => setActiveTab('offline-map')} />
            )}

            {activeTab === 'offline-map' && (
              <OfflineVectorMap onOpenVoiceCommand={() => setIsVoiceCommandOpen(true)} />
            )}

            {activeTab === 'emergency-guide' && (
              <EmergencyGuideSection onNavigateTab={setActiveTab} />
            )}

            {activeTab === 'vip-movement' && (
              <>
                <VipMovementOverlay isOpen={true} isInline={true} />
                <GhatMap />
              </>
            )}

            {activeTab === 'flow-scheduler' && (
              <>
                <CrowdFlowScheduler />
                <GhatMap />
              </>
            )}

            {activeTab === 'gate-scanner' && (
              <>
                <VolunteerGateScanner isOpen={true} isInline={true} />
                <GhatMap />
              </>
            )}

            {activeTab === 'multi-agency' && (
              <>
                <MultiAgencyCommandCenter />
                <GhatMap />
              </>
            )}

            {activeTab === 'medical-corridors' && (
              <>
                <GreenCorridorMedical />
              </>
            )}

            {(activeTab === 'incident-triage' || activeTab === 'pa-broadcast') && (
              <>
                <CommandDashboard onSelectTab={setActiveTab} />
                <GhatMap />
              </>
            )}

            {activeTab === 'help-faq' && (
              <HelpFaqCenter
                initialSection={helpInitialSection}
                onNavigateTab={setActiveTab}
              />
            )}
          </AuthorityCommandGate>
        )}
      </main>

      {/* Modals & Overlays */}
      <SafeRouteModal />
      <HolyDipBookingModal />
      <SosModal />
      <NotificationTray
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
      <VoiceCommandModal
        isOpen={isVoiceCommandOpen}
        onClose={() => setIsVoiceCommandOpen(false)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      <OfflineModeToast
        activeTab={activeTab}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      <AuthPortalModal
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      <ServicesDirectoryModal
        isOpen={isServicesOpen}
        onClose={() => setIsServicesOpen(false)}
        onSelectTab={setActiveTab}
      />

      <MobilePilgrimNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenServices={() => setIsServicesOpen(true)}
      />

      {/* Official Government Footer */}
      <footer className="mt-auto border-t border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-950 py-6 pb-24 xl:pb-6 text-xs text-slate-600 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          {iconicMode ? (
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-orange-600 dark:text-orange-500" />
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-orange-600 dark:text-orange-500" />
                <span className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">Pushkar Sahayak</span>
              </div>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
              <span className="text-[11px]">Government of Andhra Pradesh · East Godavari District Administration</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <a
              href="tel:1077"
              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              title="Disaster Helpline 1077"
            >
              <ShieldAlert className="w-4 h-4 text-red-700 dark:text-red-400" />
              {!iconicMode && <span>Disaster:</span>}
              <strong className="text-red-700 dark:text-red-400 font-bold font-mono">1077</strong>
            </a>
            <a
              href="tel:112"
              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              title="Police 112"
            >
              <Shield className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              {!iconicMode && <span>Police:</span>}
              <strong className="text-blue-700 dark:text-blue-400 font-bold font-mono">112</strong>
            </a>
            <a
              href="tel:108"
              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              title="Ambulance 108"
            >
              <HeartPulse className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              {!iconicMode && <span>Ambulance:</span>}
              <strong className="text-emerald-700 dark:text-emerald-400 font-bold font-mono">108</strong>
            </a>
            <a
              href="tel:1091"
              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              title="Women Helpline 1091"
            >
              <PhoneCall className="w-4 h-4 text-purple-700 dark:text-purple-400" />
              {!iconicMode && <span>Women Helpline:</span>}
              <strong className="text-purple-700 dark:text-purple-400 font-bold font-mono">1091</strong>
            </a>
          </div>
        </div>
        {!iconicMode && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 pt-3 border-t border-slate-200 dark:border-slate-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 gap-2 text-center">
            <p>© 2026-2027 Pushkar Sahayak Portal · Conforms to GIGW & WCAG 2.1 AA Standards</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openHelpCenter('policies')}
                className="hover:underline hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer"
              >
                Terms of Service
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => openHelpCenter('policies')}
                className="hover:underline hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => openHelpCenter('policies')}
                className="hover:underline hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer"
              >
                Hyperlink Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => openHelpCenter('feedback')}
                className="font-semibold text-orange-700 dark:text-orange-400 hover:underline cursor-pointer"
              >
                Help, FAQ & Feedback
              </button>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDFBF7] text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-lg space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900">Portal Recovery Mode</h1>
                <p className="text-xs text-slate-600">
                  A screen update failed cleanly without losing saved passes or offline maps.
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 font-mono break-words bg-slate-50 p-3 rounded-xl border border-slate-200">
              {this.state.errorMessage}
            </p>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Reload Safety Portal
              </button>
              <a
                href="tel:1077"
                className="min-h-[44px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4" />
                <span>1077</span>
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <PushkarProvider>
        <MainLayout />
      </PushkarProvider>
    </AppErrorBoundary>
  );
}
