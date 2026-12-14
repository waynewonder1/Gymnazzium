// "What's new" for members who joined before an update. Newest first. To announce an update, add
// an entry at the top with today's date: members whose plan started before that date see it once,
// the next time they open the app. New members never see old news (the tour shows them around).
export const UPDATES = [
  {
    id: 'change-workout',
    date: '2026-12-14',
    icon: '🔄',
    title: "New: change today's workout",
    text: 'Not feeling the day your plan has? Tap "Change workout" under Start and pick Push, Pull, Legs, Upper body, Full body and more. Only that day changes.',
    to: '/plan',
    cta: 'Got it',
  },
  {
    id: 'photo-share',
    date: '2026-12-14',
    icon: '📸',
    title: 'New: post your workout on your own photo',
    text: "After a workout, tap \"Share this workout\", then \"On my photo\". Snap a gym selfie and we'll put your stats on it, ready for your story or WhatsApp status.",
    to: '/plan',
    cta: 'Got it',
  },
  {
    id: 'progress-tab',
    date: '2026-12-08',
    icon: '📈',
    title: 'New: your Progress tab',
    text: 'Your week, every workout you finished, your personal records and a body weight graph. Weigh in once a week and watch the line move.',
    to: '/progress',
    cta: 'Take a look',
  },
];
