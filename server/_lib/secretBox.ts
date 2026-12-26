/**
 * Reversible secret storage for kid login passwords (Phase 2c decision).
 *
 * Parents must be able to READ the password back ("share it with your kid"),
 * so scrypt hashing is wrong here — a DB dump alone must still not leak the
 * password, hence AES-256-GCM with a key derived from AUTH_SECRET.
 *
 * Format: `v1.<iv-b64url>.<tag-b64url>.<ciphertext-b64url>`
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { env } from './env.js'

let cachedKey: Buffer | null = null

function boxKey(): Buffer {
  if (!cachedKey) {
    // Domain-separated derivation so this key is never the JWT signing key.
    cachedKey = createHash('sha256').update(`quizquest-secret-box:${env.authSecret}`).digest()
  }
  return cachedKey
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', boxKey(), iv)
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return `v1.${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${ct.toString('base64url')}`
}

export function decryptSecret(stored: string): string | null {
  try {
    const [version, ivB64, tagB64, ctB64] = stored.split('.')
    if (version !== 'v1' || !ivB64 || !tagB64 || !ctB64) return null
    const decipher = createDecipheriv('aes-256-gcm', boxKey(), Buffer.from(ivB64, 'base64url'))
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'))
    const plain = Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64url')), decipher.final()])
    return plain.toString('utf8')
  } catch {
    return null
  }
}

/** Constant-time password check against the stored ciphertext. */
export function secretMatches(plain: string, stored: string): boolean {
  const decrypted = decryptSecret(stored)
  if (decrypted === null) return false
  const a = Buffer.from(decrypted, 'utf8')
  const b = Buffer.from(plain, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}
