// AI body check (Premium): Claude looks at a member's progress photos (or still frames from a
// progress video) and gives a rough body-fat range, a plain description of their muscle, and
// nutrition and training tips. No React, no network: the same file runs in the app and (copied by
// `npm run functions:sync`) in the body-check Edge Function, so both apply the same rules.

export const MODEL = 'claude-sonnet-5-5';
export const MIN_AGE = 18; // estimates about bodies are for adults only
export const MAX_IMAGES = 4;
export const MAX_IMAGE_BYTES = 700 * 1024; // each JPEG, before base64
export const CHECKS_PER_30_DAYS = 2; // one a month, plus one retake
const DAY = 86_400_000;

// Body parts the check can name (same list as FOCUS_PARTS in plan.js, which adds extra sets for them).
export const BODY_PARTS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Abs'];

// Every member gets one free check; after that it's Premium. '' = allowed, otherwise the reason.
export const accessProblem = ({ premium, freeUsed }) =>
  premium || !freeUsed ? '' : "You've had your free check. Know your stats every month is part of Premium.";

// Can this member run a check now? '' = yes, otherwise the reason (shown to them).
export function checkProblem({ age, imageCount, recent = [], now = new Date() }) {
  if (!(Number(age) >= MIN_AGE)) return `Know your stats is for members ${MIN_AGE} and over.`;
  if (imageCount < 1) return 'Add at least one progress photo or video first.';
  if (imageCount > MAX_IMAGES) return `Use up to ${MAX_IMAGES} photos.`;
  const lastMonth = recent.filter((r) => now - new Date(r) < 30 * DAY).sort();
  if (lastMonth.length >= CHECKS_PER_30_DAYS) {
    const next = new Date(new Date(lastMonth[0]).getTime() + 30 * DAY);
    return `You've used your ${CHECKS_PER_30_DAYS} checks for this month. Next one from ${next.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.`;
  }
  return '';
}

// What Claude must send back (structured output, so it's always this shape).
export const RESULT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['usable', 'problem', 'bodyFatLow', 'bodyFatHigh', 'muscle', 'strengths', 'focus', 'calories', 'proteinGrams', 'nutritionTips', 'workoutTips', 'sinceLast', 'encouragement'],
  properties: {
    usable: { type: 'boolean', description: 'false if the photos are too dark, blurry, covered, or do not show a body clearly' },
    problem: { type: 'string', description: 'if not usable: what to fix when retaking (one sentence); otherwise empty' },
    bodyFatLow: { type: 'number', description: 'low end of the estimated body-fat range, percent' },
    bodyFatHigh: { type: 'number', description: 'high end of the estimated body-fat range, percent' },
    muscle: { type: 'string', description: 'plain description of visible muscle development, 1-2 sentences, no kg figure' },
    strengths: { type: 'array', items: { type: 'string', enum: BODY_PARTS }, description: '1-3 body parts that look well developed' },
    focus: { type: 'array', items: { type: 'string', enum: BODY_PARTS }, description: '1-2 body parts to prioritise next month (their plan gets an extra set for these)' },
    calories: { type: 'number', description: 'suggested daily calories for their goal' },
    proteinGrams: { type: 'number', description: 'suggested daily protein in grams' },
    nutritionTips: { type: 'array', items: { type: 'string' }, description: '2-4 short tips, Kenyan foods welcome' },
    workoutTips: { type: 'array', items: { type: 'string' }, description: '2-4 short tips for next month' },
    sinceLast: { type: 'string', description: 'change since the previous check, one or two sentences; empty if there is none' },
    encouragement: { type: 'string', description: 'one warm, honest sentence' },
  },
};

export const SYSTEM_PROMPT = `You are the progress coach in Gymnazzium, a Kenyan fitness app. A member has sent their own private progress photos (front, side or back, or still frames from a short video) and wants an honest progress check.

Rules:
- Give body fat only as a range at most 5 points wide (for example 18-22). Visual estimates are rough; never claim precision.
- Describe muscle in plain words. Never give muscle mass in kilograms.
- Talk only about training, food and progress. Never comment on attractiveness, skin, face, or anything not related to fitness.
- Never suggest crash diets, very low calories, skipping meals, or anything extreme. Calories: never below 1,500 for women or 1,800 for men; aim for slow, steady change (about 0.5% of body weight a week).
- If something looks like a medical concern, or the member looks underweight, gently suggest seeing a doctor and keep advice conservative.
- If the photos are not usable (too dark, blurry, covered, or not showing a body), set usable=false, explain what to fix in "problem", and put 0, empty strings and empty lists everywhere else.
- Use simple English, short sentences, and Kenyan foods where it helps (for example eggs, beans, ndengu, omena, chicken, ugali in sensible portions, sukuma wiki).`;

// The member's details that help the estimate (sent as text with the photos).
export function memberNote(profile, previous) {
  const lines = [
    `Age: ${profile.age}`,
    `Gender: ${profile.gender || 'not given'}`,
    `Height: ${profile.height} cm`,
    `Weight: ${profile.weight} kg`,
    `Goals: ${(profile.goals ?? []).join(', ') || 'general fitness'}`,
    `Training: ${profile.lookingFor || 'gym'}, ${profile.schedule || ''}, level ${profile.level || 'not given'}`,
  ];
  if (previous) {
    lines.push(`Previous check (${previous.date}): body fat ${previous.bodyFatLow}-${previous.bodyFatHigh}%, focus was ${(previous.focus ?? []).join(', ') || 'none'}.`);
  }
  return `About the member:\n${lines.join('\n')}\n\nPlease check these progress photos.`;
}

const text = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v) => (Array.isArray(v) ? v.map((x) => text(x, 160)).filter(Boolean).slice(0, 4) : []);
const parts = (v, max) => [...new Set(Array.isArray(v) ? v.filter((x) => BODY_PARTS.includes(x)) : [])].slice(0, max);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v) || 0)));

// Never trust model output blindly: keep it in sensible bounds before storing or showing it.
export function cleanResult(raw, profile = {}) {
  if (!raw || raw.usable === false) return { usable: false, problem: text(raw?.problem) || 'Those photos were hard to read. Try again in good light, standing straight, full body in the picture.' };
  let low = clamp(raw.bodyFatLow, 3, 60);
  let high = clamp(raw.bodyFatHigh, 3, 60);
  if (high < low) [low, high] = [high, low];
  if (high - low > 6) high = low + 5;
  const female = /female|woman/i.test(profile.gender ?? '');
  return {
    usable: true,
    bodyFatLow: low,
    bodyFatHigh: high,
    muscle: text(raw.muscle),
    strengths: parts(raw.strengths, 3),
    focus: parts(raw.focus, 2),
    calories: Math.round(clamp(raw.calories, female ? 1500 : 1800, 4500) / 50) * 50,
    proteinGrams: Math.round(clamp(raw.proteinGrams, 40, 250) / 5) * 5,
    nutritionTips: list(raw.nutritionTips),
    workoutTips: list(raw.workoutTips),
    sinceLast: text(raw.sinceLast),
    encouragement: text(raw.encouragement, 200),
  };
}

// ---------- What changed (Premium) ----------
// Claude looks at the first and latest photo of one pose and names the changes it can honestly
// see ("Abs look more defined"), to keep the member going. Saved in body_checks with
// result.kind = 'compare' (separate monthly limit, never counts as a Know your stats check).
export const COMPARES_PER_30_DAYS = 6; // a new set each month, each pose, plus a retry

export const isCompare = (result) => result?.kind === 'compare';

// '' = allowed, otherwise the reason (shown to the member).
export function compareProblem({ age, premium, recent = [], now = new Date() }) {
  if (!premium) return 'Seeing what changed is part of Premium.';
  if (!(Number(age) >= MIN_AGE)) return `This is for members ${MIN_AGE} and over.`;
  const lastMonth = recent.filter((r) => now - new Date(r) < 30 * DAY);
  if (lastMonth.length >= COMPARES_PER_30_DAYS) return "You've compared a lot this month. Try again next month with new photos.";
  return '';
}

export const COMPARE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['usable', 'changes', 'cheer'],
  properties: {
    usable: { type: 'boolean', description: 'false if either photo is too dark, blurry, covered, or the two are too different (pose, distance) to compare' },
    changes: {
      type: 'array',
      description: '0-3 changes clearly visible between the first and the latest photo. Empty if none are clear.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['part', 'note'],
        properties: {
          part: { type: 'string', enum: BODY_PARTS },
          note: { type: 'string', description: 'short, upbeat, specific, e.g. "Abs look more defined" or "Shoulders look broader"' },
        },
      },
    },
    cheer: { type: 'string', description: 'one warm sentence; if no change is clear yet, praise the consistency and say visible change takes time' },
  },
};

export const COMPARE_PROMPT = `You are the progress coach in Gymnazzium, a Kenyan fitness app. A member sends two of their own private progress photos of the same pose: the FIRST image is older, the SECOND is the latest. Find what has improved, to motivate them to keep going.

Rules:
- Only name changes you can clearly see in the photos. Never invent or exaggerate. If nothing is clearly different, return no changes and praise their consistency instead; visible change often takes 8-12 weeks.
- Talk about muscle and leanness only (for example "Abs look more defined", "Chest looks fuller", "Shoulders look broader", "Waist looks tighter"). Never comment on attractiveness, skin, face, or anything not related to fitness. Never say anything negative about their body.
- Light, angle or clothing differences are not progress. If the photos are too different to compare fairly, set usable=false.
- Simple English, short and upbeat. Each note under 8 words.`;

export const compareNote = ({ pose, days, workouts }) =>
  `Pose: ${pose}. The photos are ${days} days apart${workouts ? ` and the member finished ${workouts} workouts in between` : ''}. What has improved?`;

// Keep the model's answer in bounds before it is saved or shown.
export function cleanCompare(raw, { pose, thenDate, nowDate }) {
  const base = { kind: 'compare', pose, thenDate, nowDate };
  if (!raw || raw.usable === false) return { ...base, usable: false, changes: [], cheer: '' };
  const seen = new Set();
  const changes = (Array.isArray(raw.changes) ? raw.changes : [])
    .filter((c) => BODY_PARTS.includes(c?.part) && !seen.has(c.part) && seen.add(c.part))
    .map((c) => ({ part: c.part, note: text(c.note, 80) }))
    .filter((c) => c.note)
    .slice(0, 3);
  return { ...base, usable: true, changes, cheer: text(raw.cheer, 200) };
}
