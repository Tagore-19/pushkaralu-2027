import { DailyRitualItem } from './dailyRituals';
import { RitualReminder } from '../types';

export type RitualFocusMode = 'auto' | 'morning' | 'midday' | 'evening' | 'complete';

export interface TimeZoneOption {
  value: string;
  label: string;
}

export interface ZonedClockParts {
  timeZone: string;
  dateKey: string; // YYYY-MM-DD in selected TZ
  hours: number;
  minutes: number;
  seconds: number;
  totalMinutes: number;
  formattedTime12h: string;
  tzAbbrev: string;
}

export interface UpcomingRitualAlertItem {
  ritual: DailyRitualItem;
  scheduledTime24: string;
  scheduledDisplay: string;
  scheduledMinutes: number;
  triggerMinutes: number;
  triggerTime24: string;
  triggerDisplay: string;
  minutesUntilRitual: number;
  minutesUntilTrigger: number;
  isDueNow: boolean;
  isCompleted: boolean;
  armedReminder?: RitualReminder;
}

export const RITUAL_FOCUS_STORAGE_KEY = 'pushkar_ritual_focus_v1';
export const RITUAL_TIMEZONE_STORAGE_KEY = 'pushkar_ritual_timezone_v1';
export const RITUAL_AUTO_NOTIFY_STORAGE_KEY = 'pushkar_auto_focus_notify_v1';
export const RITUAL_LEAD_MINS_STORAGE_KEY = 'pushkar_focus_lead_mins_v1';
export const RITUAL_FIRED_FOCUS_KEYS_STORAGE_KEY = 'pushkar_fired_focus_notifs_v1';

export function detectDeviceTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved) return resolved;
  } catch {}
  return 'Asia/Kolkata';
}

export function buildTimeZoneOptions(): TimeZoneOption[] {
  const deviceTz = detectDeviceTimeZone();
  const base: TimeZoneOption[] = [
    { value: 'Asia/Kolkata', label: 'India Standard Time (Asia/Kolkata · IST)' },
    { value: 'America/New_York', label: 'US Eastern Time (America/New_York)' },
    { value: 'America/Chicago', label: 'US Central Time (America/Chicago)' },
    { value: 'America/Los_Angeles', label: 'US Pacific Time (America/Los_Angeles)' },
    { value: 'Europe/London', label: 'UK / GMT (Europe/London)' },
    { value: 'Asia/Dubai', label: 'Gulf Time (Asia/Dubai · GST)' },
    { value: 'Asia/Singapore', label: 'Singapore Time (Asia/Singapore · SGT)' },
    { value: 'Australia/Sydney', label: 'Sydney Time (Australia/Sydney · AEST)' },
  ];
  if (!base.some((o) => o.value === deviceTz)) {
    return [{ value: deviceTz, label: `Device Local (${deviceTz})` }, ...base];
  }
  return base.map((o) =>
    o.value === deviceTz ? { ...o, label: `${o.label} · Device Default` } : o
  );
}

export function getZonedClockParts(timeZone: string, date = new Date()): ZonedClockParts {
  const safeTz = timeZone || detectDeviceTimeZone();
  try {
    const partsFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    });
    const parts = partsFormatter.formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value || '';

    const year = get('year') || String(date.getFullYear());
    const month = get('month') || String(date.getMonth() + 1).padStart(2, '0');
    const day = get('day') || String(date.getDate()).padStart(2, '0');
    let hours = parseInt(get('hour') || '0', 10);
    if (hours === 24) hours = 0;
    const minutes = parseInt(get('minute') || '0', 10);
    const seconds = parseInt(get('second') || '0', 10);
    const tzAbbrev = get('timeZoneName') || safeTz;

    const suffix = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 === 0 ? 12 : hours % 12;

    return {
      timeZone: safeTz,
      dateKey: `${year}-${month}-${day}`,
      hours,
      minutes,
      seconds,
      totalMinutes: hours * 60 + minutes,
      formattedTime12h: `${String(h12).padStart(2, '0')}:${String(minutes).padStart(
        2,
        '0'
      )}:${String(seconds).padStart(2, '0')} ${suffix}`,
      tzAbbrev,
    };
  } catch {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const suffix = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 === 0 ? 12 : hours % 12;
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(date.getDate()).padStart(2, '0')}`;
    return {
      timeZone: 'Local',
      dateKey,
      hours,
      minutes,
      seconds,
      totalMinutes: hours * 60 + minutes,
      formattedTime12h: `${String(h12).padStart(2, '0')}:${String(minutes).padStart(
        2,
        '0'
      )}:${String(seconds).padStart(2, '0')} ${suffix}`,
      tzAbbrev: 'LOCAL',
    };
  }
}

export function parseSlotTo24HMinutes(rawTime: string, fallbackMinutes = 360): number {
  const match = rawTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return fallbackMinutes;
  let hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  const mer = match[3]?.toUpperCase();
  if (mer === 'PM' && hh < 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  return Math.max(0, Math.min(23 * 60 + 59, hh * 60 + mm));
}

export function minutesTo24H(totalMins: number): string {
  const clamped = ((totalMins % (24 * 60)) + 24 * 60) % (24 * 60);
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function format24HDisplay(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr || '6', 10);
  const m = parseInt(mStr || '0', 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getRitualScheduledTime24H(
  ritual: DailyRitualItem,
  dipSlotStartMins: number
): string {
  switch (ritual.id) {
    case 'ritual-sankalpa-dawn':
      return minutesTo24H(Math.max(4 * 60 + 30, dipSlotStartMins - 20));
    case 'ritual-pavitra-snanam':
      return minutesTo24H(dipSlotStartMins);
    case 'ritual-surya-arghyam':
      return minutesTo24H(Math.min(11 * 60 + 30, dipSlotStartMins + 45));
    case 'ritual-temple-darshan':
      return minutesTo24H(Math.min(12 * 60, Math.max(9 * 60 + 30, dipSlotStartMins + 150)));
    case 'ritual-annadanam-seva':
      return '12:30';
    case 'ritual-sandhya-aarti':
      return '18:00';
    default:
      return minutesTo24H(parseSlotTo24HMinutes(ritual.timeWindow, 16 * 60 + 30));
  }
}

export function resolveEffectivePhaseFromZonedClock(
  zonedTotalMinutes: number,
  rituals: DailyRitualItem[],
  completedMap: Record<string, string>
): 'morning' | 'midday' | 'evening' | 'complete' {
  const pending = rituals.filter((r) => !completedMap[r.id]);
  if (pending.length === 0) return 'complete';
  if (zonedTotalMinutes < 11 * 60 + 30 && pending.some((r) => r.phase === 'morning')) {
    return 'morning';
  }
  if (zonedTotalMinutes < 16 * 60 && pending.some((r) => r.phase === 'midday')) {
    return 'midday';
  }
  if (pending.some((r) => r.phase === 'evening')) {
    return 'evening';
  }
  return pending[0].phase;
}

export function buildUpcomingRitualQueue(params: {
  rituals: DailyRitualItem[];
  completedMap: Record<string, string>;
  focusMode: RitualFocusMode;
  dipSlotStartMins: number;
  zonedTotalMinutes: number;
  ritualReminders: RitualReminder[];
  activeSankalpaId: string;
  leadMinutes: number;
}): UpcomingRitualAlertItem[] {
  const {
    rituals,
    completedMap,
    focusMode,
    dipSlotStartMins,
    zonedTotalMinutes,
    ritualReminders,
    activeSankalpaId,
    leadMinutes,
  } = params;

  const autoPhase = resolveEffectivePhaseFromZonedClock(zonedTotalMinutes, rituals, completedMap);
  const targetPhase: 'all' | 'morning' | 'midday' | 'evening' =
    focusMode === 'auto'
      ? autoPhase === 'complete'
        ? 'all'
        : autoPhase
      : focusMode === 'complete'
      ? 'all'
      : focusMode;

  const items: UpcomingRitualAlertItem[] = rituals
    .filter((r) => targetPhase === 'all' || r.phase === targetPhase)
    .map((ritual) => {
      const armedReminder = ritualReminders.find(
        (rem) =>
          rem.ritualId === ritual.id &&
          rem.sankalpaTagId === activeSankalpaId &&
          rem.enabled
      );
      const scheduledTime24 =
        armedReminder?.reminderTime || getRitualScheduledTime24H(ritual, dipSlotStartMins);
      const [hStr, mStr] = scheduledTime24.split(':');
      const scheduledMinutes =
        (parseInt(hStr || '6', 10) || 0) * 60 + (parseInt(mStr || '0', 10) || 0);
      const effectiveLead = armedReminder?.leadMinutes ?? leadMinutes;
      const triggerMinutes = (scheduledMinutes - effectiveLead + 24 * 60) % (24 * 60);
      const triggerTime24 = minutesTo24H(triggerMinutes);

      // Compute minutes until next occurrence (wrapping to tomorrow if passed today)
      let minutesUntilRitual = scheduledMinutes - zonedTotalMinutes;
      if (minutesUntilRitual < -15) {
        minutesUntilRitual += 24 * 60;
      }

      let minutesUntilTrigger = triggerMinutes - zonedTotalMinutes;
      if (minutesUntilTrigger < -15) {
        minutesUntilTrigger += 24 * 60;
      }

      const isCompleted = Boolean(completedMap[ritual.id]);
      const isDueNow = !isCompleted && minutesUntilTrigger <= 0 && minutesUntilRitual >= -15;

      return {
        ritual,
        scheduledTime24,
        scheduledDisplay: format24HDisplay(scheduledTime24),
        scheduledMinutes,
        triggerMinutes,
        triggerTime24,
        triggerDisplay: format24HDisplay(triggerTime24),
        minutesUntilRitual,
        minutesUntilTrigger,
        isDueNow,
        isCompleted,
        armedReminder,
      };
    });

  // Sort pending & upcoming soonest first; completed items last
  return items.sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    return a.minutesUntilTrigger - b.minutesUntilTrigger;
  });
}

export function formatCountdownLabel(minutesUntil: number): string {
  if (minutesUntil <= 0) return 'Due Now';
  if (minutesUntil < 60) return `in ${minutesUntil}m`;
  const hrs = Math.floor(minutesUntil / 60);
  const mins = minutesUntil % 60;
  return mins > 0 ? `in ${hrs}h ${mins}m` : `in ${hrs}h`;
}

export interface GoalPushRule {
  enabled: boolean;
  primaryTime24: string;
  eveningNudgeEnabled: boolean;
  eveningTime24: string;
  onlyNotifyIfIncomplete: boolean;
  speakVoiceAlert: boolean;
}

export interface GoalPushNotificationSettings {
  activeGoalSync: boolean;
  circumambulations: GoalPushRule;
  meditation: GoalPushRule;
}

export const GOAL_PUSH_SETTINGS_STORAGE_KEY = 'pushkar_goal_push_settings_v1';
export const GOAL_FIRED_PUSH_KEYS_STORAGE_KEY = 'pushkar_goal_fired_push_v1';

export const DEFAULT_GOAL_PUSH_SETTINGS: GoalPushNotificationSettings = {
  activeGoalSync: true,
  circumambulations: {
    enabled: true,
    primaryTime24: '06:15',
    eveningNudgeEnabled: true,
    eveningTime24: '17:30',
    onlyNotifyIfIncomplete: true,
    speakVoiceAlert: false,
  },
  meditation: {
    enabled: true,
    primaryTime24: '06:30',
    eveningNudgeEnabled: true,
    eveningTime24: '18:30',
    onlyNotifyIfIncomplete: true,
    speakVoiceAlert: false,
  },
};

function normalizeGoalPushRule(
  raw: Partial<GoalPushRule> | undefined,
  fallback: GoalPushRule
): GoalPushRule {
  const validTime = (val: unknown, fb: string) =>
    typeof val === 'string' && /^\d{2}:\d{2}$/.test(val) ? val : fb;
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    primaryTime24: validTime(raw?.primaryTime24, fallback.primaryTime24),
    eveningNudgeEnabled:
      typeof raw?.eveningNudgeEnabled === 'boolean'
        ? raw.eveningNudgeEnabled
        : fallback.eveningNudgeEnabled,
    eveningTime24: validTime(raw?.eveningTime24, fallback.eveningTime24),
    onlyNotifyIfIncomplete:
      typeof raw?.onlyNotifyIfIncomplete === 'boolean'
        ? raw.onlyNotifyIfIncomplete
        : fallback.onlyNotifyIfIncomplete,
    speakVoiceAlert:
      typeof raw?.speakVoiceAlert === 'boolean'
        ? raw.speakVoiceAlert
        : fallback.speakVoiceAlert,
  };
}

export function loadGoalPushSettings(): GoalPushNotificationSettings {
  if (typeof window === 'undefined') return DEFAULT_GOAL_PUSH_SETTINGS;
  try {
    const raw = localStorage.getItem(GOAL_PUSH_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_GOAL_PUSH_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GoalPushNotificationSettings>;
    return {
      activeGoalSync:
        typeof parsed?.activeGoalSync === 'boolean'
          ? parsed.activeGoalSync
          : DEFAULT_GOAL_PUSH_SETTINGS.activeGoalSync,
      circumambulations: normalizeGoalPushRule(
        parsed?.circumambulations,
        DEFAULT_GOAL_PUSH_SETTINGS.circumambulations
      ),
      meditation: normalizeGoalPushRule(
        parsed?.meditation,
        DEFAULT_GOAL_PUSH_SETTINGS.meditation
      ),
    };
  } catch {
    return DEFAULT_GOAL_PUSH_SETTINGS;
  }
}

export function saveGoalPushSettings(settings: GoalPushNotificationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GOAL_PUSH_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function buildGoalPushNotificationPayload(params: {
  goalType: 'circumambulations' | 'meditation';
  target: number;
  done: number;
  ghatName: string;
  pilgrimName: string;
  tzAbbrev: string;
  triggerReason: 'scheduled' | 'evening_pacing' | 'test';
}): { title: string; message: string } {
  const { goalType, target, done, ghatName, pilgrimName, tzAbbrev, triggerReason } = params;
  const remaining = Math.max(0, target - done);
  const isCirc = goalType === 'circumambulations';
  const unit = isCirc ? 'Parikrama rounds' : 'Dhyana minutes';

  const prefix =
    triggerReason === 'evening_pacing'
      ? 'Evening Goal Pacing'
      : triggerReason === 'test'
      ? 'Test Goal Push'
      : isCirc
      ? 'Circumambulation Goal Reminder'
      : 'Meditation Goal Reminder';

  const title = isCirc
    ? `${prefix}: ${remaining > 0 ? `${remaining} Rounds Remaining` : 'Target Complete'}`
    : `${prefix}: ${remaining > 0 ? `${remaining}m Dhyana Remaining` : 'Target Complete'}`;

  const message =
    remaining > 0
      ? `${done}/${target} ${unit} logged today for ${pilgrimName}. Complete ${remaining} more ${
          isCirc ? 'circumambulation round(s)' : 'quiet meditation minute(s)'
        } near ${ghatName} (${tzAbbrev}).`
      : `Daily ${isCirc ? 'Circumambulation' : 'Meditation'} goal (${done}/${target} ${unit}) fulfilled for ${pilgrimName} at ${ghatName} (${tzAbbrev})!`;

  return { title, message };
}

