import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <AlertTriangle className="size-6" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-fg">Something went wrong</h1>
          <p className="mt-1.5 text-sm text-muted">
            The page hit an unexpected error. Your tasks are safe.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="h-10 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors hover:bg-surface-muted"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-fg px-4 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
            >
              <RotateCcw className="size-4" />
              Reload
            </button>
          </div>
        </div>
      </div>
    )
  }
}
