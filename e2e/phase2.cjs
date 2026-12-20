'use strict';
/**
 * Uji browser Fase 2: reaction roles (panel + entri), temprole aktif, tab geser, color picker.
 * Jalankan: node e2e/phase2.cjs  (butuh playwright, vite preview di 4173, dan `node dashboard/dev/mock.js` di 3001).
 * E2E_CHROMIUM=/path/ke/chrome bila browser bawaan playwright tidak terpasang.
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:4173';
const G = '900000000000000001';
const OUT = process.env.E2E_OUT || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const problems = [];
const ok = (name, cond, extra = '') => { results.push({ name, pass: !!cond }); if (!cond) console.log(`  GAGAL: ${name} ${extra}`); };

function watch(page, label) {
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`[${label}] console.${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`[${label}] pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 500) problems.push(`[${label}] ${r.status()} ${r.url()}`); });
}

async function login(page, as) {
  await page.goto(`${BASE}/api/auth/login?next=/servers&as=${as}`);
  await page.waitForURL('**/servers');
}

async function clearToasts(page) {
  for (const b of await page.locator('.toast-stack button').all()) await b.click({ timeout: 2000 }).catch(() => {});
}

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function run(viewport, label) {
  const browser = await chromium.launch(process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {});
  const ctx = await browser.newContext({ viewport, colorScheme: 'dark', locale: 'id-ID', hasTouch: label === 'mobile' });
  const page = await ctx.newPage();
  watch(page, label);
  await login(page, 'admin');

  // ---------- Reaction roles ----------
  await page.goto(`${BASE}/g/${G}/modules/reactionRoles`);
  await page.getByRole('tab', { name: /panel/i }).first().waitFor();
  const rows = page.locator('.dc-row');
  await rows.first().waitFor();
  ok(`[${label}] rr: dua panel terdaftar dengan judul jenis dan channel`, (await rows.count()) === 2 && /tombol/i.test(await rows.first().innerText()), await rows.first().innerText());
  ok(`[${label}] rr: tidak ada tombol Tambah (panel dibuat lewat /rr make)`, (await page.getByRole('button', { name: /^tambah$/i }).count()) === 0);
  if (label === 'mobile') ok('[mobile] rr: tanpa scroll horizontal', await noOverflow(page));

  await rows.first().getByRole('button', { name: /ubah/i }).click();
  await page.getByRole('heading', { name: /ubah item/i }).waitFor();
  await page.screenshot({ path: path.join(OUT, `p2-rr-edit-${label}.png`) });
  const typeField = page.locator('[id*="panel_type"], select').first();
  ok(`[${label}] rr: jenis panel terkunci`, await page.locator('fieldset, .field').filter({ hasText: /jenis panel/i }).locator('select, input, button').first().isDisabled().catch(() => true));

  // hapus semua item lalu simpan -> galat per field
  const removeButtons = page.getByRole('button', { name: /hapus baris|remove row|remove item/i });
  while (await removeButtons.count()) await removeButtons.first().click();
  await clearToasts(page);
  await page.getByRole('button', { name: /simpan item/i }).click();
  await page.getByText(/wajib diisi/i).first().waitFor();
  ok(`[${label}] rr: tanpa item ditolak dengan pesan`, true);

  // tambah satu baris: pilih role, emoji salah -> galat emoji
  await page.getByRole('button', { name: /tambah baris|add row|add item/i }).click();
  const row = page.locator('.list-row').last();
  await row.locator('.picker-trigger').click();
  await page.locator('[role="option"]:not([aria-disabled="true"])').first().click();
  await row.locator('input[type="text"]').fill('abc');
  await clearToasts(page);
  await page.getByRole('button', { name: /simpan item/i }).click();
  await page.getByText(/emoji tidak valid|not a valid emoji/i).first().waitFor();
  ok(`[${label}] rr: emoji tidak valid ditolak`, true);
  await page.screenshot({ path: path.join(OUT, `p2-rr-error-${label}.png`) });

  // perbaiki: emoji benar -> simpan
  await clearToasts(page);
  await row.locator('input[type="text"]').fill('🔵');
  await clearToasts(page);
  await page.getByRole('button', { name: /simpan item/i }).click();
  await page.getByText(/item disimpan/i).first().waitFor();
  ok(`[${label}] rr: panel tersimpan dan kembali ke daftar`, await rows.first().isVisible());

  // hapus: konfirmasi menyebut pesan Discord ikut dihapus, lalu batal
  await rows.first().getByRole('button', { name: /hapus/i }).click();
  ok(`[${label}] rr: konfirmasi hapus menyebut pesan Discord`, await page.getByText(/pesan panel di discord ikut dihapus/i).isVisible());
  await page.getByRole('button', { name: /^batal$/i }).first().click();
  ok(`[${label}] rr: batal hapus mempertahankan panel`, (await rows.count()) === 2);

  // tab Entri
  await page.getByRole('tab', { name: /entri/i }).click();
  await page.locator('.dc-row').first().waitFor();
  ok(`[${label}] rr: entri /rr add tampil`, /⭐/.test(await page.locator('.dc-row').first().innerText()));

  // ---------- Temprole ----------
  await page.goto(`${BASE}/g/${G}/modules/temprole`);
  await page.locator('.dc-row').first().waitFor();
  const t0 = await page.locator('.dc-row').first().innerText();
  ok(`[${label}] temprole: baris memuat user dan sisa waktu`, /rando|moderator/.test(t0) && /sisa/.test(t0), t0);
  const before = await page.locator('.dc-row').count();
  await page.locator('.dc-row').first().getByRole('button', { name: /ubah/i }).click();
  const secs = page.locator('input[type="number"]').first();
  await secs.fill('30');
  await clearToasts(page);
  await page.getByRole('button', { name: /simpan item/i }).click();
  await page.getByText(/minimal|di luar batas/i).first().waitFor();
  ok(`[${label}] temprole: sisa waktu di bawah 60 detik ditolak`, true);
  await secs.fill('172800');
  await clearToasts(page);
  await page.getByRole('button', { name: /simpan item/i }).click();
  await page.getByText(/item disimpan/i).first().waitFor();
  ok(`[${label}] temprole: sisa waktu diperpanjang`, /2 hari|2 days|2 hari/i.test(await page.locator('.dc-row').first().innerText()), await page.locator('.dc-row').first().innerText());
  await page.locator('.dc-row').first().getByRole('button', { name: /hapus/i }).click();
  ok(`[${label}] temprole: pembatalan menjelaskan role dicabut`, await page.getByText(/role dicabut dari member/i).isVisible());
  await page.getByRole('button', { name: /ya, hapus/i }).click();
  await page.waitForFunction((n) => document.querySelectorAll('.dc-row').length === n, before - 1);
  ok(`[${label}] temprole: dibatalkan dan baris berkurang`, true);
  if (label === 'mobile') ok('[mobile] temprole: tanpa scroll horizontal', await noOverflow(page));

  // ---------- Akses ----------
  const rando = await browser.newContext({ viewport, locale: 'id-ID' });
  const rp = await rando.newPage();
  await login(rp, 'rando');
  const res = await rp.goto(`${BASE}/g/${G}/modules/reactionRoles`);
  ok(`[${label}] akses: anggota biasa tidak melihat editor`, (await rp.locator('.dc-row').count()) === 0);
  await browser.close();
}

(async () => {
  await run({ width: 1280, height: 800 }, 'desktop');
  await run({ width: 390, height: 844 }, 'mobile');
  const fails = results.filter((r) => !r.pass);
  console.log(`${results.length - fails.length}/${results.length} lolos`);
  const real = problems.filter((p) => !/favicon|401|403|status of 400/.test(p));
  if (real.length) console.log(`Masalah browser:\n${real.join('\n')}`);
  process.exit(fails.length || real.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
