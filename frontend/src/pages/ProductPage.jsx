import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ErrorNote, Loading, Picture } from '../components/ui.jsx';
import { MESSENGER_URL, priceText } from '../lib/format.js';
import { MAX_QTY, useStore } from '../lib/store.jsx';
import { useLoad } from '../lib/useLoad.js';

export function Qty({ value, max, onChange, label }) {
  const button = 'grid size-11 place-items-center text-xl hover:text-gold-light disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="inline-flex items-center border border-line">
      <button type="button" className={button} aria-label="Less" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <span className="min-w-8 text-center tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={button} aria-label="More" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

const chip = (on, off) => `relative grid min-h-11 min-w-14 place-items-center border px-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-gold-light ${
  off ? 'border-line text-muted line-through opacity-60'
    : on ? 'cursor-pointer border-gold bg-gold font-semibold text-ink' : 'cursor-pointer border-line hover:border-gold'}`;

function Choice({ title, name, options, value, onPick }) {
  return (
    <fieldset className="mt-7">
      <legend className="mb-3 font-medium">{title}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map(({ text, soldOut }) => (
          <label key={text} className={chip(value === text, soldOut)}>
            <input type="radio" name={name} className="sr-only" disabled={soldOut} checked={value === text} onChange={() => onPick(text)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Buy({ product }) {
  const { cart, notify } = useStore();
  const variants = product.sizes.map((v) => ({ ...v, label: v.label || (v.color ? '' : v.size) }));
  const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  const inStock = variants.filter((v) => v.stock > 0);
  const [color, setColor] = useState(colors.length === 1 ? colors[0] : '');
  const [label, setLabel] = useState('');
  const [qty, setQty] = useState(1);
  const [asked, setAsked] = useState('');

  const ofColor = variants.filter((v) => !color || (v.color || '') === color);
  const labels = [...new Set(ofColor.map((v) => v.label).filter(Boolean))];
  const pickedLabel = labels.length === 1 ? labels[0] : labels.includes(label) ? label : '';
  const missing = colors.length && !color ? 'colour' : labels.length && !pickedLabel ? 'size' : '';
  const variant = missing ? null : ofColor.find((v) => v.label === pickedLabel);
  const stock = variant?.stock || 0;
  const room = variant ? Math.min(stock, MAX_QTY) - cart.qtyOf(product._id, variant.size) : 0;

  if (!inStock.length) {
    return <p className="mt-8 border border-line px-5 py-4">Sold out. <Link to={`/shop?category=${product.category}`} className="link">See other pieces</Link></p>;
  }

  const add = () => {
    if (missing) return setAsked(missing);
    if (qty > room) {
      return notify(room > 0 ? `You can add ${room} more of this one.` : stock ? 'Your cart already has all we have of this one.' : 'That one is sold out.');
    }
    cart.setQty(product._id, variant.size, cart.qtyOf(product._id, variant.size) + qty);
    setQty(1);
    return notify('Added to your cart.');
  };
  const pick = (set) => (value) => { set(value); setQty(1); setAsked(''); };

  return (
    <>
      {colors.length > 0 && (
        <Choice title="Colour" name="color" value={color} onPick={pick(setColor)}
          options={colors.map((text) => ({ text, soldOut: !inStock.some((v) => v.color === text) }))} />
      )}
      {labels.length > 0 && (
        <Choice title="Size" name="size" value={pickedLabel} onPick={pick(setLabel)}
          options={labels.map((text) => ({ text, soldOut: !ofColor.some((v) => v.label === text && v.stock > 0) }))} />
      )}
      {asked && <p role="alert" className="mt-3 text-danger">Choose a {asked} first.</p>}
      {variant && !stock && <p className="mt-3 text-danger">That one is sold out.</p>}
      {stock > 0 && stock <= 3 && <p className="mt-3 text-gold-light">Only {stock} left.</p>}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Qty label="Quantity" value={qty} max={variant ? Math.max(1, room) : MAX_QTY} onChange={setQty} />
        <button type="button" className="btn min-w-48 flex-1 sm:flex-none" onClick={add}>Add to cart</button>
      </div>
    </>
  );
}

function Details({ product }) {
  const [image, setImage] = useState(0);
  return (
    <div className="grid items-start gap-8 md:grid-cols-2 md:gap-14">
      <div>
        <Picture src={product.images[image]} alt={product.name} className="mx-auto min-h-60 max-h-[82dvh] w-full object-contain" />
        {product.images.length > 1 && (
          <div className="mt-3 flex gap-3 overflow-x-auto p-1">
            {product.images.map((src, i) => (
              <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === image} onClick={() => setImage(i)}
                className={`shrink-0 border-2 ${i === image ? 'border-gold' : 'border-transparent'}`}>
                <Picture src={src} className="size-20" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="md:py-4">
        <h1 className="text-4xl leading-tight md:text-5xl">{product.name}</h1>
        <p className="mt-4 text-2xl font-medium text-gold-light">{priceText(product.price)}</p>
        {product.color && <p className="mt-2 text-muted">{product.color.includes(',') ? 'Colours' : 'Colour'}: {product.color}</p>}
        <p className="mt-6 max-w-prose whitespace-pre-line leading-relaxed">{product.description}</p>
        {product.price ? <Buy product={product} /> : (
          <div className="mt-8">
            <a href={MESSENGER_URL} target="_blank" rel="noreferrer" className="btn">Message us to order</a>
            <p className="mt-3 text-muted">We will tell you the price and the sizes we have.</p>
          </div>
        )}
        <p className="mt-8 border-t border-line pt-5 text-muted">Cash on delivery, anywhere in Sri Lanka.</p>
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(`/products/${id}`);
  const product = data?.product;
  return (
    <div className="wrap py-8 md:py-12">
      <title>{`${product?.name || 'Product'} | Dulora`}</title>
      <p className="mb-6"><Link to={product ? `/shop?category=${product.category}` : '/shop'} className="link">{product?.category || 'Shop'}</Link></p>
      <ErrorNote error={error} retry={error?.status === 404 ? undefined : reload} />
      {product ? <Details key={product._id} product={product} /> : !error && <Loading />}
    </div>
  );
}
