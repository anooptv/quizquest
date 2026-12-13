import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'white' | 'glass'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-gradient text-white shadow-glow-brand hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:brightness-100',
  gold: 'bg-gold-gradient text-[#3d2402] shadow-glow-gold hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0',
  secondary:
    'bg-raised text-fg border border-line hover:border-brand-500/50 hover:bg-brand-500/10 hover:-translate-y-0.5 active:translate-y-0',
  outline:
    'border border-brand-500/40 text-brand-300 bg-brand-500/5 hover:bg-brand-500/15 hover:text-white hover:-translate-y-0.5 active:translate-y-0',
  ghost: 'text-muted hover:text-fg hover:bg-raised',
  danger: 'bg-danger-500 text-white hover:bg-danger-600 hover:-translate-y-0.5 active:translate-y-0',
  white:
    'bg-white text-[#17172c] shadow-[0_10px_40px_-10px_rgb(0_0_0/0.45)] hover:bg-white/90 hover:-translate-y-0.5 active:translate-y-0',
  glass:
    'border border-white/30 bg-white/10 text-white hover:bg-white/20 hover:-translate-y-0.5 active:translate-y-0',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-[3.25rem] px-7 text-base rounded-xl gap-2.5',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  /** Render as a router link (internal navigation). */
  to?: string
  /** Render as an anchor (external navigation). */
  href?: string
  children: ReactNode
}

const base =
  'inline-flex items-center justify-center font-semibold leading-none select-none transition-all duration-200 ease-out-expo disabled:pointer-events-none disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400'

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth,
  to,
  href,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className)

  if (to) {
    return (
      <Link to={to} className={classes}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    )
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  )
}

export default Button
