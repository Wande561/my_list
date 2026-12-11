import { api } from '../../lib/api'
import type { PageResponse, Task, TaskFilters, TaskPayload, TaskStatus } from './types'

export function fetchTasks(filters: TaskFilters, size = 20): Promise<PageResponse<Task>> {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.status) params.set('status', filters.status)
  if (filters.priority) params.set('priority', filters.priority)
  if (filters.categoryId) params.set('categoryId', filters.categoryId)
  params.set('sort', filters.sort)
  params.set('direction', filters.direction)
  params.set('page', String(filters.page))
  params.set('size', String(size))

  return api<PageResponse<Task>>(`/tasks?${params.toString()}`)
}

export function createTask(payload: TaskPayload): Promise<Task> {
  return api<Task>('/tasks', { method: 'POST', json: payload })
}

export function updateTask(id: string, payload: TaskPayload): Promise<Task> {
  return api<Task>(`/tasks/${id}`, { method: 'PUT', json: payload })
}

export function changeTaskStatus(id: string, status: TaskStatus): Promise<Task> {
  return api<Task>(`/tasks/${id}/status`, { method: 'PATCH', json: { status } })
}

export function fetchSubtasks(parentId: string): Promise<Task[]> {
  return api<Task[]>(`/tasks/${parentId}/subtasks`)
}

export function reorderTasks(orderedIds: string[]): Promise<void> {
  return api<void>('/tasks/order', { method: 'PATCH', json: { orderedIds } })
}

export function bulkUpdateStatus(ids: string[], status: TaskStatus): Promise<{ affected: number }> {
  return api<{ affected: number }>('/tasks/bulk/status', { method: 'PATCH', json: { ids, status } })
}

export function bulkMove(
  ids: string[],
  categoryId: string | null,
): Promise<{ affected: number }> {
  return api<{ affected: number }>('/tasks/bulk/move', { method: 'PATCH', json: { ids, categoryId } })
}

export function bulkDelete(ids: string[]): Promise<{ affected: number }> {
  return api<{ affected: number }>('/tasks/bulk/delete', { method: 'POST', json: { ids } })
}

export function deleteTask(id: string): Promise<void> {
  return api<void>(`/tasks/${id}`, { method: 'DELETE' })
}
