import { useEffect, useRef, useState } from 'react';
import { useMember } from '../../context/member';
import { supabase } from '../../lib/supabase';
import { FEATURES } from '../../lib/features';
import { MIN_AGE, isCompare } from '../../lib/bodyCheck';
import { POSES, agoText, compareFor, photoToBase64 } from '../../lib/photos';
import { photoProgress } from '../../lib/progressStats';

const niceDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const SEEN_KEY = 'gymnazzium-compare-seen'; // latest photos the member has already celebrated
const MIN_DAYS = 7; // a celebration needs at least a week between the photos

const seenList = () => {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY)) ?? []; } catch { return []; }
};
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// What admins see while the AI is switched off, so they know what members will get.
const EXAMPLE = { changes: [{ part: 'Abs', note: 'Abs look more defined' }, { part: 'Shoulders', note: 'Shoulders look broader' }], cheer: 'Six weeks of steady work and it shows. Keep going!' };

// "Then vs now": the first and latest photo of a pose in one frame with a slider to wipe between
// them. The first time new photos are compared, the slider sweeps by itself and a congratulations
// card shows what the member did in between. With the AI on, "See what changed" adds honest notes
// like "Abs look more defined".
function PhotoCompare({ pictures, canAdd }) {
  const { user, profile, progress, isAdmin } = useMember();
  const [pose, setPose] = useState('front');
  const [pos, setPos] = useState(50);
  const [fresh, setFresh] = useState(false); // celebrating right now
  const [notes, setNotes] = useState([]); // saved "what changed" results
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const frame = useRef(0);
  const aiOn = FEATURES.bodyCheck;
  const userId = user?.id;

  const compare = compareFor(pictures, pose);
  const nowPath = compare?.now.path;
  const days = compare?.days ?? 0;

  // New latest photo, not celebrated yet: sweep the slider from "now" to "then" and back to the middle.
  useEffect(() => {
    if (!nowPath || days < MIN_DAYS || seenList().includes(nowPath)) return undefined;
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seenList(), nowPath].slice(-30)));
    const kick = requestAnimationFrame(() => setFresh(true));
    if (reducedMotion()) return () => cancelAnimationFrame(kick);
    let start = null;
    const keys = [[0, 100], [900, 100], [1900, 0], [2900, 50]]; // [ms, slider %]
    const step = (t) => {
      start ??= t;
      const ms = t - start;
      const i = keys.findIndex(([at]) => at > ms);
      if (i === -1) { setPos(50); return; }
      const [a, from] = keys[i - 1] ?? keys[0];
      const [b, to] = keys[i];
      const k = b === a ? 1 : (ms - a) / (b - a);
      setPos(from + (to - from) * (0.5 - Math.cos(Math.PI * k) / 2));
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(kick); cancelAnimationFrame(frame.current); };
  }, [nowPath, days]);

  useEffect(() => {
    if (!userId || !(aiOn || isAdmin)) return undefined;
    let gone = false;
    supabase.from('body_checks').select('id, created_at, result').eq('user_id', userId).order('created_at', { ascending: false }).limit(40)
      .then(({ data }) => { if (!gone) setNotes((data ?? []).filter((c) => isCompare(c.result)).map((c) => c.result)); });
    return () => { gone = true; };
  }, [userId, aiOn, isAdmin]);

  const chips = (
    <div className="chips">
      {POSES.map((p) => (
        <button key={p.id} type="button" className={`chip${pose === p.id ? ' active' : ''}`} aria-pressed={pose === p.id} onClick={() => { setPose(p.id); setPos(50); setError(''); }}>{p.label}</button>
      ))}
    </div>
  );

  if (!compare) {
    return (
      <div className="photo-compare">
        <div className="photo-compare-head"><strong>Then vs now</strong>{chips}</div>
        <p className="muted small">Add a second {pose} photo on another day to see the change.</p>
      </div>
    );
  }

  const { then, now } = compare;
  const stats = photoProgress(profile, progress, then.date, now.date);
  const saved = notes.find((n) => n.pose === pose && n.thenDate === then.date && n.nowDate === now.date);
  const shown = saved ?? (!aiOn && isAdmin ? EXAMPLE : null);
  const adult = Number(profile?.age) >= MIN_AGE;

  const askAi = async () => {
    setBusy(true);
    setError('');
    try {
      const images = await Promise.all([then.url, now.url].map((u) => photoToBase64(u)));
      const { data, error: err } = await supabase.functions.invoke('body-check', { mode: 'compare', pose, thenDate: then.date, nowDate: now.date, workouts: stats.workouts, images });
      if (err) throw new Error(err);
      const { result } = data.check;
      if (!result.usable) throw new Error('These two photos are too different to compare fairly (light, distance or pose). Try another pose, or take the next one in the same spot.');
      setNotes((list) => [result, ...list]);
      setAgree(false);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const kg = stats.kgChange;
  const statList = [
    `${days} days`,
    stats.workouts ? `${stats.workouts} workout${stats.workouts === 1 ? '' : 's'}` : null,
    stats.prs ? `${stats.prs} personal best${stats.prs === 1 ? '' : 's'}` : null,
    kg ? `${kg > 0 ? '+' : '−'}${Math.abs(kg)} kg` : null,
  ].filter(Boolean);

  return (
    <div className="photo-compare">
      <div className="photo-compare-head"><strong>Then vs now</strong>{chips}</div>

      <div className="compare-slider" style={{ '--pos': `${pos}%` }}>
        <img src={now.url} alt={`${pose} photo, ${niceDate(now.date)}`} />
        <img className="compare-then" src={then.url} alt={`${pose} photo, ${niceDate(then.date)}`} />
        <span className="compare-line" aria-hidden="true"><span>⇆</span></span>
        <span className="compare-tag left">Then · {niceDate(then.date)}</span>
        <span className="compare-tag right">Now · {agoText(now.date)}</span>
        <input type="range" min="0" max="100" value={Math.round(pos)} onChange={(e) => { cancelAnimationFrame(frame.current); setPos(Number(e.target.value)); }} aria-label="Slide between then and now" />
      </div>
      <p className="muted small">Drag across the photo to see then and now.</p>

      {days >= MIN_DAYS && (
        <div className={`compare-cheer${fresh ? ' pop' : ''}`}>
          <strong>{fresh ? '🎉 Look how far you\'ve come!' : '💪 Your work, side by side'}</strong>
          <div className="compare-stats">{statList.map((s) => <span key={s}>{s}</span>)}</div>

          {shown ? (
            <>
              {shown === EXAMPLE && <p className="muted small">Example: our AI is switched off, so only admins see this.</p>}
              {shown.changes.length > 0 && (
                <ul className="compare-notes">
                  {shown.changes.map((c) => <li key={c.part}>🔥 {c.note}</li>)}
                </ul>
              )}
              {shown.cheer && <p>{shown.cheer}</p>}
            </>
          ) : (
            <p>{stats.workouts ? `Every one of those ${stats.workouts} workouts is in this photo. Keep showing up.` : 'Every session counts. Keep showing up and the next photo will show it.'}</p>
          )}

          {aiOn && canAdd && !saved && adult && (
            <div className="compare-ask">
              <label className="check-line">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>Send these two photos to our AI (Claude) to spot what changed. Used for this only, not to train the AI.</span>
              </label>
              <button type="button" className="btn btn-sm" disabled={!agree || busy} onClick={askAi}>{busy ? 'Looking…' : '✨ See what changed'}</button>
            </div>
          )}
          {error && <p className="banner warn">{error}</p>}
        </div>
      )}
    </div>
  );
}

export default PhotoCompare;
