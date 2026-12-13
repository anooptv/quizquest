import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type BadgeTone = 'brand' | 'gold' | 'mint' | 'neutral' | 'danger' | 'sky'

const tones: Record<BadgeTone, string> = {
  brand: 'bg-brand-500/15 text-brand-300 border-brand-500/25',
  gold: 'bg-gold-400/15 text-gold-300 border-gold-400/25',
  mint: 'bg-mint-400/10 text-mint-300 border-mint-400/25',
  neutral: 'bg-raised text-muted border-line',
  danger: 'bg-danger-500/15 text-danger-400 border-danger-500/25',
  sky: 'bg-sky-400/10 text-sky-300 border-sky-400/25',
}

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  className?: string
  icon?: ReactNode
}

export function Badge({ children, tone = 'brand', className, icon }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  )
}

export default Badge
