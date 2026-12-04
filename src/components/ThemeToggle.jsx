import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ACCENTS, MODES, bigText, currentAccent, currentMode, followPhone, inkChange, resolvedTheme, setAccent, setBigText, setMode } from '../lib/theme';

// Appearance button in the top bar: opens a small panel to pick light / dark / match my phone
// and an accent colour, like Chrome's themes. Every change spreads from the tap like ink.
function ThemeToggle() {
  const [open, setOpen] = useState(false);
  const [mode, setModeState] = useState(currentMode);
  const [accent, setAccentState] = useState(currentAccent);
  const [big, setBig] = useState(bigText);
  const [, rerender] = useState(0);
  const box = useRef(null);

  // Follow the phone's light/dark switch while "Match my phone" is on (also updates the icon).
  useEffect(() => followPhone(() => rerender((n) => n + 1)), []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const from = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  // flushSync: the panel must already show the new choice when the "after" picture is taken.
  const pickMode = (next, e) => {
    if (next === mode) return;
    const looksSame = resolvedTheme(next) === resolvedTheme(mode);
    const change = () => { setMode(next); flushSync(() => setModeState(next)); };
    if (looksSame) change();
    else inkChange(change, from(e));
  };
  const pickAccent = (next, e) => {
    if (next === accent) return;
    inkChange(() => { setAccent(next); flushSync(() => setAccentState(next)); }, from(e));
  };

  const light = resolvedTheme(mode) === 'light';
  return (
    <div className="appearance" ref={box}>
      <button type="button" className="theme-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="appearance-panel" aria-label="Appearance: light, dark and colour" title="Appearance">
        <span aria-hidden="true">{light ? '☀️' : '🌙'}</span>
      </button>
      {open && (
        <div className="appearance-panel" id="appearance-panel" role="dialog" aria-label="Appearance">
          <p className="appearance-label">Mode</p>
          <div className="appearance-modes" role="radiogroup" aria-label="Mode">
            {MODES.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} className={mode === m.id ? 'active' : ''} onClick={(e) => pickMode(m.id, e)}>
                <span aria-hidden="true">{m.icon}</span>
                {m.label}
              </button>
            ))}
          </div>
          <p className="appearance-label">Colour</p>
          <div className="appearance-colours" role="radiogroup" aria-label="Colour">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" role="radio" aria-checked={accent === a.id} aria-label={a.label} title={a.label} className={accent === a.id ? 'active' : ''} style={{ '--swatch': a.swatch }} onClick={(e) => pickAccent(a.id, e)} />
            ))}
          </div>
          <label className="appearance-switch">
            <input type="checkbox" checked={big} onChange={(e) => { setBigText(e.target.checked); setBig(e.target.checked); }} />
            <span>Bigger text</span>
          </label>
          <p className="appearance-note muted small">Saved on this device. The Gymnazzium logo stays red.</p>
        </div>
      )}
    </div>
  );
}

export default ThemeToggle;
