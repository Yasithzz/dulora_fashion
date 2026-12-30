import { Link, NavLink, Outlet } from 'react-router';
import { Brand, Icon } from '../../components/Layout.jsx';
import { useStore } from '../../lib/store.jsx';

const PAGES = [
  ['/admin', 'Overview', <path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z" />],
  ['/admin/orders', 'Orders', <path d="M3.500 8 12 3.500 20.500 8v8.500L12 21l-8.500-4.500zM3.500 8 12 12.500 20.500 8M12 12.500V21" />],
  ['/admin/products', 'Products', <path d="M9 4 4 6.500 5.500 11 8 10v10h8V10l2.500 1L20 6.500 15 4c-.5 1.700-1.600 2.500-3 2.500S9.500 5.700 9 4z" />],
];

// Tabs with a gold line below on small screens, a list with a gold line on the left on large ones.
const pageLink = ({ isActive }) =>
  `flex min-h-13 items-center gap-2.5 whitespace-nowrap border-transparent transition-colors max-lg:-mb-px max-lg:justify-center max-lg:border-b-2 max-sm:flex-1 lg:border-l-2 lg:px-6 ${
    isActive ? 'border-gold! font-semibold text-gold-light lg:bg-linear-to-r lg:from-gold/15 lg:to-transparent' : 'text-muted hover:text-gold-light'}`;

const tool = 'flex min-h-11 items-center gap-2.5 whitespace-nowrap text-muted transition-colors hover:text-gold-light max-md:min-w-11 max-md:justify-center';

const Tool = ({ label, children }) => <><Icon>{children}</Icon><span className="max-md:sr-only">{label}</span></>;

export default function AdminLayout() {
  const { logout } = useStore();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <header className="border-line bg-coal max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:contents">
          <div className="lg:border-b lg:border-line lg:px-5 lg:py-5"><Brand /></div>
          <div className="flex items-center sm:gap-2 md:gap-6 lg:order-last lg:mt-auto lg:flex-col lg:items-stretch lg:gap-0 lg:border-t lg:border-line lg:px-6 lg:py-4">
            <Link to="/" className={tool}><Tool label="View shop"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9.500 20v-5h5v5" /></Tool></Link>
            <NavLink to="/admin/login-details" className={({ isActive }) => `${tool} ${isActive ? 'text-gold-light!' : ''}`}>
              <Tool label="Login details"><path d="M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11M12 14.500v2" /></Tool>
            </NavLink>
            <button type="button" className={`${tool} cursor-pointer`} onClick={logout}>
              <Tool label="Log out"><path d="M14 4H5v16h9M10 12h11M17.500 8.500 21 12l-3.500 3.500" /></Tool>
            </button>
          </div>
        </div>
        <nav aria-label="Admin" className="flex border-line px-4 max-lg:border-t max-sm:gap-2 sm:gap-10 sm:px-8 lg:flex-col lg:gap-1 lg:px-0 lg:py-6">
          {PAGES.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={pageLink}><Icon>{icon}</Icon>{label}</NavLink>
          ))}
        </nav>
      </header>
      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-10"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
    </div>
  );
}
