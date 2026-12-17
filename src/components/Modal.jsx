import { useEffect, useRef } from 'react'

/**
 * One dialog for the whole app, so every popup closes the same three ways:
 * the × button, the Escape key, and tapping the backdrop. Previously each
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

    // Stop the page behind the dialog from scrolling under it.
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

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
            ✕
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
