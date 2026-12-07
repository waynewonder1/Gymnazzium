import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMember } from '../context/member';
import { guideSeen } from '../lib/planGuide';
import { markNewsSeen, nextUpdate, tourStep } from '../lib/onboarding';

// "What's new": the next time a member who joined before an update opens their plan, a short
// popup tells them about it, once. Updates live in src/data/whatsNew.js.
function WhatsNew() {
  const { profile } = useMember();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [update, setUpdate] = useState(null);

  // Not on top of the first-visit walkthrough or the tour.
  useEffect(() => {
    if (pathname !== '/plan' || !profile || !guideSeen() || tourStep() !== null) return undefined;
    const next = nextUpdate(profile);
    if (!next) return undefined;
    const id = setTimeout(() => setUpdate(next), 900);
    return () => clearTimeout(id);
  }, [pathname, profile]);

  useEffect(() => {
    if (update && !dialog.current?.open) dialog.current?.showModal();
  }, [update]);

  if (!update) return null;
  const close = (to) => {
    markNewsSeen([update.id]);
    dialog.current?.close();
    setUpdate(null);
    if (to) navigate(to);
  };

  return (
    <dialog ref={dialog} className="feedback-dialog whats-new" aria-labelledby="whats-new-title" onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className="feedback-body">
        <span className="whats-new-icon" aria-hidden="true">{update.icon}</span>
        <span className="section-label">What's new</span>
        <h3 id="whats-new-title">{update.title}</h3>
        <p>{update.text}</p>
        <div className="form-actions">
          <button type="button" className="btn btn-sm" onClick={() => close(update.to)}>{update.cta} →</button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => close()}>Later</button>
        </div>
      </div>
    </dialog>
  );
}

export default WhatsNew;
