/**
 * Tiny class-name joiner (no runtime dependency).
 * cn('a', condition && 'b', ['c']) -> 'a b c'
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

/** Formats a SQLite `CURRENT_TIMESTAMP` value (UTC) as a local date-time. */
export function formatDbTime(timestamp: string): string {
  const iso = timestamp.includes('T') ? timestamp : `${timestamp.replace(' ', 'T')}Z`
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString()
}
