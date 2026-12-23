import React, { useMemo, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  evaluatePilgrimBadges,
  BadgeCategory,
  BadgeIconId,
  BadgeTone,
} from '../lib/pilgrimBadges';
import {
  Award,
  Sunrise,
  Sun,
  Sunset,
  Flame,
  MapPin,
  Compass,
  Landmark,
  BookOpen,
  Target,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface PilgrimBadgesSectionProps {
  onOpenDailyRituals?: () => void;
  onBookSlot?: () => void;
}

const BADGE_ICON_MAP: Record<
  BadgeIconId,
  React.ComponentType<{ className?: string }>
> = {
  sunrise: Sunrise,
  sun: Sun,
  sunset: Sunset,
  flame: Flame,
  'map-pin': MapPin,
  compass: Compass,
  landmark: Landmark,
  'book-open': BookOpen,
  target: Target,
};

const TONE_CLASSES: Record<
  BadgeTone,
  {
    medallion: string;
    cardBorder: string;
    accentText: string;
  }
> = {
  orange: {
    medallion: 'bg-orange-600 text-white',
    cardBorder: 'border-orange-300 dark:border-orange-800',
    accentText: 'text-orange-700 dark:text-orange-400',
  },
  amber: {
    medallion: 'bg-amber-600 text-white',
    cardBorder: 'border-amber-300 dark:border-amber-800',
    accentText: 'text-amber-700 dark:text-amber-400',
  },
  blue: {
    medallion: 'bg-blue-700 text-white',
    cardBorder: 'border-blue-300 dark:border-blue-800',
    accentText: 'text-blue-700 dark:text-blue-400',
  },
  emerald: {
    medallion: 'bg-emerald-700 text-white',
    cardBorder: 'border-emerald-300 dark:border-emerald-800',
    accentText: 'text-emerald-700 dark:text-emerald-400',
  },
};

export const PilgrimBadgesSection: React.FC<PilgrimBadgesSectionProps> = ({
  onOpenDailyRituals,
  onBookSlot,
}) => {
  const {
    dailyRitualRecord,
    pilgrimTags,
    myPasses,
    activeSankalpa,
    dailyGoalMetrics,
  } = usePushkar();

  const [filterMode, setFilterMode] = useState<'all' | 'earned' | BadgeCategory>('all');

  const summary = useMemo(
    () =>
      evaluatePilgrimBadges({
        currentRecord: dailyRitualRecord,
        pilgrimTags,
        myPasses,
        activeSankalpaId: activeSankalpa.id,
        dailyGoalMetrics,
      }),
    [dailyRitualRecord, pilgrimTags, myPasses, activeSankalpa.id, dailyGoalMetrics]
  );

  const visibleBadges = useMemo(() => {
    if (filterMode === 'all') return summary.badges;
    if (filterMode === 'earned') return summary.badges.filter((b) => b.unlocked);
    return summary.badges.filter((b) => b.category === filterMode);
  }, [summary.badges, filterMode]);

  const earnedPercent = Math.round(
    (summary.unlockedCount / Math.max(1, summary.totalCount)) * 100
  );

  return (
    <section
      id="pilgrim-badges-section"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Header & Earned Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Award className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Pilgrimage Badges &amp; Sacred Achievements
            </h3>
            <span className="font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {summary.unlockedCount} / {summary.totalCount} Earned ({earnedPercent}%)
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Unlock badges by completing rituals across morning, midday, and evening windows or visiting multiple unique Ghats.
          </p>
        </div>

        {/* Earned Icon Quick Ribbon */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {summary.badges
            .filter((b) => b.unlocked)
            .map((badge) => {
              const IconComp = BADGE_ICON_MAP[badge.icon];
              const tone = TONE_CLASSES[badge.tone];
              return (
                <div
                  key={`ribbon-${badge.id}`}
                  title={`${badge.title} — ${badge.unlockedDetail || badge.subtitle}`}
                  className={`w-9 h-9 rounded-xl ${tone.medallion} flex items-center justify-center shadow-xs`}
                >
                  <IconComp className="w-4 h-4" />
                </div>
              );
            })}
        </div>
      </div>

      {/* Live Unlock Telemetry Row + Filter Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Time Windows:{' '}
            <strong className="text-slate-900 dark:text-slate-200">
              {[
                summary.phasesCompleted.morning ? 'Morning' : null,
                summary.phasesCompleted.midday ? 'Midday' : null,
                summary.phasesCompleted.evening ? 'Evening' : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'None yet'}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Unique Ghats Visited:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
              {summary.uniqueGhats.length}
            </strong>
            {summary.uniqueGhats.length > 0 && (
              <span className="text-slate-500 dark:text-slate-400">
                {' '}
                ({summary.uniqueGhats.slice(0, 4).join(', ')}
                {summary.uniqueGhats.length > 4 ? `, +${summary.uniqueGhats.length - 4}` : ''})
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs shrink-0">
          {(
            [
              { id: 'all', label: `All (${summary.totalCount})` },
              { id: 'earned', label: `Earned (${summary.unlockedCount})` },
              { id: 'time-of-day', label: 'Time of Day' },
              { id: 'ghats', label: 'Unique Ghats' },
              { id: 'devotion', label: 'Devotion' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                filterMode === tab.id
                  ? 'bg-slate-900 text-white dark:bg-orange-600'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Badges Achievement Grid */}
      {visibleBadges.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400">
          No badges match this filter yet. Complete a daily ritual or check in at a sacred Ghat to earn your first badge.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleBadges.map((badge) => {
            const IconComp = BADGE_ICON_MAP[badge.icon];
            const tone = TONE_CLASSES[badge.tone];
            const pct = Math.round(
              (badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100
            );

            return (
              <div
                key={badge.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                  badge.unlocked
                    ? `bg-slate-50 dark:bg-slate-950 ${tone.cardBorder}`
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-85'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? tone.medallion
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <IconComp className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          badge.unlocked
                            ? tone.accentText
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {badge.category === 'time-of-day'
                          ? 'Time of Day'
                          : badge.category === 'ghats'
                          ? 'Ghat Explorer'
                          : 'Devotion'}
                      </span>

                      {badge.unlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Earned</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <Lock className="w-3 h-3" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                      {badge.title}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {badge.criteria}
                    </p>
                  </div>
                </div>

                {/* Progress Bar or Earned Evidence Footer */}
                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px]">
                  {badge.unlocked ? (
                    <div className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {badge.unlockedDetail}
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          Progress: {badge.progressCurrent}/{badge.progressTarget}
                        </span>
                        {badge.category === 'ghats' && onBookSlot ? (
                          <button
                            type="button"
                            onClick={onBookSlot}
                            className="text-blue-700 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                          >
                            Book Ghat Slot →
                          </button>
                        ) : onOpenDailyRituals ? (
                          <button
                            type="button"
                            onClick={onOpenDailyRituals}
                            className="text-orange-700 dark:text-orange-400 hover:underline font-bold cursor-pointer"
                          >
                            Log Ritual →
                          </button>
                        ) : null}
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-500 dark:bg-slate-400 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
