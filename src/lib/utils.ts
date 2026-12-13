/**
 * Tiny class-name joiner (no runtime dependency).
 * cn('a', condition && 'b', ['c']) -> 'a b c'
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
