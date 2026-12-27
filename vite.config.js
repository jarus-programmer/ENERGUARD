import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  plugins: [react(), VitePWA({ registerType: 'autoUpdate', workbox: { globPatterns: ['**/*.{js,css,html,woff,woff2}'] },
    manifest: { name: 'ENERGUARD', short_name: 'ENERGUARD', theme_color: '#ffffff', background_color: '#ffffff', display: 'standalone', icons: [192, 512].map((s) => ({ src: 'icon-' + s + '.png', sizes: s + 'x' + s, type: 'image/png' })) } })],
});
