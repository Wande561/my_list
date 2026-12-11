import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { ServerResponse } from 'node:http'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'My List',
        short_name: 'My List',
        description: 'Personal work and life, in one list.',
        theme_color: '#0a0908',
        background_color: '#0a0908',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      // Keeps the browser on one origin in dev; the API handles CORS anyway.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        configure: (proxy) => {
          // If the backend is down, Vite would answer with a plain-text 502 and
          // the browser client would fail to parse it as JSON. Return JSON so
          // the UI can show a useful "API unreachable" message instead.
          proxy.on('error', (error, _request, response) => {
            console.error(`[vite] /api proxy error: ${error.message}`)
            const res = response as ServerResponse
            if (typeof res.writeHead !== 'function' || res.headersSent) return
            res.writeHead(502, { 'Content-Type': 'application/json' })
            res.end(
              JSON.stringify({
                status: 502,
                error: 'Bad Gateway',
                message:
                  'The API is not responding. Start the backend (cd backend && ./mvnw spring-boot:run).',
              }),
            )
          })
        },
      },
    },
  },
})
