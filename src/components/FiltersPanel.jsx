import { useState } from 'react'
import PixelIcon from './PixelIcon'

/** Filter sidebar that collapses into a toggle on narrow screens. */
export default function FiltersPanel({ title, children }) {
  const [open, setOpen] = useState(() => window.innerWidth > 1000)
  return (
    <aside className={`filters ${open ? 'open' : 'closed'}`}>
      <button className="filters-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="win-title">
          <PixelIcon name="search" size={14} />
          <h2 style={{ font: 'inherit', margin: 0 }}>{title}</h2>
          <span className="spacer" />
          <span className="filters-chev">
            {open ? 'Hide' : 'Filters'} <PixelIcon name={open ? 'minus' : 'plus'} size={10} />
          </span>
        </span>
      </button>
      {open && children}
    </aside>
  )
}
