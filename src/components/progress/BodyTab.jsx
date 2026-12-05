import { useState } from 'react';
import { useMember } from '../../context/member';
import { bodyWeightPoints, weightSeries, withWeight } from '../../lib/progressStats';
import LiftChart from '../LiftChart';
import ProgressPhotos from './ProgressPhotos';

const shortDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

// Body weight over time, and private progress photos.
function BodyTab({ profile, progress }) {
  return (
    <div className="progress-panel">
      <WeightLog profile={profile} progress={progress} />
      <ProgressPhotos />
    </div>
  );
}

function WeightLog({ profile, progress }) {
  const { saveProgress } = useMember();
  const series = weightSeries(progress);
  const points = bodyWeightPoints(profile, progress);
  const latest = series.at(-1);
  const [kg, setKg] = useState(latest?.kg ?? profile.weight ?? '');
  const [saved, setSaved] = useState(false);
  const first = points[0]?.kg;
  const change = latest && first && points.length > 1 ? Math.round((latest.kg - first) * 10) / 10 : null;

  const save = (e) => {
    e.preventDefault();
    const value = Number(kg);
    if (!(value >= 30 && value <= 300)) return;
    saveProgress(withWeight(progress, value));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <article className="lift-card">
      <div className="lift-card-head">
        <div>
          <h3>Body weight</h3>
          <span className="muted small">{series.length ? `${series.length} weigh-in${series.length === 1 ? '' : 's'} · last ${shortDate(latest.date)}` : 'Weigh in once a week, same time of day'}</span>
        </div>
        {change !== null && (
          <span className={`lift-change ${change < 0 ? 'up' : change > 0 ? 'down' : ''}`}>{change > 0 ? '+' : ''}{change} kg</span>
        )}
      </div>
      {points.length > 1 ? (
        <LiftChart points={points.map((w) => ({ x: w.date, y: w.kg, label: w.start ? `${w.kg} kg (start)` : `${w.kg} kg` }))} unit="kg" />
      ) : (
        <p className="weight-empty muted small">📈 Your graph starts with your first weigh-in{points[0] ? `, from your starting ${points[0].kg} kg` : ''}.</p>
      )}
      <form className="weigh-in" onSubmit={save}>
        <label>
          Today's weight (kg)
          <input type="number" inputMode="decimal" min="30" max="300" step="0.1" required value={kg} onChange={(e) => setKg(e.target.value)} />
        </label>
        <button className="btn btn-sm">{saved ? 'Saved ✓' : 'Save'}</button>
      </form>
      <p className="muted small">Weight goes up and down by 1–2 kg day to day (water, food). Watch the line over weeks, not days.</p>
    </article>
  );
}

export default BodyTab;
