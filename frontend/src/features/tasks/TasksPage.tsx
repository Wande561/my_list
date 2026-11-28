import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ClipboardList, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { errorMessage } from '../../lib/api'
import { fetchCategories } from '../categories/api'
import { createTask, changeTaskStatus, deleteTask, fetchTasks, updateTask } from './api'
import { FilterBar } from './FilterBar'
import { TaskFormDialog } from './TaskFormDialog'
import { TaskRow } from './TaskRow'
import type {
  SortDirection,
  SortField,
  Task,
  TaskFilters,
  TaskPayload,
  TaskPriority,
  TaskStatus,
} from './types'

export function TasksPage() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [dialog, setDialog] = useState<{ task?: Task } | null>(null)

  const filters: TaskFilters = {
    search: params.get('search') ?? '',
    status: (params.get('status') ?? '') as TaskStatus | '',
    priority: (params.get('priority') ?? '') as TaskPriority | '',
    categoryId: params.get('category') ?? '',
    sort: (params.get('sort') ?? 'createdAt') as SortField,
    direction: (params.get('direction') ?? 'desc') as SortDirection,
    page: Number(params.get('page') ?? '0') || 0,
  }

  const categories = useQuery({ queryKey: ['categories'], queryFn: fetchCategories })
  const tasks = useQuery({ queryKey: ['tasks', filters], queryFn: () => fetchTasks(filters) })

  const updateFilters = useCallback(
    (patch: Partial<TaskFilters>) => {
      setParams((previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(patch)) {
          const param = key === 'categoryId' ? 'category' : key
          if (value === '' || value === null || value === undefined) next.delete(param)
          else next.set(param, String(value))
        }
        if (!('page' in patch)) next.delete('page')
        return next
      })
    },
    [setParams],
  )

  const invalidateTasks = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
    [queryClient],
  )

  const save = useMutation({
    mutationFn: (input: { id?: string; payload: TaskPayload }) =>
      input.id ? updateTask(input.id, input.payload) : createTask(input.payload),
    onSuccess: (_task, input) => {
      invalidateTasks()
      setDialog(null)
      toast.success(input.id ? 'Task updated' : 'Task created')
    },
  })

  const toggle = useMutation({
    mutationFn: (task: Task) =>
      changeTaskStatus(task.id, task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'),
    onSuccess: invalidateTasks,
    onError: (error) => toast.error(errorMessage(error)),
  })

  const remove = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      invalidateTasks()
      toast.success('Task deleted')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const activeCategory = categories.data?.find((category) => category.id === filters.categoryId)
  const hasFilters =
    Boolean(filters.search) ||
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    Boolean(filters.categoryId)

  function onDelete(task: Task) {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      remove.mutate(task.id)
    }
  }

  function openCreate() {
    save.reset()
    setDialog({})
  }

  function openEdit(task: Task) {
    save.reset()
    setDialog({ task })
  }

  function closeDialog() {
    save.reset()
    setDialog(null)
  }

  const page = tasks.data?.page ?? filters.page
  const totalPages = tasks.data?.totalPages ?? 0

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-slate-200 bg-white/80 px-5 py-4 backdrop-blur lg:px-8">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900">
              {activeCategory && (
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activeCategory.color }}
                />
              )}
              <span className="truncate">{activeCategory?.name ?? 'All tasks'}</span>
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {tasks.data ? `${tasks.data.totalElements} ${tasks.data.totalElements === 1 ? 'task' : 'tasks'}` : 'Loading…'}
            </p>
          </div>

          <Button onClick={openCreate}>
            <Plus className="size-4" />
            New task
          </Button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-5 lg:px-8">
        <FilterBar
          filters={filters}
          categories={categories.data ?? []}
          onChange={updateFilters}
          onClear={() => updateFilters({ search: '', status: '', priority: '', categoryId: '' })}
        />

        <div className="mt-5">
          {tasks.isPending && (
            <div className="space-y-2">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="h-[86px] animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          )}

          {tasks.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
              <p className="font-medium">Could not load tasks</p>
              <p className="mt-1 text-red-700">{errorMessage(tasks.error)}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => tasks.refetch()}
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          )}

          {tasks.data && tasks.data.content.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <ClipboardList className="size-6" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">
                {hasFilters ? 'Nothing matches those filters' : 'No tasks yet'}
              </h2>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                {hasFilters
                  ? 'Try a different search, priority or status.'
                  : 'Add your first task and start clearing your head.'}
              </p>
              {hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() =>
                    updateFilters({ search: '', status: '', priority: '', categoryId: '' })
                  }
                >
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" className="mt-4" onClick={openCreate}>
                  <Plus className="size-3.5" />
                  New task
                </Button>
              )}
            </div>
          )}

          {tasks.data && tasks.data.content.length > 0 && (
            <>
              <ul className="space-y-2">
                {tasks.data.content.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    busy={toggle.isPending && toggle.variables?.id === task.id}
                    onToggle={(value) => toggle.mutate(value)}
                    onEdit={openEdit}
                    onDelete={onDelete}
                  />
                ))}
              </ul>

              {totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between text-sm text-slate-600">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 0}
                    onClick={() => updateFilters({ page: page - 1 })}
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-slate-500">
                    Page {page + 1} of {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page + 1 >= totalPages}
                    onClick={() => updateFilters({ page: page + 1 })}
                  >
                    Next
                  </Button>
                </div>
              )}

              {toggle.isPending && (
                <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2">
                  <Spinner className="size-4" />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {dialog && (
        <TaskFormDialog
          task={dialog.task}
          categories={categories.data ?? []}
          defaultCategoryId={filters.categoryId}
          pending={save.isPending}
          error={save.error ? errorMessage(save.error) : null}
          onClose={closeDialog}
          onSubmit={(payload) => save.mutate({ id: dialog.task?.id, payload })}
        />
      )}
    </div>
  )
}
