// Pastikan id.js dan en.js punya kunci yang sama persis (dan jumlah item array yang sama).
import id from '../src/i18n/id.js';
import en from '../src/i18n/en.js';

const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const a = new Map(flat(id)); const b = new Map(flat(en));
const problems = [];
for (const k of a.keys()) if (!b.has(k)) problems.push(`en kehilangan: ${k}`);
for (const k of b.keys()) if (!a.has(k)) problems.push(`id kehilangan: ${k}`);
for (const [k, v] of a) if (Array.isArray(v) && b.has(k) && v.length !== b.get(k).length) problems.push(`jumlah item beda: ${k}`);
for (const [k, v] of [...a, ...b]) {
  const s = JSON.stringify(v);
  if (/—/.test(s)) problems.push(`tanda pisah panjang di ${k}`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`i18n cocok: ${a.size} kunci`);
