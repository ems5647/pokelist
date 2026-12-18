import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { LAYOUTS, perPage, setSlots, slimCard, updateBinder, useStore } from '../lib/store'
import { useOpenCard } from '../App'
import PixelIcon from '../components/PixelIcon'
import { askConfirm } from '../components/ConfirmDialog'
import { WALLPAPERS, wallOf } from './Binders'
import { useRememberedState } from '../lib/memory'
import { gameOf, useSite } from '../lib/site'

export default function BinderView() {
  const { id } = useParams()
  const site = useSite()
  const binders = useStore('binders')
  const allFavorites = useStore('favorites')
  const owned = useStore('owned')
  const openCard = useOpenCard()
  const found = binders.find((b) => b.id === id)
  // A binder only opens on its own site (a Pokémon binder id under /rift goes back to the list)
  const binder = found && gameOf(found) === site.game ? found : null
  // Only favorites from the binder's game can go into it
  const favorites = useMemo(
    () => Object.fromEntries(Object.entries(allFavorites).filter(([, f]) => f.game === site.game)),
    [allFavorites, site.game],
  )

  const [spread, setSpread] = useRememberedState(`binder.${id}.spread`, 0)
  const [selected, setSelected] = useState(null) // card picked from sidebar for click-to-place
  const [q, setQ] = useRememberedState(`binder.${id}.q`, '')
  const [hidePlaced, setHidePlaced] = useRememberedState('binder.hidePlaced', true)
  const [fadeMissing, setFadeMissing] = useRememberedState('binder.fadeMissing', false)
  const [dragOver, setDragOver] = useState(null)
  const [slide, setSlide] = useState('')
  const go = (next) => {
    setSlide(next > spread ? 'slide-next' : 'slide-prev')
    setSpread(next)
  }

  const size = binder ? perPage(binder.layout) : 9
  const spreads = binder ? Math.ceil(binder.pages / 2) : 1

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return
      if (e.key === 'ArrowRight') {
        setSlide('slide-next')
        setSpread((s) => Math.min(s + 1, spreads - 1))
      }
      if (e.key === 'ArrowLeft') {
        setSlide('slide-prev')
        setSpread((s) => Math.max(s - 1, 0))
      }
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [spreads])

  useEffect(() => {
    if (spread > spreads - 1) setSpread(Math.max(0, spreads - 1))
  }, [spread, spreads])

  const placedKeys = useMemo(() => new Set((binder?.slots || []).filter(Boolean).map((c) => c.key)), [binder])
  const favList = useMemo(() => {
    const needle = q.toLowerCase()
    return Object.values(favorites)
      .filter((c) => (!hidePlaced || !placedKeys.has(c.key)) && (!needle || `${c.name} ${c.setName}`.toLowerCase().includes(needle)))
      .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
  }, [favorites, q, hidePlaced, placedKeys])

  // e.g. the menu remembered a binder that has since been deleted
  if (!binder) return <Navigate to={site.p('/binders')} replace />

  const { cols, rows } = LAYOUTS[binder.layout]
  const filled = binder.slots.filter(Boolean)
  const have = filled.filter((c) => owned[c.key]).length

  function place(index, card) {
    const slots = [...binder.slots]
    slots[index] = slimCard(card)
    setSlots(binder.id, slots)
  }
  function move(from, to) {
    if (from === to) return
    const slots = [...binder.slots]
    ;[slots[from], slots[to]] = [slots[to], slots[from]]
    setSlots(binder.id, slots)
  }
  function remove(index) {
    const slots = [...binder.slots]
    slots[index] = null
    setSlots(binder.id, slots)
  }
  function onDrop(e, index) {
    e.preventDefault()
    setDragOver(null)
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'))
      if (data.from === 'slot') move(data.index, index)
      else if (data.from === 'fav' && favorites[data.key]) place(index, favorites[data.key])
    } catch { /* ignore foreign drops */ }
  }
  function fillEmpty() {
    const queue = Object.values(favorites)
      .filter((c) => !placedKeys.has(c.key))
      .sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0))
    const slots = binder.slots.map((s) => s || (queue.length ? slimCard(queue.shift()) : null))
    setSlots(binder.id, slots)
  }
  function compact() {
    const cards = binder.slots.filter(Boolean)
    setSlots(binder.id, [...cards, ...Array(binder.slots.length - cards.length).fill(null)])
  }
  function insertPageAfter(pageIdx) {
    const slots = [...binder.slots]
    slots.splice((pageIdx + 1) * size, 0, ...Array(size).fill(null))
    updateBinder(binder.id, { pages: binder.pages + 1, slots })
  }
  async function removePage(pageIdx) {
    const pageCards = binder.slots.slice(pageIdx * size, (pageIdx + 1) * size).filter(Boolean)
    if (
      pageCards.length &&
      !(await askConfirm({
        title: 'Remove page?',
        message: `Page ${pageIdx + 1} has ${pageCards.length} card${pageCards.length === 1 ? '' : 's'} in it. They come out of this binder (they stay in your favorites).`,
        confirmLabel: 'Remove page',
        danger: true,
      }))
    )
      return
    if (binder.pages <= 1) return
    const slots = [...binder.slots]
    slots.splice(pageIdx * size, size)
    updateBinder(binder.id, { pages: binder.pages - 1, slots })
  }

  const renderPage = (pageIdx) => {
    if (pageIdx >= binder.pages) return <div className="binder-page blank" />
    return (
      <div className="binder-page">
        <div className="pockets" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, auto)` }}>
          {Array.from({ length: size }, (_, i) => {
            const index = pageIdx * size + i
            const card = binder.slots[index]
            const missing = card && fadeMissing && !owned[card.key]
            return (
              <div
                key={index}
                className={`pocket ${card ? 'filled' : ''} ${dragOver === index ? 'over' : ''} ${selected ? 'placing' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(index)
                }}
                onDragLeave={() => setDragOver((d) => (d === index ? null : d))}
                onDrop={(e) => onDrop(e, index)}
                onClick={() => {
                  if (selected) {
                    place(index, selected)
                    setSelected(null)
                  } else if (card) openCard(card)
                }}
              >
                {card ? (
                  <>
                    {card.image ? (
                      <img
                        src={card.image}
                        alt={card.name}
                        className={missing ? 'missing' : ''}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('application/json', JSON.stringify({ from: 'slot', index }))}
                      />
                    ) : (
                      <div
                        className={`card-img placeholder ${missing ? 'missing' : ''}`}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('application/json', JSON.stringify({ from: 'slot', index }))}
                      >
                        {card.name}
                      </div>
                    )}
                    {owned[card.key] && (
                      <span className="owned-badge" title="Owned">
                        <PixelIcon name="check" size={12} />
                      </span>
                    )}
                    <button
                      className="pocket-remove"
                      title="Remove from pocket"
                      aria-label={`Remove ${card.name} from pocket`}
                      onClick={(e) => {
                        e.stopPropagation()
                        remove(index)
                      }}
                    >
                      <PixelIcon name="close" size={10} />
                    </button>
                  </>
                ) : (
                  <span className="pocket-num">{i + 1}</span>
                )}
              </div>
            )
          })}
        </div>
        <div className="page-foot">
          <span>Page {pageIdx + 1}</span>
          <span className="page-tools">
            <button className="link-btn" onClick={() => insertPageAfter(pageIdx)} title="Insert an empty page after this one">
              <PixelIcon name="plus" size={8} /> page
            </button>
            {binder.pages > 1 && (
              <button className="link-btn" onClick={() => removePage(pageIdx)} title="Remove this page">
                <PixelIcon name="minus" size={8} /> page
              </button>
            )}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="page binder-view" style={{ '--wall': wallOf(binder) }}>
      <div className="page-head">
        <div>
          <Link to={site.p('/binders')} className="muted small">
            <PixelIcon name="left" size={8} /> All binders
          </Link>
          <input className="title-input" value={binder.name} onChange={(e) => updateBinder(binder.id, { name: e.target.value })} aria-label="Binder name" />
          <p className="muted small">
            {filled.length}/{binder.slots.length} pockets filled · {have} of {filled.length} owned
          </p>
        </div>
        <div className="head-actions">
          <select
            aria-label="Pocket layout"
            value={binder.layout}
            onChange={async (e) => {
              const layout = e.target.value
              const cards = binder.slots.filter(Boolean)
              const per = perPage(layout)
              const pages = Math.max(binder.pages, Math.ceil(cards.length / per))
              const ok = await askConfirm({
                title: 'Change layout?',
                message: 'Your cards will be re-flowed into the new pocket grid. Their order is kept.',
                confirmLabel: 'Change layout',
              })
              if (ok) {
                updateBinder(binder.id, { layout, pages, slots: [...cards, ...Array(per * pages - cards.length).fill(null)] })
              }
            }}
          >
            {Object.entries(LAYOUTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <label className="check">
            <input type="checkbox" checked={fadeMissing} onChange={(e) => setFadeMissing(e.target.checked)} /> Gray out cards I don’t own yet
          </label>
          <button className="btn ghost" onClick={compact} title="Remove gaps between cards">
            Close gaps
          </button>
          <select aria-label="Box wallpaper" value={WALLPAPERS.includes(binder.color) ? binder.color : 'pink'} onChange={(e) => updateBinder(binder.id, { color: e.target.value })}>
            {WALLPAPERS.map((w) => (
              <option key={w} value={w}>
                {w[0].toUpperCase() + w.slice(1)} wallpaper
              </option>
            ))}
          </select>
          <button className="btn" onClick={fillEmpty} title="Put favorites that are not in this binder yet into empty pockets">
            <PixelIcon name="sparkle" size={12} /> Fill with favorites
          </button>
        </div>
      </div>

      <div className="binder-layout">
        <div className="binder-stage">
          <div className="box-header">
            <button className="btn ghost" disabled={spread === 0} onClick={() => go(spread - 1)} aria-label="Previous pages">
              <PixelIcon name="left" size={14} />
            </button>
            <span className="box-label" aria-live="polite">
              <span className="bname">
                {binder.name} <span className="muted">·</span>{' '}
              </span>
              Pages {spread * 2 + 1}
              {spread * 2 + 2 <= binder.pages ? `–${spread * 2 + 2}` : ''} <span className="muted">of {binder.pages}</span>
            </span>
            <button className="btn ghost" disabled={spread >= spreads - 1} onClick={() => go(spread + 1)} aria-label="Next pages">
              <PixelIcon name="right" size={14} />
            </button>
          </div>
          <div className={`spread ${slide}`} key={spread} onAnimationEnd={() => setSlide('')}>
            {renderPage(spread * 2)}
            <div className="spine" />
            {renderPage(spread * 2 + 1)}
          </div>
          <div className="spread-dots">
            {Array.from({ length: spreads }, (_, s) => (
              <button key={s} className={s === spread ? 'on' : ''} onClick={() => go(s)} aria-label={`Pages ${s * 2 + 1}-${s * 2 + 2}`} />
            ))}
          </div>
          {selected && (
            <div className="notice">
              Placing <b>{selected.name}</b> — click any pocket. <button className="link-btn" onClick={() => setSelected(null)}>Cancel</button>
            </div>
          )}
        </div>

        <aside className="binder-side">
          <div className="win-title">
            <PixelIcon name="heart" size={12} />
            <span>Your party</span>
          </div>
          <p className="muted small">Drag a card into a pocket, or click it and then click a pocket. Drag between pockets to swap.</p>
          <input placeholder="Search favorites…" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="check small">
            <input type="checkbox" checked={hidePlaced} onChange={(e) => setHidePlaced(e.target.checked)} /> Hide cards already in this binder
          </label>
          {Object.keys(favorites).length === 0 ? (
            <div className="empty small">
              No favorites yet. <Link to={site.searchPath}>Find cards</Link> and tap the heart to add them.
            </div>
          ) : (
            <div className="side-cards">
              {favList.map((c) => (
                <div
                  key={c.key}
                  className={`side-card ${selected?.key === c.key ? 'on' : ''}`}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('application/json', JSON.stringify({ from: 'fav', key: c.key }))}
                  onClick={() => setSelected(selected?.key === c.key ? null : c)}
                  title={`${c.name} — ${c.setName}`}
                >
                  {c.image ? <img src={c.image} alt={c.name} loading="lazy" draggable={false} /> : <div className="card-img placeholder">{c.name}</div>}
                  {placedKeys.has(c.key) && (
                    <span className="owned-badge placed" title="Already in this binder">
                      <PixelIcon name="box" size={10} />
                    </span>
                  )}
                </div>
              ))}
              {favList.length === 0 && <div className="muted small" style={{ gridColumn: "1 / -1", padding: 6 }}>All favorites are already in this binder.</div>}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
