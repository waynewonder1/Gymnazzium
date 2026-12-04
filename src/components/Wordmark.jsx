// The Gymnazzium wordmark: clean letters with the two spiky Z's from the metal logo
// (public/brand/zz-spiky.webp, cut from gymnazzium-metal.png) and the red dot.
function Wordmark({ className = '' }) {
  return (
    <span className={`wordmark ${className}`.trim()} role="img" aria-label="Gymnazzium">
      <span aria-hidden="true">GYMNA</span>
      <img className="wordmark-zz" src="/brand/zz-spiky.webp" alt="" width="202" height="549" aria-hidden="true" />
      <span aria-hidden="true">IUM</span>
      <span className="wordmark-dot" aria-hidden="true">.</span>
    </span>
  );
}

export default Wordmark;
