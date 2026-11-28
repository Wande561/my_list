import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useTheme, type Theme } from './ThemeProvider'

const options: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

export function ThemeToggle({
  className,
  placement = 'top',
}: {
  className?: string
  placement?: 'top' | 'bottom'
}) {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  const CurrentIcon = options.find((option) => option.value === theme)?.icon ?? Monitor

  useEffect(() => {
    if (!open) return

    function onPointerDown(event: MouseEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={container} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${theme}. Change theme`}
        title="Theme"
        className="inline-flex items-center gap-1.5 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-fg"
      >
        <CurrentIcon className="size-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Theme"
          className={cn(
            'absolute right-0 z-50 w-36 rounded-xl border border-line bg-surface p-1 shadow-lg',
            placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
          )}
        >
          {options.map((option) => {
            const Icon = option.icon
            const active = option.value === theme
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(option.value)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors',
                  active
                    ? 'bg-brand-soft text-brand-soft-fg'
                    : 'text-muted hover:bg-surface-muted hover:text-fg',
                )}
              >
                <Icon className="size-3.5" />
                {option.label}
                {active && <Check className="ml-auto size-3.5" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
