import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages adresi: https://<kullanıcı>.github.io/odak/  → base '/odak/'
// Repo adı farklı olursa burayı değiştir.
const base = process.env.BASE_PATH || '/odak/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Odak',
        short_name: 'Odak',
        description: 'Günde 2-3 odak bloğunu başlatıp bitirmek için.',
        lang: 'tr',
        dir: 'ltr',
        start_url: base + '#/app/bugun',
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F3EFE9',
        theme_color: '#F3EFE9',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
});
