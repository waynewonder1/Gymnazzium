import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/member';
import { supabase } from '../../lib/supabase';
import { FEATURES } from '../../lib/features';
import { MIN_AGE, accessProblem, checkProblem } from '../../lib/bodyCheck';
import { shrink } from '../../lib/photos';
import { toISO } from '../../lib/plan';
import { PREMIUM_OPEN } from '../../lib/premium';

const niceDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const SIDE = 1024; // pixels on the longest side sent to the AI: enough detail, fewer tokens

// A JPEG (base64, no prefix) of an image or a video frame, made smaller.
function toBase64(source, width, height) {
  const scale = Math.min(1, SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

async function photoToBase64(src) {
  const blob = typeof src === 'string' ? await (await fetch(src)).blob() : src;
  const bitmap = await createImageBitmap(blob);
  const out = toBase64(bitmap, bitmap.width, bitmap.height);
  bitmap.close?.();
  return out;
}

// Three still frames (a quarter, half and three quarters in) from a progress video.
async function videoFrames(url) {
  const blob = await (await fetch(url)).blob();
  const src = URL.createObjectURL(blob);
  try {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.src = src;
    await new Promise((ok, fail) => { v.onloadeddata = ok; v.onerror = () => fail(new Error('Could not read that video.')); });
    const frames = [];
    for (const at of [0.25, 0.5, 0.75]) {
      await new Promise((ok) => { v.onseeked = ok; v.currentTime = v.duration * at; });
      frames.push(toBase64(v, v.videoWidth, v.videoHeight));
    }
    return frames;
  } finally {
    URL.revokeObjectURL(src);
  }
}

// What a finished check looks like, so it can be previewed before the AI is switched on.
const EXAMPLE = {
  usable: true,
  bodyFatLow: 16,
  bodyFatHigh: 20,
  muscle: 'Good shoulder and chest shape for your training age. Arms are filling out; legs look less developed than the upper body.',
  strengths: ['Shoulders', 'Chest'],
  focus: ['Legs', 'Back'],
  calories: 2600,
  proteinGrams: 140,
  nutritionTips: ['Have eggs or beans at breakfast to start the day with protein.', 'Add omena or chicken to lunch most days.', 'Keep ugali to one fist-sized portion when you are not training.'],
  workoutTips: ['Add one more leg session a week, with squats first.', 'Do rows before pull-ups so the back gets your best effort.'],
  sinceLast: '',
  encouragement: 'Clear progress for a first month. Keep showing up and next month will show even more.',
};

// Know your stats (Premium, plus one free check for every member): a rough body-fat range, muscle
// notes, and food and training tips from progress photos or a video. The body parts it says to focus
// on get an extra set in the member's plan for 5 weeks (plan.js withFocus).
// Off until FEATURES.bodyCheck is true and the body-check Edge Function has its Claude key; admins
// can preview it (and the free-member view) before then.
function BodyCheck({ photos }) {
  const { user, profile, isPremium, isAdmin, saveProfile } = useMember();
  const [checks, setChecks] = useState(null);
  const [freeUsed, setFreeUsed] = useState(false);
  const [picked, setPicked] = useState([]); // free members choose photos from their phone (not saved)
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [example, setExample] = useState(false);
  const [asFree, setAsFree] = useState(false); // admin preview of what a free member sees
  const pick = useRef(null);
  const on = FEATURES.bodyCheck;
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !on) return undefined;
    let gone = false;
    supabase.from('body_checks').select('id, created_at, result').eq('user_id', userId).order('created_at', { ascending: false }).limit(12)
      .then(({ data }) => { if (!gone) setChecks(data ?? []); });
    supabase.from('body_check_trials').select('user_id').eq('user_id', userId).maybeSingle()
      .then(({ data }) => { if (!gone) setFreeUsed(Boolean(data)); });
    return () => { gone = true; };
  }, [userId, on]);

  if (!on && !isAdmin) return null;
  const paid = (isPremium || isAdmin) && !asFree;
  const locked = !paid && Boolean(accessProblem({ premium: paid, freeUsed }));

  // Premium: the newest saved set (the latest photo day, up to 3 poses, or the latest video if newer).
  // Free: up to 3 photos chosen from the phone just for this check.
  const latestVideo = photos.find((p) => p.video);
  const latestDay = photos.find((p) => !p.video)?.date;
  const dayPhotos = latestDay ? photos.filter((p) => !p.video && p.date === latestDay).slice(0, 3) : [];
  const useVideo = paid && latestVideo && (!latestDay || latestVideo.date > latestDay);
  const source = !paid
    ? picked.length ? `the ${picked.length} photo${picked.length === 1 ? '' : 's'} you chose` : ''
    : useVideo ? `your video from ${niceDate(latestVideo.date)}` : dayPhotos.length ? `your ${dayPhotos.length} photo${dayPhotos.length === 1 ? '' : 's'} from ${niceDate(latestDay)}` : '';
  const adult = Number(profile?.age) >= MIN_AGE;

  const choose = (e) => {
    setPicked([...(e.target.files ?? [])].filter((f) => f.type.startsWith('image/')).slice(0, 3));
    e.target.value = '';
  };

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      const images = !paid
        ? await Promise.all(picked.map(async (f) => photoToBase64(await shrink(f))))
        : useVideo ? await videoFrames(latestVideo.url) : await Promise.all(dayPhotos.map((p) => photoToBase64(p.url)));
      const problem = checkProblem({ age: profile?.age, imageCount: images.length, recent: (checks ?? []).map((c) => c.created_at) });
      if (problem) throw new Error(problem);
      const { data, error: err } = await supabase.functions.invoke('body-check', { images });
      if (err) throw new Error(err);
      const { check } = data;
      setChecks((list) => [check, ...(list ?? []).filter((c) => c.id)]); // an unusable try is shown, not kept
      if (check.result.usable) {
        if (!paid) setFreeUsed(true);
        if (check.result.focus.length) saveProfile({ ...profile, statsFocus: { parts: check.result.focus, from: toISO(new Date()) } });
      }
      setAgree(false);
      setPicked([]);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const latest = example ? { created_at: new Date().toISOString(), result: EXAMPLE } : checks?.[0];

  return (
    <article className="lift-card body-check">
      <div className="lift-card-head">
        <div>
          <h3>Know your stats 📊</h3>
          <span className="muted small">Body fat range, muscle notes, and food and training tips from your photos</span>
        </div>
        <span className="premium-badge">{paid || freeUsed ? 'Premium' : '1 free check'}</span>
      </div>

      {!on && (
        <div className="banner">
          Only admins can see this. It's switched off until the AI is set up, and the button won't work yet. Tap "See an example" to see what members will get.
          <label className="check-line admin-preview"><input type="checkbox" checked={asFree} onChange={(e) => setAsFree(e.target.checked)} /><span>Show me what a free member sees</span></label>
        </div>
      )}

      {!adult ? (
        <p className="muted small">Know your stats is for members {MIN_AGE} and over.</p>
      ) : locked ? (
        <div className="premium-lock">
          <p>You've had your free check. With Premium you get Know your stats every month, your plan adapts to it, and you see the change month to month.</p>
          {PREMIUM_OPEN ? <Link to="/premium" className="btn btn-sm">See Premium</Link> : <p className="muted small">Premium is coming soon.</p>}
        </div>
      ) : (
        <div className="body-check-start">
          {!paid && <p><strong>Try it free, once.</strong> Choose up to 3 photos (front, side, back) in good light. They're only used for this check and aren't saved to your account.</p>}
          {!paid && (
            <div className="row-gap">
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => pick.current?.click()}>📷 {picked.length ? 'Choose again' : 'Choose photos'}</button>
              <input ref={pick} type="file" accept="image/*" multiple hidden onChange={choose} />
            </div>
          )}
          {paid && !source && <p className="muted small">Add your progress photos (or a short video) above, then come back here for your check.</p>}
          {source && (
            <>
              <p>We'll check <strong>{source}</strong>.</p>
              <label className="check-line">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>Send these photos to our AI (Claude) for this one check. They're used for this check only, not to train the AI.</span>
              </label>
            </>
          )}
          <div className="row-gap">
            {source && <button type="button" className="btn btn-sm" disabled={!on || !agree || busy} onClick={run}>{busy ? 'Checking… (about 20 seconds)' : 'Check my progress'}</button>}
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setExample((x) => !x)}>{example ? 'Hide example' : 'See an example'}</button>
          </div>
        </div>
      )}
      {error && <p className="banner warn">{error}</p>}

      {latest && <CheckResult check={latest} example={example} />}

      {!example && checks?.filter((c) => c.id).length > 1 && (
        <div className="body-check-history">
          <strong>Past checks</strong>
          <ul>
            {checks.filter((c) => c.id && c.result.usable).map((c) => (
              <li key={c.id}><span>{niceDate(c.created_at)}</span><span>{c.result.bodyFatLow}–{c.result.bodyFatHigh}% body fat</span></li>
            ))}
          </ul>
        </div>
      )}
      <p className="muted small">An estimate from photos, not a measurement: it can be a few percent off. Watch the trend month to month. Not medical advice.</p>
    </article>
  );
}

function CheckResult({ check, example }) {
  const r = check.result;
  if (!r.usable) return <p className="banner warn">📷 {r.problem}</p>;
  return (
    <div className="body-check-result">
      <div className="body-check-head">
        <span className="muted small">{example ? 'Example result' : niceDate(check.created_at)}</span>
        <div className="body-check-fat"><strong>{r.bodyFatLow}–{r.bodyFatHigh}%</strong><span className="muted small">estimated body fat</span></div>
      </div>
      {r.sinceLast && <p className="body-check-since">📈 {r.sinceLast}</p>}
      <p>{r.muscle}</p>
      <div className="body-check-tags">
        {r.strengths.map((s) => <span key={s} className="chip">💪 {s}</span>)}
        {r.focus.map((s) => <span key={s} className="chip">🎯 {s}</span>)}
      </div>
      <div className="body-check-cols">
        <div>
          <strong>🍽️ Food</strong>
          <p className="muted small">About {r.calories.toLocaleString('en-KE')} kcal and {r.proteinGrams} g protein a day</p>
          <ul>{r.nutritionTips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div>
          <strong>🏋️ Training</strong>
          <ul>{r.workoutTips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      {r.focus.length > 0 && <p className="body-check-plan">🎯 Your plan now adds an extra set for <strong>{r.focus.join(' and ')}</strong> for the next 5 weeks.</p>}
      {r.encouragement && <p className="body-check-cheer">{r.encouragement}</p>}
    </div>
  );
}

export default BodyCheck;
