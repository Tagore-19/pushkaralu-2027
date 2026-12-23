import React, { useState, useMemo, useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { GhatSector } from '../types';
import {
  buildOfflineMapPackage,
  saveOfflineMapPackage,
  loadOfflineMapPackage,
  clearOfflineMapPackage,
  generateOfflineSvgMarkup,
  generateOfflinePocketHtml,
  triggerFileDownload,
  OfflineMapPackage,
} from '../lib/offlineMapCache';
import { getLocalizedGhatName, getLocalizedText } from '../lib/translations';
import { DEFAULT_DAILY_RITUALS } from '../lib/dailyRituals';
import {
  getAllLocalRitualRecords,
  resolveAndCacheJournalMapMarkers,
  ResolvedJournalMapMarker,
} from '../lib/offlineProfileSync';
import {
  Navigation,
  AlertTriangle,
  ArrowRight,
  Zap,
  Info,
  Activity,
  ShieldCheck,
  Bus,
  MapPin,
  LocateFixed,
  Navigation2,
  X,
  Download,
  WifiOff,
  CheckCircle2,
  FileDown,
  Trash2,
  PhoneCall,
  RefreshCw,
  HardDrive,
  BookOpen,
} from 'lucide-react';
import { HeatmapLegend } from './HeatmapLegend';

export const GhatMap: React.FC = () => {
  const {
    ghats,
    selectedGhat,
    setSelectedGhat,
    setActiveRouteGhat,
    setShowBookingModal,
    event,
    simulateSurgeScenario,
    language,
    shuttles,
    shuttleStops,
    selectedShuttle,
    setSelectedShuttle,
    selectedShuttleStop,
    setSelectedShuttleStop,
    findNearestShuttleStop,
    dailyRitualRecord,
  } = usePushkar();

  const [hoveredGhat, setHoveredGhat] = useState<GhatSector | null>(null);
  const [showJournalMarkers, setShowJournalMarkers] = useState<boolean>(true);
  const [selectedJournalMarker, setSelectedJournalMarker] =
    useState<ResolvedJournalMapMarker | null>(null);

  // Crowd Pulse Heatmap Overlay States
  const [crowdPulseActive, setCrowdPulseActive] = useState<boolean>(true);
  const [pulseFilter, setPulseFilter] = useState<'all' | 'calm_only' | 'high_only'>('all');
  const [showHeatmapLegend, setShowHeatmapLegend] = useState<boolean>(true);

  // Real-time Transport Shuttle Tracker States
  const [showShuttleTracker, setShowShuttleTracker] = useState<boolean>(true);
  const [shuttleFilter, setShuttleFilter] = useState<'all' | 'seats_available' | 'boarding_now'>('all');

  // Offline Map & Connectivity States
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlinePkg, setOfflinePkg] = useState<OfflineMapPackage | null>(() =>
    loadOfflineMapPackage(event)
  );
  const [isDownloadingOffline, setIsDownloadingOffline] = useState<boolean>(false);
  const [showOfflinePanel, setShowOfflinePanel] = useState<boolean>(false);
  const [offlineViewMode, setOfflineViewMode] = useState<boolean>(false);
  const [offlineStatusNotice, setOfflineStatusNotice] = useState<string | null>(null);

  // Listen to browser online/offline transitions
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setOfflineViewMode(true);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Reload cached offline package when active festival event changes
  useEffect(() => {
    setOfflinePkg(loadOfflineMapPackage(event));
  }, [event]);

  const isUsingOfflineData = !isOnline || offlineViewMode;

  const displayGhats = useMemo(() => {
    if (isUsingOfflineData && offlinePkg && offlinePkg.ghats.length > 0) {
      return offlinePkg.ghats;
    }
    return ghats;
  }, [isUsingOfflineData, offlinePkg, ghats]);

  const displayShuttleStops = useMemo(() => {
    if (isUsingOfflineData && offlinePkg && offlinePkg.shuttleStops.length > 0) {
      return offlinePkg.shuttleStops;
    }
    return shuttleStops;
  }, [isUsingOfflineData, offlinePkg, shuttleStops]);

  // Resolve and offline-cache coordinates for all Ritual Journal entries on the active GhatMap
  const journalMapMarkers = useMemo(() => {
    const allRecords = getAllLocalRitualRecords();
    if (dailyRitualRecord?.dateKey) {
      allRecords[dailyRitualRecord.dateKey] = dailyRitualRecord;
    }
    return resolveAndCacheJournalMapMarkers(allRecords, displayGhats, event);
  }, [dailyRitualRecord, displayGhats, event]);

  const ritualTitleLookup = useMemo(() => {
    const map = new Map<string, string>();
    [...DEFAULT_DAILY_RITUALS, ...(dailyRitualRecord?.customRituals || [])].forEach((r) => {
      map.set(r.id, getLocalizedText(r.title, language));
    });
    return map;
  }, [dailyRitualRecord?.customRituals, language]);

  const fallbackOfflinePkg = useMemo(
    () => buildOfflineMapPackage(event, ghats, shuttleStops, language),
    [event, ghats, shuttleStops, language]
  );

  const activeOfflineData = offlinePkg || fallbackOfflinePkg;

  const handleDownloadOfflineMap = async () => {
    setIsDownloadingOffline(true);
    try {
      const pkg = buildOfflineMapPackage(event, ghats, shuttleStops, language);
      const result = await saveOfflineMapPackage(pkg);
      setOfflinePkg(result.packageData);
      setShowOfflinePanel(true);
      setOfflineStatusNotice(
        `Saved ${result.sizeKb} KB to offline storage (${
          result.cachedInCacheApi ? 'Cache API + LocalStorage' : 'LocalStorage'
        })`
      );
      setTimeout(() => setOfflineStatusNotice(null), 5000);
    } finally {
      setIsDownloadingOffline(false);
    }
  };

  const handleClearOfflineCache = async () => {
    await clearOfflineMapPackage(event);
    setOfflinePkg(null);
    setOfflineViewMode(false);
    setOfflineStatusNotice('Offline map cache cleared.');
    setTimeout(() => setOfflineStatusNotice(null), 4000);
  };

  const handleExportHtmlMap = async () => {
    let pkg = offlinePkg;
    if (!pkg) {
      const saved = await saveOfflineMapPackage(fallbackOfflinePkg);
      pkg = saved.packageData;
      setOfflinePkg(pkg);
    }
    const html = generateOfflinePocketHtml(pkg);
    triggerFileDownload(
      html,
      `pushkar-offline-map-${pkg.event}.html`,
      'text/html;charset=utf-8'
    );
  };

  const handleExportSvgMap = async () => {
    let pkg = offlinePkg;
    if (!pkg) {
      const saved = await saveOfflineMapPackage(fallbackOfflinePkg);
      pkg = saved.packageData;
      setOfflinePkg(pkg);
    }
    const svg = generateOfflineSvgMarkup(pkg);
    triggerFileDownload(
      svg,
      `pushkar-offline-vector-${pkg.event}.svg`,
      'image/svg+xml;charset=utf-8'
    );
  };

  // Handle Find Nearest Free Transport Point
  const handleFindNearestShuttle = () => {
    const targetId = selectedGhat ? selectedGhat.id : 'pushkar-ghat';
    const nearest = findNearestShuttleStop(targetId);
    setSelectedShuttleStop(nearest);
    setSelectedShuttle(null);
  };

  // Filtered Shuttles
  const filteredShuttles = useMemo(() => {
    if (shuttleFilter === 'seats_available') {
      return shuttles.filter((s) => s.availableSeats >= 15);
    }
    if (shuttleFilter === 'boarding_now') {
      return shuttles.filter((s) => s.status === 'boarding');
    }
    return shuttles;
  }, [shuttles, shuttleFilter]);

  // Identify overcrowded ghats (status === 'surge_critical' or density >= 3.8)
  const overcrowdedGhats = useMemo(() => {
    return ghats.filter((g) => g.status === 'surge_critical' || g.density >= 3.8);
  }, [ghats]);

  // Identify recommended less congested alternatives
  const recommendedAlternatives = useMemo(() => {
    return ghats
      .filter((g) => g.status === 'nominal' || g.status === 'moderate')
      .sort((a, b) => a.density - b.density);
  }, [ghats]);

  // Categorize ghats into 4 density tiers for the Crowd Pulse Heatmap
  const calmGhats = useMemo(() => ghats.filter((g) => g.density < 2.0), [ghats]);
  const moderateGhats = useMemo(
    () => ghats.filter((g) => g.density >= 2.0 && g.density < 3.0),
    [ghats]
  );
  const congestedGhats = useMemo(
    () => ghats.filter((g) => g.density >= 3.0 && g.density < 4.0),
    [ghats]
  );
  const criticalGhats = useMemo(
    () => ghats.filter((g) => g.status === 'surge_critical' || g.density >= 4.0),
    [ghats]
  );

  // Identify absolute calmest ghat for 1-click guidance
  const calmestGhat = useMemo(() => {
    return [...ghats].sort((a, b) => a.density - b.density)[0] || ghats[0];
  }, [ghats]);

  const bestAlternative = recommendedAlternatives[0] || null;

  // Multilingual labels for Crowd Pulse
  const langKey = language === 'te' ? 'te' : language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';
  const t = {
    crowdPulse: {
      en: 'Crowd Pulse Heatmap',
      te: 'క్రౌడ్ పల్స్ హీట్‌మ్యాప్',
      hi: 'क्राउड पल्स हीटमैप',
      mr: 'क्राउड पल्स हीटमॅप',
    }[langKey],
    liveTelemetry: {
      en: 'Live Optical Density Heatmap · Green = Safe Dip, Red = Critical Surge',
      te: 'లైవ్ ఆప్టికల్ సాంద్రత హీట్‌మ్యాప్ · ఆకుపచ్చ = సురక్షిత స్నానం, ఎరుపు = అధిక రద్దీ',
      hi: 'लाइव ऑप्टिकल घनत्व हीटमैप · हरा = सुरक्षित स्नान, लाल = अत्यधिक भीड़',
      mr: 'थेट ऑप्टिकल घनता हीटमॅप · हिरवा = सुरक्षित स्नान, लाल = अति गर्दी',
    }[langKey],
    allZones: {
      en: 'All Heat Zones (Green → Red)',
      te: 'మొత్తం జోన్లు (ఆకుపచ్చ → ఎరుపు)',
      hi: 'सभी हीट ज़ोन (हरा → लाल)',
      mr: 'सर्व हीट झोन (हिरवा → लाल)',
    }[langKey],
    calmSpotlight: {
      en: 'Calm Bathing Spotlight (<2 ppl/m²)',
      te: 'సురక్షిత ఘాట్ల స్పాట్‌లైట్ (<2 ppl/m²)',
      hi: 'सुरक्षित घाट स्पॉटलाइट (<2 ppl/m²)',
      mr: 'शांत घाट स्पॉटलाइट (<२ व्यक्ती/चौ.मी.)',
    }[langKey],
    dangerSpotlight: {
      en: 'Congestion Alerts (>3.5 ppl/m²)',
      te: 'రద్దీ హెచ్చరికలు (>3.5 ppl/m²)',
      hi: 'भीड़भाड़ चेतावनी (>3.5 ppl/m²)',
      mr: 'गर्दी इशारे (>३.५ व्यक्ती/चौ.मी.)',
    }[langKey],
    routeToCalmest: {
      en: 'Navigate to Calmest Ghat',
      te: 'అత్యంత సురక్షితమైన ఘాట్‌కి మార్గం',
      hi: 'सबसे शांत घाट का मार्ग',
      mr: 'सर्वात शांत घाटाचा मार्ग',
    }[langKey],
    downloadOfflineMap: {
      en: 'Download Offline Map',
      te: 'ఆఫ్‌లైన్ మ్యాప్ డౌన్‌లోడ్',
      hi: 'ऑफ़लाइन मैप डाउनलोड करें',
      mr: 'ऑफलाइन नकाशा डाउनलोड करा',
    }[langKey],
    offlineMapReady: {
      en: 'Offline Map Ready',
      te: 'ఆఫ్‌లైన్ మ్యాప్ సిద్ధం',
      hi: 'ऑफ़लाइन मैप तैयार',
      mr: 'ऑफलाइन नकाशा सज्ज',
    }[langKey],
    savingOffline: {
      en: 'Saving Map...',
      te: 'సేవ్ అవుతోంది...',
      hi: 'सहेजा जा रहा है...',
      mr: 'जतन होत आहे...',
    }[langKey],
    offlineModeActive: {
      en: 'OFFLINE MAP MODE — Cached Essential Locations & Safe Walking Corridors',
      te: 'ఆఫ్‌లైన్ మ్యాప్ మోడ్ — సేవ్ చేసిన ముఖ్య ప్రదేశాలు & సురక్షిత నడక దారులు',
      hi: 'ऑफ़लाइन मैप मोड — सुरक्षित स्थान व पैदल मार्ग उपलब्ध',
      mr: 'ऑफलाइन नकाशा मोड — जतन केलेली ठिकाणे व सुरक्षित पायी मार्ग',
    }[langKey],
    previewOfflineMap: {
      en: 'View Offline Map',
      te: 'ఆఫ్‌లైన్ మ్యాప్ చూడండి',
      hi: 'ऑफ़लाइन मैप देखें',
      mr: 'ऑफलाइन नकाशा पहा',
    }[langKey],
    exitOfflinePreview: {
      en: 'Exit Offline View',
      te: 'లైవ్ వ్యూకు తిరిగి వెళ్ళండి',
      hi: 'लाइव मैप पर लौटें',
      mr: 'लाइव्ह नकाशावर परत या',
    }[langKey],
    offlineRoutesTitle: {
      en: 'Cached Safe Pedestrian Corridors',
      te: 'సేవ్ చేసిన సురక్షిత నడక మార్గాలు',
      hi: 'सहेजे गए सुरक्षित पैदल मार्ग',
      mr: 'जतन केलेले सुरक्षित पायी मार्ग',
    }[langKey],
    essentialPostsTitle: {
      en: 'Essential Relief & Emergency Posts',
      te: 'ముఖ్య వైద్య, పోలీస్ & సహాయ కేంద్రాలు',
      hi: 'प्रमुख चिकित्सा व आपातकालीन केंद्र',
      mr: 'मुख्य वैद्यकीय व मदत केंद्रे',
    }[langKey],
    exportPocketHtml: {
      en: 'Save Pocket Guide (.HTML)',
      te: 'పాకెట్ మ్యాప్ సేవ్ (.HTML)',
      hi: 'पॉकेट गाइड सहेजें (.HTML)',
      mr: 'पॉकेट नकाशा (.HTML)',
    }[langKey],
    exportVectorSvg: {
      en: 'Save Vector Map (.SVG)',
      te: 'వెక్టర్ మ్యాప్ సేవ్ (.SVG)',
      hi: 'वेक्टर मैप सहेजें (.SVG)',
      mr: 'व्हेक्टर नकाशा (.SVG)',
    }[langKey],
    clearOfflineCache: {
      en: 'Clear Cache',
      te: 'కాష్ తొలగించు',
      hi: 'कैश हटाएं',
      mr: 'कॅश साफ करा',
    }[langKey],
    emergencyHelplines: {
      en: '24/7 Offline Emergency Numbers',
      te: '24/7 అత్యవసర హెల్ప్‌లైన్ నంబర్లు',
      hi: '24/7 आपातकालीन नंबर',
      mr: '24/7 आपत्कालीन क्रमांक',
    }[langKey],
  };

  const getStatusColor = (status: GhatSector['status']) => {
    switch (status) {
      case 'surge_critical':
        return '#DC2626'; // Red
      case 'congested':
        return '#EA580C'; // Orange
      case 'moderate':
        return '#D97706'; // Amber
      case 'nominal':
      default:
        return '#16A34A'; // Green
    }
  };

  const getStatusLabel = (status: GhatSector['status']) => {
    switch (status) {
      case 'surge_critical':
        return 'Surge Critical (>4 ppl/m²)';
      case 'congested':
        return 'Congested (3-4 ppl/m²)';
      case 'moderate':
        return 'Moderate (2-3 ppl/m²)';
      case 'nominal':
      default:
        return 'Nominal Flow (<2 ppl/m²)';
    }
  };

  const handleInstantRedirection = (alternative: GhatSector) => {
    setSelectedGhat(alternative);
    setActiveRouteGhat(alternative);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl mb-6">
      {/* Map Header & Legend */}
      <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-white">
              {event === 'godavari'
                ? 'Akhanda Godavari Ghat Embankment & Inflow Map'
                : 'Triveni Sangam River Confluence & Pontoon Network'}
            </h2>
            {overcrowdedGhats.length > 0 && (
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600/20 text-red-400 border border-red-500/40 animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                <span>{overcrowdedGhats.length} Over-Crowded Ghat Alert</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time optical density meters. Overcrowded sectors emit a pulsing red glow with instant safe redirection.
          </p>
        </div>

        {/* Legend & Simulation Controls */}
        <div className="flex items-center gap-3 text-xs text-slate-300">
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Nominal</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Moderate</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span>Congested</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse ring-2 ring-red-500/50" />
              <span className="font-semibold text-red-400">Over-Crowded Surge</span>
            </div>
          </div>

          {/* Quick surge toggle for testing visualization */}
          <button
            type="button"
            onClick={() =>
              simulateSurgeScenario(
                overcrowdedGhats.length > 0 ? 'reset_nominal' : 'kotilingala_surge'
              )
            }
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow whitespace-nowrap shrink-0 ${
              overcrowdedGhats.length > 0
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                : 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
            }`}
            title="Simulate sudden crowd rush to test red glow alert and redirection"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{overcrowdedGhats.length > 0 ? 'Reset Flow' : 'Simulate Surge'}</span>
          </button>

          {/* Download / Manage Offline Map Button */}
          <button
            type="button"
            onClick={() => {
              if (offlinePkg) {
                setShowOfflinePanel((prev) => !prev);
              } else {
                handleDownloadOfflineMap();
              }
            }}
            disabled={isDownloadingOffline}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow whitespace-nowrap shrink-0 border ${
              offlinePkg
                ? 'bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border-emerald-600'
                : 'bg-orange-600 hover:bg-orange-500 text-white border-orange-500'
            }`}
            title="Cache Ghat locations, safe pedestrian corridors, shuttle bays & emergency camps for offline use"
          >
            {isDownloadingOffline ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : offlinePkg ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isDownloadingOffline
                ? t.savingOffline
                : offlinePkg
                ? `${t.offlineMapReady} (${Math.max(1, Math.round(offlinePkg.sizeBytes / 1024))} KB)`
                : t.downloadOfflineMap}
            </span>
          </button>
        </div>
      </div>

      {/* OFFLINE MAP VAULT & DOWNLOAD CONTROLS PANEL */}
      {(showOfflinePanel || !isOnline) && (
        <div className="p-4 bg-slate-950 border-b border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                  offlinePkg
                    ? 'bg-emerald-950 border-emerald-700 text-emerald-400'
                    : 'bg-amber-950 border-amber-700 text-amber-400'
                }`}
              >
                {!isOnline ? (
                  <WifiOff className="w-4 h-4" />
                ) : (
                  <HardDrive className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    {offlinePkg ? t.offlineMapReady : t.downloadOfflineMap}
                  </h3>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                      isOnline
                        ? 'bg-slate-900 text-emerald-300 border-emerald-800'
                        : 'bg-amber-950 text-amber-300 border-amber-700'
                    }`}
                  >
                    {isOnline ? 'Network: Online' : 'Network: Offline'}
                  </span>
                  {offlinePkg && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {Math.max(1, Math.round(offlinePkg.sizeBytes / 1024))} KB ·{' '}
                      {new Date(offlinePkg.savedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Includes {activeOfflineData.ghats.length} Ghats,{' '}
                  {activeOfflineData.corridors.length} Safe Walking Corridors,{' '}
                  {activeOfflineData.shuttleStops.length} Shuttle Bays, and{' '}
                  {activeOfflineData.emergencyPosts.length} 108 Medical &amp; Police Relief Posts.
                </p>
                {offlineStatusNotice && (
                  <p className="text-[11px] text-emerald-400 font-semibold mt-1">
                    {offlineStatusNotice}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadOfflineMap}
                disabled={isDownloadingOffline}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-orange-400 ${
                    isDownloadingOffline ? 'animate-spin' : ''
                  }`}
                />
                <span>{offlinePkg ? 'Update Offline Cache' : 'Cache Now'}</span>
              </button>

              <button
                type="button"
                onClick={() => setOfflineViewMode((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
                  offlineViewMode
                    ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-blue-700 hover:bg-blue-600 text-white border-blue-500'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>
                  {offlineViewMode ? t.exitOfflinePreview : t.previewOfflineMap}
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportHtmlMap}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Download standalone HTML pocket guide with map, walking steps & toll-free numbers"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>{t.exportPocketHtml}</span>
              </button>

              <button
                type="button"
                onClick={handleExportSvgMap}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Download vector map image for offline viewing"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>{t.exportVectorSvg}</span>
              </button>

              {offlinePkg && (
                <button
                  type="button"
                  onClick={handleClearOfflineCache}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-red-950/60 text-slate-400 hover:text-red-300 border border-slate-800 hover:border-red-800 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="Remove cached offline map from browser storage"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.clearOfflineCache}</span>
                </button>
              )}

              {isOnline && (
                <button
                  type="button"
                  onClick={() => setShowOfflinePanel(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  aria-label="Close offline map panel"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OVER-CROWDED INSTANT REDIRECTION BANNER STRIP */}
      {overcrowdedGhats.length > 0 && bestAlternative && (
        <div className="p-3 bg-red-950/70 border-b border-red-800/80 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-3 animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center shrink-0 shadow-lg shadow-red-600/50">
              <AlertTriangle className="w-4 h-4 text-white animate-bounce" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-red-200">
                  Critical Congestion Detected:
                </span>
                <span className="text-xs font-bold text-white underline">
                  {overcrowdedGhats.map((g) => g.name).join(', ')}
                </span>
                <span className="text-[11px] font-mono text-red-300">
                  ({overcrowdedGhats[0]?.density} ppl/m² · {overcrowdedGhats[0]?.waitTimeMins}m wait)
                </span>
              </div>
              <p className="text-[11px] text-red-100">
                Holding pen compression risk. Spiritual merit is identical at all consecrated ghats.
              </p>
            </div>
          </div>

          {/* Instant Redirection Action Pill */}
          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end">
            <div className="text-right hidden lg:block">
              <span className="text-[11px] text-emerald-300 block font-semibold">
                Suggested Alternative:
              </span>
              <span className="text-xs font-bold text-white">
                {bestAlternative.name} ({bestAlternative.density} ppl/m² · {bestAlternative.waitTimeMins}m wait)
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleInstantRedirection(bestAlternative)}
              className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-black rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 cursor-pointer w-full md:w-auto"
            >
              <span>Instant Redirect to {bestAlternative.name.split('(')[0].trim()}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* CROWD PULSE OVERLAY CONTROLLER BAR */}
      <div className="p-3 sm:p-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Main Heatmap Toggle Button */}
          <button
            type="button"
            onClick={() => setCrowdPulseActive(!crowdPulseActive)}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-2 transition-all cursor-pointer ${
              crowdPulseActive
                ? 'bg-emerald-700 text-white border border-emerald-500 shadow-md'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Toggle real-time color-coded crowd density heatmap overlay"
          >
            <Activity className={`w-4 h-4 ${crowdPulseActive ? 'animate-pulse text-emerald-300' : 'text-slate-400'}`} />
            <span>
              {t.crowdPulse}:{' '}
              <span className={crowdPulseActive ? 'text-emerald-200' : 'text-slate-400'}>
                {crowdPulseActive ? 'ON' : 'OFF'}
              </span>
            </span>
          </button>

          {/* Crowd Pulse Filter Chips (When Active) */}
          {crowdPulseActive && (
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setPulseFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  pulseFilter === 'all'
                    ? 'bg-slate-800 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.allZones}
              </button>
              <button
                type="button"
                onClick={() => setPulseFilter('calm_only')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  pulseFilter === 'calm_only'
                    ? 'bg-emerald-900 text-emerald-200 font-bold border border-emerald-700'
                    : 'text-emerald-400 hover:text-emerald-300'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{t.calmSpotlight}</span>
              </button>
              <button
                type="button"
                onClick={() => setPulseFilter('high_only')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  pulseFilter === 'high_only'
                    ? 'bg-red-950 text-red-200 font-bold border border-red-800'
                    : 'text-red-400 hover:text-red-300'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span>{t.dangerSpotlight}</span>
              </button>
            </div>
          )}

          {crowdPulseActive && (
            <button
              type="button"
              onClick={() => setShowHeatmapLegend(!showHeatmapLegend)}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                showHeatmapLegend
                  ? 'bg-slate-800 text-white border border-slate-600 shadow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
              }`}
              title="Toggle Density Heatmap Legend Overlay"
            >
              <Info className="w-3.5 h-3.5 text-blue-400" />
              <span>Legend: {showHeatmapLegend ? 'ON' : 'OFF'}</span>
            </button>
          )}
        </div>

        {/* 1-Click Navigate to Calmest Ghat Action */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleInstantRedirection(calmestGhat)}
            className="min-h-[36px] px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-md"
            title={`Direct route to ${calmestGhat.name} (${calmestGhat.density} ppl/m² · ${calmestGhat.waitTimeMins}m wait)`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              {t.routeToCalmest}:{' '}
              <strong className="underline text-emerald-100">{calmestGhat.name.split('(')[0].trim()}</strong>{' '}
              <span className="text-emerald-200 font-mono">({calmestGhat.density} ppl/m² · {calmestGhat.waitTimeMins}m)</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* REAL-TIME TRANSPORT SHUTTLE TRACKER CONTROLLER STRIP */}
      <div className="px-3 sm:px-4 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Main Shuttle Tracker Toggle */}
          <button
            type="button"
            onClick={() => setShowShuttleTracker(!showShuttleTracker)}
            className={`min-h-[34px] px-3 py-1.5 rounded-lg font-bold flex items-center gap-2 transition-all cursor-pointer ${
              showShuttleTracker
                ? 'bg-blue-600 text-white border border-blue-400 shadow-md'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
            }`}
            title="Toggle live location of free government electric shuttle buses"
          >
            <Bus className={`w-4 h-4 ${showShuttleTracker ? 'animate-pulse text-blue-200' : 'text-slate-400'}`} />
            <span>
              Free Shuttle Tracker:{' '}
              <span className={showShuttleTracker ? 'text-blue-100 font-black' : 'text-slate-400'}>
                {showShuttleTracker ? 'LIVE ON' : 'OFF'}
              </span>
            </span>
          </button>

          {/* Quick Shuttle Filter Chips */}
          {showShuttleTracker && (
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setShuttleFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  shuttleFilter === 'all'
                    ? 'bg-blue-700 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All Buses ({shuttles.length})
              </button>
              <button
                type="button"
                onClick={() => setShuttleFilter('seats_available')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  shuttleFilter === 'seats_available'
                    ? 'bg-emerald-900 text-emerald-200 font-bold border border-emerald-700'
                    : 'text-emerald-400 hover:text-emerald-300'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Seats Free (&gt;15)</span>
              </button>
              <button
                type="button"
                onClick={() => setShuttleFilter('boarding_now')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  shuttleFilter === 'boarding_now'
                    ? 'bg-amber-950 text-amber-200 font-bold border border-amber-800'
                    : 'text-amber-400 hover:text-amber-300'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                <span>Boarding Now</span>
              </button>
            </div>
          )}
        </div>

        {/* 1-Click Nearest Transport Point & Journal Markers Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJournalMarkers((prev) => !prev)}
            className={`min-h-[34px] px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5 cursor-pointer border ${
              showJournalMarkers
                ? 'bg-indigo-700 hover:bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
            title="Show or hide small visual pins for Ritual Journal entries (with offline coordinate cache)"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>
              Journal Pins ({journalMapMarkers.length})
            </span>
          </button>

          <button
            type="button"
            onClick={handleFindNearestShuttle}
            className="min-h-[34px] px-3.5 py-1.5 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
            title="Locate closest free government shuttle boarding stop from current ghat"
          >
            <LocateFixed className="w-4 h-4 text-blue-200" />
            <span>Find Nearest Shuttle Stop</span>
          </button>
        </div>
      </div>

      {/* SVG Canvas Map Area */}
      <div className="relative w-full aspect-[16/9] min-h-[380px] sm:min-h-[460px] bg-slate-950 overflow-hidden select-none">
        {isUsingOfflineData && (
          <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-xl z-20 px-3.5 py-2 rounded-xl bg-amber-950/95 border border-amber-500/70 text-amber-100 text-xs flex flex-wrap items-center justify-between gap-2 shadow-xl">
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold tracking-tight truncate">
                {t.offlineModeActive}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!offlinePkg && (
                <button
                  type="button"
                  onClick={handleDownloadOfflineMap}
                  className="px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-500 text-white font-bold text-[11px] cursor-pointer"
                >
                  Save Snapshot
                </button>
              )}
              {isOnline && offlineViewMode && (
                <button
                  type="button"
                  onClick={() => setOfflineViewMode(false)}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-bold text-[11px] cursor-pointer"
                >
                  {t.exitOfflinePreview}
                </button>
              )}
            </div>
          </div>
        )}
        <svg
          viewBox="0 0 1000 600"
          className="w-full h-full object-cover"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>

            {/* Pattern for sand & road grid */}
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="1" />
            </pattern>

            {/* Pulsing Red Glow Filter for Over-Crowded Ghats */}
            <filter id="intense-red-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="12" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Emerald Safe Glow for Recommended Alternatives */}
            <filter id="emerald-safe-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="8" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Arrow marker for redirection routes */}
            <marker
              id="redirection-arrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#10b981" />
            </marker>
          </defs>

          {/* Background Land */}
          <rect width="1000" height="600" fill="#0f172a" />
          <rect width="1000" height="600" fill="url(#grid)" />

          {event === 'godavari' ? (
            /* GODAVARI RIVER & RAJAHMUNDRY RIVERFRONT PATHS */
            <>
              {/* Grand River Godavari Waterway Curve */}
              <path
                d="M 120,0 C 220,120 280,260 380,360 C 500,480 680,540 880,600 L 1000,600 L 1000,0 Z"
                fill="#075985"
              />

              {/* Water flow current lines with animation */}
              <path
                d="M 200,60 C 270,160 340,280 440,380 C 560,490 730,550 920,600"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="8 8"
                strokeOpacity="0.4"
              />
              <path
                d="M 280,20 C 340,120 400,240 500,340 C 620,450 780,510 960,560"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="1.5"
                strokeDasharray="12 12"
                strokeOpacity="0.3"
              />

              {/* Iconic Godavari Arch Bridge & Havelock Pier representation */}
              <g opacity="0.6">
                <line x1="80" y1="90" x2="420" y2="40" stroke="#94a3b8" strokeWidth="4" />
                <path
                  d="M 80,90 Q 165,65 250,65 Q 335,45 420,40"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />
                <text x="210" y="48" fill="#94a3b8" fontSize="11" fontFamily="sans-serif" textAnchor="middle">
                  Historic Godavari Bridge & Havelock Pier
                </text>
              </g>

              {/* Embankment Bund Walkway (Green safe dispersal line) */}
              <path
                d="M 60,60 Q 180,210 280,310 Q 400,430 650,560"
                fill="none"
                stroke="#10b981"
                strokeWidth="3.5"
                strokeDasharray="6 4"
                strokeOpacity="0.8"
              />

              {/* Inflow routes from Railway Station & Municipal Stadium */}
              <g stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 3" opacity="0.6">
                <line x1="10" y1="200" x2="160" y2="280" />
                <line x1="10" y1="360" x2="260" y2="390" />
              </g>

              <text x="70" y="270" fill="#f59e0b" fontSize="10" fontFamily="sans-serif">
                One-Way Inflow via Stadium
              </text>
              <text x="110" y="410" fill="#10b981" fontSize="10" fontFamily="sans-serif">
                Arterial Safe Exit Corridor
              </text>

              {/* Water Label */}
              <text
                x="650"
                y="260"
                fill="#38bdf8"
                fontSize="22"
                fontWeight="bold"
                fontFamily="Outfit, sans-serif"
                opacity="0.35"
                letterSpacing="4"
              >
                AKHANDA GODAVARI RIVER
              </text>
            </>
          ) : (
            /* MAHA KUMBH TRIVENI SANGAM */
            <>
              {/* Ganga River (Northern Branch) */}
              <path
                d="M 0,140 C 260,180 440,240 580,320 L 1000,420 L 1000,0 L 0,0 Z"
                fill="#075985"
              />
              {/* Yamuna River (Southern Branch meeting at Sangam) */}
              <path
                d="M 0,480 C 260,440 440,380 580,320 L 1000,420 L 1000,600 L 0,600 Z"
                fill="#075985"
              />

              {/* Pontoon Bridges */}
              <line x1="420" y1="200" x2="440" y2="440" stroke="#f59e0b" strokeWidth="3" strokeDasharray="6 3" />
              <line x1="560" y1="260" x2="580" y2="400" stroke="#f59e0b" strokeWidth="3" strokeDasharray="6 3" />

              <text x="490" y="220" fill="#f59e0b" fontSize="11" fontFamily="sans-serif">
                Pontoon Bridge #2 (One-Way)
              </text>
              <text x="590" y="430" fill="#10b981" fontSize="11" fontFamily="sans-serif">
                Pontoon Bridge #3 (Exit)
              </text>

              <text
                x="700"
                y="340"
                fill="#e0f2fe"
                fontSize="20"
                fontWeight="bold"
                fontFamily="Outfit, sans-serif"
                opacity="0.4"
                letterSpacing="3"
              >
                TRIVENI SANGAM CONFLUENCE
              </text>
            </>
          )}

          {/* DYNAMIC REDIRECTION ARCS (Drawn from Over-Crowded Ghat to Best Alternative) */}
          {overcrowdedGhats.map((cg) => {
            if (!bestAlternative || cg.id === bestAlternative.id) return null;
            const cx1 = (cg.coordinates.x / 100) * 1000;
            const cy1 = (cg.coordinates.y / 100) * 600;
            const cx2 = (bestAlternative.coordinates.x / 100) * 1000;
            const cy2 = (bestAlternative.coordinates.y / 100) * 600;

            const midX = (cx1 + cx2) / 2 - 40;
            const midY = (cy1 + cy2) / 2 - 30;

            return (
              <g key={`redir-arc-${cg.id}-${bestAlternative.id}`}>
                {/* Glowing Green Redirection Vector Path */}
                <path
                  d={`M ${cx1},${cy1} Q ${midX},${midY} ${cx2},${cy2}`}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3.5"
                  strokeDasharray="8 6"
                  markerEnd="url(#redirection-arrow)"
                  className="animate-pulse"
                  opacity="0.9"
                />

                {/* Floating Safe Redirection Pill on Arc */}
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x="-80"
                    y="-12"
                    width="160"
                    height="22"
                    rx="11"
                    fill="#022c22"
                    stroke="#10b981"
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="3"
                    fill="#34d399"
                    fontSize="9.5"
                    fontWeight="bold"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    textAnchor="middle"
                  >
                    Recommended Safe Detour
                  </text>
                </g>
              </g>
            );
          })}

          {/* CROWD PULSE REAL-TIME HEATMAP OVERLAY (Color-coded Green -> Red) */}
          {crowdPulseActive && (
            <g id="crowd-pulse-heatmap-layer">
              {/* 1. INTER-GHAT ARTERIAL CORRIDOR FLOW BANDS */}
              {event === 'godavari' ? (
                <g id="godavari-heat-corridors" opacity="0.85">
                  {/* VIP Ghat (220, 132) -> Kotilingala (300, 210) */}
                  <line
                    x1={220}
                    y1={132}
                    x2={300}
                    y2={210}
                    stroke="#ea580c"
                    strokeWidth="6"
                    strokeDasharray="6 4"
                    strokeOpacity="0.75"
                  />
                  {/* Kotilingala (300, 210) -> Pushkar Ghat (420, 288) - Red Critical Bottleneck */}
                  <line
                    x1={300}
                    y1={210}
                    x2={420}
                    y2={288}
                    stroke="#dc2626"
                    strokeWidth="8"
                    strokeDasharray="8 4"
                    strokeOpacity="0.85"
                  />
                  {/* Pushkar Ghat (420, 288) -> Markandeya Ghat (500, 330) */}
                  <line
                    x1={420}
                    y1={288}
                    x2={500}
                    y2={330}
                    stroke="#d97706"
                    strokeWidth="6"
                    strokeDasharray="5 3"
                    strokeOpacity="0.8"
                  />
                  {/* Markandeya Ghat (500, 330) -> Saraswati Ghat (620, 384) - Solid Green Safe Corridor */}
                  <line
                    x1={500}
                    y1={330}
                    x2={620}
                    y2={384}
                    stroke="#16a34a"
                    strokeWidth="8"
                    strokeDasharray="10 4"
                    strokeOpacity="0.95"
                  />
                  {/* Safe Calm Dispersal Route Floating Tag */}
                  <g transform="translate(560, 345)">
                    <rect
                      x="-65"
                      y="-11"
                      width="130"
                      height="22"
                      rx="11"
                      fill="#052e16"
                      stroke="#16a34a"
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="4"
                      fill="#4ade80"
                      fontSize="9.5"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="sans-serif"
                    >
                      🟢 Safe Flow Corridor
                    </text>
                  </g>
                </g>
              ) : null}

              {/* 2. CONCENTRIC DENSITY ISOBARS & RADIAL HEATMAP FIELDS FOR EACH GHAT */}
              {ghats.map((ghat) => {
                const cx = (ghat.coordinates.x / 100) * 1000;
                const cy = (ghat.coordinates.y / 100) * 600;
                const d = ghat.density;

                // Color-coded heatmap spectrum:
                // Green: < 2.0 ppl/m² (Calm / Open)
                // Amber: 2.0 - 2.9 ppl/m² (Moderate)
                // Orange: 3.0 - 3.9 ppl/m² (Congested)
                // Red: >= 4.0 ppl/m² (Surge Critical)
                let heatColor = '#16a34a';
                let heatTier: 'calm' | 'moderate' | 'congested' | 'critical' = 'calm';
                let tierTag = 'CALM';
                let radarDuration = '3.5s';

                if (d >= 4.0 || ghat.status === 'surge_critical') {
                  heatColor = '#dc2626';
                  heatTier = 'critical';
                  tierTag = 'SURGE DANGER';
                  radarDuration = '1.3s';
                } else if (d >= 3.0) {
                  heatColor = '#ea580c';
                  heatTier = 'congested';
                  tierTag = 'CONGESTED';
                  radarDuration = '2.2s';
                } else if (d >= 2.0) {
                  heatColor = '#d97706';
                  heatTier = 'moderate';
                  tierTag = 'MODERATE';
                  radarDuration = '2.8s';
                }

                // Filtering: Dim out non-matching zones when a spotlight filter is active
                const isFilteredOut =
                  (pulseFilter === 'calm_only' && heatTier !== 'calm') ||
                  (pulseFilter === 'high_only' && heatTier !== 'critical' && heatTier !== 'congested');

                const fieldOpacity = isFilteredOut ? 0.12 : 1;

                // Density-proportional isobar dimensions
                const rOuter = 65 + Math.min(d * 7, 30);
                const rMid = 44 + Math.min(d * 4, 18);
                const rCore = 25 + Math.min(d * 3, 14);

                return (
                  <g
                    key={`pulse-field-${ghat.id}`}
                    opacity={fieldOpacity}
                    className="transition-opacity duration-300"
                  >
                    {/* Outer Heat Dispersion Isobar (Soft diffusion boundary) */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rOuter}
                      fill={heatColor}
                      fillOpacity="0.12"
                      stroke={heatColor}
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      strokeOpacity="0.45"
                    />

                    {/* Middle Heat Isobar Ring */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rMid}
                      fill={heatColor}
                      fillOpacity="0.22"
                      stroke={heatColor}
                      strokeWidth="1.5"
                      strokeOpacity="0.65"
                    />

                    {/* Core Heat Density Kernel */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rCore}
                      fill={heatColor}
                      fillOpacity="0.38"
                      stroke={heatColor}
                      strokeWidth="2"
                      strokeOpacity="0.85"
                    />

                    {/* Animated Live Radar Wave Ring */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={rMid}
                      fill="none"
                      stroke={heatColor}
                      strokeWidth="2"
                      className="animate-ping"
                      style={{
                        transformOrigin: `${cx}px ${cy}px`,
                        animationDuration: radarDuration,
                      }}
                      opacity="0.45"
                    />

                    {/* Floating Heatmap Category Tag Beside Pin */}
                    <g transform={`translate(${cx + 28}, ${cy - 10})`}>
                      <rect
                        x="0"
                        y="-9"
                        width={heatTier === 'calm' ? 84 : 78}
                        height="18"
                        rx="4"
                        fill={heatColor}
                        fillOpacity="0.95"
                        stroke="#ffffff"
                        strokeWidth="1"
                      />
                      <text
                        x="6"
                        y="4"
                        fill="#ffffff"
                        fontSize="9"
                        fontWeight="800"
                        fontFamily="monospace"
                        letterSpacing="0.5"
                      >
                        {d} ppl/m²
                      </text>
                    </g>

                    {/* Prominent CALM HAVEN Floating Banner for Pilgrims */}
                    {heatTier === 'calm' && (
                      <g
                        transform={`translate(${cx}, ${cy - 50})`}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedGhat(ghat);
                        }}
                      >
                        <rect
                          x="-72"
                          y="-10"
                          width="144"
                          height="20"
                          rx="10"
                          fill="#052e16"
                          stroke="#22c55e"
                          strokeWidth="2"
                        />
                        <text
                          x="0"
                          y="3.5"
                          fill="#4ade80"
                          fontSize="9.5"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                          textAnchor="middle"
                        >
                          🟢 CALM HAVEN ({ghat.waitTimeMins}m wait)
                        </text>
                      </g>
                    )}

                    {/* Prominent CRITICAL SURGE Warning for Pilgrims */}
                    {heatTier === 'critical' && (
                      <g transform={`translate(${cx}, ${cy - 50})`}>
                        <rect
                          x="-78"
                          y="-10"
                          width="156"
                          height="20"
                          rx="10"
                          fill="#450a0a"
                          stroke="#ef4444"
                          strokeWidth="2"
                        />
                        <text
                          x="0"
                          y="3.5"
                          fill="#fca5a5"
                          fontSize="9.5"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                          textAnchor="middle"
                        >
                          🔴 CRUSH RISK · DO NOT ENTER
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* REAL-TIME TRANSPORT SHUTTLE TRACKER SVG OVERLAY */}
          {showShuttleTracker && (
            <g id="shuttle-tracker-layer">
              {/* 1. ARTERIAL ROADWAY CORRIDORS (Connecting Parking & Transit to Ghats) */}
              <g id="shuttle-roadways" opacity="0.85">
                {/* Route 1: Blue - Arts College (260, 396) -> Stadium (180, 270) -> Pushkar (380, 264) */}
                <path
                  d="M 260,396 L 210,330 L 180,270 L 280,264 L 380,264"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="5"
                  strokeDasharray="8 4"
                  strokeOpacity="0.8"
                />
                {/* Route 2: Green - Station (140, 96) -> Kotilingala (280, 180) -> Pushkar (380, 264) */}
                <path
                  d="M 140,96 L 200,132 L 280,180 L 340,228 L 380,264"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="5"
                  strokeDasharray="8 4"
                  strokeOpacity="0.8"
                />
                {/* Route 3: Emerald - Pushkar (380, 264) -> Markandeya (460, 312) -> Saraswati (580, 372) */}
                <path
                  d="M 380,264 L 460,312 L 540,348 L 580,372"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="5"
                  strokeDasharray="8 4"
                  strokeOpacity="0.85"
                />
                {/* Route 4: Purple - Saraswati (580, 372) -> Dowleswaram (740, 492) */}
                <path
                  d="M 580,372 L 640,420 L 700,456 L 740,492"
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth="5"
                  strokeDasharray="8 4"
                  strokeOpacity="0.8"
                />
              </g>

              {/* 2. GOVERNMENT FREE SHUTTLE BUS STOPS */}
              {displayShuttleStops.map((stop) => {
                const sx = (stop.coordinates.x / 100) * 1000;
                const sy = (stop.coordinates.y / 100) * 600;
                const isSelected = selectedShuttleStop?.id === stop.id;

                return (
                  <g
                    key={stop.id}
                    className="cursor-pointer transition-all duration-150"
                    onClick={() => {
                      setSelectedShuttleStop(stop);
                      setSelectedShuttle(null);
                    }}
                  >
                    {/* Pulsing Selection Halo */}
                    {isSelected && (
                      <circle
                        cx={sx}
                        cy={sy}
                        r="24"
                        fill="none"
                        stroke="#60a5fa"
                        strokeWidth="2.5"
                        strokeDasharray="4 2"
                        className="animate-spin"
                        style={{ transformOrigin: `${sx}px ${sy}px`, animationDuration: '6s' }}
                      />
                    )}

                    {/* Outer Pin Circle */}
                    <circle
                      cx={sx}
                      cy={sy}
                      r="13"
                      fill="#0f172a"
                      stroke="#3b82f6"
                      strokeWidth="2.5"
                      className="hover:scale-110 transition-transform"
                    />

                    {/* Bus Icon */}
                    <text
                      x={sx}
                      y={sy + 4}
                      fill="#93c5fd"
                      fontSize="10"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      🚏
                    </text>

                    {/* Stop Name & Next Bus ETA Tag */}
                    <g transform={`translate(${sx}, ${sy + 20})`}>
                      <rect
                        x="-60"
                        y="-8"
                        width="120"
                        height="18"
                        rx="4"
                        fill="#0f172a"
                        fillOpacity="0.95"
                        stroke="#3b82f6"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="4"
                        fill="#e2e8f0"
                        fontSize="8.5"
                        fontWeight="bold"
                        textAnchor="middle"
                        fontFamily="sans-serif"
                      >
                        {stop.name.split(' ')[0]} Bay · {stop.nextBusEtaMins}m
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* 3. LIVE MOVING ELECTRIC SHUTTLE BUSES */}
              {filteredShuttles.map((bus) => {
                const bx = (bus.currentCoordinates.x / 100) * 1000;
                const by = (bus.currentCoordinates.y / 100) * 600;
                const isSelected = selectedShuttle?.id === bus.id;
                const isBoarding = bus.status === 'boarding';
                const occColor =
                  bus.availableSeats >= 15 ? '#16a34a' : bus.availableSeats >= 6 ? '#d97706' : '#dc2626';

                return (
                  <g
                    key={bus.id}
                    className="cursor-pointer transition-all duration-300"
                    onClick={() => {
                      setSelectedShuttle(bus);
                      setSelectedShuttleStop(null);
                    }}
                  >
                    {/* Live Movement Radar Wave */}
                    <circle
                      cx={bx}
                      cy={by}
                      r="26"
                      fill="none"
                      stroke={bus.routeColor}
                      strokeWidth="2"
                      className="animate-ping"
                      style={{
                        transformOrigin: `${bx}px ${by}px`,
                        animationDuration: isBoarding ? '1.2s' : '2.8s',
                      }}
                      opacity="0.45"
                    />

                    {/* Selection Beacon */}
                    {isSelected && (
                      <circle
                        cx={bx}
                        cy={by}
                        r="28"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2.5"
                        strokeDasharray="4 2"
                      />
                    )}

                    {/* Bus Vehicle Body */}
                    <g transform={`translate(${bx}, ${by})`}>
                      {/* Vehicle Shadow */}
                      <rect x="-19" y="-9" width="38" height="20" rx="6" fill="#000000" fillOpacity="0.6" />
                      {/* Vehicle Chassis */}
                      <rect
                        x="-20"
                        y="-11"
                        width="40"
                        height="22"
                        rx="6"
                        fill="#1e293b"
                        stroke={bus.routeColor}
                        strokeWidth="2.5"
                      />
                      {/* Windshield */}
                      <rect x="8" y="-8" width="8" height="16" rx="2" fill="#38bdf8" />
                      {/* Side windows */}
                      <rect x="-6" y="-8" width="10" height="16" rx="1.5" fill="#0f172a" />
                      <rect x="-16" y="-8" width="7" height="16" rx="1.5" fill="#0f172a" />
                      {/* Wheels */}
                      <rect x="-14" y="-13" width="7" height="3" rx="1" fill="#475569" />
                      <rect x="5" y="-13" width="7" height="3" rx="1" fill="#475569" />
                      <rect x="-14" y="10" width="7" height="3" rx="1" fill="#475569" />
                      <rect x="5" y="10" width="7" height="3" rx="1" fill="#475569" />
                      {/* Seat Occupancy Dot */}
                      <circle cx="15" cy="-8" r="3.5" fill={occColor} stroke="#ffffff" strokeWidth="1" />
                    </g>

                    {/* Floating Bus Info Tag */}
                    <g transform={`translate(${bx}, ${by - 24})`}>
                      <rect
                        x="-52"
                        y="-9"
                        width="104"
                        height="18"
                        rx="4"
                        fill="#0f172a"
                        fillOpacity="0.95"
                        stroke={bus.routeColor}
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="3.5"
                        fill="#ffffff"
                        fontSize="8.5"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        🚌 {bus.busNumber.split('-').slice(1).join('-')} · {bus.availableSeats} Seats
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          )}

          {/* OFFLINE ESSENTIAL ROUTES & EMERGENCY POSTS LAYER */}
          {(isUsingOfflineData || showOfflinePanel) && (
            <g id="offline-essential-layer">
              {/* Pre-cached Safe Pedestrian Corridors */}
              {activeOfflineData.corridors.map((corridor) => (
                <g key={corridor.id}>
                  <path
                    d={corridor.pathD}
                    fill="none"
                    stroke={corridor.color}
                    strokeWidth="5"
                    strokeDasharray="10 5"
                    strokeOpacity="0.9"
                    markerEnd="url(#redirection-arrow)"
                  />
                </g>
              ))}

              {/* Essential Medical 108, Police, SDRF & Drinking Water Stations */}
              {activeOfflineData.emergencyPosts.map((post) => {
                const px = (post.coordinates.x / 100) * 1000;
                const py = (post.coordinates.y / 100) * 600;
                const fill =
                  post.category === 'medical'
                    ? '#dc2626'
                    : post.category === 'police'
                    ? '#2563eb'
                    : post.category === 'sdrf'
                    ? '#d97706'
                    : '#0891b2';
                return (
                  <g
                    key={post.id}
                    transform={`translate(${px}, ${py})`}
                    className="cursor-pointer"
                    onClick={() => {
                      const nearGhat = displayGhats.find((g) => g.id === post.nearGhatId);
                      if (nearGhat) setSelectedGhat(nearGhat);
                    }}
                  >
                    <rect
                      x="-20"
                      y="-11"
                      width="40"
                      height="22"
                      rx="5"
                      fill={fill}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="3.5"
                      fill="#ffffff"
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {post.badge}
                    </text>
                    <text
                      x="0"
                      y="22"
                      fill="#e2e8f0"
                      fontSize="8.5"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                      textAnchor="middle"
                    >
                      {post.name.split('&')[0].trim()}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Interactive Ghat Sector Nodes */}
          {displayGhats.map((ghat) => {
            const isSelected = selectedGhat?.id === ghat.id;
            const isHovered = hoveredGhat?.id === ghat.id;
            const color = getStatusColor(ghat.status);
            const isOvercrowded = ghat.status === 'surge_critical' || ghat.density >= 3.8;
            const isRecommendedAlternative =
              bestAlternative?.id === ghat.id && overcrowdedGhats.length > 0;
            const cx = (ghat.coordinates.x / 100) * 1000;
            const cy = (ghat.coordinates.y / 100) * 600;

            return (
              <g
                key={ghat.id}
                className="cursor-pointer transition-all duration-200"
                onClick={() => setSelectedGhat(ghat)}
                onMouseEnter={() => setHoveredGhat(ghat)}
                onMouseLeave={() => setHoveredGhat(null)}
              >
                {/* VISUAL ALERT: MULTI-LAYER PULSING RED GLOW FOR OVER-CROWDED GHATS */}
                {isOvercrowded && (
                  <g>
                    {/* Broad outer pulsating shockwave */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="48"
                      fill="#ef4444"
                      fillOpacity="0.2"
                      className="animate-ping"
                      style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '2s' }}
                    />
                    {/* Middle red glow halo */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="36"
                      fill="#dc2626"
                      fillOpacity="0.35"
                      filter="url(#intense-red-glow)"
                    />
                    {/* Inner urgent beacon ring */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r="26"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="3"
                      strokeDasharray="4 2"
                      className="animate-spin"
                      style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '8s' }}
                    />
                  </g>
                )}

                {/* VISUAL SAFE HIGHLIGHT FOR RECOMMENDED ALTERNATIVE */}
                {isRecommendedAlternative && (
                  <g>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="38"
                      fill="#10b981"
                      fillOpacity="0.2"
                      className="animate-pulse"
                      filter="url(#emerald-safe-glow)"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r="28"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.5"
                      strokeDasharray="4 4"
                    />
                  </g>
                )}

                {/* Selection Halo */}
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={32}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />
                )}

                {/* Pin Shadow */}
                <circle cx={cx} cy={cy + 2} r={isHovered || isSelected ? 20 : 16} fill="rgba(0,0,0,0.6)" />

                {/* Main Pin Body */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered || isSelected ? 20 : 16}
                  fill={isOvercrowded ? '#ef4444' : color}
                  stroke={isOvercrowded ? '#fecaca' : '#ffffff'}
                  strokeWidth="2.5"
                />

                {/* Pin Center icon / density number */}
                <text
                  x={cx}
                  y={cy + 4}
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {ghat.density}
                </text>

                {/* Overcrowded Warning Badge Above Pin */}
                {isOvercrowded && (
                  <g transform={`translate(${cx}, ${cy - 24})`}>
                    <rect
                      x="-38"
                      y="-10"
                      width="76"
                      height="18"
                      rx="9"
                      fill="#7f1d1d"
                      stroke="#f87171"
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="2"
                      fill="#fef2f2"
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                      textAnchor="middle"
                    >
                      SURGE 4.8
                    </text>
                  </g>
                )}

                {/* Safe Alternative Badge Above Pin */}
                {isRecommendedAlternative && (
                  <g transform={`translate(${cx}, ${cy - 24})`}>
                    <rect
                      x="-44"
                      y="-10"
                      width="88"
                      height="18"
                      rx="9"
                      fill="#064e3b"
                      stroke="#34d399"
                      strokeWidth="1.5"
                    />
                    <text
                      x="0"
                      y="2"
                      fill="#ecfdf5"
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                      textAnchor="middle"
                    >
                      SAFE DETOUR
                    </text>
                  </g>
                )}

                {/* Ghat Name Plate */}
                <g transform={`translate(${cx}, ${cy + 28})`}>
                  <rect
                    x="-75"
                    y="0"
                    width="150"
                    height="24"
                    rx="6"
                    fill={isOvercrowded ? '#450a0a' : 'rgba(15, 23, 42, 0.9)'}
                    stroke={
                      isOvercrowded
                        ? '#ef4444'
                        : isSelected
                        ? '#f97316'
                        : 'rgba(255, 255, 255, 0.15)'
                    }
                    strokeWidth="1.5"
                  />
                  <text
                    x="0"
                    y="15"
                    fill={isOvercrowded ? '#fecaca' : '#ffffff'}
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    textAnchor="middle"
                  >
                    {ghat.name.split('(')[0]}
                  </text>
                </g>
              </g>
            );
          })}

          {/* RITUAL JOURNAL SMALL VISUAL MARKERS (Cached Coordinates Offline-Ready) */}
          {showJournalMarkers &&
            journalMapMarkers.map((marker) => {
              const ghatCx = (marker.coordinates.x / 100) * 1000;
              const ghatCy = (marker.coordinates.y / 100) * 600;
              const isSelectedMarker = selectedJournalMarker?.key === marker.key;
              const ritualTitle =
                ritualTitleLookup.get(marker.entry.ritualId) || 'Ritual Journal Entry';
              const hasPhoto = Boolean(marker.entry.photo?.dataUrl);

              return (
                <g
                  key={marker.key}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedJournalMarker(marker);
                    setSelectedGhat(null);
                    setSelectedShuttle(null);
                    setSelectedShuttleStop(null);
                  }}
                >
                  <title>
                    {`${ritualTitle} · ${marker.coordinates.ghatName || marker.entry.ghatName || 'Ghat'} (${marker.dateKey})`}
                  </title>

                  {/* Connector tether to parent Ghat coordinate */}
                  <line
                    x1={ghatCx}
                    y1={ghatCy}
                    x2={marker.svgX}
                    y2={marker.svgY}
                    stroke={hasPhoto ? '#f59e0b' : '#60a5fa'}
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                    opacity="0.8"
                  />

                  {/* Selection ring */}
                  {isSelectedMarker && (
                    <circle
                      cx={marker.svgX}
                      cy={marker.svgY}
                      r="15"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Small Journal Marker Badge */}
                  <g transform={`translate(${marker.svgX}, ${marker.svgY})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r="10"
                      fill={isSelectedMarker ? '#1e40af' : '#1d4ed8'}
                      stroke={hasPhoto ? '#fbbf24' : '#ffffff'}
                      strokeWidth="2"
                    />
                    {/* Crisp Open Book Vector Glyph */}
                    <path
                      d="M-4.5,-3.2 C-2.8,-3.2 -1,-2.4 0,-1.4 C1,-2.4 2.8,-3.2 4.5,-3.2 L4.5,3.2 C2.8,3.2 1,3.9 0,4.7 C-1,3.9 -2.8,3.2 -4.5,3.2 Z M0,-1.4 L0,4.7"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {hasPhoto && (
                      <circle
                        cx="7"
                        cy="-7"
                        r="3"
                        fill="#fbbf24"
                        stroke="#0f172a"
                        strokeWidth="1"
                      />
                    )}
                  </g>
                </g>
              );
            })}
        </svg>

        {/* Floating Context Card for Selected Ritual Journal Marker */}
        {selectedJournalMarker && (
          <div className="absolute bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm bg-slate-900/95 backdrop-blur-md border border-blue-500/70 rounded-xl p-4 shadow-2xl text-slate-100 z-20 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center text-white shrink-0 mt-0.5">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-blue-300 flex flex-wrap items-center gap-1.5">
                    <span>Ritual Journal Pin</span>
                    {selectedJournalMarker.entry.mood && (
                      <span>· {selectedJournalMarker.entry.mood}</span>
                    )}
                    <span className="font-mono tabular-nums text-slate-400">
                      · {selectedJournalMarker.dateKey} {selectedJournalMarker.entry.updatedAt}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white truncate mt-0.5">
                    {ritualTitleLookup.get(selectedJournalMarker.entry.ritualId) ||
                      'Ritual Reflection'}
                  </h4>
                  <div className="text-[11px] text-emerald-300 font-medium truncate">
                    {selectedJournalMarker.coordinates.ghatName ||
                      selectedJournalMarker.entry.ghatName}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJournalMarker(null)}
                aria-label="Close ritual journal marker details"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedJournalMarker.entry.photo?.dataUrl && (
              <div className="rounded-lg overflow-hidden border border-slate-700 bg-slate-950 flex items-center gap-3 p-2">
                <img
                  src={selectedJournalMarker.entry.photo.dataUrl}
                  alt="Ritual journal memory"
                  className="w-16 h-12 rounded object-cover shrink-0"
                />
                <div className="min-w-0 text-[11px]">
                  <div className="font-semibold text-white truncate">
                    {selectedJournalMarker.entry.photo.caption || 'Attached Camera Photo'}
                  </div>
                  <div className="font-mono tabular-nums text-slate-400">
                    Captured {selectedJournalMarker.entry.photo.capturedAt}
                  </div>
                </div>
              </div>
            )}

            {selectedJournalMarker.entry.reflection && (
              <p className="text-xs text-slate-200 leading-relaxed line-clamp-3">
                {selectedJournalMarker.entry.reflection}
              </p>
            )}

            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="font-mono tabular-nums text-slate-400">
                {selectedJournalMarker.coordinates.geoLat &&
                selectedJournalMarker.coordinates.geoLng
                  ? `${selectedJournalMarker.coordinates.geoLat.toFixed(4)}°N, ${selectedJournalMarker.coordinates.geoLng.toFixed(4)}°E`
                  : `Map (${selectedJournalMarker.coordinates.x}%, ${selectedJournalMarker.coordinates.y}%)`}
                {' · '}
                <span className="text-emerald-400 font-sans font-semibold">
                  {selectedJournalMarker.cachedOffline ? 'Coords Cached Offline' : 'Live Coords'}
                </span>
              </div>

              {selectedJournalMarker.coordinates.ghatId && (
                <button
                  type="button"
                  onClick={() => {
                    const parentGhat = displayGhats.find(
                      (g) => g.id === selectedJournalMarker.coordinates.ghatId
                    );
                    if (parentGhat) {
                      setSelectedGhat(parentGhat);
                      setSelectedJournalMarker(null);
                    }
                  }}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                >
                  Inspect Ghat
                </button>
              )}
            </div>
          </div>
        )}

        {/* Floating Context Preview on Selected Ghat */}
        {selectedGhat && (
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-md bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 shadow-2xl text-slate-100 z-10">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-orange-400 font-medium flex items-center gap-2">
                  <span>{selectedGhat.locationCity} · {selectedGhat.river}</span>
                  {isUsingOfflineData && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-700">
                      CACHED
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {getLocalizedGhatName(selectedGhat, language)}
                </h3>
              </div>

              {/* Status Indicator */}
              <div
                className="px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap"
                style={{
                  backgroundColor: `${getStatusColor(selectedGhat.status)}20`,
                  color: getStatusColor(selectedGhat.status),
                  border: `1px solid ${getStatusColor(selectedGhat.status)}50`,
                }}
              >
                {getStatusLabel(selectedGhat.status)}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-2 my-3 py-2 border-y border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Crowd Density</span>
                <span
                  className={`font-mono tabular-nums font-bold text-sm ${
                    selectedGhat.density >= 3.8 ? 'text-red-400' : 'text-white'
                  }`}
                >
                  {selectedGhat.density} ppl/m²
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Queue Wait</span>
                <span className="font-mono tabular-nums font-bold text-white text-sm">
                  {selectedGhat.waitTimeMins} mins
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Water Safety</span>
                <span className="font-mono tabular-nums font-bold text-blue-300 text-sm">
                  {selectedGhat.waterDepthFt} ft depth
                </span>
              </div>
            </div>

            {/* INSTANT REDIRECTION SUGGESTION CARD (If selected ghat is overcrowded) */}
            {(selectedGhat.status === 'surge_critical' || selectedGhat.density >= 3.8) && bestAlternative && (
              <div className="p-3 mb-3 bg-red-950/50 border border-red-800/80 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-red-200">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>High Crush / Stampede Risk Detected</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Avoid entering this ghat holding pen. We recommend redirecting to less congested{' '}
                  <strong className="text-emerald-400">{bestAlternative.name}</strong>.
                </p>

                <div className="p-2 bg-slate-950/80 rounded-lg border border-emerald-900/40 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Recommended Alternative</span>
                    <span className="font-bold text-white">{bestAlternative.name.split('(')[0]}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-emerald-400 font-bold block">{bestAlternative.waitTimeMins} min queue</span>
                    <span className="text-[10px] text-slate-400 font-mono">{bestAlternative.density} ppl/m²</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleInstantRedirection(bestAlternative)}
                  className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <span>Accept Redirection to {bestAlternative.name.split('(')[0]}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <p className="text-xs text-slate-300 line-clamp-2 mb-3">
              {selectedGhat.mapDescription}
            </p>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveRouteGhat(selectedGhat)}
                className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-orange-400" />
                <span>Safe Walking Route</span>
              </button>
              <button
                onClick={() => setShowBookingModal(true)}
                className="flex-1 py-1.5 px-3 bg-orange-600 hover:bg-orange-700 text-xs font-semibold text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <span>Book Dip Pass</span>
              </button>
            </div>
          </div>
        )}

        {/* Floating Context Card for Selected Free Shuttle Bus */}
        {selectedShuttle && (
          <div className="absolute top-4 right-4 sm:max-w-md bg-slate-900/95 backdrop-blur-md border border-blue-500/60 rounded-xl p-4 shadow-2xl text-slate-100 z-20 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
                  <Bus className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-white">{selectedShuttle.busNumber}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-950 text-emerald-300 border border-emerald-600">
                      100% Free Service
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-blue-300 mt-0.5">{selectedShuttle.routeName}</h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedShuttle(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 my-3 py-2 border-y border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Live Speed</span>
                <span className="font-mono font-bold text-white text-sm">{selectedShuttle.speedKmH} km/h</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Available Seats</span>
                <span
                  className={`font-mono font-bold text-sm ${
                    selectedShuttle.availableSeats >= 15
                      ? 'text-emerald-400'
                      : selectedShuttle.availableSeats >= 6
                      ? 'text-amber-400'
                      : 'text-red-400'
                  }`}
                >
                  {selectedShuttle.availableSeats} / {selectedShuttle.totalSeats}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Next Stop ETA</span>
                <span className="font-mono font-bold text-blue-300 text-sm">{selectedShuttle.etaNextStopMins} mins</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Approaching Stop:</span>
                <span className="font-bold text-white">{selectedShuttle.nextStopName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Current Location:</span>
                <span className="text-[11px] text-slate-300">{selectedShuttle.currentLocationDesc}</span>
              </div>
              {selectedShuttle.driverContact && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Driver Contact:</span>
                  <span className="font-mono text-slate-200">{selectedShuttle.driverContact}</span>
                </div>
              )}
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Wheelchair Ramp &amp; AC Electric</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const nearest = shuttleStops.find((s) => s.id === selectedShuttle.nextStopId) || shuttleStops[0];
                  setSelectedShuttleStop(nearest);
                }}
                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-bold cursor-pointer"
              >
                Boarding Point
              </button>
            </div>
          </div>
        )}

        {/* Floating Context Card for Selected Shuttle Stop / Nearest Transport Point */}
        {selectedShuttleStop && (
          <div className="absolute top-4 left-4 right-4 sm:right-auto sm:max-w-md bg-slate-900/95 backdrop-blur-md border border-blue-500/60 rounded-xl p-4 shadow-2xl text-slate-100 z-20 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{selectedShuttleStop.name}</h3>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-700">
                      Free Shuttle Bay
                    </span>
                  </div>
                  <div className="text-xs text-blue-300 font-medium mt-0.5">{selectedShuttleStop.teluguName}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedShuttleStop(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 my-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block">Next Free Shuttle Arrival</span>
                <span className="text-base font-black text-emerald-400">
                  In {selectedShuttleStop.nextBusEtaMins} Minutes
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 text-[10px] block">Waiting Devotees</span>
                <span className="font-mono font-bold text-white">{selectedShuttleStop.waitingDevotees} Persons</span>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-1.5 mb-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Location / Entry:</span>
                <span className="font-medium text-white">{selectedShuttleStop.locationDesc}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-[11px]">Nearest Sacred Ghat:</span>
                <span className="font-bold text-emerald-300">
                  {selectedShuttleStop.nearestGhatDistanceM}m to{' '}
                  {ghats.find((g) => g.id === selectedShuttleStop.nearestGhatId)?.name.split('(')[0] || 'Ghat'}
                </span>
              </div>
            </div>

            {/* Amenities Badges */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {selectedShuttleStop.amenities.map((am, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px] text-slate-300"
                >
                  ✓ {am}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetGhat = ghats.find((g) => g.id === selectedShuttleStop.nearestGhatId);
                  if (targetGhat) {
                    setSelectedGhat(targetGhat);
                    setActiveRouteGhat(targetGhat);
                  }
                }}
                className="flex-1 py-1.5 px-3 bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Navigation2 className="w-3.5 h-3.5" />
                <span>Walk to This Stop ({selectedShuttleStop.nearestGhatDistanceM}m)</span>
              </button>
            </div>
          </div>
        )}

        {/* Real-time Heatmap Density Legend Overlay */}
        {crowdPulseActive && showHeatmapLegend && (
          <HeatmapLegend
            ghats={ghats}
            activeFilter={pulseFilter}
            onFilterChange={(f) => setPulseFilter(f)}
            onSelectGhat={(g) => setSelectedGhat(g)}
            onNavigateCalmest={() => handleInstantRedirection(calmestGhat)}
            language={language}
            defaultExpanded={true}
          />
        )}
      </div>

      {/* CROWD PULSE HEATMAP SUMMARY & COLOR-CODED LEGEND PANEL */}
      {crowdPulseActive && (
        <div className="p-4 sm:p-5 bg-slate-950 border-t border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span>{t.crowdPulse} Density Spectrum Guide</span>
              </h3>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-2">
              <span className="text-emerald-400 font-bold">{calmGhats.length} Calm Areas Available</span>
              <span>·</span>
              <span className="text-red-400 font-bold">{criticalGhats.length} Critical Surge Hotspot</span>
            </div>
          </div>

          {/* 4-Tier Color Scale Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Green Tier */}
            <div
              onClick={() => setPulseFilter(pulseFilter === 'calm_only' ? 'all' : 'calm_only')}
              className={`p-3 rounded-xl border transition-all cursor-pointer ${
                pulseFilter === 'calm_only'
                  ? 'bg-emerald-950/80 border-emerald-500 shadow-md ring-1 ring-emerald-500'
                  : 'bg-slate-900 hover:bg-slate-850 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Green (&lt;2.0 ppl/m²)</span>
                </span>
                <span className="text-[10px] bg-emerald-900/60 text-emerald-300 font-bold px-1.5 py-0.5 rounded">
                  {calmGhats.length} Ghats
                </span>
              </div>
              <div className="text-[11px] font-bold text-white mb-1">Calm &amp; Open Bathing</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Recommended for families with toddlers and senior pilgrims. Short queue (&lt;10m wait).
              </p>
              <div className="mt-2 text-[10px] text-emerald-300 font-mono">
                {calmGhats.map((g) => g.name.split('(')[0].trim()).join(', ')}
              </div>
            </div>

            {/* Amber Tier */}
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="font-bold text-amber-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Amber (2.0 - 2.9 ppl/m²)</span>
                </span>
                <span className="text-[10px] bg-amber-950/80 text-amber-300 font-bold px-1.5 py-0.5 rounded">
                  {moderateGhats.length} Ghats
                </span>
              </div>
              <div className="text-[11px] font-bold text-white mb-1">Moderate Flow</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Steady queue progression with standard barricades. 10–20 minute wait time.
              </p>
              <div className="mt-2 text-[10px] text-amber-300 font-mono">
                {moderateGhats.map((g) => g.name.split('(')[0].trim()).join(', ')}
              </div>
            </div>

            {/* Orange Tier */}
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="font-bold text-orange-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
                  <span>Orange (3.0 - 3.9 ppl/m²)</span>
                </span>
                <span className="text-[10px] bg-orange-950/80 text-orange-300 font-bold px-1.5 py-0.5 rounded">
                  {congestedGhats.length} Ghats
                </span>
              </div>
              <div className="text-[11px] font-bold text-white mb-1">Heavy Congestion</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Holding pens active in 15-minute staggered pulses. 25–40 minute queue delays.
              </p>
              <div className="mt-2 text-[10px] text-orange-300 font-mono">
                {congestedGhats.map((g) => g.name.split('(')[0].trim()).join(', ')}
              </div>
            </div>

            {/* Red Tier */}
            <div
              onClick={() => setPulseFilter(pulseFilter === 'high_only' ? 'all' : 'high_only')}
              className={`p-3 rounded-xl border transition-all cursor-pointer ${
                pulseFilter === 'high_only'
                  ? 'bg-red-950/80 border-red-500 shadow-md ring-1 ring-red-500'
                  : 'bg-slate-900 hover:bg-slate-850 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="font-bold text-red-400 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse shrink-0" />
                  <span>Red (≥ 4.0 ppl/m²)</span>
                </span>
                <span className="text-[10px] bg-red-900/60 text-red-200 font-bold px-1.5 py-0.5 rounded">
                  {criticalGhats.length} Alert
                </span>
              </div>
              <div className="text-[11px] font-bold text-white mb-1">Critical Surge Hazard</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Stampede / crush hazard. Inflow turnstiles halted. Automated redirection in effect.
              </p>
              <div className="mt-2 text-[10px] text-red-300 font-mono font-bold">
                {criticalGhats.map((g) => g.name.split('(')[0].trim()).join(', ')}
              </div>
            </div>
          </div>

          {/* FREE GOVERNMENT SHUTTLE FLEET LIVE STATUS STRIP */}
          {showShuttleTracker && (
            <div className="pt-3 border-t border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs bg-slate-900/60 p-3 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
                  <Bus className="w-4 h-4 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white">Free Pushkaralu Electric Shuttle Network</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-700">
                      100% Free · Zero Fare
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      5 Buses Active · 3-5m Headway · {shuttles.reduce((acc, b) => acc + b.availableSeats, 0)} Seats Available Now
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Connects Remote Parking Lots &amp; Railway Station directly to Consecrated Ghat Steps. No pass fee required.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end">
                <button
                  type="button"
                  onClick={handleFindNearestShuttle}
                  className="py-1.5 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>Find Nearest Transport Point</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* OFFLINE ESSENTIAL LOCATIONS, SAFE CORRIDORS & HELPLINES DIRECTORY */}
      {(isUsingOfflineData || showOfflinePanel) && (
        <div className="p-4 sm:p-5 bg-slate-900 border-t border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                {t.offlineRoutesTitle} &amp; {t.essentialPostsTitle}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">{t.emergencyHelplines}:</span>
              {activeOfflineData.helplines.slice(0, 3).map((hl) => (
                <a
                  key={hl.number}
                  href={`tel:${hl.number}`}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-mono font-bold flex items-center gap-1"
                >
                  <PhoneCall className="w-3 h-3 text-emerald-400" />
                  <span>{hl.number}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {/* Cached Safe Pedestrian Corridors */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                {t.offlineRoutesTitle}
              </div>
              {activeOfflineData.corridors.map((corridor) => (
                <div
                  key={corridor.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">{corridor.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {corridor.fromLabel} → {corridor.toGhatName}
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] font-bold text-emerald-300 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded whitespace-nowrap">
                      {corridor.distanceKm} · {corridor.estWalkMins}m
                    </span>
                  </div>
                  <ol className="list-decimal list-inside space-y-0.5 text-[11px] text-slate-300">
                    {corridor.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            {/* Essential Medical, Police, SDRF & Water Posts + Ghat Selector */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                {t.essentialPostsTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeOfflineData.emergencyPosts.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => {
                      const g = displayGhats.find((gh) => gh.id === post.nearGhatId);
                      if (g) setSelectedGhat(g);
                    }}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-600 cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold text-white ${
                            post.category === 'medical'
                              ? 'bg-red-600'
                              : post.category === 'police'
                              ? 'bg-blue-600'
                              : post.category === 'sdrf'
                              ? 'bg-amber-600'
                              : 'bg-cyan-700'
                          }`}
                        >
                          {post.badge}
                        </span>
                        <span className="font-bold text-white">{post.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {post.distanceNote}
                      </div>
                    </div>
                    <a
                      href={`tel:${post.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono text-[11px] font-bold shrink-0"
                    >
                      {post.phone}
                    </a>
                  </div>
                ))}
              </div>

              {/* Cached Ghats Quick Access */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Cached Ghats &amp; Safe Routes ({displayGhats.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {displayGhats.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSelectedGhat(g);
                        setActiveRouteGhat(g);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: getStatusColor(g.status) }}
                      />
                      <span>{getLocalizedGhatName(g, language).split('(')[0].trim()}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
