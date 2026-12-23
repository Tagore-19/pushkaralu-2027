import React, { useState, useEffect, useRef, useMemo } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { HISTORICAL_CROWD_ANALYTICS } from '../data/mockData';
import { GhatHistoricalAnalytics, GhatSector } from '../types';
import * as d3 from 'd3';
import {
  TrendingUp,
  BarChart3,
  AlertTriangle,
  ShieldCheck,
  Flame,
  Activity,
  Sliders,
  Play,
  Pause,
  RotateCcw,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Compass,
} from 'lucide-react';

interface HourlyComparisonPoint {
  hour: number;
  hourLabel: string;
  realtimeDensity: number | null; // 00:00 up to currentHour
  predictedDensity: number | null; // currentHour to 23:00
  historicalPeak: number;
  density2025Kumbh: number;
  targetDefenseCeiling: number;
  inflowRate: number;
  riskZone: 'safe' | 'caution' | 'critical';
  historicalEventNote?: string;
}

// Deterministic diurnal multiplier curve (midnight to 11 PM) for any ghat without a static historical array
const DIURNAL_SHAPE = [
  0.16, 0.18, 0.28, 0.48, 0.76, 1.0, 0.96, 0.85,
  0.72, 0.61, 0.50, 0.42, 0.35, 0.30, 0.34, 0.45,
  0.60, 0.78, 0.84, 0.72, 0.54, 0.38, 0.27, 0.20,
];

function formatHourLabel(hour: number): string {
  if (hour === 0) return '12:00 AM';
  if (hour === 12) return '12:00 PM';
  return hour > 12 ? `${String(hour - 12).padStart(2, '0')}:00 PM` : `${String(hour).padStart(2, '0')}:00 AM`;
}

function buildGhatHistoricalProfile(ghat?: GhatSector): GhatHistoricalAnalytics {
  const matched = ghat
    ? HISTORICAL_CROWD_ANALYTICS.find((a) => a.ghatId === ghat.id)
    : undefined;
  if (matched) return matched;

  const peak2015 = ghat
    ? Number(Math.max(2.6, Math.min(6.0, ghat.density * 1.32)).toFixed(1))
    : 4.8;
  const peak2027 = ghat
    ? Number(Math.max(1.5, Math.min(2.8, peak2015 * 0.52)).toFixed(1))
    : 2.5;

  return {
    ghatId: ghat?.id || 'sector',
    ghatName: ghat?.name || 'Selected Ghat Sector',
    peakHour: '05:00 AM - 08:00 AM (Brahma Snanam)',
    maxDensity2015: peak2015,
    maxDensity2027Projected: peak2027,
    keyRiskBottlenecks:
      ghat?.bottlenecksToAvoid || ['Primary stepped approach corridor', 'Holding enclosure egress'],
    hourlyTrends: DIURNAL_SHAPE.map((mult, hour) => {
      const d15 = Number((peak2015 * mult).toFixed(1));
      const d25 = Number((peak2015 * 0.88 * mult).toFixed(1));
      const p27 = Number((peak2027 * mult).toFixed(1));
      const riskZone: 'safe' | 'caution' | 'critical' =
        d15 >= 4.0 ? 'critical' : d15 >= 2.5 ? 'caution' : 'safe';

      return {
        hour,
        hourLabel: formatHourLabel(hour),
        density2015Pushkar: d15,
        density2025Kumbh: d25,
        projected2027: p27,
        inflowRate: Math.round(40 + mult * 410),
        riskZone,
        historicalEventNote:
          hour === 5
            ? `Historical peak influx recorded along ${ghat?.name.split('(')[0].trim() || 'sector'} approach`
            : hour === 18
            ? 'Evening Sandhya Aarti congregation wave'
            : undefined,
      };
    }),
  };
}

function buildComparisonSeries(
  analytics: GhatHistoricalAnalytics,
  liveDensity: number,
  currentHour: number,
  planningScenario: 'pulse_metered' | 'nominal' | 'unregulated_surge'
): HourlyComparisonPoint[] {
  const baselineAtCurrentHour = analytics.hourlyTrends[currentHour]?.projected2027 || 1.6;
  const liveMultiplier = Math.max(
    0.55,
    Math.min(1.85, liveDensity / Math.max(0.6, baselineAtCurrentHour))
  );

  const scenarioFactor =
    planningScenario === 'unregulated_surge'
      ? 1.32
      : planningScenario === 'nominal'
      ? 1.05
      : 0.86;

  return analytics.hourlyTrends.map((t, idx) => {
    let realtimeDensity: number | null = null;
    if (t.hour < currentHour) {
      const microWave = ((idx * 7 + t.hour * 3) % 5 - 2) * 0.04;
      realtimeDensity = Number(
        Math.max(0.3, Math.min(5.6, t.projected2027 * liveMultiplier + microWave)).toFixed(2)
      );
    } else if (t.hour === currentHour) {
      realtimeDensity = Number(liveDensity.toFixed(2));
    }

    let predictedDensity: number | null = null;
    if (t.hour === currentHour) {
      predictedDensity = Number(liveDensity.toFixed(2));
    } else if (t.hour > currentHour) {
      const hoursAhead = t.hour - currentHour;
      const blendWeight = Math.max(0.15, 1 - hoursAhead * 0.14);
      const blendedMult = liveMultiplier * blendWeight + scenarioFactor * (1 - blendWeight);
      const rawPred = t.projected2027 * blendedMult;
      const finalPred =
        planningScenario === 'unregulated_surge'
          ? Math.min(t.density2015Pushkar * 0.96, rawPred * 1.15)
          : rawPred;
      predictedDensity = Number(Math.max(0.4, Math.min(5.8, finalPred)).toFixed(2));
    }

    return {
      hour: t.hour,
      hourLabel: t.hourLabel,
      realtimeDensity,
      predictedDensity,
      historicalPeak: t.density2015Pushkar,
      density2025Kumbh: t.density2025Kumbh,
      targetDefenseCeiling: t.projected2027,
      inflowRate: t.inflowRate,
      riskZone: t.riskZone,
      historicalEventNote: t.historicalEventNote,
    };
  });
}

export const CrowdAnalyticsDashboard: React.FC = () => {
  const { event, ghats } = usePushkar();

  const [selectedGhatId, setSelectedGhatId] = useState<string>(
    ghats[0]?.id || 'pushkar-ghat'
  );

  // Sync selectedGhatId if event switches (e.g., Godavari <-> Maha Kumbh)
  useEffect(() => {
    if (ghats.length > 0 && !ghats.some((g) => g.id === selectedGhatId)) {
      setSelectedGhatId(ghats[0].id);
    }
  }, [event, ghats, selectedGhatId]);

  const [activeSeries, setActiveSeries] = useState<{
    showRealtimeAndForecast: boolean;
    showHistoricalPeak: boolean;
    show2025Kumbh: boolean;
    showDefenseCeiling: boolean;
  }>({
    showRealtimeAndForecast: true,
    showHistoricalPeak: true,
    show2025Kumbh: false,
    showDefenseCeiling: true,
  });

  const [planningScenario, setPlanningScenario] = useState<
    'pulse_metered' | 'nominal' | 'unregulated_surge'
  >('pulse_metered');
  const [hoveredData, setHoveredData] = useState<HourlyComparisonPoint | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const currentHour = useMemo(() => new Date().getHours(), []);

  // Interactive Time-Slider Scrubber States
  const [scrubHour, setScrubHour] = useState<number>(() => new Date().getHours());
  const [isPlayingTimeline, setIsPlayingTimeline] = useState<boolean>(false);

  // Timeline Auto-Play loop
  useEffect(() => {
    if (!isPlayingTimeline) return;
    const timer = setInterval(() => {
      setScrubHour((prev) => (prev >= 23 ? 0 : prev + 1));
    }, 850);
    return () => clearInterval(timer);
  }, [isPlayingTimeline]);

  const activeGhat: GhatSector | undefined = useMemo(
    () => ghats.find((g) => g.id === selectedGhatId) || ghats[0],
    [ghats, selectedGhatId]
  );

  // Build baseline historical analytics for any ghat
  const selectedAnalytics: GhatHistoricalAnalytics = useMemo(
    () => buildGhatHistoricalProfile(activeGhat),
    [activeGhat]
  );

  // Merge Live Real-Time Ghat Telemetry with Historical Peak & Predictive Planning Curve
  const comparisonData: HourlyComparisonPoint[] = useMemo(
    () =>
      buildComparisonSeries(
        selectedAnalytics,
        activeGhat?.density ?? 2.4,
        currentHour,
        planningScenario
      ),
    [selectedAnalytics, activeGhat, currentHour, planningScenario]
  );

  // Forecast Map Snapshot for ALL active ghats at the currently scrubbed hour
  const mapForecastSnapshots = useMemo(() => {
    return ghats.map((g) => {
      const analytics = buildGhatHistoricalProfile(g);
      const series = buildComparisonSeries(analytics, g.density, currentHour, planningScenario);
      const point = series[scrubHour] || series[0];
      const forecastDensity = Number(
        (point.realtimeDensity ?? point.predictedDensity ?? g.density).toFixed(2)
      );

      let heatColor = '#16a34a';
      let tierLabel: 'Safe' | 'Moderate' | 'Congested' | 'Critical' = 'Safe';
      if (forecastDensity >= 4.0) {
        heatColor = '#dc2626';
        tierLabel = 'Critical';
      } else if (forecastDensity >= 3.0) {
        heatColor = '#ea580c';
        tierLabel = 'Congested';
      } else if (forecastDensity >= 2.0) {
        heatColor = '#d97706';
        tierLabel = 'Moderate';
      }

      const estimatedOccupancyPct = Math.min(
        100,
        Math.round((forecastDensity / Math.max(g.density, 0.5)) * ((g.currentCount / g.capacity) * 100))
      );

      return {
        ghat: g,
        forecastDensity,
        historicalPeakAtHour: point.historicalPeak,
        targetCeilingAtHour: point.targetDefenseCeiling,
        inflowRate: point.inflowRate,
        heatColor,
        tierLabel,
        estimatedOccupancyPct,
      };
    });
  }, [ghats, scrubHour, currentHour, planningScenario]);

  const calmestAtScrub = useMemo(() => {
    return [...mapForecastSnapshots].sort((a, b) => a.forecastDensity - b.forecastDensity)[0];
  }, [mapForecastSnapshots]);

  const congestedAtScrub = useMemo(() => {
    return mapForecastSnapshots.filter((s) => s.forecastDensity >= 3.5);
  }, [mapForecastSnapshots]);

  // Summary Predictive Metrics
  const predictiveSummary = useMemo(() => {
    const liveNow = activeGhat?.density ?? 2.4;
    const historicalNow = comparisonData[currentHour]?.historicalPeak ?? 2.5;
    const variancePct = Math.round(((liveNow - historicalNow) / Math.max(0.5, historicalNow)) * 100);

    const remainingPredictions = comparisonData
      .filter((d) => d.hour >= currentHour && d.predictedDensity !== null)
      .map((d) => ({ hourLabel: d.hourLabel, val: d.predictedDensity as number }));

    const peakRemaining =
      remainingPredictions.length > 0
        ? remainingPredictions.reduce((max, item) => (item.val > max.val ? item : max), remainingPredictions[0])
        : { hourLabel: formatHourLabel(currentHour), val: liveNow };

    return {
      liveNow,
      historicalNow,
      variancePct,
      peakRemaining,
    };
  }, [activeGhat, comparisonData, currentHour]);

  // D3 Line Chart Rendering Effect
  useEffect(() => {
    if (!svgRef.current || comparisonData.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 860;
    const height = 370;
    const margin = { top: 32, right: 35, bottom: 45, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear().domain([0, 23]).range([0, innerWidth]);

    const maxDensityVal = Math.max(
      5.5,
      d3.max(comparisonData, (d) =>
        Math.max(
          d.historicalPeak,
          d.density2025Kumbh,
          d.targetDefenseCeiling,
          d.realtimeDensity ?? 0,
          d.predictedDensity ?? 0
        )
      ) || 5.8
    );

    const yScale = d3
      .scaleLinear()
      .domain([0, maxDensityVal + 0.5])
      .range([innerHeight, 0])
      .nice();

    // Subtle Gridlines
    const yGrid = d3
      .axisLeft(yScale)
      .tickSize(-innerWidth)
      .tickFormat(() => '')
      .ticks(6);

    g.append('g')
      .attr('class', 'grid')
      .call(yGrid)
      .selectAll('line')
      .attr('stroke', 'currentColor')
      .attr('stroke-opacity', 0.08);

    // Critical Stampede Threshold Line (4.0 ppl/m²)
    const dangerY = yScale(4.0);
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', dangerY)
      .attr('y2', dangerY)
      .attr('stroke', '#DC2626')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '5 4');

    g.append('text')
      .attr('x', innerWidth - 6)
      .attr('y', dangerY - 6)
      .attr('text-anchor', 'end')
      .attr('fill', '#DC2626')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .text('Critical Stampede Threshold (4.0 ppl/m²)');

    // Vertical "NOW" Marker Line separating Live Measured vs Predictive Window
    const nowX = xScale(currentHour);
    g.append('line')
      .attr('x1', nowX)
      .attr('x2', nowX)
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', '#2563EB')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4 3')
      .attr('stroke-opacity', 0.7);

    g.append('text')
      .attr('x', Math.min(innerWidth - 50, Math.max(30, nowX)))
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('fill', '#2563EB')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .text(`NOW (${formatHourLabel(currentHour)})`);

    // Axes
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(12)
      .tickFormat((d) => {
        const val = Number(d);
        if (val === 0) return '12 AM';
        if (val === 12) return '12 PM';
        return val > 12 ? `${val - 12} PM` : `${val} AM`;
      });

    const yAxis = d3
      .axisLeft(yScale)
      .ticks(6)
      .tickFormat((d) => `${d} ppl/m²`);

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('font-size', '10px')
      .attr('fill', '#64748B');

    g.append('g')
      .call(yAxis)
      .selectAll('text')
      .attr('font-size', '10px')
      .attr('fill', '#64748B');

    // 1. Historical Peak Traffic Line & Risk Envelope (Red)
    if (activeSeries.showHistoricalPeak) {
      const areaPeak = d3
        .area<HourlyComparisonPoint>()
        .x((d) => xScale(d.hour))
        .y0(innerHeight)
        .y1((d) => yScale(d.historicalPeak))
        .curve(d3.curveMonotoneX);

      const linePeak = d3
        .line<HourlyComparisonPoint>()
        .x((d) => xScale(d.hour))
        .y((d) => yScale(d.historicalPeak))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(comparisonData)
        .attr('fill', 'rgba(220, 38, 38, 0.09)')
        .attr('d', areaPeak);

      g.append('path')
        .datum(comparisonData)
        .attr('fill', 'none')
        .attr('stroke', '#DC2626')
        .attr('stroke-width', 2.6)
        .attr('d', linePeak);
    }

    // 2. 2025 Kumbh Benchmark (Purple dashed, optional)
    if (activeSeries.show2025Kumbh) {
      const line2025 = d3
        .line<HourlyComparisonPoint>()
        .x((d) => xScale(d.hour))
        .y((d) => yScale(d.density2025Kumbh))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(comparisonData)
        .attr('fill', 'none')
        .attr('stroke', '#7C3AED')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '4 3')
        .attr('d', line2025);
    }

    // 3. 2027 Metered Target Defense Ceiling (Emerald)
    if (activeSeries.showDefenseCeiling) {
      const lineCeiling = d3
        .line<HourlyComparisonPoint>()
        .x((d) => xScale(d.hour))
        .y((d) => yScale(d.targetDefenseCeiling))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(comparisonData)
        .attr('fill', 'none')
        .attr('stroke', '#059669')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '6 3')
        .attr('d', lineCeiling);
    }

    // 4. Real-Time Hourly Density + Predictive Forecast Trajectory (Blue)
    if (activeSeries.showRealtimeAndForecast) {
      const measuredPts = comparisonData.filter((d) => d.realtimeDensity !== null);
      const predictedPts = comparisonData.filter((d) => d.predictedDensity !== null);

      if (measuredPts.length > 0) {
        const areaLive = d3
          .area<HourlyComparisonPoint>()
          .x((d) => xScale(d.hour))
          .y0(innerHeight)
          .y1((d) => yScale(d.realtimeDensity as number))
          .curve(d3.curveMonotoneX);

        const lineLive = d3
          .line<HourlyComparisonPoint>()
          .x((d) => xScale(d.hour))
          .y((d) => yScale(d.realtimeDensity as number))
          .curve(d3.curveMonotoneX);

        g.append('path')
          .datum(measuredPts)
          .attr('fill', 'rgba(37, 99, 235, 0.12)')
          .attr('d', areaLive);

        g.append('path')
          .datum(measuredPts)
          .attr('fill', 'none')
          .attr('stroke', '#2563EB')
          .attr('stroke-width', 3.2)
          .attr('d', lineLive);

        // Live sensor points
        g.selectAll('.live-dot')
          .data(measuredPts)
          .enter()
          .append('circle')
          .attr('cx', (d) => xScale(d.hour))
          .attr('cy', (d) => yScale(d.realtimeDensity as number))
          .attr('r', (d) => (d.hour === currentHour ? 6 : 2.8))
          .attr('fill', (d) => (d.hour === currentHour ? '#1D4ED8' : '#2563EB'))
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', (d) => (d.hour === currentHour ? 2.5 : 1));
      }

      if (predictedPts.length > 1) {
        const linePred = d3
          .line<HourlyComparisonPoint>()
          .x((d) => xScale(d.hour))
          .y((d) => yScale(d.predictedDensity as number))
          .curve(d3.curveMonotoneX);

        g.append('path')
          .datum(predictedPts)
          .attr('fill', 'none')
          .attr('stroke', '#0284C7')
          .attr('stroke-width', 2.8)
          .attr('stroke-dasharray', '6 4')
          .attr('d', linePred);
      }
    }

    // Interactive Crosshair & Hover Circles
    const bisectHour = d3.bisector<HourlyComparisonPoint, number>((d) => d.hour).center;

    const focusLine = g
      .append('line')
      .attr('stroke', '#94A3B8')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', '3 3')
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .style('opacity', 0);

    const focusCircleHist = g
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#DC2626')
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const focusCircleLive = g
      .append('circle')
      .attr('r', 5.5)
      .attr('fill', '#2563EB')
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const focusCircleCeiling = g
      .append('circle')
      .attr('r', 4.5)
      .attr('fill', '#059669')
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    // Vertical Scrubbed Hour Marker Line (Synchronized with Time-Slider & Map Overlay)
    const scrubPoint = comparisonData[scrubHour];
    if (scrubPoint) {
      const scrubX = xScale(scrubHour);
      g.append('line')
        .attr('x1', scrubX)
        .attr('x2', scrubX)
        .attr('y1', 0)
        .attr('y2', innerHeight)
        .attr('stroke', '#D97706')
        .attr('stroke-width', 2)
        .attr('stroke-opacity', 0.9);

      const scrubVal = scrubPoint.realtimeDensity ?? scrubPoint.predictedDensity ?? 0;
      if (activeSeries.showRealtimeAndForecast) {
        g.append('circle')
          .attr('cx', scrubX)
          .attr('cy', yScale(scrubVal))
          .attr('r', 7)
          .attr('fill', '#D97706')
          .attr('stroke', '#FFFFFF')
          .attr('stroke-width', 2.5);
      }

      g.append('text')
        .attr('x', Math.min(innerWidth - 65, Math.max(55, scrubX)))
        .attr('y', innerHeight + 34)
        .attr('text-anchor', 'middle')
        .attr('fill', '#B45309')
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .text(`SCRUB: ${formatHourLabel(scrubHour)}`);
    }

    g.append('rect')
      .attr('class', 'overlay')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('click', (mouseEvent) => {
        const [xPos] = d3.pointer(mouseEvent);
        const hourVal = xScale.invert(xPos);
        const index = bisectHour(comparisonData, hourVal);
        const d = comparisonData[index];
        if (d) {
          setIsPlayingTimeline(false);
          setScrubHour(d.hour);
        }
      })
      .on('mousemove', (mouseEvent) => {
        const [xPos] = d3.pointer(mouseEvent);
        const hourVal = xScale.invert(xPos);
        const index = bisectHour(comparisonData, hourVal);
        const d = comparisonData[index];
        if (!d) return;

        setHoveredData(d);

        focusLine
          .style('opacity', 1)
          .attr('x1', xScale(d.hour))
          .attr('x2', xScale(d.hour));

        if (activeSeries.showHistoricalPeak) {
          focusCircleHist
            .style('opacity', 1)
            .attr('cx', xScale(d.hour))
            .attr('cy', yScale(d.historicalPeak));
        }

        const liveOrPred = d.realtimeDensity ?? d.predictedDensity;
        if (activeSeries.showRealtimeAndForecast && liveOrPred !== null) {
          focusCircleLive
            .style('opacity', 1)
            .attr('cx', xScale(d.hour))
            .attr('cy', yScale(liveOrPred));
        } else {
          focusCircleLive.style('opacity', 0);
        }

        if (activeSeries.showDefenseCeiling) {
          focusCircleCeiling
            .style('opacity', 1)
            .attr('cx', xScale(d.hour))
            .attr('cy', yScale(d.targetDefenseCeiling));
        }
      })
      .on('mouseleave', () => {
        setHoveredData(null);
        focusLine.style('opacity', 0);
        focusCircleHist.style('opacity', 0);
        focusCircleLive.style('opacity', 0);
        focusCircleCeiling.style('opacity', 0);
      });
  }, [comparisonData, activeSeries, currentHour, scrubHour]);

  return (
    <div className="space-y-6 mb-12">
      {/* Top Banner with Clean Government Aesthetics (Zero Gradients) */}
      <div className="p-6 bg-orange-50/70 dark:bg-slate-900 border border-orange-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Hourly Crowd Density Analytics &amp; Predictive Planning
                </h2>
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  · Real-Time Telemetry vs. Historical Peak Traffic
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Compares live optical sensor density curves against historical surge peaks for any selected ghat to forecast congestion windows before stampede thresholds.
              </p>
            </div>
          </div>

          {/* All Active Ghats Selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="analytics-ghat-select" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Selected Ghat:
            </label>
            <select
              id="analytics-ghat-select"
              value={selectedGhatId}
              onChange={(e) => setSelectedGhatId(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 shadow-sm cursor-pointer"
            >
              {ghats.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.density.toFixed(1)} ppl/m² live)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Real-Time vs Historical Comparative KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-4 border-t border-orange-200/60 dark:border-slate-800 text-xs">
          <div className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Real-Time Live Density ({formatHourLabel(currentHour)}):
            </span>
            <span className="font-mono tabular-nums font-black text-blue-700 dark:text-blue-400 text-base">
              {predictiveSummary.liveNow.toFixed(1)} <span className="text-xs font-normal">ppl/m²</span>
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-semibold mt-0.5">
              {activeGhat ? `${Math.round((activeGhat.currentCount / activeGhat.capacity) * 100)}% capacity occupied` : 'Live optical reading'}
            </span>
          </div>

          <div className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Historical Peak Traffic (Max):
            </span>
            <span className="font-mono tabular-nums font-black text-red-600 dark:text-red-400 text-base">
              {selectedAnalytics.maxDensity2015.toFixed(1)} <span className="text-xs font-normal">ppl/m²</span>
            </span>
            <span className="text-[10px] text-red-600 dark:text-red-400 block font-semibold mt-0.5">
              Peak: {selectedAnalytics.peakHour.split('(')[0].trim()}
            </span>
          </div>

          <div className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Live Variance vs. Historical Hour:
            </span>
            <span
              className={`font-mono tabular-nums font-black text-base ${
                predictiveSummary.variancePct > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {predictiveSummary.variancePct > 0 ? '+' : ''}
              {predictiveSummary.variancePct}%
            </span>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-semibold mt-0.5">
              Hist. same hour: {predictiveSummary.historicalNow.toFixed(1)} ppl/m²
            </span>
          </div>

          <div className="p-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] block">
              Predicted Next Peak Today:
            </span>
            <span className="font-mono tabular-nums font-black text-sky-700 dark:text-sky-400 text-base">
              {predictiveSummary.peakRemaining.val.toFixed(1)} <span className="text-xs font-normal">ppl/m²</span>
            </span>
            <span className="text-[10px] text-sky-700 dark:text-sky-400 block font-semibold mt-0.5">
              Expected around {predictiveSummary.peakRemaining.hourLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Main D3 Line Chart Card */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
        {/* Chart Header, Predictive Scenario Switcher & Series Toggles */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>
                Hourly Density Trend Line Chart — {activeGhat?.name.split('(')[0].trim() || selectedAnalytics.ghatName}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Solid blue curve shows live hourly readings up to {formatHourLabel(currentHour)}; dashed blue curve projects forward trajectory vs. red historical peak traffic.
            </p>
          </div>

          {/* Forecast Scenario Mode Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>Forecast Model:</span>
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setPlanningScenario('pulse_metered')}
                className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  planningScenario === 'pulse_metered'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Pulse-Metered
              </button>
              <button
                type="button"
                onClick={() => setPlanningScenario('nominal')}
                className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  planningScenario === 'nominal'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Baseline Flow
              </button>
              <button
                type="button"
                onClick={() => setPlanningScenario('unregulated_surge')}
                className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  planningScenario === 'unregulated_surge'
                    ? 'bg-red-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Unregulated Surge
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Series Toggles */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() =>
              setActiveSeries((s) => ({
                ...s,
                showRealtimeAndForecast: !s.showRealtimeAndForecast,
              }))
            }
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeSeries.showRealtimeAndForecast
                ? 'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Real-Time &amp; Predicted Trend</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveSeries((s) => ({ ...s, showHistoricalPeak: !s.showHistoricalPeak }))
            }
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeSeries.showHistoricalPeak
                ? 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
            }`}
          >
            <span className="w-3 h-0.5 bg-red-600 inline-block" />
            <span>Historical Peak Traffic (2015)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveSeries((s) => ({ ...s, showDefenseCeiling: !s.showDefenseCeiling }))
            }
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeSeries.showDefenseCeiling
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
            }`}
          >
            <span className="w-3 h-0.5 bg-emerald-600 inline-block" />
            <span>Safe Defense Ceiling (2027)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveSeries((s) => ({ ...s, show2025Kumbh: !s.show2025Kumbh }))
            }
            className={`px-3 py-1.5 rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              activeSeries.show2025Kumbh
                ? 'bg-purple-50 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
            }`}
          >
            <span className="w-3 h-0.5 bg-purple-600 inline-block" />
            <span>2025 Kumbh Benchmark</span>
          </button>
        </div>

        {/* SVG Visualization Container */}
        <div ref={containerRef} className="w-full overflow-x-auto">
          <svg
            ref={svgRef}
            viewBox="0 0 860 370"
            className="w-full h-auto min-w-[700px] select-none text-slate-700 dark:text-slate-300"
          />
        </div>

        {/* Live Hover Inspector Bar */}
        {hoveredData ? (
          <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-950 flex items-center justify-center font-bold text-blue-700 dark:text-blue-300 font-mono">
                {hoveredData.hourLabel.split(' ')[0]}
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {hoveredData.hourLabel}{' '}
                  {hoveredData.hour <= currentHour ? '(Measured Live)' : '(Predicted Window)'}
                </span>
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                  Estimated Inflow Rate: <strong>{hoveredData.inflowRate} pilgrims / min</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
              <div>
                <span className="text-[10px] text-slate-500 block">
                  {hoveredData.hour <= currentHour ? 'REAL-TIME DENSITY' : 'PREDICTED DENSITY'}
                </span>
                <span className="font-bold text-blue-700 dark:text-blue-400 text-sm">
                  {(hoveredData.realtimeDensity ?? hoveredData.predictedDensity ?? 0).toFixed(2)} ppl/m²
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">HISTORICAL PEAK</span>
                <span className="font-bold text-red-600 dark:text-red-400 text-sm">
                  {hoveredData.historicalPeak.toFixed(1)} ppl/m²
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">SAFE CEILING</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                  {hoveredData.targetDefenseCeiling.toFixed(1)} ppl/m²
                </span>
              </div>
            </div>

            {hoveredData.historicalEventNote && (
              <div className="w-full pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-red-800 dark:text-red-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>Historical Incident Note: <strong>{hoveredData.historicalEventNote}</strong></span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 text-center bg-slate-50 dark:bg-slate-950 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Hover over or click any hour along the line chart above to scrub the time slider and inspect density telemetry.
          </div>
        )}
      </div>

      {/* TIME-SLIDER SCRUBBER & SYNCHRONIZED FORECAST MAP OVERLAY */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
        {/* Time-Slider Header & Playback Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Hourly Forecast Time-Slider &amp; Map Overlay Visualization</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Scrub across the 24-hour timeline to preview how predicted crowd density evolves across every ghat on the riverfront map.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlayingTimeline(!isPlayingTimeline)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isPlayingTimeline
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-blue-700 hover:bg-blue-800 text-white'
              }`}
            >
              {isPlayingTimeline ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause Timeline</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Play 24h Forecast</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlayingTimeline(false);
                setScrubHour((h) => (h <= 0 ? 23 : h - 1));
              }}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Previous Hour"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlayingTimeline(false);
                setScrubHour((h) => (h >= 23 ? 0 : h + 1));
              }}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Next Hour"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlayingTimeline(false);
                setScrubHour(currentHour);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Now ({formatHourLabel(currentHour)})</span>
            </button>
          </div>
        </div>

        {/* Interactive Scrubber Slider Strip */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                Scrubbed Map Time:
              </span>
              <span className="font-mono tabular-nums text-sm font-black text-amber-700 dark:text-amber-400">
                {formatHourLabel(scrubHour)}
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {scrubHour < currentHour
                  ? 'Measured Past Hour'
                  : scrubHour === currentHour
                  ? 'Live Current Hour'
                  : `Predicted Forecast (+${scrubHour - currentHour}h)`}
              </span>
            </div>

            {/* Quick Peak Window Presets */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setIsPlayingTimeline(false);
                  setScrubHour(5);
                }}
                className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                  scrubHour === 5
                    ? 'bg-red-700 text-white border-red-700'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                05:00 AM Dawn Peak
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlayingTimeline(false);
                  setScrubHour(14);
                }}
                className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                  scrubHour === 14
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                02:00 PM Safe Dip
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlayingTimeline(false);
                  setScrubHour(18);
                }}
                className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                  scrubHour === 18
                    ? 'bg-orange-700 text-white border-orange-700'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                06:00 PM Aarti Rush
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={23}
            step={1}
            value={scrubHour}
            aria-label="Scrub predicted hourly crowd density timeline"
            onChange={(e) => {
              setIsPlayingTimeline(false);
              setScrubHour(parseInt(e.target.value, 10));
            }}
            className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg accent-amber-600 cursor-pointer"
          />

          <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
            <span>12 AM</span>
            <span>04 AM</span>
            <span>08 AM</span>
            <span>12 PM</span>
            <span>04 PM</span>
            <span>08 PM</span>
            <span>11 PM</span>
          </div>
        </div>

        {/* Synchronized Map Overlay + Breakdown Side Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Forecast Crowd Pulse Map Overlay SVG */}
          <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-md">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
              <div className="flex items-center gap-2 font-bold">
                <Compass className="w-4 h-4 text-emerald-400" />
                <span>
                  {event === 'godavari' ? 'Godavari Riverfront' : 'Triveni Sangam'} Forecast Density Overlay
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> &lt;2.0 Safe
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> 2.0–2.9
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block" /> 3.0–3.9
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" /> ≥4.0 Surge
                </span>
              </div>
            </div>

            <div className="relative w-full aspect-[16/9] min-h-[340px]">
              <svg
                viewBox="0 0 1000 600"
                className="w-full h-full object-cover select-none"
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  <pattern id="forecast-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                  </pattern>
                  <marker
                    id="forecast-redir-arrow"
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

                <rect width="1000" height="600" fill="#0f172a" />
                <rect width="1000" height="600" fill="url(#forecast-grid)" />

                {event === 'godavari' ? (
                  <>
                    <path
                      d="M 120,0 C 220,120 280,260 380,360 C 500,480 680,540 880,600 L 1000,600 L 1000,0 Z"
                      fill="#075985"
                    />
                    <path
                      d="M 200,60 C 270,160 340,280 440,380 C 560,490 730,550 920,600"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeDasharray="8 8"
                      strokeOpacity="0.35"
                    />
                    <path
                      d="M 60,60 Q 180,210 280,310 Q 400,430 650,560"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                      strokeDasharray="6 4"
                      strokeOpacity="0.65"
                    />
                    <text
                      x="650"
                      y="250"
                      fill="#38bdf8"
                      fontSize="20"
                      fontWeight="bold"
                      opacity="0.35"
                      letterSpacing="4"
                    >
                      AKHANDA GODAVARI RIVER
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
                      x="680"
                      y="340"
                      fill="#e0f2fe"
                      fontSize="18"
                      fontWeight="bold"
                      opacity="0.35"
                      letterSpacing="3"
                    >
                      TRIVENI SANGAM
                    </text>
                  </>
                )}

                {/* Forecast Safe Diversion Vector from High-Congestion Ghats to Calmest Ghat at Scrubbed Hour */}
                {calmestAtScrub &&
                  congestedAtScrub.map((snap) => {
                    if (snap.ghat.id === calmestAtScrub.ghat.id) return null;
                    const x1 = (snap.ghat.coordinates.x / 100) * 1000;
                    const y1 = (snap.ghat.coordinates.y / 100) * 600;
                    const x2 = (calmestAtScrub.ghat.coordinates.x / 100) * 1000;
                    const y2 = (calmestAtScrub.ghat.coordinates.y / 100) * 600;
                    const midX = (x1 + x2) / 2 - 35;
                    const midY = (y1 + y2) / 2 - 25;

                    return (
                      <path
                        key={`forecast-arc-${snap.ghat.id}`}
                        d={`M ${x1},${y1} Q ${midX},${midY} ${x2},${y2}`}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="3"
                        strokeDasharray="8 5"
                        markerEnd="url(#forecast-redir-arrow)"
                        opacity="0.9"
                      />
                    );
                  })}

                {/* Forecast Heatmap Fields & Ghat Pins for Scrubbed Hour */}
                {mapForecastSnapshots.map((snap) => {
                  const cx = (snap.ghat.coordinates.x / 100) * 1000;
                  const cy = (snap.ghat.coordinates.y / 100) * 600;
                  const d = snap.forecastDensity;
                  const isSelected = snap.ghat.id === selectedGhatId;
                  const rOuter = 54 + Math.min(d * 8, 36);
                  const rMid = 34 + Math.min(d * 5, 22);

                  return (
                    <g
                      key={`forecast-pin-${snap.ghat.id}`}
                      className="cursor-pointer"
                      onClick={() => setSelectedGhatId(snap.ghat.id)}
                    >
                      {/* Concentric Forecast Density Rings */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={rOuter}
                        fill={snap.heatColor}
                        fillOpacity="0.16"
                        stroke={snap.heatColor}
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        strokeOpacity="0.7"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={rMid}
                        fill={snap.heatColor}
                        fillOpacity="0.28"
                      />

                      {/* Selected Ghat Focus Halo */}
                      {isSelected && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={27}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="2.5"
                          strokeDasharray="4 2"
                        />
                      )}

                      {/* Core Pin */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={19}
                        fill={snap.heatColor}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy + 4}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="12"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {d.toFixed(1)}
                      </text>

                      {/* Ghat Label Tag */}
                      <g transform={`translate(${cx}, ${cy + 33})`}>
                        <rect
                          x="-64"
                          y="-10"
                          width="128"
                          height="20"
                          rx="4"
                          fill="#020617"
                          fillOpacity="0.9"
                          stroke={isSelected ? '#ffffff' : snap.heatColor}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fill="#f8fafc"
                          fontSize="10"
                          fontWeight="bold"
                        >
                          {snap.ghat.name.split('(')[0].trim().slice(0, 18)}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Floating Scrub Time Watermark inside Map */}
              <div className="absolute top-3 left-3 px-3 py-1.5 bg-slate-900/95 border border-slate-700 rounded-lg text-xs text-white font-mono shadow-lg">
                <span className="text-amber-400 font-bold">{formatHourLabel(scrubHour)}</span>
                <span className="text-slate-400 mx-1.5">·</span>
                <span className="text-slate-200">{planningScenario.replace('_', ' ').toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: All Ghats Forecasted Status at Scrubbed Hour */}
          <div className="lg:col-span-4 space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
              <span>Predicted Ghat Load @ {formatHourLabel(scrubHour)}</span>
              <span className="font-mono text-[11px] text-slate-500">{mapForecastSnapshots.length} Ghats</span>
            </div>

            {mapForecastSnapshots
              .slice()
              .sort((a, b) => b.forecastDensity - a.forecastDensity)
              .map((snap) => {
                const isSelected = snap.ghat.id === selectedGhatId;
                return (
                  <button
                    key={`list-${snap.ghat.id}`}
                    type="button"
                    onClick={() => setSelectedGhatId(snap.ghat.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 ring-1 ring-blue-500'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: snap.heatColor }} />
                        <span className="truncate">{snap.ghat.name.split('(')[0].trim()}</span>
                      </span>
                      <span
                        className="font-mono tabular-nums text-xs font-black px-2 py-0.5 rounded text-white shrink-0"
                        style={{ backgroundColor: snap.heatColor }}
                      >
                        {snap.forecastDensity.toFixed(1)} ppl/m²
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                      <span>
                        Status: <strong className="text-slate-800 dark:text-slate-200">{snap.tierLabel}</strong>
                      </span>
                      <span className="font-mono tabular-nums">
                        Hist. Peak: {snap.historicalPeakAtHour.toFixed(1)}
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Peak Hour Heatmap Matrix & Vulnerability Directives */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Hourly Heat Matrix */}
        <div className="lg:col-span-7 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-600" />
                <span>24-Hour Peak Influx Heat Matrix</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hourly risk scale: Green (Safe &lt; 2.0) → Amber (2.0 - 3.8) → Crimson (Critical Surge ≥ 4.0)
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400">
              00:00 to 23:00
            </span>
          </div>

          {/* 24-Hour Heat Matrix Grid (Click any hour to scrub) */}
          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-12 gap-1.5 text-center text-[10px]">
            {comparisonData.map((h) => {
              const val = h.realtimeDensity ?? h.predictedDensity ?? h.historicalPeak;
              const isCrit = h.historicalPeak >= 4.0 || val >= 4.0;
              const isCaution = !isCrit && (h.historicalPeak >= 2.5 || val >= 2.5);
              const isNow = h.hour === currentHour;
              const isScrubbed = h.hour === scrubHour;

              return (
                <button
                  type="button"
                  key={h.hour}
                  onClick={() => {
                    setIsPlayingTimeline(false);
                    setScrubHour(h.hour);
                  }}
                  className={`p-2 rounded-lg border transition-all cursor-pointer ${
                    isScrubbed
                      ? 'ring-2 ring-amber-500'
                      : isNow
                      ? 'ring-2 ring-blue-600'
                      : ''
                  } ${
                    isCrit
                      ? 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500 font-bold'
                      : isCaution
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-400'
                      : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-300/60'
                  }`}
                  title={`${h.hourLabel}: Live/Pred ${val.toFixed(1)} ppl/m² | Historical Peak ${h.historicalPeak.toFixed(1)} ppl/m²`}
                >
                  <div className="font-mono">{h.hour}h</div>
                  <div className="font-bold mt-0.5 tabular-nums">{val.toFixed(1)}</div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Morning Peak: <strong>05:00 AM - 07:30 AM</strong></span>
            <span>·</span>
            <span>Evening Aarti Peak: <strong>05:30 PM - 07:30 PM</strong></span>
            <span>·</span>
            <span>Safe Slot: <strong>01:00 PM - 04:00 PM</strong></span>
          </div>
        </div>

        {/* Right 5 Cols: Key Bottlenecks & Authority Recommendations */}
        <div className="lg:col-span-5 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
          <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Authority Anti-Stampede Mandates</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lessons from 2015 disaster applied to prevent compression waves.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-xl">
              <span className="font-bold text-red-900 dark:text-red-300 block mb-0.5">
                1. 15-Minute Holding Pen Ceiling:
              </span>
              <p className="text-red-800 dark:text-red-200 leading-relaxed">
                Never hold devotees behind barriers for &gt;15 minutes during VIP arrivals. If delay exceeds 12 mins, trigger pre-emptive phased release.
              </p>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-xl">
              <span className="font-bold text-emerald-900 dark:text-emerald-300 block mb-0.5">
                2. Automated 90-Second Pulse Metering:
              </span>
              <p className="text-emerald-800 dark:text-emerald-200 leading-relaxed">
                Release batches of 50-75 devotees every 90 seconds to match water turnover rates and prevent pinch-points.
              </p>
            </div>

            <div className="p-3 bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 rounded-xl">
              <span className="font-bold text-sky-900 dark:text-sky-300 block mb-0.5">
                3. Dynamic Arterial Bypass to Saraswati Ghat:
              </span>
              <p className="text-sky-800 dark:text-sky-200 leading-relaxed">
                When any primary ghat reaches 3.5 ppl/m², auto-divert 50% of oncoming foot traffic via South Bund Road.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
