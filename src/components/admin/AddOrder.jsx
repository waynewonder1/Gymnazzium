import { useState } from 'react';
import { drop, formatPrice } from '../../data/shop';
import { supabase } from '../../lib/supabase';
import { contactError, makeReference, priceDropOrder } from '../../lib/orders';

const emptyLine = () => ({ id: drop.items[0].id, size: '', qty: 1 });
const emptyForm = () => ({ name: '', phone: '', location: '', paid: false });

// For orders that come in by DM or WhatsApp: the team types them in here, so every order
// (website or not) lands in the same list and the same print list. Priced from the drop list.
function AddOrder({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState([emptyLine()]);
  const [form, setForm] = useState(emptyForm);
  const [state, setState] = useState({ busy: false, error: '', added: null });

  const priced = priceDropOrder(drop, lines);
  const setLine = (k, change) => setLines(lines.map((l, i) => (i === k ? { ...l, ...change } : l)));
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const location = form.location.trim() || 'To confirm';
    const problem = priced.error ?? contactError({ ...form, location });
    if (problem) return setState({ busy: false, error: problem, added: null });
    setState({ busy: true, error: '', added: null });
    const reference = makeReference();
    // Saved as a reservation first (the same database rule the website uses), then marked paid if the money is in.
    const { error } = await supabase.from('orders').insert({ reference, customer_name: form.name.trim(), phone: form.phone.trim(), location, items: priced.lines, total: priced.total });
    if (error) return setState({ busy: false, error: `Couldn't save: ${error.message}`, added: null });
    let warning = '';
    if (form.paid) {
      const { error: paidError } = await supabase.from('orders').update({ status: 'paid' }).eq('reference', reference);
      if (paidError) warning = `Saved ${reference}, but couldn't mark it paid (${paidError.message}). Change its status below.`;
    }
    setState({ busy: false, error: warning, added: { reference, paid: form.paid && !warning, total: priced.total, name: form.name.trim() } });
    setLines([emptyLine()]);
    setForm(emptyForm());
    onAdded?.();
  };

  if (!open) {
    return (
      <button type="button" className="btn btn-sm add-order-open" onClick={() => setOpen(true)}>
        + Add an order (from a DM or WhatsApp)
      </button>
    );
  }

  return (
    <form className="card flat add-order" onSubmit={save} noValidate>
      <div className="admin-head">
        <h3>Add an order</h3>
        <button type="button" className="link-btn small" onClick={() => setOpen(false)}>Close</button>
      </div>
      <p className="muted small">For people who ordered in your DMs or on WhatsApp. It goes into the orders and the print list like a website order.</p>

      {state.added && (
        <p className="banner" role="status">
          ✓ Saved <strong>{state.added.reference}</strong> for {state.added.name} · {formatPrice(state.added.total)} · {state.added.paid ? 'marked paid' : 'reserved, not paid yet'}. Send them the code so they can quote it.
        </p>
      )}

      <div className="add-order-lines">
        {lines.map((l, k) => {
          const item = drop.items.find((i) => i.id === l.id);
          return (
            <div className="add-order-line" key={k}>
              <label>Piece
                <select value={l.id} onChange={(e) => setLine(k, { id: e.target.value, size: '' })}>
                  {drop.items.map((i) => <option key={i.id} value={i.id}>{i.name.replace(/^Gymnazzium /, '')} · {formatPrice(i.price)}</option>)}
                </select>
              </label>
              <label>Size
                <select value={l.size} onChange={(e) => setLine(k, { size: e.target.value })}>
                  <option value="">Choose</option>
                  {item.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label>How many
                <input type="number" min="1" max="10" inputMode="numeric" value={l.qty} onChange={(e) => setLine(k, { qty: Number(e.target.value) })} />
              </label>
              {lines.length > 1 && (
                <button type="button" className="icon-btn" onClick={() => setLines(lines.filter((_, i) => i !== k))} aria-label="Remove this piece">✕</button>
              )}
            </div>
          );
        })}
        {lines.length < 10 && (
          <button type="button" className="link-btn small" onClick={() => setLines([...lines, emptyLine()])}>+ Another piece</button>
        )}
      </div>

      <div className="field-grid">
        <label>Name<input maxLength={120} value={form.name} onChange={update('name')} placeholder="e.g. Brian" /></label>
        <label>Phone (WhatsApp)<input type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={update('phone')} placeholder="07XX XXX XXX" /></label>
        <label>Delivery location<input maxLength={200} value={form.location} onChange={update('location')} placeholder="Leave empty if not known yet" /></label>
      </div>

      <label className="add-order-paid">
        <input type="checkbox" checked={form.paid} onChange={update('paid')} />
        They've already paid (M-Pesa received)
      </label>

      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <div className="drop-submit">
        <strong>{priced.total ? formatPrice(priced.total) : 'Choose a size'}</strong>
        <button className="btn" disabled={state.busy}>{state.busy ? 'Saving…' : form.paid ? 'Save as paid' : 'Save as reserved'}</button>
      </div>
    </form>
  );
}

export default AddOrder;
