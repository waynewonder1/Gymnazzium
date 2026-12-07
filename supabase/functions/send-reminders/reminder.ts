// Decides what (if anything) to push to one member right now.
// Kept free of network/database code so it can be tested on its own.
import { getDay, totalDays } from '../_shared/lib/plan.js';

type Profile = {
  startDate: string;
  timeline: string;
  workoutTime?: string;
  timezone?: string;
  [key: string]: unknown;
};
type Progress = { done?: Record<string, boolean>; photosAt?: string };
type Day = { type: 'train' | 'rest'; title: string; focus: string; mission: string; minutes?: number; items?: unknown[]; sessionKey?: string };

export type Reminder = {
  localDate: string;
  payload: { title: string; body: string; url: string; tag: string };
};

const FALLBACK_ZONE = 'Africa/Nairobi';

export function localNow(timeZone: string | undefined, now: Date) {
  let zone = timeZone || FALLBACK_ZONE;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zone });
  } catch {
    zone = FALLBACK_ZONE;
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

// Monthly progress photos (Premium): same 4 weeks as PHOTO_EVERY_DAYS in src/lib/photos.js.
const PHOTO_EVERY_DAYS = 28;
export const photosDueOn = (progress: Progress | null, localDate: string, premium: boolean) =>
  premium && Boolean(progress?.photosAt) && daysBetween(progress!.photosAt!, localDate) >= PHOTO_EVERY_DAYS;

// premium: the member has Premium (or is an admin), so they get the monthly photo reminder. It is
// sent instead of the rest-day mission (or after today's workout is already done), never instead
// of a workout reminder, and keeps coming on those days until they add new photos.
export function buildReminder(profile: Profile, progress: Progress | null, now: Date, premium = false): Reminder | null {
  const local = localNow(profile.timezone, now);
  if (local.time < (profile.workoutTime || '06:30')) return null;

  const index = daysBetween(profile.startDate, local.date);
  if (index < 0 || index >= totalDays(profile)) return null;

  const day = getDay(profile, index) as Day;
  const tag = `gymnazzium-${local.date}`;

  const photos = photosDueOn(progress, local.date, premium);
  const photoReminder: Reminder = {
    localDate: local.date,
    payload: {
      title: '📸 Time for your monthly photos',
      body: `${daysBetween(progress?.photosAt ?? local.date, local.date)} days since your last ones. Take new ones and see your progress side by side.`,
      url: '/progress?tab=body',
      tag,
    },
  };

  if (day.type === 'train') {
    if (progress?.done?.[index]) return photos ? photoReminder : null; // already trained today
    return {
      localDate: local.date,
      payload: {
        title: `Time for ${day.title}`,
        body: day.sessionKey === 'run'
          ? `${day.focus}. About ${day.minutes} min with warm-up and cool-down.`
          : `${day.focus}. ${day.items?.length ?? 0} exercises, about ${day.minutes} min.`,
        url: '/plan',
        tag,
      },
    };
  }
  if (photos) return photoReminder;
  return {
    localDate: local.date,
    payload: { title: `${day.title}: today's mission`, body: day.mission, url: '/plan', tag },
  };
}
