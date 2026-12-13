import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'logo.png',
        'icons/icon-180.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
      ],
      manifest: {
        name: 'Clínica Equina Mare Nostrum · Informes',
        short_name: 'Mare Nostrum',
        description: 'Dictado por voz y generación de informes veterinarios',
        lang: 'es',
        start_url: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f3f7f5',
        theme_color: '#0d6b55',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        globIgnores: ['**/icon-1024.png'],
        navigateFallback: 'index.html',
      },
    }),
  ],
})
