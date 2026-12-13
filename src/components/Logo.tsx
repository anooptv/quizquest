import { cn } from '@/lib/utils'

type LogoSize = 'sm' | 'md' | 'lg'

const markSizes: Record<LogoSize, string> = {
  sm: 'h-8 w-8 rounded-[10px]',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-14 w-14 rounded-2xl',
}

const wordSizes: Record<LogoSize, string> = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
}

interface MarkProps {
  className?: string
  /** Draw the gradient tile behind the glyph (default true). */
  tile?: boolean
}

/** The QuizQuest glyph: a "Q" that doubles as a quest path, with a gold spark. */
export function LogoMark({ className, tile = true }: MarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('block', className)}
      role="img"
      aria-label="QuizQuest Kids logo"
    >
      <defs>
        <linearGradient id="qq-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c5cff" />
          <stop offset="55%" stopColor="#5685ff" />
          <stop offset="100%" stopColor="#3bc9ff" />
        </linearGradient>
      </defs>
      {tile && <rect x="2" y="2" width="60" height="60" rx="17" fill="url(#qq-tile)" />}
      <path
        d="M 32.88 43.49 A 15 15 0 1 1 43.77 31.60"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path d="M 36 36 L 49 49" fill="none" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M 52 6 L 54.3 11.7 L 59 14 L 54.3 16.3 L 52 22 L 49.7 16.3 L 45 14 L 49.7 11.7 Z" fill="#ffca4d" />
    </svg>
  )
}

interface LogoProps {
  size?: LogoSize
  className?: string
  /** Show the "QuizQuest Kids" wordmark next to the mark. */
  showWordmark?: boolean
}

export function Logo({ size = 'md', className, showWordmark = true }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={cn('shrink-0 drop-shadow-[0_4px_14px_rgb(124_92_255/0.45)]', markSizes[size])} />
      {showWordmark && (
        <span className={cn('font-display font-semibold leading-none tracking-tight', wordSizes[size])}>
          <span className="text-fg">QuizQuest</span>
          <span className="text-gradient-gold ml-1">Kids</span>
        </span>
      )}
    </span>
  )
}

export default Logo
