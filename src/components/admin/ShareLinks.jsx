import { useState } from 'react';
import { drop, formatPrice } from '../../data/shop';
import { itemLink } from '../../lib/orders';

// Links for social media: one for the whole drop, one per piece (opens the shop at that piece).
function ShareLinks() {
  const [copied, setCopied] = useState('');
  const origin = window.location.origin;
  const links = [
    { key: 'all', label: `All of ${drop.name}`, url: `${origin}/shop` },
    ...drop.items.map((i) => ({ key: i.id, label: `${i.name.replace(/^Gymnazzium /, '')} · ${formatPrice(i.price)}`, url: itemLink(origin, i) })),
  ];
  const copy = async (l) => {
    try {
      await navigator.clipboard.writeText(l.url);
      setCopied(l.key);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      window.prompt('Copy this link:', l.url);
    }
  };
  return (
    <div className="card flat share-links">
      <h3>Links for your posts</h3>
      <p className="muted small">Put the first one in your bio. In a post about one piece, use its own link: it opens the shop right at that piece.</p>
      <ul>
        {links.map((l) => (
          <li key={l.key}>
            <span><strong>{l.label}</strong><span className="muted small share-url">{l.url.replace(/^https?:\/\//, '')}</span></span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => copy(l)}>{copied === l.key ? '✓ Copied' : 'Copy'}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ShareLinks;
