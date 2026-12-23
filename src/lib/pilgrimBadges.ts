import { HolyDipPass, PilgrimTag } from '../types';
import {
  DEFAULT_DAILY_RITUALS,
  DailyGoalMetrics,
  RitualProgressRecord,
  getRitualsForSankalpa,
  getTodayDateKey,
  hasRitualRecordContent,
  loadCachedJournalCoordinates,
} from './dailyRituals';
import { getAllLocalRitualRecords } from './offlineProfileSync';

export type BadgeCategory = 'time-of-day' | 'ghats' | 'devotion';
export type BadgeIconId =
  | 'sunrise'
  | 'sun'
  | 'sunset'
  | 'flame'
  | 'map-pin'
  | 'compass'
  | 'landmark'
  | 'book-open'
  | 'target';

export type BadgeTone = 'orange' | 'amber' | 'blue' | 'emerald';

export interface PilgrimBadge {
  id: string;
  category: BadgeCategory;
  icon: BadgeIconId;
  tone: BadgeTone;
  title: string;
  subtitle: string;
  criteria: string;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  unlockedDetail?: string;
}

export interface EvaluatedBadgesSummary {
  badges: PilgrimBadge[];
  unlockedCount: number;
  totalCount: number;
  uniqueGhats: string[];
  phasesCompleted: {
    morning: boolean;
    midday: boolean;
    evening: boolean;
    triSandhyaSameDay: boolean;
  };
}

function normalizeGhatLabel(raw?: string): string {
  if (!raw) return '';
  return raw.split('(')[0].replace(/\s+/g, ' ').trim();
}

function parseTimestampHour24(ts?: string): number | null {
  if (!ts) return null;
  const m = ts.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return null;
  let hh = parseInt(m[1], 10);
  const mer = m[3]?.toUpperCase();
  if (Number.isNaN(hh)) return null;
  if (mer === 'PM' && hh < 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  return hh;
}

function classifyHourPhase(hour24: number): 'morning' | 'midday' | 'evening' {
  if (hour24 < 12) return 'morning';
  if (hour24 < 17) return 'midday';
  return 'evening';
}

export function evaluatePilgrimBadges(params: {
  currentRecord: RitualProgressRecord;
  pilgrimTags: PilgrimTag[];
  myPasses: HolyDipPass[];
  activeSankalpaId: string;
  dailyGoalMetrics: DailyGoalMetrics;
}): EvaluatedBadgesSummary {
  const todayKey = getTodayDateKey();
  const stored = getAllLocalRitualRecords();
  if (
    params.currentRecord?.dateKey &&
    (params.currentRecord.dateKey === todayKey ||
      Boolean(stored[params.currentRecord.dateKey]) ||
      hasRitualRecordContent(params.currentRecord))
  ) {
    stored[params.currentRecord.dateKey] = params.currentRecord;
  }

  let morningDone = false;
  let morningEvidence = '';
  let middayDone = false;
  let middayEvidence = '';
  let eveningDone = false;
  let eveningEvidence = '';
  let triSandhyaSameDay = false;
  let triSandhyaDate = '';

  let totalJournalCount = 0;
  let goalAchievedDays = params.dailyGoalMetrics.achieved ? 1 : 0;
  let goalAchievedEvidence = params.dailyGoalMetrics.achieved
    ? `${params.dailyGoalMetrics.current}/${params.dailyGoalMetrics.target} ${params.dailyGoalMetrics.unitShort} today`
    : '';

  // Canonical unique Ghats visited map (normalized lowercase -> display name)
  const uniqueGhatsMap = new Map<string, string>();
  const addGhat = (rawName?: string) => {
    const clean = normalizeGhatLabel(rawName);
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!uniqueGhatsMap.has(key)) {
      uniqueGhatsMap.set(key, clean);
    }
  };

  // Check Sankalpa tags & passes (especially scanned/active passes & journals)
  params.pilgrimTags.forEach((tag) => addGhat(tag.assignedGhatName));
  params.myPasses.forEach((pass) => addGhat(pass.ghatName));

  const coordCache = loadCachedJournalCoordinates();
  Object.values(coordCache).forEach((coord) => addGhat(coord.ghatName));

  // Build ritual phase map across defaults & custom rituals
  const ritualPhaseMap = new Map<string, 'morning' | 'midday' | 'evening'>();
  DEFAULT_DAILY_RITUALS.forEach((r) => ritualPhaseMap.set(r.id, r.phase));

  Object.entries(stored)
    .sort(([a], [b]) => b.localeCompare(a))
    .forEach(([dateKey, rec]) => {
      if (!rec) return;

      getRitualsForSankalpa(rec.customRituals || [], params.activeSankalpaId).forEach((r) =>
        ritualPhaseMap.set(r.id, r.phase)
      );
      (rec.customRituals || []).forEach((r) => ritualPhaseMap.set(r.id, r.phase));

      let dayMorning = false;
      let dayMidday = false;
      let dayEvening = false;

      const inspectCompletedMap = (map: Record<string, string>) => {
        Object.entries(map || {}).forEach(([ritualId, ts]) => {
          if (!ts) return;
          const mappedPhase = ritualPhaseMap.get(ritualId);
          const hour24 = parseTimestampHour24(ts);
          const inferredPhase =
            mappedPhase || (hour24 !== null ? classifyHourPhase(hour24) : 'morning');

          if (inferredPhase === 'morning' || (hour24 !== null && hour24 < 12)) {
            dayMorning = true;
            if (!morningDone) {
              morningDone = true;
              morningEvidence = `${dateKey} · ${ts}`;
            }
          }
          if (inferredPhase === 'midday' || (hour24 !== null && hour24 >= 12 && hour24 < 17)) {
            dayMidday = true;
            if (!middayDone) {
              middayDone = true;
              middayEvidence = `${dateKey} · ${ts}`;
            }
          }
          if (inferredPhase === 'evening' || (hour24 !== null && hour24 >= 17)) {
            dayEvening = true;
            if (!eveningDone) {
              eveningDone = true;
              eveningEvidence = `${dateKey} · ${ts}`;
            }
          }
        });
      };

      inspectCompletedMap(rec.completedIds || {});
      if (rec.completedBySankalpa) {
        Object.values(rec.completedBySankalpa).forEach((subMap) =>
          inspectCompletedMap(subMap || {})
        );
      }

      if (dayMorning && dayMidday && dayEvening && !triSandhyaSameDay) {
        triSandhyaSameDay = true;
        triSandhyaDate = dateKey;
      }

      // Memories & Journals Ghat extraction + reflection count
      if (rec.memories) {
        Object.values(rec.memories).forEach((mem) => addGhat(mem?.ghatName));
      }
      if (rec.journals) {
        Object.values(rec.journals).forEach((entry) => {
          if (!entry) return;
          totalJournalCount += 1;
          addGhat(entry.ghatName || entry.coordinates?.ghatName);
        });
      }

      // Check daily goal achievement on stored historical dates
      if (rec.dailyGoalProgress && !goalAchievedEvidence) {
        const circHit =
          (rec.dailyGoalProgress.circumambulationsDone || 0) >=
          params.dailyGoalMetrics.circumambulationsTarget;
        const medHit =
          (rec.dailyGoalProgress.meditationMinutesDone || 0) >=
          params.dailyGoalMetrics.meditationMinutesTarget;
        if (circHit || medHit) {
          goalAchievedDays += 1;
          goalAchievedEvidence = circHit
            ? `${rec.dailyGoalProgress.circumambulationsDone} Parikrama on ${dateKey}`
            : `${rec.dailyGoalProgress.meditationMinutesDone}m Dhyana on ${dateKey}`;
        }
      }
    });

  const uniqueGhats = Array.from(uniqueGhatsMap.values());
  const uniqueGhatCount = uniqueGhats.length;
  const distinctPhasesDoneCount =
    (morningDone ? 1 : 0) + (middayDone ? 1 : 0) + (eveningDone ? 1 : 0);

  const badges: PilgrimBadge[] = [
    {
      id: 'dawn-sankalpa',
      category: 'time-of-day',
      icon: 'sunrise',
      tone: 'orange',
      title: 'Brahma Muhurta Devotee',
      subtitle: 'Morning Rituals Keeper',
      criteria: 'Complete a Morning phase ritual (dawn Sankalpa, Snanam, or Surya Arghyam)',
      unlocked: morningDone,
      progressCurrent: morningDone ? 1 : 0,
      progressTarget: 1,
      unlockedDetail: morningDone ? `Completed ${morningEvidence}` : undefined,
    },
    {
      id: 'midday-seva',
      category: 'time-of-day',
      icon: 'sun',
      tone: 'amber',
      title: 'Madhyahna Seva Keeper',
      subtitle: 'Midday Darshan & Annadanam',
      criteria: 'Complete a Midday ritual (Kshetra Darshan or Annadanam Seva)',
      unlocked: middayDone,
      progressCurrent: middayDone ? 1 : 0,
      progressTarget: 1,
      unlockedDetail: middayDone ? `Completed ${middayEvidence}` : undefined,
    },
    {
      id: 'sandhya-aarti',
      category: 'time-of-day',
      icon: 'sunset',
      tone: 'blue',
      title: 'Sandhya Deepam Torchbearer',
      subtitle: 'Evening Aarti Participant',
      criteria: 'Complete an Evening ritual (Sandhya Aarti & Deepa Danam)',
      unlocked: eveningDone,
      progressCurrent: eveningDone ? 1 : 0,
      progressTarget: 1,
      unlockedDetail: eveningDone ? `Completed ${eveningEvidence}` : undefined,
    },
    {
      id: 'tri-sandhya-cycle',
      category: 'time-of-day',
      icon: 'flame',
      tone: 'emerald',
      title: 'Tri-Sandhya Sadhak',
      subtitle: 'Morning · Midday · Evening',
      criteria: 'Complete rituals across all 3 time windows in a single day',
      unlocked: triSandhyaSameDay,
      progressCurrent: triSandhyaSameDay ? 3 : distinctPhasesDoneCount,
      progressTarget: 3,
      unlockedDetail: triSandhyaSameDay
        ? `Full cycle achieved on ${triSandhyaDate}`
        : undefined,
    },
    {
      id: 'first-ghat',
      category: 'ghats',
      icon: 'map-pin',
      tone: 'orange',
      title: 'Sacred Embankment Pilgrim',
      subtitle: 'First Ghat Check-In',
      criteria: 'Register or journal at least 1 unique sacred Ghat',
      unlocked: uniqueGhatCount >= 1,
      progressCurrent: Math.min(1, uniqueGhatCount),
      progressTarget: 1,
      unlockedDetail:
        uniqueGhatCount >= 1 ? `Visited: ${uniqueGhats[0]}` : undefined,
    },
    {
      id: 'two-ghats',
      category: 'ghats',
      icon: 'compass',
      tone: 'blue',
      title: 'Dual-Ghat Tirtha Yatri',
      subtitle: '2 Unique Ghats Visited',
      criteria: 'Visit or record passes/journals across 2 different Ghats',
      unlocked: uniqueGhatCount >= 2,
      progressCurrent: Math.min(2, uniqueGhatCount),
      progressTarget: 2,
      unlockedDetail:
        uniqueGhatCount >= 2 ? uniqueGhats.slice(0, 2).join(' · ') : undefined,
    },
    {
      id: 'multi-ghat',
      category: 'ghats',
      icon: 'landmark',
      tone: 'emerald',
      title: 'Sapta-Tirtha Explorer',
      subtitle: '3+ Unique Ghats Explorer',
      criteria: 'Explore and record sacred activity across 3 or more unique Ghats',
      unlocked: uniqueGhatCount >= 3,
      progressCurrent: Math.min(3, uniqueGhatCount),
      progressTarget: 3,
      unlockedDetail:
        uniqueGhatCount >= 3
          ? `${uniqueGhatCount} Ghats (${uniqueGhats.slice(0, 3).join(', ')})`
          : undefined,
    },
    {
      id: 'journal-chronicler',
      category: 'devotion',
      icon: 'book-open',
      tone: 'blue',
      title: 'Sacred Chronicler',
      subtitle: '3+ Journal Reflections',
      criteria: 'Save at least 3 Ritual Journal reflections (text, photo, or audio)',
      unlocked: totalJournalCount >= 3,
      progressCurrent: Math.min(3, totalJournalCount),
      progressTarget: 3,
      unlockedDetail:
        totalJournalCount >= 3
          ? `${totalJournalCount} journal reflections archived`
          : undefined,
    },
    {
      id: 'daily-goal-achiever',
      category: 'devotion',
      icon: 'target',
      tone: 'emerald',
      title: 'Vrata Target Achiever',
      subtitle: 'Daily Sadhana Goal Met',
      criteria: 'Reach 100% of your Circumambulation or Meditation Minute Daily Goal',
      unlocked: goalAchievedDays > 0,
      progressCurrent: goalAchievedDays > 0 ? 1 : 0,
      progressTarget: 1,
      unlockedDetail: goalAchievedDays > 0 ? goalAchievedEvidence : undefined,
    },
  ];

  return {
    badges,
    unlockedCount: badges.filter((b) => b.unlocked).length,
    totalCount: badges.length,
    uniqueGhats,
    phasesCompleted: {
      morning: morningDone,
      midday: middayDone,
      evening: eveningDone,
      triSandhyaSameDay,
    },
  };
}
