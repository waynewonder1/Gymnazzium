import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMember } from '../../context/member';
import { POSES, VIDEO_MAX_SECONDS, compareFor, deletePhotos, listPhotos, photosDue, uploadPhoto, uploadVideo } from '../../lib/photos';
import { toISO } from '../../lib/plan';
import { PREMIUM_OPEN } from '../../lib/premium';
import BodyCheck from './BodyCheck';

const niceDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Private progress photos (front, side, back) and short videos. Saved to the member's own account
// folder; nobody else can see them. "Then vs now" puts the first and latest of a pose side by side.
// Adding new ones is Premium; anything already saved can always be seen and deleted.
function ProgressPhotos() {
  const { user, backendEnabled, isPremium, isAdmin, profile, progress, saveProgress } = useMember();
  const canAdd = isPremium || isAdmin;
  // Until Premium opens, members see nothing about photos (it's a Premium feature); admins see it all.
  const shown = PREMIUM_OPEN || isAdmin;
  const [photos, setPhotos] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pose, setPose] = useState('front');
  const [comparePose, setComparePose] = useState('front');
  const [open, setOpen] = useState(null);
  const input = useRef(null);
  const videoInput = useRef(null);
  const userId = user?.id;

  // Reload after adding or deleting: bump `version`.
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    if (!userId || !shown) return undefined;
    let gone = false;
    listPhotos(userId)
      .then((list) => { if (!gone) { setPhotos(list); setError(''); } })
      .catch((e) => { if (!gone) { setPhotos([]); setError(`Couldn't load your photos: ${e.message}`); } });
    return () => { gone = true; };
  }, [userId, version, shown]);

  if (!shown) return null;
  if (!backendEnabled || !user) {
    return (
      <article className="lift-card photos-card" id="photos">
        <div className="lift-card-head"><div><h3>Progress photos 📸</h3><span className="muted small">Private: only you can see them</span></div></div>
        <p>The mirror lies; photos don't. Take a front, side and back photo (or a short video) every month and watch the change. Photos are saved privately to your account, so you need a free account to keep them.</p>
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
      saved();
    } catch (err) {
      setError(`Couldn't save that photo: ${err.message}`);
    }
    setBusy(false);
  };

  const addVideo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      await uploadVideo(userId, file, toISO(new Date()));
      saved();
    } catch (err) {
      setError(`Couldn't save that video: ${err.message}`);
    }
    setBusy(false);
  };

  // Remember the date (for the monthly reminder on the Plan page) and reload the list.
  function saved() {
    saveProgress({ ...progress, photosAt: toISO(new Date()) });
    load();
  }

  const remove = async (photo) => {
    if (!window.confirm(`Delete this ${photo.video ? 'video' : 'photo'}? This cannot be undone.`)) return;
    setOpen(null);
    try {
      await deletePhotos([photo.path]);
      load();
    } catch (err) {
      setError(`Couldn't delete it: ${err.message}`);
    }
  };

  const pictures = (photos ?? []).filter((p) => !p.video);
  const videos = (photos ?? []).filter((p) => p.video);
  const compare = photos ? compareFor(pictures, comparePose) : null;
  const due = photos && canAdd ? photosDue(profile, photos[0]?.date) : null;
  const byDate = pictures.reduce((acc, p) => ({ ...acc, [p.date]: [...(acc[p.date] ?? []), p] }), {});

  return (
    <>
    <article className="lift-card photos-card" id="photos">
      <div className="lift-card-head"><div><h3>Progress photos 📸</h3><span className="muted small">Private: only you can see them</span></div></div>

      {canAdd ? (
        <>
          {due && (
            <p className="banner photo-due">
              {due.kind === 'first'
                ? '📸 Take your starting photos today. In a month you\'ll be glad you did.'
                : `📸 It's been ${due.days} days since your last photos. Time for new ones to see your month of work.`}
            </p>
          )}
          <div className="photo-add">
            <div className="chips" role="radiogroup" aria-label="Pose">
              {POSES.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={pose === p.id} className={`chip${pose === p.id ? ' active' : ''}`} onClick={() => setPose(p.id)}>{p.label}</button>
              ))}
            </div>
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Saving…' : `Add a ${pose} photo`}</button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => videoInput.current?.click()}>🎥 Add a video</button>
            <input ref={input} type="file" accept="image/*" hidden onChange={add} />
            <input ref={videoInput} type="file" accept="video/mp4,video/quicktime,video/webm" hidden onChange={addVideo} />
          </div>
          <p className="muted small">Same spot, same light, same time of day, once a month. Photos are made smaller and their hidden details (like location) are removed. Videos: up to {VIDEO_MAX_SECONDS} seconds, a slow turn on the spot.</p>
        </>
      ) : (
        <div className="premium-lock">
          <span className="premium-badge">Premium</span>
          <p>Save private progress photos and videos, get a reminder every month, and see <strong>then vs now</strong> side by side.</p>
          {PREMIUM_OPEN ? <Link to="/premium" className="btn btn-sm">See Premium</Link> : <p className="muted small">Premium is coming soon.</p>}
        </div>
      )}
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

          {videos.length > 0 && (
            <div className="photo-day">
              <strong>Videos</strong>
              <div className="photo-row">
                {videos.map((p) => (
                  <button key={p.path} type="button" className="photo-thumb video-thumb" onClick={() => setOpen(p)} aria-label={`Open video from ${niceDate(p.date)}`}>
                    <video src={`${p.url}#t=0.1`} preload="metadata" muted playsInline />
                    <span>▶ {niceDate(p.date)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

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
        <div className="photo-viewer" role="dialog" aria-modal="true" aria-label={`${open.video ? 'Video' : `${open.pose} photo`}, ${niceDate(open.date)}`} onClick={() => setOpen(null)}>
          <div className="photo-viewer-body" onClick={(e) => e.stopPropagation()}>
            {open.video ? (
              <video src={open.url} controls autoPlay playsInline />
            ) : (
              <img src={open.url} alt={`${open.pose} photo, ${niceDate(open.date)}`} />
            )}
            <div className="photo-viewer-bar">
              <span>{open.pose} · {niceDate(open.date)}</span>
              <button type="button" className="btn btn-sm btn-ghost danger" onClick={() => remove(open)}>Delete</button>
              <button type="button" className="btn btn-sm" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </article>
    {photos && <BodyCheck photos={photos} />}
    </>
  );
}

export default ProgressPhotos;
