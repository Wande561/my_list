import { api } from '../../lib/api'
import type { Category } from '../tasks/types'

export function fetchCategories(): Promise<Category[]> {
  return api<Category[]>('/categories')
}

export function createCategory(payload: { name: string; color: string }): Promise<Category> {
  return api<Category>('/categories', { method: 'POST', json: payload })
}

export function updateCategory(
  id: string,
  payload: { name: string; color: string },
): Promise<Category> {
  return api<Category>(`/categories/${id}`, { method: 'PUT', json: payload })
}

export function deleteCategory(id: string): Promise<void> {
  return api<void>(`/categories/${id}`, { method: 'DELETE' })
}
