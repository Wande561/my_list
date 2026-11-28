import { api } from '../../lib/api'
import type { TaskPriority, TaskStatus } from '../tasks/types'

export type CategoryCount = {
  id: string | null
  name: string
  color: string
  count: number
}

export type TrendPoint = {
  date: string
  created: number
  completed: number
}

export type Stats = {
  total: number
  open: number
  completed: number
  overdue: number
  dueToday: number
  completedToday: number
  byStatus: Record<TaskStatus, number>
  byPriority: Record<TaskPriority, number>
  byCategory: CategoryCount[]
  trend: TrendPoint[]
}

export function fetchStats(days: number): Promise<Stats> {
  return api<Stats>(`/stats?days=${days}`)
}
