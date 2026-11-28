import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const variants: Record<Variant, string> = {
  // High-contrast pill like the reference's "New Task" button.
  primary:
    'bg-fg text-canvas shadow-sm hover:opacity-90 focus-visible:outline-brand-500 disabled:opacity-50',
  accent:
    'bg-brand-500 text-[#180f04] shadow-sm hover:bg-brand-400 focus-visible:outline-brand-500 disabled:opacity-50',
  secondary:
    'border border-line bg-surface text-fg hover:border-brand-500/40 hover:bg-surface-muted focus-visible:outline-brand-500',
  ghost: 'text-muted hover:bg-surface-muted hover:text-fg focus-visible:outline-brand-500',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-red-600',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 rounded-full px-3 text-xs',
  md: 'h-10 rounded-full px-4 text-sm',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
}

export function Button({ variant = 'primary', size = 'md', className, ...props }: Props) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
