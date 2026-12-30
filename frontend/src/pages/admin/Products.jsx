import { useState } from 'react';
import { Link } from 'react-router';
import { Empty, ErrorNote, Loading, Picture } from '../../components/ui.jsx';
import { priceText } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';

export default function Products() {
  const { data, error, reload } = useLoad('/admin/products');
  const [q, setQ] = useState('');
  const shown = data?.items.filter((p) => `${p.name} ${p.category} ${p.color}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <title>Products | Dulora admin</title>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Products</h1>
        <Link to="/admin/products/new" className="btn">Add product</Link>
      </div>
      <input type="search" className="input mb-6 max-w-sm" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      <ErrorNote error={error} retry={reload} />
      {!data ? !error && <Loading /> : !shown.length ? <Empty title="No products found">Try another word, or add a product.</Empty> : (
        <ul className="divide-y divide-line border-y border-line">
          {shown.map((p) => {
            const stock = p.sizes.reduce((sum, s) => sum + s.stock, 0);
            return (
              <li key={p._id}>
                <Link to={`/admin/products/${p._id}`} className="flex items-center gap-4 py-3 hover:bg-coal">
                  <Picture src={p.images[0]} className="h-20 w-15 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{p.name}</span>
                    <span className="block text-sm text-muted">{p.category}{p.featured && ', on the home page'}{!p.active && ', hidden'}</span>
                  </span>
                  <span className="text-right">
                    <span className="block text-gold-light">{p.price ? priceText(p.price) : 'No price yet'}</span>
                    <span className={`block text-sm ${stock ? 'text-muted' : 'text-danger'}`}>{stock ? `${stock} in stock` : p.price ? 'Sold out' : 'No stock yet'}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
