import { addDays, format, nextDay, type Day } from 'date-fns'
import type { Category, TaskPriority } from '../features/tasks/types'

export type QuickAddResult = {
  title: string
  priority?: TaskPriority
  categoryId?: string
  dueDate?: string
}

const PRIORITIES: Record<string, TaskPriority> = {
  h: 'HIGH',
  high: 'HIGH',
  m: 'MEDIUM',
  medium: 'MEDIUM',
  l: 'LOW',
  low: 'LOW',
}

const WEEKDAYS: Record<string, Day> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
}

/**
 * Parses "Pay rent tomorrow !high #Personal" into task fields.
 * Unknown tokens are left in the title.
 */
export function parseQuickAdd(
  input: string,
  categories: Category[],
  now: Date = new Date(),
): QuickAddResult {
  let title = input
  let priority: TaskPriority | undefined
  let categoryId: string | undefined
  let dueDate: string | undefined

  title = title.replace(/!(high|medium|low|h|m|l)\b/gi, (match) => {
    priority = PRIORITIES[match.slice(1).toLowerCase()]
    return ''
  })

  title = title.replace(/#([\p{L}\p{N}_-]+)/gu, (match, name: string) => {
    const category = categories.find(
      (candidate) => candidate.name.toLowerCase() === name.toLowerCase(),
    )
    if (!category) return match
    categoryId = category.id
    return ''
  })

  const lower = title.toLowerCase()

  if (/\btomorrow\b/.test(lower)) {
    dueDate = format(addDays(now, 1), 'yyyy-MM-dd')
    title = title.replace(/\btomorrow\b/gi, '')
  } else if (/\btoday\b/.test(lower)) {
    dueDate = format(now, 'yyyy-MM-dd')
    title = title.replace(/\btoday\b/gi, '')
  } else if (/\bnext week\b/.test(lower)) {
    dueDate = format(addDays(now, 7), 'yyyy-MM-dd')
    title = title.replace(/\bnext week\b/gi, '')
  } else {
    for (const [name, day] of Object.entries(WEEKDAYS)) {
      const pattern = new RegExp(`\\b${name}\\b`, 'i')
      if (!pattern.test(title)) continue
      dueDate = format(nextDay(now, day), 'yyyy-MM-dd')
      title = title.replace(pattern, '')
      break
    }
  }

  title = title.replace(/\s+/g, ' ').trim()

  return { title, priority, categoryId, dueDate }
}
