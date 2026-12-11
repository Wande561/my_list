import { api } from '../../lib/api'
import type { Category, Task } from '../tasks/types'

export type ExportData = {
  exportedAt: string
  lists: Category[]
  tasks: Task[]
}

export function fetchExport(): Promise<ExportData> {
  return api<ExportData>('/export')
}

export async function downloadExport() {
  const data = await fetchExport()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `my-list-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
