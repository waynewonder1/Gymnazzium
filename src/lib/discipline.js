// Keeping members coming back: a forgiving weekly goal (and how many weeks in a row they hit it),
// discipline levels, "welcome back" after a break, and a monthly recap.
// All worked out from the member's own progress, so it works offline.
import { addDays, getDay, parseDate, totalDays, todayIndex } from './plan.js';
import { monthStats } from './challenges.js';

const DAY = 86_400_000;

// ---------- Weekly goal ----------
// The goal is the week's planned workouts, with one miss allowed on weeks of 4 or more.
// Missing a single day shouldn't wipe out weeks of effort; that's what makes people quit.
export const weeklyGoal = (planned) => (planned >= 4 ? planned - 1 : planned);

// Every plan week (Monday to Sunday) up to this one: planned, done, goal and whether it was hit.
export function planWeeks(profile, progress, today = todayIndex(profile)) {
  const start = parseDate(profile.startDate);
  const firstMonday = -((start.getDay() + 6) % 7); // index of the Monday of the start week
  const total = totalDays(profile);
  const last = Math.min(today, total - 1);
  const weeks = [];
  for (let m = firstMonday; m <= last; m += 7) {
    let planned = 0;
    let done = 0;
    for (let i = Math.max(0, m); i < Math.min(m + 7, total); i++) {
      if (getDay(profile, i).type !== 'train') continue;
      planned++;
      if (progress?.done?.[i]) done++;
    }
    const goal = weeklyGoal(planned);
    weeks.push({ monday: m, planned, done, goal, hit: planned > 0 && done >= goal, current: today >= m && today < m + 7 });
  }
  return weeks;
}

// Weeks in a row the goal was hit, counting back from this week. This week only counts once it's
// hit; until then it doesn't break the run either (the week isn't over yet).
export function weekStreak(profile, progress, today = todayIndex(profile)) {
  const weeks = planWeeks(profile, progress, today).filter((w) => w.planned > 0);
  let count = 0;
  for (let k = weeks.length - 1; k >= 0; k--) {
    const w = weeks[k];
    if (w.hit) count++;
    else if (w.current) continue;
    else break;
  }
  return count;
}

export function bestWeekStreak(profile, progress, today = todayIndex(profile)) {
  let best = 0;
  let run = 0;
  for (const w of planWeeks(profile, progress, today)) {
    if (w.planned === 0) continue;
    if (w.hit) best = Math.max(best, ++run);
    else if (!w.current) run = 0;
  }
  return best;
}

// ---------- Discipline levels ----------
// One simple rule: every finished workout counts. Levels come quickly at first, then slow down.
export const LEVELS = [
  { at: 0, name: 'New', icon: '🌱' },
  { at: 1, name: 'Rookie', icon: '👟' },
  { at: 5, name: 'Committed', icon: '🤝' },
  { at: 15, name: 'Consistent', icon: '⚡' },
  { at: 30, name: 'Disciplined', icon: '🛡️' },
  { at: 60, name: 'Relentless', icon: '🔥' },
  { at: 100, name: 'Unbreakable', icon: '💎' },
  { at: 200, name: 'Legend', icon: '👑' },
];

export function levelFor(workouts) {
  let n = 0;
  for (let k = 0; k < LEVELS.length; k++) if (workouts >= LEVELS[k].at) n = k;
  const level = LEVELS[n];
  const next = LEVELS[n + 1] ?? null;
  const pct = next ? Math.round(((workouts - level.at) / (next.at - level.at)) * 100) : 100;
  return { number: n, ...level, next, toNext: next ? next.at - workouts : 0, pct };
}

export const workoutsDone = (progress) => Object.values(progress?.done ?? {}).filter(Boolean).length;

// ---------- Welcome back ----------
// Days since the last finished workout, or null if they've never done one.
export function daysAway(profile, progress, today = todayIndex(profile)) {
  const done = Object.entries(progress?.done ?? {}).filter(([, v]) => v).map(([i]) => Number(i)).filter((i) => i <= today);
  if (!done.length) return null;
  return today - Math.max(...done);
}

// Show "welcome back" after 5+ days away (a normal rest day or two doesn't count).
export const AWAY_DAYS = 5;
export const isComingBack = (profile, progress, today = todayIndex(profile)) => (daysAway(profile, progress, today) ?? 0) >= AWAY_DAYS;

// ---------- Monthly recap ----------
// Last month in numbers, shown in the first week of the new month.
export function monthRecap(profile, progress, now = new Date()) {
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const start = parseDate(profile.startDate);
  const monthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  if (monthEnd < start) return null; // the plan hadn't started yet
  const s = monthStats(profile, progress, last);
  if (s.workouts === 0) return null;
  let volume = 0;
  const from = Math.round((new Date(last.getFullYear(), last.getMonth(), 1) - start) / DAY);
  const to = Math.round((monthEnd - start) / DAY);
  for (const byDay of Object.values(progress?.lifts ?? {})) {
    for (const [index, sets] of Object.entries(byDay)) {
      const i = Number(index);
      if (i < from || i > to) continue;
      volume += sets.filter((x) => x.r > 0).reduce((v, x) => v + (x.w || 0) * x.r, 0);
    }
  }
  const key = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}`;
  return {
    key,
    month: last.toLocaleDateString('en-GB', { month: 'long' }),
    workouts: s.workouts,
    planned: s.planned,
    pct: s.planned ? Math.round((s.workouts / s.planned) * 100) : 0,
    bestRun: s.bestRun,
    sets: s.sets,
    prs: s.prs,
    volume: Math.round(volume),
  };
}

// The recap is shown in the first 7 days of a month.
export const recapTime = (now = new Date()) => now.getDate() <= 7;

export const dayDate = (profile, index) => addDays(parseDate(profile.startDate), index);
