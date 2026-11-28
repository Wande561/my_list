import { differenceInCalendarDays, format, parseISO } from 'date-fns'

/** Formats a LocalDate string ("2026-11-28") the way a person would say it. */
export function formatDueDate(date: string): string {
  const due = parseISO(date)
  const today = new Date()
  const days = differenceInCalendarDays(due, today)

  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  if (days > 1 && days < 7) return format(due, 'EEE')
  return format(due, 'd MMM')
}

export function isOverdue(dueDate: string | null, status: string): boolean {
  if (!dueDate) return false
  if (status === 'COMPLETED') return false
  return parseISO(dueDate) < startOfToday()
}

function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}
