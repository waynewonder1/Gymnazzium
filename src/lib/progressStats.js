// Numbers for the Progress page: the week, the workout history, personal records and body weight.
// Everything comes from the member's own progress (no network), so it works offline too.
import { addDays, exerciseInfo, getDay, parseDate, toISO, todayIndex } from './plan.js';
import { history, prFor } from './lifts.js';
import { runHistory, runPrFor } from './runs.js';

const DAY = 86_400_000;

// Monday of the week a date falls in (weeks run Monday to Sunday).
export function mondayOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// Plan-day indexes the member marked done, oldest first.
export const doneIndexes = (progress) =>
  Object.entries(progress?.done ?? {})
    .filter(([, v]) => v)
    .map(([i]) => Number(i))
    .sort((a, b) => a - b);

// Workouts done in each of the last `weeks` calendar weeks (oldest first), for the bar chart.
export function weeklyCounts(profile, progress, weeks = 8, today = new Date()) {
  const start = parseDate(profile.startDate);
  const thisMonday = mondayOf(today);
  const counts = Array.from({ length: weeks }, (_, k) => ({ start: new Date(thisMonday.getTime() - (weeks - 1 - k) * 7 * DAY), count: 0 }));
  for (const i of doneIndexes(progress)) {
    const monday = mondayOf(addDays(start, i)).getTime();
    const bucket = counts.find((c) => Math.abs(c.start.getTime() - monday) < DAY / 2);
    if (bucket) bucket.count++;
  }
  return counts;
}

// This week so far: workouts done vs training days planned (Monday to Sunday).
export function thisWeek(profile, progress, today = new Date()) {
  const start = parseDate(profile.startDate);
  const t = todayIndex(profile);
  const monday = mondayOf(today);
  const firstIndex = Math.round((monday - start) / DAY);
  let planned = 0;
  let done = 0;
  for (let i = firstIndex; i < firstIndex + 7; i++) {
    if (i < 0) continue;
    if (progress?.done?.[i]) done++;
    if (getDay(profile, i).type === 'train') planned++;
  }
  return { done, planned, daysLeft: Math.max(0, firstIndex + 6 - t) };
}

// Every finished workout, newest first: date, name, sets and kg logged, records broken.
export function workoutLog(profile, progress, limit = 20) {
  const start = parseDate(profile.startDate);
  const lifts = progress?.lifts ?? {};
  return doneIndexes(progress)
    .reverse()
    .slice(0, limit)
    .map((index) => {
      const day = getDay(profile, index);
      let sets = 0;
      let volume = 0;
      let prs = 0;
      for (const [id, byDay] of Object.entries(lifts)) {
        const logged = (byDay?.[index] ?? []).filter((s) => s.r > 0);
        if (!logged.length) continue;
        sets += logged.length;
        volume += logged.reduce((v, s) => v + (s.w || 0) * s.r, 0);
        if (prFor(lifts, id, index)) prs++;
      }
      const run = progress?.runs?.[index];
      if (run && runPrFor(progress.runs, index)) prs++;
      return { index, date: addDays(start, index), title: day.title, sets, volume: Math.round(volume), run: run ?? null, prs };
    });
}

// Best ever for each exercise logged, plus the longest run: the "Personal records" list.
export function records(profile, progress) {
  const start = parseDate(profile.startDate);
  const list = Object.keys(progress?.lifts ?? {})
    .map((id) => {
      const sessions = history(progress.lifts, id);
      if (!sessions.length) return null;
      const weighted = sessions.some((s) => s.best.w);
      const best = sessions.reduce((a, b) => (weighted ? ((b.best.w ?? 0) > (a.best.w ?? 0) ? b : a) : b.best.r > a.best.r ? b : a));
      const value = weighted ? `${best.best.w} kg × ${best.best.r}` : `${best.best.r} reps`;
      return { id, name: exerciseInfo(profile, id).name, value, date: addDays(start, best.index), index: best.index };
    })
    .filter(Boolean);
  const runs = runHistory(progress?.runs);
  if (runs.length) {
    const longest = runs.reduce((a, b) => (b.km > a.km ? b : a));
    list.push({ id: 'run', name: 'Longest run', value: `${longest.km} km`, date: addDays(start, longest.index), index: longest.index });
  }
  return list.sort((a, b) => b.index - a.index);
}

// ---------- Body weight ----------
// progress.weights: { 'YYYY-MM-DD': kg }. One weigh-in per day; a new one the same day replaces it.
export const withWeight = (progress, kg, date = new Date()) => {
  const weights = { ...progress?.weights };
  if (kg > 0) weights[toISO(date)] = Math.round(kg * 10) / 10;
  else delete weights[toISO(date)];
  return { ...progress, weights };
};

export const weightSeries = (progress) =>
  Object.entries(progress?.weights ?? {})
    .filter(([, kg]) => kg > 0)
    .map(([iso, kg]) => ({ date: parseDate(iso), iso, kg }))
    .sort((a, b) => a.date - b.date);

// The weight graph: the weight they signed up with (on the plan's start day) and every weigh-in
// after it, so the line starts with their first weigh-in instead of waiting for a second one.
export function bodyWeightPoints(profile, progress) {
  const series = weightSeries(progress);
  const startKg = Number(profile?.weight);
  if (!(startKg > 0) || !profile?.startDate) return series;
  const start = parseDate(profile.startDate);
  if (series.some((w) => w.date <= start)) return series;
  return [{ date: start, iso: profile.startDate, kg: Math.round(startKg * 10) / 10, start: true }, ...series];
}

// ---------- Photo progress ----------
// What the member did between two progress photos, for the "then vs now" congratulations:
// days apart, workouts finished, records set, and weight change (nearest weigh-ins, or the
// sign-up weight for the start). Any number that isn't known is null.
export function photoProgress(profile, progress, thenIso, nowIso) {
  const days = Math.round((parseDate(nowIso) - parseDate(thenIso)) / DAY);
  const start = profile?.startDate ? parseDate(profile.startDate) : null;
  const inside = (index) => {
    if (!start) return false;
    const iso = toISO(addDays(start, index));
    return iso >= thenIso && iso <= nowIso;
  };
  const workouts = start ? doneIndexes(progress).filter(inside).length : 0;
  const prs = start ? records(profile, progress).filter((r) => inside(r.index)).length : 0;
  // Weight: the last weigh-in on or before each photo day (the first photo may predate every
  // weigh-in, then the first one within 2 weeks after it counts).
  const points = bodyWeightPoints(profile, progress);
  const before = (iso) => points.filter((p) => p.iso <= iso).at(-1);
  const thenPoint = before(thenIso) ?? points.find((p) => p.iso > thenIso && (parseDate(p.iso) - parseDate(thenIso)) / DAY <= 14);
  const nowPoint = before(nowIso);
  const kgChange = thenPoint && nowPoint && nowPoint.iso > thenPoint.iso ? Math.round((nowPoint.kg - thenPoint.kg) * 10) / 10 : null;
  return { days, workouts, prs, kgChange };
}

// Days in a month grid (Monday first) with the workouts done, for the calendar.
export function monthGrid(profile, progress, year, month) {
  const start = parseDate(profile.startDate);
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) {
    const date = new Date(year, month, d);
    const index = Math.round((date - start) / DAY);
    cells.push({ day: d, date, index, done: index >= 0 && Boolean(progress?.done?.[index]) });
  }
  return cells;
}
