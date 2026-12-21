import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';

const toHex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const fromHex = (s) => (/^#?[0-9a-f]{6}$/i.test(s.trim()) ? parseInt(s.trim().replace('#', ''), 16) : null);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const split = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
const pack = (r, g, b) => (r << 16) | (g << 8) | b;

function hsvToInt(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return pack(Math.round(f(5) * 255), Math.round(f(3) * 255), Math.round(f(1) * 255));
}
function intToHsv(n) {
  const [r, g, b] = split(n).map((x) => x / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round(((h * 60) + 360) % 360), s: max ? d / max : 0, v: max };
}
const hslToInt = (h, s, l) => {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return pack(Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255));
};

const COLS = 12;
const HUES = [195, 215, 255, 280, 320, 350, 8, 28, 48, 64, 90, 140];
const LIGHT_ROWS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.94];
const GRID = [
  ...Array.from({ length: COLS }, (_, i) => hslToInt(0, 0, 1 - i / (COLS - 1))),
  ...LIGHT_ROWS.flatMap((l) => HUES.map((h) => hslToInt(h, 0.85, l))),
];
const PRESETS = [0x5865F2, 0x57F287, 0xFEE75C, 0xEB459E, 0xED4245, 0xF5A524, 0xFFFFFF, 0x1E1F22];

function Grid({ value, onPick, label }) {
  const { t } = useI18n();
  const refs = useRef([]);
  const current = GRID.indexOf(value);
  const start = current >= 0 ? current : 0;
  const move = (e, i) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = clamp(i + step, 0, GRID.length - 1);
    refs.current[next]?.focus();
  };
  return (
    <div className="cp-grid" role="radiogroup" aria-label={label}>
      {GRID.map((c, i) => (
        <button
          key={i} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={c === value}
          aria-label={toHex(c)} title={toHex(c)} tabIndex={i === start ? 0 : -1} className={c === value ? 'on' : ''}
          style={{ background: toHex(c) }} onClick={() => onPick(c)} onKeyDown={(e) => move(e, i)}
        />
      ))}
      <span className="sr-only">{t('ui.color.grid')}</span>
    </div>
  );
}

function Spectrum({ hsv, onChange }) {
  const { t } = useI18n();
  const area = useRef(null);
  const set = useCallback((clientX, clientY) => {
    const r = area.current.getBoundingClientRect();
    onChange({ ...hsv, s: clamp((clientX - r.left) / r.width, 0, 1), v: clamp(1 - (clientY - r.top) / r.height, 0, 1) });
  }, [hsv, onChange]);
  const key = (e) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    const d = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault();
    onChange({ ...hsv, s: clamp(hsv.s + d[0], 0, 1), v: clamp(hsv.v + d[1], 0, 1) });
  };
  return (
    <div className="cp-spectrum">
      <div
        ref={area} className="cp-area" role="slider" tabIndex={0} aria-label={t('ui.color.area')}
        aria-valuetext={t('ui.color.areaValue', { s: Math.round(hsv.s * 100), v: Math.round(hsv.v * 100) })}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hsv.s * 100)}
        style={{ '--hue': `hsl(${hsv.h} 100% 50%)` }} onKeyDown={key}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) set(e.clientX, e.clientY); }}
      >
        <span className="cp-thumb" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} aria-hidden="true" />
      </div>
      <label className="cp-slider">
        <span>{t('ui.color.hue')}</span>
        <input type="range" min="0" max="360" value={hsv.h} className="cp-hue" onChange={(e) => onChange({ ...hsv, h: Number(e.target.value) })} />
      </label>
    </div>
  );
}

function Sliders({ value, onPick }) {
  const { t } = useI18n();
  const rgb = split(value);
  const names = ['red', 'green', 'blue'];
  return (
    <div className="cp-sliders">
      {rgb.map((v, i) => (
        <label key={names[i]} className="cp-slider">
          <span>{t(`ui.color.${names[i]}`)}</span>
          <input
            type="range" min="0" max="255" value={v} className={`cp-ch ${names[i]}`}
            onChange={(e) => { const next = rgb.slice(); next[i] = Number(e.target.value); onPick(pack(...next)); }}
          />
          <output>{v}</output>
        </label>
      ))}
    </div>
  );
}

/** Pemilih warna kustom: palet, spektrum, dan slider RGB. Nilai berupa angka 0 sampai 0xFFFFFF, atau null bila boleh kosong. */
export default function ColorPicker({ id, value, onChange, nullable = false, disabled = false, invalid = false, label }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('grid');
  const [hsv, setHsv] = useState(() => intToHsv(value ?? 0x5865F2));
  const [hexText, setHexText] = useState(value == null ? '' : toHex(value));
  const [hexBad, setHexBad] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);

  const current = value ?? 0x5865F2;
  useEffect(() => {
    if (value != null && hsvToInt(hsv.h, hsv.s, hsv.v) !== value) setHsv(intToHsv(value));
    setHexText(value == null ? '' : toHex(value));
    setHexBad(false);
    // hsv sengaja tidak masuk dependensi: hanya sinkron saat nilai berubah dari luar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc); };
  }, [open]);

  const pick = (n) => onChange(n);
  const fromHsv = (next) => { setHsv(next); onChange(hsvToInt(next.h, next.s, next.v)); };
  const commitHex = () => {
    if (hexText.trim() === '' && nullable) { onChange(null); setHexBad(false); return; }
    const n = fromHex(hexText);
    if (n == null) { setHexBad(true); return; }
    setHexBad(false);
    onChange(n);
  };

  const tabs = [['grid', t('ui.color.grid')], ['spectrum', t('ui.color.spectrum')], ['sliders', t('ui.color.sliders')]];

  return (
    <div className="cp" ref={root}>
      <button
        ref={trigger} id={id} type="button" className={`cp-trigger${invalid ? ' invalid' : ''}`} disabled={disabled} aria-haspopup="dialog" aria-expanded={open}
        aria-label={label || t('ui.editor.color')} onClick={() => setOpen((o) => !o)}
      >
        <span className={`cp-swatch${value == null ? ' empty' : ''}`} style={value == null ? undefined : { background: toHex(value) }} aria-hidden="true" />
        <span className="mono">{value == null ? t('ui.color.none') : toHex(value)}</span>
      </button>
      {open ? (
        <>
          <div className="cp-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
          <div className="cp-pop" role="dialog" aria-label={t('ui.color.title')}>
            <div className="cp-tabs" role="tablist" aria-label={t('ui.color.title')}>
              {tabs.map(([k, name]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{tab === k ? <span className="tab-dot" aria-hidden="true" /> : null}{name}</button>
              ))}
            </div>
            <div className="cp-body">
              {tab === 'grid' ? <Grid value={value} onPick={pick} label={t('ui.color.grid')} /> : null}
              {tab === 'spectrum' ? <Spectrum hsv={hsv} onChange={fromHsv} /> : null}
              {tab === 'sliders' ? <Sliders value={current} onPick={pick} /> : null}
            </div>
            <div className="cp-presets" role="group" aria-label={t('ui.color.presets')}>
              {PRESETS.map((c) => <button key={c} type="button" className={c === value ? 'on' : ''} aria-label={toHex(c)} title={toHex(c)} style={{ background: toHex(c) }} onClick={() => pick(c)} />)}
            </div>
            <div className="cp-foot">
              <span className={`cp-swatch big${value == null ? ' empty' : ''}`} style={value == null ? undefined : { background: toHex(value) }} aria-hidden="true" />
              <label className="cp-hex">
                <span className="sr-only">{t('ui.color.hex')}</span>
                <input
                  className="input mono" type="text" value={hexText} placeholder="#RRGGBB" maxLength={7} aria-invalid={hexBad || undefined}
                  onChange={(e) => setHexText(e.target.value)} onBlur={commitHex} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitHex(); } }}
                />
              </label>
              {nullable && value != null ? <button type="button" className="btn text sm" onClick={() => onChange(null)}>{t('ui.picker.clear')}</button> : null}
              <button type="button" className="btn tonal sm" onClick={() => { setOpen(false); trigger.current?.focus(); }}>{t('ui.color.done')}</button>
            </div>
            {hexBad ? <p className="help bad-text" role="alert">{t('ui.color.invalid')}</p> : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
