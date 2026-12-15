# ara dashboard (frontend)

React + Vite. Frontend ini hanya menampilkan data dari API di `Backend/dashboard`. Token dan data sesi tidak disimpan di browser; satu-satunya yang tersimpan adalah pilihan bahasa (`ara-lang` di localStorage).

## Jalankan

```bash
npm ci
npm run dev        # http://localhost:5173, /api diteruskan ke VITE_API_TARGET (bawaan http://127.0.0.1:3001)
npm run build
npm run preview    # http://localhost:4173, memakai header dari vercel.json
npm run check:i18n # kunci id dan en harus sama, tanpa emoji dan tanda pisah panjang
npm run sync:content  # salin docs dari website (perintah, FAQ, panduan)
```

Untuk uji tanpa token asli, jalankan `node dashboard/dev/mock.js` di folder Backend, lalu `node e2e/run.cjs` dan `node e2e/xss.cjs` di sini (butuh Playwright dan mock yang baru dinyalakan).

## Deploy ke Vercel (uji)

1. Bot harus bisa dijangkau lewat HTTPS publik (Nginx/Caddy atau tunnel) dan memakai `DASHBOARD_TRUST_PROXY` yang benar.
2. Di `vercel.json`, ganti `REPLACE_WITH_BOT_API_HOST` dengan host API bot.
3. Import folder `Dashboard/` sebagai project Vercel (framework Vite).
4. Di `.env` bot: `DASHBOARD_ENABLED=1`, `DASHBOARD_ORIGIN=https://<domain-vercel>`, `DISCORD_CLIENT_SECRET=...`.
5. Di Discord Developer Portal, tambahkan redirect `https://<domain-vercel>/api/auth/callback`.
6. Buka domain Vercel, login, pilih server.

Header keamanan (CSP, frame-ancestors, dan lainnya) ada di `vercel.json`. Jangan longgarkan `script-src`.
