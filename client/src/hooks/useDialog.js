import { useCallback, useEffect, useRef } from 'react'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Dialog behavior shared by the create modal and the detail drawer:
 * remember the invoking element, move focus into the dialog on open,
 * keep Tab cycling inside it, close on Escape (unless blocked), and
 * restore focus to the invoker on unmount.
 *
 * `initialFocusRef` optionally points at the element to focus first;
 * otherwise the first focusable element (or the panel itself) is used.
 * `onEscapeBlocked` returning true (e.g. while a save is in flight)
 * swallows Escape closes. Returns a ref to attach to the panel.
 */
export function useDialog({ onClose, onEscapeBlocked, initialFocusRef }) {
  const panelRef = useRef(null)
  const restoreFocusRef = useRef(null)
  const closeRef = useRef(onClose)
  const blockedRef = useRef(onEscapeBlocked)

  // Keep the latest callbacks available to the stable key handler. An
  // effect (not a render-phase write) so the values settle before the
  // next keypress could possibly be handled.
  useEffect(() => {
    closeRef.current = onClose
    blockedRef.current = onEscapeBlocked
  })

  const handleKeyDown = useCallback((event) => {
    if (event.key === 'Escape') {
      if (!blockedRef.current?.()) closeRef.current()
      return
    }
    if (event.key !== 'Tab') return
    const panel = panelRef.current
    if (!panel) return
    const focusable = Array.from(
      panel.querySelectorAll(FOCUSABLE_SELECTOR),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement)
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    } else if (!panel.contains(document.activeElement)) {
      event.preventDefault()
      first.focus()
    }
  }, [])

  useEffect(() => {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const panel = panelRef.current
    const target =
      initialFocusRef?.current ??
      panel?.querySelector(FOCUSABLE_SELECTOR) ??
      panel
    target?.focus?.()
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      restoreFocusRef.current?.focus?.()
    }
    // Mount-only: focus management for this dialog instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return panelRef
}
