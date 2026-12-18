import { useState } from 'react'
import PixelIcon from './PixelIcon'

/**
 * "Show prices" switch. When on: a Refresh prices button and, under it, the estimated total.
 * onRefresh(onStep) does the work and calls onStep(done, total) as it goes.
 */
export default function PriceTools({ show, onToggle, onRefresh, total, priced, count, label = 'Estimated value', note }) {
  const [progress, setProgress] = useState(null)

  async function refresh() {
    setProgress({ done: 0, total: count })
    try {
      await onRefresh((done, all) => setProgress({ done, total: all }))
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className={`price-tools ${show ? 'on' : ''}`}>
      <label className="check">
        <input type="checkbox" checked={show} onChange={(e) => onToggle(e.target.checked)} /> Show prices
      </label>
      {show && (
        <div className="price-tools-body">
          <button className="btn small" onClick={refresh} disabled={!!progress || !count}>
            <PixelIcon name="refresh" size={12} /> {progress ? `Refreshing ${progress.done} / ${progress.total}…` : 'Refresh prices'}
          </button>
          <div className="price-total">
            {label}: <b>≈ ${total.toFixed(2)}</b>
            <span className="muted small">
              {' '}
              ({priced} of {count} priced{note ? ` · ${note}` : ''})
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
