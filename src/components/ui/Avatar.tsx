import { cn } from '@/lib/utils'

export type AvatarTone = 'brand' | 'gold' | 'mint' | 'sky' | 'rose'

const tones: Record<AvatarTone, string> = {
  brand: 'bg-brand-gradient',
  gold: 'bg-gold-gradient',
  mint: 'bg-gradient-to-br from-mint-400 to-mint-600',
  sky: 'bg-gradient-to-br from-sky-400 to-blue-600',
  rose: 'bg-gradient-to-br from-pink-400 to-rose-600',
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
}

export function Avatar({ name, tone = 'brand', size = 'md', className }: AvatarProps) {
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
        'inline-flex shrink-0 select-none items-center justify-center font-display font-semibold text-white shadow-inner-hi ring-1 ring-white/15',
        tones[tone],
        sizes[size],
        className,
      )}
    >
      {initials || '?'}
    </span>
  )
}

export default Avatar
