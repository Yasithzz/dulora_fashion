import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ErrorNote, Loading, Picture, Status, Totals } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { dateTime, rupees } from '../lib/format.js';
import { useStore } from '../lib/store.jsx';
import { useLoad } from '../lib/useLoad.js';

export default function OrderPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { notify } = useStore();
  const { data, error, reload } = useLoad(`/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const order = data?.order;

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    try {
      await api(`/orders/${id}/cancel`, { method: 'POST' });
      notify('Your order is cancelled.');
    } catch (err) {
      notify(err.message);
    }
    setBusy(false);
    reload();
  };

  return (
    <div className="wrap py-10 md:py-14">
      <title>{`Order ${order?.orderNo || ''} | Dulora`}</title>
      <ErrorNote error={error} retry={reload} />
      {!order ? !error && <Loading /> : (
        <>
          <h1 className="text-4xl md:text-5xl">{state?.placed && order.status === 'pending' ? 'Thank you. Your order is placed.' : `Order ${order.orderNo}`}</h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
            <span className="font-semibold text-gold-light">{order.orderNo}</span>{dateTime(order.createdAt)}<Status status={order.status} />
          </p>
          <div className="mt-9 grid items-start gap-10 lg:grid-cols-[1fr_360px]">
            <ul className="divide-y divide-line border-y border-line">
              {order.items.map((i) => (
                <li key={i.productId + i.size} className="flex gap-5 py-4">
                  <Picture src={i.image} className="h-28 w-21 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg">{i.name}</h2>
                    <p className="text-muted">{i.size}, quantity: {i.qty}</p>
                  </div>
                  <p>{rupees(i.price * i.qty)}</p>
                </li>
              ))}
            </ul>
            <aside className="panel space-y-6 p-6">
              <Totals subtotal={order.subtotal} deliveryFee={order.deliveryFee} />
              <div className="border-t border-line pt-5">
                <h2 className="mb-2 text-xl">Deliver to</h2>
                <address className="not-italic leading-relaxed text-muted">
                  {order.shipping.name}<br />{order.shipping.address}<br />{order.shipping.city}, {order.shipping.district}<br />{order.shipping.phone}
                </address>
              </div>
              <p className="border-t border-line pt-5">Cash on delivery</p>
              {order.status === 'pending' && <button type="button" className="btn-line w-full" disabled={busy} onClick={cancel}>Cancel order</button>}
            </aside>
          </div>
          <p className="mt-8"><Link to="/account" className="link">All my orders</Link></p>
        </>
      )}
    </div>
  );
}
