/** Pembungkus fetch untuk API dashboard. Token CSRF hanya disimpan di memori. */

let csrf = null;
let onUnauthorized = () => {};

export const setCsrf = (token) => { csrf = token; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(status, code, data) {
    super(code);
    this.status = status;
    this.code = code;
    this.data = data || {};
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  const init = { method, headers, credentials: 'same-origin', cache: 'no-store' };
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    if (csrf) headers['X-CSRF-Token'] = csrf;
    init.body = JSON.stringify(body ?? {});
  }

  let res;
  try {
    res = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(0, 'network');
  }

  let data = null;
  try { data = await res.json(); } catch { /* respons tanpa JSON */ }

  if (!res.ok) {
    const code = data?.error || (res.status >= 500 ? 'server_error' : 'unknown');
    if (res.status === 401) onUnauthorized(code);
    throw new ApiError(res.status, code, data);
  }
  return data;
}

/** Pesan yang bisa dibaca user untuk sebuah error API. */
export function errorText(t, e) {
  if (!(e instanceof ApiError)) return t('err.unknown');
  const s = e.data?.retryAfterSec;
  const key = `err.${e.code}`;
  return t.has(key) ? t(key, { s: s ?? '' }) : t('err.unknown');
}
