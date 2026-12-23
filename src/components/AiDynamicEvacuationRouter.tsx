import React, { useState, useEffect, useMemo } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  AiEvacuationRoutePlan,
  EvacuationHazardType,
  EvacuationHazardZone,
} from '../types';
import {
  EVACUATION_NETWORKS,
  computeDynamicEvacuationCorridors,
} from '../lib/evacuationGraph';
import { ttsService } from '../services/ttsService';
import { authorizedFetch } from '../lib/liveSyncService';
import {
  Route,
  AlertTriangle,
  Ambulance,
  Ban,
  ShieldCheck,
  Navigation,
  Users,
  Clock,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Send,
  CheckCircle2,
  RefreshCw,
  Plus,
  Compass,
  Accessibility,
  ArrowRight,
  Radio,
} from 'lucide-react';

interface AiDynamicEvacuationRouterProps {
  onSelectGhatOnMap?: (ghatId: string) => void;
}

export const AiDynamicEvacuationRouter: React.FC<AiDynamicEvacuationRouterProps> = () => {
  const {
    event,
    ghats,
    incidents,
    addAuditLog,
    sendLocalPushNotification,
    language: appLanguage,
  } = usePushkar();

  const network = useMemo(
    () => EVACUATION_NETWORKS[event] || EVACUATION_NETWORKS.godavari,
    [event]
  );

  // Rank ghats by density descending so critical congestion leads
  const sortedGhats = useMemo(
    () => [...ghats].sort((a, b) => b.density - a.density),
    [ghats]
  );

  const [sourceGhatId, setSourceGhatId] = useState<string>(
    sortedGhats[0]?.id || 'kotilingala-ghat'
  );

  // Sync source ghat when switching between Godavari and Maha Kumbh
  useEffect(() => {
    if (sortedGhats.length > 0 && !sortedGhats.some((g) => g.id === sourceGhatId)) {
      setSourceGhatId(sortedGhats[0].id);
    }
  }, [event, sortedGhats, sourceGhatId]);

  const sourceGhat = useMemo(
    () => ghats.find((g) => g.id === sourceGhatId) || sortedGhats[0],
    [ghats, sortedGhats, sourceGhatId]
  );

  // Hazard state initialized per event
  const [hazards, setHazards] = useState<EvacuationHazardZone[]>(
    () => EVACUATION_NETWORKS[event]?.defaultHazards || []
  );

  useEffect(() => {
    setHazards(EVACUATION_NETWORKS[event]?.defaultHazards || []);
    setRouteDispatched(false);
  }, [event]);

  // Evacuation parameters
  const [evacuationSharePct, setEvacuationSharePct] = useState<number>(35);
  const [mobilityPriority, setMobilityPriority] = useState<'standard' | 'elderly_wheelchair'>(
    'standard'
  );
  const [focusedCorridor, setFocusedCorridor] = useState<'both' | 'primary' | 'secondary'>('both');

  // Custom Hazard Injection Form
  const [showAddHazard, setShowAddHazard] = useState<boolean>(false);
  const [newHazardEdgeKey, setNewHazardEdgeKey] = useState<string>(
    network.edges[0]?.edgeKey || ''
  );
  const [newHazardType, setNewHazardType] = useState<EvacuationHazardType>('road_blockage');

  useEffect(() => {
    setNewHazardEdgeKey(network.edges[0]?.edgeKey || '');
  }, [network]);

  // AI Plan State
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [evacuationPlan, setEvacuationPlan] = useState<AiEvacuationRoutePlan | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [routeDispatched, setRouteDispatched] = useState<boolean>(false);

  // PA Audio Guidance State
  const [guidanceLang, setGuidanceLang] = useState<'te' | 'hi' | 'mr' | 'en'>(
    appLanguage === 'te' || appLanguage === 'hi' || appLanguage === 'mr' ? appLanguage : 'en'
  );
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [copiedGuidance, setCopiedGuidance] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      ttsService.stop();
    };
  }, []);

  const headcountToEvacuate = useMemo(() => {
    const count = sourceGhat?.currentCount || 15000;
    return Math.max(500, Math.round((count * evacuationSharePct) / 100));
  }, [sourceGhat, evacuationSharePct]);

  // Instant Dijkstra safe-path computation on client for immediate map responsiveness
  const liveGraphCorridors = useMemo(() => {
    if (!sourceGhat) return null;
    return computeDynamicEvacuationCorridors({
      event,
      sourceGhat,
      hazards,
      headcountToEvacuate,
      mobilityPriority,
    });
  }, [event, sourceGhat, hazards, headcountToEvacuate, mobilityPriority]);

  // Call Server-Side Gemini 4 Hydrogen Evacuation Router
  const calculateAiEvacuationRoutes = async () => {
    if (!sourceGhat || !liveGraphCorridors) return;
    setIsCalculating(true);
    setErrorMsg(null);
    setRouteDispatched(false);

    try {
      const activeHazards = hazards.filter((h) => h.active);
      const res = await authorizedFetch('/api/crowd/evacuation-router', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ghatId: sourceGhat.id,
          ghatName: sourceGhat.name,
          density: sourceGhat.density,
          currentCount: sourceGhat.currentCount,
          capacity: sourceGhat.capacity,
          headcountToEvacuate,
          mobilityPriority,
          activeHazards,
          computedPrimaryCorridor: liveGraphCorridors.primaryCorridor,
          computedSecondaryCorridor: liveGraphCorridors.secondaryCorridor,
        }),
      });

      if (!res.ok) {
        throw new Error(`Evacuation Router returned HTTP ${res.status}`);
      }

      const plan: AiEvacuationRoutePlan = await res.json();
      setEvacuationPlan(plan);
    } catch (err: any) {
      console.error('Evacuation router calculation failed:', err);
      setErrorMsg(err?.message || 'Unable to compute AI evacuation route plan');
    } finally {
      setIsCalculating(false);
    }
  };

  // Recalculate whenever source ghat, hazards, mobility mode, or event changes
  useEffect(() => {
    calculateAiEvacuationRoutes();
  }, [sourceGhatId, hazards, mobilityPriority, event]);

  const toggleHazardActive = (hazardId: string) => {
    setHazards((prev) =>
      prev.map((h) => (h.id === hazardId ? { ...h, active: !h.active } : h))
    );
  };

  const handleAddCustomHazard = () => {
    const edge = network.edges.find((e) => e.edgeKey === newHazardEdgeKey);
    if (!edge) return;
    const fromNode = network.nodes.find((n) => n.id === edge.from);
    const toNode = network.nodes.find((n) => n.id === edge.to);
    const midX = ((fromNode?.x ?? 35) + (toNode?.x ?? 45)) / 2;
    const midY = ((fromNode?.y ?? 45) + (toNode?.y ?? 55)) / 2;

    const isEmergency =
      newHazardType === 'emergency_vehicle_zone' || newHazardType === 'vip_sterile_corridor';

    const newHazard: EvacuationHazardZone = {
      id: `haz-custom-${Date.now().toString().slice(-5)}`,
      name: isEmergency
        ? `Emergency Vehicle Lane: ${edge.roadName}`
        : `Road Blockage: ${edge.roadName}`,
      type: newHazardType,
      blockedEdgeKey: edge.edgeKey,
      locationDesc: `${fromNode?.label || edge.from} ↔ ${toNode?.label || edge.to}`,
      coordinates: { x: midX, y: midY },
      severity: isEmergency ? 'sterile_emergency' : 'blocked',
      active: true,
      notes: isEmergency
        ? 'Active 108 Ambulance / SDRF Fire vehicle priority zone — keep pedestrians clear.'
        : 'Live perimeter blockage reported by field command unit.',
    };

    setHazards((prev) => [newHazard, ...prev]);
    setShowAddHazard(false);
  };

  const activeGuidanceScript = useMemo(() => {
    const g = evacuationPlan?.multilingualGuidance;
    if (!g) return '';
    return g[guidanceLang] || g.en;
  }, [evacuationPlan, guidanceLang]);

  const handleToggleTts = async () => {
    if (isSpeaking) {
      ttsService.stop();
      setIsSpeaking(false);
      return;
    }
    if (!activeGuidanceScript) return;
    setIsSpeaking(true);
    try {
      await ttsService.speak(activeGuidanceScript, guidanceLang, {
        speed: 0.85,
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    } catch {
      setIsSpeaking(false);
    }
  };

  const handleCopyGuidance = () => {
    if (!activeGuidanceScript) return;
    navigator.clipboard.writeText(activeGuidanceScript);
    setCopiedGuidance(true);
    setTimeout(() => setCopiedGuidance(false), 2200);
  };

  const handleDispatchCorridorPlan = () => {
    if (!evacuationPlan || !sourceGhat) return;
    setRouteDispatched(true);

    addAuditLog({
      agency: 'police_sdrf',
      officerName: 'Central Command Router',
      designation: 'Evacuation Corridor Officer',
      action: `Activated Evacuation Corridor ${evacuationPlan.primaryCorridor.corridorId} (${evacuationPlan.primaryCorridor.routeName})`,
      sector: sourceGhat.name,
      justification: `Relocating ~${evacuationPlan.headcountToEvacuate.toLocaleString()} pilgrims avoiding ${evacuationPlan.activeBlockagesCount} blockage(s) and clearing ${evacuationPlan.emergencyZonesClearedCount} ambulance zone(s).`,
    });

    sendLocalPushNotification(
      `Evacuation Path Active: ${sourceGhat.name.split('(')[0].trim()}`,
      `Follow ${evacuationPlan.primaryCorridor.routeName}. Keep emergency ambulance lanes completely clear.`,
      'route_diversion',
      sourceGhat.id
    );
  };

  const activeBlockages = hazards.filter(
    (h) => h.active && (h.type === 'road_blockage' || h.type === 'barricade_lock')
  );
  const activeEmergencyZones = hazards.filter(
    (h) => h.active && (h.type === 'emergency_vehicle_zone' || h.type === 'vip_sterile_corridor')
  );

  // Use freshly calculated client corridors for instant SVG geometry + server text enrichment
  const primaryCorridor =
    evacuationPlan?.primaryCorridor || liveGraphCorridors?.primaryCorridor;
  const secondaryCorridor =
    evacuationPlan?.secondaryCorridor || liveGraphCorridors?.secondaryCorridor;

  const activeMedicalOrBlockageIncidents = useMemo(
    () =>
      incidents.filter(
        (i) => i.status !== 'resolved' && (i.type === 'medical' || i.type === 'gate_blockage' || i.type === 'stampede_risk')
      ),
    [incidents]
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls Card (Zero Gradients) */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-700 flex items-center justify-center text-white shrink-0">
              <Route className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
                <span>AI Dynamic Evacuation Router</span>
                <span className="text-xs font-normal text-slate-400">
                  · Obstacle-Aware Pedestrian Exit Pathfinding
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Calculates safe primary and backup pedestrian exit corridors from high-density ghats to open relief plazas while strictly avoiding road blockages and sterile emergency vehicle corridors.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setMobilityPriority((m) =>
                  m === 'standard' ? 'elderly_wheelchair' : 'standard'
                )
              }
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mobilityPriority === 'elderly_wheelchair'
                  ? 'bg-sky-700 border-sky-500 text-white'
                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Accessibility className="w-4 h-4" />
              <span>
                {mobilityPriority === 'elderly_wheelchair'
                  ? 'Wheelchair & Elder Safe: ON'
                  : 'Standard Flow Priority'}
              </span>
            </button>

            <button
              type="button"
              onClick={calculateAiEvacuationRoutes}
              disabled={isCalculating}
              className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isCalculating ? 'animate-spin' : ''}`} />
              <span>{isCalculating ? 'Routing Safe Paths...' : 'Recalculate Safe Exits'}</span>
            </button>
          </div>
        </div>

        {/* High-Density Source Ghat Selector + Evacuation Volume Slider */}
        <div className="pt-4 border-t border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-semibold">Select Origin Ghat for Evacuation Routing</span>
              <span className="font-mono text-[11px] text-slate-500">
                Sorted Highest → Lowest Density
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sortedGhats.map((g) => {
                const isSelected = g.id === sourceGhatId;
                const isCritical = g.density >= 4.0;
                const isElevated = g.density >= 2.8 && g.density < 4.0;

                return (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => setSourceGhatId(g.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-950/70 border-emerald-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">
                        {g.name.split('(')[0].trim()}
                      </span>
                      <span
                        className={`font-mono tabular-nums text-[11px] font-bold shrink-0 ${
                          isCritical
                            ? 'text-red-400'
                            : isElevated
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {g.density.toFixed(1)} /m²
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                      <span>{g.currentCount.toLocaleString()} pax</span>
                      <span>{Math.round((g.currentCount / g.capacity) * 100)}% cap</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Evacuation Volume Target</span>
              <span className="font-mono tabular-nums font-bold text-emerald-400">
                {evacuationSharePct}% ({headcountToEvacuate.toLocaleString()} pax)
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={75}
              step={5}
              value={evacuationSharePct}
              aria-label="Target percentage of ghat crowd to evacuate"
              onChange={(e) => setEvacuationSharePct(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-slate-800 rounded-lg accent-emerald-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>15% Relief</span>
              <span>35% Decongest</span>
              <span>75% Full Clear</span>
            </div>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>Active Incidents Linked:</span>
              <span className="font-mono tabular-nums text-amber-300 font-semibold">
                {activeMedicalOrBlockageIncidents.length} Sector Alerts
              </span>
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-950/70 border border-red-800 rounded-xl text-xs text-red-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Split: Tactical SVG Evacuation Map (Left 7 cols) + Live Blockages & Emergency Vehicle Zones (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Dynamic Pedestrian Exit Vector Map */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-white">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>
                {event === 'godavari' ? 'Rajahmundry Riverfront' : 'Prayagraj Sangam'} Evacuation Grid
              </span>
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-900 border border-slate-800 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setFocusedCorridor('both')}
                className={`px-2.5 py-1 rounded font-semibold whitespace-nowrap cursor-pointer ${
                  focusedCorridor === 'both' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Both Paths
              </button>
              <button
                type="button"
                onClick={() => setFocusedCorridor('primary')}
                className={`px-2.5 py-1 rounded font-semibold whitespace-nowrap cursor-pointer ${
                  focusedCorridor === 'primary' ? 'bg-emerald-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Primary
              </button>
              <button
                type="button"
                onClick={() => setFocusedCorridor('secondary')}
                className={`px-2.5 py-1 rounded font-semibold whitespace-nowrap cursor-pointer ${
                  focusedCorridor === 'secondary' ? 'bg-sky-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Backup
              </button>
            </div>
          </div>

          <div className="relative w-full aspect-[16/10] min-h-[360px] bg-slate-950">
            <svg
              viewBox="0 0 1000 600"
              className="w-full h-full object-cover select-none"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <pattern id="evac-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                </pattern>
                <marker
                  id="evac-arrow-primary"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#10b981" />
                </marker>
                <marker
                  id="evac-arrow-secondary"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#38bdf8" />
                </marker>
              </defs>

              <rect width="1000" height="600" fill="#0f172a" />
              <rect width="1000" height="600" fill="url(#evac-grid)" />

              {/* River Geometry */}
              {event === 'godavari' ? (
                <>
                  <path
                    d="M 120,0 C 220,120 280,260 380,360 C 500,480 680,540 880,600 L 1000,600 L 1000,0 Z"
                    fill="#075985"
                  />
                  <text
                    x="670"
                    y="230"
                    fill="#38bdf8"
                    fontSize="18"
                    fontWeight="bold"
                    opacity="0.35"
                    letterSpacing="4"
                  >
                    GODAVARI RIVER
                  </text>
                </>
              ) : (
                <>
                  <path
                    d="M 0,140 C 260,180 440,240 580,320 L 1000,420 L 1000,0 L 0,0 Z"
                    fill="#075985"
                  />
                  <path
                    d="M 0,480 C 260,440 440,380 580,320 L 1000,420 L 1000,600 L 0,600 Z"
                    fill="#075985"
                  />
                  <text
                    x="690"
                    y="340"
                    fill="#e0f2fe"
                    fontSize="16"
                    fontWeight="bold"
                    opacity="0.35"
                    letterSpacing="3"
                  >
                    TRIVENI SANGAM
                  </text>
                </>
              )}

              {/* Underlying Road & Pedestrian Corridor Mesh */}
              {network.edges.map((edge) => {
                const fromNode = network.nodes.find((n) => n.id === edge.from);
                const toNode = network.nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;
                const x1 = (fromNode.x / 100) * 1000;
                const y1 = (fromNode.y / 100) * 600;
                const x2 = (toNode.x / 100) * 1000;
                const y2 = (toNode.y / 100) * 600;

                const matchingHazard = hazards.find(
                  (h) =>
                    h.active &&
                    (h.blockedEdgeKey === edge.edgeKey ||
                      h.blockedEdgeKey === `${edge.to}__${edge.from}`)
                );

                return (
                  <line
                    key={edge.edgeKey}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={
                      matchingHazard
                        ? matchingHazard.severity === 'sterile_emergency'
                          ? '#f59e0b'
                          : '#dc2626'
                        : '#334155'
                    }
                    strokeWidth={matchingHazard ? 4 : 2}
                    strokeDasharray={matchingHazard ? '6 4' : undefined}
                    strokeOpacity={matchingHazard ? 0.85 : 0.7}
                  />
                );
              })}

              {/* Secondary Backup Evacuation Route */}
              {(focusedCorridor === 'both' || focusedCorridor === 'secondary') &&
                secondaryCorridor &&
                secondaryCorridor.waypoints.length >= 2 && (
                  <polyline
                    points={secondaryCorridor.waypoints
                      .map((w) => `${(w.x / 100) * 1000},${(w.y / 100) * 600}`)
                      .join(' ')}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="4.5"
                    strokeDasharray="9 5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd="url(#evac-arrow-secondary)"
                    opacity="0.88"
                  />
                )}

              {/* Primary Safe Evacuation Route */}
              {(focusedCorridor === 'both' || focusedCorridor === 'primary') &&
                primaryCorridor &&
                primaryCorridor.waypoints.length >= 2 && (
                  <polyline
                    points={primaryCorridor.waypoints
                      .map((w) => `${(w.x / 100) * 1000},${(w.y / 100) * 600}`)
                      .join(' ')}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd="url(#evac-arrow-primary)"
                    opacity="0.96"
                  />
                )}

              {/* Safe Assembly Zones & Inland Junction Nodes */}
              {network.nodes
                .filter((n) => !ghats.some((g) => g.id === n.id))
                .map((node) => {
                  const nx = (node.x / 100) * 1000;
                  const ny = (node.y / 100) * 600;
                  if (node.isSafeZone) {
                    const isPrimaryDest =
                      primaryCorridor?.destinationSafeZone &&
                      node.label.includes(primaryCorridor.destinationSafeZone);
                    return (
                      <g key={node.id} transform={`translate(${nx}, ${ny})`}>
                        <rect
                          x="-13"
                          y="-13"
                          width="26"
                          height="26"
                          rx="6"
                          fill={isPrimaryDest ? '#059669' : '#0f766e'}
                          stroke="#ffffff"
                          strokeWidth={isPrimaryDest ? '2.5' : '1.5'}
                        />
                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="11"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          S
                        </text>
                        <rect
                          x="-70"
                          y="17"
                          width="140"
                          height="18"
                          rx="4"
                          fill="#020617"
                          fillOpacity="0.9"
                          stroke={isPrimaryDest ? '#10b981' : '#334155'}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="29"
                          textAnchor="middle"
                          fill="#f8fafc"
                          fontSize="9.5"
                          fontWeight="bold"
                        >
                          {node.label.replace(' (Safe Zone)', '').slice(0, 22)}
                        </text>
                      </g>
                    );
                  }
                  return (
                    <circle
                      key={node.id}
                      cx={nx}
                      cy={ny}
                      r="5"
                      fill="#64748b"
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                  );
                })}

              {/* Active Road Blockages & Emergency Vehicle Zones */}
              {hazards
                .filter((h) => h.active)
                .map((h) => {
                  const hx = (h.coordinates.x / 100) * 1000;
                  const hy = (h.coordinates.y / 100) * 600;
                  const isEmergency = h.severity === 'sterile_emergency';
                  return (
                    <g key={h.id} transform={`translate(${hx}, ${hy})`}>
                      <circle
                        cx="0"
                        cy="0"
                        r="26"
                        fill={isEmergency ? '#f59e0b' : '#dc2626'}
                        fillOpacity="0.18"
                        stroke={isEmergency ? '#f59e0b' : '#dc2626'}
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="13"
                        fill={isEmergency ? '#d97706' : '#dc2626'}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x="0"
                        y="4"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="11"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {isEmergency ? 'AMB' : '✕'}
                      </text>
                    </g>
                  );
                })}

              {/* Riverfront Ghat Pins (Clickable Origin Selector) */}
              {ghats.map((g) => {
                const gx = (g.coordinates.x / 100) * 1000;
                const gy = (g.coordinates.y / 100) * 600;
                const isSource = g.id === sourceGhatId;
                const pinColor =
                  g.density >= 4.0
                    ? '#dc2626'
                    : g.density >= 2.8
                    ? '#ea580c'
                    : '#16a34a';

                return (
                  <g
                    key={g.id}
                    transform={`translate(${gx}, ${gy})`}
                    className="cursor-pointer"
                    onClick={() => setSourceGhatId(g.id)}
                  >
                    {isSource && (
                      <circle
                        cx="0"
                        cy="0"
                        r="28"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                      />
                    )}
                    <circle
                      cx="0"
                      cy="0"
                      r={isSource ? 18 : 14}
                      fill={pinColor}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10.5"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {g.density.toFixed(1)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Map Legend Strip */}
          <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-300 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-1 bg-emerald-500 inline-block" /> Primary Exit Path
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-1 border-t-2 border-dashed border-sky-400 inline-block" /> Backup Exit Path
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> Blocked Corridor (✕)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" /> Emergency Vehicle Zone (AMB)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Safe Relief Ground (S)
            </span>
          </div>
        </div>

        {/* Right: Active Blockages & Emergency Vehicle Zone Manager */}
        <div className="lg:col-span-5 p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Ban className="w-4 h-4 text-red-400" />
                <span>Road Blockages &amp; Emergency Vehicle Zones</span>
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Toggle obstacles or sterile ambulance lanes to dynamically reroute exits.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddHazard((s) => !s)}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Hazard</span>
            </button>
          </div>

          {showAddHazard && (
            <div className="p-3.5 bg-slate-950 border border-slate-700 rounded-xl space-y-2.5 text-xs">
              <div className="font-semibold text-white">Inject Live Road Blockage / Ambulance Zone</div>
              <div className="space-y-2">
                <select
                  value={newHazardEdgeKey}
                  onChange={(e) => setNewHazardEdgeKey(e.target.value)}
                  className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white"
                >
                  {network.edges.map((e) => (
                    <option key={e.edgeKey} value={e.edgeKey}>
                      {e.roadName} ({e.distanceM}m)
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewHazardType('road_blockage')}
                    className={`py-1.5 px-2.5 rounded-lg border font-semibold cursor-pointer ${
                      newHazardType === 'road_blockage'
                        ? 'bg-red-950 border-red-600 text-red-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    Road Blockage
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewHazardType('emergency_vehicle_zone')}
                    className={`py-1.5 px-2.5 rounded-lg border font-semibold cursor-pointer ${
                      newHazardType === 'emergency_vehicle_zone'
                        ? 'bg-amber-950 border-amber-600 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    Ambulance Zone
                  </button>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddHazard(false)}
                    className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomHazard}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-bold cursor-pointer"
                  >
                    Apply &amp; Reroute
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Hazard Toggle Cards */}
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {hazards.map((h) => {
              const isEmergency =
                h.type === 'emergency_vehicle_zone' || h.type === 'vip_sterile_corridor';

              return (
                <div
                  key={h.id}
                  className={`p-3 rounded-xl border transition-colors ${
                    h.active
                      ? isEmergency
                        ? 'bg-amber-950/30 border-amber-700/70'
                        : 'bg-red-950/30 border-red-800/70'
                      : 'bg-slate-950 border-slate-800 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      {isEmergency ? (
                        <Ambulance
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            h.active ? 'text-amber-400' : 'text-slate-500'
                          }`}
                        />
                      ) : (
                        <Ban
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            h.active ? 'text-red-400' : 'text-slate-500'
                          }`}
                        />
                      )}
                      <div>
                        <div className="text-xs font-bold text-white">{h.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{h.locationDesc}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleHazardActive(h.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                        h.active
                          ? isEmergency
                            ? 'bg-amber-700 border-amber-500 text-white'
                            : 'bg-red-700 border-red-500 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {h.active ? 'Active Lock' : 'Cleared'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 leading-relaxed pl-6">
                    {h.notes}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Emergency Vehicle Sterile Order Summary */}
          {evacuationPlan && (
            <div className="p-3.5 bg-slate-950 border border-amber-800/60 rounded-xl text-xs space-y-1">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <Ambulance className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Emergency Vehicle Zone Clearance Directive</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {evacuationPlan.emergencyVehicleClearanceOrder}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Calculated Primary & Backup Safe Exit Corridors + Multilingual Command Dispatch */}
      {primaryCorridor && secondaryCorridor && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Primary & Backup Corridors (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* AI Hazard Avoidance Summary Banner */}
            {evacuationPlan && (
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Route Computation Summary #{evacuationPlan.planId}</span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-emerald-400">
                      {evacuationPlan.confidenceScore}% Confidence
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {evacuationPlan.hazardAvoidanceSummary}
                  </p>
                </div>

                <div className="flex items-center gap-4 font-mono tabular-nums text-xs shrink-0">
                  <div>
                    <span className="text-[10px] text-slate-400 block">AVOIDED BLOCKS</span>
                    <span className="font-bold text-red-400">{activeBlockages.length}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">STERILE AMB LANES</span>
                    <span className="font-bold text-amber-400">{activeEmergencyZones.length}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Primary Exit Corridor Card */}
              <div className="p-5 bg-slate-900 border border-emerald-700/70 rounded-2xl space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <div className="text-[11px] font-mono text-emerald-400 font-bold">
                      PRIMARY SAFE EXIT · {primaryCorridor.corridorId}
                    </div>
                    <h4 className="text-sm font-bold text-white mt-0.5">
                      {primaryCorridor.routeName}
                    </h4>
                  </div>
                  <Navigation className="w-5 h-5 text-emerald-400 shrink-0" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 block">CLEAR TIME</span>
                    <span className="font-bold text-emerald-400 text-sm">
                      {primaryCorridor.estimatedClearanceMins} min
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 block">DISTANCE</span>
                    <span className="font-bold text-white text-sm">
                      {primaryCorridor.walkingDistanceM} m
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 block">THROUGHPUT</span>
                    <span className="font-bold text-sky-400 text-sm">
                      {primaryCorridor.maxThroughputPpm}/m
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-slate-300">Turn-by-Turn Exit Directives</div>
                  <ol className="space-y-1.5 text-slate-300">
                    {primaryCorridor.turnByTurnDirectives.map((step, idx) => (
                      <li
                        key={idx}
                        className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg leading-relaxed flex items-start gap-2"
                      >
                        <span className="font-mono text-emerald-400 font-bold shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between gap-2">
                  <span>{primaryCorridor.bottleneckCheck}</span>
                  <span className="font-mono tabular-nums text-emerald-300 shrink-0">
                    {primaryCorridor.marshalStationsNeeded} Marshals
                  </span>
                </div>
              </div>

              {/* Secondary Backup Corridor Card */}
              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <div className="text-[11px] font-mono text-sky-400 font-bold">
                      BACKUP CORRIDOR · {secondaryCorridor.corridorId}
                    </div>
                    <h4 className="text-sm font-bold text-white mt-0.5">
                      {secondaryCorridor.routeName}
                    </h4>
                  </div>
                  <ArrowRight className="w-5 h-5 text-sky-400 shrink-0" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 block">CLEAR TIME</span>
                    <span className="font-bold text-sky-400 text-sm">
                      {secondaryCorridor.estimatedClearanceMins} min
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 block">DISTANCE</span>
                    <span className="font-bold text-white text-sm">
                      {secondaryCorridor.walkingDistanceM} m
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-400 block">THROUGHPUT</span>
                    <span className="font-bold text-slate-200 text-sm">
                      {secondaryCorridor.maxThroughputPpm}/m
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-slate-300">Overflow Redirection Steps</div>
                  <ol className="space-y-1.5 text-slate-300">
                    {secondaryCorridor.turnByTurnDirectives.map((step, idx) => (
                      <li
                        key={idx}
                        className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg leading-relaxed flex items-start gap-2"
                      >
                        <span className="font-mono text-sky-400 font-bold shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between gap-2">
                  <span>{secondaryCorridor.bottleneckCheck}</span>
                  <span className="font-mono tabular-nums text-sky-300 shrink-0">
                    {secondaryCorridor.marshalStationsNeeded} Marshals
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Multilingual Pedestrian PA Guidance & Official Corridor Activation */}
          <div className="lg:col-span-4 p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" />
                <h4 className="text-sm font-bold text-white">Pedestrian Exit Broadcast</h4>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Megaphone Ready</span>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
              {(['te', 'hi', 'mr', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    ttsService.stop();
                    setIsSpeaking(false);
                    setGuidanceLang(code);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    guidanceLang === code
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {code === 'te'
                    ? 'తెలుగు'
                    : code === 'hi'
                    ? 'हिंदी'
                    : code === 'mr'
                    ? 'मराठी'
                    : 'EN'}
                </button>
              ))}
            </div>

            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 leading-relaxed min-h-[110px]">
              {activeGuidanceScript || 'Calculating multilingual pedestrian exit instructions...'}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleTts}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isSpeaking
                    ? 'bg-red-700 hover:bg-red-600 text-white'
                    : 'bg-blue-700 hover:bg-blue-600 text-white'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Stop Voice</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak Guidance</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyGuidance}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedGuidance ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={handleDispatchCorridorPlan}
                disabled={routeDispatched}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  routeDispatched
                    ? 'bg-emerald-800 text-emerald-100 cursor-default'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {routeDispatched ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Evacuation Corridors Active &amp; Logged</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Activate Evacuation Corridor &amp; Alert Units</span>
                  </>
                )}
              </button>
              <p className="text-[11px] text-slate-500 text-center">
                Logs directive to Multi-Agency Audit Trail and notifies riverfront marshal teams.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
