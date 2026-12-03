import { useEffect } from 'react';

// Autoplaying video only when it helps: not for people who asked for less motion or are saving data.
export function videoAllowed() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  return true;
}

// Plays a muted loop while it's on screen and pauses it when it isn't (saves battery and data:
// a clip further down the page doesn't download until it's nearly in view).
export function usePlayInView(ref, deps = []) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.5 },
    );
    watch.observe(el);
    return () => watch.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
