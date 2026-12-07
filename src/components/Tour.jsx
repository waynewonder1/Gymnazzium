import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMember } from '../context/member';
import { TOUR_EVENT, markAllNewsSeen, setTourStep, tourStep, tourSteps } from '../lib/onboarding';

// The guided tour for new members: a card at the bottom of the screen that takes them page by
// page (Exercises, Progress, Challenges, Feed) and back to Today. The page's tab glows.
function Tour() {
  const { profile, user, backendEnabled } = useMember();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [step, setStep] = useState(tourStep);
  const steps = tourSteps({ hasAccount: Boolean(backendEnabled && user) });
  const active = profile && Number.isInteger(step) && step < steps.length;
  const s = active ? steps[step] : null;
  const here = s && pathname === s.to;

  useEffect(() => {
    const sync = () => setStep(tourStep());
    window.addEventListener(TOUR_EVENT, sync);
    return () => window.removeEventListener(TOUR_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!s) return undefined;
    document.body.dataset.tour = s.to;
    return () => { delete document.body.dataset.tour; };
  }, [s]);

  if (!s) return null;

  const go = (n) => {
    setTourStep(n);
    setStep(n);
    navigate(steps[n].to);
  };
  const end = (to) => {
    setTourStep(null);
    setStep(null);
    markAllNewsSeen();
    if (to) navigate(to);
  };

  return (
    <aside className="tour-card" role="dialog" aria-live="polite" aria-labelledby="tour-title">
      <div className="tour-top">
        <span className="muted small">{step + 1} of {steps.length}</span>
        {!s.last && <button type="button" className="link-btn" onClick={() => end()}>End tour</button>}
      </div>
      <div className="progress-bar" aria-hidden="true"><div style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      <h3 id="tour-title"><span aria-hidden="true">{s.icon}</span> {s.title}</h3>
      <p>{s.text}</p>
      <div className="form-actions">
        {!here ? (
          <button type="button" className="btn btn-sm" onClick={() => go(step)}>Show me</button>
        ) : s.last ? (
          <>
            <button type="button" className="btn btn-sm" onClick={() => end('/plan#reminders')}>🔔 Turn on reminders</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => end()}>Let's train 💪</button>
          </>
        ) : (
          <>
            {step > 0 && <button type="button" className="btn btn-sm btn-ghost" onClick={() => go(step - 1)}>← Back</button>}
            <button type="button" className="btn btn-sm" onClick={() => go(step + 1)}>Next →</button>
          </>
        )}
      </div>
    </aside>
  );
}

export default Tour;
