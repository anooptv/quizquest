import { cn } from '@/lib/utils'

export type AvatarTone = 'brand' | 'gold' | 'mint' | 'sky' | 'rose'

const tones: Record<AvatarTone, string> = {
  brand: 'bg-brand-gradient',
  gold: 'bg-gold-gradient',
  mint: 'bg-gradient-to-br from-mint-400 to-mint-600',
  sky: 'bg-gradient-to-br from-sky-400 to-blue-600',
  rose: 'bg-gradient-to-br from-pink-400 to-rose-600',
}

/** Soft tinted backgrounds used when the avatar shows an emoji instead. */
const emojiTones: Record<AvatarTone, string> = {
  brand: 'bg-brand-500/15 ring-brand-500/25',
  gold: 'bg-gold-400/15 ring-gold-400/25',
  mint: 'bg-mint-400/15 ring-mint-400/25',
  sky: 'bg-sky-400/15 ring-sky-400/25',
  rose: 'bg-pink-400/15 ring-pink-400/25',
}

const sizes = {
  sm: 'h-8 w-8 text-xs rounded-lg',
  md: 'h-10 w-10 text-sm rounded-xl',
  lg: 'h-14 w-14 text-lg rounded-2xl',
  xl: 'h-20 w-20 text-2xl rounded-3xl',
} as const

interface AvatarProps {
  name: string
  tone?: AvatarTone
  size?: keyof typeof sizes
  className?: string
  /** Emoji shown instead of initials (learner profile avatars). */
  emoji?: string
}

/** Maps a stored learner colour (`children.color`) to an avatar tone, safely. */
export function asAvatarTone(color: string): AvatarTone {
  return (Object.keys(tones) as AvatarTone[]).includes(color as AvatarTone) ? (color as AvatarTone) : 'brand'
}

export function Avatar({ name, tone = 'brand', size = 'md', className, emoji }: AvatarProps) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center font-display font-semibold ring-1',
        emoji ? cn(emojiTones[tone], 'text-lg') : cn(tones[tone], 'text-white shadow-inner-hi ring-white/15'),
        sizes[size],
        className,
      )}
    >
      {emoji || initials || '?'}
    </span>
  )
}

export default Avatar
