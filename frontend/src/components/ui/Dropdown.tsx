import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useFloatingPanel } from '../../lib/useFloatingPanel'

export type DropdownOption<T extends string> = {
  value: T
  label: string
  color?: string
}

type Props<T extends string> = {
  value: T
  options: DropdownOption<T>[]
  onChange: (value: T) => void
  label: string
  placeholder?: string
  disabled?: boolean
  id?: string
  className?: string
  triggerClassName?: string
  menuWidth?: number
  tone?: 'default' | 'warm'
}

export function Dropdown<T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder = 'Select…',
  disabled,
  id,
  className,
  triggerClassName,
  menuWidth,
  tone = 'default',
}: Props<T>) {
  const { open, position, triggerRef, panelRef, openPanel, closePanel } = useFloatingPanel()
  const [activeIndex, setActiveIndex] = useState(0)
  const listId = useId()
  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined

  function openMenu() {
    if (disabled) return
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
    openPanel({
      estimatedHeight: Math.min(options.length * 38 + 12, 288),
      minWidth: menuWidth ?? 176,
    })
  }

  function choose(index: number) {
    const option = options[index]
    if (!option) return
    onChange(option.value)
    closePanel(true)
  }

  function onTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return

    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        openMenu()
      }
      return
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => (index + 1) % options.length)
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => (index - 1 + options.length) % options.length)
        break
      case 'Home':
        event.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(options.length - 1)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(activeIndex)
        break
      case 'Tab':
        closePanel()
        break
    }
  }

  // Keep the highlighted row visible while arrowing.
  useEffect(() => {
    if (!open) return
    const row = panelRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
    row?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex, panelRef])

  return (
    <div className={cn('relative', className)}>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        onClick={() => (open ? closePanel(true) : openMenu())}
        onKeyDown={onTriggerKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm text-fg transition-colors',
          tone === 'warm' ? 'border-line-warm bg-card-warm' : 'border-line bg-surface',
          'hover:border-brand-500/40 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/20 focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-60',
          open && 'border-brand-500/60 ring-2 ring-brand-500/15',
          triggerClassName,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.color && (
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: selected.color }}
            />
          )}
          <span className={cn('truncate', !selected && 'text-muted/70')}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>

      {open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            role="listbox"
            id={listId}
            aria-label={label}
            data-floating-panel="open"
            style={{ top: position.top, left: position.left, width: position.width }}
            className={cn(
              'animate-pop fixed z-[80] max-h-72 overflow-y-auto rounded-xl border p-1 shadow-2xl shadow-black/10 dark:shadow-black/50',
              tone === 'warm' ? 'border-line-warm bg-card-warm' : 'border-line bg-surface',
              position.placement === 'top' ? 'origin-bottom' : 'origin-top',
            )}
          >
            {options.map((option, index) => {
              const isSelected = option.value === value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  onPointerEnter={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                    index === activeIndex ? 'bg-surface-muted text-fg' : 'text-muted',
                    isSelected && 'font-medium',
                  )}
                >
                  {option.color && (
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: option.color }}
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && <Check className="size-3.5 shrink-0 text-brand-500" />}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}
