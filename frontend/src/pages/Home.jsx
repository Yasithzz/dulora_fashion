import { Link } from 'react-router';
import { FacebookIcon } from '../components/Layout.jsx';
import Hero from '../components/Hero.jsx';
import { ErrorNote, Loading, Picture, ProductGrid } from '../components/ui.jsx';
import { FACEBOOK_URL } from '../lib/format.js';
import { useLoad } from '../lib/useLoad.js';

export default function Home() {
  const { data, loading, error, reload } = useLoad('/products?featured=1');
  const categories = useLoad('/products/categories');
  const tiles = categories.data?.items || [];
  return (
    <>
      <title>Dulora | Elegance begins with you</title>
      <Hero />

      {tiles.length > 0 && (
        <section aria-label="Categories" className="flex flex-wrap">
          {tiles.map(({ name, image }) => (
            <Link key={name} to={`/shop?category=${name}`} className="group relative h-72 min-w-44 flex-1 basis-1/4 overflow-hidden md:h-[420px]">
              <Picture src={image} loading="lazy" className="h-full w-full transition duration-500 group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink to-transparent px-5 pb-4 pt-20 font-display text-2xl group-hover:text-gold-light md:text-3xl">{name}</span>
            </Link>
          ))}
        </section>
      )}

      <section className="wrap py-16 md:py-24">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 className="text-3xl md:text-4xl">Picked for you</h2>
          <Link to="/shop" className="link shrink-0">View all</Link>
        </div>
        <ErrorNote error={error} retry={reload} />
        {loading && !data ? <Loading /> : data && <ProductGrid products={data.items.slice(0, 8)} />}
      </section>

      <section className="grid border-t border-line md:grid-cols-2">
        <img src="/photos/pattern.webp" alt="Dressmaker drawing a pattern on paper" loading="lazy" className="h-72 w-full object-cover md:h-[460px]" />
        <div className="flex flex-col items-start justify-center bg-coal px-5 py-12 sm:px-8 lg:px-16">
          <h2 className="text-3xl md:text-[2.75rem] md:leading-tight">Follow Dulora on Facebook</h2>
          <p className="mt-4 max-w-md text-lg text-muted">See our latest photos and send us a message if you have a question about a piece.</p>
          <a href={FACEBOOK_URL} target="_blank" rel="noreferrer" className="btn mt-7"><FacebookIcon className="size-5" />Visit our page</a>
        </div>
      </section>

      <section className="bg-blush text-ink">
        <div className="wrap grid items-center gap-10 py-14 md:grid-cols-[320px_1fr] md:gap-16">
          <img src="/logo.webp" alt="Dulora logo" width="320" height="320" loading="lazy" className="mx-auto w-60 md:w-80" />
          <div>
            <h2 className="text-3xl md:text-4xl">Order in three steps</h2>
            <ol className="mt-6 grid gap-6 sm:grid-cols-3">
              {[['Choose', 'Pick your piece and your size. You see what is in stock.'],
                ['Order', 'Tell us where to deliver and place the order.'],
                ['Pay at the door', 'Give the cash to the courier when your parcel arrives.']].map(([title, text]) => (
                <li key={title} className="border-t-2 border-gold-deep pt-3">
                  <h3 className="text-xl text-gold-deep">{title}</h3>
                  <p className="mt-1">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
