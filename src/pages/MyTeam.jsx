import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ENERGY_TYPES,
  LANGUAGES,
  QUICK_RARITIES,
  RARITY_INFO,
  cardInfo,
  extractPrices,
  getCard,
  getSeries,
  getSetMeta,
  isPocketSet,
  normalizeListCard,
  setIdOf,
  setSortKey,
} from '../lib/tcgdex'
import { POKEMON_TYPES, getAllSpecies, getTypeSpecies } from '../lib/pokeapi'
import { copiesOf, logPrice, rememberOwnedCard, rememberOwnedCards, setCopies, updateFavorite, useStore } from '../lib/store'
import { useChangeEffect, usePref, useRememberedState } from '../lib/memory'
import { CardGrid } from '../components/CardTile'
import FiltersPanel from '../components/FiltersPanel'
import NameCombo from '../components/NameCombo'
import PixelIcon from '../components/PixelIcon'
import CopyStepper from '../components/CopyStepper'
import PriceTools from '../components/PriceTools'

const PAGE = 60
const numKey = (n) => {
  const m = String(n).match(/\d+/)
  return m ? Number(m[0]) : 99999
}

/** A placeholder for an owned card we have no saved details for yet (filled in by fetching). */
function stubFromKey(key) {
  const [, lang, ...rest] = key.split(':')
  const id = rest.join(':')
  return { key, game: 'pokemon', lang, id, name: id, setId: setIdOf(id), setName: setIdOf(id), number: id.split('-').pop(), image: null }
}

/** Fetch full records for owned cards that lack saved details, a few at a time, and save them. */
async function fillDetails(cards, onProgress) {
  const out = []
  let i = 0
  let done = 0
  const metaCache = {}
  const worker = async () => {
    while (i < cards.length) {
      const c = cards[i++]
      try {
        const [d, meta] = await Promise.all([getCard(c.lang, c.id), (metaCache[c.lang] ||= getSetMeta(c.lang).catch(() => ({})))])
        const base = normalizeListCard(c.lang, d, meta)
        out.push({ card: { ...c, ...base, rarity: d.rarity || '', price: extractPrices(d).usd ?? c.price ?? null }, info: cardInfo(d) })
      } catch {
        /* skip: try again next visit */
      }
      onProgress(++done)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  if (out.length) rememberOwnedCards(out)
}

export default function MyTeam() {
  const [params, setParams] = useSearchParams()
  const lang = params.get('lang') || ''
  const name = params.get('q') || ''
  const dex = params.get('dex') || ''
  const serie = params.get('era') || ''
  const set = params.get('set') || ''
  const rarityStr = params.get('rarity') || ''
  const rarities = useMemo(() => (rarityStr ? rarityStr.split(',') : []), [rarityStr])
  const type = params.get('type') || ''
  const ptypeStr = params.get('ptype') || ''
  const ptypes = useMemo(() => (ptypeStr ? ptypeStr.split(',') : []), [ptypeStr])
  const category = params.get('cat') || ''
  const illustrator = params.get('artist') || ''
  const sort = params.get('sort') || 'newest'
  const hideNoImg = params.get('img') === 'hide'
  const showPocket = params.get('pocket') !== 'hide'

  const update = (patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) {
          const val = Array.isArray(v) ? v.join(',') : v
          val ? next.set(k, val) : next.delete(k)
        }
        return next
      },
      { replace: true },
    )

  const owned = useStore('owned')
  const ownedCards = useStore('ownedCards')
  const favorites = useStore('favorites')
  const binders = useStore('binders')
  const [showPrices, setShowPrices] = usePref('team.prices', false)
  const [shown, setShown] = useRememberedState('team.shown', PAGE)
  const [species, setSpecies] = useState([])
  const [metaByLang, setMetaByLang] = useState({})
  const [seriesNames, setSeriesNames] = useState({})
  const [typeDex, setTypeDex] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(null)
  const [nameInput, setNameInput] = useState(name)
  const [artistInput, setArtistInput] = useState(illustrator)
  const tried = useRef(new Set())

  // Every owned Pokémon card, with the best saved copy of its details
  const cards = useMemo(() => {
    const fromBinders = {}
    for (const b of binders) for (const s of b.slots) if (s) fromBinders[s.key] = s
    return Object.keys(owned)
      .filter((k) => k.startsWith('pokemon:'))
      .map((k) => ({ ...stubFromKey(k), ...fromBinders[k], ...favorites[k], ...ownedCards[k], copies: copiesOf(owned, k) }))
  }, [owned, ownedCards, favorites, binders])

  // Cards marked owned before My Team existed have no saved details: fetch them once
  useEffect(() => {
    const missing = cards.filter((c) => !c.info && !tried.current.has(c.key))
    if (!missing.length) return
    missing.forEach((c) => tried.current.add(c.key))
    setLoadingDetails({ done: 0, total: missing.length })
    fillDetails(missing, (done) => setLoadingDetails({ done, total: missing.length })).finally(() => setLoadingDetails(null))
  }, [cards])

  useEffect(() => {
    getAllSpecies().then(setSpecies).catch(() => {})
  }, [])

  // Set names, eras and release dates for every language you own cards in
  const langs = useMemo(() => [...new Set(cards.map((c) => c.lang))].sort(), [cards])
  useEffect(() => {
    for (const l of langs) {
      if (metaByLang[l]) continue
      getSetMeta(l)
        .then((m) => setMetaByLang((prev) => ({ ...prev, [l]: m })))
        .catch(() => {})
      getSeries(l)
        .then((list) => setSeriesNames((prev) => ({ ...prev, ...Object.fromEntries(list.map((s) => [s.id, s.name])) })))
        .catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [langs])

  // Pokémon type chips: species that have every picked type
  useEffect(() => {
    if (!ptypes.length) return setTypeDex(null)
    let alive = true
    Promise.all(ptypes.map(getTypeSpecies))
      .then((lists) => {
        if (!alive) return
        const [first, ...rest] = lists.map((l) => new Set(l))
        setTypeDex(new Set([...first].filter((id) => rest.every((s) => s.has(id)))))
      })
      .catch(() => alive && setTypeDex(new Set()))
    return () => {
      alive = false
    }
  }, [ptypes])

  // Typing in the name / illustrator boxes updates the address after a short pause
  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = nameInput.trim()
      if (trimmed === name) return
      const match = species.find((s) => s.name.toLowerCase() === trimmed.toLowerCase())
      update({ q: trimmed, dex: match ? match.id : '' })
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameInput, species])
  useEffect(() => {
    const t = setTimeout(() => artistInput.trim() !== illustrator && update({ artist: artistInput.trim() }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistInput])

  const metaOf = (c) => metaByLang[c.lang]?.[c.setId]
  const serieOf = (c) => metaOf(c)?.serieId || ''

  // Filter choices come from the cards you own
  const setGroups = useMemo(() => {
    const groups = {}
    for (const c of cards) {
      const m = metaOf(c)
      const g = m?.serieId || '_other'
      groups[g] ||= { id: g, name: g === '_other' ? 'Other' : seriesNames[g] || g, sets: {} }
      groups[g].sets[c.setId] ||= { id: c.setId, name: m?.name || c.setName, date: m?.date, sortKey: setSortKey(m) }
    }
    return Object.values(groups)
      .map((g) => ({ ...g, sets: Object.values(g.sets).sort((a, b) => b.sortKey.localeCompare(a.sortKey)) }))
      .sort((a, b) => (b.sets[0]?.sortKey || '').localeCompare(a.sets[0]?.sortKey || ''))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, metaByLang, seriesNames])
  const rarityOptions = useMemo(() => {
    const present = [...new Set(cards.map((c) => c.rarity).filter(Boolean))]
    return [...QUICK_RARITIES.filter((r) => present.includes(r)), ...present.filter((r) => !QUICK_RARITIES.includes(r)).sort()]
  }, [cards])
  const artistOptions = useMemo(
    () => [...new Set(cards.map((c) => c.info?.illustrator).filter(Boolean))].sort().map((n) => ({ id: n, name: n, tag: '' })),
    [cards],
  )

  const hasFilter = !!(lang || name || set || serie || rarities.length || type || ptypes.length || category || illustrator)
  useChangeEffect(() => setShown(PAGE), [lang, name, dex, set, serie, rarityStr, type, ptypeStr, category, illustrator, sort])

  const visible = useMemo(() => {
    const needle = name.toLowerCase()
    const list = cards.filter((c) => {
      const info = c.info || {}
      if (lang && c.lang !== lang) return false
      if (dex ? !(info.dexIds || []).includes(Number(dex)) : needle && !c.name.toLowerCase().includes(needle)) return false
      if (set && c.setId !== set) return false
      if (serie && serieOf(c) !== serie) return false
      if (rarities.length && !rarities.includes(c.rarity)) return false
      if (type && !(info.types || []).includes(type)) return false
      if (category && info.category !== category) return false
      if (typeDex && !(info.dexIds || []).some((id) => typeDex.has(id))) return false
      if (illustrator && !(info.illustrator || '').toLowerCase().includes(illustrator.toLowerCase())) return false
      if (hideNoImg && !c.image) return false
      if (!showPocket && isPocketSet(c.setId, metaOf(c))) return false
      return true
    })
    const bySet = (a, b) => setSortKey(metaOf(a)).localeCompare(setSortKey(metaOf(b)))
    const sorters = {
      newest: (a, b) => bySet(b, a) || numKey(a.number) - numKey(b.number),
      oldest: (a, b) => bySet(a, b) || numKey(a.number) - numKey(b.number),
      name: (a, b) => a.name.localeCompare(b.name) || bySet(b, a),
      number: (a, b) => numKey(b.number) - numKey(a.number) || bySet(b, a),
      copies: (a, b) => b.copies - a.copies || a.name.localeCompare(b.name),
      recent: (a, b) => (b.addedAt || 0) - (a.addedAt || 0),
      priceDesc: (a, b) => (b.price ?? -1) - (a.price ?? -1),
    }
    return list.sort(sorters[sort] || sorters.newest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, lang, name, dex, set, serie, rarities, type, category, typeDex, illustrator, hideNoImg, showPocket, sort, metaByLang])

  const copiesTotal = visible.reduce((s, c) => s + c.copies, 0)
  const priced = visible.filter((c) => c.price != null)
  const value = priced.reduce((s, c) => s + c.price * c.copies, 0)

  // Refresh the market price of every card shown (and log it for the price chart)
  async function refreshPrices(onStep) {
    for (let i = 0; i < visible.length; i++) {
      const c = visible[i]
      onStep(i + 1, visible.length)
      try {
        const d = await getCard(c.lang, c.id)
        const p = extractPrices(d)
        rememberOwnedCard({ ...c, rarity: d.rarity || c.rarity, price: p.usd ?? null }, cardInfo(d))
        updateFavorite(c.key, { price: p.usd ?? null, priceEur: p.eur ?? null }) // no-op unless it's a favorite too
        logPrice(c.key, { usd: p.usd, eur: p.eur })
      } catch {
        /* skip */
      }
    }
  }

  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  if (!cards.length) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1>My Team</h1>
          </div>
        </div>
        <div className="empty big">
          <p>No cards on your team yet.</p>
          <p className="muted">Open any card and tick “I own this card” (or tick Owned in Favorites) and it joins your team.</p>
          <p>
            <Link className="btn" to="/pokemon">
              Browse Pokémon cards
            </Link>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="page search-page">
      <FiltersPanel title="My Team">
        <label>
          Pokémon or card name
          <NameCombo id="team-name" value={nameInput} onChange={setNameInput} options={species} placeholder="e.g. Charizard, Umbreon, Iono…" />
          {dex && <small className="hint ok">Matched Pokédex #{dex} — every card of this Pokémon you own.</small>}
        </label>
        <label>
          Language
          <select value={lang} onChange={(e) => update({ lang: e.target.value })}>
            <option value="">All languages</option>
            {LANGUAGES.filter((l) => langs.includes(l.code)).map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Card set
          <select
            value={set || (serie ? `era:${serie}` : '')}
            onChange={(e) => {
              const v = e.target.value
              update(v.startsWith('era:') ? { era: v.slice(4), set: '' } : { set: v, era: '' })
            }}
          >
            <option value="">All sets</option>
            {setGroups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.id !== '_other' && g.sets.length > 1 && <option value={`era:${g.id}`}>All {g.name} sets</option>}
                {g.sets.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                    {st.date ? ` (${st.date.slice(0, 4)})` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {rarityOptions.length > 0 && (
          <div className="field">
            <span>Rarity</span>
            <div className="chips">
              {rarityOptions.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`chip ${rarities.includes(r) ? 'on' : ''}`}
                  aria-pressed={rarities.includes(r)}
                  title={RARITY_INFO[r]?.note || r}
                  onClick={() => update({ rarity: toggle(rarities, r) })}
                >
                  {RARITY_INFO[r]?.abbr ? <b>{RARITY_INFO[r].abbr.split(' / ')[0]}</b> : null} {r}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="row2">
          <label>
            Card type
            <select value={category} onChange={(e) => update({ cat: e.target.value })}>
              <option value="">Any</option>
              <option value="Pokemon">Pokémon</option>
              <option value="Trainer">Trainer</option>
              <option value="Energy">Energy</option>
            </select>
          </label>
          <label>
            Energy type
            <select value={type} onChange={(e) => update({ type: e.target.value })}>
              <option value="">Any</option>
              {ENERGY_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="field">
          <span>Pokémon type</span>
          <div className="chips">
            {POKEMON_TYPES.map((t) => {
              const on = ptypes.includes(t)
              return (
                <button
                  key={t}
                  type="button"
                  className={`chip type-chip t-${t.toLowerCase()} ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  disabled={!on && ptypes.length >= 2}
                  onClick={() => update({ ptype: toggle(ptypes, t) })}
                >
                  {on && <PixelIcon name="check" size={9} />}
                  {t}
                </button>
              )
            })}
          </div>
        </div>
        <label>
          Illustrator
          <NameCombo id="team-artist" clearLabel="Clear illustrator" value={artistInput} onChange={setArtistInput} options={artistOptions} placeholder="e.g. Mitsuhiro Arita" />
        </label>
        <label className="check">
          <input type="checkbox" checked={hideNoImg} onChange={(e) => update({ img: e.target.checked ? 'hide' : '' })} /> Hide cards without images
        </label>
        <label className="check">
          <input type="checkbox" checked={showPocket} onChange={(e) => update({ pocket: e.target.checked ? '' : 'hide' })} /> Show TCG Pocket (digital) cards
        </label>
        {hasFilter && (
          <button
            className="btn ghost"
            onClick={() => {
              setNameInput('')
              setArtistInput('')
              setParams({}, { replace: true })
            }}
          >
            Clear filters
          </button>
        )}
      </FiltersPanel>

      <section className="results">
        <PriceTools
          show={showPrices}
          onToggle={setShowPrices}
          onRefresh={refreshPrices}
          total={value}
          priced={priced.length}
          count={visible.length}
          label="Team value"
          note="TCGplayer market price × copies"
        />
        <div className="results-bar">
          <div>
            <b>{visible.length}</b> card{visible.length === 1 ? '' : 's'}
            <span className="muted">
              {' '}
              · {copiesTotal} {copiesTotal === 1 ? 'copy' : 'copies'}
            </span>
            {loadingDetails && (
              <span className="muted">
                {' '}
                · loading details {loadingDetails.done}/{loadingDetails.total}…
              </span>
            )}
          </div>
          <label className="inline">
            Sort
            <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="newest">Newest set first</option>
              <option value="oldest">Oldest set first</option>
              <option value="name">Name A–Z</option>
              <option value="number">Card number (high → low)</option>
              <option value="copies">Most copies</option>
              <option value="recent">Recently added</option>
              {showPrices && <option value="priceDesc">Price (high → low)</option>}
            </select>
          </label>
        </div>
        {visible.length === 0 && <div className="empty">None of your cards match these filters.</div>}
        <CardGrid
          cards={visible}
          pageSize={shown}
          renderExtra={(c) => (
            <div className="tile-extra" onClick={(e) => e.stopPropagation()}>
              {showPrices ? <span className="price">{c.price != null ? `$${c.price.toFixed(2)}` : '—'}</span> : <span />}
              <CopyStepper small count={c.copies} onChange={(n) => setCopies(c.key, n, c)} />
            </div>
          )}
        />
        {visible.length > shown && (
          <div className="center">
            <button className="btn" onClick={() => setShown((s) => s + PAGE)}>
              Show more ({visible.length - shown} left)
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
