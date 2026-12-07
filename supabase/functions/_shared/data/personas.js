// "Which sounds most like you?" (optional, at sign-up). Each answer sets sensible defaults for the
// rest of the form and adjusts the plan (lib/plan.js adapts the days; the plan page explains how).
// Women's plans come from the Gender answer (the glutes & legs split), so they aren't a choice here.
export const personas = [
  {
    id: 'student',
    icon: '🎓',
    label: 'Student',
    hint: 'Short sessions that fit around classes, and no-cost options.',
    points: [
      'Sessions you can finish in about 30 minutes, between classes.',
      'Every move works in a hostel room: no gym or equipment needed.',
      'Busy week? Do the short version and count it.',
    ],
  },
  {
    id: 'beginner',
    icon: '🌱',
    label: 'Total beginner',
    hint: 'Simple moves, clear how-to and a gentle start.',
    points: [
      'Easier versions of hard moves until you’re ready.',
      'Tap any exercise to see how it’s done.',
      'Small steps up every 3 weeks, never a big jump.',
    ],
  },
  {
    id: 'over50',
    icon: '🧓',
    label: '50 or older',
    hint: 'Joint-friendly moves, no jumping and longer warm-ups.',
    points: [
      'No jumping: marching, brisk walks and squats instead.',
      'A longer warm-up before every session.',
      'Check with your doctor before you start, especially if you have a heart, blood-pressure or joint condition.',
    ],
  },
  {
    id: 'bodybuilder',
    icon: '🏋️',
    label: 'Bodybuilder',
    hint: 'Gym splits, heavier weights and every lift tracked.',
    points: [
      'A gym split that trains each muscle hard, with heavy phases.',
      'Log every set: your progress charts show when to add weight.',
      'Eat enough protein every day: your target is in Stats & settings.',
    ],
  },
];

export const personaFor = (profile) => personas.find((p) => p.id === profile?.persona) ?? null;

// Defaults a choice sets on the rest of the form (people can still change any of them after).
export function applyPersona(profile, id) {
  const next = { ...profile, persona: id };
  const goals = profile.goals ?? [];
  if (id === 'student') {
    if (!next.lookingFor) next.lookingFor = 'Home workout';
    if (!(next.challenges ?? []).includes('Not enough time')) next.challenges = [...(next.challenges ?? []), 'Not enough time'];
  }
  if (id === 'beginner' || id === 'over50') next.level = 'Beginner';
  if (id === 'bodybuilder') {
    next.lookingFor = 'Gym work';
    if (!goals.includes('Build muscle')) next.goals = [...goals, 'Build muscle'];
    if (next.level === 'Beginner') next.level = 'Intermediate';
    next.schedule = '5+ days a week';
  }
  return next;
}

// 50 or older: jumping and running moves swapped for joint-friendly ones (same muscles and effort).
// Each has backups, used in order when the first choice is already in that workout.
export const GENTLE_SWAPS = {
  jumpSquat: ['squat', 'gluteBridge', 'wallSit'],
  highKnees: ['marchInPlace', 'walkIntervals', 'gluteBridge'],
  burpees: ['marchInPlace', 'squat', 'gluteBridge'],
  jumpRope: ['marchInPlace', 'briskWalk', 'walkIntervals'],
  sprints: ['walkIntervals', 'briskWalk', 'marchInPlace'],
  jog: ['briskWalk', 'walkIntervals', 'marchInPlace'],
  longRun: ['briskWalk', 'walkIntervals', 'marchInPlace'],
};

// New names for the cardio days once their runs and jumps are swapped (by session key).
export const GENTLE_TITLES = {
  easyRun: { title: 'Brisk walk', focus: 'A steady walk at a pace you can keep' },
  ropeCore: { title: 'Marching & core', focus: 'Marching rounds, then abs' },
  speed: { title: 'Walk intervals', focus: 'Fast and easy walking, in turns' },
  hiit: { title: 'Low-impact circuit', focus: 'A full-body circuit with no jumping' },
  longRun: { title: 'Long walk', focus: 'Your longest, easiest walk of the week' },
};
