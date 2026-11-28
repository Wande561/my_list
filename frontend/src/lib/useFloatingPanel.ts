import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type FloatingPosition = {
  top: number
  left: number
  width: number
  placement: 'top' | 'bottom'
}

type PanelOptions = {
  estimatedHeight?: number
  minWidth?: number
  width?: number
}

const GAP = 6
const EDGE = 12

/**
 * Anchors a portaled panel to a trigger button. Portaling avoids clipping inside
 * scrollable containers (modals, drawers) and keeps stacking simple.
 */
export function useFloatingPanel() {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<FloatingPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const options = useRef({ height: 260, width: 176, fixedWidth: 0 })

  const measure = useCallback((useRealHeight: boolean) => {
    const trigger = triggerRef.current
    if (!trigger) return

    const rect = trigger.getBoundingClientRect()
    const width = options.current.fixedWidth || Math.max(rect.width, options.current.width)
    const panelHeight =
      useRealHeight && panelRef.current
        ? panelRef.current.offsetHeight
        : options.current.height

    const spaceBelow = window.innerHeight - rect.bottom - EDGE
    const spaceAbove = rect.top - EDGE
    const placement: FloatingPosition['placement'] =
      spaceBelow < panelHeight && spaceAbove > spaceBelow ? 'top' : 'bottom'

    const left = Math.min(
      Math.max(EDGE, rect.left),
      Math.max(EDGE, window.innerWidth - width - EDGE),
    )

    setPosition({
      top:
        placement === 'top'
          ? Math.max(EDGE, rect.top - panelHeight - GAP)
          : Math.min(window.innerHeight - EDGE, rect.bottom + GAP),
      left,
      width,
      placement,
    })
  }, [])

  const openPanel = useCallback(
    (panelOptions: PanelOptions = {}) => {
      options.current = {
        height: panelOptions.estimatedHeight ?? 260,
        width: panelOptions.minWidth ?? 176,
        fixedWidth: panelOptions.width ?? 0,
      }
      measure(false)
      setOpen(true)
    },
    [measure],
  )

  const closePanel = useCallback((returnFocus = false) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  // Correct the position once the real panel height is known.
  useLayoutEffect(() => {
    if (open) measure(true)
  }, [open, measure])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      closePanel(true)
    }

    const onReflow = () => measure(true)

    document.addEventListener('pointerdown', onPointerDown)
    // Capture phase so a dropdown Escape closes only the dropdown, not the modal behind it.
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('scroll', onReflow, true)
    window.addEventListener('resize', onReflow)

    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('scroll', onReflow, true)
      window.removeEventListener('resize', onReflow)
    }
  }, [open, measure, closePanel])

  return { open, position, triggerRef, panelRef, openPanel, closePanel, setOpen }
}
