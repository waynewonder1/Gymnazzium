import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/member';
import { POSES, compareFor, deletePhotos, listPhotos, uploadPhoto } from '../../lib/photos';
import { toISO } from '../../lib/plan';

const niceDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Private progress photos: front, side and back, once a week. Saved to the member's own account
// folder; nobody else can see them. "Then vs now" puts the first and latest of a pose side by side.
function ProgressPhotos() {
  const { user, backendEnabled } = useMember();
  const [photos, setPhotos] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pose, setPose] = useState('front');
  const [comparePose, setComparePose] = useState('front');
  const [open, setOpen] = useState(null);
  const input = useRef(null);
  const userId = user?.id;

  // Reload after adding or deleting: bump `version`.
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    if (!userId) return undefined;
    let gone = false;
    listPhotos(userId)
      .then((list) => { if (!gone) { setPhotos(list); setError(''); } })
      .catch((e) => { if (!gone) { setPhotos([]); setError(`Couldn't load your photos: ${e.message}`); } });
    return () => { gone = true; };
  }, [userId, version]);

  if (!backendEnabled || !user) {
    return (
      <article className="lift-card photos-card" id="photos">
        <div className="lift-card-head"><div><h3>Progress photos 📸</h3><span className="muted small">Private: only you can see them</span></div></div>
        <p>The mirror lies; photos don't. Take a front, side and back photo once a week and watch the change. Photos are saved privately to your account, so you need a free account to keep them.</p>
        <Link to="/login" state={{ next: '/progress?tab=body' }} className="btn btn-sm">Create a free account</Link>
      </article>
    );
  }

  const add = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      await uploadPhoto(userId, file, pose, toISO(new Date()));
      load();
    } catch (err) {
      setError(`Couldn't save that photo: ${err.message}`);
    }
    setBusy(false);
  };

  const remove = async (photo) => {
    if (!window.confirm('Delete this photo? This cannot be undone.')) return;
    setOpen(null);
    try {
      await deletePhotos([photo.path]);
      load();
    } catch (err) {
      setError(`Couldn't delete it: ${err.message}`);
    }
  };

  const compare = photos ? compareFor(photos, comparePose) : null;
  const byDate = (photos ?? []).reduce((acc, p) => ({ ...acc, [p.date]: [...(acc[p.date] ?? []), p] }), {});

  return (
    <article className="lift-card photos-card" id="photos">
      <div className="lift-card-head"><div><h3>Progress photos 📸</h3><span className="muted small">Private: only you can see them</span></div></div>

      <div className="photo-add">
        <div className="chips" role="radiogroup" aria-label="Pose">
          {POSES.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={pose === p.id} className={`chip${pose === p.id ? ' active' : ''}`} onClick={() => setPose(p.id)}>{p.label}</button>
          ))}
        </div>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Saving…' : `Add a ${pose} photo`}</button>
        <input ref={input} type="file" accept="image/*" hidden onChange={add} />
      </div>
      <p className="muted small">Same spot, same light, same time of day each week. Photos are made smaller and their hidden details (like location) are removed before saving.</p>
      {error && <p className="banner warn">{error}</p>}

      {photos === null ? (
        <p className="muted">Loading your photos…</p>
      ) : photos.length === 0 ? null : (
        <>
          <div className="photo-compare">
            <div className="photo-compare-head">
              <strong>Then vs now</strong>
              <div className="chips">
                {POSES.map((p) => (
                  <button key={p.id} type="button" className={`chip${comparePose === p.id ? ' active' : ''}`} aria-pressed={comparePose === p.id} onClick={() => setComparePose(p.id)}>{p.label}</button>
                ))}
              </div>
            </div>
            {compare ? (
              <>
                <div className="photo-compare-pair">
                  <figure><img src={compare.then.url} alt={`${comparePose} photo, ${niceDate(compare.then.date)}`} /><figcaption>{niceDate(compare.then.date)}</figcaption></figure>
                  <figure><img src={compare.now.url} alt={`${comparePose} photo, ${niceDate(compare.now.date)}`} /><figcaption>{niceDate(compare.now.date)}</figcaption></figure>
                </div>
                <p className="muted small">{compare.days} day{compare.days === 1 ? '' : 's'} apart.</p>
              </>
            ) : (
              <p className="muted small">Add a second {comparePose} photo on another day to see the change side by side.</p>
            )}
          </div>

          <div className="photo-days">
            {Object.entries(byDate).map(([date, list]) => (
              <div key={date} className="photo-day">
                <span className="muted small">{niceDate(date)}</span>
                <div className="photo-row">
                  {list.map((p) => (
                    <button key={p.path} type="button" className="photo-thumb" onClick={() => setOpen(p)} aria-label={`Open ${p.pose} photo from ${niceDate(p.date)}`}>
                      <img src={p.url} alt="" loading="lazy" />
                      <span>{p.pose}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {open && (
        <div className="photo-viewer" role="dialog" aria-modal="true" aria-label={`${open.pose} photo, ${niceDate(open.date)}`} onClick={() => setOpen(null)}>
          <div className="photo-viewer-body" onClick={(e) => e.stopPropagation()}>
            <img src={open.url} alt={`${open.pose} photo, ${niceDate(open.date)}`} />
            <div className="photo-viewer-bar">
              <span>{open.pose} · {niceDate(open.date)}</span>
              <button type="button" className="btn btn-sm btn-ghost danger" onClick={() => remove(open)}>Delete</button>
              <button type="button" className="btn btn-sm" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default ProgressPhotos;
