import React, { useMemo, useState, useEffect } from 'react';
import {
  BellRing,
  Bell,
  BellOff,
  Compass,
  Timer,
  Clock,
  Send,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  X,
  Check,
  Target,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { DailyGoalType } from '../lib/dailyRituals';
import {
  buildGoalPushNotificationPayload,
  format24HDisplay,
  getZonedClockParts,
} from '../lib/ritualNotifications';
import { getLocalizedText } from '../lib/translations';

const PRIMARY_TIME_PRESETS: { time24: string; label: string }[] = [
  { time24: '05:30', label: '05:30 AM' },
  { time24: '06:15', label: '06:15 AM' },
  { time24: '07:00', label: '07:00 AM' },
];

const EVENING_TIME_PRESETS: { time24: string; label: string }[] = [
  { time24: '17:30', label: '05:30 PM' },
  { time24: '18:30', label: '06:30 PM' },
  { time24: '20:00', label: '08:00 PM' },
];

export const GoalPushNotificationSection: React.FC = () => {
  const {
    language,
    activeSankalpa,
    dailyGoalSetting,
    updateDailyGoalSetting,
    dailyRitualRecord,
    ritualTimeZone,
    notificationsEnabled,
    requestNotificationPermission,
    pushNotifications,
    dismissNotification,
    activeRitualAlertToast,
    dismissRitualAlertToast,
    goalPushSettings,
    updateGoalPushSettings,
    setGoalPushActiveSync,
    triggerGoalPushNotificationNow,
    speakSafetyAlert,
    ttsLanguage,
  } = usePushkar();

  const [configGoalTab, setConfigGoalTab] = useState<DailyGoalType>(
    dailyGoalSetting.goalType
  );
  const [isRequestingPerm, setIsRequestingPerm] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Sync viewed tab whenever user switches their primary daily goal
  useEffect(() => {
    setConfigGoalTab(dailyGoalSetting.goalType);
  }, [dailyGoalSetting.goalType]);

  const zonedClock = useMemo(() => getZonedClockParts(ritualTimeZone), [ritualTimeZone]);

  const browserPermissionState: NotificationPermission | 'unsupported' = useMemo(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }, [notificationsEnabled, isRequestingPerm]);

  const circumambulationsDone =
    dailyRitualRecord.dailyGoalProgress?.circumambulationsDone || 0;
  const meditationDone =
    dailyRitualRecord.dailyGoalProgress?.meditationMinutesDone || 0;

  const isViewingCirc = configGoalTab === 'circumambulations';
  const activeRule = goalPushSettings[configGoalTab];
  const viewedTarget = isViewingCirc
    ? dailyGoalSetting.circumambulationsTarget
    : dailyGoalSetting.meditationMinutesTarget;
  const viewedDone = isViewingCirc ? circumambulationsDone : meditationDone;
  const viewedRemaining = Math.max(0, viewedTarget - viewedDone);
  const viewedPct =
    viewedTarget > 0 ? Math.min(100, Math.round((viewedDone / viewedTarget) * 100)) : 0;

  const showSavedFlash = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => {
      setSavedNotice((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const handleEnableBrowserPush = async () => {
    setIsRequestingPerm(true);
    const granted = await requestNotificationPermission();
    setIsRequestingPerm(false);
    if (granted) {
      showSavedFlash('Browser OS push notifications enabled.');
    }
  };

  const handleRuleUpdate = (
    updates: Partial<typeof activeRule>,
    feedback?: string
  ) => {
    updateGoalPushSettings(configGoalTab, updates);
    if (feedback) showSavedFlash(feedback);
  };

  const livePreview = useMemo(
    () =>
      buildGoalPushNotificationPayload({
        goalType: configGoalTab,
        target: viewedTarget,
        done: viewedDone,
        ghatName: activeSankalpa.ghatName,
        pilgrimName: activeSankalpa.pilgrimName,
        tzAbbrev: zonedClock.tzAbbrev,
        triggerReason: 'scheduled',
      }),
    [
      configGoalTab,
      viewedTarget,
      viewedDone,
      activeSankalpa.ghatName,
      activeSankalpa.pilgrimName,
      zonedClock.tzAbbrev,
    ]
  );

  const recentGoalPushes = useMemo(
    () =>
      pushNotifications
        .filter((n) => {
          const lower = n.title.toLowerCase();
          return (
            lower.includes('circumambulation') ||
            lower.includes('meditation') ||
            lower.includes('goal') ||
            lower.includes('pacing')
          );
        })
        .slice(0, 4),
    [pushNotifications]
  );

  const isPrimaryGoal = dailyGoalSetting.goalType === configGoalTab;

  return (
    <section
      id="goal-push-notifications"
      className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BellRing className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {getLocalizedText(
                {
                  en: 'Daily Goal Push Notifications · Meditation & Circumambulations',
                  te: 'రోజువారీ లక్ష్య పుష్ అలర్ట్‌లు · ధ్యానం & ప్రదక్షిణలు',
                  hi: 'दैनिक लक्ष्य पुश सूचनाएं · ध्यान एवं परिक्रमा',
                  mr: 'दैनिक ध्येय पुश सूचना · ध्यान व प्रदक्षिणा',
                },
                language
              )}
            </h3>
            <span className="font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-blue-400">
              · {zonedClock.tzAbbrev}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Schedule personalized push reminders tied directly to your{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {dailyGoalSetting.goalType === 'circumambulations'
                ? `Circumambulation (${dailyGoalSetting.circumambulationsTarget} rounds)`
                : `Meditation (${dailyGoalSetting.meditationMinutesTarget} mins)`}
            </strong>{' '}
            goal progress at {activeSankalpa.ghatName}.
          </p>
        </div>

        {/* Browser Push & Sync Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const nextSync = !goalPushSettings.activeGoalSync;
              setGoalPushActiveSync(nextSync);
              showSavedFlash(
                nextSync
                  ? 'Synced reminders to your active selected goal only.'
                  : 'Push alerts active for both Meditation and Circumambulations.'
              );
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              goalPushSettings.activeGoalSync
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-700 dark:border-blue-700'
                : 'bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Target className="w-3.5 h-3.5 shrink-0" />
            <span>
              {goalPushSettings.activeGoalSync
                ? 'Sync: Active Goal Only'
                : 'Sync: Both Goals'}
            </span>
          </button>

          {browserPermissionState === 'granted' || notificationsEnabled ? (
            <span className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1.5 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Browser Push Enabled</span>
            </span>
          ) : browserPermissionState === 'denied' ? (
            <span className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>OS Push Blocked · In-App Alerts Active</span>
            </span>
          ) : browserPermissionState === 'unsupported' ? (
            <span className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <Bell className="w-3.5 h-3.5" />
              <span>In-App Push Active</span>
            </span>
          ) : (
            <button
              type="button"
              disabled={isRequestingPerm}
              onClick={handleEnableBrowserPush}
              className="min-h-[38px] px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>
                {isRequestingPerm ? 'Requesting...' : 'Enable Push Notifications'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Live Triggered Toast Preview Banner */}
      {activeRitualAlertToast && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <BellRing className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>{activeRitualAlertToast.title}</span>
                <span className="font-mono tabular-nums text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  · {activeRitualAlertToast.triggeredAt}
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-200 mt-0.5">
                {activeRitualAlertToast.message}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                speakSafetyAlert(
                  `${activeRitualAlertToast.title}. ${activeRitualAlertToast.message}`,
                  ttsLanguage
                )
              }
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Speak</span>
            </button>
            <button
              type="button"
              onClick={dismissRitualAlertToast}
              aria-label="Dismiss notification banner"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Goal Type Selector Cards (Circumambulations vs Meditation) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        {(
          [
            {
              id: 'circumambulations' as const,
              title: 'Circumambulations (Parikrama)',
              icon: Compass,
              done: circumambulationsDone,
              target: dailyGoalSetting.circumambulationsTarget,
              unit: 'rounds',
              rule: goalPushSettings.circumambulations,
            },
            {
              id: 'meditation' as const,
              title: 'Meditation (Dhyana)',
              icon: Timer,
              done: meditationDone,
              target: dailyGoalSetting.meditationMinutesTarget,
              unit: 'mins',
              rule: goalPushSettings.meditation,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isSelectedTab = configGoalTab === item.id;
          const isActiveDailyGoal = dailyGoalSetting.goalType === item.id;
          const isRuleLive =
            item.rule.enabled && (!goalPushSettings.activeGoalSync || isActiveDailyGoal);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setConfigGoalTab(item.id)}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-2 ${
                isSelectedTab
                  ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-500 dark:border-orange-500'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  <Icon className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                  <span>{item.title}</span>
                </div>
                <span
                  className={`font-semibold text-[11px] flex items-center gap-1 ${
                    isRuleLive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isRuleLive ? 'bg-emerald-600' : 'bg-slate-400'
                    }`}
                  />
                  <span>
                    {isRuleLive
                      ? `Scheduled · ${format24HDisplay(item.rule.primaryTime24)}`
                      : goalPushSettings.activeGoalSync && !isActiveDailyGoal
                      ? 'Standby (Inactive Goal)'
                      : 'Paused'}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                  Progress: {item.done} / {item.target} {item.unit}
                </span>
                <span>
                  {isActiveDailyGoal ? 'Active Primary Goal' : 'Click to configure alerts'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Configuration & Live Push Preview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
        {/* Left 7 Cols: Schedule & Notification Rules */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                {isViewingCirc
                  ? 'Circumambulation Reminder Schedule'
                  : 'Meditation Reminder Schedule'}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {viewedDone}/{viewedTarget} {isViewingCirc ? 'rounds' : 'minutes'} done today (
                {viewedPct}%) · {viewedRemaining} remaining
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!isPrimaryGoal && (
                <button
                  type="button"
                  onClick={() => {
                    updateDailyGoalSetting({ goalType: configGoalTab });
                    showSavedFlash(
                      `Switched active daily goal to ${
                        isViewingCirc ? 'Circumambulations' : 'Meditation'
                      }.`
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-orange-500 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  Set as Active Goal
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  handleRuleUpdate(
                    { enabled: !activeRule.enabled },
                    `${isViewingCirc ? 'Circumambulation' : 'Meditation'} push reminders ${
                      !activeRule.enabled ? 'enabled' : 'paused'
                    }.`
                  )
                }
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer ${
                  activeRule.enabled
                    ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                    : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                {activeRule.enabled ? (
                  <>
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Alerts: ON</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-3.5 h-3.5" />
                    <span>Alerts: OFF</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Primary Reminder Time + Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label
                htmlFor="goal-primary-reminder-time"
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300"
              >
                <Clock className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                <span>Primary Daily Push Time</span>
              </label>
              <input
                id="goal-primary-reminder-time"
                type="time"
                value={activeRule.primaryTime24}
                onChange={(e) =>
                  handleRuleUpdate(
                    { primaryTime24: e.target.value },
                    `Primary alert updated to ${format24HDisplay(e.target.value)}.`
                  )
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {PRIMARY_TIME_PRESETS.map((p) => (
                  <button
                    key={p.time24}
                    type="button"
                    onClick={() =>
                      handleRuleUpdate(
                        { primaryTime24: p.time24 },
                        `Primary time set to ${p.label}.`
                      )
                    }
                    className={`px-2 py-1 rounded border text-[10px] font-mono font-semibold cursor-pointer ${
                      activeRule.primaryTime24 === p.time24
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Evening Pacing Nudge Time */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="goal-evening-reminder-time"
                  className="text-[11px] font-bold text-slate-700 dark:text-slate-300"
                >
                  Evening Pacing Nudge
                </label>
                <button
                  type="button"
                  onClick={() =>
                    handleRuleUpdate(
                      { eveningNudgeEnabled: !activeRule.eveningNudgeEnabled },
                      `Evening pacing nudge ${
                        !activeRule.eveningNudgeEnabled ? 'enabled' : 'disabled'
                      }.`
                    )
                  }
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    activeRule.eveningNudgeEnabled
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {activeRule.eveningNudgeEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <input
                id="goal-evening-reminder-time"
                type="time"
                disabled={!activeRule.eveningNudgeEnabled}
                value={activeRule.eveningTime24}
                onChange={(e) =>
                  handleRuleUpdate(
                    { eveningTime24: e.target.value },
                    `Evening pacing alert set to ${format24HDisplay(e.target.value)}.`
                  )
                }
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 disabled:opacity-50 border border-slate-300 dark:border-slate-700 rounded-lg font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {EVENING_TIME_PRESETS.map((p) => (
                  <button
                    key={p.time24}
                    type="button"
                    disabled={!activeRule.eveningNudgeEnabled}
                    onClick={() =>
                      handleRuleUpdate(
                        { eveningTime24: p.time24 },
                        `Evening nudge set to ${p.label}.`
                      )
                    }
                    className={`px-2 py-1 rounded border text-[10px] font-mono font-semibold cursor-pointer disabled:opacity-50 ${
                      activeRule.eveningTime24 === p.time24
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-700 dark:border-blue-700'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Behavioral Toggles */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={activeRule.onlyNotifyIfIncomplete}
                onChange={(e) =>
                  handleRuleUpdate(
                    { onlyNotifyIfIncomplete: e.target.checked },
                    'Updated completion guard preference.'
                  )
                }
                className="w-4 h-4 accent-orange-600 rounded cursor-pointer"
              />
              <span>
                Only send reminder if daily goal is still incomplete (&lt;{' '}
                {viewedTarget} {isViewingCirc ? 'rounds' : 'mins'})
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={activeRule.speakVoiceAlert}
                onChange={(e) =>
                  handleRuleUpdate(
                    { speakVoiceAlert: e.target.checked },
                    `Voice readout ${e.target.checked ? 'enabled' : 'muted'} for goal alerts.`
                  )
                }
                className="w-4 h-4 accent-orange-600 rounded cursor-pointer"
              />
              <span>Speak goal reminder aloud in selected TTS language</span>
            </label>
          </div>

          {savedNotice && (
            <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>

        {/* Right 5 Cols: Live Push Payload Preview + Send Trigger */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Push Notification Preview
            </span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              {format24HDisplay(activeRule.primaryTime24)} {zonedClock.tzAbbrev}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-orange-700 dark:text-orange-400">
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span>Pushkar Sahayak · Goal Alert</span>
            </div>
            <div className="font-bold text-slate-900 dark:text-white leading-snug">
              {livePreview.title}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {livePreview.message}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
            <button
              type="button"
              onClick={() => triggerGoalPushNotificationNow(configGoalTab, 'test')}
              className="w-full min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                Send {isViewingCirc ? 'Circumambulation' : 'Meditation'} Push Now
              </span>
            </button>
          </div>

          {/* Recent Goal Push Delivery Log */}
          {recentGoalPushes.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recent Goal Push Alerts ({recentGoalPushes.length})
              </div>
              <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                {recentGoalPushes.map((notif) => (
                  <div
                    key={notif.id}
                    className="px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {notif.title}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 truncate">
                        {notif.timestamp} · {notif.message}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissNotification(notif.id)}
                      aria-label="Dismiss goal push notification"
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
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
