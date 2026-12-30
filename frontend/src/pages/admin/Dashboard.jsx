import { Link } from 'react-router';
import { ErrorNote, Loading } from '../../components/ui.jsx';
import { STATUS_LABEL, rupees } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';

export default function Dashboard() {
  const { data, error, reload } = useLoad('/admin/summary');
  if (!data) return error ? <ErrorNote error={error} retry={reload} /> : <Loading />;
  const { orders } = data;
  const onTheWay = orders.confirmed.total + orders.shipped.total;
  return (
    <>
      <title>Overview | Dulora admin</title>
      <h1 className="text-4xl">
        {orders.pending.count ? `${orders.pending.count} ${orders.pending.count === 1 ? 'order needs' : 'orders need'} confirming` : 'No orders waiting'}
      </h1>
      <dl className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-3">
        {[['Sales delivered', rupees(orders.delivered.total)], ['Cash still to collect', rupees(onTheWay)], ['Products on sale', data.products]].map(([label, value]) => (
          <div key={label} className="bg-coal p-6"><dt className="text-muted">{label}</dt><dd className="mt-1 text-3xl font-semibold text-gold-light">{value}</dd></div>
        ))}
      </dl>
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-2xl">Orders by status</h2>
          <ul className="divide-y divide-line border-y border-line">
            {Object.entries(orders).map(([status, { count }]) => (
              <li key={status}><Link to={`/admin/orders?status=${status}`} className="flex justify-between py-3 hover:text-gold-light"><span>{STATUS_LABEL[status]}</span><span className="tabular-nums">{count}</span></Link></li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-4 text-2xl">Running low</h2>
          {data.lowStock.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {data.lowStock.map((p) => (
                <li key={p._id}>
                  <Link to={`/admin/products/${p._id}`} className="flex justify-between gap-4 py-3 hover:text-gold-light">
                    <span>{p.name}</span>
                    <span className="text-right text-muted">{p.sizes.filter((s) => s.stock <= data.lowStockLimit).map((s) => `${s.size}: ${s.stock}`).join(', ')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">Every size has more than {data.lowStockLimit} in stock.</p>}
        </section>
      </div>
    </>
  );
}
