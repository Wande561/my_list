import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'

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
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-6 text-center text-sm text-muted">{footer}</p>
      </div>
    </div>
  )
}
