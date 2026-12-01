import { useState } from 'react';
import { flushSync } from 'react-dom';
import { currentTheme, switchTheme } from '../lib/theme';

// ☀️ / 🌙 button in the top bar. The new theme spreads out from the button like ink.
function ThemeToggle() {
  const [theme, setState] = useState(currentTheme);
  const next = theme === 'light' ? 'dark' : 'light';
  const toggle = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    // flushSync: the icon must already be swapped when the "after" picture is taken.
    switchTheme(next, { x: box.left + box.width / 2, y: box.top + box.height / 2 }, () => flushSync(() => setState(next)));
  };
  return (
    <button type="button" className="theme-btn" onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <span aria-hidden="true">{theme === 'light' ? '🌙' : '☀️'}</span>
    </button>
  );
}

export default ThemeToggle;
