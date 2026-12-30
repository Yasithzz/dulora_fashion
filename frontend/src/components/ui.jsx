import { useId } from 'react';
import { Link } from 'react-router';
import { STATUS_LABEL, photo, priceText, rupees } from '../lib/format.js';

export const Loading = ({ label = 'Loading' }) => (
  <p role="status" className="py-24 text-center text-muted">{label}…</p>
);

export const ErrorNote = ({ error, retry }) =>
  error ? (
    <div role="alert" className="border border-danger/50 bg-danger/10 px-4 py-3 text-danger">
      {error.message || error}
      {retry && <button type="button" onClick={retry} className="ml-3 underline underline-offset-4">Try again</button>}
    </div>
  ) : null;

export const Empty = ({ title, children }) => (
  <div className="panel px-6 py-16 text-center">
    <h2 className="text-2xl">{title}</h2>
    <div className="mt-3 text-muted">{children}</div>
  </div>
);

export function Field({ label, hint, as: Tag = 'input', className = '', children, ...props }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <Tag id={id} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...props}>{children}</Tag>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}

const STATUS_STYLE = {
  pending: 'border-gold-light text-gold-light',
  confirmed: 'border-gold bg-gold/20 text-gold-light',
  shipped: 'border-blush bg-blush/15 text-blush',
  delivered: 'border-gold-light bg-gold-light text-ink',
  cancelled: 'border-line text-muted line-through',
};
export const Status = ({ status }) => (
  <span className={`inline-block border px-2.5 py-0.5 text-sm font-medium ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>
);

export const Picture = ({ src, alt = '', className = '', ...props }) =>
  src ? (
    <img src={photo(src)} alt={alt} className={`bg-coal ${className.includes('object-') ? '' : 'object-cover object-[50%_12%]'} ${className}`} {...props} />
  ) : (
    <div className={`grid place-items-center bg-coal font-display text-3xl text-gold/50 ${className}`} aria-hidden="true">D</div>
  );

export function ProductCard({ product }) {
  const soldOut = product.price && product.sizes.every((s) => !s.stock);
  return (
    <Link to={`/product/${product._id}`} className="group block">
      <div className="relative overflow-hidden outline outline-transparent transition duration-300 group-hover:outline-gold">
        <Picture src={product.images[0]} alt="" loading="lazy"
          className="aspect-square w-full transition duration-500 group-hover:scale-[1.04]" />
        {soldOut && <span className="absolute bottom-3 left-3 bg-ink px-3 py-1 text-sm">Sold out</span>}
      </div>
      <h3 className="mt-4 text-lg leading-snug transition group-hover:text-gold-light">{product.name}</h3>
      <p className="mt-0.5 font-medium text-gold-light">{priceText(product.price)}</p>
    </Link>
  );
}

export const ProductGrid = ({ products }) => (
  <ul className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
    {products.map((p) => <li key={p._id} className="min-w-0"><ProductCard product={p} /></li>)}
  </ul>
);

export const Pager = ({ page, pages, onPage }) =>
  pages > 1 ? (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-5">
      <button type="button" className="btn-line" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="text-muted">Page {page} of {pages}</span>
      <button type="button" className="btn-line" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  ) : null;

export const Totals = ({ subtotal, deliveryFee }) => (
  <dl className="space-y-2.5">
    <div className="flex justify-between"><dt className="text-muted">Items</dt><dd>{rupees(subtotal)}</dd></div>
    <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{deliveryFee ? rupees(deliveryFee) : 'Free'}</dd></div>
    <div className="flex items-baseline justify-between border-t border-line pt-3 font-semibold">
      <dt>Total</dt><dd className="text-xl text-gold-light">{rupees(subtotal + deliveryFee)}</dd>
    </div>
  </dl>
);
