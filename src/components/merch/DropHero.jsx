import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { drop, dropOpen, formatPrice } from '../../data/shop';
import { timeLeft } from '../../lib/orders';

const WIDE = '(min-width: 900px)';

// Plays the video only when it helps: not for people who asked for less motion or are saving data.
function videoAllowed() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  return true;
}

// Computers get the landscape cut (you on the right, room blurred behind the words);
// phones get the portrait cut. Follows the window if it's resized across the line.
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia?.(WIDE).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(WIDE);
    if (!mq) return;
    const change = () => setWide(mq.matches);
    mq.addEventListener('change', change);
    return () => mq.removeEventListener('change', change);
  }, []);
  return wide;
}

// The opening of the home page while a drop is open: the pieces being worn, full screen,
// "Drop 01 is here." and a pre-order button. Disappears by itself when pre-orders close.
function DropHero() {
  const video = useRef(null);
  const [play] = useState(videoAllowed);
  const wide = useWide();
  const media = wide && drop.hero?.wide ? drop.hero.wide : drop.hero;

  // Pause the loop when it's scrolled away (saves battery), play again when it's back.
  useEffect(() => {
    const el = video.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const watch = new IntersectionObserver(([entry]) => (entry.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.15 });
    watch.observe(el);
    return () => watch.disconnect();
  }, [media?.video]);

  if (!dropOpen() || !drop.hero) return null;
  const prices = drop.items.map((i) => `${i.name.replace(/^Gymnazzium /, '')} ${formatPrice(i.price)}`);

  return (
    <section className="drop-hero" aria-labelledby="drop-hero-title">
      <div className="drop-hero-media">
        {play ? (
          <video key={media.video} ref={video} src={media.video} poster={media.poster} autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
        ) : (
          <img src={media.poster} alt="" aria-hidden="true" />
        )}
      </div>
      <div className="drop-hero-copy">
        <p className="drop-hero-eyebrow"><span className="wide-only">Gymnazzium · </span>{drop.name} · {drop.orders ? 'Pre-orders open' : 'Coming soon'}</p>
        <h2 id="drop-hero-title" className="drop-hero-title">
          {drop.name}<em>{drop.orders ? 'is here.' : 'is coming.'}</em>
        </h2>
        <p className="drop-hero-sub">The first Gymnazzium compression gear: a long sleeve and a sleeveless top with the big print on the back. {drop.orders ? 'Made only for those who pre-order.' : 'Pre-orders open soon.'}</p>
        {/* Prices show once pre-orders open (not while it's "coming soon"). */}
        {drop.orders && <p className="drop-hero-meta">{prices.join(' · ')} · <span className="nowrap">Closes in {timeLeft(drop.closes)}</span></p>}
        <div className="drop-hero-actions">
          <Link to="/shop" className="drop-hero-btn primary">{drop.orders ? 'Pre-order now' : 'See the drop'}</Link>
          <a href="#home-start" className="drop-hero-btn ghost">Build my free plan</a>
        </div>
      </div>
    </section>
  );
}

export default DropHero;
