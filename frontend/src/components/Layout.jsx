import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { FACEBOOK_URL } from '../lib/format.js';
import { useStore } from '../lib/store.jsx';
import { useLoad } from '../lib/useLoad.js';

export const Brand = () => (
  <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Dulora home">
    <img src="/logo.webp" alt="" width="48" height="48" className="size-11 sm:size-12" />
    <img src="/wordmark.webp" alt="" width="922" height="179" className="mt-1 h-auto w-32 sm:w-37" />
  </Link>
);

export const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const FacebookIcon = ({ className = 'size-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M13.6 21v-8.100h2.700l.4-3.200h-3.100V7.700c0-.9.300-1.500 1.600-1.500h1.600V3.300C16.500 3.200 15.600 3 14.500 3c-2.400 0-4.100 1.500-4.100 4.200v2.500H7.700v3.200h2.700V21z" /></svg>
);
const iconLink = 'relative grid size-11 place-items-center hover:text-gold-light';

function Header() {
  const { user, cart } = useStore();
  const categories = useLoad('/products/categories');
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);
  const category = new URLSearchParams(location.search).get('category');
  const onShop = location.pathname === '/shop';
  const links = [['All', '/shop'], ...(categories.data?.items || []).map(({ name }) => [name, `/shop?category=${name}`])];
  const nav = links.map(([label, to]) => {
    const active = onShop && (category || 'All') === label;
    return (
      <Link key={label} to={to} aria-current={active ? 'page' : undefined}
        className={`nav-link ${active ? 'text-gold-light' : ''}`}>{label}</Link>
    );
  });
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ink">
      <div className="wrap flex h-[76px] items-center justify-between gap-4">
        <Brand />
        <nav aria-label="Shop" className="hidden gap-7 lg:flex">{nav}</nav>
        <div className="flex items-center">
          {user?.role === 'admin' && <Link to="/admin" className="link mr-3 max-lg:hidden">Admin</Link>}
          <Link to={user ? '/account' : '/login'} className={iconLink} aria-label={user ? 'My account' : 'Log in'}>
            <Icon><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 4-7 8-7s7 2 8 7" /></Icon>
          </Link>
          <Link to="/cart" className={iconLink} aria-label={`Cart, ${cart.count} items`}>
            <Icon><path d="M5 8h14l1 13H4z" /><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" /></Icon>
            {cart.count > 0 && <span className="absolute right-0 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-ink">{cart.count}</span>}
          </Link>
          <button type="button" className={`${iconLink} lg:hidden`} aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}>
            <Icon>{open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7h18M3 12h18M3 17h18" />}</Icon>
          </button>
        </div>
      </div>
      {open && <nav id="menu" aria-label="Shop" className="wrap flex flex-col border-t border-line py-3 text-lg lg:hidden">{nav}{user?.role === 'admin' && <Link to="/admin" className="nav-link text-gold-light">Admin</Link>}</nav>}
    </header>
  );
}

const Footer = () => (
  <footer className="border-t border-line">
    <div className="wrap flex flex-wrap items-start justify-between gap-10 py-12">
      <div>
        <Brand />
        <p className="mt-4 text-muted">Elegance begins with you.</p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-1">
        {[['Shop', '/shop'], ['Cart', '/cart'], ['My orders', '/account']].map(([label, to]) => (
          <NavLink key={to} to={to} className="py-2.5 hover:text-gold-light">{label}</NavLink>
        ))}
        <a href={FACEBOOK_URL} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 py-2.5 hover:text-gold-light"><FacebookIcon className="size-5" />Facebook</a>
      </nav>
      <p className="w-full text-sm text-muted">© {new Date().getFullYear()} Dulora. Cash on delivery across Sri Lanka.</p>
    </div>
  </footer>
);

export const Toast = () => {
  const { toast } = useStore();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-30 flex justify-center">
      {toast && <p key={toast.id} className="border border-gold bg-ink px-5 py-3 shadow-2xl shadow-black">{toast.message}</p>}
    </div>
  );
};

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
