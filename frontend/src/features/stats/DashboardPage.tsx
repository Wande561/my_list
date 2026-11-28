import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ListTodo,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../../lib/cn'
import { fetchStats } from './api'
import { formatDueDate, isOverdue } from '../../lib/date'
import { fetchTasks } from '../tasks/api'
import { PRIORITY_LABELS, type TaskStatus } from '../tasks/types'

const STATUS_COLORS: Record<TaskStatus, string> = {
  PENDING: '#52525b',
  IN_PROGRESS: '#f97316',
  COMPLETED: '#34d399',
}

const STATUS_NAMES: Record<TaskStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
}

const RANGES = [7, 14, 30]

const tooltipStyle = {
  backgroundColor: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 12,
  color: 'var(--fg)',
  fontSize: 12,
  boxShadow: '0 18px 40px -18px rgb(0 0 0 / 0.6)',
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
}: {
  label: string
  value: number
  hint: string
  icon: LucideIcon
  tone?: 'default' | 'danger' | 'success' | 'warning'
}) {
  const tones = {
    default: 'bg-brand-soft text-brand-soft-fg',
    danger: 'bg-red-500/10 text-red-600 dark:text-red-400',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 xl:p-5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">{label}</p>
        <span className={cn('flex size-8 items-center justify-center rounded-full', tones[tone])}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-4xl font-semibold tracking-tight text-fg tabular-nums">{value}</p>
      <p className="mt-1.5 text-xs text-muted">{hint}</p>
    </div>
  )
}

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-surface p-5', className)}>
      <h2 className="text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function DashboardPage() {
  const [days, setDays] = useState(14)

  const stats = useQuery({ queryKey: ['stats', days], queryFn: () => fetchStats(days) })
  const upcoming = useQuery({
    queryKey: ['tasks', 'upcoming'],
    queryFn: () =>
      fetchTasks({
        search: '',
        status: '',
        priority: '',
        categoryId: '',
        sort: 'dueDate',
        direction: 'asc',
        page: 0,
      }),
  })

  if (stats.isPending) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-8">
        <div className="h-9 w-52 animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((card) => (
            <div key={card} className="h-32 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      </div>
    )
  }

  if (stats.isError || !stats.data) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-8">
        <p className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-700 dark:text-red-300">
          Could not load your dashboard.
        </p>
      </div>
    )
  }

  const data = stats.data
  const statusData = (Object.keys(data.byStatus) as TaskStatus[]).map((status) => ({
    name: STATUS_NAMES[status],
    value: data.byStatus[status],
    color: STATUS_COLORS[status],
  }))
  const completionRate = data.total === 0 ? 0 : Math.round((data.completed / data.total) * 100)
  const nextTasks = (upcoming.data?.content ?? [])
    .filter((task) => task.status !== 'COMPLETED')
    .slice(0, 5)

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-[0.16em] uppercase text-fg sm:text-2xl md:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            {data.open === 0
              ? 'Nothing open — enjoy the quiet.'
              : `${data.open} open ${data.open === 1 ? 'task' : 'tasks'} across your list.`}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1 text-xs">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDays(range)}
              className={cn(
                'rounded-full px-3 py-1.5 font-semibold transition-colors',
                days === range
                  ? 'bg-brand-soft text-brand-soft-fg'
                  : 'text-muted hover:bg-surface-muted hover:text-fg',
              )}
            >
              {range}d
            </button>
          ))}
        </div>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Open"
          value={data.open}
          hint={`${data.byStatus.PENDING} pending · ${data.byStatus.IN_PROGRESS} in progress`}
          icon={ListTodo}
        />
        <StatCard
          label="Completed today"
          value={data.completedToday}
          hint={`${data.completed} completed all time`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Overdue"
          value={data.overdue}
          hint={data.overdue === 0 ? 'All caught up' : 'Past due and still open'}
          icon={AlertTriangle}
          tone={data.overdue > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="Due today"
          value={data.dueToday}
          hint="Due before midnight"
          icon={CalendarClock}
          tone={data.dueToday > 0 ? 'warning' : 'default'}
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card title={`Activity — last ${days} days`} className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data.trend} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="createdFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => format(parseISO(value), 'd MMM')}
                tick={{ fontSize: 11, fill: 'var(--muted)' }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'var(--muted)' }}
                axisLine={false}
                tickLine={false}
                width={38}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={(label) => format(parseISO(String(label)), 'EEE d MMM')}
              />
              <Area
                type="monotone"
                dataKey="created"
                name="Created"
                stroke="#f97316"
                strokeWidth={2}
                fill="url(#createdFill)"
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke="#34d399"
                strokeWidth={2}
                fill="url(#completedFill)"
              />
            </AreaChart>
          </ResponsiveContainer>

          <div className="mt-2 flex items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-brand-500" /> Created
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-400" /> Completed
            </span>
          </div>
        </Card>

        <Card title="Status split">
          {data.total === 0 ? (
            <p className="py-16 text-center text-sm text-muted">No tasks yet</p>
          ) : (
            <div className="relative">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={82}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-semibold text-fg tabular-nums">{completionRate}%</span>
                <span className="text-[10px] tracking-[0.14em] text-muted uppercase">complete</span>
              </div>

              <ul className="mt-2 space-y-1.5">
                {statusData.map((entry) => (
                  <li key={entry.name} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      {entry.name}
                    </span>
                    <span className="font-semibold text-fg tabular-nums">{entry.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card title="By category">
          {data.byCategory.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">No tasks yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(140, data.byCategory.length * 40)}>
              <BarChart
                data={data.byCategory}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={92}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-muted)' }} />
                <Bar dataKey="count" name="Tasks" radius={[0, 6, 6, 0]} barSize={16}>
                  {data.byCategory.map((category) => (
                    <Cell key={category.id ?? 'none'} fill={category.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Up next">
          {nextTasks.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">Nothing scheduled</p>
          ) : (
            <ul className="divide-y divide-line">
              {nextTasks.map((task) => (
                <li key={task.id}>
                  <Link
                    to="/"
                    className="group flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-fg">{task.title}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                        {task.categoryName ?? 'Uncategorised'}
                        <span className="text-muted/50">·</span>
                        <span
                          className={cn(
                            isOverdue(task.dueDate, task.status) &&
                              'font-medium text-red-600 dark:text-red-400',
                          )}
                        >
                          {task.dueDate ? formatDueDate(task.dueDate) : 'No due date'}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                          task.priority === 'HIGH'
                            ? 'bg-brand-soft text-brand-soft-fg ring-brand-500/25'
                            : 'bg-surface-muted text-muted ring-line',
                        )}
                      >
                        {PRIORITY_LABELS[task.priority]}
                      </span>
                      <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Link
            to="/"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-500 dark:text-brand-400 dark:hover:text-brand-300"
          >
            View all tasks <ArrowRight className="size-3" />
          </Link>
        </Card>
      </div>
    </div>
  )
}
