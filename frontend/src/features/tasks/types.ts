export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH'
export type Recurrence = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY'
export type SortField =
  | 'createdAt'
  | 'updatedAt'
  | 'dueDate'
  | 'title'
  | 'priority'
  | 'status'
  | 'position'
export type SortDirection = 'asc' | 'desc'

export type Task = {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  recurrence: Recurrence
  dueDate: string | null
  remindAt: string | null
  parentId: string | null
  categoryId: string | null
  categoryName: string | null
  categoryColor: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type Category = {
  id: string
  name: string
  color: string
}

export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type TaskFilters = {
  search: string
  status: TaskStatus | ''
  priority: TaskPriority | ''
  categoryId: string
  sort: SortField
  direction: SortDirection
  page: number
}

export type TaskPayload = {
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  recurrence: Recurrence
  dueDate: string | null
  remindAt: string | null
  parentId: string | null
  categoryId: string | null
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
}

export const RECURRENCE_LABELS: Record<Recurrence, string> = {
  NONE: 'Does not repeat',
  DAILY: 'Daily',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
}
