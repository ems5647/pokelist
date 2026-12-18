import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LAYOUTS, createBinder, deleteBinder, perPage, useStore } from '../lib/store'
import PixelIcon from '../components/PixelIcon'
import { askConfirm } from '../components/ConfirmDialog'
import { gameOf, useSite } from '../lib/site'

export const WALLPAPERS = ['pink', 'lilac', 'aqua', 'butter', 'mint', 'peach']
export const wallOf = (b) => `var(--wall-${WALLPAPERS.includes(b.color) ? b.color : 'pink'})`

export default function Binders() {
  const site = useSite()
  const binders = useStore('binders').filter((b) => gameOf(b) === site.game)
  const owned = useStore('owned')
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [layout, setLayout] = useState('3x3')
  const [pages, setPages] = useState(10)
  const [color, setColor] = useState(WALLPAPERS[0])

  function create(e) {
    e.preventDefault()
    const b = createBinder({ name: name.trim() || `Binder ${binders.length + 1}`, layout, pages: Number(pages) || 1, color, game: site.game })
    nav(site.p(`/binders/${b.id}`))
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Virtual binders</h1>
          <p className="muted">Plan exactly how your real binder will look — page by page, pocket by pocket.</p>
        </div>
      </div>

      <form className="create-binder" onSubmit={create}>
        <div className="win-title">
          <PixelIcon name="plus" size={12} />
          <span>New binder box</span>
        </div>
        <input placeholder={site.game === 'pokemon' ? 'Binder name (e.g. Eeveelutions IR)' : 'Binder name (e.g. Demacia alt arts)'} value={name} onChange={(e) => setName(e.target.value)} />
        <select value={layout} onChange={(e) => setLayout(e.target.value)}>
          {Object.entries(LAYOUTS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <label className="inline">
          Pages
          <input type="number" min="1" max="200" value={pages} onChange={(e) => setPages(e.target.value)} style={{ width: 70 }} />
        </label>
        <div className="swatches" role="radiogroup" aria-label="Box wallpaper">
          {WALLPAPERS.map((c) => (
            <button
              type="button"
              key={c}
              role="radio"
              aria-checked={c === color}
              className={`swatch ${c === color ? 'on' : ''}`}
              style={{ backgroundImage: `var(--wall-${c})` }}
              onClick={() => setColor(c)}
              aria-label={`${c} wallpaper`}
              title={`${c} wallpaper`}
            />
          ))}
        </div>
        <button className="btn" type="submit">
          Create box
        </button>
      </form>

      {binders.length === 0 ? (
        <div className="empty">No binder boxes yet. Name one above and pick a wallpaper.</div>
      ) : (
        <div className="binder-list">
          {binders.map((b) => {
            const filled = b.slots.filter(Boolean)
            const have = filled.filter((c) => owned[c.key]).length
            const preview = filled.slice(0, perPage(b.layout))
            return (
              <div key={b.id} className="binder-card" style={{ '--wall': wallOf(b) }}>
                <div className="win-title">
                  <PixelIcon name="box" size={12} />
                  <span>{LAYOUTS[b.layout].label.split(' ')[0]}</span>
                  <span className="spacer" />
                  <button title="Delete binder" aria-label={`Delete ${b.name}`} onClick={async () => {
                      const ok = await askConfirm({
                        title: 'Delete binder?',
                        message: `“${b.name}” and the layout of its pages will be gone for good. Your favorites stay.`,
                        confirmLabel: 'Delete binder',
                        cancelLabel: 'Keep it',
                        danger: true,
                      })
                      if (ok) deleteBinder(b.id)
                    }}>
                    <PixelIcon name="trash" size={14} />
                  </button>
                </div>
                <Link to={site.p(`/binders/${b.id}`)} className="binder-cover" aria-label={`Open ${b.name}`}>
                  <div className="binder-preview" style={{ gridTemplateColumns: `repeat(${LAYOUTS[b.layout].cols}, 1fr)` }}>
                    {Array.from({ length: perPage(b.layout) }, (_, i) =>
                      preview[i]?.image ? <img key={i} src={preview[i].image} alt="" loading="lazy" /> : <div key={i} className="pocket-mini" />,
                    )}
                  </div>
                </Link>
                <div className="binder-meta">
                  <Link to={site.p(`/binders/${b.id}`)}>
                    <b>{b.name}</b>
                  </Link>
                  <div className="muted small">
                    {LAYOUTS[b.layout].label} · {b.pages} pages · {filled.length}/{b.slots.length} pockets filled · {have} owned
                  </div>
                  <div className="progress">
                    <div style={{ width: `${filled.length ? (have / filled.length) * 100 : 0}%` }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
