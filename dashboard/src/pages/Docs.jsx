import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import Markdown from 'react-markdown';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { slug } from '../search/index.js';
import { Loader, useToast } from '../components/Feedback.jsx';

const TABS = ['guide', 'commands', 'faq'];
const BOT_NAME = 'ara';

const textOf = (node) => (Array.isArray(node) ? node.map(textOf).join('') : typeof node === 'object' && node ? textOf(node.props?.children) : String(node ?? ''));

function useMarkdownParts(docsBase) {
  return useMemo(() => ({
    h2: ({ children }) => <h2 id={slug(textOf(children))}>{children}</h2>,
    a: ({ href = '', children }) => {
      // Tautan antarhalaman website dipetakan ke tab docs; sisanya tidak punya tujuan di dashboard.
      if (href === '#/docs') return <Link to={`${docsBase}?tab=guide`}>{children}</Link>;
      if (href === '#/docs/faq') return <Link to={`${docsBase}?tab=faq`}>{children}</Link>;
      if (/^https:\/\//i.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
      return <span>{children}</span>;
    },
  }), [docsBase]);
}

const fillBot = (s) => String(s).replaceAll('{{botName}}', BOT_NAME);

function Guide({ lang, docsBase }) {
  const { t } = useI18n();
  const { hash } = useLocation();
  const parts = useMarkdownParts(docsBase);
  const md = useAsync(async () => (await (lang === 'en' ? import('../content/guide.en.md?raw') : import('../content/guide.id.md?raw'))).default, [lang], { minMs: 0 });

  useEffect(() => {
    if (md.status !== 'ready' || !hash) return;
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' });
  }, [md.status, hash]);

  if (md.status === 'loading') return <Loader message={t('loader.docs')} />;
  return (
    <>
      <div className="prose"><Markdown components={parts}>{fillBot(md.data)}</Markdown></div>
      <p className="help" style={{ marginTop: 'var(--s6)' }}>{t('docs.contact')}</p>
    </>
  );
}

function CopyCode({ text }) {
  const { t } = useI18n();
  const toast = useToast();
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast(t('common.copied')); } catch { toast(text); }
  };
  return <button type="button" className="btn text sm" onClick={copy} aria-label={t('docs.copyCmd', { cmd: text })}>{t('common.copy')}</button>;
}

function Commands({ lang }) {
  const { t, L } = useI18n();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const data = useAsync(async () => (await import('../content/commands.json')).default, [], { minMs: 0 });
  const target = params.get('cmd');

  const groups = useMemo(() => {
    if (!data.data) return [];
    const needle = q.trim().toLowerCase();
    return data.data.categories
      .filter((c) => !cat || c.id === cat)
      .map((c) => ({
        ...c,
        commands: c.commands.filter((x) => !needle || `${x.name} ${x.slash ?? ''} ${L(x.desc)} ${L(x.tag)} ${L(x.how)}`.toLowerCase().includes(needle)),
      }))
      .filter((c) => c.commands.length);
  }, [data.data, q, cat, lang]);

  useEffect(() => {
    if (!target || data.status !== 'ready') return;
    const el = document.getElementById(`cmd-${slug(target)}`);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    el.classList.add('flash');
    const timer = setTimeout(() => el.classList.remove('flash'), 2400);
    return () => clearTimeout(timer);
  }, [target, data.status]);

  if (data.status === 'loading') return <Loader message={t('loader.docs')} />;

  return (
    <>
      <div className="actions" style={{ marginTop: 0, marginBottom: 'var(--s5)' }}>
        <div className="field" style={{ margin: 0, flex: '1 1 240px' }}>
          <label htmlFor="cmd-filter">{t('docs.filter')}</label>
          <input id="cmd-filter" className="input" type="search" value={q} maxLength={60} autoComplete="off" onChange={(e) => { setQ(e.target.value); if (target) { params.delete('cmd'); setParams(params, { replace: true }); } }} />
        </div>
        <div className="field" style={{ margin: 0, flex: '0 1 220px' }}>
          <label htmlFor="cmd-cat">{t('docs.category')}</label>
          <select id="cmd-cat" className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">{t('docs.allCats')}</option>
            {data.data.categories.map((c) => <option key={c.id} value={c.id}>{L(c.label)}</option>)}
          </select>
        </div>
      </div>

      {!groups.length ? <p className="muted">{t('docs.noResults')}</p> : groups.map((c) => (
        <section key={c.id} className="cmd-cat" aria-labelledby={`cat-${c.id}`}>
          <h2 id={`cat-${c.id}`}>{L(c.label)}</h2>
          <p className="muted">{L(c.description)}</p>
          {c.commands.map((x) => (
            <article key={x.name} id={`cmd-${slug(x.name)}`} className="cmd">
              <div className="name">
                <code>{x.slash || L(x.tag)}</code>
                {x.slash && x.tag ? <code className="muted">{L(x.tag)}</code> : null}
                <CopyCode text={x.slash || L(x.tag)} />
              </div>
              <p style={{ margin: 'var(--s1) 0' }}>{L(x.desc)}</p>
              {x.how ? <p className="help"><strong>{t('docs.how')}:</strong> {L(x.how)}</p> : null}
              {x.ex ? <p className="help"><strong>{t('docs.example')}:</strong> <code>{x.ex}</code></p> : null}
              {x.opts?.length ? (
                <p className="help"><strong>{t('docs.options')}:</strong>{' '}
                  {x.opts.map((o, i) => (
                    <span key={o.name}>{i ? '; ' : ''}<code>{o.name}</code> ({o.required ? t('docs.required') : t('docs.optional')}) {L(o.desc)}</span>
                  ))}
                </p>
              ) : null}
              {x.perm?.length ? <p className="help"><strong>{t('docs.permission')}:</strong> {x.perm.join(', ')}</p> : null}
              {x.menu ? <p className="help"><strong>{t('docs.contextMenu')}:</strong> {x.menu}</p> : null}
            </article>
          ))}
        </section>
      ))}
    </>
  );
}

function Faq({ lang }) {
  const { t, L } = useI18n();
  const [params] = useSearchParams();
  const open = params.get('faq');
  const docsBase = useDocsBase();
  const parts = useMarkdownParts(docsBase);
  const data = useAsync(async () => (await import('../content/faq.json')).default, [], { minMs: 0 });

  useEffect(() => {
    if (!open || data.status !== 'ready') return;
    document.getElementById(`faq-${slug(open)}`)?.scrollIntoView({ block: 'center' });
  }, [open, data.status]);

  if (data.status === 'loading') return <Loader message={t('loader.docs')} />;
  return (
    <div className="prose" style={{ maxWidth: '75ch' }}>
      {data.data.items.map((f) => (
        <details key={f.id} id={`faq-${slug(f.id)}`} className="faq" open={open === f.id || undefined}>
          <summary>{L(f.q)}</summary>
          <div className="prose"><Markdown components={parts}>{fillBot(L(f.a))}</Markdown></div>
        </details>
      ))}
    </div>
  );
}

function useDocsBase() {
  const { guildId } = useParams();
  return guildId ? `/g/${guildId}/docs` : '/docs';
}

export default function Docs() {
  const { t, lang } = useI18n();
  const docsBase = useDocsBase();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'guide';

  const select = (next) => setParams({ tab: next }, { replace: false });
  const onKey = (e) => {
    const i = TABS.indexOf(tab);
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (move == null) return;
    e.preventDefault();
    const next = TABS[(i + move + TABS.length) % TABS.length];
    select(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  return (
    <>
      <div className="page-head"><div><h1>{t('docs.title')}</h1><p>{t('docs.lead')}</p></div></div>
      <div className="tabs" role="tablist" aria-label={t('docs.title')} onKeyDown={onKey}>
        {TABS.map((k) => (
          <button key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={tab === k} aria-controls="docs-panel" tabIndex={tab === k ? 0 : -1} onClick={() => select(k)}>
            {t(`docs.tabs.${k}`)}
          </button>
        ))}
      </div>
      <div id="docs-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'guide' ? <Guide lang={lang} docsBase={docsBase} /> : tab === 'commands' ? <Commands lang={lang} /> : <Faq lang={lang} />}
      </div>
    </>
  );
}
