// Appearance, saved per device: a mode (match my phone / light / dark) and an accent colour,
// like Chrome's themes. Red is the Gymnazzium default; the logo and the merch drop stay red always.
// index.html applies the saved choice before the page draws; this changes it afterwards.
const MODE_KEY = 'gymnazzium-theme'; // 'light' | 'dark' | missing = match the phone
const ACCENT_KEY = 'gymnazzium-accent'; // one of ACCENTS' ids | missing = red

export const MODES = [
  { id: 'system', label: 'Match my phone', icon: '📱' },
  { id: 'light', label: 'Light', icon: '☀️' },
  { id: 'dark', label: 'Dark', icon: '🌙' },
];

// swatch: what the colour dot shows (the dark-mode shade). The CSS has both shades of each.
export const ACCENTS = [
  { id: 'red', label: 'Racing red', swatch: '#F21F33' },
  { id: 'blue', label: 'Ocean blue', swatch: '#3B82F6' },
  { id: 'green', label: 'Fresh green', swatch: '#22C55E' },
  { id: 'purple', label: 'Purple', swatch: '#A855F7' },
  { id: 'pink', label: 'Pink', swatch: '#EC4899' },
  { id: 'gold', label: 'Gold', swatch: '#F59E0B' },
];

const BAR = { dark: '#050506', light: '#F6F7F9' }; // browser bar colour on phones, matches the top bar
const phoneIsLight = () => window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the change still applies for this visit.
  }
}

export function currentMode() {
  const saved = read(MODE_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}
export function currentAccent() {
  const saved = read(ACCENT_KEY);
  return ACCENTS.some((a) => a.id === saved) ? saved : 'red';
}
export const resolvedTheme = (mode = currentMode()) => (mode === 'system' ? (phoneIsLight() ? 'light' : 'dark') : mode);

// Puts a mode and accent on the page (without saving).
function apply(mode, accent) {
  const root = document.documentElement;
  const theme = resolvedTheme(mode);
  if (theme === 'light') root.dataset.theme = 'light';
  else delete root.dataset.theme;
  if (accent && accent !== 'red') root.dataset.accent = accent;
  else delete root.dataset.accent;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme]);
}

export function setMode(mode) {
  write(MODE_KEY, mode === 'system' ? null : mode);
  apply(mode, currentAccent());
}
export function setAccent(accent) {
  write(ACCENT_KEY, accent === 'red' ? null : accent);
  apply(currentMode(), accent);
}

// "Match my phone": follow the phone when it switches between light and dark (e.g. at sunset).
export function followPhone(onUpdate = () => {}) {
  const query = window.matchMedia?.('(prefers-color-scheme: light)');
  if (!query) return () => {};
  const onChange = () => {
    if (currentMode() !== 'system') return;
    apply('system', currentAccent());
    onUpdate();
  };
  query.addEventListener?.('change', onChange);
  return () => query.removeEventListener?.('change', onChange);
}

// Bigger text (for anyone who finds the normal size small): scales every size on the page.
const TEXT_KEY = 'gymnazzium-text'; // 'large' | missing = normal
export const bigText = () => read(TEXT_KEY) === 'large';
export function setBigText(on) {
  write(TEXT_KEY, on ? 'large' : null);
  if (on) document.documentElement.dataset.text = 'large';
  else delete document.documentElement.dataset.text;
}

// Cinematic change: the new look spreads over the page like a drop of ink, starting from
// where you tapped. Falls back to an instant change on browsers without View Transitions,
// and for people who ask for less motion.
export function inkChange(change, from) {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || calm) return change();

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
    document.startViewTransition(change).finished.finally(done);
  } catch {
    done();
    change();
  }
}
