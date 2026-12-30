import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Empty, ErrorNote, Loading, Pager, Status } from '../../components/ui.jsx';
import { api } from '../../lib/api.js';
import { STATUS_LABEL, dateTime, rupees } from '../../lib/format.js';
import { useStore } from '../../lib/store.jsx';
import { useLoad } from '../../lib/useLoad.js';

const ACTION = { confirmed: 'Confirm order', shipped: 'Mark as shipped', delivered: 'Mark as delivered', cancelled: 'Cancel order' };

function OrderCard({ order, next, reload }) {
  const { notify } = useStore();
  const [busy, setBusy] = useState(false);
  const { shipping: to } = order;

  const change = async (status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel ${order.orderNo}? The items go back into stock.`)) return;
    setBusy(true);
    try {
      await api(`/admin/orders/${order._id}`, { method: 'PATCH', body: { status } });
      notify(`${order.orderNo}: ${STATUS_LABEL[status].toLowerCase()}.`);
    } catch (err) {
      notify(err.message);
    }
    setBusy(false);
    reload();
  };

  return (
    <li className="panel p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h2 className="font-sans text-lg font-semibold text-gold-light">{order.orderNo}</h2>
        <span className="text-muted">{dateTime(order.createdAt)}</span>
        <span className="ml-auto"><Status status={order.status} /></span>
      </div>
      <div className="mt-4 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <ul className="space-y-1.5">
          {order.items.map((i) => (
            <li key={i.productId + i.size} className="flex justify-between gap-4"><span>{i.name} <span className="text-muted">{i.size} × {i.qty}</span></span><span className="shrink-0">{rupees(i.price * i.qty)}</span></li>
          ))}
          <li className="flex justify-between gap-4 text-muted"><span>Delivery</span><span>{rupees(order.deliveryFee)}</span></li>
          <li className="flex justify-between gap-4 border-t border-line pt-2 font-semibold"><span>Cash to collect</span><span>{rupees(order.total)}</span></li>
        </ul>
        <address className="not-italic leading-relaxed">
          {to.name}<br /><a href={`tel:${to.phone}`} className="link">{to.phone}</a><br />
          <span className="text-muted">{to.address}, {to.city}, {to.district}</span>
          {order.user && <><br /><span className="break-words text-muted">{order.user.email}</span></>}
          {to.note && <span className="mt-2 block border-t border-line pt-2">Note: {to.note}</span>}
        </address>
      </div>
      {next.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-3">
          {next.map((s) => <button key={s} type="button" disabled={busy} onClick={() => change(s)} className={s === 'cancelled' ? 'btn-line' : 'btn'}>{ACTION[s]}</button>)}
        </div>
      )}
    </li>
  );
}

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = STATUS_LABEL[params.get('status')] ? params.get('status') : '';
  const query = new URLSearchParams({ page: params.get('page') || '1', ...(status && { status }) });
  const { data, loading, error, reload } = useLoad(`/admin/orders?${query}`);
  return (
    <>
      <title>Orders | Dulora admin</title>
      <h1 className="mb-6 text-4xl">Orders</h1>
      <div role="group" aria-label="Filter by status" className="mb-7 flex flex-wrap gap-2">
        {[['', 'All'], ...Object.entries(STATUS_LABEL)].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={status === key} onClick={() => setParams(key ? { status: key } : {})}
            className={`min-h-11 border px-4 ${status === key ? 'border-gold bg-gold font-semibold text-ink' : 'border-line hover:border-gold'}`}>{label}</button>
        ))}
      </div>
      <ErrorNote error={error} retry={reload} />
      {!data ? !error && <Loading /> : !data.items.length ? <Empty title="No orders here">New orders appear on this page.</Empty> : (
        <div className={loading ? 'opacity-60' : ''}>
          <ul className="space-y-4">{data.items.map((o) => <OrderCard key={o._id} order={o} next={data.nextStatus[o.status]} reload={reload} />)}</ul>
          <Pager page={data.page} pages={data.pages} onPage={(p) => setParams({ ...(status && { status }), page: String(p) })} />
        </div>
      )}
    </>
  );
}
