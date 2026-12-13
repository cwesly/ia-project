import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { env } from 'node:process'
import { createApiHandler } from './server/api.mjs'
import { createSessionStore } from './server/session-store.mjs'

const localSessionStore = createSessionStore({
  url: env.KV_REST_API_URL,
  token: env.KV_REST_API_TOKEN,
})

const handleApiRequest = createApiHandler({
  allowedOrigin:
    env.APP_ORIGIN ??
    ['http://localhost:5173', 'http://127.0.0.1:5173'],
  secureCookies: false,
  sessionSecret: env.SESSION_SECRET ?? randomBytes(32).toString('hex'),
  sessionStore: localSessionStore,
})

function apiMiddleware(handler: ReturnType<typeof createApiHandler>) {
  return (
    request: IncomingMessage,
    response: ServerResponse,
    next: (error?: Error) => void,
  ) => {
    const pathname = request.url?.split('?')[0] ?? ''
    if (pathname !== '/api' && !pathname.startsWith('/api/')) {
      next()
      return
    }

    void handler(request, response).catch(() => {
      if (!response.headersSent) {
        response.writeHead(500, {
          'Cache-Control': 'no-store',
          'Content-Type': 'application/json; charset=utf-8',
        })
        response.end(
          JSON.stringify({ error: 'Erro interno ao processar a solicitação.' }),
        )
      }
    })
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'session-api',
      configureServer(server) {
        server.middlewares.use(apiMiddleware(handleApiRequest))
      },
      configurePreviewServer(server) {
        const previewHandler = createApiHandler({
          allowedOrigin:
            env.APP_ORIGIN ??
            ['http://localhost:4173', 'http://127.0.0.1:4173'],
          secureCookies: false,
          sessionSecret: env.SESSION_SECRET ?? randomBytes(32).toString('hex'),
          sessionStore: createSessionStore({
            url: env.KV_REST_API_URL,
            token: env.KV_REST_API_TOKEN,
          }),
        })
        server.middlewares.use(apiMiddleware(previewHandler))
      },
    },
  ],
  server: {
    strictPort: true,
  },
  preview: {
    strictPort: true,
  },
})
