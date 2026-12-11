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
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '../../lib/cn'
import { fetchStats } from './api'
import { formatDueDate, isOverdue } from '../../lib/date'
import { fetchTasks } from '../tasks/api'
import { PRIORITY_LABELS, type TaskStatus } from '../tasks/types'

const STATUS_COLORS: Record<TaskStatus, string> = {
  PENDING: '#5a544e',
  IN_PROGRESS: '#e5a54b',
  COMPLETED: '#34d399',
}

const STATUS_NAMES: Record<TaskStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
}

const RANGES = [7, 14, 30]

const GOLD = '#e5a54b'
const MINT = '#34d399'

const tooltipStyle = {
  backgroundColor: 'var(--card-warm)',
  border: '1px solid var(--line-warm)',
  borderRadius: 12,
  color: 'var(--fg)',
  fontSize: 12,
  boxShadow: '0 18px 40px -18px rgb(0 0 0 / 0.6)',
}

function StatGroup({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: number
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold sm:size-11">
        <Icon className="size-4.5 sm:size-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-muted sm:text-xs">{label}</p>
        <p className="text-xl font-semibold tracking-tight text-fg tabular-nums sm:text-2xl">
          {value}
        </p>
      </div>
    </div>
  )
}

function SummaryCard({
  children,
  footerIcon: FooterIcon,
  footerTitle,
  footerSubtitle,
  to,
  cta,
}: {
  children: ReactNode
  footerIcon: LucideIcon
  footerTitle: string
  footerSubtitle: string
  to: string
  cta: string
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line-warm bg-card-warm">
      <div className="grid grid-cols-2 gap-4 p-4 sm:gap-6 sm:p-5">{children}</div>
      <div className="flex items-center justify-between gap-4 border-t border-line-warm px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <FooterIcon className="mt-0.5 size-4 shrink-0 text-gold" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-fg">{footerTitle}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{footerSubtitle}</p>
          </div>
        </div>
        <Link
          to={to}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line-warm px-4 text-xs font-semibold text-fg transition-colors hover:border-gold/40 hover:text-gold"
        >
          {cta}
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </section>
  )
}

function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn('rounded-2xl border border-line-warm bg-card-warm p-5', className)}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-medium text-muted">{title}</h2>
        {action}
      </div>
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
      <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8">
        <div className="h-9 w-52 animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          {[0, 1].map((card) => (
            <div
              key={card}
              className="h-44 animate-pulse rounded-2xl border border-line-warm bg-card-warm"
            />
          ))}
        </div>
      </div>
    )
  }

  if (stats.isError || !stats.data) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-8">
        <p className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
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

  const todayKey = format(new Date(), 'yyyy-MM-dd')
  const week = data.trend.slice(-7)
  const completedWeek = week.reduce((sum, point) => sum + point.completed, 0)
  const createdWeek = week.reduce((sum, point) => sum + point.created, 0)
  const bestDay = week.reduce((best, point) => (point.completed > best.completed ? point : best), week[0])
  const bestDayLabel =
    bestDay && bestDay.completed > 0 ? format(parseISO(bestDay.date), 'EEE') : '—'
  const overdueTasks = (upcoming.data?.content ?? [])
    .filter(
      (task) =>
        task.status !== 'COMPLETED' && task.dueDate !== null && task.dueDate < todayKey,
    )
    .slice(0, 3)

  const openNudge =
    data.open === 0
      ? { title: 'All clear.', subtitle: 'Nothing open — add a task when you are ready.' }
      : {
          title: 'Keep the momentum.',
          subtitle: `${data.byStatus.PENDING} pending · ${data.byStatus.IN_PROGRESS} in progress.`,
        }

  const riskNudge =
    data.overdue > 0
      ? {
          title: 'A few things slipped.',
          subtitle: `${data.overdue} past due · ${data.dueToday} due today.`,
        }
      : {
          title: 'On schedule.',
          subtitle: data.dueToday > 0 ? `${data.dueToday} due today.` : 'Nothing overdue.',
        }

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

        <div className="flex items-center gap-1 rounded-full border border-line-warm bg-card-warm p-1 text-xs">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDays(range)}
              className={cn(
                'rounded-full px-3 py-1.5 font-semibold transition-colors',
                days === range
                  ? 'bg-gold-soft text-gold'
                  : 'text-muted hover:bg-surface-muted hover:text-fg',
              )}
            >
              {range}d
            </button>
          ))}
        </div>
      </header>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        <SummaryCard
          footerIcon={TrendingUp}
          footerTitle={openNudge.title}
          footerSubtitle={openNudge.subtitle}
          to="/"
          cta="Tasks"
        >
          <StatGroup icon={ListTodo} label="Open tasks" value={data.open} />
          <StatGroup icon={CheckCircle2} label="Completed today" value={data.completedToday} />
        </SummaryCard>

        <SummaryCard
          footerIcon={AlertTriangle}
          footerTitle={riskNudge.title}
          footerSubtitle={riskNudge.subtitle}
          to="/?status=PENDING"
          cta="Review"
        >
          <StatGroup icon={AlertTriangle} label="Overdue" value={data.overdue} />
          <StatGroup icon={CalendarClock} label="Due today" value={data.dueToday} />
        </SummaryCard>
      </div>

      <section className="mt-3 flex flex-col gap-4 rounded-2xl border border-line-warm bg-card-warm px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">
            This week
          </p>
          <div className="mt-2 flex gap-8">
            {[
              { label: 'Completed', value: completedWeek },
              { label: 'Created', value: createdWeek },
              { label: 'Best day', value: bestDayLabel },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-semibold text-fg tabular-nums">{stat.value}</p>
                <p className="text-[10px] text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 sm:text-right">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-muted uppercase">
            Slipped
          </p>
          {overdueTasks.length === 0 ? (
            <p className="mt-2 text-xs text-muted">Nothing overdue.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5 sm:justify-end">
              {overdueTasks.map((task) => (
                <span
                  key={task.id}
                  className="max-w-48 truncate rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:text-red-300"
                >
                  {task.title}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel
          title={`Activity — last ${days} days`}
          className="lg:col-span-2"
          action={
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: GOLD }} /> Created
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: MINT }} /> Completed
              </span>
            </div>
          }
        >
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data.trend} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="createdFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={GOLD} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={MINT} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={MINT} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line-warm)" vertical={false} />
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
                stroke={GOLD}
                strokeWidth={2}
                fill="url(#createdFill)"
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke={MINT}
                strokeWidth={2}
                fill="url(#completedFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Status split">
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
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="By category">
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
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--line-warm)' }} />
                <Bar dataKey="count" name="Tasks" radius={[0, 6, 6, 0]} barSize={16}>
                  {data.byCategory.map((category) => (
                    <Cell key={category.id ?? 'none'} fill={category.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel
          title="Up next"
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:opacity-80"
            >
              View all <ArrowRight className="size-3" />
            </Link>
          }
        >
          {nextTasks.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">Nothing scheduled</p>
          ) : (
            <ul className="divide-y divide-line-warm">
              {nextTasks.map((task) => (
                <li key={task.id}>
                  <Link to="/" className="group flex items-center justify-between gap-3 py-2.5">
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
                            ? 'bg-gold-soft text-gold ring-gold/25'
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
        </Panel>
      </div>
    </div>
  )
}
