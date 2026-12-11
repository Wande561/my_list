import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-gold-soft text-gold">
        <Compass className="size-6" />
      </span>
      <p className="mt-5 text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
        Error 404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-fg">Page not found</h1>
      <p className="mt-1.5 max-w-sm text-sm text-muted">
        That page doesn't exist. It may have moved, or the link is wrong.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex h-10 items-center rounded-full bg-fg px-5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
      >
        Back to workspace
      </Link>
    </div>
  )
}
