import { existsSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { parseCookies, type ApiResponse, type Handler } from './api/_lib/http'

/**
 * Dev-region API runner: executes the Vercel serverless handlers in `api/`
 * inside the Vite dev server, so `npm run dev` behaves like `vercel dev`
 * (same handlers, same request/response shape) against the local SQLite file.
 * On Vercel the platform runs these files directly — this plugin is dev-only.
 */

const apiRoot = fileURLToPath(new URL('./api', import.meta.url))

interface HandlerMatch {
  file: string
  /** Set when the route matched an `[id]` dynamic segment. */
  paramId?: string
}

function resolveHandler(pathname: string): HandlerMatch | null {
  const rel = pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '')
  if (!rel) return null
  const segments = rel.split('/').filter(Boolean)
  const candidates: HandlerMatch[] = [
    { file: path.join(apiRoot, ...segments) + '.ts' },
    {
      file: path.join(apiRoot, ...segments.slice(0, -1), '[id].ts'),
      paramId: segments[segments.length - 1],
    },
    { file: path.join(apiRoot, ...segments, 'index.ts') },
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate.file)) return candidate
  }
  return null
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > 1_000_000) {
        req.destroy()
        resolve(undefined)
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) {
        resolve({})
        return
      }
      const contentType = String(req.headers['content-type'] ?? '')
      if (contentType.includes('application/json')) {
        try {
          resolve(JSON.parse(raw))
        } catch {
          resolve(undefined)
        }
        return
      }
      resolve(raw)
    })
    req.on('error', () => resolve(undefined))
  })
}

/** Adds the Express-style helpers Vercel's VercelResponse provides. */
function patchResponse(res: ServerResponse): ApiResponse {
  const patched = res as unknown as ApiResponse
  patched.status = (code: number) => {
    res.statusCode = code
    return patched
  }
  patched.json = (body: unknown) => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(body))
    return patched
  }
  return patched
}

function sendPlainError(res: ServerResponse, status: number, code: string, message: string): void {
  if (res.headersSent) {
    res.end()
    return
  }
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify({ error: { code, message } }))
}

async function handleApiRequest(
  server: ViteDevServer,
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
): Promise<void> {
  const url = req.url ?? '/'
  if (!url.startsWith('/api')) {
    next()
    return
  }

  const queryIndex = url.indexOf('?')
  const pathname = queryIndex === -1 ? url : url.slice(0, queryIndex)
  const search = queryIndex === -1 ? '' : url.slice(queryIndex + 1)

  const match = resolveHandler(pathname)
  if (!match) {
    sendPlainError(res, 404, 'not_found', 'No such endpoint.')
    return
  }

  try {
    const module = (await server.ssrLoadModule(match.file.replace(/\\/g, '/'))) as { default?: Handler }
    const handler = module.default
    if (typeof handler !== 'function') {
      sendPlainError(res, 500, 'bad_handler', 'Endpoint has no default export handler.')
      return
    }

    const apiReq = req as unknown as IncomingMessage & {
      query: Record<string, string | string[]>
      cookies: Record<string, string>
      body: unknown
    }
    apiReq.query = Object.fromEntries(new URLSearchParams(search))
    if (match.paramId !== undefined) apiReq.query.id = match.paramId
    apiReq.cookies = parseCookies(req.headers.cookie)
    apiReq.body = await readJsonBody(req)

    console.log(`[api] ${req.method} ${pathname}`)
    await handler(apiReq, patchResponse(res))

    if (!res.writableEnded) {
      sendPlainError(res, 501, 'no_response', 'Handler produced no response.')
    }
  } catch (err) {
    console.error(`[api] ${req.method} ${pathname} failed:`, err)
    sendPlainError(res, 500, 'internal_error', 'Internal server error.')
  }
}

function quizquestApiPlugin(): Plugin {
  return {
    name: 'quizquest-api-dev',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void handleApiRequest(server, req, res, next)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Make .env / .env.local values (AUTH_SECRET, SUPERADMIN_*, …) visible to
  // the API handlers, which read process.env directly.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))

  return {
    plugins: [react(), quizquestApiPlugin()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      // Keep the vendor bundle separate so app updates stay cached.
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  }
})
