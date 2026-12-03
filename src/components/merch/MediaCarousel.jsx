import { useRef, useState } from 'react';
import InViewVideo from './InViewVideo';

// Swipeable carousel of a piece: an optional short clip first, then the photos
// (scroll-snap, so swiping feels native on phones). Dots show where you are and jump;
// arrows appear on bigger screens. Photos after the first load as they come into view.
function MediaCarousel({ photos, clip, label }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);
  const slides = [...(clip ? [{ ...clip, video: true }] : []), ...photos];

  const go = (i) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(slides.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };
  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="media-carousel" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="media-track" ref={track} onScroll={onScroll} tabIndex={0}>
        {slides.map((s, i) =>
          s.video ? (
            <InViewVideo key={s.src} className="media-slide" src={s.src} poster={s.poster} label={s.alt} />
          ) : (
            <img key={s.src} className="media-slide" src={s.src} alt={s.alt} width="880" height="1100" loading={i === 0 ? 'eager' : 'lazy'} decoding="async" />
          ),
        )}
      </div>
      {slides.length > 1 && (
        <>
          <button type="button" className="media-arrow prev" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous">‹</button>
          <button type="button" className="media-arrow next" onClick={() => go(index + 1)} disabled={index === slides.length - 1} aria-label="Next">›</button>
          <div className="media-dots">
            {slides.map((s, i) => (
              <button type="button" key={s.src} className={`${i === index ? 'active' : ''}${s.video ? ' is-video' : ''}`} onClick={() => go(i)} aria-label={s.video ? 'Video' : `Photo ${clip ? i : i + 1}`} aria-current={i === index} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default MediaCarousel;
