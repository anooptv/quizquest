import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Eye, EyeOff, CircleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

const fieldBase =
  'w-full rounded-xl border bg-raised px-4 text-fg placeholder:text-subtle transition-all duration-200 ' +
  'focus:border-brand-500/60 focus:ring-4 focus:ring-brand-500/15 focus:outline-none ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

const fieldSizes = {
  md: 'h-12 text-sm',
  lg: 'h-[3.375rem] text-base',
} as const

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export function Input({ className, invalid, ...rest }: InputProps) {
  return (
    <input
      className={cn(
        fieldBase,
        fieldSizes.md,
        invalid ? 'border-danger-500/60 focus:border-danger-500 focus:ring-danger-500/15' : 'border-line',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  )
}

interface TextFieldProps extends InputProps {
  label: string
  hint?: ReactNode
  error?: string
  /** Decorative icon rendered inside the field, on the left. */
  leadingIcon?: ReactNode
}

export function TextField({ label, hint, error, leadingIcon, id, className, ...rest }: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = `${inputId}-hint`

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={inputId} className="block text-sm font-semibold text-fg">
        {label}
      </label>
      <div className="relative">
        {leadingIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-subtle">
            {leadingIcon}
          </span>
        )}
        <Input
          id={inputId}
          invalid={Boolean(error)}
          aria-describedby={hint || error ? hintId : undefined}
          className={leadingIcon ? 'pl-11' : undefined}
          {...rest}
        />
      </div>
      {error ? (
        <p id={hintId} className="flex items-center gap-1.5 text-xs font-medium text-danger-400">
          <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'leadingIcon'> {}

export function PasswordField({ className, ...rest }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={cn('space-y-1.5', className)}>
      <PasswordLabelAndInput visible={visible} onToggle={() => setVisible((v) => !v)} {...rest} />
    </div>
  )
}

/** Splits label + input + hint so the toggle button can live inside the field. */
function PasswordLabelAndInput({
  visible,
  onToggle,
  label,
  hint,
  error,
  id,
  ...rest
}: PasswordFieldProps & { visible: boolean; onToggle: () => void }) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = `${inputId}-hint`

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-semibold text-fg">
        {label}
      </label>
      <div className="relative">
        <Input
          id={inputId}
          type={visible ? 'text' : 'password'}
          invalid={Boolean(error)}
          aria-describedby={hint || error ? hintId : undefined}
          className="pr-12"
          {...rest}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-subtle transition-colors hover:text-fg"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      {error ? (
        <p id={hintId} className="flex items-center gap-1.5 text-xs font-medium text-danger-400">
          <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export default Input
