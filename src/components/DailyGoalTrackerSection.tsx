import React, { useState, useEffect } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { getTodayDateKey } from '../lib/dailyRituals';
import {
  Target,
  Compass,
  Clock,
  CheckCircle2,
  Plus,
  Minus,
  RotateCcw,
  Save,
  Play,
  Pause,
  TimerReset,
  History,
  Check,
} from 'lucide-react';

const CIRCUMAMBULATION_PRESETS = [3, 7, 11, 21, 108];
const MEDITATION_PRESETS = [15, 20, 30, 45, 60];

function formatTimerClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DailyGoalTrackerSection: React.FC = () => {
  const {
    dailyGoalSetting,
    dailyGoalMetrics,
    updateDailyGoalSetting,
    logDailyGoalProgress,
    resetDailyGoalProgressForDate,
    selectedRitualDateKey,
    setSelectedRitualDateKey,
  } = usePushkar();

  const todayKey = getTodayDateKey();
  const activeDateKey = selectedRitualDateKey || todayKey;
  const isViewingPastDate = activeDateKey !== todayKey;

  const isCircumambulation = dailyGoalSetting.goalType === 'circumambulations';
  const activeTarget = isCircumambulation
    ? dailyGoalSetting.circumambulationsTarget
    : dailyGoalSetting.meditationMinutesTarget;

  const [draftTargetInput, setDraftTargetInput] = useState<string>(String(activeTarget));
  const [customLogInput, setCustomLogInput] = useState<string>(isCircumambulation ? '1' : '5');
  const [logNote, setLogNote] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // Built-in Live Meditation Timer state (in seconds)
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    setDraftTargetInput(String(activeTarget));
    setCustomLogInput(isCircumambulation ? '1' : '5');
  }, [activeTarget, isCircumambulation]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const showTempSaved = (msg: string) => {
    setSavedFeedback(msg);
    window.setTimeout(() => {
      setSavedFeedback((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleGoalTypeSwitch = (nextType: 'circumambulations' | 'meditation') => {
    if (nextType === dailyGoalSetting.goalType) return;
    setTimerRunning(false);
    updateDailyGoalSetting({ goalType: nextType });
    showTempSaved(
      nextType === 'circumambulations'
        ? 'Daily Goal focus switched to Circumambulations (Parikrama rounds).'
        : 'Daily Goal focus switched to Meditation (Dhyana minutes).'
    );
  };

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.max(1, Math.min(999, Math.round(Number(draftTargetInput) || activeTarget)));
    setDraftTargetInput(String(numeric));
    if (isCircumambulation) {
      updateDailyGoalSetting({ circumambulationsTarget: numeric });
      showTempSaved(`Daily target set to ${numeric} circumambulation rounds.`);
    } else {
      updateDailyGoalSetting({ meditationMinutesTarget: numeric });
      showTempSaved(`Daily target set to ${numeric} meditation minutes.`);
    }
  };

  const handlePresetClick = (presetVal: number) => {
    setDraftTargetInput(String(presetVal));
    if (isCircumambulation) {
      updateDailyGoalSetting({ circumambulationsTarget: presetVal });
      showTempSaved(`Daily target updated to ${presetVal} circumambulations.`);
    } else {
      updateDailyGoalSetting({ meditationMinutesTarget: presetVal });
      showTempSaved(`Daily target updated to ${presetVal} meditation minutes.`);
    }
  };

  const handleCustomLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.max(1, Math.min(999, Math.round(Number(customLogInput) || 0)));
    if (val <= 0) return;
    logDailyGoalProgress(val, dailyGoalSetting.goalType, logNote);
    setLogNote('');
    showTempSaved(
      `Logged +${val} ${isCircumambulation ? 'round(s)' : 'minute(s)'} for ${activeDateKey}.`
    );
  };

  const handleCommitMeditationTimer = () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    setTimerRunning(false);
    setElapsedSeconds(0);
    logDailyGoalProgress(
      mins,
      'meditation',
      logNote.trim() || `Timed Dhyana session (${formatTimerClock(elapsedSeconds)})`
    );
    setLogNote('');
    showTempSaved(`Logged +${mins} timed meditation minute(s).`);
  };

  const presets = isCircumambulation ? CIRCUMAMBULATION_PRESETS : MEDITATION_PRESETS;
  const activeLogs = dailyGoalMetrics.logs.filter((l) => l.type === dailyGoalSetting.goalType);

  return (
    <section
      id="daily-goal-tracker"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Target className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Daily Sadhana Goal (Parikrama &amp; Meditation)
            </h3>
            <span className="font-mono tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {isViewingPastDate ? activeDateKey : `Today · ${activeDateKey}`}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure your personal daily target of sacred circumambulations or meditation minutes and track live completion towards it.
          </p>
        </div>

        {/* Mode Toggle: Circumambulations vs Meditation Minutes */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isViewingPastDate && (
            <button
              type="button"
              onClick={() => setSelectedRitualDateKey(todayKey)}
              className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded-lg text-xs font-bold cursor-pointer"
            >
              Return to Today
            </button>
          )}
          <div
            role="group"
            aria-label="Select daily goal practice"
            className="inline-flex p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
          >
            <button
              type="button"
              onClick={() => handleGoalTypeSwitch('circumambulations')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                isCircumambulation
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Circumambulations</span>
            </button>
            <button
              type="button"
              onClick={() => handleGoalTypeSwitch('meditation')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                !isCircumambulation
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Meditation Mins</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace: Goal Configuration (Left) + Progress & Logging (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 5 Cols: Daily Target Settings */}
        <div className="lg:col-span-5 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {isCircumambulation
                ? 'Set Circumambulation Target'
                : 'Set Meditation Minute Target'}
            </h4>
            <span className="font-mono tabular-nums text-[11px] font-bold text-orange-700 dark:text-orange-400">
              Current: {activeTarget} {dailyGoalMetrics.unitShort}
            </span>
          </div>

          <form onSubmit={handleSaveTarget} className="space-y-3">
            <div>
              <label
                htmlFor="daily-goal-target-input"
                className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
              >
                {isCircumambulation
                  ? 'Target Parikrama Rounds per Day'
                  : 'Target Meditation Minutes per Day'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="daily-goal-target-input"
                  type="number"
                  min={1}
                  max={999}
                  step={1}
                  value={draftTargetInput}
                  onChange={(e) => setDraftTargetInput(e.target.value)}
                  className="w-28 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono tabular-nums text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isCircumambulation ? 'rounds / day' : 'minutes / day'}
                </span>
                <button
                  type="submit"
                  className="ml-auto px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Set Goal</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Quick Traditional Presets:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {presets.map((preset) => {
                  const isSelected = activeTarget === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handlePresetClick(preset)}
                      className={`px-2.5 py-1 rounded-lg border font-mono tabular-nums text-xs font-bold cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-orange-500'
                      }`}
                    >
                      {preset} {isCircumambulation ? 'rounds' : 'm'}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Secondary practice summary so user sees both numbers */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                Parikrama Today
              </span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                {dailyGoalMetrics.circumambulationsDone} / {dailyGoalMetrics.circumambulationsTarget} rounds
              </span>
            </div>
            <div className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                Dhyana Today
              </span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                {dailyGoalMetrics.meditationMinutesDone} / {dailyGoalMetrics.meditationMinutesTarget} min
              </span>
            </div>
          </div>

          {savedFeedback && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{savedFeedback}</span>
            </div>
          )}
        </div>

        {/* Right 7 Cols: Progress Bar, Quick Controls, Focus Timer & Activity Log */}
        <div className="lg:col-span-7 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
          {/* Progress Header & Percentage */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                {dailyGoalMetrics.unitLabel} Progress
              </div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono tabular-nums text-2xl font-black text-slate-900 dark:text-white">
                  {dailyGoalMetrics.current}
                </span>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-500 dark:text-slate-400">
                  / {dailyGoalMetrics.target} {dailyGoalMetrics.unitShort}
                </span>
              </div>
            </div>

            <div className="text-right">
              <span
                className={`font-mono tabular-nums text-2xl font-black ${
                  dailyGoalMetrics.achieved
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : dailyGoalMetrics.percentage >= 50
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-orange-700 dark:text-orange-400'
                }`}
              >
                {dailyGoalMetrics.percentage}%
              </span>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {dailyGoalMetrics.achieved ? (
                  <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Daily Goal Achieved
                  </span>
                ) : (
                  <span className="font-mono tabular-nums">
                    {dailyGoalMetrics.remaining} {dailyGoalMetrics.unitShort} remaining
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div
            role="progressbar"
            aria-label={`Daily goal progress for ${dailyGoalMetrics.unitLabel}`}
            aria-valuenow={dailyGoalMetrics.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="w-full h-3.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                dailyGoalMetrics.achieved
                  ? 'bg-emerald-600'
                  : dailyGoalMetrics.percentage >= 50
                  ? 'bg-amber-500'
                  : 'bg-orange-600'
              }`}
              style={{ width: `${dailyGoalMetrics.percentage}%` }}
            />
          </div>

          {/* Quick Increment & Undo Controls */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Log Progress
              </span>
              {dailyGoalMetrics.current > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    resetDailyGoalProgressForDate(dailyGoalSetting.goalType);
                    showTempSaved(
                      `Reset ${dailyGoalMetrics.unitLabel.toLowerCase()} count for ${activeDateKey}.`
                    );
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Day Count</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(isCircumambulation ? [1, 3, 7] : [5, 10, 15]).map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => {
                    logDailyGoalProgress(step, dailyGoalSetting.goalType, logNote);
                    setLogNote('');
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-bold font-mono tabular-nums inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    isCircumambulation
                      ? 'bg-orange-600 hover:bg-orange-700 text-white'
                      : 'bg-blue-700 hover:bg-blue-600 text-white'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {step} {isCircumambulation ? (step === 1 ? 'Round' : 'Rounds') : 'Min'}
                  </span>
                </button>
              ))}

              <button
                type="button"
                disabled={dailyGoalMetrics.current <= 0}
                onClick={() =>
                  logDailyGoalProgress(
                    isCircumambulation ? -1 : -5,
                    dailyGoalSetting.goalType,
                    'Manual adjustment'
                  )
                }
                className="px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold font-mono tabular-nums inline-flex items-center gap-1 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>{isCircumambulation ? '1' : '5m'}</span>
              </button>
            </div>

            {/* Custom Amount + Optional Context Note */}
            <form onSubmit={handleCustomLogSubmit} className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="number"
                min={1}
                max={999}
                value={customLogInput}
                onChange={(e) => setCustomLogInput(e.target.value)}
                aria-label="Custom progress increment"
                className="w-20 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder={
                  isCircumambulation
                    ? 'Optional ghat/temple note (e.g. Saraswati Mandir parikrama)'
                    : 'Optional focus note (e.g. Dawn Gayatri Dhyana)'
                }
                className="flex-1 min-w-[180px] px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                + Log Custom
              </button>
            </form>
          </div>

          {/* Built-in Live Meditation Timer when in Meditation Mode */}
          {!isCircumambulation && (
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div>
                  <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Live Dhyana Session Timer
                  </div>
                  <div className="font-mono tabular-nums text-lg font-black text-slate-900 dark:text-white">
                    {formatTimerClock(elapsedSeconds)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    timerRunning
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-blue-700 hover:bg-blue-600 text-white'
                  }`}
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start Timer'}</span>
                </button>

                {elapsedSeconds > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleCommitMeditationTimer}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Log {Math.max(1, Math.round(elapsedSeconds / 60))} Min
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setElapsedSeconds(0);
                      }}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg cursor-pointer"
                      aria-label="Reset meditation timer"
                    >
                      <TimerReset className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Session Log History for Active Date */}
          {activeLogs.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                <History className="w-3.5 h-3.5" />
                <span>Recent {dailyGoalMetrics.unitLabel} Entries ({activeLogs.length})</span>
              </div>
              <div className="max-h-28 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                {activeLogs.slice(0, 6).map((entry) => (
                  <div
                    key={entry.id}
                    className="py-1.5 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          entry.amount >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {entry.amount >= 0 ? `+${entry.amount}` : entry.amount}{' '}
                        {entry.type === 'circumambulations' ? 'rounds' : 'min'}
                      </span>
                      {entry.note && (
                        <span className="text-slate-600 dark:text-slate-400 truncate">
                          · {entry.note}
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {entry.loggedAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
