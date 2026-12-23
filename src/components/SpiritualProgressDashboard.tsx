import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  BarChart3,
  Flame,
  CalendarDays,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Award,
  Target,
  Compass,
  Clock,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  DailyGoalType,
  RitualProgressRecord,
  getCompletedMapForSankalpa,
  getRitualsForSankalpa,
  getTodayDateKey,
  hasRitualRecordContent,
} from '../lib/dailyRituals';
import { getAllLocalRitualRecords } from '../lib/offlineProfileSync';

interface SpiritualProgressDashboardProps {
  onOpenDailyRituals?: () => void;
}

type RangeMode = '7d' | '14d' | 'recorded';
type ChartMode = 'phases' | 'trend';
type ScopeMode = 'active' | 'all';

interface DailyChartPoint {
  dateKey: string;
  shortDate: string;
  fullDateLabel: string;
  isToday: boolean;
  hasRecord: boolean;
  morning: number;
  midday: number;
  evening: number;
  totalCompleted: number;
  totalPossible: number;
  completionPct: number;
  journalsCount: number;
  photosCount: number;
  circumambulationsDone: number;
  meditationMinutesDone: number;
  circumambulationsTarget: number;
  meditationMinutesTarget: number;
  goalActual: number;
  goalTarget: number;
  goalAttainmentPct: number;
}

interface PhaseSummaryBar {
  phase: string;
  pct: number;
  done: number;
  total: number;
  fill: string;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: DailyChartPoint;
}

function shiftDateKey(baseDateKey: string, deltaDays: number): string {
  const [y, m, d] = baseDateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function formatDateShort(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Today';
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateFull(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const CustomProgressTooltip: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  chartMode: ChartMode;
}> = ({ active, payload, chartMode }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg text-xs text-slate-900 dark:text-slate-100 min-w-[190px] space-y-2">
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-slate-200 dark:border-slate-800">
        <span className="font-bold text-slate-900 dark:text-white">
          {point.isToday ? `Today (${point.shortDate === 'Today' ? point.dateKey : point.shortDate})` : point.fullDateLabel}
        </span>
        <span className="font-mono tabular-nums font-bold text-orange-700 dark:text-orange-400">
          {point.completionPct}%
        </span>
      </div>

      {chartMode === 'phases' ? (
        <div className="space-y-1 font-mono tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
              Morning
            </span>
            <span className="font-bold">{point.morning}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
              Midday
            </span>
            <span className="font-bold">{point.midday}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-orange-600 inline-block" />
              Evening
            </span>
            <span className="font-bold">{point.evening}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-1 font-mono tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-600 dark:text-slate-300">Completion Rate</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {point.completionPct}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-slate-600 dark:text-slate-300">Rituals Completed</span>
            <span className="font-bold">
              {point.totalCompleted}/{point.totalPossible}
            </span>
          </div>
        </div>
      )}

      <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
        <span>Total: {point.totalCompleted}/{point.totalPossible}</span>
        <span>
          {point.journalsCount} {point.journalsCount === 1 ? 'note' : 'notes'}
          {point.photosCount > 0 ? ` · ${point.photosCount} img` : ''}
        </span>
      </div>
    </div>
  );
};

const CustomGoalComparisonTooltip: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  goalFocus: DailyGoalType;
}> = ({ active, payload, goalFocus }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const unitLabel = goalFocus === 'circumambulations' ? 'rounds' : 'mins';
  const diff = point.goalActual - point.goalTarget;
  const targetMet = point.goalActual >= point.goalTarget;

  return (
    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg text-xs text-slate-900 dark:text-slate-100 min-w-[210px] space-y-2">
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-slate-200 dark:border-slate-800">
        <span className="font-bold text-slate-900 dark:text-white">
          {point.isToday ? `Today (${point.dateKey})` : point.fullDateLabel}
        </span>
        <span
          className={`font-mono tabular-nums font-bold ${
            targetMet
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-orange-700 dark:text-orange-400'
          }`}
        >
          {point.goalAttainmentPct}%
        </span>
      </div>

      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600 dark:text-slate-300">Actual Logged</span>
          <span className="font-bold text-slate-900 dark:text-white">
            {point.goalActual} {unitLabel}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600 dark:text-slate-300">Daily Target</span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400">
            {point.goalTarget} {unitLabel}
          </span>
        </div>
      </div>

      <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 text-[11px] font-mono tabular-nums">
        {targetMet ? (
          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
            Target Achieved ({diff > 0 ? `+${diff}` : 'Exact'} {unitLabel})
          </span>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">
            {Math.abs(diff)} {unitLabel} below daily goal
          </span>
        )}
      </div>
    </div>
  );
};

export const SpiritualProgressDashboard: React.FC<SpiritualProgressDashboardProps> = ({
  onOpenDailyRituals,
}) => {
  const {
    language,
    sankalpaOptions,
    activeSankalpa,
    dailyRitualRecord,
    dailyGoalSetting,
  } = usePushkar();

  const [rangeMode, setRangeMode] = useState<RangeMode>('7d');
  const [chartMode, setChartMode] = useState<ChartMode>('phases');
  const [scopeMode, setScopeMode] = useState<ScopeMode>('active');
  const [goalFocusOverride, setGoalFocusOverride] = useState<DailyGoalType | null>(null);

  const activeGoalFocus: DailyGoalType = goalFocusOverride || dailyGoalSetting.goalType;
  const activeGoalTarget =
    activeGoalFocus === 'circumambulations'
      ? dailyGoalSetting.circumambulationsTarget
      : dailyGoalSetting.meditationMinutesTarget;

  const todayKey = getTodayDateKey();
  const primarySankalpaId = sankalpaOptions[0]?.id || 'default-sankalpa';

  // Merge all persisted daily ritual records with live in-memory state
  const allRecordsByDate = useMemo(() => {
    const stored = getAllLocalRitualRecords();
    if (
      dailyRitualRecord?.dateKey &&
      (dailyRitualRecord.dateKey === todayKey ||
        Boolean(stored[dailyRitualRecord.dateKey]) ||
        hasRitualRecordContent(dailyRitualRecord))
    ) {
      stored[dailyRitualRecord.dateKey] = dailyRitualRecord;
    }
    return stored;
  }, [dailyRitualRecord, todayKey]);

  const dateKeysInWindow = useMemo(() => {
    if (rangeMode === 'recorded') {
      const keys = Object.keys(allRecordsByDate).sort((a, b) => a.localeCompare(b));
      if (!keys.includes(todayKey)) keys.push(todayKey);
      return keys;
    }
    const dayCount = rangeMode === '14d' ? 14 : 7;
    const list: string[] = [];
    for (let offset = -(dayCount - 1); offset <= 0; offset++) {
      list.push(shiftDateKey(todayKey, offset));
    }
    return list;
  }, [allRecordsByDate, rangeMode, todayKey]);

  const {
    chartData,
    phaseBreakdown,
    totalCompletedInWindow,
    totalPossibleInWindow,
    avgCompletionPct,
    activeDaysCount,
    streakDays,
    journalsInWindow,
    photosInWindow,
    bestDay,
    consistencyScore,
    targetMetDays,
    evaluatedGoalDays,
    totalGoalLoggedInWindow,
  } = useMemo(() => {
    let windowCompleted = 0;
    let windowPossible = 0;
    let windowJournals = 0;
    let windowPhotos = 0;

    let phaseMorningDone = 0;
    let phaseMorningTotal = 0;
    let phaseMiddayDone = 0;
    let phaseMiddayTotal = 0;
    let phaseEveningDone = 0;
    let phaseEveningTotal = 0;

    const targetSankalpas =
      scopeMode === 'all' ? sankalpaOptions : [activeSankalpa];

    const points: DailyChartPoint[] = dateKeysInWindow.map((dateKey) => {
      const rec: RitualProgressRecord | undefined = allRecordsByDate[dateKey];
      let morning = 0;
      let midday = 0;
      let evening = 0;
      let totalDone = 0;
      let totalPoss = 0;
      let journalsCount = 0;
      let photosCount = 0;

      if (rec) {
        targetSankalpas.forEach((sankalpa) => {
          const rituals = getRitualsForSankalpa(rec.customRituals || [], sankalpa.id);
          const completedMap = getCompletedMapForSankalpa(
            rec,
            sankalpa.id,
            primarySankalpaId
          );

          rituals.forEach((r) => {
            totalPoss += 1;
            if (r.phase === 'morning') phaseMorningTotal += 1;
            else if (r.phase === 'midday') phaseMiddayTotal += 1;
            else phaseEveningTotal += 1;

            if (completedMap[r.id]) {
              totalDone += 1;
              if (r.phase === 'morning') {
                morning += 1;
                phaseMorningDone += 1;
              } else if (r.phase === 'midday') {
                midday += 1;
                phaseMiddayDone += 1;
              } else {
                evening += 1;
                phaseEveningDone += 1;
              }
            }
          });
        });

        const journalEntries = Object.values(rec.journals || {});
        journalEntries.forEach((entry) => {
          if (!entry) return;
          if (scopeMode === 'active' && entry.sankalpaTagId !== activeSankalpa.id) return;
          journalsCount += 1;
          if (entry.photo?.dataUrl) photosCount += 1;
        });

        if (scopeMode === 'all') {
          Object.values(rec.memories || {}).forEach((photo) => {
            if (photo?.dataUrl) photosCount += 1;
          });
        } else {
          const activeRituals = getRitualsForSankalpa(
            rec.customRituals || [],
            activeSankalpa.id
          );
          activeRituals.forEach((r) => {
            if (rec.memories?.[r.id]?.dataUrl) photosCount += 1;
          });
        }
      } else {
        // Compute nominal possible baseline for empty unlogged days so % remains accurate
        targetSankalpas.forEach((sankalpa) => {
          const rituals = getRitualsForSankalpa(
            dailyRitualRecord.customRituals || [],
            sankalpa.id
          );
          totalPoss += rituals.length;
        });
      }

      const completionPct =
        totalPoss > 0 ? Math.min(100, Math.round((totalDone / totalPoss) * 100)) : 0;

      const circumambulationsDone = Math.max(
        0,
        rec?.dailyGoalProgress?.circumambulationsDone || 0
      );
      const meditationMinutesDone = Math.max(
        0,
        rec?.dailyGoalProgress?.meditationMinutesDone || 0
      );
      const goalActual =
        activeGoalFocus === 'circumambulations'
          ? circumambulationsDone
          : meditationMinutesDone;
      const goalTarget = Math.max(1, activeGoalTarget);
      const goalAttainmentPct = Math.min(
        100,
        Math.round((goalActual / goalTarget) * 100)
      );

      if (rec) {
        windowCompleted += totalDone;
        windowPossible += totalPoss;
        windowJournals += journalsCount;
        windowPhotos += photosCount;
      }

      return {
        dateKey,
        shortDate: formatDateShort(dateKey, todayKey),
        fullDateLabel: formatDateFull(dateKey),
        isToday: dateKey === todayKey,
        hasRecord: Boolean(rec),
        morning,
        midday,
        evening,
        totalCompleted: totalDone,
        totalPossible: totalPoss,
        completionPct,
        journalsCount,
        photosCount,
        circumambulationsDone,
        meditationMinutesDone,
        circumambulationsTarget: dailyGoalSetting.circumambulationsTarget,
        meditationMinutesTarget: dailyGoalSetting.meditationMinutesTarget,
        goalActual,
        goalTarget,
        goalAttainmentPct,
      };
    });

    const recordedPoints = points.filter((p) => p.hasRecord);
    const activeDays = recordedPoints.filter((p) => p.totalCompleted > 0).length;
    const avgPct =
      recordedPoints.length > 0
        ? Math.round(
            recordedPoints.reduce((acc, p) => acc + p.completionPct, 0) /
              recordedPoints.length
          )
        : 0;

    // Compute consecutive days streak with >=1 completion ending at today (or yesterday)
    let streak = 0;
    const hasDoneOnDate = (dk: string): boolean => {
      const rec = allRecordsByDate[dk];
      if (!rec) return false;
      return targetSankalpas.some((s) => {
        const map = getCompletedMapForSankalpa(rec, s.id, primarySankalpaId);
        return Object.keys(map).length > 0;
      });
    };

    let cursor = todayKey;
    if (!hasDoneOnDate(cursor)) {
      cursor = shiftDateKey(todayKey, -1);
    }
    while (hasDoneOnDate(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
      if (streak > 365) break;
    }

    const peakDay =
      recordedPoints.length > 0
        ? recordedPoints.reduce((best, curr) =>
            curr.totalCompleted > best.totalCompleted ? curr : best
          )
        : null;

    const phases: PhaseSummaryBar[] = [
      {
        phase: 'Morning',
        pct:
          phaseMorningTotal > 0
            ? Math.round((phaseMorningDone / phaseMorningTotal) * 100)
            : 0,
        done: phaseMorningDone,
        total: phaseMorningTotal,
        fill: '#d97706',
      },
      {
        phase: 'Midday',
        pct:
          phaseMiddayTotal > 0
            ? Math.round((phaseMiddayDone / phaseMiddayTotal) * 100)
            : 0,
        done: phaseMiddayDone,
        total: phaseMiddayTotal,
        fill: '#0284c7',
      },
      {
        phase: 'Evening',
        pct:
          phaseEveningTotal > 0
            ? Math.round((phaseEveningDone / phaseEveningTotal) * 100)
            : 0,
        done: phaseEveningDone,
        total: phaseEveningTotal,
        fill: '#ea580c',
      },
    ];

    // Consistency Score: average daily goal attainment (0–100%) across evaluated logged days (incl. today)
    const goalEvalPoints = points.filter(
      (p) => p.hasRecord || p.isToday || p.goalActual > 0
    );
    const goalDaysCount = goalEvalPoints.length;
    const metDaysCount = goalEvalPoints.filter(
      (p) => p.goalActual >= p.goalTarget
    ).length;
    const totalGoalUnits = goalEvalPoints.reduce((acc, p) => acc + p.goalActual, 0);
    const score =
      goalDaysCount > 0
        ? Math.round(
            goalEvalPoints.reduce((acc, p) => acc + p.goalAttainmentPct, 0) /
              goalDaysCount
          )
        : 0;

    return {
      chartData: points,
      phaseBreakdown: phases,
      totalCompletedInWindow: windowCompleted,
      totalPossibleInWindow: windowPossible,
      avgCompletionPct: avgPct,
      activeDaysCount: activeDays,
      streakDays: streak,
      journalsInWindow: windowJournals,
      photosInWindow: windowPhotos,
      bestDay: peakDay,
      consistencyScore: score,
      targetMetDays: metDaysCount,
      evaluatedGoalDays: goalDaysCount,
      totalGoalLoggedInWindow: totalGoalUnits,
    };
  }, [
    allRecordsByDate,
    dateKeysInWindow,
    scopeMode,
    sankalpaOptions,
    activeSankalpa,
    primarySankalpaId,
    dailyRitualRecord.customRituals,
    todayKey,
    activeGoalFocus,
    activeGoalTarget,
    dailyGoalSetting.circumambulationsTarget,
    dailyGoalSetting.meditationMinutesTarget,
  ]);

  const hasAnyCompletedRitual = totalCompletedInWindow > 0;

  return (
    <section
      aria-label="Spiritual Journey Visual Progress Dashboard"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <TrendingUp className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              {getLocalizedText(
                {
                  en: 'Spiritual Journey Visual Progress Dashboard',
                  te: 'ఆధ్యాత్మిక యాత్ర పురోగతి చార్ట్ (Visual Progress)',
                  hi: 'आध्यात्मिक यात्रा प्रगति डैशबोर्ड',
                  mr: 'आध्यात्मिक प्रवास प्रगती डॅशबोर्ड',
                },
                language
              )}
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {scopeMode === 'active'
              ? `Tracking completed rituals & journal reflections over time for ${activeSankalpa.pilgrimName} (${activeSankalpa.ghatName}).`
              : `Aggregated ritual progress across all ${sankalpaOptions.length} saved family Sankalpa profiles.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Sankalpa Scope Switcher */}
          <div
            role="group"
            aria-label="Sankalpa chart scope"
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
          >
            <button
              type="button"
              onClick={() => setScopeMode('active')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                scopeMode === 'active'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Active Sankalpa
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('all')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                scopeMode === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Sankalpas ({sankalpaOptions.length})
            </button>
          </div>

          {/* Timeframe Selector */}
          <div
            role="group"
            aria-label="Timeframe range"
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
          >
            {(
              [
                { id: '7d', label: '7 Days' },
                { id: '14d', label: '14 Days' },
                { id: 'recorded', label: 'All Logged' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRangeMode(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  rangeMode === opt.id
                    ? 'bg-slate-900 text-white dark:bg-orange-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Chart Style Switcher */}
          <div
            role="group"
            aria-label="Chart visualization mode"
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
          >
            <button
              type="button"
              onClick={() => setChartMode('phases')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                chartMode === 'phases'
                  ? 'bg-slate-900 text-white dark:bg-blue-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>By Phase</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('trend')}
              className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                chartMode === 'trend'
                  ? 'bg-slate-900 text-white dark:bg-blue-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Completion %</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5-Column Quantitative KPI Summary Strip (Includes Goal Consistency Score) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
            <span>Rituals Completed</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-black text-slate-900 dark:text-white">
            {totalCompletedInWindow}
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1">
              / {totalPossibleInWindow}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            Across {activeDaysCount} active {activeDaysCount === 1 ? 'day' : 'days'}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
            <span>Avg Daily Completion</span>
            <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-black text-emerald-700 dark:text-emerald-400">
            {avgCompletionPct}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {bestDay
              ? `Peak: ${bestDay.totalCompleted} rituals (${bestDay.shortDate})`
              : 'No logged peak yet'}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
            <span>Consecutive Streak</span>
            <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-black text-amber-700 dark:text-amber-400">
            {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            Continuous devotional observance
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
            <span>Journal &amp; Photo Log</span>
            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-1 font-mono tabular-nums text-xl font-black text-blue-700 dark:text-blue-400">
            {journalsInWindow}
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1">
              {journalsInWindow === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {photosInWindow} camera {photosInWindow === 1 ? 'memory' : 'memories'} attached
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px]">
            <span>Consistency Score</span>
            <Target className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
          </div>
          <div
            className={`mt-1 font-mono tabular-nums text-xl font-black ${
              consistencyScore >= 80
                ? 'text-emerald-700 dark:text-emerald-400'
                : consistencyScore >= 40
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {consistencyScore}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {targetMetDays}/{evaluatedGoalDays} days hit {activeGoalFocus === 'circumambulations' ? 'Parikrama' : 'Dhyana'} goal
          </div>
        </div>
      </div>

      {/* Charts Grid: Time-Series Chart (8 cols) + Phase Consistency Breakdown (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Main Time-Series Chart */}
        <div className="lg:col-span-8 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                <span>
                  {chartMode === 'phases'
                    ? 'Completed Rituals Over Time (Morning · Midday · Evening)'
                    : 'Daily Completion Rate (%) Over Time'}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Updates live as you check off rituals or record journal reflections.
              </p>
            </div>

            {chartMode === 'phases' ? (
              <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
                  Morning
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
                  Midday
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-orange-600 inline-block" />
                  Evening
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Completion %
                </span>
              </div>
            )}
          </div>

          <div className="w-full h-[250px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'phases' ? (
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 2 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.22}
                  />
                  <XAxis
                    dataKey="shortDate"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1', strokeOpacity: 0.45 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#94a3b8', fillOpacity: 0.1 }}
                    content={(props) => (
                      <CustomProgressTooltip
                        active={props.active}
                        payload={props.payload as unknown as CustomTooltipPayloadItem[]}
                        chartMode="phases"
                      />
                    )}
                  />
                  <Bar
                    dataKey="morning"
                    name="Morning"
                    stackId="rituals"
                    fill="#d97706"
                    radius={[0, 0, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="midday"
                    name="Midday"
                    stackId="rituals"
                    fill="#0284c7"
                    radius={[0, 0, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="evening"
                    name="Evening"
                    stackId="rituals"
                    fill="#ea580c"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              ) : (
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 2 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.22}
                  />
                  <XAxis
                    dataKey="shortDate"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1', strokeOpacity: 0.45 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ReferenceLine
                    y={100}
                    stroke="#059669"
                    strokeDasharray="4 4"
                    strokeOpacity={0.45}
                  />
                  <Tooltip
                    cursor={{ stroke: '#059669', strokeWidth: 1, strokeOpacity: 0.4 }}
                    content={(props) => (
                      <CustomProgressTooltip
                        active={props.active}
                        payload={props.payload as unknown as CustomTooltipPayloadItem[]}
                        chartMode="trend"
                      />
                    )}
                  />
                  <Area
                    type="monotone"
                    dataKey="completionPct"
                    name="Completion %"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="#059669"
                    fillOpacity={0.16}
                    dot={{ r: 3.5, fill: '#059669', strokeWidth: 1.5, stroke: '#ffffff' }}
                    activeDot={{ r: 5.5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Phase Consistency Breakdown Horizontal Bar Chart */}
        <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
              Sacred Phase Balance
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Completion share across daily ritual windows in recorded days.
            </p>
          </div>

          <div className="w-full h-[155px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={phaseBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#94a3b8"
                  strokeOpacity={0.22}
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1', strokeOpacity: 0.45 }}
                />
                <YAxis
                  type="category"
                  dataKey="phase"
                  width={56}
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#94a3b8', fillOpacity: 0.1 }}
                  formatter={(value: unknown, _name: unknown, item: { payload?: PhaseSummaryBar }) => {
                    const p = item?.payload;
                    return [`${value}% (${p?.done ?? 0}/${p?.total ?? 0})`, 'Completion'];
                  }}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pct" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {phaseBreakdown.map((entry) => (
                    <Cell key={entry.phase} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            {phaseBreakdown.map((p) => (
              <div
                key={`phase-stat-${p.phase}`}
                className="flex items-center justify-between font-mono tabular-nums"
              >
                <span className="font-sans text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block shrink-0"
                    style={{ backgroundColor: p.fill }}
                  />
                  <span>{p.phase}</span>
                </span>
                <span className="text-slate-900 dark:text-white font-bold">
                  {p.done}/{p.total}{' '}
                  <span className="text-slate-500 dark:text-slate-400 font-normal">
                    ({p.pct}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Line Chart: Actual Daily Sadhana Progress vs. Daily Goal Target + Consistency Score */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Target className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Daily Goal vs. Actual Progress (
                {activeGoalFocus === 'circumambulations'
                  ? 'Circumambulation Rounds'
                  : 'Meditation Minutes'}
                )
              </h4>
              <span
                className={`font-mono tabular-nums text-[11px] font-bold px-2 py-0.5 rounded border ${
                  consistencyScore >= 80
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : consistencyScore >= 40
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Consistency Score: {consistencyScore}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              Target: {activeGoalTarget}{' '}
              {activeGoalFocus === 'circumambulations' ? 'rounds/day' : 'min/day'} · Logged in window:{' '}
              {totalGoalLoggedInWindow}{' '}
              {activeGoalFocus === 'circumambulations' ? 'rounds' : 'mins'} · Target met on{' '}
              {targetMetDays}/{evaluatedGoalDays} day(s)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Legend */}
            <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span
                  className={`w-3 h-0.5 inline-block ${
                    activeGoalFocus === 'circumambulations' ? 'bg-orange-600' : 'bg-sky-600'
                  }`}
                />
                <span>Actual</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed border-emerald-600 inline-block" />
                <span>Goal Target ({activeGoalTarget})</span>
              </span>
            </div>

            {/* Metric Switcher */}
            <div
              role="group"
              aria-label="Compare daily goal metric"
              className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-[11px]"
            >
              <button
                type="button"
                onClick={() => setGoalFocusOverride('circumambulations')}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  activeGoalFocus === 'circumambulations'
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>Circumambulations</span>
              </button>
              <button
                type="button"
                onClick={() => setGoalFocusOverride('meditation')}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  activeGoalFocus === 'meditation'
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Meditation Mins</span>
              </button>
            </div>
          </div>
        </div>

        <div className="w-full h-[220px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 2 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#94a3b8"
                strokeOpacity={0.22}
              />
              <XAxis
                dataKey="shortDate"
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1', strokeOpacity: 0.45 }}
              />
              <YAxis
                allowDecimals={false}
                domain={[
                  0,
                  (dataMax: number) => Math.max(activeGoalTarget + 2, dataMax + 2),
                ]}
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeOpacity: 0.45 }}
                content={(props) => (
                  <CustomGoalComparisonTooltip
                    active={props.active}
                    payload={props.payload as unknown as CustomTooltipPayloadItem[]}
                    goalFocus={activeGoalFocus}
                  />
                )}
              />
              <Line
                type="monotone"
                dataKey="goalTarget"
                name="Daily Target"
                stroke="#059669"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                activeDot={false}
              />
              <Line
                type="monotone"
                dataKey="goalActual"
                name={
                  activeGoalFocus === 'circumambulations'
                    ? 'Circumambulations Logged'
                    : 'Meditation Minutes Logged'
                }
                stroke={activeGoalFocus === 'circumambulations' ? '#ea580c' : '#0284c7'}
                strokeWidth={2.75}
                dot={{
                  r: 4,
                  fill: activeGoalFocus === 'circumambulations' ? '#ea580c' : '#0284c7',
                  strokeWidth: 1.5,
                  stroke: '#ffffff',
                }}
                activeDot={{
                  r: 6,
                  fill: activeGoalFocus === 'circumambulations' ? '#ea580c' : '#0284c7',
                  stroke: '#ffffff',
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Empty or Guidance Footer Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
        <span className="text-slate-600 dark:text-slate-400">
          {!hasAnyCompletedRitual
            ? 'No rituals completed yet in this range. Mark any daily observance complete below to populate your journey chart.'
            : 'History accumulates automatically per calendar day from your offline Pilgrim Vault.'}
        </span>

        {onOpenDailyRituals && (
          <button
            type="button"
            onClick={onOpenDailyRituals}
            className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {hasAnyCompletedRitual ? "Update Today's Rituals" : "Log First Ritual Today"}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </section>
  );
};
