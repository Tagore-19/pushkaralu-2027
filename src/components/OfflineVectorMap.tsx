import React, { useState, useEffect, useMemo, useRef } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedGhatName, getLocalizedText } from '../lib/translations';
import { triggerFileDownload } from '../lib/offlineMapCache';
import {
  OfflineVectorTilePack,
  TilePackDensity,
  VectorZoomLevel,
  VectorPoiFeature,
  VectorPolygonFeature,
  VectorLineFeature,
  VectorTile,
  generateVectorTileSet,
  saveVectorTilePackToDevice,
  loadVectorTilePackFromDevice,
  loadCachedVectorManifest,
  clearVectorTilePackFromDevice,
  computeOfflinePedestrianRoute,
  mapGpsToLocalCoords,
  generateVectorPackStandaloneSvg,
} from '../lib/offlineVectorTiles';
import {
  WifiOff,
  Wifi,
  Download,
  CheckCircle2,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Navigation,
  LocateFixed,
  Volume2,
  Grid3X3,
  HeartPulse,
  ShieldAlert,
  Bus,
  Waves,
  ArrowRight,
  Footprints,
  HardDrive,
  FileJson,
  FileImage,
  Compass,
  Accessibility,
  Square,
  AlertTriangle,
  Mic,
} from 'lucide-react';

interface OfflineVectorMapProps {
  onOpenVoiceCommand?: () => void;
}

export const OfflineVectorMap: React.FC<OfflineVectorMapProps> = ({
  onOpenVoiceCommand,
}) => {
  const {
    event,
    ghats,
    shuttleStops,
    selectedGhat,
    language,
    ttsLanguage,
    speakSafetyAlert,
    stopTts,
    isTtsSpeaking,
    ttsActiveAlertId,
    iconicMode,
  } = usePushkar();

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateBlackout, setSimulateBlackout] = useState<boolean>(false);

  const [packDensity, setPackDensity] = useState<TilePackDensity>('full');
  const [cachedPack, setCachedPack] = useState<OfflineVectorTilePack | null>(null);
  const [manifestHint, setManifestHint] = useState(() => loadCachedVectorManifest(event));
  const [isLoadingPack, setIsLoadingPack] = useState<boolean>(true);
  const [downloadProgress, setDownloadProgress] = useState<{
    active: boolean;
    percent: number;
    stored: number;
    total: number;
  }>({ active: false, percent: 0, stored: 0, total: 0 });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Viewport zoom & pan
  const [zoomLevel, setZoomLevel] = useState<VectorZoomLevel>(15);
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null
  );

  // Map overlays & layer filters
  const [showTileGrid, setShowTileGrid] = useState<boolean>(true);
  const [layerFilter, setLayerFilter] = useState<
    'all' | 'ghats' | 'emergency' | 'shuttle'
  >('all');
  const [selectedPoi, setSelectedPoi] = useState<VectorPoiFeature | null>(null);

  // Offline routing state
  const [avoidCongested, setAvoidCongested] = useState<boolean>(true);
  const [fromNodeId, setFromNodeId] = useState<string>('');
  const [toNodeId, setToNodeId] = useState<string>('');

  // Device GPS state (works offline via GPS chip)
  const [gpsPosition, setGpsPosition] = useState<{
    x: number;
    y: number;
    insideBounds: boolean;
    accuracyM?: number;
  } | null>(null);
  const [gpsStatusText, setGpsStatusText] = useState<string | null>(null);

  // Monitor device connectivity
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load locally saved vector tile pack on mount or event switch
  useEffect(() => {
    let active = true;
    setIsLoadingPack(true);
    setManifestHint(loadCachedVectorManifest(event));
    loadVectorTilePackFromDevice(event).then((loaded) => {
      if (!active) return;
      setCachedPack(loaded);
      if (loaded) {
        setPackDensity(loaded.manifest.packDensity);
      }
      setIsLoadingPack(false);
    });
    return () => {
      active = false;
    };
  }, [event]);

  // Live candidate pack when user hasn't cached yet
  const previewPack = useMemo(
    () => generateVectorTileSet(event, ghats, shuttleStops, language, packDensity),
    [event, ghats, shuttleStops, language, packDensity]
  );

  // Active pack rendered by canvas: strictly use cachedPack when offline/blackout!
  const effectiveOffline = !isOnline || simulateBlackout;
  const activePack = cachedPack || (effectiveOffline ? null : previewPack);

  // Initialize default start & destination nodes when event/pack changes
  useEffect(() => {
    const nodes = activePack?.nodes || previewPack.nodes;
    if (nodes.length === 0) return;

    const defaultFrom =
      nodes.find((n) => n.id.includes('railway') || n.id.includes('parade'))?.id ||
      nodes.find((n) => n.isSafeZone)?.id ||
      nodes[0].id;

    const calmestGhat = [...ghats].sort((a, b) => a.density - b.density)[0];
    const defaultTo =
      (calmestGhat && nodes.find((n) => n.id === calmestGhat.id)?.id) ||
      nodes.find((n) => !n.isSafeZone)?.id ||
      nodes[nodes.length - 1].id;

    setFromNodeId((prev) =>
      nodes.some((n) => n.id === prev) ? prev : defaultFrom
    );
    setToNodeId((prev) => (nodes.some((n) => n.id === prev) ? prev : defaultTo));
    setSelectedPoi(null);
  }, [event, ghats, activePack, previewPack.nodes]);

  useEffect(() => {
    if (!selectedGhat) return;
    const nodes = activePack?.nodes || previewPack.nodes;
    if (nodes.some((n) => n.id === selectedGhat.id)) {
      setToNodeId(selectedGhat.id);
    }
  }, [selectedGhat, activePack, previewPack.nodes]);

  const handleDownloadVectorTiles = async (densityOverride?: TilePackDensity) => {
    const targetDensity = densityOverride || packDensity;
    const freshPack = generateVectorTileSet(
      event,
      ghats,
      shuttleStops,
      language,
      targetDensity
    );
    setDownloadProgress({
      active: true,
      percent: 5,
      stored: 0,
      total: freshPack.tiles.length,
    });

    const result = await saveVectorTilePackToDevice(
      freshPack,
      (percent, stored, total) => {
        setDownloadProgress({ active: true, percent, stored, total });
      }
    );

    setCachedPack(freshPack);
    setManifestHint(result.manifest);
    setDownloadProgress({
      active: false,
      percent: 100,
      stored: freshPack.tiles.length,
      total: freshPack.tiles.length,
    });

    const kb = Math.max(1, Math.round(result.manifest.sizeBytes / 1024));
    setStatusMessage(
      getLocalizedText(
        {
          en: `Saved ${result.manifest.tileCount} vector tiles (${kb} KB) to device storage.`,
          te: `${result.manifest.tileCount} వెక్టర్ టైల్స్ (${kb} KB) ఫోన్‌లో సేవ్ చేయబడ్డాయి.`,
          hi: `${result.manifest.tileCount} वेक्टर टाइल्स (${kb} KB) डिवाइस में सहेजे गए।`,
          mr: `${result.manifest.tileCount} वेक्टर टाइल्स (${kb} KB) डिव्हाइसवर जतन केल्या.`,
        },
        language
      )
    );
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleClearDeviceTiles = async () => {
    await clearVectorTilePackFromDevice(event);
    setCachedPack(null);
    setManifestHint(null);
    setStatusMessage(
      getLocalizedText(
        {
          en: 'Offline vector tile cache cleared from this device.',
          te: 'ఆఫ్‌లైన్ వెక్టర్ టైల్ కాష్ తొలగించబడింది.',
          hi: 'ऑफ़लाइन वेक्टर टाइल कैश डिवाइस से हटा दिया गया।',
          mr: 'ऑफलाइन वेक्टर टाइल कॅश काढून टाकला.',
        },
        language
      )
    );
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleExportTileJson = async () => {
    const packToSave = cachedPack || previewPack;
    triggerFileDownload(
      JSON.stringify(packToSave, null, 2),
      `pushkar-vector-tiles-${event}-z14-z16.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleExportVectorSvg = () => {
    const packToSave = cachedPack || previewPack;
    const svg = generateVectorPackStandaloneSvg(packToSave);
    triggerFileDownload(
      svg,
      `pushkar-offline-vector-map-${event}.svg`,
      'image/svg+xml;charset=utf-8'
    );
  };

  const handleLocateDeviceGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatusText('GPS unavailable on this browser; pick your start landmark below.');
      return;
    }
    setGpsStatusText('Reading device GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const mapped = mapGpsToLocalCoords(
          event,
          pos.coords.latitude,
          pos.coords.longitude
        );
        setGpsPosition({
          ...mapped,
          accuracyM: Math.round(pos.coords.accuracy || 25),
        });

        // Snap GPS position to nearest offline road node
        const nodes = (activePack || previewPack).nodes;
        let nearest = nodes[0];
        let bestDist = Infinity;
        nodes.forEach((n) => {
          const dx = n.x * 10 - mapped.x;
          const dy = n.y * 6 - mapped.y;
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            nearest = n;
          }
        });
        if (nearest) {
          setFromNodeId(nearest.id);
        }
        setGpsStatusText(
          mapped.insideBounds
            ? `GPS locked (±${Math.round(pos.coords.accuracy)}m) · Snapped to ${nearest?.label}`
            : `Outside festival geofence — anchored to ${nearest?.label}`
        );
      },
      () => {
        setGpsStatusText(
          'Location permission denied or indoors; select your nearest landmark below.'
        );
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  // Compute offline route purely from local vector nodes & edges
  const offlineRoute = useMemo(() => {
    const sourcePack = activePack || previewPack;
    return computeOfflinePedestrianRoute({
      event,
      fromNodeId,
      toNodeId,
      ghats: sourcePack.ghats,
      avoidCongested,
      nodesOverride: sourcePack.nodes,
      edgesOverride: sourcePack.edges,
    });
  }, [activePack, previewPack, event, fromNodeId, toNodeId, avoidCongested]);

  // Visible tiles & de-duplicated vector features for active zoomLevel
  const visibleTiles: VectorTile[] = useMemo(() => {
    if (!activePack) return [];
    const exact = activePack.tiles.filter((t) => t.z === zoomLevel);
    if (exact.length > 0) return exact;
    const maxZ = Math.max(...activePack.manifest.zoomLevels) as VectorZoomLevel;
    return activePack.tiles.filter((t) => t.z === maxZ);
  }, [activePack, zoomLevel]);

  const { polygons, lines, pois } = useMemo(() => {
    const polyMap = new Map<string, VectorPolygonFeature>();
    const lineMap = new Map<string, VectorLineFeature>();
    const poiMap = new Map<string, VectorPoiFeature>();

    visibleTiles.forEach((tile) => {
      tile.polygons.forEach((p) => polyMap.set(p.id, p));
      tile.lines.forEach((l) => lineMap.set(l.id, l));
      tile.pois.forEach((poi) => poiMap.set(poi.id, poi));
    });

    const filteredPois = Array.from(poiMap.values()).filter((p) => {
      if (layerFilter === 'all') return true;
      if (layerFilter === 'ghats') return p.kind === 'ghat' || p.kind === 'safe_zone';
      if (layerFilter === 'emergency')
        return p.kind === 'medical' || p.kind === 'police' || p.kind === 'sdrf' || p.kind === 'water';
      if (layerFilter === 'shuttle') return p.kind === 'shuttle_stop';
      return true;
    });

    return {
      polygons: Array.from(polyMap.values()),
      lines: Array.from(lineMap.values()),
      pois: filteredPois,
    };
  }, [visibleTiles, layerFilter]);

  const handleZoomStep = (delta: number) => {
    setZoomScale((prev) => {
      const next = Math.max(1, Math.min(2.8, +(prev + delta).toFixed(2)));
      if (next >= 2.0) setZoomLevel(16);
      else if (next >= 1.35) setZoomLevel(15);
      else setZoomLevel(14);
      return next;
    });
  };

  const handleSelectZoomButton = (z: VectorZoomLevel) => {
    setZoomLevel(z);
    if (z === 14) {
      setZoomScale(1.0);
      setPan({ x: 0, y: 0 });
    } else if (z === 15) {
      setZoomScale(1.45);
    } else {
      setZoomScale(2.1);
    }
  };

  const handleResetView = () => {
    setZoomLevel(15);
    setZoomScale(1.0);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-poi="true"]')) return;
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPan({
      x: Math.max(-320, Math.min(320, panStartRef.current.originX + dx)),
      y: Math.max(-200, Math.min(200, panStartRef.current.originY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const handleRouteToCalmestGhat = () => {
    const sourcePack = activePack || previewPack;
    const calmest = [...sourcePack.ghats].sort((a, b) => a.density - b.density)[0];
    if (calmest && sourcePack.nodes.some((n) => n.id === calmest.id)) {
      setToNodeId(calmest.id);
    }
  };

  const speakOfflineDirections = () => {
    const voiceId = 'offline-route-voice';
    if (isTtsSpeaking && ttsActiveAlertId === voiceId) {
      stopTts();
      return;
    }
    if (!offlineRoute.found || !offlineRoute.fromNode || !offlineRoute.toNode) return;

    const stepSummary = offlineRoute.steps
      .map((s) => `${s.stepNumber}. ${s.roadName} (${s.distanceM}m, ${s.bearing})`)
      .join('. ');

    const script =
      ttsLanguage === 'te'
        ? `ఆఫ్‌లైన్ మార్గం సిద్ధంగా ఉంది. ${offlineRoute.fromNode.label} నుండి ${offlineRoute.toNode.label} వరకు మొత్తం దూరం ${offlineRoute.totalDistanceM} మీటర్లు, సుమారు ${offlineRoute.totalWalkMins} నిమిషాల నడక.`
        : ttsLanguage === 'hi'
        ? `ऑफ़लाइन पैदल मार्ग तैयार है। ${offlineRoute.fromNode.label} से ${offlineRoute.toNode.label} तक कुल दूरी ${offlineRoute.totalDistanceM} मीटर, लगभग ${offlineRoute.totalWalkMins} मिनट पैदल।`
        : `Offline walking route from ${offlineRoute.fromNode.label} to ${offlineRoute.toNode.label}. Total distance ${offlineRoute.totalDistanceM} meters, about ${offlineRoute.totalWalkMins} minutes walk. ${stepSummary}`;

    speakSafetyAlert(script, ttsLanguage, voiceId);
  };

  const titleText = getLocalizedText(
    {
      en: 'Offline Vector Tile Map & Zero-Signal Navigator',
      te: 'ఆఫ్‌లైన్ వెక్టర్ మ్యాప్ & ఇంటర్నెట్ లేని నావిగేషన్',
      hi: 'ऑफ़लाइन वेक्टर मैप एवं बिना नेटवर्क नेविगेशन',
      mr: 'ऑफलाइन व्हेक्टर नकाशा व विना-नेटवर्क नेव्हिगेशन',
    },
    language
  );

  const subtitleText = getLocalizedText(
    {
      en: 'Download compact vector tiles of the primary Ghat sectors to your device so maps, walking routes, and 108/112 locations keep working during cellular congestion.',
      te: 'రద్దీ సమయంలో మొబైల్ నెట్‌వర్క్ పనిచేయకపోయినా ఘాట్లు, నడక దారులు మరియు 108/112 కేంద్రాలు చూసేందుకు తేలికపాటి వెక్టర్ టైల్స్ ఫోన్‌లో సేవ్ చేసుకోండి.',
      hi: 'भीड़ के दौरान मोबाइल नेटवर्क न होने पर भी घाट, पैदल मार्ग और 108/112 सहायता केंद्र देखने के लिए हल्के वेक्टर मैप टाइल्स सहेजें।',
      mr: 'गर्दीत मोबाइल नेटवर्क नसतानाही घाट, पायी मार्ग व मदत केंद्रे पाहण्यासाठी हलक्या वेक्टर टाइल्स जतन करा.',
    },
    language
  );

  const activeManifest = cachedPack?.manifest || manifestHint;
  const estimatedPreviewKb = Math.max(
    1,
    Math.round(previewPack.manifest.sizeBytes / 1024)
  );
  const cachedKb = activeManifest
    ? Math.max(1, Math.round(activeManifest.sizeBytes / 1024))
    : null;

  return (
    <section
      aria-label={titleText}
      className="space-y-6 mb-10"
    >
      {/* Top Vector Tile Download & Offline Simulation Control Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                cachedPack
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
                  : 'bg-orange-50 dark:bg-orange-950/60 border-orange-200 dark:border-orange-700 text-orange-700 dark:text-orange-400'
              }`}
            >
              {effectiveOffline ? (
                <WifiOff className="w-6 h-6" />
              ) : (
                <HardDrive className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
                  {iconicMode ? 'Offline Vector Tiles' : titleText}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    effectiveOffline
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {effectiveOffline ? (
                    <WifiOff className="w-3.5 h-3.5" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5" />
                  )}
                  {effectiveOffline ? 'Offline Signal Mode' : 'Cellular / Wi-Fi Online'}
                </span>
              </div>

              {!iconicMode && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  {subtitleText}
                </p>
              )}
            </div>
          </div>

          {/* Offline Blackout Simulation Switch & Voice Readout */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSimulateBlackout((prev) => !prev)}
              aria-pressed={simulateBlackout}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                simulateBlackout
                  ? 'bg-amber-600 text-white border-amber-500 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Simulate peak crowd cellular signal loss to verify offline vector navigation"
            >
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                {iconicMode
                  ? simulateBlackout
                    ? 'OFF'
                    : 'TEST'
                  : simulateBlackout
                  ? 'Exit Blackout Test'
                  : 'Test Cellular Blackout'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLocateDeviceGps}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Use device GPS hardware (works without internet)"
            >
              <LocateFixed className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              {!iconicMode && <span>Locate Me (GPS)</span>}
            </button>

            {onOpenVoiceCommand && (
              <button
                type="button"
                onClick={onOpenVoiceCommand}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                title="Speak voice navigation command"
              >
                <Mic className="w-4 h-4 shrink-0" />
                {!iconicMode && <span>Voice Nav</span>}
              </button>
            )}
          </div>
        </div>

        {/* Tile Set Pack Selector & Device Download Action Strip */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Tile Pack Density Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Vector tile detail level"
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => setPackDensity('core')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  packDensity === 'core'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Core Ghat Tiles (Z14–Z15 · 20 tiles)
              </button>
              <button
                type="button"
                onClick={() => setPackDensity('full')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  packDensity === 'full'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Full Walking Detail (Z14–Z16 · 84 tiles)
              </button>
            </div>

            {/* Quiet Metadata Readout (No pill boxes) */}
            <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums flex flex-wrap items-center gap-2">
              {cachedPack ? (
                <>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    Cached: {cachedPack.manifest.tileCount} tiles
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{cachedKb} KB on device</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {new Date(cachedPack.manifest.savedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              ) : (
                <>
                  <span>Pack size: ~{estimatedPreviewKb} KB</span>
                  <span aria-hidden="true">·</span>
                  <span>Zero cellular required after save</span>
                </>
              )}
            </div>
          </div>

          {/* Primary Download & Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadVectorTiles()}
              disabled={downloadProgress.active}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm ${
                cachedPack
                  ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                  : 'bg-orange-600 hover:bg-orange-500 text-white'
              } disabled:opacity-60`}
            >
              {cachedPack ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Download className="w-4 h-4 shrink-0" />
              )}
              <span>
                {downloadProgress.active
                  ? `Caching ${downloadProgress.stored}/${downloadProgress.total} tiles (${downloadProgress.percent}%)`
                  : cachedPack
                  ? 'Update Offline Tiles'
                  : 'Download Vector Tiles'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportTileJson}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Export raw vector tile pack JSON file"
            >
              <FileJson className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              {!iconicMode && <span>.JSON Tiles</span>}
            </button>

            <button
              type="button"
              onClick={handleExportVectorSvg}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Export offline printable SVG vector map"
            >
              <FileImage className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              {!iconicMode && <span>.SVG Map</span>}
            </button>

            {cachedPack && (
              <button
                type="button"
                onClick={handleClearDeviceTiles}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="Remove downloaded vector tiles from device"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                {!iconicMode && <span>Clear</span>}
              </button>
            )}
          </div>
        </div>

        {/* Tile Caching Progress Bar */}
        {downloadProgress.active && (
          <div className="space-y-1.5">
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-orange-600 transition-all duration-150"
                style={{ width: `${downloadProgress.percent}%` }}
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Writing vector tiles to IndexedDB &amp; CacheStorage: {downloadProgress.percent}% ({downloadProgress.stored}/{downloadProgress.total})
            </div>
          </div>
        )}

        {(statusMessage || gpsStatusText) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800/80">
            {statusMessage && (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {statusMessage}
              </span>
            )}
            {gpsStatusText && (
              <span className="font-mono text-slate-600 dark:text-slate-300">
                {gpsStatusText}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Split Workspace: Interactive Vector Tile Viewport (Left 8 Cols) + Offline Route Planner (Right 4 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Zoomable Vector Tile Canvas */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          {/* Canvas Toolbar */}
          <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {/* Layer Filter Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Layers', icon: Compass },
                  { id: 'ghats', label: 'Ghats', icon: Waves },
                  { id: 'emergency', label: '108 / Police', icon: HeartPulse },
                  { id: 'shuttle', label: 'Shuttles', icon: Bus },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = layerFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLayerFilter(tab.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {!iconicMode && <span>{tab.label}</span>}
                  </button>
                );
              })}
            </div>

            {/* Zoom Level & Grid Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {([14, 15, 16] as VectorZoomLevel[]).map((z) => {
                  const available =
                    !activePack || activePack.manifest.zoomLevels.includes(z);
                  return (
                    <button
                      key={z}
                      type="button"
                      disabled={!available}
                      onClick={() => handleSelectZoomButton(z)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                        zoomLevel === z
                          ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      title={`Vector Zoom Level ${z}`}
                    >
                      Z{z}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowTileGrid((prev) => !prev)}
                aria-pressed={showTileGrid}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  showTileGrid
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
                title="Toggle Vector Tile Z/X/Y Grid Overlay"
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                {!iconicMode && <span>Tiles</span>}
              </button>

              <button
                type="button"
                onClick={() => handleZoomStep(0.35)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Zoom in vector map"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoomStep(-0.35)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Zoom out vector map"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Reset map view"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Empty Offline State when user simulates blackout BEFORE downloading tiles */}
          {!isLoadingPack && effectiveOffline && !cachedPack ? (
            <div className="h-[480px] flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-950 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-amber-700 dark:text-amber-400">
                <WifiOff className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  No Offline Vector Tiles Downloaded Yet
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Cellular signal is offline and no vector tile pack is saved on this device yet. Tap below to build &amp; cache the local Ghat vector tile pack right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadVectorTiles('full')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Vector Tile Set Now</span>
              </button>
            </div>
          ) : (
            /* Interactive Vector Tile SVG Surface */
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`relative h-[480px] sm:h-[520px] w-full overflow-hidden bg-[#F1F5F9] dark:bg-[#0B1120] select-none touch-none ${
                isPanning ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <svg
                viewBox="0 0 1000 600"
                className="w-full h-full transition-transform duration-150 ease-out"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomScale})`,
                  transformOrigin: 'center center',
                }}
              >
                {/* Land base */}
                <rect
                  width="1000"
                  height="600"
                  className="fill-[#F8FAFC] dark:fill-[#0F172A]"
                />

                {/* Vector Polygons (River, Sandbank, Assembly Grounds, Bridges) */}
                {polygons.map((poly) => {
                  const pts = poly.points.map(([x, y]) => `${x},${y}`).join(' ');
                  const fill =
                    poly.kind === 'river_water'
                      ? '#0284C7'
                      : poly.kind === 'sand_bank'
                      ? '#FDE68A'
                      : poly.kind === 'assembly_ground'
                      ? '#BBF7D0'
                      : '#94A3B8';
                  return (
                    <g key={poly.id}>
                      <polygon
                        points={pts}
                        fill={fill}
                        fillOpacity={poly.kind === 'river_water' ? 0.78 : 0.72}
                      />
                      {poly.label && (
                        <text
                          x={poly.points[0][0] + 24}
                          y={poly.points[0][1] + 26}
                          fontSize="11"
                          fontWeight="bold"
                          className="fill-slate-800 dark:fill-slate-100 pointer-events-none"
                          opacity={0.75}
                        >
                          {poly.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Vector Tile Grid Overlay (Z / X / Y) */}
                {showTileGrid &&
                  visibleTiles.map((tile) => (
                    <g key={tile.key} className="pointer-events-none">
                      <rect
                        x={tile.bounds.xMin}
                        y={tile.bounds.yMin}
                        width={tile.bounds.xMax - tile.bounds.xMin}
                        height={tile.bounds.yMax - tile.bounds.yMin}
                        fill="none"
                        stroke="#64748B"
                        strokeWidth={0.8 / zoomScale}
                        strokeDasharray="4 4"
                        strokeOpacity={0.35}
                      />
                      <text
                        x={tile.bounds.xMin + 6}
                        y={tile.bounds.yMin + 13}
                        fontSize={Math.max(7, 9 / zoomScale)}
                        fontFamily="monospace"
                        fill="#64748B"
                        opacity={0.7}
                      >
                        {tile.z}/{tile.x}/{tile.y}
                      </text>
                    </g>
                  ))}

                {/* Vector Road & Pedestrian Corridor Lines */}
                {lines.map((ln) => {
                  const stroke =
                    ln.kind === 'arterial_road'
                      ? '#475569'
                      : ln.kind === 'bridge'
                      ? '#D97706'
                      : '#16A34A';
                  const sw = ln.kind === 'arterial_road' ? 5 : 3.2;
                  return (
                    <g key={ln.id}>
                      <line
                        x1={ln.from[0]}
                        y1={ln.from[1]}
                        x2={ln.to[0]}
                        y2={ln.to[1]}
                        stroke={stroke}
                        strokeWidth={sw / Math.sqrt(zoomScale)}
                        strokeLinecap="round"
                        strokeOpacity={0.78}
                      />
                      {zoomLevel >= 16 && (
                        <text
                          x={(ln.from[0] + ln.to[0]) / 2}
                          y={(ln.from[1] + ln.to[1]) / 2 - 4}
                          fontSize={7.5}
                          fontWeight="600"
                          textAnchor="middle"
                          className="fill-slate-700 dark:fill-slate-300 pointer-events-none"
                        >
                          {ln.roadName} ({ln.distanceM}m)
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Computed Offline Pedestrian Route Overlay */}
                {offlineRoute.found && offlineRoute.polyline.length >= 2 && (
                  <g className="pointer-events-none">
                    <polyline
                      points={offlineRoute.polyline.map(([x, y]) => `${x},${y}`).join(' ')}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={9 / Math.sqrt(zoomScale)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points={offlineRoute.polyline.map(([x, y]) => `${x},${y}`).join(' ')}
                      fill="none"
                      stroke="#EA580C"
                      strokeWidth={5.5 / Math.sqrt(zoomScale)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="10 6"
                    />
                  </g>
                )}

                {/* POI Markers (Ghats, Shuttles, 108 Medical, Police, Safe Zones) */}
                {pois.map((poi) => {
                  const isSelected = selectedPoi?.id === poi.id;
                  const isRouteStart = poi.nodeId && poi.nodeId === fromNodeId;
                  const isRouteEnd = poi.nodeId && poi.nodeId === toNodeId;

                  const pinColor =
                    poi.kind === 'medical'
                      ? '#DC2626'
                      : poi.kind === 'police'
                      ? '#2563EB'
                      : poi.kind === 'sdrf'
                      ? '#D97706'
                      : poi.kind === 'water'
                      ? '#0891B2'
                      : poi.kind === 'shuttle_stop'
                      ? '#1D4ED8'
                      : poi.kind === 'safe_zone'
                      ? '#059669'
                      : poi.status === 'surge_critical'
                      ? '#DC2626'
                      : poi.status === 'congested'
                      ? '#EA580C'
                      : '#16A34A';

                  const radius =
                    poi.kind === 'ghat' ? 12 : poi.kind === 'safe_zone' ? 10 : 8;

                  const shortLabel =
                    poi.kind === 'ghat'
                      ? (language === 'te' && poi.teluguLabel
                          ? poi.teluguLabel
                          : language === 'hi' && poi.hindiLabel
                          ? poi.hindiLabel
                          : poi.label
                        ).split('(')[0].trim()
                      : poi.label.split('(')[0].trim();

                  return (
                    <g
                      key={poi.id}
                      data-poi="true"
                      transform={`translate(${poi.x}, ${poi.y})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPoi(poi);
                      }}
                      className="cursor-pointer"
                    >
                      {(isSelected || isRouteStart || isRouteEnd) && (
                        <circle
                          r={radius + 6}
                          fill="none"
                          stroke={isRouteStart ? '#2563EB' : '#EA580C'}
                          strokeWidth="2.5"
                        />
                      )}
                      <circle
                        r={radius}
                        fill={pinColor}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        y={3.5}
                        fill="#FFFFFF"
                        fontSize={poi.kind === 'ghat' ? 8.5 : 7}
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {poi.kind === 'ghat'
                          ? poi.density ?? ''
                          : poi.kind === 'medical'
                          ? '+'
                          : poi.kind === 'police'
                          ? 'P'
                          : poi.kind === 'shuttle_stop'
                          ? 'B'
                          : poi.kind === 'safe_zone'
                          ? 'S'
                          : '•'}
                      </text>

                      {(!iconicMode || isSelected || poi.kind === 'ghat') && (
                        <text
                          y={radius + 12}
                          fontSize={poi.kind === 'ghat' ? 9.5 : 8}
                          fontWeight="bold"
                          textAnchor="middle"
                          className="fill-slate-900 dark:fill-slate-100 stroke-white dark:stroke-slate-900 pointer-events-none"
                          style={{ paintOrder: 'stroke', strokeWidth: 3 }}
                        >
                          {shortLabel}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Device GPS Position Dot */}
                {gpsPosition && (
                  <g transform={`translate(${gpsPosition.x}, ${gpsPosition.y})`}>
                    <circle r="14" fill="#2563EB" fillOpacity="0.22" />
                    <circle r="6" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
                  </g>
                )}
              </svg>

              {/* Corner Map Readout Overlay */}
              <div className="absolute top-3 left-3 px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-200 shadow-sm pointer-events-none">
                <span>Z{zoomLevel}</span>
                <span aria-hidden="true"> · </span>
                <span>{visibleTiles.length} tiles</span>
                <span aria-hidden="true"> · </span>
                <span>{cachedPack ? 'Local Cache' : 'Live Vector'}</span>
              </div>

              {/* Selected Feature Inspector Popover */}
              {selectedPoi && (
                <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-lg space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        {selectedPoi.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        {selectedPoi.kind.replace('_', ' ')}
                        {selectedPoi.waterDepthFt ? ` · Depth ${selectedPoi.waterDepthFt}ft` : ''}
                        {selectedPoi.waitTimeMins !== undefined
                          ? ` · Wait ${selectedPoi.waitTimeMins}m`
                          : ''}
                        {selectedPoi.phone ? ` · Call ${selectedPoi.phone}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPoi(null)}
                      className="text-xs font-bold text-slate-400 hover:text-slate-900 dark:hover:text-white px-1.5 py-0.5 cursor-pointer"
                      aria-label="Close feature details"
                    >
                      ×
                    </button>
                  </div>

                  {selectedPoi.distanceNote && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {selectedPoi.distanceNote}
                    </p>
                  )}

                  {selectedPoi.nodeId && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setFromNodeId(selectedPoi.nodeId!)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-[11px] font-bold cursor-pointer"
                      >
                        Set Start
                      </button>
                      <button
                        type="button"
                        onClick={() => setToNodeId(selectedPoi.nodeId!)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Navigate Here
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Compact Vector Map Legend Strip */}
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              Safe Ghat
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              Surge / 108 Medical
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              Police / Shuttle
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-orange-600 inline-block" />
              Offline Walk Route
            </span>
          </div>
        </div>

        {/* Right 4 Cols: 100% Offline Pedestrian Routing & Turn-by-Turn Directions */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Offline Turn-by-Turn Route
              </h3>
            </div>

            <button
              type="button"
              onClick={handleRouteToCalmestGhat}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              Calmest Ghat
            </button>
          </div>

          {/* Start & End Selectors */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="offline-route-from"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
              >
                Start Location (Landmark / Hub)
              </label>
              <select
                id="offline-route-from"
                value={fromNodeId}
                onChange={(e) => setFromNodeId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {(activePack || previewPack).nodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="offline-route-to"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
              >
                Destination Ghat / Assembly Zone
              </label>
              <select
                id="offline-route-to"
                value={toNodeId}
                onChange={(e) => setToNodeId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {(activePack || previewPack).nodes.map((node) => {
                  const matchingGhat = ghats.find((g) => g.id === node.id);
                  const displayName = matchingGhat
                    ? getLocalizedGhatName(matchingGhat, language)
                    : node.label;
                  return (
                    <option key={node.id} value={node.id}>
                      {displayName}
                    </option>
                  );
                })}
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={avoidCongested}
                onChange={(e) => setAvoidCongested(e.target.checked)}
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              <span>Avoid blocked barricades &amp; surge zones</span>
            </label>
          </div>

          {/* Route Summary Metrics & Voice Button */}
          {offlineRoute.found ? (
            <>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {offlineRoute.totalDistanceM} m · ~{offlineRoute.totalWalkMins} min walk
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {offlineRoute.steps.length} walking segments
                    {offlineRoute.avoidedHazardCount > 0
                      ? ` · ${offlineRoute.avoidedHazardCount} barricades bypassed`
                      : ''}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={speakOfflineDirections}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    isTtsSpeaking && ttsActiveAlertId === 'offline-route-voice'
                      ? 'bg-red-600 text-white'
                      : 'bg-orange-600 hover:bg-orange-500 text-white'
                  }`}
                  aria-label="Speak offline walking directions"
                >
                  {isTtsSpeaking && ttsActiveAlertId === 'offline-route-voice' ? (
                    <Square className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  {!iconicMode && (
                    <span>
                      {isTtsSpeaking && ttsActiveAlertId === 'offline-route-voice'
                        ? 'Stop'
                        : 'Listen'}
                    </span>
                  )}
                </button>
              </div>

              {/* Step-by-step Corridor List */}
              <ol className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
                {offlineRoute.steps.map((step) => (
                  <li
                    key={`${step.fromId}-${step.toId}`}
                    className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Footprints className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                        <span>
                          {step.stepNumber}. {step.roadName}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                        {step.distanceM}m · {step.bearing}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                      <span className="truncate">
                        {step.fromLabel} <ArrowRight className="w-3 h-3 inline" /> {step.toLabel}
                      </span>
                      {step.mobilityFriendly && (
                        <span
                          className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0"
                          title="Wheelchair & Elder accessible corridor"
                        >
                          <Accessibility className="w-3 h-3" />
                          Wide
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {fromNodeId === toNodeId
                  ? 'Select two different locations to compute an offline walking path.'
                  : 'No open path found with current barricade locks. Try unchecking surge avoidance.'}
              </span>
            </div>
          )}

          {/* 24/7 Emergency Short-Dial Strip */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <a
              href="tel:108"
              className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-mono font-bold text-center flex items-center justify-center gap-1"
            >
              <HeartPulse className="w-3.5 h-3.5" />
              108
            </a>
            <a
              href="tel:112"
              className="flex-1 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 text-white font-mono font-bold text-center flex items-center justify-center gap-1"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              112
            </a>
            <a
              href="tel:1077"
              className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold text-center"
            >
              1077
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
