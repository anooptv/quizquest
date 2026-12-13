import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  /** Adds the premium hover lift + brand border glow. */
  interactive?: boolean
  /** Removes default padding so you can compose your own inner layout. */
  flush?: boolean
}

export function Card({ children, interactive, flush, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'surface-card transition-all duration-300 ease-out-expo',
        !flush && 'p-6',
        interactive &&
          'group cursor-pointer hover:-translate-y-1.5 hover:border-brand-500/40 hover:shadow-[0_2px_4px_rgb(4_4_20/0.35),0_28px_56px_-24px_rgb(124_92_255/0.5)]',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export default Card
