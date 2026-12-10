import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, WifiOff } from 'lucide-react'

function ApiStatusNotice() {
  const health = useQuery({
    queryKey: ['api-health'],
    queryFn: async () => {
      const response = await fetch('/api/health', { headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error(`API responded with ${response.status}`)
      const contentType = response.headers.get('content-type') ?? ''
      if (!contentType.includes('json')) throw new Error('API returned a non-JSON response')
      return response.json() as Promise<{ status: string }>
    },
    retry: 0,
    refetchInterval: 15_000,
  })

  if (!health.isError) return null

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300"
    >
      <WifiOff className="mt-0.5 size-3.5 shrink-0" />
      <span>
        Can't reach the API. Start the backend with{' '}
        <code className="rounded bg-black/10 px-1 py-0.5 font-mono dark:bg-white/10">
          ./mvnw spring-boot:run
        </code>{' '}
        in <code className="font-mono">backend/</code>.
      </span>
    </div>
  )
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <Link to="/" className="mb-8 inline-flex items-center gap-2.5 self-start">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-500 text-[#180f04]">
            <CheckCircle2 className="size-5" strokeWidth={2.5} />
          </span>
          <span className="text-lg font-semibold tracking-tight text-fg">My List</span>
        </Link>

        <div className="rounded-3xl border border-line bg-surface p-7">
          <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
          <ApiStatusNotice />
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-6 text-center text-sm text-muted">{footer}</p>
      </div>
    </div>
  )
}
