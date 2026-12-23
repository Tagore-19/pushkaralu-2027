import React, { useMemo, useState, useEffect } from 'react';
import {
  Route,
  MapPin,
  CheckCircle2,
  CalendarClock,
  BookOpen,
  Camera,
  Mic,
  Tag,
  QrCode,
  AlertTriangle,
  Navigation,
  Clock,
  Compass,
  Sparkles,
  ArrowRight,
  List,
  Waves,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  buildPilgrimPath,
  GhatActivityEvent,
  PilgrimPathStop,
} from '../lib/pilgrimPath';
import { CrowdStatus, GhatSector } from '../types';

interface PilgrimPathSectionProps {
  onNavigateTab: (tab: string) => void;
  onBookSlot: () => void;
  onOpenDateInTracker: (dateKey: string) => void;
  onOpenDailyRituals: () => void;
}

type PathViewMode = 'corridor' | 'timeline';
type CorridorFilter = 'all' | 'visited' | 'upcoming';

function formatCrowdLabel(status: CrowdStatus): { label: string; className: string } {
  switch (status) {
    case 'nominal':
      return {
        label: 'Nominal Flow',
        className: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'moderate':
      return {
        label: 'Moderate Crowd',
        className: 'text-amber-700 dark:text-amber-400',
      };
    case 'congested':
      return {
        label: 'Congested',
        className: 'text-orange-700 dark:text-orange-400',
      };
    default:
      return {
        label: 'Surge Alert',
        className: 'text-red-700 dark:text-red-400',
      };
  }
}

function getEventIcon(kind: GhatActivityEvent['kind']) {
  switch (kind) {
    case 'gate_checkin':
      return QrCode;
    case 'dip_pass':
      return CalendarClock;
    case 'sankalpa_tag':
      return Tag;
    case 'ritual_journal':
      return BookOpen;
    case 'memory_photo':
      return Camera;
    case 'geo_checkin':
      return MapPin;
    default:
      return AlertTriangle;
  }
}

function getLocalizedGhatSubtitle(ghat: GhatSector, lang: 'en' | 'te' | 'hi' | 'mr'): string {
  if (lang === 'te') return ghat.teluguName;
  if (lang === 'hi') return ghat.hindiName;
  if (lang === 'mr') return ghat.marathiName || ghat.hindiName;
  return ghat.mapDescription;
}

export const PilgrimPathSection: React.FC<PilgrimPathSectionProps> = ({
  onNavigateTab,
  onBookSlot,
  onOpenDateInTracker,
  onOpenDailyRituals,
}) => {
  const {
    ghats,
    event,
    language,
    dailyRitualRecord,
    myPasses,
    pilgrimTags,
    sosFeedbackReports,
    pushNotifications,
    setActiveRouteGhat,
  } = usePushkar();

  const [viewMode, setViewMode] = useState<PathViewMode>('corridor');
  const [corridorFilter, setCorridorFilter] = useState<CorridorFilter>('all');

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

  // Default selected Ghat: latest visited/planned Ghat or first Ghat on corridor
  const [selectedGhatId, setSelectedGhatId] = useState<string>(() => {
    const latest =
      pathSummary.visitedPathOrder[pathSummary.visitedPathOrder.length - 1];
    return latest?.ghat.id || pathSummary.stops[0]?.ghat.id || '';
  });

  // Keep selectedGhatId valid when switching events (Godavari <-> Kumbh)
  useEffect(() => {
    if (!pathSummary.stops.some((s) => s.ghat.id === selectedGhatId)) {
      const latest =
        pathSummary.visitedPathOrder[pathSummary.visitedPathOrder.length - 1];
      setSelectedGhatId(latest?.ghat.id || pathSummary.stops[0]?.ghat.id || '');
    }
  }, [pathSummary, selectedGhatId]);

  const filteredStops = useMemo(() => {
    if (corridorFilter === 'visited') {
      return pathSummary.stops.filter((s) => s.visitStatus !== 'unvisited');
    }
    if (corridorFilter === 'upcoming') {
      return pathSummary.stops.filter((s) => s.visitStatus === 'unvisited');
    }
    return pathSummary.stops;
  }, [pathSummary.stops, corridorFilter]);

  const selectedStop: PilgrimPathStop | null = useMemo(
    () =>
      pathSummary.stops.find((s) => s.ghat.id === selectedGhatId) ||
      pathSummary.stops[0] ||
      null,
    [pathSummary.stops, selectedGhatId]
  );

  // Precompute clean river corridor SVG node coordinates evenly distributed horizontally with gentle river meander
  const svgLayout = useMemo(() => {
    const count = Math.max(1, pathSummary.stops.length);
    const width = 820;
    const padX = 78;
    const spanX = width - padX * 2;

    const nodePositions = new Map<
      string,
      { x: number; y: number; labelAbove: boolean }
    >();

    pathSummary.stops.forEach((stop, idx) => {
      const ratio = count === 1 ? 0.5 : idx / (count - 1);
      const x = Math.round(padX + ratio * spanX);
      // Gentle alternating S-curve along river bank
      const waveOffsets = [104, 152, 118, 156, 108, 146];
      const y = waveOffsets[idx % waveOffsets.length];
      nodePositions.set(stop.ghat.id, {
        x,
        y,
        labelAbove: idx % 2 === 0,
      });
    });

    // Build smooth cubic curve passing gently through the corridor waypoints
    const pts = pathSummary.stops
      .map((s) => nodePositions.get(s.ghat.id))
      .filter((p): p is { x: number; y: number; labelAbove: boolean } => Boolean(p));

    let riverPathD = 'M 30 130 L 790 130';
    if (pts.length >= 2) {
      const segments: string[] = [`M ${Math.max(18, pts[0].x - 44)} ${pts[0].y + 8}`];
      segments.push(`L ${pts[0].x} ${pts[0].y}`);
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const midX = (p0.x + p1.x) / 2;
        segments.push(`C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`);
      }
      const last = pts[pts.length - 1];
      segments.push(`L ${Math.min(802, last.x + 44)} ${last.y - 6}`);
      riverPathD = segments.join(' ');
    }

    // Build chronological pilgrim travel polyline connecting visited/planned stops in visitOrder
    const visitedPts = pathSummary.visitedPathOrder
      .map((s) => nodePositions.get(s.ghat.id))
      .filter((p): p is { x: number; y: number; labelAbove: boolean } => Boolean(p));

    return {
      width,
      height: 260,
      nodePositions,
      riverPathD,
      visitedPts,
    };
  }, [pathSummary.stops, pathSummary.visitedPathOrder]);

  const firstVisitedStop = pathSummary.visitedPathOrder[0];
  const latestVisitedStop =
    pathSummary.visitedPathOrder[pathSummary.visitedPathOrder.length - 1];

  const riverTitle =
    event === 'godavari'
      ? 'Godavari Sacred Corridor'
      : 'Sangam & Yamuna Corridor';

  return (
    <section
      id="pilgrim-path-timeline"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Route className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {getLocalizedText(
                {
                  en: 'Pilgrim Path · Ghat Journey Timeline',
                  te: 'యాత్రా మార్గం · ఘాట్ సందర్శన క్రమం',
                  hi: 'तीर्थ पथ · घाट यात्रा क्रम',
                  mr: 'तीर्थ पथ · घाट प्रवास क्रम',
                },
                language
              )}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              · {riverTitle}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Interactive river journey mapping Ghats visited across turnstile gate check-ins, ritual journals, photos, holy dip slots, and Sankalpa tags.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Corridor Filter */}
          {viewMode === 'corridor' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
              {(
                [
                  { id: 'all', label: `All (${pathSummary.totalGhatsCount})` },
                  {
                    id: 'visited',
                    label: `Visited (${pathSummary.visitedCount + pathSummary.plannedOnlyCount})`,
                  },
                  {
                    id: 'upcoming',
                    label: `Explore (${
                      pathSummary.totalGhatsCount -
                      pathSummary.visitedCount -
                      pathSummary.plannedOnlyCount
                    })`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCorridorFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    corridorFilter === f.id
                      ? 'bg-slate-900 text-white dark:bg-orange-600'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {/* Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('corridor')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'corridor'
                  ? 'bg-slate-900 text-white dark:bg-blue-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Waves className="w-3.5 h-3.5" />
              <span>River Path</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                viewMode === 'timeline'
                  ? 'bg-slate-900 text-white dark:bg-blue-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Activity Log ({pathSummary.chronologicalEvents.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Ghats Visited / Linked
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-xl font-black text-emerald-700 dark:text-emerald-400">
              {pathSummary.visitedCount + pathSummary.plannedOnlyCount}
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
              / {pathSummary.totalGhatsCount} Ghats
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {pathSummary.visitedCount} verified · {pathSummary.plannedOnlyCount} planned
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Corridor Explored
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-xl font-black text-orange-700 dark:text-orange-400">
              {pathSummary.explorationPercent}%
            </span>
          </div>
          <div className="mt-1.5 w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-600 rounded-full transition-all duration-300"
              style={{ width: `${pathSummary.explorationPercent}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Check-Ins &amp; Journal Logs
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-black text-slate-900 dark:text-white">
            {pathSummary.chronologicalEvents.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {pathSummary.totalVerifiedEvents} verified visits / entries
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Pilgrim Trail Span
          </div>
          <div className="mt-1 font-bold text-slate-900 dark:text-white truncate">
            {firstVisitedStop && latestVisitedStop
              ? firstVisitedStop.ghat.id === latestVisitedStop.ghat.id
                ? firstVisitedStop.shortName
                : `${firstVisitedStop.shortName} → ${latestVisitedStop.shortName}`
              : 'Ready to Begin'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {latestVisitedStop
              ? `Latest: ${latestVisitedStop.lastVisitedDisplay || 'Recorded'}`
              : 'Reserve a dip pass or save a journal'}
          </div>
        </div>
      </div>

      {viewMode === 'corridor' ? (
        <div className="space-y-4">
          {/* Interactive SVG Sacred River Path Canvas */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" />
                  <span>Visited / Logged ({pathSummary.visitedCount})</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                  <span>Planned / Tagged ({pathSummary.plannedOnlyCount})</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full border-2 border-slate-400 bg-white dark:bg-slate-900 inline-block" />
                  <span>Unvisited Ghat</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 h-0.5 bg-orange-600 inline-block" />
                  <span>Your Travel Sequence</span>
                </span>
              </div>
              <span className="text-slate-500 dark:text-slate-400">
                Click any Ghat milestone to inspect activity logs
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgLayout.width} ${svgLayout.height}`}
                className="w-full min-w-[640px] h-auto select-none"
                role="img"
                aria-label="Interactive Pilgrim Path river corridor visualization showing visited and upcoming Ghats"
              >
                <defs>
                  <marker
                    id="pilgrim-trail-arrow"
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#ea580c" />
                  </marker>
                </defs>

                {/* Upstream / Downstream Bank Orientation Labels */}
                <text
                  x="16"
                  y="24"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-bold uppercase tracking-wider"
                >
                  Upstream Bank
                </text>
                <text
                  x={svgLayout.width - 118}
                  y="24"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-bold uppercase tracking-wider"
                >
                  Downstream Bank
                </text>

                {/* Sacred River Water Ribbon (No Gradients - Solid Clean Stroke) */}
                <path
                  d={svgLayout.riverPathD}
                  fill="none"
                  className="stroke-sky-200/80 dark:stroke-sky-950"
                  strokeWidth="38"
                  strokeLinecap="round"
                />
                <path
                  d={svgLayout.riverPathD}
                  fill="none"
                  className="stroke-sky-400/50 dark:stroke-sky-700/60"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />

                {/* Chronological Pilgrim Travel Trail connecting Visited Stops in Order */}
                {svgLayout.visitedPts.length >= 2 &&
                  svgLayout.visitedPts.slice(0, -1).map((pt, idx) => {
                    const next = svgLayout.visitedPts[idx + 1];
                    const midX = (pt.x + next.x) / 2;
                    const curvePeakY = Math.min(pt.y, next.y) - 36;
                    return (
                      <path
                        key={`trail-${idx}`}
                        d={`M ${pt.x} ${pt.y} Q ${midX} ${curvePeakY} ${next.x} ${next.y}`}
                        fill="none"
                        stroke="#ea580c"
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                        markerEnd="url(#pilgrim-trail-arrow)"
                      />
                    );
                  })}

                {/* Corridor Ghat Waypoint Nodes */}
                {pathSummary.stops.map((stop) => {
                  const pos = svgLayout.nodePositions.get(stop.ghat.id);
                  if (!pos) return null;

                  const isSelected = selectedStop?.ghat.id === stop.ghat.id;
                  const isVisited = stop.visitStatus === 'visited';
                  const isPlanned = stop.visitStatus === 'planned';

                  const nodeFill = isVisited
                    ? '#059669'
                    : isPlanned
                    ? '#d97706'
                    : '#ffffff';
                  const nodeStroke = isSelected
                    ? '#ea580c'
                    : isVisited
                    ? '#047857'
                    : isPlanned
                    ? '#b45309'
                    : '#64748b';
                  const textY = pos.labelAbove ? pos.y - 30 : pos.y + 38;
                  const subTextY = pos.labelAbove ? pos.y - 18 : pos.y + 51;

                  const matchesFilter =
                    corridorFilter === 'all' ||
                    (corridorFilter === 'visited' && stop.visitStatus !== 'unvisited') ||
                    (corridorFilter === 'upcoming' && stop.visitStatus === 'unvisited');

                  return (
                    <g
                      key={stop.ghat.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${stop.shortName}, ${
                        isVisited
                          ? `Visited stop #${stop.visitOrder}, ${stop.events.length} logs`
                          : isPlanned
                          ? `Planned stop #${stop.visitOrder}`
                          : 'Not yet visited'
                      }`}
                      onClick={() => setSelectedGhatId(stop.ghat.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedGhatId(stop.ghat.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                      opacity={matchesFilter ? 1 : 0.35}
                    >
                      {/* Active selection focus ring */}
                      {isSelected && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="22"
                          fill="none"
                          stroke="#ea580c"
                          strokeWidth="2.5"
                          strokeDasharray="4 3"
                        />
                      )}

                      {/* Node Circle */}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={isSelected ? 16 : 14}
                        fill={nodeFill}
                        stroke={nodeStroke}
                        strokeWidth={isSelected ? 3 : 2.5}
                      />

                      {/* Step / Sequence Number */}
                      <text
                        x={pos.x}
                        y={pos.y + 4}
                        textAnchor="middle"
                        className={`text-[11px] font-black font-mono ${
                          isVisited || isPlanned
                            ? 'fill-white'
                            : 'fill-slate-600'
                        }`}
                      >
                        {stop.visitOrder ?? stop.corridorOrder}
                      </text>

                      {/* Primary Short Name Label */}
                      <text
                        x={pos.x}
                        y={textY}
                        textAnchor="middle"
                        className={`text-[11px] font-bold ${
                          isSelected
                            ? 'fill-orange-700 dark:fill-orange-400'
                            : 'fill-slate-900 dark:fill-slate-100'
                        }`}
                      >
                        {stop.shortName}
                      </text>

                      {/* Subtitle Activity Meta */}
                      <text
                        x={pos.x}
                        y={subTextY}
                        textAnchor="middle"
                        className="text-[10px] font-medium fill-slate-500 dark:fill-slate-400"
                      >
                        {isVisited
                          ? `${stop.events.length} ${
                              stop.events.length === 1 ? 'log' : 'logs'
                            } · ${stop.ghat.waitTimeMins}m wait`
                          : isPlanned
                          ? `Planned · ${stop.ghat.waitTimeMins}m wait`
                          : `Explore · ${stop.ghat.waitTimeMins}m wait`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Interactive Waypoint Stepper Cards + Selected Waypoint Detail Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left 5 Cols: Corridor Waypoint Selector List */}
            <div className="lg:col-span-5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                Corridor Waypoints ({filteredStops.length})
              </div>

              {filteredStops.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  No Ghats match the selected filter.
                </div>
              ) : (
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {filteredStops.map((stop) => {
                    const isSelected = selectedStop?.ghat.id === stop.ghat.id;
                    const crowdMeta = formatCrowdLabel(stop.ghat.status);
                    return (
                      <button
                        key={stop.ghat.id}
                        type="button"
                        onClick={() => setSelectedGhatId(stop.ghat.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-500 dark:border-orange-500'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg font-mono text-xs font-black flex items-center justify-center shrink-0 ${
                              stop.visitStatus === 'visited'
                                ? 'bg-emerald-600 text-white'
                                : stop.visitStatus === 'planned'
                                ? 'bg-amber-500 text-white'
                                : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {stop.visitOrder ?? stop.corridorOrder}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {stop.shortName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
                              <span>
                                {stop.visitStatus === 'visited'
                                  ? `Visited (#${stop.visitOrder})`
                                  : stop.visitStatus === 'planned'
                                  ? `Planned (#${stop.visitOrder})`
                                  : 'Not yet visited'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={crowdMeta.className}>{crowdMeta.label}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono tabular-nums text-xs font-bold text-slate-800 dark:text-slate-200">
                            {stop.events.length} {stop.events.length === 1 ? 'log' : 'logs'}
                          </div>
                          <div className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400">
                            {stop.ghat.waitTimeMins}m wait
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 7 Cols: Selected Ghat Waypoint Detail Inspector */}
            {selectedStop && (
              <div className="lg:col-span-7 p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedStop.visitStatus === 'visited' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : selectedStop.visitStatus === 'planned' ? (
                        <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      ) : (
                        <Compass className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {selectedStop.ghat.name}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {getLocalizedGhatSubtitle(selectedStop.ghat, language)}
                    </p>
                  </div>

                  <div className="text-xs font-bold shrink-0">
                    {selectedStop.visitStatus === 'visited' ? (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Stop #{selectedStop.visitOrder} · Visited
                      </span>
                    ) : selectedStop.visitStatus === 'planned' ? (
                      <span className="text-amber-700 dark:text-amber-400">
                        Stop #{selectedStop.visitOrder} · Reserved / Tagged
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        Upcoming Waypoint
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Ghat Conditions Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Wait Time</div>
                    <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedStop.ghat.waitTimeMins} mins
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Water Depth</div>
                    <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedStop.ghat.waterDepthFt} ft ({selectedStop.ghat.riverCurrent})
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Water Quality</div>
                    <div className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                      WQI {selectedStop.ghat.waterQualityIndex}/100
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Nearest Parking</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate" title={selectedStop.ghat.nearestParking}>
                      {selectedStop.ghat.nearestParking.split('(')[0].trim()}
                    </div>
                  </div>
                </div>

                {/* Activity Logs Recorded at This Ghat */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span>Journey Logs at {selectedStop.shortName}</span>
                    {selectedStop.moods.length > 0 && (
                      <span className="normal-case font-semibold text-orange-700 dark:text-orange-400">
                        Moods: {selectedStop.moods.join(', ')}
                      </span>
                    )}
                  </div>

                  {selectedStop.events.length === 0 ? (
                    <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        No visits or ritual entries logged at {selectedStop.shortName} yet.
                      </p>
                      <p>
                        Safe route tip: {selectedStop.ghat.safeWalkingRoute[0] || selectedStop.ghat.mapDescription}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                      {selectedStop.events.map((ev) => {
                        const EvIcon = getEventIcon(ev.kind);
                        return (
                          <div
                            key={ev.id}
                            className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                  ev.isVerifiedCheckIn
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                }`}
                              >
                                <EvIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                                  <span>{ev.title}</span>
                                  {ev.mood && (
                                    <span className="text-[11px] font-semibold text-orange-700 dark:text-orange-400">
                                      · {ev.mood}
                                    </span>
                                  )}
                                  {ev.hasPhoto && (
                                    <Camera className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                  )}
                                  {ev.hasAudio && (
                                    <Mic className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                                  )}
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                                  {ev.detail}
                                </p>
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pl-9 sm:pl-0">
                              <span className="font-mono tabular-nums text-[10px] text-slate-500 dark:text-slate-400">
                                {ev.timestampDisplay}
                              </span>
                              {ev.dateKey && ev.kind === 'ritual_journal' && (
                                <button
                                  type="button"
                                  onClick={() => onOpenDateInTracker(ev.dateKey!)}
                                  className="text-[11px] font-bold text-orange-700 dark:text-orange-400 hover:underline cursor-pointer"
                                >
                                  Open Journal →
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Action Footer for Selected Ghat */}
                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRouteGhat(selectedStop.ghat);
                      onNavigateTab('ghats');
                    }}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>View Safe Route to Ghat</span>
                  </button>

                  <button
                    type="button"
                    onClick={onBookSlot}
                    className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Reserve Dip Slot</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenDailyRituals}
                    className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-orange-500 text-slate-800 dark:text-slate-200 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                    <span>Log Ritual</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Chronological Activity Log Timeline View */
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          {pathSummary.chronologicalEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
              <MapPin className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                No Ghat visits or pilgrimage activity recorded yet.
              </p>
              <p>
                Book a Holy Dip Slot, create a Sankalpa Tag, or save a Ritual Journal reflection to plot your Pilgrim Path.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-300 dark:before:bg-slate-700">
              {pathSummary.chronologicalEvents.map((ev) => {
                const EvIcon = getEventIcon(ev.kind);
                return (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-6 top-1.5 w-6 h-6 rounded-full border-2 border-white dark:border-slate-950 flex items-center justify-center ${
                        ev.isVerifiedCheckIn
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      <EvIcon className="w-3 h-3" />
                    </span>

                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {ev.title}
                          </span>
                          <span className="text-[11px] font-semibold text-orange-700 dark:text-orange-400">
                            · {ev.shortGhatName}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            · {ev.kindLabel}
                          </span>
                          {ev.mood && (
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              · Mood: {ev.mood}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                          {ev.detail}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock className="w-3 h-3" />
                          {ev.timestampDisplay}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGhatId(ev.ghatId);
                            setViewMode('corridor');
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>Locate</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
