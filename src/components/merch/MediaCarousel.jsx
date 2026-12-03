import { useRef, useState } from 'react';

// Swipeable photo carousel (scroll-snap, so swiping feels native on phones).
// Dots show where you are and jump to a photo; arrows appear on bigger screens.
// Only the first photo loads straight away; the rest load as they come into view.
function MediaCarousel({ photos, label }) {
  const track = useRef(null);
  const [index, setIndex] = useState(0);

  const go = (i) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(photos.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };
  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="media-carousel" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="media-track" ref={track} onScroll={onScroll} tabIndex={0}>
        {photos.map((p, i) => (
          <img key={p.src} src={p.src} alt={p.alt} width="880" height="1100" loading={i === 0 ? 'eager' : 'lazy'} decoding="async" aria-label={`${i + 1} of ${photos.length}`} />
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button type="button" className="media-arrow prev" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous photo">‹</button>
          <button type="button" className="media-arrow next" onClick={() => go(index + 1)} disabled={index === photos.length - 1} aria-label="Next photo">›</button>
          <div className="media-dots">
            {photos.map((p, i) => (
              <button type="button" key={p.src} className={i === index ? 'active' : ''} onClick={() => go(i)} aria-label={`Photo ${i + 1}`} aria-current={i === index} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default MediaCarousel;
