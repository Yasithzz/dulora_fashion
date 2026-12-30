import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, getToken, setSessionEndHandler, setToken } from './api.js';
import { useLoad } from './useLoad.js';

const StoreContext = createContext(null);
export const useStore = () => use(StoreContext);

const GUEST_KEY = 'dulora_cart';
export const MAX_QTY = 20;

function readGuestCart() {
  try {
    const lines = JSON.parse(localStorage.getItem(GUEST_KEY));
    return Array.isArray(lines) ? lines.filter((l) => l?.productId && l.size && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());
  const [lines, setLines] = useState(() => (getToken() ? [] : readGuestCart()));
  const [toast, setToast] = useState(null);
  const saving = useRef(Promise.resolve());

  const notify = useCallback((message) => setToast({ message, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setLines([]);
  }, []);

  useEffect(() => {
    setSessionEndHandler(logout);
    if (!getToken()) return;
    Promise.all([api('/auth/me'), api('/cart')])
      .then(([me, cart]) => {
        setUser(me.user);
        setLines(cart.items);
      })
      .catch((error) => error.status !== 401 && notify(error.message))
      .finally(() => setReady(true));
  }, [logout, notify]);

  // Used by both login and register. Guest cart items move into the account.
  const signIn = useCallback(async (path, body) => {
    const { token, user: next } = await api(path, { method: 'POST', body });
    setToken(token);
    try {
      const cart = await api('/cart/merge', { method: 'POST', body: { items: readGuestCart() } });
      localStorage.removeItem(GUEST_KEY);
      setLines(cart.items);
    } catch (error) {
      notify(error.message);
    }
    setUser(next);
  }, [notify]);

  const changeLogin = useCallback(async (body) => {
    const { token, user: next } = await api('/auth/account', { method: 'PUT', body });
    setToken(token);
    setUser(next);
  }, []);

  const saveCart = useCallback((next) => {
    setLines(next);
    if (!user) {
      localStorage.setItem(GUEST_KEY, JSON.stringify(next));
      return;
    }
    // One at a time, so quick clicks are saved in the right order.
    const items = next.map(({ productId, size, qty }) => ({ productId, size, qty }));
    saving.current = saving.current
      .then(() => api('/cart', { method: 'PUT', body: { items } }))
      .catch((error) => notify(error.message));
  }, [user, notify]);

  const cart = useMemo(() => {
    const same = (line, productId, size) => line.productId === productId && line.size === size;
    return {
      lines,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      qtyOf: (productId, size) => lines.find((l) => same(l, productId, size))?.qty || 0,
      setQty(productId, size, qty) {
        const rest = lines.filter((l) => !same(l, productId, size));
        if (qty < 1) saveCart(rest);
        else if (rest.length === lines.length) saveCart([...lines, { productId, size, qty }]);
        else saveCart(lines.map((l) => (same(l, productId, size) ? { ...l, qty } : l)));
      },
      saved: () => saving.current,
      emptied: () => setLines([]), // the server already cleared it with the order
    };
  }, [lines, saveCart]);

  const value = useMemo(
    () => ({ user, ready, cart, signIn, changeLogin, logout, notify, toast }),
    [user, ready, cart, signIn, changeLogin, logout, notify, toast],
  );
  return <StoreContext value={value}>{children}</StoreContext>;
}

// Cart lines joined with today's price and stock.
export function useCartRows() {
  const { cart } = useStore();
  const ids = [...new Set(cart.lines.map((l) => l.productId))].sort().join(',');
  const { data, loading, error, reload } = useLoad(ids ? `/products?ids=${ids}` : null);
  const products = new Map((data?.items || []).map((p) => [p._id, p]));
  const rows = cart.lines.map((line) => {
    const product = products.get(line.productId);
    const stock = product?.sizes.find((s) => s.size === line.size)?.stock || 0;
    let problem = '';
    if (!product?.price) problem = 'No longer available';
    else if (!stock) problem = 'Sold out';
    else if (line.qty > stock) problem = `Only ${stock} left`;
    return { ...line, product, stock, problem };
  });
  const missing = loading && rows.some((r) => !r.product);
  return {
    rows,
    loading: missing,
    error,
    reload,
    hasProblem: rows.some((r) => r.problem),
    subtotal: rows.reduce((sum, r) => sum + (r.product?.price ? r.product.price * r.qty : 0), 0),
  };
}
