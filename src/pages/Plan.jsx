import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { products, shopConfig } from '../data/shop';
import { addDays, dayFor, getDay, homeVersion, parseDate, phaseInfo, streak, swapOptions, todayIndex, totalDays, usesRoutine } from '../lib/plan';
import DropTeaser from '../components/merch/DropTeaser';
import { useMember } from '../context/member';
import DayCard from '../components/plan/DayCard';
import WeekStrip from '../components/plan/WeekStrip';
import WeekSummary from '../components/plan/WeekSummary';
import PlanOverview from '../components/plan/PlanOverview';
import Reminders from '../components/plan/Reminders';
import Obstacles from '../components/plan/Obstacles';
import DeepDive from '../components/plan/DeepDive';
import ProductCard from '../components/ProductCard';
import Registration from '../components/Registration';
import GuidedWorkout from '../components/plan/GuidedWorkout';
import PlanGuide from '../components/plan/PlanGuide';
import SavePlan from '../components/plan/SavePlan';
import { guideSeen } from '../lib/planGuide';
import SplitPicker from '../components/plan/SplitPicker';
import PersonaNote from '../components/plan/PersonaNote';
import { DisciplineCard, MonthRecap, WelcomeBack } from '../components/plan/Discipline';
import PhotoReminder from '../components/plan/PhotoReminder';

function Plan() {
  const { profile, authReady, syncing } = useMember();

  if (!profile && (!authReady || syncing)) {
    return (
      <section className="page-top">
        <p className="muted">Loading your plan…</p>
      </section>
    );
  }
  // No plan yet (e.g. just signed up): build it right here instead of sending them elsewhere.
  if (!profile) {
    return (
      <section className="page-top">
        <div className="section-label">Your plan</div>
        <h1 className="page-title">Let's build your plan.</h1>
        <p className="page-lead">A few quick questions, about 2 minutes. Then you get your day-by-day plan.</p>
        <Registration />
      </section>
    );
  }
  return <PlanView profile={profile} />;
}

function recommendedGear(profile) {
  const tags = [profile.lookingFor, ...profile.goals, ...profile.challenges];
  return products
    .map((p) => ({ p, score: (p.recommendedFor ?? []).filter((t) => tags.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.p);
}

function PlanView({ profile }) {
  const navigate = useNavigate();
  const { backendEnabled, user, progress, saveProfile, saveProgress, clearPlan, syncError, online } = useMember();
  const total = totalDays(profile);
  const today = todayIndex(profile);
  const clamp = (i) => Math.min(Math.max(i, 0), total - 1);

  const [selected, setSelected] = useState(clamp(today));
  const [week, setWeek] = useState(Math.floor(clamp(today) / 7));
  const [guided, setGuided] = useState(false); // guided workout mode open
  const location = useLocation();
  // Just built a plan and not logged in: offer to save it to an account first, then the walkthrough.
  const [savePrompt, setSavePrompt] = useState(() => Boolean(location.state?.justBuilt) && backendEnabled && !user);
  const [guideOpen, setGuideOpen] = useState(() => !guideSeen() && !savePrompt); // "How it works" walkthrough, first visit
  const closeSavePrompt = () => {
    setSavePrompt(false);
    navigate(location.pathname, { replace: true, state: null }); // don't offer again on reload
    if (!guideSeen()) setGuideOpen(true);
  };
  // The selected day as it will be trained: with a "Change workout" swap or the home version applied.
  const day = dayFor(profile, progress, selected);
  const plannedDay = getDay(profile, selected);
  const swaps = swapOptions(profile, plannedDay);
  const canGoHome = !day.atHome && Boolean(homeVersion(profile, day));

  const commit = saveProgress;

  // Switch the selected day between the gym workout and its home version. The exercise list
  // changes, so that day's ticks are cleared (after asking, if any were ticked).
  const toggleHome = () => {
    const prefix = `${selected}:`;
    const ticked = Object.keys(progress.checks).some((k) => k.startsWith(prefix) && progress.checks[k]);
    if (ticked && !window.confirm("Switch this workout? The exercises you've ticked today will be unticked.")) return;
    const homeDays = { ...progress.homeDays };
    homeDays[selected] = !homeDays[selected]; // false, not deleted, so the account's copy can't bring it back
    const checks = Object.fromEntries(Object.entries(progress.checks).filter(([k]) => !k.startsWith(prefix)));
    commit({ ...progress, homeDays, checks });
  };

  // "Change workout": train another session on the selected day only (null = back to the plan).
  // The exercise list changes, so that day's ticks are cleared (after asking, if any were ticked).
  const swapWorkout = (key) => {
    const prefix = `${selected}:`;
    const ticked = Object.keys(progress.checks).some((k) => k.startsWith(prefix) && progress.checks[k]);
    if (ticked && !window.confirm("Change this workout? The exercises you've ticked today will be unticked.")) return false;
    const swapDays = { ...progress.swapDays };
    // null (not deleted) for "back to the plan", so merging with the account's copy can't bring the swap back.
    swapDays[selected] = key && key !== plannedDay.sessionKey ? key : null;
    const checks = Object.fromEntries(Object.entries(progress.checks).filter(([k]) => !k.startsWith(prefix)));
    commit({ ...progress, swapDays, checks });
    return true;
  };

  const toggleCheck = (j) => {
    const key = `${selected}:${j}`;
    const checks = { ...progress.checks, [key]: !progress.checks[key] };
    const done = { ...progress.done };
    // Ticking every exercise completes the workout.
    if (day.items.every((_, k) => checks[`${selected}:${k}`])) done[selected] = true;
    commit({ ...progress, checks, done });
  };

  // Logged sets for one exercise. Logging reps on every set ticks the exercise off too.
  const logLift = (j, id, sets) => {
    const forExercise = { ...progress.lifts?.[id] };
    const hasAny = sets.some((s) => s.r > 0 || s.w > 0);
    if (hasAny) forExercise[selected] = sets;
    else delete forExercise[selected];
    const lifts = { ...progress.lifts, [id]: forExercise };
    const checks = { ...progress.checks };
    const done = { ...progress.done };
    if (sets.length > 0 && sets.every((s) => s.r > 0)) {
      checks[`${selected}:${j}`] = true;
      if (day.items.every((_, k) => checks[`${selected}:${k}`])) done[selected] = true;
    }
    commit({ ...progress, lifts, checks, done });
  };

  // One step of guided workout mode, saved in one go: this exercise's logged sets (if any),
  // and, when its last set is done, the tick for the exercise (and the workout once all are ticked).
  // endWorkout: this was the last set of the session, so the workout counts as done too.
  const guidedStep = (j, id, sets, finished, endWorkout = false) => {
    const lifts = sets ? { ...progress.lifts, [id]: { ...progress.lifts?.[id], [selected]: sets } } : progress.lifts;
    const checks = { ...progress.checks };
    const done = { ...progress.done };
    if (finished) {
      checks[`${selected}:${j}`] = true;
      if (day.items.every((_, k) => checks[`${selected}:${k}`])) done[selected] = true;
    }
    if (endWorkout) done[selected] = true;
    commit({ ...progress, lifts, checks, done });
  };

  const finishWorkout = () => {
    if (!progress.done[selected]) commit({ ...progress, done: { ...progress.done, [selected]: true } });
  };

  // A logged run (distance + time). Logging it ticks the run off; clearing it keeps the tick.
  const logRun = (j, run) => {
    const runs = { ...progress.runs };
    if (run) runs[selected] = run;
    else delete runs[selected];
    const checks = { ...progress.checks };
    const done = { ...progress.done };
    if (run) {
      checks[`${selected}:${j}`] = true;
      if (day.items.every((_, k) => checks[`${selected}:${k}`])) done[selected] = true;
    }
    commit({ ...progress, runs, checks, done });
  };

  const switchToRecommended = () => {
    if (!window.confirm('Switch back to the recommended plan? Your routine stays saved, so you can switch back any time.')) return;
    saveProfile({ ...profile, planMode: undefined });
  };

  const toggleIn = (field) => () => {
    const next = { ...progress[field] };
    if (next[selected]) delete next[selected];
    else next[selected] = true;
    commit({ ...progress, [field]: next });
  };

  const relationOf = (i) => (i < today ? 'past' : i === today ? 'today' : 'future');
  const statusOf = (i) => {
    const d = dayFor(profile, progress, i);
    const rel = relationOf(i);
    if (d.type === 'rest') return { type: 'rest', rel, title: d.title };
    return { type: 'train', rel, title: d.title, state: progress.done[i] ? 'done' : rel === 'past' ? 'missed' : 'todo' };
  };
  const dateOf = (i) => addDays(parseDate(profile.startDate), i);

  const select = (i, scroll = false) => {
    setSelected(i);
    setWeek(Math.floor(i / 7));
    if (scroll) document.getElementById('today')?.scrollIntoView();
  };

  const changeTime = (workoutTime) => saveProfile({ ...profile, workoutTime });
  // Open a folded section before the link scrolls to it.
  const openFold = (id) => () => {
    const fold = document.getElementById(id);
    if (fold) fold.open = true;
  };

  const startOver = async () => {
    if (!window.confirm('Delete your plan and progress and start again?')) return;
    await clearPlan();
    navigate('/#register');
  };

  // Stats
  const upTo = Math.min(today, total - 1);
  let sessionsSoFar = 0;
  for (let i = 0; i <= upTo; i++) if (getDay(profile, i).type === 'train') sessionsSoFar++;
  const sessionsDone = Object.keys(progress.done).length;
  const current = clamp(today);
  const phase = phaseInfo(profile, current);
  const pct = Math.min(100, Math.max(0, ((today + 1) / total) * 100));
  const gear = recommendedGear(profile);

  return (
    <>
      <section className="page-top plan-header">
        <div className="section-label">Your plan</div>
        <h1 className="page-title">Let's work, {profile.name}.</h1>
        <p className="page-lead">
          {profile.timeline} to {profile.goals.join(', ').toLowerCase()}. {profile.lookingFor}, {profile.schedule}, {profile.level.toLowerCase()} level.
        </p>

        {backendEnabled && !user && (
          <p className="banner banner-compact">
            Only saved on this phone. <Link to="/login" state={{ next: '/plan' }}>Create a free account</Link> to keep it.
          </p>
        )}
        {!online && (
          <p className="banner">
            You're offline. Tick exercises, log your sets and use the timer as normal: everything is saved on this phone{user ? ' and syncs to your account when you\'re back online' : ''}.
          </p>
        )}
        {online && syncError && <p className="banner warn">Couldn't save to your account ({syncError}). Your changes are kept on this device. We'll try again on your next change.</p>}
        <WelcomeBack profile={profile} progress={progress} />
        <MonthRecap profile={profile} progress={progress} />
        <PhotoReminder profile={profile} progress={progress} />
        {today >= 0 && <DisciplineCard profile={profile} progress={progress} compact />}
        {today < 0 && <p className="banner">Your plan starts on {dateOf(0).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}. Here's a preview of day one.</p>}
        {today >= total && <p className="banner">You finished your {profile.timeline} plan. Update your details to set the next target.</p>}
        <div className="plan-quick">
          <button type="button" className="chip chip-guide" onClick={() => setGuideOpen(true)}>📖 How it works</button>
          <a className="chip" href="#details">📊 Stats & settings</a>
        </div>
      </section>

      {/* Today first: the workout and its Start button sit right under the greeting. */}
      <section id="today" className="plan-section plan-today">
        <WeekStrip
          week={week}
          totalDays={total}
          selected={selected}
          onSelect={(i) => select(i)}
          onWeek={setWeek}
          statusOf={statusOf}
          dateOf={dateOf}
        />
        <DayCard
          day={day}
          relation={relationOf(selected)}
          progress={progress}
          onToggleCheck={toggleCheck}
          onToggleDone={toggleIn('done')}
          onToggleMission={toggleIn('missions')}
          onLog={logLift}
          onLogRun={logRun}
          onStartGuided={() => setGuided(true)}
          canGoHome={canGoHome && !progress.done[selected]}
          onToggleHome={toggleHome}
          swaps={progress.done[selected] ? [] : swaps}
          onSwap={swapWorkout}
        />
        {guided && day.type === 'train' && (
          <GuidedWorkout key={selected} day={day} progress={progress} onStep={guidedStep} onFinish={finishWorkout} onClose={() => setGuided(false)} />
        )}
        {selected !== current && (
          <button className="btn btn-ghost back-today" onClick={() => select(current)}>Back to today</button>
        )}
      </section>

      <section id="details" className="plan-section">
        <div className="section-label">Stats & settings</div>
        <div className="progress-bar" role="progressbar" aria-label="How far through your plan" aria-valuenow={Math.round(pct)} aria-valuemin="0" aria-valuemax="100">
          <div style={{ width: `${pct}%` }} />
        </div>

        <div className="stat-grid">
          <div className="stat"><span className="stat-label">Day</span><strong className="stat-value">{Math.max(0, Math.min(today + 1, total))} / {total}</strong></div>
          <div className="stat"><span className="stat-label">Streak</span><strong className="stat-value">{streak(profile, progress.done)} 🔥</strong><span className="stat-note">Workouts in a row</span></div>
          <div className="stat"><span className="stat-label">Workouts done</span><strong className="stat-value">{sessionsDone} / {sessionsSoFar}</strong><span className="stat-note">So far</span></div>
          <div className="stat"><span className="stat-label">{phase.label}</span><strong className="stat-value">{phase.value}</strong><span className="stat-note">{phase.note}</span></div>
        </div>

        <PersonaNote profile={profile} />

        {usesRoutine(profile) ? (
          <p className="banner routine-banner">
            You're following <strong>your own routine</strong>. <Link to="/plan/routine">Edit it</Link> · <button type="button" className="link-btn" onClick={switchToRecommended}>Switch back to the recommended plan</button>
          </p>
        ) : (
          <div className="customize-cta">
            <div>
              <strong>Want it your way?</strong>
              <span className="muted small">Build your own weekly routine: pick your days, exercises, sets and reps.</span>
            </div>
            <Link to="/plan/routine" className="btn btn-sm">{profile.routine ? 'Use my routine' : 'Customize my plan'}</Link>
          </div>
        )}

        {profile.lookingFor === 'Gym work' && !usesRoutine(profile) && (
          <SplitPicker profile={profile} onPick={(gymStyle) => saveProfile({ ...profile, gymStyle })} />
        )}

        {today >= 0 && today < total && <WeekSummary profile={profile} progress={progress} today={today} />}
        <PlanOverview totalDays={total} selected={selected} onSelect={(i) => select(i, true)} statusOf={statusOf} />

        <div className="chips plan-nav">
          <Link className="chip" to="/progress">My progress</Link>
          <a className="chip" href="#reminders">Reminders</a>
          <a className="chip" href="#obstacles" onClick={openFold('obstacles')}>Obstacles</a>
          <a className="chip" href="#goal" onClick={openFold('goal')}>Your goal in depth</a>
          {shopConfig.storeOpen && gear.length > 0 && <a className="chip" href="#gear">Gear</a>}
        </div>
      </section>

      <section id="reminders" className="plan-section">
        <div className="section-label">Reminders</div>
        <h2 className="section-title">Never forget a session.</h2>
        <Reminders profile={profile} onChangeTime={changeTime} />
      </section>

      {/* Long reads, folded so the page stays short; the chips above open them. */}
      <section className="plan-section plan-fold-section">
        <details id="obstacles" className="plan-fold">
          <summary>
            <span className="section-label">Obstacles</span>
            <h2 className="section-title">What's going to try to stop you, and what to do about it.</h2>
          </summary>
          <Obstacles profile={profile} today={today} totalDays={total} />
        </details>
      </section>

      <section className="plan-section plan-fold-section">
        <details id="goal" className="plan-fold">
          <summary>
            <span className="section-label">Your goal in depth</span>
            <h2 className="section-title">How you'll actually get there.</h2>
          </summary>
          <DeepDive profile={profile} />
        </details>
      </section>

      {!shopConfig.storeOpen && (
        <section id="merch" className="plan-section">
          <DropTeaser compact />
        </section>
      )}

      {shopConfig.storeOpen && gear.length > 0 && (
        <section id="gear" className="plan-section">
          <div className="section-label">Gear for your plan</div>
          <h2 className="section-title">What would help most.</h2>
          <div className="product-grid">
            {gear.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <Link to="/shop" className="btn btn-ghost see-all">See the full shop →</Link>
        </section>
      )}

      <PlanGuide profile={profile} open={guideOpen} onClose={() => setGuideOpen(false)} />
      {savePrompt && <SavePlan open={savePrompt} onClose={closeSavePrompt} />}

      <section className="plan-section plan-actions">
        <button className="btn btn-ghost" onClick={() => navigate('/#register', { state: { edit: true } })}>Edit my details</button>
        <button className="btn btn-ghost" onClick={startOver}>Start over</button>
      </section>
    </>
  );
}

export default Plan;
