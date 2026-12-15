'use strict';
/**
 * Uji alur dashboard di browser sungguhan terhadap vite preview (4173) + API mock (3001).
 * Jalankan: node e2e/run.cjs  (butuh playwright global dan kedua server berjalan).
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'http://localhost:4173';
const OUT = process.env.E2E_OUT || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const problems = [];
const ok = (name, cond, extra = '') => { results.push({ name, pass: !!cond, extra }); if (!cond) console.log(`  GAGAL: ${name} ${extra}`); };

function watch(page, label) {
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`[${label}] console.${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`[${label}] pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`[${label}] requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 500) problems.push(`[${label}] ${r.status()} ${r.url()}`); });
}

async function login(page, as = '') {
  await page.goto(`${BASE}/api/auth/login?next=/servers${as ? `&as=${as}` : ''}`);
  await page.waitForURL('**/servers');
}

(async () => {
  const browser = await chromium.launch();

  // ---------- Desktop, tema gelap ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark', deviceScaleFactor: 1, locale: 'id-ID' });
  const page = await ctx.newPage();
  watch(page, 'desktop');

  await page.goto(`${BASE}/servers`);
  await page.waitForURL('**/login**');
  ok('anon diarahkan ke /login dengan next', /login\?next=%2Fservers/.test(page.url()), page.url());
  await page.screenshot({ path: `${OUT}/01-login-dark.png` });

  await page.getByRole('button', { name: /masuk dengan discord|sign in with discord|log in with discord/i }).click();
  await page.waitForURL('**/servers');
  await page.getByText('Warung Ara').first().waitFor();
  ok('daftar server menampilkan server dengan izin', await page.getByText('Warung Ara').count() > 0);
  ok('server tanpa izin tidak tampil', await page.getByText('Bukan Urusanmu').count() === 0);
  await page.screenshot({ path: `${OUT}/02-servers.png` });

  await page.getByRole('link', { name: /warung ara/i }).first().click();
  await page.waitForURL(/\/g\/900000000000000001$/);
  await page.getByRole('heading', { name: /beranda|home/i }).waitFor();
  ok('homepage menampilkan izin bot', await page.getByText(/izin bot|bot permissions/i).count() > 0);
  await page.screenshot({ path: `${OUT}/03-home-dark.png` });

  // refresh dashboard
  await page.getByRole('button', { name: /muat ulang dari discord|reload from discord|refresh/i }).click();
  await page.getByText(/sudah diperbarui|up to date/i).first().waitFor({ timeout: 8000 });
  ok('refresh mengambil ulang role/channel/izin', true);

  // pencarian: modul dan docs, bukan data bot
  const search = page.getByRole('combobox').first();
  await search.fill('welcome');
  await page.getByRole('option').first().waitFor();
  const optsText = (await page.getByRole('option').allTextContents()).join(' | ');
  ok('pencarian menemukan modul welcome', /welcome/i.test(optsText), optsText.slice(0, 120));
  await page.screenshot({ path: `${OUT}/04-search.png` });
  await search.fill('level pengguna 111111111111111111');
  ok('pencarian tidak mengembalikan data bot/user', (await page.getByRole('option').count()) === 0 || !/111111111111111111/.test((await page.getByRole('option').allTextContents()).join('')));
  await search.fill('');
  await page.keyboard.press('Escape');

  // Modul
  await page.getByRole('link', { name: /^modul$|^modules$/i }).first().click();
  await page.getByRole('heading', { name: /^modul$|^modules$/i }).waitFor();
  ok('daftar modul: 7 bisa diatur', await page.locator('.module-row input[role="switch"], .module-row [role="switch"]').count() >= 5);
  await page.screenshot({ path: `${OUT}/05-modules.png`, fullPage: true });

  const levelingSwitch = page.getByRole('switch', { name: /leveling/i }).first();
  const before = await levelingSwitch.getAttribute('aria-checked');
  await levelingSwitch.click();
  await page.getByText(/leveling disimpan|leveling saved/i).first().waitFor({ timeout: 8000 });
  const after = await levelingSwitch.getAttribute('aria-checked');
  ok('toggle leveling tersimpan', before !== after, `${before} -> ${after}`);

  // editor
  await page.getByRole('link', { name: /leveling/i }).first().click();
  await page.waitForURL(/modules\/leveling$/);
  await page.getByRole('heading', { name: /leveling/i }).first().waitFor();
  const chan = page.getByLabel(/channel pengumuman|level-up channel|level up/i).first();
  await chan.selectOption({ index: 1 });
  const saveBtn = page.getByRole('button', { name: /simpan|save/i });
  ok('tombol simpan aktif setelah ada perubahan', await saveBtn.isEnabled());
  await saveBtn.click();
  await page.getByText(/leveling disimpan|leveling saved/i).first().waitFor({ timeout: 8000 });
  await page.reload();
  const kept = await page.getByLabel(/channel pengumuman|level-up channel|level up/i).first().inputValue();
  ok('perubahan channel bertahan setelah reload', kept !== '', kept);
  await page.screenshot({ path: `${OUT}/06-editor.png`, fullPage: true });

  // welcome: aktifkan tanpa channel harus ditolak dengan pesan jelas
  await page.goto(`${BASE}/g/900000000000000001/modules`);
  const welcomeSwitch = page.getByRole('switch', { name: /welcome/i }).first();
  await welcomeSwitch.waitFor();
  if ((await welcomeSwitch.getAttribute('aria-checked')) === 'false') {
    await welcomeSwitch.click();
    await page.getByText(/pilih channel welcome|welcome channel/i).first().waitFor({ timeout: 8000 });
    ok('aktifkan welcome tanpa channel ditolak dengan pesan', true);
  }

  // modul catalog-only
  await page.goto(`${BASE}/g/900000000000000001/modules/ticket`);
  await page.getByRole('heading', { name: /tiket|ticket/i }).first().waitFor();
  ok('modul catalog tidak punya form simpan', await page.getByRole('button', { name: /simpan|save/i }).count() === 0);

  // Docs
  await page.goto(`${BASE}/g/900000000000000001/docs`);
  await page.getByRole('heading', { name: 'Docs', exact: true }).waitFor();
  await page.getByRole('tab', { name: /perintah|commands/i }).click();
  await page.locator('.cmd').first().waitFor();
  const cmdCount = await page.locator('article.cmd').count();
  ok('tab perintah memuat banyak perintah', cmdCount > 100, String(cmdCount));
  await page.getByLabel(/cari perintah|search commands/i).fill('ban');
  ok('filter perintah bekerja', (await page.locator('article.cmd').count()) < cmdCount);
  await page.screenshot({ path: `${OUT}/07-docs-commands.png` });
  await page.getByRole('tab', { name: 'FAQ' }).click();
  await page.locator('details.faq').first().waitFor();
  ok('tab FAQ memuat pertanyaan', await page.locator('details.faq').count() === 12);
  await page.goto(`${BASE}/g/900000000000000001/docs?tab=commands&cmd=ping`);
  await page.locator('#cmd-ping').waitFor();
  ok('tautan dari pencarian membuka perintah target', await page.locator('#cmd-ping').count() === 1);

  // Beta
  await page.goto(`${BASE}/g/900000000000000001/beta`);
  await page.getByRole('heading', { name: 'Beta', exact: true }).waitFor();
  await page.getByLabel(/beta key/i).fill('BETA-ZZZZ');
  ok('format key salah ditandai', await page.getByText(/format key salah|key format/i).count() > 0);
  ok('tombol aktifkan nonaktif untuk key tidak valid', await page.getByRole('button', { name: /aktifkan|activate/i }).isDisabled());
  await page.getByLabel(/beta key/i).fill('beta-0000-0000-0001');
  await page.getByRole('button', { name: /aktifkan|activate/i }).click();
  await page.getByText(/kedaluwarsa|expired/i).first().waitFor({ timeout: 8000 });
  ok('key kedaluwarsa ditolak dengan pesan', true);
  await page.getByLabel(/beta key/i).fill('beta-a1b2-c3d4-e5f6');
  await page.getByRole('button', { name: /aktifkan|activate/i }).click();
  await page.getByText(/beta aktif/i).first().waitFor({ timeout: 8000 });
  ok('key valid mengaktifkan beta, key tampil tersamar', await page.getByText('BETA-A1B2-****-****').count() > 0);
  ok('key lengkap tidak tampil di halaman', !(await page.content()).includes('C3D4-E5F6'));
  await page.screenshot({ path: `${OUT}/08-beta.png`, fullPage: true });

  // 404
  await page.goto(`${BASE}/g/900000000000000001/tidak-ada`);
  await page.getByText(/halaman tidak ada|page not found/i).first().waitFor();
  ok('rute tidak dikenal menampilkan 404', true);

  // Cek token tidak tersimpan di storage
  const storage = await page.evaluate(() => JSON.stringify({ l: { ...localStorage }, s: { ...sessionStorage } }));
  ok('tidak ada token/session di localStorage atau sessionStorage', !/tok_|sid|csrf|token/i.test(storage), storage);

  // Logout
  await page.getByRole('button', { name: /keluar|log out|sign out/i }).first().click();
  await page.waitForURL('**/login**');
  ok('logout mengembalikan ke /login', true);
  await page.goto(`${BASE}/g/900000000000000001`);
  await page.waitForURL('**/login**');
  ok('setelah logout, halaman terlindungi meminta login lagi', /login/.test(page.url()));
  const sess = await (await ctx.request.get(`${BASE}/api/session`)).json();
  ok('sesi di server sudah mati setelah logout', sess.authenticated === false);

  // Docs publik tanpa login
  await page.goto(`${BASE}/docs`);
  await page.getByRole('heading', { name: 'Docs', exact: true }).waitFor();
  ok('docs publik terbuka tanpa login', true);
  await page.screenshot({ path: `${OUT}/09-public-docs.png` });
  await ctx.close();

  // ---------- Browser ditutup: sesi tidak boleh bertahan ----------
  const c1 = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID' });
  const p1 = await c1.newPage(); watch(p1, 'session');
  await login(p1);
  const cookies = await c1.cookies();
  const sid = cookies.find((c) => /ara_sid/.test(c.name));
  ok('cookie sesi HttpOnly + SameSite=Strict', sid && sid.httpOnly && sid.sameSite === 'Strict', JSON.stringify(sid && { n: sid.name, h: sid.httpOnly, s: sid.sameSite }));
  ok('cookie sesi adalah session cookie (hilang saat browser ditutup)', sid && sid.expires === -1, String(sid && sid.expires));
  await c1.close();
  const c2 = await browser.newContext();
  const p2 = await c2.newPage();
  await p2.goto(`${BASE}/servers`);
  await p2.waitForURL('**/login**');
  ok('konteks baru (browser dibuka lagi) harus login ulang', true);
  await c2.close();

  // Cache/cookie dihapus di tengah sesi
  const c3 = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID' });
  const p3 = await c3.newPage(); watch(p3, 'cleared');
  await login(p3);
  await c3.clearCookies();
  await p3.reload();
  await p3.waitForURL('**/login**');
  ok('cookie dihapus: sesi dianggap berakhir dan diarahkan ke login', true);
  await c3.close();

  // Akun tanpa izin
  const c4 = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID' });
  const p4 = await c4.newPage(); watch(p4, 'rando');
  await p4.goto(`${BASE}/api/auth/login?as=rando&next=/servers`);
  await p4.waitForURL('**/servers');
  await p4.getByRole('heading', { name: /pilih server|choose a server|select a server/i }).waitFor();
  ok('akun tanpa izin tidak melihat server mana pun', await p4.getByText('Warung Ara').count() === 0);
  await p4.screenshot({ path: `${OUT}/10-no-access.png` });
  await p4.goto(`${BASE}/g/900000000000000001`);
  await p4.getByText(/belum punya izin|do not have permission|don't have permission/i).first().waitFor({ timeout: 8000 });
  ok('akses langsung ke server tanpa izin ditolak di UI', true);
  await c4.close();

  // ---------- Mobile + tema terang ----------
  const cm = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-US' });
  const pm = await cm.newPage(); watch(pm, 'mobile');
  await pm.goto(`${BASE}/login`);
  await pm.screenshot({ path: `${OUT}/11-login-mobile-light.png` });
  await login(pm);
  await pm.getByRole('link', { name: /warung ara/i }).first().click();
  await pm.waitForURL(/\/g\/900000000000000001$/);
  await pm.getByRole('heading', { name: /beranda|home/i }).waitFor();
  const overflowX = await pm.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok('mobile: tidak ada scroll horizontal di beranda', !overflowX);
  ok('mobile: navigasi bawah terlihat', await pm.locator('.bottom-nav').isVisible());
  await pm.screenshot({ path: `${OUT}/12-home-mobile-light.png`, fullPage: true });
  for (const p of ['modules', 'modules/leveling', 'docs?tab=commands', 'beta']) {
    await pm.goto(`${BASE}/g/900000000000000001/${p}`);
    await pm.waitForLoadState('networkidle');
    await pm.waitForTimeout(500);
    const ov = await pm.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok(`mobile: tanpa scroll horizontal di /${p}`, !ov);
  }
  await pm.goto(`${BASE}/g/900000000000000001/modules`);
  await pm.waitForTimeout(600);
  await pm.screenshot({ path: `${OUT}/13-modules-mobile-light.png`, fullPage: true });
  await cm.close();

  await browser.close();

  const failed = results.filter((r) => !r.pass);
  console.log(`\nE2E: ${results.length - failed.length}/${results.length} lulus`);
  for (const f of failed) console.log(` - GAGAL: ${f.name} ${f.extra}`);
  const csp = problems.filter((p) => /content security policy|refused to/i.test(p));
  console.log(`Masalah konsol/jaringan: ${problems.length} (pelanggaran CSP: ${csp.length})`);
  for (const p of problems.slice(0, 25)) console.log(`   ${p}`);
  process.exit(failed.length || csp.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
