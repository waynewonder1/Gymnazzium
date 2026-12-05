import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/member';
import { FEATURES } from '../../lib/features';
import { photosDue } from '../../lib/photos';

const KEY = 'gymnazzium-photo-nudge'; // when the member tapped "Later"
const LATER_DAYS = 3;

// Tapped "Later" in the last few days? (Read once when the card mounts.)
function snoozed() {
  try {
    const at = Date.parse(localStorage.getItem(KEY) ?? '');
    return Number.isFinite(at) && Date.now() - at < LATER_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

// Monthly nudge on the Plan page: after 4 weeks of training since the last progress photos,
// ask for new ones. Premium members only (they're the ones who can add photos).
function PhotoReminder({ profile, progress }) {
  const { isPremium, isAdmin } = useMember();
  const [hidden, setHidden] = useState(snoozed);
  if (!FEATURES.newProgress || !(isPremium || isAdmin) || !progress?.photosAt) return null;
  const due = photosDue(profile, progress.photosAt);
  if (!due) return null;
  if (hidden) return null;

  const snooze = () => {
    try { localStorage.setItem(KEY, new Date().toISOString()); } catch { /* private mode */ }
    setHidden(true);
  };

  return (
    <article className="welcome-back photo-nudge" role="status">
      <div>
        <strong>📸 Time for your monthly photos</strong>
        <p>It's been {due.days} days since your last ones. Same spot, same light, and you'll see what a month of work did.</p>
      </div>
      <div className="welcome-back-actions">
        <Link to="/progress?tab=body#photos" className="btn btn-sm">Take them now</Link>
        <button type="button" className="btn btn-sm btn-ghost" onClick={snooze}>Later</button>
      </div>
    </article>
  );
}

export default PhotoReminder;
