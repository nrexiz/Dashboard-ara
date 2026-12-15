/**
 * Indeks pencarian dashboard. Isinya hanya halaman, modul, perintah, FAQ, dan panduan.
 * Data bot (level, warn, tiket, dsb.) tidak pernah masuk ke sini.
 */
import idDict from '../i18n/id.js';
import enDict from '../i18n/en.js';

const DICTS = { id: idDict, en: enDict };
const cache = new Map();

export const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');

const strip = (s) => String(s).replace(/[`*_>#]/g, '').replace(/\s+/g, ' ').trim();

export async function loadIndex(lang) {
  if (cache.has(lang)) return cache.get(lang);
  const dict = DICTS[lang];
  const [cmds, faq, guide] = await Promise.all([
    import('../content/commands.json'),
    import('../content/faq.json'),
    lang === 'en' ? import('../content/guide.en.md?raw') : import('../content/guide.id.md?raw'),
  ]);
  const entries = [];

  for (const page of ['home', 'modules', 'docs', 'beta']) {
    entries.push({ kind: 'page', title: dict.nav[page], text: dict[page].lead, to: { page: page === 'home' ? '' : page } });
  }
  for (const [id, m] of Object.entries(dict.m)) {
    entries.push({ kind: 'module', title: m.name, text: m.desc, to: { page: `modules/${id}` } });
  }
  for (const cat of cmds.default.categories) {
    for (const c of cat.commands) {
      entries.push({
        kind: 'command',
        title: c.slash || `/${c.name}`,
        text: `${c.name} ${c.desc?.[lang] ?? ''} ${c.tag?.[lang] ?? ''} ${cat.label?.[lang] ?? ''}`,
        sub: c.desc?.[lang] ?? '',
        to: { page: 'docs', query: { tab: 'commands', cmd: c.name } },
      });
    }
  }
  for (const f of faq.default.items) {
    entries.push({ kind: 'faq', title: f.q[lang] ?? f.q.id, text: strip(f.a[lang] ?? f.a.id), to: { page: 'docs', query: { tab: 'faq', faq: f.id } } });
  }
  for (const block of guide.default.split(/^## /m).slice(1)) {
    const nl = block.indexOf('\n');
    const title = block.slice(0, nl).trim();
    entries.push({ kind: 'guide', title, text: strip(block.slice(nl)), to: { page: 'docs', query: { tab: 'guide' }, hash: slug(title) } });
  }

  for (const e of entries) e.hay = `${e.title} ${e.text}`.toLowerCase();
  cache.set(lang, entries);
  return entries;
}

const ORDER = ['page', 'module', 'command', 'faq', 'guide'];

export function search(entries, query, perGroup = 5) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const scored = [];
  for (const e of entries) {
    if (!tokens.every((t) => e.hay.includes(t))) continue;
    const title = e.title.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (title.startsWith(t) || title.startsWith(`/${t}`)) score += 8;
      else if (title.includes(t)) score += 4;
      else score += 1;
    }
    scored.push({ e, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const groups = [];
  for (const kind of ORDER) {
    const items = scored.filter((s) => s.e.kind === kind).slice(0, perGroup).map((s) => s.e);
    if (items.length) groups.push({ kind, items });
  }
  return groups;
}
