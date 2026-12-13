import { cn } from '@/lib/utils'

type ProgressTone = 'brand' | 'gold' | 'mint'

const tones: Record<ProgressTone, string> = {
  brand: 'bg-brand-gradient',
  gold: 'bg-gold-gradient',
  mint: 'bg-gradient-to-r from-mint-500 to-mint-300',
}

interface ProgressBarProps {
  value: number
  tone?: ProgressTone
  className?: string
  label?: string
}

export function ProgressBar({ value, tone = 'brand', className, label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-raised', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-700 ease-out-expo', tones[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export default ProgressBar
