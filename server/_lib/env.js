/**
 * Environment configuration.
 *
 * Two deployment "regions" are supported:
 *  - dev region  : local `npm run dev` — SQLite file database, no VERCEL_* vars.
 *  - prod region : Vercel Functions (`VERCEL_REGION` is set by the platform),
 *                  database provided via Turso/libSQL connection env vars.
 *
 * Values are read through getters so they are evaluated per-request (the Vite
 * dev plugin loads `.env.local` into `process.env` before handlers run).
 */
const DEV_SECRET = 'quizquest-dev-secret-do-not-use-in-production';
function requireProdSecret() {
    const secret = process.env.AUTH_SECRET;
    if (secret)
        return secret;
    if (process.env.VERCEL) {
        // Fail closed: never sign tokens with a known development secret in prod.
        throw new Error('AUTH_SECRET is not set. Add it in Vercel project settings (see .env.example).');
    }
    console.warn('[auth] AUTH_SECRET is not set — using an insecure development secret.');
    return DEV_SECRET;
}
export const env = {
    /** `dev` when running locally, `prod` when running on Vercel. */
    get environment() {
        return process.env.VERCEL ? 'prod' : 'dev';
    },
    /** Platform region (`iad1`, `fra1`, …) or `local` for the dev region. */
    get region() {
        return process.env.VERCEL_REGION || 'local';
    },
    get isProd() {
        return Boolean(process.env.VERCEL);
    },
    /** Cookies are Secure only on real production deployments (HTTPS). */
    get cookieSecure() {
        return process.env.VERCEL_ENV === 'production';
    },
    get authSecret() {
        return requireProdSecret();
    },
    get superadminEmail() {
        return process.env.SUPERADMIN_EMAIL?.trim().toLowerCase() || undefined;
    },
    get superadminPassword() {
        return process.env.SUPERADMIN_PASSWORD || undefined;
    },
    get tursoUrl() {
        return process.env.TURSO_DATABASE_URL || undefined;
    },
    get tursoToken() {
        return process.env.TURSO_AUTH_TOKEN || undefined;
    },
    get sqlitePath() {
        return process.env.SQLITE_PATH || undefined;
    },
};
