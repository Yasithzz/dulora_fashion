import { Link } from 'react-router';
import { Empty, ErrorNote, Loading, Status } from '../components/ui.jsx';
import { dateTime, rupees } from '../lib/format.js';
import { useStore } from '../lib/store.jsx';
import { useLoad } from '../lib/useLoad.js';

export default function Account() {
  const { user, logout } = useStore();
  const { data, error, reload } = useLoad('/orders');
  return (
    <div className="wrap py-10 md:py-14">
      <title>My orders | Dulora</title>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-4xl md:text-5xl">My orders</h1>
          <p className="mt-2 text-muted">{user.name}, {user.email}</p>
        </div>
        <button type="button" className="btn-line" onClick={logout}>Log out</button>
      </div>
      <ErrorNote error={error} retry={reload} />
      {!data ? !error && <Loading /> : !data.items.length ? (
        <Empty title="No orders yet"><Link to="/shop" className="link">Go to the shop</Link></Empty>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {data.items.map((o) => (
            <li key={o._id}>
              <Link to={`/orders/${o._id}`} className="flex flex-wrap items-center gap-x-8 gap-y-2 py-5 hover:bg-coal">
                <span className="font-semibold text-gold-light">{o.orderNo}</span>
                <span className="text-muted">{dateTime(o.createdAt)}</span>
                <span className="min-w-0 flex-1 basis-48">{o.items.map((i) => i.name).join(', ')}</span>
                <span>{rupees(o.total)}</span>
                <Status status={o.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
