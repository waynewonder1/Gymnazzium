import { useState } from 'react';
import { Link } from 'react-router-dom';
import { daysAway, isComingBack, levelFor, monthRecap, planWeeks, recapTime, weekStreak, workoutsDone } from '../../lib/discipline';

function seen(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}
function markSeen(key) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    // Storage blocked: it just shows again next visit.
  }
}

// Discipline level + this week's goal + weeks in a row. compact: one card for the top of the plan.
export function DisciplineCard({ profile, progress, compact = false }) {
  const level = levelFor(workoutsDone(progress));
  const week = planWeeks(profile, progress).find((w) => w.current);
  const weeks = weekStreak(profile, progress);
  return (
    <div className={`discipline${compact ? ' compact' : ''}`}>
      <div className="discipline-level">
        <span className="discipline-icon" aria-hidden="true">{level.icon}</span>
        <div>
          <span className="muted small">Discipline level {level.number}</span>
          <strong>{level.name}</strong>
        </div>
        {weeks > 0 && <span className="discipline-weeks" title="Weeks in a row you hit your weekly goal">🗓️ {weeks} week{weeks === 1 ? '' : 's'} strong</span>}
      </div>
      <div className="discipline-bar" role="progressbar" aria-label={level.next ? `Progress to ${level.next.name}` : 'Top level'} aria-valuenow={level.pct} aria-valuemin="0" aria-valuemax="100">
        <div style={{ width: `${level.pct}%` }} />
      </div>
      <p className="muted small">
        {level.next ? `${level.toNext} more workout${level.toNext === 1 ? '' : 's'} to ${level.next.icon} ${level.next.name}.` : 'Top level. Legend.'}
        {week && week.planned > 0 && (
          <> This week: <strong>{week.done} of {week.goal}</strong>{week.hit ? ' ✓ goal hit' : week.planned >= 4 ? ' (one miss allowed)' : ''}.</>
        )}
      </p>
    </div>
  );
}

// After 5+ days away: no guilt, just the way back in. Hidden for the rest of the day once closed.
export function WelcomeBack({ profile, progress }) {
  const today = new Date().toDateString();
  const key = `gymnazzium-welcome-back-${today}`;
  const [closed, setClosed] = useState(() => seen(key));
  if (closed || !isComingBack(profile, progress)) return null;
  const days = daysAway(profile, progress);
  const close = () => {
    markSeen(key);
    setClosed(true);
  };
  return (
    <div className="welcome-back" role="status">
      <div>
        <strong>Welcome back, {profile.name}. 👊</strong>
        <p>It's been {days} days. That's life, and it happens to everyone who trains. The ones who get results are the ones who come back, and you just did. Today's workout is ready below: do it, even if it's a short version.</p>
      </div>
      <div className="welcome-back-actions">
        <a href="#today" className="btn btn-sm" onClick={close}>Let's go</a>
        <button type="button" className="link-btn" onClick={close}>Close</button>
      </div>
    </div>
  );
}

// First week of a month: last month in numbers, with a share button. Closed = gone for that month.
export function MonthRecap({ profile, progress }) {
  const recap = recapTime() ? monthRecap(profile, progress) : null;
  const key = recap ? `gymnazzium-recap-${recap.key}` : '';
  const [closed, setClosed] = useState(() => (key ? seen(key) : true));
  const [copied, setCopied] = useState(false);
  if (!recap || closed) return null;
  const text = `My ${recap.month} on Gymnazzium: ${recap.workouts} workouts${recap.volume ? `, ${recap.volume.toLocaleString()} kg lifted` : ''}${recap.prs ? `, ${recap.prs} PR${recap.prs === 1 ? '' : 's'}` : ''}. Discipline. Consistency. Commitment. 💪`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text, url: 'https://gymnazzium.vercel.app' });
      else {
        await navigator.clipboard.writeText(`${text} https://gymnazzium.vercel.app`);
        setCopied(true);
      }
    } catch {
      // Share sheet closed: nothing to do.
    }
  };
  const close = () => {
    markSeen(key);
    setClosed(true);
  };
  return (
    <div className="month-recap">
      <div className="month-recap-head">
        <strong className="month-recap-title">Your {recap.month} 💪</strong>
        <button type="button" className="link-btn" onClick={close} aria-label="Close the recap">Close</button>
      </div>
      <div className="month-recap-stats">
        <div><strong>{recap.workouts}</strong><span>workouts</span></div>
        <div><strong>{recap.pct}%</strong><span>of plan</span></div>
        {recap.volume > 0 && <div><strong>{recap.volume >= 10000 ? `${Math.round(recap.volume / 1000)}k` : recap.volume.toLocaleString()}</strong><span>kg lifted</span></div>}
        {recap.prs > 0 && <div><strong>{recap.prs}</strong><span>PRs 🏆</span></div>}
      </div>
      <p className="muted small">
        {recap.pct >= 75 ? 'That is what discipline looks like. Same again this month.' : recap.pct >= 40 ? 'Solid. Beat it this month: one more workout a week.' : 'Every month is a fresh start. Aim for one more workout a week.'}
      </p>
      <div className="month-recap-actions">
        <button type="button" className="btn btn-sm" onClick={share}>{copied ? 'Copied ✓' : 'Share my month'}</button>
        <Link to="/progress" className="btn btn-sm btn-ghost">See my progress</Link>
      </div>
    </div>
  );
}
