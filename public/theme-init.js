// Loaded (blocking) from index.html. A separate file, not inline, so the Content-Security-Policy
// can forbid inline scripts. The service worker keeps it cache-first (CORE), so if this file changes,
// give it a new name (theme-init-2.js) in index.html and public/sw.js.
// Apply the saved appearance before the page draws (no flash). Same rules as src/lib/theme.js:
// no saved mode = match the phone; no saved colour = red.
(function () {
  var mode = null, accent = null;
  try {
    mode = localStorage.getItem('gymnazzium-theme');
    accent = localStorage.getItem('gymnazzium-accent');
  } catch (e) {}
  var light = mode === 'light' || (mode !== 'dark' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
  if (light) {
    document.documentElement.dataset.theme = 'light';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', '#F6F7F9');
  }
  if (/^(blue|green|purple|pink|gold)$/.test(accent || '')) document.documentElement.dataset.accent = accent;
  try {
    if (localStorage.getItem('gymnazzium-text') === 'large') document.documentElement.dataset.text = 'large';
  } catch (e) {}
})();
