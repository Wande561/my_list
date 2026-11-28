import { useEffect, useRef } from 'react'

type Handlers = {
  onNew?: () => void
  onSearch?: () => void
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

/**
 * Global shortcuts: "n" starts a new task, "/" focuses search.
 * Ignored while typing, or when a modifier is held.
 */
export function useHotkeys(handlers: Handlers) {
  const latest = useRef(handlers)
  latest.current = handlers

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isTyping(event.target)) return

      if (event.key === '/') {
        event.preventDefault()
        latest.current.onSearch?.()
        return
      }

      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        latest.current.onNew?.()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
