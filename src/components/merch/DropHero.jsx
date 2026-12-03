import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { drop, dropOpen, formatPrice } from '../../data/shop';
import { timeLeft } from '../../lib/orders';

// Plays the video only when it helps: not for people who asked for less motion or are saving data.
function videoAllowed() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  return true;
}

// The opening of the home page while a drop is open: a muted loop of the pieces being worn,
// "DROP 01" and a pre-order button. Disappears by itself when pre-orders close.
function DropHero() {
  const video = useRef(null);
  const [play] = useState(videoAllowed);

  // Pause the loop when it's scrolled away (saves battery), play again when it's back.
  useEffect(() => {
    const el = video.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const watch = new IntersectionObserver(([entry]) => (entry.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.15 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  if (!dropOpen() || !drop.hero) return null;
  const prices = drop.items.map((i) => `${i.name.replace(/^Gymnazzium /, '')} ${formatPrice(i.price)}`);

  return (
    <section className="drop-hero" aria-labelledby="drop-hero-title">
      <div className="drop-hero-media">
        {play ? (
          <video ref={video} src={drop.hero.video} poster={drop.hero.poster} autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
        ) : (
          <img src={drop.hero.poster} alt="" aria-hidden="true" />
        )}
      </div>
      <div className="drop-hero-copy">
        <span className="drop-badge">🔥 Pre-orders open · closes in {timeLeft(drop.closes)}</span>
        <h2 id="drop-hero-title" className="drop-hero-title">
          <span>Drop</span> <em>01</em>
        </h2>
        <p className="drop-hero-sub">{drop.title} The first Gymnazzium compression gear, made only for those who pre-order.</p>
        <p className="drop-hero-prices">{prices.join(' · ')}</p>
        <div className="drop-hero-actions">
          <Link to="/shop" className="cta">Pre-order now →</Link>
          <a href="#home-start" className="drop-hero-skip">Or build your free training plan ↓</a>
        </div>
      </div>
    </section>
  );
}

export default DropHero;
