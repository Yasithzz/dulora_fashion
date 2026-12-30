import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Empty, ErrorNote, Field, Loading, Totals } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { DISTRICTS, rupees } from '../lib/format.js';
import { useCartRows, useStore } from '../lib/store.jsx';
import { useLoad } from '../lib/useLoad.js';

export default function Checkout() {
  const { user, cart } = useStore();
  const { rows, loading, error, reload, hasProblem, subtotal } = useCartRows();
  const config = useLoad('/config');
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const shipping = Object.fromEntries(new FormData(e.currentTarget));
    setSending(true);
    setFailure(null);
    try {
      await cart.saved();
      const { order } = await api('/orders', {
        method: 'POST',
        body: {
          items: rows.map(({ productId, size, qty }) => ({ productId, size, qty })),
          expectedTotal: subtotal + config.data.deliveryFee,
          shipping,
        },
      });
      navigate(`/orders/${order._id}`, { replace: true, state: { placed: true } });
      cart.emptied();
    } catch (err) {
      setFailure(err);
      setSending(false);
      if (err.status === 409) { reload(); config.reload(); }
    }
  };

  let content;
  if (sending && !rows.length) content = <Loading />;
  else if (!rows.length) content = <Empty title="Your cart is empty"><Link to="/shop" className="link">Go to the shop</Link></Empty>;
  else if (error || config.error) content = <ErrorNote error={error || config.error} retry={() => { reload(); config.reload(); }} />;
  else if (loading || !config.data) content = <Loading />;
  else {
    content = (
      <form onSubmit={submit} className="grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 className="mb-5 text-2xl">Delivery address</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" name="name" autoComplete="name" defaultValue={user.name} required minLength={2} maxLength={80} />
            <Field label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567" required hint="The courier calls this number." />
            <Field label="Address" name="address" autoComplete="street-address" required minLength={5} maxLength={200} className="sm:col-span-2" />
            <Field label="City or town" name="city" autoComplete="address-level2" required minLength={2} maxLength={60} />
            <Field label="District" name="district" as="select" required defaultValue="">
              <option value="" disabled>Choose a district</option>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </Field>
            <Field label="Note for us (optional)" name="note" as="textarea" rows={3} maxLength={300} className="sm:col-span-2" />
          </div>
          <h2 className="mb-3 mt-10 text-2xl">Payment</h2>
          <p className="panel px-5 py-4"><strong className="font-semibold">Cash on delivery.</strong> <span className="text-muted">Pay the courier when your parcel arrives.</span></p>
        </div>
        <aside className="panel p-6">
          <h2 className="mb-4 text-2xl">Your order</h2>
          <ul className="mb-5 space-y-3 border-b border-line pb-5">
            {rows.map((r) => (
              <li key={r.productId + r.size} className="flex justify-between gap-4">
                <span>{r.product?.name || 'Removed product'} <span className="text-muted">{r.size} × {r.qty}</span>
                  {r.problem && <span className="block text-danger">{r.problem}</span>}</span>
                {r.product?.price && <span className="shrink-0">{rupees(r.product.price * r.qty)}</span>}
              </li>
            ))}
          </ul>
          <Totals subtotal={subtotal} deliveryFee={config.data.deliveryFee} />
          <div className="mt-5"><ErrorNote error={failure} /></div>
          {hasProblem ? <Link to="/cart" className="btn mt-5 w-full">Fix your cart</Link>
            : <button className="btn mt-5 w-full" disabled={sending}>{sending ? 'Placing order…' : 'Place order'}</button>}
        </aside>
      </form>
    );
  }
  return (
    <div className="wrap py-10 md:py-14">
      <title>Checkout | Dulora</title>
      <h1 className="mb-8 text-4xl md:text-5xl">Checkout</h1>
      {content}
    </div>
  );
}
