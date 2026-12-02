import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useMember } from '../context/member';
import { supabase } from '../lib/supabase';
import { drop, formatPrice } from '../data/shop';
import AdminNumbers from '../components/admin/AdminNumbers';
import PrintList from '../components/admin/PrintList';
import AddOrder from '../components/admin/AddOrder';
import ShareLinks from '../components/admin/ShareLinks';

const STATUSES = ['new', 'confirmed', 'paid', 'delivered', 'cancelled', 'pending_payment'];
const STATUS_LABEL = { new: 'New', confirmed: 'Confirmed', paid: 'Paid', delivered: 'Delivered', cancelled: 'Cancelled', pending_payment: 'Unpaid (online)' };
// To do: anything still to confirm, print or deliver. Paid online orders land straight in "Paid".
const OPEN = ['new', 'confirmed', 'paid'];
const EARNED = ['paid', 'delivered'];

const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// 0712 345 678 → 254712345678 for WhatsApp links.
function whatsappNumber(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return digits;
}

// The WhatsApp message prefilled for an order. Unpaid online checkouts get a friendly reminder.
function whatsappText(o) {
  if (o.status === 'pending_payment') {
    return `Hi ${o.customer_name}, this is Gymnazzium 👋 Your ${drop.name} pre-order (${o.reference}, ${formatPrice(o.total)}) wasn't paid yet, so it isn't reserved. Want to finish it? You can pay with M-Pesa or card here: ${window.location.origin}/shop`;
  }
  if (o.status === 'new' && o.pay_method !== 'online') {
    const what = (o.items ?? []).map((i) => `${i.qty} × ${i.name.replace(/ \(.*pre-order\)$/, '')}${i.size ? ` (${i.size})` : ''}`).join(', ');
    return `Hi ${o.customer_name}, this is Gymnazzium 👋 Thanks for pre-ordering ${drop.name}! Your order ${o.reference}: ${what}. Total ${formatPrice(o.total)}, delivery to ${o.location}. I'll send you the M-Pesa details now: your piece is locked in once it's paid.`;
  }
  return `Hi ${o.customer_name}, this is Gymnazzium about your order ${o.reference}.`;
}

function Admin() {
  const { backendEnabled, authReady, user, isAdmin } = useMember();
  const [allowed, setAllowed] = useState(null); // null = checking

  // The link is hidden from non-admins; this double-checks with the database.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    supabase.rpc('is_admin').then(({ data }) => !cancelled && setAllowed(data === true));
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!backendEnabled) return <Navigate to="/" replace />;
  if (!authReady) return <section className="page-top"><p className="muted">Loading…</p></section>;
  if (!user) return <Navigate to="/login" replace state={{ next: '/admin' }} />;
  if (allowed === null && !isAdmin) return <section className="page-top"><p className="muted">Checking access…</p></section>;
  if (!allowed && !isAdmin) {
    return (
      <section className="page-top">
        <h1 className="page-title">Staff only.</h1>
        <p className="page-lead">This page is for the Gymnazzium team.</p>
        <Link to="/" className="btn">Back home</Link>
      </section>
    );
  }
  return <Dashboard />;
}

async function fetchDashboard() {
  const [s, o] = await Promise.all([
    supabase.rpc('admin_stats'),
    supabase.from('orders').select('id, reference, customer_name, phone, location, email, items, total, status, pay_method, payment_channel, paid_at, created_at').order('created_at', { ascending: false }),
  ]);
  return { stats: s.data ?? null, orders: o.data ?? [], error: (s.error || o.error)?.message ?? '' };
}

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('open');
  const [saving, setSaving] = useState(null);

  const apply = ({ stats: nextStats, orders: nextOrders, error: nextError }) => {
    setStats(nextStats);
    setOrders(nextOrders);
    setError(nextError);
  };
  const load = useCallback(() => fetchDashboard().then(apply), []);

  useEffect(() => {
    let cancelled = false;
    fetchDashboard().then((result) => !cancelled && apply(result));
    return () => {
      cancelled = true;
    };
  }, []);

  const setStatus = async (order, status) => {
    const previous = order.status;
    setSaving(order.id);
    setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)));
    const { error: updateError } = await supabase.from('orders').update({ status }).eq('id', order.id);
    if (updateError) {
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status: previous } : o)));
      setError(`Couldn't update ${order.reference}: ${updateError.message}`);
    }
    setSaving(null);
  };

  if (!orders) return <section className="page-top"><p className="muted">Loading dashboard…</p></section>;

  const count = (list) => orders.filter((o) => list.includes(o.status)).length;
  const revenue = orders.filter((o) => EARNED.includes(o.status)).reduce((sum, o) => sum + o.total, 0);
  // "All" leaves out unpaid online checkouts (people who opened Paystack and left): they have their own chip.
  const shown = filter === 'all' ? orders.filter((o) => o.status !== 'pending_payment') : filter === 'open' ? orders.filter((o) => OPEN.includes(o.status)) : orders.filter((o) => o.status === filter);

  // Best sellers from every order that wasn't cancelled.
  const sellers = {};
  for (const o of orders.filter((x) => x.status !== 'cancelled')) {
    for (const item of o.items) {
      const k = item.name;
      sellers[k] ??= { name: item.name, qty: 0, revenue: 0 };
      sellers[k].qty += item.qty;
      sellers[k].revenue += item.qty * item.price;
    }
  }
  const topSellers = Object.values(sellers).sort((a, b) => b.qty - a.qty).slice(0, 6);

  const filters = [
    ['open', `To do (${count(OPEN)})`],
    ...STATUSES.map((s) => [s, `${STATUS_LABEL[s]} (${count([s])})`]),
    ['all', `All (${orders.filter((o) => o.status !== 'pending_payment').length})`],
  ];

  return (
    <section className="page-top admin-page">
      <div className="admin-head">
        <div>
          <div className="section-label">Admin</div>
          <h1 className="page-title">Dashboard.</h1>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={load}>Refresh</button>
      </div>
      {error && <p className="banner warn">{error}</p>}

      <div className="stat-grid admin-stats">
        <div className="stat"><span className="stat-label">Members</span><strong className="stat-value">{stats?.members ?? '–'}</strong><span className="stat-note">+{stats?.members_7d ?? 0} this week</span></div>
        <div className="stat"><span className="stat-label">With a plan</span><strong className="stat-value">{stats?.with_plan ?? '–'}</strong><span className="stat-note">{stats?.active_7d ?? 0} active this week</span></div>
        <div className="stat"><span className="stat-label">Orders to handle</span><strong className="stat-value">{count(OPEN)}</strong><span className="stat-note">New or confirmed</span></div>
        <div className="stat"><span className="stat-label">Revenue</span><strong className="stat-value">{formatPrice(revenue)}</strong><span className="stat-note">Paid + delivered</span></div>
      </div>

      <AdminNumbers />

      <h2 className="sub-title">Orders</h2>
      <AddOrder onAdded={load} />
      <PrintList orders={orders} />
      <ShareLinks />
      <div className="chips admin-filters">
        {filters.map(([key, label]) => (
          <button key={key} className={`chip ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="muted">{orders.length === 0 ? 'No orders yet. They appear here as soon as someone checks out.' : 'Nothing here.'}</p>
      ) : (
        <div className="admin-orders">
          {shown.map((o) => (
            <article className={`admin-order status-border-${o.status}`} key={o.id}>
              <div className="admin-order-head">
                <div>
                  <strong>{o.reference}</strong>
                  <span className="muted small">{fmtDateTime(o.created_at)}</span>
                </div>
                <select value={o.status} disabled={saving === o.id} onChange={(e) => setStatus(o, e.target.value)} aria-label={`Status of ${o.reference}`}>
                  {STATUSES.map((s) => <option key={s} value={s} disabled={s === 'pending_payment'}>{STATUS_LABEL[s]}</option>)}
                </select>
              </div>
              <div className="admin-customer">
                <span>{o.customer_name}</span>
                <span className="muted">{o.location}</span>
                {o.pay_method === 'online' && (
                  <span className={`admin-paid ${o.paid_at ? 'yes' : 'no'}`}>
                    {o.paid_at ? `✓ Paid online${o.payment_channel === 'mobile_money' ? ' · M-Pesa' : o.payment_channel === 'card' ? ' · card' : ''}` : 'Online checkout not completed'}
                  </span>
                )}
                {o.email && <span className="muted small admin-email">{o.email}</span>}
                <span className="admin-contact">
                  <a href={`tel:${o.phone.replace(/\s/g, '')}`}>{o.phone}</a>
                  <a href={`https://wa.me/${whatsappNumber(o.phone)}?text=${encodeURIComponent(whatsappText(o))}`} target="_blank" rel="noopener noreferrer">{o.status === 'pending_payment' ? 'Remind on WhatsApp' : 'WhatsApp'}</a>
                </span>
              </div>
              <ul className="admin-items">
                {o.items.map((i, k) => (
                  <li key={k}><span>{i.qty} × {i.name}{i.size ? ` (${i.size})` : ''}</span><span className="muted">{formatPrice(i.qty * i.price)}</span></li>
                ))}
              </ul>
              <div className="admin-total"><span>Total</span><strong>{formatPrice(o.total)}</strong></div>
            </article>
          ))}
        </div>
      )}

      <div className="grid grid-2 admin-lower">
        <div className="card flat">
          <h3>Best sellers</h3>
          {topSellers.length === 0 ? (
            <p className="muted small">No sales yet.</p>
          ) : (
            <table className="admin-table">
              <thead><tr><th scope="col">Product</th><th scope="col">Sold</th><th scope="col">Revenue</th></tr></thead>
              <tbody>{topSellers.map((p) => <tr key={p.name}><td>{p.name}</td><td>{p.qty}</td><td>{formatPrice(p.revenue)}</td></tr>)}</tbody>
            </table>
          )}
        </div>
        <div className="card flat">
          <h3>Members</h3>
          <p className="muted small">
            {Object.entries(stats?.paths ?? {}).map(([path, n]) => `${path}: ${n}`).join(' · ') || 'No plans yet.'}
            {' · '}{stats?.push_devices ?? 0} devices with reminders on
          </p>
          <table className="admin-table">
            <thead><tr><th scope="col">Recent sign-ups</th><th scope="col">Joined</th><th scope="col">Plan</th></tr></thead>
            <tbody>
              {(stats?.recent ?? []).map((m) => (
                <tr key={m.email}><td className="admin-email">{m.email}</td><td>{fmtDate(m.created_at)}</td><td>{m.has_plan ? m.path : <span className="muted">None yet</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <FeedbackInbox />
      <LeaderboardMembers />
    </section>
  );
}

const FACES = { 1: '😞', 2: '😕', 3: '😐', 4: '🙂', 5: '🤩' };

// Messages from the "Feedback" button, newest first.
function FeedbackInbox() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () =>
      supabase
        .from('feedback')
        .select('id, rating, message, contact, page, user_id, created_at, reply, replied_at, reply_seen_at')
        .order('created_at', { ascending: false })
        .limit(200)
        .then(({ data, error: e }) => {
          setItems(data ?? []);
          setError(e?.message ?? '');
        }),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    if (!window.confirm('Delete this feedback?')) return;
    const { error: e } = await supabase.from('feedback').delete().eq('id', id);
    if (e) return setError(e.message);
    load();
  };

  const rated = (items ?? []).filter((f) => f.rating);
  const average = rated.length ? (rated.reduce((s, f) => s + f.rating, 0) / rated.length).toFixed(1) : null;

  return (
    <div className="card flat admin-lower">
      <div className="admin-head">
        <h3>Feedback</h3>
        <span className="muted small">
          {items ? `${items.length} message${items.length === 1 ? '' : 's'}` : ''}
          {average ? ` · average ${average} / 5` : ''}
        </span>
      </div>
      {error && <p className="form-error small">{error}</p>}
      {items === null ? (
        <p className="muted small">Loading…</p>
      ) : items.length === 0 ? (
        <p className="muted small">No feedback yet. It appears here when someone uses the 💬 Feedback button.</p>
      ) : (
        <ul className="feedback-list">
          {items.map((f) => (
            <li key={f.id}>
              <div className="feedback-meta">
                <span>{f.rating ? `${FACES[f.rating]} ${f.rating}/5` : 'No rating'}</span>
                <span className="muted small">
                  {fmtDateTime(f.created_at)} · {f.user_id ? 'member' : 'visitor'}{f.page ? ` · on ${f.page}` : ''}
                </span>
              </div>
              <p>{f.message}</p>
              <div className="feedback-meta">
                <span className="muted small admin-email">{f.contact ? `Contact: ${f.contact}` : 'No contact left'}</span>
                <button type="button" className="link-btn" onClick={() => remove(f.id)}>Delete</button>
              </div>
              <FeedbackReply item={f} onSaved={load} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Your reply to one message. Members who were logged in see it in the app (TeamReply.jsx);
// visitors can't be reached in the app, so their contact is shown instead.
function FeedbackReply({ item, onSaved }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(item.reply ?? '');
  const [state, setState] = useState({ busy: false, error: '' });

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setState({ busy: true, error: '' });
    const { error: err } = await supabase.from('feedback').update({ reply: text.trim().slice(0, 1000), replied_at: new Date().toISOString() }).eq('id', item.id);
    if (err) return setState({ busy: false, error: err.message });
    setState({ busy: false, error: '' });
    setOpen(false);
    onSaved();
  };

  if (!item.user_id) {
    return <p className="muted small feedback-reply-note">Sent while not logged in, so a reply can't reach them in the app.{item.contact ? ` Reply by email or DM: ${item.contact}` : ''}</p>;
  }
  return (
    <div className="feedback-reply">
      {item.reply && !open && (
        <p className="small">
          <strong>Your reply</strong> ({fmtDateTime(item.replied_at)}, {item.reply_seen_at ? 'seen ✓' : 'not seen yet'}): {item.reply}
        </p>
      )}
      {open ? (
        <form onSubmit={send} className="feedback-reply-form">
          <textarea rows="3" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your reply. They'll see it in the app next time they open it." autoFocus />
          <div className="form-actions">
            <button className="btn btn-sm" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send reply'}</button>
            <button type="button" className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
          </div>
          {state.error && <p className="form-error small">{state.error}</p>}
        </form>
      ) : (
        <button type="button" className="link-btn" onClick={() => setOpen(true)}>{item.reply ? 'Edit reply' : 'Reply'}</button>
      )}
    </div>
  );
}

// Everyone on the leaderboard, with a Remove button (e.g. for a rude display name).
// Removing only takes them off the board; their account and progress are untouched, and they can rejoin.
function LeaderboardMembers() {
  const [members, setMembers] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () =>
      supabase
        .from('leaderboard_members')
        .select('user_id, display_name, joined_at')
        .order('joined_at', { ascending: false })
        .then(({ data, error: e }) => {
          setMembers(data ?? []);
          setError(e?.message ?? '');
        }),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (m) => {
    if (!window.confirm(`Remove "${m.display_name}" from the leaderboard? Their account and progress stay; they can rejoin with a different name.`)) return;
    const { error: e } = await supabase.from('leaderboard_members').delete().eq('user_id', m.user_id);
    if (e) return setError(e.message);
    load();
  };

  return (
    <div className="card flat admin-lower">
      <h3>Leaderboard</h3>
      <p className="muted small">Members who joined the leaderboard and the name others see.</p>
      {error && <p className="form-error small">{error}</p>}
      {members === null ? (
        <p className="muted small">Loading…</p>
      ) : members.length === 0 ? (
        <p className="muted small">Nobody has joined yet.</p>
      ) : (
        <table className="admin-table">
          <thead><tr><th scope="col">Display name</th><th scope="col">Joined</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.user_id}>
                <td>{m.display_name}</td>
                <td>{fmtDate(m.joined_at)}</td>
                <td><button type="button" className="link-btn" onClick={() => remove(m)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Admin;
