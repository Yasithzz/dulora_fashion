export const API_HOST = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const BASE = `${API_HOST}/api`;
const TOKEN_KEY = 'dulora_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

let onSessionEnd = () => {};
export const setSessionEndHandler = (handler) => { onSessionEnd = handler; };

export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body && { 'Content-Type': body instanceof Blob ? body.type : 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body instanceof Blob ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the shop. Check your connection and try again.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && token === getToken()) onSessionEnd();
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = res.status;
    error.field = data.field;
    throw error;
  }
  return data;
}
