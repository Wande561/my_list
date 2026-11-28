import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/cn'
import { useFloatingPanel } from '../../lib/useFloatingPanel'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const PANEL_WIDTH = 292

type Props = {
  value: string | null
  onChange: (value: string | null) => void
  label?: string
  id?: string
  className?: string
  disabled?: boolean
}

export function DatePicker({ value, onChange, label = 'Due date', id, className, disabled }: Props) {
  const { open, position, triggerRef, panelRef, openPanel, closePanel } = useFloatingPanel()
  const selected = value ? parseISO(value) : null
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(selected ?? new Date()))
  const [cursor, setCursor] = useState<Date>(selected ?? new Date())

  function openPicker() {
    if (disabled) return
    const base = selected ?? new Date()
    setViewMonth(startOfMonth(base))
    setCursor(base)
    openPanel({ estimatedHeight: 360, width: PANEL_WIDTH })
  }

  // Focus the panel so arrow keys work, and follow the cursor across months.
  useEffect(() => {
    if (open) panelRef.current?.focus()
  }, [open, panelRef])

  useEffect(() => {
    if (!open) return
    if (!isSameMonth(cursor, viewMonth)) setViewMonth(startOfMonth(cursor))
  }, [cursor, open, viewMonth])

  function select(date: Date) {
    onChange(format(date, 'yyyy-MM-dd'))
    closePanel(true)
  }

  function onPanelKeyDown(event: React.KeyboardEvent) {
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        setCursor((date) => addDays(date, -1))
        break
      case 'ArrowRight':
        event.preventDefault()
        setCursor((date) => addDays(date, 1))
        break
      case 'ArrowUp':
        event.preventDefault()
        setCursor((date) => addDays(date, -7))
        break
      case 'ArrowDown':
        event.preventDefault()
        setCursor((date) => addDays(date, 7))
        break
      case 'PageUp':
        event.preventDefault()
        setCursor((date) => subMonths(date, 1))
        break
      case 'PageDown':
        event.preventDefault()
        setCursor((date) => addMonths(date, 1))
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        select(cursor)
        break
    }
  }

  const gridStart = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })

  return (
    <div className={cn('relative', className)}>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        onClick={() => (open ? closePanel(true) : openPicker())}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            openPicker()
          }
        }}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-sm transition-colors',
          'hover:border-brand-500/40 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/20 focus-visible:outline-none',
          open && 'border-brand-500/60 ring-2 ring-brand-500/15',
        )}
      >
        <CalendarDays className="size-4 shrink-0 text-muted" />
        <span className={cn('flex-1 truncate', !selected && 'text-muted/70')}>
          {selected ? format(selected, 'd MMM yyyy') : 'No due date'}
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
            role="dialog"
            aria-modal="false"
            aria-label="Choose a due date"
            tabIndex={-1}
            data-floating-panel="open"
            style={{ top: position.top, left: position.left, width: PANEL_WIDTH }}
            onKeyDown={onPanelKeyDown}
            className={cn(
              'animate-pop fixed z-[80] rounded-xl border border-line bg-surface p-3 shadow-2xl shadow-black/10 dark:shadow-black/50 focus:outline-none',
              position.placement === 'top' ? 'origin-bottom' : 'origin-top',
            )}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewMonth((month) => subMonths(month, 1))}
                aria-label="Previous month"
                className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-fg"
              >
                <ChevronLeft className="size-4" />
              </button>
              <p className="text-sm font-semibold text-fg">{format(viewMonth, 'MMMM yyyy')}</p>
              <button
                type="button"
                onClick={() => setViewMonth((month) => addMonths(month, 1))}
                aria-label="Next month"
                className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-fg"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold tracking-wide text-muted/70 uppercase">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1">
                  {day}
                </span>
              ))}
            </div>

            <div className="mt-0.5 grid grid-cols-7 gap-0.5">
              {days.map((day) => {
                const isSelected = selected ? isSameDay(day, selected) : false
                const isToday = isSameDay(day, new Date())
                const inMonth = isSameMonth(day, viewMonth)
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => select(day)}
                    onPointerEnter={() => setCursor(day)}
                    aria-label={format(day, 'd MMMM yyyy')}
                    aria-pressed={isSelected}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-lg text-xs transition-colors',
                      isSelected
                        ? 'bg-brand-500 font-semibold text-[#180f04]'
                        : cn(
                            'hover:bg-surface-muted',
                            inMonth ? 'text-fg' : 'text-muted/40',
                            isToday && 'ring-1 ring-brand-500/50 ring-inset',
                            !isSelected && isSameDay(day, cursor) && 'bg-surface-muted',
                          ),
                    )}
                  >
                    {format(day, 'd')}
                  </button>
                )
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
              <button
                type="button"
                onClick={() => {
                  onChange(null)
                  closePanel(true)
                }}
                className="rounded-lg px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-fg"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => select(new Date())}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-soft-fg transition-colors hover:bg-brand-soft"
              >
                Today
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
