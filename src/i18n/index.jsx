import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import id from './id.js';
import en from './en.js';

const DICTS = { id, en };
const KEY = 'ara-lang';

function initialLang() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && DICTS[saved]) return saved;
  } catch { /* penyimpanan tidak tersedia: pakai bahasa browser */ }
  return (navigator.language || 'id').toLowerCase().startsWith('en') ? 'en' : 'id';
}

function lookup(dict, path) {
  let cur = dict;
  for (const part of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const toggle = useCallback(() => {
    setLang((cur) => {
      const next = cur === 'id' ? 'en' : 'id';
      try { localStorage.setItem(KEY, next); } catch { /* abaikan */ }
      return next;
    });
  }, []);

  const value = useMemo(() => {
    const dict = DICTS[lang];
    const t = (path, vars) => {
      const v = lookup(dict, path);
      if (typeof v === 'string') return fill(v, vars);
      if (Array.isArray(v)) return v;
      return path;
    };
    t.has = (path) => lookup(dict, path) !== undefined;
    /** Pilih teks dari objek {id, en} (konten docs). */
    const L = (obj) => (obj && typeof obj === 'object' ? obj[lang] ?? obj.id ?? '' : obj ?? '');
    return { lang, t, L, toggle };
  }, [lang, toggle]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
