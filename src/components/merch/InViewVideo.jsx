import { useRef, useState } from 'react';
import { usePlayInView, videoAllowed } from '../../lib/media';

// A short muted merch clip that plays while it's on screen. A still picture instead for
// people who asked for less motion or are saving data.
function InViewVideo({ src, poster, className = '', label }) {
  const ref = useRef(null);
  const [play] = useState(videoAllowed);
  usePlayInView(ref, [play, src]);
  if (!play) return <img className={className} src={poster} alt={label ?? ''} loading="lazy" decoding="async" />;
  return <video ref={ref} className={className} src={src} poster={poster} muted loop playsInline preload="none" aria-label={label} />;
}

export default InViewVideo;
