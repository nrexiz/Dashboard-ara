'use strict';
/** Probe XSS refleksi lewat parameter URL dan konten, di browser sungguhan (lokal saja). */
const { chromium } = require('playwright');
const BASE = 'http://localhost:4173';
const G = '900000000000000001';
const PAY = [
  '"><img src=x onerror=window.__xss=1>',
  '<script>window.__xss=1</script>',
  "javascript:window.__xss=1",
  "'-window.__xss=1-'",
  '{{constructor.constructor("window.__xss=1")()}}',
];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ locale: 'id-ID' });
  const p = await ctx.newPage();
  let dialogs = 0; p.on('dialog', async (d) => { dialogs += 1; await d.dismiss(); });
  const csp = []; p.on('console', (m) => { if (/content security policy/i.test(m.text())) csp.push(m.text().slice(0, 120)); });
  await p.goto(`${BASE}/api/auth/login?next=/servers`); await p.waitForURL('**/servers');
  let failures = 0, n = 0;
  for (const pay of PAY) {
    const q = encodeURIComponent(pay);
    const urls = [
      `/login?error=${q}&next=${q}`, `/docs?tab=${q}`, `/docs?tab=commands&cmd=${q}`, `/docs?tab=faq&faq=${q}`, `/docs?tab=guide#${q}`,
      `/g/${G}/docs?tab=commands&cmd=${q}`, `/g/${G}/modules/${q}`, `/g/${G}/${q}`, `/servers?x=${q}`,
    ];
    for (const u of urls) {
      n += 1;
      await p.goto(BASE + u).catch(() => {});
      await p.waitForTimeout(250);
      const hit = await p.evaluate(() => window.__xss === 1 || !!document.querySelector('img[src="x"], script:not([src])'));
      if (hit) { failures += 1; console.log('  XSS!', u); }
    }
  }
  // kotak pencarian dan filter
  await p.goto(`${BASE}/g/${G}`);
  const box = p.getByRole('combobox').first();
  for (const pay of PAY) { await box.fill(pay); await p.waitForTimeout(150); n += 1; if (await p.evaluate(() => window.__xss === 1)) { failures += 1; console.log('  XSS di search'); } }
  // sinkron: konten markdown tidak merender HTML mentah
  const html = await p.evaluate(() => document.querySelectorAll('[onerror],[onload]').length);
  console.log(`Probe XSS: ${n} kasus, ${failures} berhasil, dialog muncul: ${dialogs}, handler inline di DOM: ${html}, pelanggaran CSP: ${csp.length}`);
  await b.close();
  process.exit(failures || dialogs ? 1 : 0);
})();
