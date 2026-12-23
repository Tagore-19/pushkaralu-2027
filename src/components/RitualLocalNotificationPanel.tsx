import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  BellOff,
  Clock,
  Globe,
  Sunrise,
  Sun,
  Sunset,
  Sparkles,
  Send,
  CheckCircle2,
  X,
  Volume2,
} from 'lucide-react';
import { usePushkar } from '../context/PushkarContext';
import { getLocalizedText } from '../lib/translations';
import {
  RitualFocusMode,
  buildTimeZoneOptions,
  buildUpcomingRitualQueue,
  formatCountdownLabel,
  getZonedClockParts,
  parseSlotTo24HMinutes,
  resolveEffectivePhaseFromZonedClock,
} from '../lib/ritualNotifications';

export const RitualLocalNotificationPanel: React.FC = () => {
  const {
    language,
    activeSankalpa,
    dailyRitualMetrics,
    ritualReminders,
    upsertRitualReminder,
    toggleRitualReminder,
    notificationsEnabled,
    requestNotificationPermission,
    pushNotifications,
    dismissNotification,
    ritualFocus,
    setRitualFocus,
    ritualTimeZone,
    setRitualTimeZone,
    autoFocusNotifyEnabled,
    setAutoFocusNotifyEnabled,
    focusLeadMinutes,
    setFocusLeadMinutes,
    activeRitualAlertToast,
    dismissRitualAlertToast,
    triggerImmediateRitualReminder,
    speakSafetyAlert,
    ttsLanguage,
  } = usePushkar();

  const [nowTick, setNowTick] = useState(() => new Date());
  const [isRequestingPerm, setIsRequestingPerm] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeZoneOptions = useMemo(() => buildTimeZoneOptions(), []);
  const zonedClock = useMemo(
    () => getZonedClockParts(ritualTimeZone, nowTick),
    [ritualTimeZone, nowTick]
  );

  const dipSlotStartMins = useMemo(
    () => parseSlotTo24HMinutes(activeSankalpa?.slot || '06:00 AM', 360),
    [activeSankalpa?.slot]
  );

  const upcomingQueue = useMemo(
    () =>
      buildUpcomingRitualQueue({
        rituals: dailyRitualMetrics.rituals,
        completedMap: dailyRitualMetrics.completedMap,
        focusMode: ritualFocus,
        dipSlotStartMins,
        zonedTotalMinutes: zonedClock.totalMinutes,
        ritualReminders,
        activeSankalpaId: activeSankalpa.id,
        leadMinutes: focusLeadMinutes,
      }),
    [
      dailyRitualMetrics.rituals,
      dailyRitualMetrics.completedMap,
      ritualFocus,
      dipSlotStartMins,
      zonedClock.totalMinutes,
      ritualReminders,
      activeSankalpa.id,
      focusLeadMinutes,
    ]
  );

  const nextUpcomingPending = useMemo(
    () => upcomingQueue.find((item) => !item.isCompleted) || upcomingQueue[0],
    [upcomingQueue]
  );

  const effectiveFocusPhase = useMemo(
    () =>
      ritualFocus === 'auto'
        ? resolveEffectivePhaseFromZonedClock(
            zonedClock.totalMinutes,
            dailyRitualMetrics.rituals,
            dailyRitualMetrics.completedMap
          )
        : ritualFocus,
    [ritualFocus, zonedClock.totalMinutes, dailyRitualMetrics.rituals, dailyRitualMetrics.completedMap]
  );

  const ritualAlertFeed = useMemo(
    () =>
      pushNotifications
        .filter(
          (n) =>
            n.title.toLowerCase().includes('ritual') ||
            n.title.toLowerCase().includes('reminder')
        )
        .slice(0, 3),
    [pushNotifications]
  );

  const handleEnableBrowserPush = async () => {
    setIsRequestingPerm(true);
    await requestNotificationPermission();
    setIsRequestingPerm(false);
  };

  const handleToggleArmRitual = (item: (typeof upcomingQueue)[number]) => {
    if (item.armedReminder) {
      toggleRitualReminder(item.armedReminder.id);
      return;
    }
    const existing = ritualReminders.find(
      (r) => r.ritualId === item.ritual.id && r.sankalpaTagId === activeSankalpa.id
    );
    if (existing) {
      toggleRitualReminder(existing.id);
      return;
    }
    upsertRitualReminder({
      ritualId: item.ritual.id,
      ritualTitle: getLocalizedText(item.ritual.title, language),
      sankalpaTagId: activeSankalpa.id,
      sankalpaLabel: activeSankalpa.label,
      ghatId: activeSankalpa.ghatId,
      ghatName: activeSankalpa.ghatName,
      reminderTime: item.scheduledTime24,
      leadMinutes: focusLeadMinutes,
      enabled: true,
    });
  };

  const heading = getLocalizedText(
    {
      en: 'Local Ritual Notification System (Focus & Time Zone)',
      te: 'స్థానిక విధి రిమైండర్ వ్యవస్థ (సమయ మండలం & దృష్టి)',
      hi: 'स्थानीय अनुष्ठान सूचना प्रणाली (ध्यान एवं समय क्षेत्र)',
      mr: 'स्थानिक विधी सूचना प्रणाली (लक्ष व वेळ क्षेत्र)',
    },
    language
  );

  return (
    <section className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5">
      {/* Header & Zoned Live Clock */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BellRing className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{heading}</h3>
            <span className="font-mono tabular-nums text-xs font-semibold text-blue-700 dark:text-blue-400">
              · {zonedClock.formattedTime12h} {zonedClock.tzAbbrev}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Automatically triggers timely local alerts for upcoming rituals matching your active{' '}
            <strong className="text-slate-800 dark:text-slate-200">{effectiveFocusPhase}</strong> focus
            in{' '}
            <strong className="text-slate-800 dark:text-slate-200">{zonedClock.timeZone}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAutoFocusNotifyEnabled(!autoFocusNotifyEnabled)}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              autoFocusNotifyEnabled
                ? 'bg-emerald-700 hover:bg-emerald-600 border-emerald-700 text-white'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {autoFocusNotifyEnabled ? (
              <BellRing className="w-3.5 h-3.5" />
            ) : (
              <BellOff className="w-3.5 h-3.5" />
            )}
            <span>
              {autoFocusNotifyEnabled ? 'Auto-Notify: ON' : 'Auto-Notify: OFF'}
            </span>
          </button>

          {!notificationsEnabled ? (
            <button
              type="button"
              onClick={handleEnableBrowserPush}
              disabled={isRequestingPerm}
              className="min-h-[38px] px-3 py-1.5 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              <span>{isRequestingPerm ? 'Enabling...' : 'Allow Browser Alerts'}</span>
            </button>
          ) : (
            <span className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>OS Push Active</span>
            </span>
          )}

          {nextUpcomingPending && (
            <button
              type="button"
              onClick={() =>
                triggerImmediateRitualReminder(
                  getLocalizedText(nextUpcomingPending.ritual.title, language),
                  nextUpcomingPending.scheduledDisplay,
                  activeSankalpa.ghatName,
                  activeSankalpa.ghatId
                )
              }
              className="min-h-[38px] px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white rounded-xl font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Test Upcoming Alert</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Timely Alert Toast Banner (when triggered locally) */}
      {activeRitualAlertToast && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <BellRing className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>{activeRitualAlertToast.title}</span>
                <span className="font-mono tabular-nums text-[11px] font-semibold text-orange-700 dark:text-orange-300">
                  · {activeRitualAlertToast.triggeredAt} ({activeRitualAlertToast.timeZone})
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
              aria-label="Dismiss local ritual notification"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Focus, Time Zone & Lead Time Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
        {/* Selected Ritual Focus */}
        <div className="lg:col-span-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Selected Ritual Focus
            </span>
            <span className="text-[11px] font-semibold text-orange-700 dark:text-orange-400 capitalize">
              Active: {effectiveFocusPhase}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'auto', label: 'Auto Focus', icon: Sparkles },
                { id: 'morning', label: 'Morning', icon: Sunrise },
                { id: 'midday', label: 'Midday', icon: Sun },
                { id: 'evening', label: 'Evening', icon: Sunset },
              ] as { id: RitualFocusMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((opt) => {
              const Icon = opt.icon;
              const selected = ritualFocus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRitualFocus(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 cursor-pointer transition-colors border ${
                    selected
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-orange-500'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Zone Selector */}
        <div className="lg:col-span-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <label
            htmlFor="pilgrim-ritual-timezone"
            className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400"
          >
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Pilgrim Time Zone</span>
            </span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 normal-case">
              {zonedClock.dateKey}
            </span>
          </label>
          <select
            id="pilgrim-ritual-timezone"
            value={ritualTimeZone}
            onChange={(e) => setRitualTimeZone(e.target.value)}
            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
          >
            {timeZoneOptions.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        {/* Advance Reminder Window */}
        <div className="lg:col-span-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <label
            htmlFor="pilgrim-ritual-lead"
            className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Trigger Lead Time</span>
          </label>
          <select
            id="pilgrim-ritual-lead"
            value={focusLeadMinutes}
            onChange={(e) => setFocusLeadMinutes(Number(e.target.value))}
            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          >
            <option value={0}>At ritual start time</option>
            <option value={10}>10 minutes before</option>
            <option value={15}>15 minutes before</option>
            <option value={30}>30 minutes before</option>
          </select>
        </div>
      </div>

      {/* Upcoming Focus Rituals Schedule & Timely Countdown Queue */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <h4 className="font-bold text-slate-900 dark:text-white">
            Upcoming Daily Rituals ({upcomingQueue.filter((i) => !i.isCompleted).length} remaining in focus)
          </h4>
          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            Sankalpa: {activeSankalpa.pilgrimName} · {activeSankalpa.ghatName}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {upcomingQueue.map((item) => {
            const title = getLocalizedText(item.ritual.title, language);
            const countdown = formatCountdownLabel(item.minutesUntilTrigger);
            return (
              <div
                key={`notif-queue-${item.ritual.id}`}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 text-xs ${
                  item.isCompleted
                    ? 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 opacity-75'
                    : item.isDueNow
                    ? 'bg-orange-50 dark:bg-orange-950/35 border-orange-400 dark:border-orange-700'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums">
                      <span className="font-bold text-orange-700 dark:text-orange-400">
                        {item.scheduledDisplay} {zonedClock.tzAbbrev}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400 capitalize">
                        {item.ritual.phase}
                      </span>
                      {!item.isCompleted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              item.isDueNow
                                ? 'text-orange-700 dark:text-orange-300'
                                : 'text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            Alert {countdown}
                          </span>
                        </>
                      )}
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white mt-1 truncate">
                      {title}
                    </h5>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                      {item.isCompleted
                        ? 'Completed today'
                        : `Local alert scheduled for ${item.triggerDisplay} (${focusLeadMinutes}m lead)`}
                    </div>
                  </div>
                </div>

                {!item.isCompleted && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => handleToggleArmRitual(item)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        item.armedReminder?.enabled
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.armedReminder?.enabled ? (
                        <>
                          <BellRing className="w-3 h-3" />
                          <span>Scheduled</span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-3 h-3" />
                          <span>Schedule</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        triggerImmediateRitualReminder(
                          title,
                          item.scheduledDisplay,
                          activeSankalpa.ghatName,
                          activeSankalpa.ghatId
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Remind Now</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Triggered Local Ritual Alerts */}
      {ritualAlertFeed.length > 0 && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recent Local Ritual Alerts ({ritualAlertFeed.length})
          </div>
          <div className="space-y-1.5">
            {ritualAlertFeed.map((notif) => (
              <div
                key={notif.id}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 dark:text-white">{notif.title}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums text-[11px] ml-2">
                    {notif.timestamp}
                  </span>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    {notif.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissNotification(notif.id)}
                  aria-label="Dismiss ritual notification"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
