// The guided tour for new members and the "What's new" popup for everyone else. Remembered on this
// device (localStorage), like the plan walkthrough.
import { UPDATES } from '../data/whatsNew.js';

const TOUR_KEY = 'gymnazzium-tour'; // the step the tour is on while it runs
const NEWS_KEY = 'gymnazzium-news-seen'; // ids of the updates already shown

const read = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked: the tour just won't resume after a reload
  }
};

// ---------- Tour ----------
// One stop per main page. `when` hides stops a member can't use (no account yet).
export const TOUR = [
  { to: '/exercises', icon: '💪', title: 'Exercises', text: 'Every move in your plan, with tips, photos and short clips. Search by name or filter by muscle.' },
  { to: '/progress', icon: '📈', title: 'Progress', text: 'Your week, every workout you finished, your personal records and your body weight graph. Weigh in once a week.' },
  { to: '/challenges', icon: '🏆', title: 'Challenges', text: 'A new challenge every month, badges for streaks and records, and a leaderboard if you want in.' },
  { to: '/feed', icon: '👥', title: 'The feed', text: 'Share your workouts and cheer on other members. Only if you want to: your plan stays private.', when: 'account' },
  { to: '/plan', icon: '🎉', title: "You're all set", text: 'Tap Today to train, and ☰ More for nutrition, merch and your account. Turn on reminders so your phone tells you when it\'s time.', last: true },
];

export const tourSteps = ({ hasAccount }) => TOUR.filter((s) => s.when !== 'account' || hasAccount);
export const tourStep = () => read(TOUR_KEY, null);
export const setTourStep = (n) => write(TOUR_KEY, n);

// The Tour component listens for this to pick up a start or an end.
export const TOUR_EVENT = 'gymnazzium-tour';
// Starts the tour at its first stop (called from the end of the plan walkthrough).
export function startTour(navigate) {
  setTourStep(0);
  window.dispatchEvent(new Event(TOUR_EVENT));
  navigate(TOUR[0].to);
}

// ---------- What's new ----------
const seenNews = () => read(NEWS_KEY, []);

// The newest update this member hasn't seen and that came out after they started their plan.
export function nextUpdate(profile, seen = seenNews(), updates = UPDATES) {
  if (!profile?.startDate) return null;
  return updates.find((u) => !seen.includes(u.id) && u.date > profile.startDate) ?? null;
}

export const markNewsSeen = (ids) => write(NEWS_KEY, [...new Set([...seenNews(), ...ids])].slice(-50));
// New members: everything announced so far is already part of what the tour shows them.
export const markAllNewsSeen = () => markNewsSeen(UPDATES.map((u) => u.id));
