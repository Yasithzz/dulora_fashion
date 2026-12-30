import { Link } from 'react-router';
import { Empty, ErrorNote, Loading, Picture, Totals } from '../components/ui.jsx';
import { rupees } from '../lib/format.js';
import { MAX_QTY, useCartRows, useStore } from '../lib/store.jsx';
import { useLoad } from '../lib/useLoad.js';
import { Qty } from './ProductPage.jsx';

export default function Cart() {
  const { cart, ready } = useStore();
  const { rows, loading, error, reload, hasProblem, subtotal } = useCartRows();
  const config = useLoad('/config');

  let content;
  if (!ready) content = <Loading />;
  else if (!rows.length) {
    content = <Empty title="Your cart is empty"><Link to="/shop" className="btn mt-4">Start shopping</Link></Empty>;
  } else if (error) content = <ErrorNote error={error} retry={reload} />;
  else if (loading) content = <Loading />;
  else {
    content = (
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-line border-y border-line">
          {rows.map(({ productId, size, qty, product, stock, problem }) => (
            <li key={productId + size} className="flex gap-4 py-5 sm:gap-6">
              <Picture src={product?.images[0]} className="h-36 w-27 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <h2 className="text-xl leading-snug">
                    {product ? <Link to={`/product/${productId}`} className="hover:text-gold-light">{product.name}</Link> : 'Removed product'}
                  </h2>
                  {product?.price && <p className="shrink-0 font-medium text-gold-light">{rupees(product.price * qty)}</p>}
                </div>
                <p className="mt-1 text-muted">{size}</p>
                {problem && <p className="mt-1 text-danger">{problem}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-5 pt-3">
                  {stock > 0 && (
                    <Qty label={`Quantity of ${product.name}`} value={qty} max={Math.min(stock, MAX_QTY)} onChange={(n) => cart.setQty(productId, size, n)} />
                  )}
                  <button type="button" className="link min-h-11" onClick={() => cart.setQty(productId, size, 0)}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="panel p-6">
          <h2 className="mb-5 text-2xl">Summary</h2>
          {config.data ? <Totals subtotal={subtotal} deliveryFee={config.data.deliveryFee} /> : <ErrorNote error={config.error} retry={config.reload} />}
          {hasProblem ? <p className="mt-6 text-danger">Fix the items marked in red to continue.</p>
            : <Link to="/checkout" className="btn mt-6 w-full">Go to checkout</Link>}
        </aside>
      </div>
    );
  }
  return (
    <div className="wrap py-10 md:py-14">
      <title>Cart | Dulora</title>
      <h1 className="mb-8 text-4xl md:text-5xl">Your cart</h1>
      {content}
    </div>
  );
}
