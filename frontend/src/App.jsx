import { Suspense, lazy, useEffect } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import Layout, { Toast } from './components/Layout.jsx';
import { Empty, Loading } from './components/ui.jsx';
import { useStore } from './lib/store.jsx';
import Account from './pages/Account.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import OrderPage from './pages/OrderPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import Shop from './pages/Shop.jsx';

// Customers never download the admin pages.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const Products = lazy(() => import('./pages/admin/Products.jsx'));
const ProductForm = lazy(() => import('./pages/admin/ProductForm.jsx'));
const LoginDetails = lazy(() => import('./pages/admin/LoginDetails.jsx'));
const Orders = lazy(() => import('./pages/admin/Orders.jsx'));

const Message = ({ title, children }) => (
  <div className="wrap py-16"><title>{`${title} | Dulora`}</title><Empty title={title}>{children}</Empty></div>
);

function Guard({ admin }) {
  const { user, ready } = useStore();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (admin && user.role !== 'admin') {
    return <Message title="Admins only"><Link to="/" className="link">Back to the shop</Link></Message>;
  }
  return <Suspense fallback={<Loading />}><Outlet /></Suspense>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="cart" element={<Cart />} />
          <Route path="login" element={<Login key="login" />} />
          <Route path="register" element={<Login key="register" register />} />
          <Route element={<Guard />}>
            <Route path="checkout" element={<Checkout />} />
            <Route path="account" element={<Account />} />
            <Route path="orders/:id" element={<OrderPage />} />
          </Route>
          <Route path="*" element={<Message title="Page not found"><Link to="/shop" className="link">Go to the shop</Link></Message>} />
        </Route>
        <Route path="admin" element={<Guard admin />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductForm key="new" />} />
            <Route path="products/:id" element={<ProductForm key="edit" />} />
            <Route path="orders" element={<Orders />} />
            <Route path="login-details" element={<LoginDetails />} />
          </Route>
        </Route>
      </Routes>
      <Toast />
    </>
  );
}
