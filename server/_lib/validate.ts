export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Coerces an unknown body value to a trimmed string. */
export function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 200
}

export function isValidName(name: string): boolean {
  return name.length >= 2 && name.length <= 80
}
