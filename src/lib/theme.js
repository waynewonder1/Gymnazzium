// Light / dark theme, saved per device. Dark is the default (the Gymnazzium look).
// index.html applies the saved choice before the page draws; this switches it afterwards.
const KEY = 'gymnazzium-theme';
const BAR = { dark: '#050506', light: '#050506' }; // browser bar colour on phones: matches the always-dark top bar

export function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function setTheme(theme) {
  if (theme === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme] ?? BAR.dark);
  try {
    if (theme === 'light') localStorage.setItem(KEY, 'light');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the theme still changes for this visit.
  }
}

// Cinematic switch: the new theme spreads over the page like a drop of ink,
// starting from where you tapped. Falls back to an instant switch on browsers
// without View Transitions, and for people who ask for less motion.
export function switchTheme(theme, from, apply = () => {}) {
  const swap = () => {
    setTheme(theme);
    apply();
  };
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || calm) return swap();

  const root = document.documentElement;
  const x = from?.x ?? innerWidth / 2;
  const y = from?.y ?? innerHeight / 2;
  // The blot's solid middle is ~28% of its box, so the box must be big enough
  // for that middle to reach the farthest corner.
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--ink-x', `${x}px`);
  root.style.setProperty('--ink-y', `${y}px`);
  root.style.setProperty('--ink-end', `${Math.ceil(reach / 0.28)}px`);
  root.classList.add('ink-switch');
  const done = () => root.classList.remove('ink-switch');
  try {
    document.startViewTransition(swap).finished.finally(done);
  } catch {
    done();
    swap();
  }
}
