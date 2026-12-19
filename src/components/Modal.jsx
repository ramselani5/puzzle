import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'

// Dialogs can stack (the name prompt opens over the result). Counting them
// means the page unlocks exactly when the last one closes; having each restore
// what it saw on opening could leave the page locked for good.
let open = 0
function lockScroll() {
  if (++open === 1) document.body.style.overflow = 'hidden'
  return () => {
    if (--open === 0) document.body.style.overflow = ''
  }
}

/**
 * One dialog for the whole app, so every popup closes the same three ways:
 * the close button, the Escape key, and tapping the backdrop. Previously each
 * modal rolled its own and some had no visible close control at all.
 */
export default function Modal({ title, subtitle, onClose, children, footer, labelledBy = 'modal-title' }) {
  const panel = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Stop the page behind the dialog from scrolling under it.
  useEffect(lockScroll, [])

  return (
    <div className="scrim" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        ref={panel}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3 id={labelledBy}>{title}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <Icon name="cross" />
          </button>
        </div>
        {subtitle && (
          <p className="muted small" style={{ margin: '0 0 2px' }}>
            {subtitle}
          </p>
        )}

        {children}

        <div className="page-actions">
          {footer}
          <button className="btn wide" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
