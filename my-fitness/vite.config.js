import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const PAGES_BASE = '/mvp-gym/'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => {
  const base = command === 'build' || isPreview ? PAGES_BASE : '/'

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [
          'assets/icons/apple-touch-icon.png',
          'assets/icons/favicon-32.png',
          'assets/icons/favicon.ico',
        ],
        manifest: {
          id: base,
          lang: 'pt-BR',
          name: 'MVP',
          short_name: 'MVP',
          description: 'Diário pessoal de treino, alimentação e evolução física',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#10091b',
          theme_color: '#10091b',
          icons: [
            {
              src: 'assets/icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'assets/icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'assets/icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,jpg,svg,webp,woff2,ico}'],
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
        },
      }),
    ],
  }
})
