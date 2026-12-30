import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ErrorNote, Field, Loading, Picture } from '../../components/ui.jsx';
import { api } from '../../lib/api.js';
import { CATEGORIES } from '../../lib/format.js';
import { useStore } from '../../lib/store.jsx';
import { useLoad } from '../../lib/useLoad.js';

const BLANK = { name: '', description: '', category: '', color: '', price: '', images: [], featured: false, active: true, sizes: [] };
const MAX_PHOTOS = 8;
const MAX_SIDE = 1600;

// Shrinks the photo in the browser, then saves it in the database.
async function uploadPhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name} could not be opened as a photo. Use a JPG, PNG or WebP file.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  const { url } = await api('/admin/images', { method: 'POST', body: blob });
  return url;
}

const splitList = (text) => [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))];
const stockKey = (color, label) => `${color}|${label}`;

function Photos({ images, change, setError }) {
  const [uploading, setUploading] = useState(false);
  const [link, setLink] = useState('');
  const add = (url) => change((old) => (old.includes(url) || old.length >= MAX_PHOTOS ? old : [...old, url]));

  const pick = async (e) => {
    const files = [...e.target.files].slice(0, MAX_PHOTOS - images.length);
    e.target.value = '';
    setUploading(true);
    setError(null);
    try {
      for (const file of files) add(await uploadPhoto(file));
    } catch (err) {
      setError(err);
    }
    setUploading(false);
  };

  return (
    <fieldset>
      <legend className="mb-3 font-display text-2xl">Photos</legend>
      {images.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-4">
          {images.map((src, i) => (
            <li key={src} className="w-28">
              <Picture src={src} className="h-36 w-28" />
              <div className="flex justify-between text-sm">
                {i ? <button type="button" className="link min-h-9" onClick={() => change((old) => [src, ...old.filter((x) => x !== src)])}>Make main</button>
                  : <span className="py-2 text-muted">Main</span>}
                <button type="button" className="link min-h-9" aria-label={`Remove photo ${i + 1}`} onClick={() => change((old) => old.filter((x) => x !== src))}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {images.length < MAX_PHOTOS && (
        <div className="space-y-4">
          <label className={`btn-line has-focus-visible:outline-2 ${uploading ? 'opacity-50' : 'cursor-pointer'}`}>
            {uploading ? 'Uploading…' : 'Upload photos'}
            <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading} onChange={pick} />
          </label>
          <div className="flex items-end gap-2">
            <Field label="Or paste a photo link" className="flex-1" value={link} placeholder="https://" onChange={(e) => setLink(e.target.value)} />
            <button type="button" className="btn-line" disabled={!link.trim().startsWith('https://')} onClick={() => { add(link.trim()); setLink(''); }}>Add</button>
          </div>
        </div>
      )}
    </fieldset>
  );
}

function Form({ initial, id }) {
  const navigate = useNavigate();
  const { notify } = useStore();
  const [form, setForm] = useState({ ...initial, price: initial.price ?? '' });
  // Old rows only have "size"; newer ones keep the colour and the size apart.
  const [rows] = useState(() => initial.sizes.map((v) => ({ color: v.color || '', label: v.label || (v.color ? '' : v.size), stock: v.stock })));
  const [sizeText, setSizeText] = useState([...new Set(rows.map((v) => v.label).filter(Boolean))].join(', '));
  const [stock, setStock] = useState(() => Object.fromEntries(rows.map((v) => [stockKey(v.color, v.label), v.stock])));
  const colors = splitList(form.color);
  const labels = splitList(sizeText);
  const colorRows = colors.length ? colors : [''];
  const labelColumns = labels.length ? labels : [''];
  const hasGrid = colors.length > 0 || labels.length > 0;
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((old) => ({ ...old, [key]: typeof value === 'function' ? value(old[key]) : value }));
  const text = (key) => ({ value: form[key], onChange: (e) => set(key, e.target.value) });

  const run = async (action, message) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      notify(message);
      navigate('/admin/products');
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };
  const save = (e) => {
    e.preventDefault();
    const sizes = !hasGrid ? [] : colorRows.flatMap((color) => labelColumns.map((label) => ({
      // Rows saved before colours were added have no colour of their own.
      color, label, stock: Number(stock[stockKey(color, label)] ?? stock[stockKey('', label)] ?? 0),
    })));
    const body = { ...form, color: colors.join(', '), price: form.price === '' ? null : Number(form.price), sizes };
    run(() => api(id ? `/admin/products/${id}` : '/admin/products', { method: id ? 'PUT' : 'POST', body }), 'Product saved.');
  };
  const remove = () => {
    if (window.confirm(`Delete "${initial.name}" for good? To take it off the shop but keep it, untick "Show in the shop" instead.`)) {
      run(() => api(`/admin/products/${id}`, { method: 'DELETE' }), 'Product deleted.');
    }
  };

  return (
    <form onSubmit={save} className="grid items-start gap-10 lg:grid-cols-2">
      <div className="space-y-5">
        <Field label="Name" required minLength={2} maxLength={120} {...text('name')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" as="select" required {...text('category')}>
            <option value="" disabled>Choose</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Field>
          <Field label="Price (Rs.)" type="number" inputMode="numeric" min={1} step={1} hint="Leave empty to let customers ask you on Messenger." {...text('price')} />
        </div>
        <Field label="Description" as="textarea" rows={6} maxLength={3000} {...text('description')} />
        {[['active', 'Show in the shop'], ['featured', 'Show on the home page']].map(([key, label]) => (
          <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" className="size-5 accent-gold" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />{label}
          </label>
        ))}
      </div>
      <div className="space-y-10">
        <Photos images={form.images} change={(fn) => set('images', fn)} setError={setError} />
        <fieldset>
          <legend className="mb-3 font-display text-2xl">Colours, sizes and stock</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Colours" maxLength={200} placeholder="Black, White" hint="Put a comma between them." {...text('color')} />
            <Field label="Sizes" maxLength={200} placeholder="S, M, L" hint="Put a comma between them." value={sizeText} onChange={(e) => setSizeText(e.target.value)} />
          </div>
          {hasGrid && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left">
                <caption className="mb-2 text-left text-sm text-muted">How many you have of each</caption>
                <thead><tr>{colors.length > 0 && <th className="py-2 pr-3 font-medium">Colour</th>}{labelColumns.map((l) => <th key={l} className="px-1 py-2 font-medium">{l || 'Stock'}</th>)}</tr></thead>
                <tbody>
                  {colorRows.map((color) => (
                    <tr key={color}>
                      {colors.length > 0 && <th className="py-1.5 pr-3 font-normal">{color}</th>}
                      {labelColumns.map((label) => (
                        <td key={label} className="px-1 py-1.5">
                          <input className="input min-w-18" type="number" inputMode="numeric" min={0} step={1} required
                            aria-label={`Stock for ${[color, label].filter(Boolean).join(' ')}`}
                            value={stock[stockKey(color, label)] ?? stock[stockKey('', label)] ?? 0}
                            onChange={(e) => setStock((old) => ({ ...old, [stockKey(color, label)]: e.target.value }))} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </fieldset>
      </div>
      <div className="space-y-5 border-t border-line pt-6 lg:col-span-2">
        <ErrorNote error={error} />
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Save product'}</button>
          <Link to="/admin/products" className="btn-line">Back</Link>
          {id && <button type="button" className="ml-auto min-h-11 text-danger underline underline-offset-4" disabled={busy} onClick={remove}>Delete product</button>}
        </div>
      </div>
    </form>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(id ? `/admin/products/${id}` : null);
  const initial = id ? data?.product : BLANK;
  return (
    <>
      <title>{`${id ? 'Edit product' : 'Add product'} | Dulora admin`}</title>
      <h1 className="mb-8 text-4xl">{id ? 'Edit product' : 'Add product'}</h1>
      <ErrorNote error={error} retry={reload} />
      {initial ? <Form key={id || 'new'} id={id} initial={initial} /> : !error && <Loading />}
    </>
  );
}
