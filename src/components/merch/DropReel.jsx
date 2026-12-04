import { Link } from 'react-router-dom';
import { drop, dropOpen } from '../../data/shop';
import InViewVideo from './InViewVideo';

// "Drop 01 in motion": a swipeable row of short vertical clips of the pieces being worn.
// Each one links to its piece on the shop.
function DropReel({ heading = true }) {
  if (!dropOpen() || !drop.reel?.length) return null;
  return (
    <div className="drop-reel">
      {heading && (
        <div className="drop-reel-head">
          <span className="section-label">{drop.name} in motion</span>
          <Link to="/shop" className="drop-reel-all">{drop.orders ? 'Pre-order →' : 'See the drop →'}</Link>
        </div>
      )}
      <div className="drop-reel-track">
        {drop.reel.map((c) => (
          <Link key={c.src} to={`/shop?item=${c.item}`} className="drop-reel-card">
            <InViewVideo src={c.src} poster={c.poster} label={c.label} />
            <span className="drop-reel-label">{c.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default DropReel;
