import { useEffect, useRef, useState } from 'react'
import PixelIcon from './PixelIcon'

// A pixel-styled replacement for the browser's confirm() / alert() popups.
//
//   if (await askConfirm({ title: 'Delete binder?', message: '…', confirmLabel: 'Delete', danger: true })) …
//   await showNotice({ title: 'Import failed', message: '…' })
//
// <ConfirmHost /> is mounted once in App and draws whichever dialog is waiting.

let push = null // set by the mounted host
const queue = []

/** Ask a yes/no question. Resolves true (confirmed) or false (cancelled, Esc, or clicked outside). */
export function askConfirm({ title = 'Are you sure?', message = '', confirmLabel = 'OK', cancelLabel = 'Cancel', danger = false } = {}) {
  return new Promise((resolve) => {
    const req = { title, message, confirmLabel, cancelLabel, danger, resolve }
    if (push) push(req)
    else queue.push(req)
  })
}

/** Show a message with a single OK button. */
export const showNotice = ({ title = 'Notice', message = '', okLabel = 'OK' } = {}) =>
  askConfirm({ title, message, confirmLabel: okLabel, cancelLabel: null })

export function ConfirmHost() {
  const [current, setCurrent] = useState(null)
  const pending = useRef([])
  const safeRef = useRef(null)

  useEffect(() => {
    push = (req) => setCurrent((cur) => (cur ? (pending.current.push(req), cur) : req))
    if (queue.length) push(queue.shift())
    return () => {
      push = null
    }
  }, [])

  const close = (answer) => {
    current.resolve(answer)
    setCurrent(pending.current.shift() || null)
  }

  useEffect(() => {
    if (!current) return
    // Focus the safe choice: Cancel for destructive questions, otherwise the main button
    safeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close(false)
      }
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  if (!current) return null
  const { title, message, confirmLabel, cancelLabel, danger } = current
  const cancelIsSafe = danger && cancelLabel
  return (
    <div className="modal-backdrop confirm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div className="modal confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
        <div className="win-title">
          <PixelIcon name={danger ? 'trash' : 'box'} size={14} />
          <span id="confirm-title">{title}</span>
        </div>
        {message && (
          <p id="confirm-msg" className="confirm-msg">
            {message}
          </p>
        )}
        <div className="confirm-actions">
          {cancelLabel && (
            <button type="button" className="btn ghost" ref={cancelIsSafe ? safeRef : null} onClick={() => close(false)}>
              {cancelLabel}
            </button>
          )}
          <button type="button" className={`btn ${danger ? 'danger' : ''}`} ref={cancelIsSafe ? null : safeRef} onClick={() => close(true)}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
