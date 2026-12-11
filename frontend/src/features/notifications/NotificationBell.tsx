import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { Bell, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../../lib/cn'
import { errorMessage } from '../../lib/api'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from './api'

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const notifications = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotifications,
    refetchInterval: 60_000,
  })

  useEffect(() => {
    if (!open) return

    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['notifications'] })

  const markRead = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: invalidate,
    onError: (error) => toast.error(errorMessage(error)),
  })

  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidate,
    onError: (error) => toast.error(errorMessage(error)),
  })

  const items = notifications.data?.items ?? []
  const unread = notifications.data?.unread ?? 0

  function openItem(item: NotificationItem) {
    if (!item.read) markRead.mutate(item.id)
    setOpen(false)
    if (item.taskId) navigate(`/tasks?search=${encodeURIComponent(item.title)}`)
  }

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative flex size-10 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-surface-muted hover:text-fg"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] leading-4 font-bold text-canvas">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-pop absolute top-full right-0 z-50 mt-2 w-80 rounded-2xl border border-line bg-surface p-2 shadow-2xl">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="text-xs font-semibold text-fg">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-gold hover:bg-gold-soft"
              >
                <CheckCheck className="size-3" />
                Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs text-muted">
              No reminders yet. Set one when you edit a task.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => openItem(item)}
                    className={cn(
                      'flex w-full items-start gap-2 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-muted',
                      !item.read && 'bg-gold-soft/40',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-1.5 size-1.5 shrink-0 rounded-full',
                        item.read ? 'bg-transparent' : 'bg-gold',
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-fg">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted">
                        {item.body ?? 'Reminder'} ·{' '}
                        {formatDistanceToNow(parseISO(item.createdAt), { addSuffix: true })}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {items.length > 0 && (
            <p className="mt-1 px-2 pb-1 text-[10px] text-muted">
              Reminders are generated every minute while the app is running.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
