export function sendJson(res, status, body) {
    res.status(status).json(body);
}
export function sendError(res, status, code, message) {
    res.status(status).json({ error: { code, message } });
}
export function methodNotAllowed(res, allow) {
    res.setHeader('Allow', allow.join(', '));
    sendError(res, 405, 'method_not_allowed', `Allowed: ${allow.join(', ')}`);
}
/**
 * Wraps a handler so unexpected failures (database down, missing env, …)
 * answer with a JSON error instead of a generic 500 page — on Vercel the
 * platform would otherwise swallow the message.
 */
export function withErrors(handler) {
    return async (req, res) => {
        try {
            await handler(req, res);
        }
        catch (err) {
            const e = err;
            if (typeof e?.status === 'number' && e.code && e.message) {
                if (!res.headersSent)
                    sendError(res, e.status, e.code, e.message);
            }
            else {
                console.error('[api] unhandled error:', err);
                if (!res.headersSent)
                    sendError(res, 500, 'internal_error', 'Internal server error.');
            }
        }
    };
}
/** Reads the parsed JSON body (Vercel parses it; the dev adapter does too). */
export function getJson(req) {
    const body = req.body;
    return body && typeof body === 'object' ? body : {};
}
export function parseCookies(header) {
    const out = {};
    if (!header)
        return out;
    for (const part of header.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1)
            continue;
        const key = part.slice(0, idx).trim();
        const value = part.slice(idx + 1).trim();
        if (key)
            out[key] = decodeURIComponent(value);
    }
    return out;
}
export function serializeCookie(name, value, opts = {}) {
    const bits = [`${name}=${encodeURIComponent(value)}`];
    bits.push(`Path=${opts.path ?? '/'}`);
    bits.push('HttpOnly');
    bits.push('SameSite=Lax');
    if (opts.secure)
        bits.push('Secure');
    if (opts.maxAgeSeconds !== undefined)
        bits.push(`Max-Age=${opts.maxAgeSeconds}`);
    return bits.join('; ');
}
export function setCookie(res, name, value, opts) {
    const existing = res.getHeader('Set-Cookie');
    const list = Array.isArray(existing) ? existing.map(String) : existing ? [String(existing)] : [];
    list.push(serializeCookie(name, value, opts));
    res.setHeader('Set-Cookie', list);
}
export function clearCookie(res, name, opts) {
    setCookie(res, name, '', { ...opts, maxAgeSeconds: 0 });
}
