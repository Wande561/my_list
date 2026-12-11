import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { ClipboardList, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button'
import { errorMessage } from '../../lib/api'
import { useHotkeys } from '../../lib/useHotkeys'
import { fetchCategories } from '../categories/api'
import { createTask, changeTaskStatus, deleteTask, fetchTasks, reorderTasks, updateTask } from './api'
import { FilterBar } from './FilterBar'
import { TaskDetailDrawer } from './TaskDetailDrawer'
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

function toPayload(task: Task): TaskPayload {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    recurrence: task.recurrence,
    dueDate: task.dueDate,
    remindAt: task.remindAt,
    categoryId: task.categoryId,
    parentId: task.parentId,
  }
}

export function TasksPage() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [dialog, setDialog] = useState<{ task?: Task } | null>(null)
  const [selected, setSelected] = useState<Task | null>(null)

  const filters: TaskFilters = {
    search: params.get('search') ?? '',
    status: (params.get('status') ?? '') as TaskStatus | '',
    priority: (params.get('priority') ?? '') as TaskPriority | '',
    categoryId: params.get('category') ?? '',
    sort: (params.get('sort') ?? 'createdAt') as SortField,
    direction: (params.get('direction') ??
      (params.get('sort') === 'position' ? 'asc' : 'desc')) as SortDirection,
    page: Number(params.get('page') ?? '0') || 0,
  }

  const manual = filters.sort === 'position'
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const categories = useQuery({ queryKey: ['categories'], queryFn: fetchCategories })
  const tasks = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => fetchTasks(filters, manual ? 100 : 20),
  })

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
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      setDialog(null)
      setSelected(null)
      toast.success(input.id ? 'Task updated' : 'Task created')
    },
  })

  const toggle = useMutation({
    mutationFn: (task: Task) =>
      changeTaskStatus(task.id, task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'),
    onSuccess: (updated) => {
      invalidateTasks()
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      setSelected((previous) => (previous && previous.id === updated.id ? updated : previous))
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const restore = useMutation({
    mutationFn: (payload: TaskPayload) => createTask(payload),
    onSuccess: () => {
      invalidateTasks()
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      toast.success('Task restored')
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  const reorder = useMutation({
    mutationFn: (orderedIds: string[]) => reorderTasks(orderedIds),
    onError: (error) => {
      invalidateTasks()
      toast.error(errorMessage(error))
    },
  })

  const remove = useMutation({
    mutationFn: (task: Task) => deleteTask(task.id),
    onSuccess: (_data, task) => {
      invalidateTasks()
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      setSelected((previous) => (previous?.id === task.id ? null : previous))
      toast.success(`Deleted "${task.title}"`, {
        duration: 6000,
        action: { label: 'Undo', onClick: () => restore.mutate(toPayload(task)) },
      })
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
    remove.mutate(task)
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    const content = tasks.data?.content
    if (!manual || !over || active.id === over.id || !content) return

    const from = content.findIndex((task) => task.id === active.id)
    const to = content.findIndex((task) => task.id === over.id)
    if (from < 0 || to < 0) return

    const next = arrayMove(content, from, to)
    queryClient.setQueryData(['tasks', filters], { ...tasks.data!, content: next })
    reorder.mutate(next.map((task) => task.id))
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

  useHotkeys({
    onNew: () => {
      if (!dialog && !selected) openCreate()
    },
    onSearch: () => document.getElementById('task-search')?.focus(),
  })

  const page = tasks.data?.page ?? filters.page
  const totalPages = tasks.data?.totalPages ?? 0

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 bg-canvas/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 pt-6 pb-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="flex min-w-0 items-center gap-2.5 text-xl font-semibold tracking-[0.16em] uppercase text-fg sm:text-2xl md:text-3xl">
              {activeCategory && (
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activeCategory.color }}
                />
              )}
              <span className="truncate">{activeCategory?.name ?? 'Tasks'}</span>
            </h1>
            <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-muted ring-1 ring-line tabular-nums">
              {tasks.data?.totalElements ?? 0}
            </span>
          </div>

          <Button onClick={openCreate} title="New task (n)">
            <Plus className="size-4" />
            New task
            <kbd className="ml-1 hidden rounded-full border border-current/30 px-1.5 text-[10px] font-medium opacity-70 sm:inline">
              n
            </kbd>
          </Button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-5 pb-8 lg:px-8">
        <FilterBar
          filters={filters}
          categories={categories.data ?? []}
          onChange={updateFilters}
          onClear={() => updateFilters({ search: '', status: '', priority: '', categoryId: '' })}
        />

        <div className="mt-5">
          {tasks.isPending && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="h-40 animate-pulse rounded-2xl border border-line bg-surface"
                />
              ))}
            </div>
          )}

          {tasks.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              <p className="font-medium">Could not load tasks</p>
              <p className="mt-1 opacity-90">{errorMessage(tasks.error)}</p>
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
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/50 px-6 py-16 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-soft-fg">
                <ClipboardList className="size-6" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-fg">
                {hasFilters ? 'Nothing matches those filters' : 'No tasks yet'}
              </h2>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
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
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext
                  items={tasks.data.content.map((task) => task.id)}
                  strategy={rectSortingStrategy}
                >
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {tasks.data.content.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        busy={toggle.isPending && toggle.variables?.id === task.id}
                        draggable={manual}
                        onOpen={setSelected}
                        onToggle={(value) => toggle.mutate(value)}
                        onEdit={openEdit}
                        onDelete={onDelete}
                      />
                    ))}

                    <li>
                      <button
                        type="button"
                        onClick={openCreate}
                        className="flex h-full min-h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-muted transition-colors hover:border-brand-500/50 hover:bg-brand-soft/40 hover:text-brand-soft-fg"
                      >
                        <Plus className="size-5" />
                        <span className="text-xs font-medium">Add task</span>
                      </button>
                    </li>
                  </ul>
                </SortableContext>
              </DndContext>

              {manual && (
                <p className="mt-3 text-xs text-muted">
                  Drag the grip handle on a card to set the order. It saves automatically.
                </p>
              )}

              {!manual && totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between text-sm text-muted">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 0}
                    onClick={() => updateFilters({ page: page - 1 })}
                  >
                    Previous
                  </Button>
                  <span className="text-xs">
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

      {selected && (
        <TaskDetailDrawer
          task={selected}
          onClose={() => setSelected(null)}
          onEdit={(task) => openEdit(task)}
          onDelete={onDelete}
          onToggle={(task) => toggle.mutate(task)}
        />
      )}
    </div>
  )
}
