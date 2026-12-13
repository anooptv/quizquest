import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SectionProps {
  id?: string
  children: ReactNode
  className?: string
  /** Adds generous vertical rhythm (default true). */
  padded?: boolean
}

export function Section({ id, children, className, padded = true }: SectionProps) {
  return (
    <section
      id={id}
      className={cn('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', padded && 'py-20 lg:py-28', className)}
    >
      {children}
    </section>
  )
}

interface SectionHeadingProps {
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  align?: 'center' | 'left'
  className?: string
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'mb-14 flex flex-col gap-4',
        align === 'center' ? 'items-center text-center' : 'items-start text-left',
        className,
      )}
    >
      {eyebrow && <div>{eyebrow}</div>}
      <h2 className="text-display-xl font-semibold text-fg">{title}</h2>
      {subtitle && <p className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{subtitle}</p>}
    </div>
  )
}

export default Section
