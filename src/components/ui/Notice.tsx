import type { ReactNode } from 'react'
import { Info, CheckCircle2, TriangleAlert, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

type NoticeTone = 'info' | 'success' | 'warning' | 'brand'

const tones: Record<NoticeTone, { wrap: string; icon: string; Icon: typeof Info }> = {
  info: {
    wrap: 'border-sky-400/25 bg-sky-400/10 text-sky-200',
    icon: 'text-sky-300',
    Icon: Info,
  },
  success: {
    wrap: 'border-mint-400/25 bg-mint-400/10 text-mint-200',
    icon: 'text-mint-300',
    Icon: CheckCircle2,
  },
  warning: {
    wrap: 'border-gold-400/25 bg-gold-400/10 text-gold-200',
    icon: 'text-gold-300',
    Icon: TriangleAlert,
  },
  brand: {
    wrap: 'border-brand-500/30 bg-brand-500/10 text-brand-200',
    icon: 'text-brand-300',
    Icon: Sparkles,
  },
}

interface NoticeProps {
  children: ReactNode
  tone?: NoticeTone
  className?: string
}

export function Notice({ children, tone = 'info', className }: NoticeProps) {
  const { wrap, icon, Icon } = tones[tone]

  return (
    <div
      role="status"
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed', wrap, className)}
    >
      <Icon className={cn('mt-0.5 h-[18px] w-[18px] shrink-0', icon)} aria-hidden />
      <div>{children}</div>
    </div>
  )
}

export default Notice
