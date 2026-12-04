import { useState } from 'react';
import { Link } from 'react-router-dom';
import { streak } from '../../lib/plan';
import { monthGrid, records, thisWeek, weeklyCounts, workoutLog } from '../../lib/progressStats';
import { formatTime } from '../../lib/runs';
import { DisciplineCard } from '../plan/Discipline';

const shortDate = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// The Progress home: this week, the last 8 weeks, a calendar of workouts, recent workouts and records.
function Overview({ profile, progress, onTab }) {
  const week = thisWeek(profile, progress);
  const weeks = weeklyCounts(profile, progress);
  const log = workoutLog(profile, progress, 10);
  const prs = records(profile, progress).slice(0, 6);
  const best = Math.max(1, ...weeks.map((w) => w.count));
  const total = Object.values(progress.done ?? {}).filter(Boolean).length;

  if (total === 0) {
    return (
      <div className="progress-panel">
        <div className="card flat empty-progress">
          <h3>Your first workout goes here</h3>
          <p>Finish today's workout and tap <strong>Mark workout complete</strong>. Your week, your calendar and your records fill in from there.</p>
          <Link to="/plan#today" className="btn btn-sm">Go to today's workout</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="progress-panel">
      <DisciplineCard profile={profile} progress={progress} />
      <div className="stat-grid">
        <div className="stat">
          <span className="stat-label">This week</span>
          <strong className="stat-value">{week.done} / {week.planned}</strong>
          <span className="stat-note">{week.done >= week.planned && week.planned > 0 ? 'Week complete 🎉' : 'Workouts done'}</span>
        </div>
        <div className="stat"><span className="stat-label">Streak</span><strong className="stat-value">{streak(profile, progress.done)} 🔥</strong><span className="stat-note">Workouts in a row</span></div>
        <div className="stat"><span className="stat-label">All workouts</span><strong className="stat-value">{total}</strong><span className="stat-note">Since you started</span></div>
      </div>

      <article className="lift-card">
        <div className="lift-card-head"><div><h3>Workouts per week</h3><span className="muted small">The last 8 weeks</span></div></div>
        <div className="week-bars" role="img" aria-label={`Workouts per week: ${weeks.map((w) => w.count).join(', ')}`}>
          {weeks.map((w, i) => (
            <div key={w.start.toISOString()} className={`week-bar${i === weeks.length - 1 ? ' now' : ''}`}>
              <span className="week-bar-n">{w.count || ''}</span>
              <span className="week-bar-fill" style={{ height: `${(w.count / best) * 100}%` }} />
              <span className="week-bar-label">{i === weeks.length - 1 ? 'Now' : w.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
            </div>
          ))}
        </div>
      </article>

      <Calendar profile={profile} progress={progress} />

      {prs.length > 0 && (
        <article className="lift-card">
          <div className="lift-card-head">
            <div><h3>Personal records 🏆</h3><span className="muted small">Your best ever, newest first</span></div>
            <button type="button" className="link-btn" onClick={() => onTab('exercises')}>All charts</button>
          </div>
          <ul className="pr-list">
            {prs.map((r) => (
              <li key={r.id}><span>{r.name}</span><strong>{r.value}</strong><span className="muted small">{shortDate(r.date)}</span></li>
            ))}
          </ul>
        </article>
      )}

      <article className="lift-card">
        <div className="lift-card-head"><div><h3>Recent workouts</h3><span className="muted small">Last {log.length}</span></div></div>
        <ul className="workout-log">
          {log.map((w) => (
            <li key={w.index}>
              <div>
                <strong>{w.title}</strong>
                <span className="muted small">{shortDate(w.date)}</span>
              </div>
              <span className="workout-log-stats">
                {w.run && <span>{w.run.km} km · {formatTime(w.run.sec)}</span>}
                {w.sets > 0 && <span>{w.sets} sets{w.volume > 0 ? ` · ${w.volume.toLocaleString()} kg` : ''}</span>}
                {w.prs > 0 && <span className="workout-log-pr">🏆 {w.prs} PR{w.prs === 1 ? '' : 's'}</span>}
                {!w.run && w.sets === 0 && <span className="muted">Done ✓</span>}
              </span>
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}

// A month of workouts: done days are filled in. Arrows move between months.
function Calendar({ profile, progress }) {
  const now = new Date();
  const [at, setAt] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const cells = monthGrid(profile, progress, at.y, at.m);
  const count = cells.filter((c) => c?.done).length;
  const move = (d) => setAt(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));
  const isToday = (c) => c.date.toDateString() === now.toDateString();
  return (
    <article className="lift-card">
      <div className="lift-card-head">
        <div>
          <h3>{new Date(at.y, at.m, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>
          <span className="muted small">{count} workout{count === 1 ? '' : 's'}</span>
        </div>
        <div className="cal-nav">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month">‹</button>
          <button type="button" onClick={() => move(1)} aria-label="Next month">›</button>
        </div>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map((d, i) => <span key={i} className="cal-head" aria-hidden="true">{d}</span>)}
        {cells.map((c, i) =>
          c ? (
            <span key={i} className={`cal-day${c.done ? ' done' : ''}${isToday(c) ? ' today' : ''}`} aria-label={`${c.date.toDateString()}${c.done ? ': workout done' : ''}`}>
              {c.day}
            </span>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
    </article>
  );
}

export default Overview;
