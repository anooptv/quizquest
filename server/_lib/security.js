import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { env } from './env.js';
/* -------------------------------- passwords -------------------------------- */
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
/** `scrypt$<salt-b64>$<hash-b64>` */
export function hashPassword(password) {
    const salt = randomBytes(16);
    const hash = scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
    return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(password, stored) {
    try {
        const [scheme, saltB64, hashB64] = stored.split('$');
        if (scheme !== 'scrypt' || !saltB64 || !hashB64)
            return false;
        const salt = Buffer.from(saltB64, 'base64');
        const expected = Buffer.from(hashB64, 'base64');
        const actual = scryptSync(password, salt, expected.length, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
        return timingSafeEqual(actual, expected);
    }
    catch {
        return false;
    }
}
/** Fixed hash used to keep login timing uniform when an email doesn't exist. */
let dummyHash = null;
export function verifyPasswordDummy(password) {
    if (!dummyHash)
        dummyHash = hashPassword('dummy-password-for-timing-equalisation');
    verifyPassword(password, dummyHash);
}
const ACCESS_TOKEN_TTL = '15m';
function secretKey() {
    return new TextEncoder().encode(env.authSecret);
}
export async function signAccessToken(claims) {
    return new SignJWT({ role: claims.role, name: claims.name, email: claims.email, imp: claims.imp })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(claims.sub)
        .setIssuedAt()
        .setIssuer('quizquest')
        .setAudience('quizquest-app')
        .setExpirationTime(ACCESS_TOKEN_TTL)
        .sign(secretKey());
}
export async function verifyAccessToken(token) {
    try {
        const { payload } = await jwtVerify(token, secretKey(), { issuer: 'quizquest', audience: 'quizquest-app' });
        if (!payload.sub)
            return null;
        const role = payload.role;
        if (role !== 'parent' && role !== 'superadmin')
            return null;
        return {
            sub: payload.sub,
            role,
            name: String(payload.name ?? ''),
            email: String(payload.email ?? ''),
            imp: payload.imp ? String(payload.imp) : undefined,
        };
    }
    catch {
        return null;
    }
}
/* ------------------------------ refresh tokens ------------------------------ */
export const REFRESH_COOKIE = 'qq_rt';
export const REFRESH_TTL_DAYS = 30;
export function newRefreshToken() {
    const token = randomBytes(32).toString('hex');
    return { token, hash: hashRefreshToken(token) };
}
export function hashRefreshToken(token) {
    return createHash('sha256').update(token).digest('hex');
}
export function refreshExpirySql() {
    // SQLite-compatible: current UTC time + N days.
    return `datetime('now', '+${REFRESH_TTL_DAYS} days')`;
}
