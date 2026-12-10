import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { ServerResponse } from 'node:http'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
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
