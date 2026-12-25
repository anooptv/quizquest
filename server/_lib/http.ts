import type { IncomingMessage, ServerResponse } from 'node:http'

/**
 * Minimal Vercel-compatible request type.
 * On Vercel, `@vercel/node` provides `VercelRequest` (an IncomingMessage with
 * parsed `query`, `cookies` and `body`). Locally, the Vite dev plugin in
 * `vite.config.ts` produces the same shape so handlers behave identically.
 */
export interface ApiRequest extends IncomingMessage {
  query: Record<string, string | string[]>
  cookies: Record<string, string>
  body: unknown
}

/** Minimal Vercel-compatible response (adds Express-style `status`/`json`). */
export interface ApiResponse extends ServerResponse {
  status(code: number): ApiResponse
  json(body: unknown): ApiResponse
}

export type Handler = (req: ApiRequest, res: ApiResponse) => void | Promise<void>

export interface ApiErrorBody {
  error: { code: string; message: string }
}

export function sendJson(res: ApiResponse, status: number, body: unknown): void {
  res.status(status).json(body)
}

export function sendError(res: ApiResponse, status: number, code: string, message: string): void {
  res.status(status).json({ error: { code, message } } satisfies ApiErrorBody)
}

export function methodNotAllowed(res: ApiResponse, allow: string[]): void {
  res.setHeader('Allow', allow.join(', '))
  sendError(res, 405, 'method_not_allowed', `Allowed: ${allow.join(', ')}`)
}

/**
 * Wraps a handler so unexpected failures (database down, missing env, …)
 * answer with a JSON error instead of a generic 500 page — on Vercel the
 * platform would otherwise swallow the message.
 */
export function withErrors(handler: Handler): Handler {
  return async (req, res) => {
    try {
      await handler(req, res)
    } catch (err) {
      const e = err as { status?: number; code?: string; message?: string }
      if (typeof e?.status === 'number' && e.code && e.message) {
        if (!res.headersSent) sendError(res, e.status, e.code, e.message)
      } else {
        console.error('[api] unhandled error:', err)
        if (!res.headersSent) sendError(res, 500, 'internal_error', 'Internal server error.')
      }
    }
  }
}

/** Reads the parsed JSON body (Vercel parses it; the dev adapter does too). */
export function getJson<T extends object>(req: ApiRequest): T {
  const body = req.body
  return body && typeof body === 'object' ? (body as T) : ({} as T)
}

/* ---------------------------------- cookies ---------------------------------- */

export interface CookieOptions {
  maxAgeSeconds?: number
  path?: string
  secure?: boolean
}

export function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(value)
  }
  return out
}

export function serializeCookie(name: string, value: string, opts: CookieOptions = {}): string {
  const bits = [`${name}=${encodeURIComponent(value)}`]
  bits.push(`Path=${opts.path ?? '/'}`)
  bits.push('HttpOnly')
  bits.push('SameSite=Lax')
  if (opts.secure) bits.push('Secure')
  if (opts.maxAgeSeconds !== undefined) bits.push(`Max-Age=${opts.maxAgeSeconds}`)
  return bits.join('; ')
}

export function setCookie(res: ApiResponse, name: string, value: string, opts?: CookieOptions): void {
  const existing = res.getHeader('Set-Cookie')
  const list = Array.isArray(existing) ? existing.map(String) : existing ? [String(existing)] : []
  list.push(serializeCookie(name, value, opts))
  res.setHeader('Set-Cookie', list)
}

export function clearCookie(res: ApiResponse, name: string, opts?: CookieOptions): void {
  setCookie(res, name, '', { ...opts, maxAgeSeconds: 0 })
}
