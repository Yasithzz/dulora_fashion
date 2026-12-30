import { useSearchParams } from 'react-router';
import { Empty, ErrorNote, Loading, Pager, ProductGrid } from '../components/ui.jsx';
import { CATEGORIES } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const category = CATEGORIES.includes(params.get('category')) ? params.get('category') : '';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'newest';

  const query = new URLSearchParams({ sort, page: params.get('page') || '1' });
  if (category) query.set('category', category);
  if (q) query.set('q', q);
  const { data, loading, error, reload } = useLoad(`/products?${query}`);

  const change = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
    if (key === 'page') window.scrollTo(0, 0);
  };

  return (
    <div className="wrap py-10 md:py-14">
      <title>{`${category || 'Shop'} | Dulora`}</title>
      <h1 className="text-4xl md:text-5xl">{category || 'The collection'}</h1>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
        <form key={q} role="search" className="flex w-full max-w-md gap-2 max-sm:max-w-none"
          onSubmit={(e) => { e.preventDefault(); change('q', new FormData(e.currentTarget).get('q').trim()); }}>
          <input name="q" type="search" defaultValue={q} maxLength={80} aria-label="Search products" placeholder="Search by name or colour" className="input" />
          <button className="btn-line">Search</button>
        </form>
        <label className="flex items-center gap-3 max-sm:w-full">
          <span className="shrink-0 text-muted">Sort by</span>
          <select className="input" value={sort} onChange={(e) => change('sort', e.target.value)}>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </label>
      </div>
      <div className="mt-8">
        <ErrorNote error={error} retry={reload} />
        {loading && !data && <Loading />}
        {data && (data.items.length ? (
          <div className={loading ? 'opacity-50' : ''}>
            <p className="mb-6 text-muted">{data.total} {data.total === 1 ? 'piece' : 'pieces'}{q && ` for “${q}”`}</p>
            <ProductGrid products={data.items} />
            <Pager page={data.page} pages={data.pages} onPage={(p) => change('page', String(p))} />
          </div>
        ) : (
          <Empty title="Nothing found">
            <button type="button" className="link" onClick={() => setParams({})}>Show all products</button>
          </Empty>
        ))}
      </div>
    </div>
  );
}
