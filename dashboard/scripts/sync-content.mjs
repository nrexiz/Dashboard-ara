// Salin konten docs dari website ara ke src/content. Pemakaian: npm run sync:content -- ../Frontend/content
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2];
if (!src) { console.error('Beri path folder content website, mis. ../Frontend/content'); process.exit(1); }
for (const f of ['commands.json', 'faq.json', 'guide.id.md', 'guide.en.md']) {
  const from = join(src, f);
  if (!existsSync(from)) { console.error(`Tidak ada: ${from}`); process.exit(1); }
  copyFileSync(from, new URL(`../src/content/${f}`, import.meta.url));
  console.log(`Disalin: ${f}`);
}
