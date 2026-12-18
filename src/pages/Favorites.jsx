import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { exportAll, getState, importAll, logPrice, rememberOwnedCard, toggleOwned, updateFavorite, useStore } from '../lib/store'
import { extractPrices, getCard } from '../lib/tcgdex'
import { CardGrid } from '../components/CardTile'
import PixelIcon from '../components/PixelIcon'
import { askConfirm, showNotice } from '../components/ConfirmDialog'
import { usePref, useRememberedState } from '../lib/memory'
import PriceTools from '../components/PriceTools'
import { getAllRiftbound } from '../lib/riftbound'
import { useSite } from '../lib/site'

export default function Favorites() {
  const site = useSite()
  const allFavorites = useStore('favorites')
  // Each site only lists its own game's favorites
  const favorites = useMemo(
    () => Object.fromEntries(Object.entries(allFavorites).filter(([, f]) => f.game === site.game)),
    [allFavorites, site.game],
  )
  // Riftbound Promo/Reprint tags come from the full card list; load it (cached) if any are favorited
  const [, setTagsReady] = useState(0)
  const hasRiftbound = Object.values(favorites).some((f) => f.game === 'riftbound')
  useEffect(() => {
    if (hasRiftbound) getAllRiftbound().then(() => setTagsReady((n) => n + 1)).catch(() => {})
  }, [hasRiftbound])
  const owned = useStore('owned')
  // status: '' (both), 'owned' or 'wanted'. Clicking the active chip again goes back to both.
  const [status, setStatus] = useRememberedState(`fav.${site.id}.status`, '')
  const [sort, setSort] = useRememberedState(`fav.${site.id}.sort`, 'added')
  const [q, setQ] = useRememberedState(`fav.${site.id}.q`, '')
  const fileRef = useRef()

  const all = Object.values(favorites)
  const list = useMemo(() => {
    const needle = q.toLowerCase()
    const l = all.filter(
      (c) =>
        (!status || (status === 'owned' ? owned[c.key] : !owned[c.key])) &&
        (!needle || `${c.name} ${c.setName} ${c.rarity || ''}`.toLowerCase().includes(needle)),
    )
    const sorters = {
      added: (a, b) => (b.addedAt || 0) - (a.addedAt || 0),
      name: (a, b) => a.name.localeCompare(b.name),
      priceDesc: (a, b) => (b.price ?? -1) - (a.price ?? -1),
      priceAsc: (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9),
      set: (a, b) => a.setName.localeCompare(b.setName) || String(a.number).localeCompare(String(b.number), undefined, { numeric: true }),
    }
    return l.sort(sorters[sort])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, owned, status, sort, q])

  const wanted = all.filter((c) => !owned[c.key])
  const wantedTotal = wanted.reduce((s, c) => s + (c.price || 0), 0)
  const priced = wanted.filter((c) => c.price != null).length

  const [showPrices, setShowPrices] = usePref('fav.prices', false)

  async function refreshPrices(onStep) {
    const targets = all.filter((c) => c.game === 'pokemon')
    for (let i = 0; i < targets.length; i++) {
      const c = targets[i]
      onStep(i + 1, targets.length)
      try {
        const d = await getCard(c.lang, c.id)
        const p = extractPrices(d)
        updateFavorite(c.key, { price: p.usd ?? null, priceEur: p.eur ?? null, rarity: d.rarity || c.rarity })
        if (getState('owned')[c.key]) rememberOwnedCard({ ...c, rarity: d.rarity || c.rarity, price: p.usd ?? null }) // keep My Team in step
        logPrice(c.key, { usd: p.usd, eur: p.eur })
      } catch { /* skip */ }
    }
  }

  function doExport() {
    const blob = new Blob([exportAll()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `pokelist-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function doImport(e) {
    const f = e.target.files?.[0]
    if (!f) return
    f.text().then(async (t) => {
      const ok = await askConfirm({
        title: 'Import backup?',
        message: 'This replaces your current favorites, binders and price log (on both Pokelist and Riftlist) with the backup.',
        confirmLabel: 'Replace with backup',
        danger: true,
      })
      if (!ok) return
      try {
        importAll(t)
      } catch (err) {
        showNotice({ title: 'Import failed', message: `That file is not a valid backup: ${err.message}` })
      }
    })
    e.target.value = ''
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Favorites</h1>
        </div>
        <div className="head-actions">
          <button className="btn ghost" onClick={doExport}>
            <PixelIcon name="download" size={12} /> Export backup
          </button>
          <button className="btn ghost" onClick={() => fileRef.current.click()}>
            <PixelIcon name="upload" size={12} /> Import
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={doImport} />
        </div>
      </div>

      {all.length === 0 ? (
        <div className="empty big">
          <p>No favorites yet.</p>
          <p className="muted">Tap the heart on any card to add it to your wishlist.</p>
          <p>
            <Link className="btn" to={site.searchPath}>
              {site.game === 'pokemon' ? 'Browse Pokémon cards' : 'Browse Riftbound cards'}
            </Link>
          </p>
        </div>
      ) : (
        <>
          {site.game === 'pokemon' && (
            <PriceTools
              show={showPrices}
              onToggle={setShowPrices}
              onRefresh={refreshPrices}
              total={wantedTotal}
              priced={priced}
              count={wanted.length}
              label="Still to buy"
              note="TCGplayer market price of cards you don't own yet"
            />
          )}
          <div className="toolbar">
            <input placeholder="Filter favorites…" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="chips" role="group" aria-label="Show owned or not owned">
              {[
                ['owned', 'Owned'],
                ['wanted', 'Not owned'],
              ].map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  className={`chip ${status === v ? 'on' : ''}`}
                  aria-pressed={status === v}
                  onClick={() => setStatus(status === v ? '' : v)}
                >
                  {label}
                </button>
              ))}
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="added">Recently added</option>
              <option value="name">Name</option>
              <option value="set">Set</option>
              <option value="priceDesc">Price (high → low)</option>
              <option value="priceAsc">Price (low → high)</option>
            </select>
          </div>
          <CardGrid
            cards={list}
            pageSize={list.length}
            renderExtra={(c) => (
              <div className="tile-extra" onClick={(e) => e.stopPropagation()}>
                {showPrices && site.game === 'pokemon' ? <span className="price">{c.price != null ? `$${c.price.toFixed(2)}` : '—'}</span> : <span />}
                <label className="check small">
                  <input type="checkbox" checked={!!owned[c.key]} onChange={() => toggleOwned(c.key, c)} /> Owned
                </label>
              </div>
            )}
          />
        </>
      )}
    </div>
  )
}
