import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Header keamanan dipakai ulang dari vercel.json supaya `vite preview` (dan tes e2e) memakai CSP yang sama dengan production.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
const securityHeaders = Object.fromEntries(
  vercel.headers.find((h) => h.source === '/(.*)').headers
    .filter((h) => h.key !== 'Strict-Transport-Security')
    .map((h) => [h.key, h.value]),
);

const apiTarget = process.env.VITE_API_TARGET || 'http://127.0.0.1:3001';
const proxy = {
  '/api': { target: apiTarget, changeOrigin: false },
  '/cdn': { target: 'https://cdn.discordapp.com', changeOrigin: true, rewrite: (p) => p.replace(/^\/cdn/, '') },
};

export default defineConfig({
  plugins: [react()],
  build: { sourcemap: false, target: 'es2022' },
  server: { port: 5173, proxy },
  preview: { port: 4173, strictPort: true, proxy, headers: securityHeaders },
});
