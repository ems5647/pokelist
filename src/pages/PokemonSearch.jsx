import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ENERGY_TYPES,
  LANGUAGES,
  QUICK_RARITIES,
  RARITY_INFO,
  getRarities,
  getSerie,
  getSeries,
  getIllustrators,
  getSetCardCounts,
  getSetMeta,
  isPocketSet,
  searchCards,
  setSortKey,
} from '../lib/tcgdex'
import { POKEMON_TYPES, getAllSpecies, getTypeSpecies } from '../lib/pokeapi'
import { CardGrid } from '../components/CardTile'
import FiltersPanel from '../components/FiltersPanel'
import PixelIcon from '../components/PixelIcon'
import NameCombo from '../components/NameCombo'
import { useChangeEffect, useRememberedState } from '../lib/memory'

const PAGE = 60

function numKey(n) {
  const m = String(n).match(/\d+/)
  return m ? Number(m[0]) : 99999
}

export default function PokemonSearch() {
  const [params, setParams] = useSearchParams()
  const lang = params.get('lang') || 'en'
  const name = params.get('q') || ''
  const dex = params.get('dex') || ''
  const serie = params.get('era') || ''
  const set = params.get('set') || ''
  const rarityStr = params.get('rarity') || ''
  const rarities = useMemo(() => (rarityStr ? rarityStr.split(',') : []), [rarityStr])
  const type = params.get('type') || ''
  const ptypeStr = params.get('ptype') || ''
  const ptypes = useMemo(() => (ptypeStr ? ptypeStr.split(',') : []), [ptypeStr])
  const ptype = ptypes.length ? ptypeStr : ''
  const category = params.get('cat') || ''
  const illustrator = params.get('artist') || ''
  const sort = params.get('sort') || 'newest'
  const hideNoImg = params.get('img') !== 'all'
  // TCG Pocket (digital) cards are hidden unless asked for, or the Pocket era/set is picked.
  const showPocket = params.get('pocket') === '1' || serie === 'tcgp' || (set && isPocketSet(set))

  const [nameInput, setNameInput] = useState(name)
  const [artistInput, setArtistInput] = useState(illustrator)
  const [species, setSpecies] = useState([])
  const [series, setSeries] = useState([])
  const [setMeta, setSetMeta] = useState({})
  const [counts, setCounts] = useState(null)
  const [artists, setArtists] = useState([])
  const [serieSets, setSerieSets] = useState(null)
  const [allRarities, setAllRarities] = useState([])
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [shown, setShown] = useRememberedState('pokemon.shown', PAGE)
  const [defaultSet, setDefaultSet] = useState(null)
  const [typeDex, setTypeDex] = useState(null)

  useEffect(() => {
    setTypeDex(null)
    if (!ptype) return
    let alive = true
    // Two types picked: only Pokémon that have both.
    Promise.all(ptypes.map(getTypeSpecies))
      .then((lists) => alive && setTypeDex(lists.reduce((acc, l) => acc.filter((id) => l.includes(id)))))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [ptype])

  const update = (patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) {
          if (v === '' || v == null || (Array.isArray(v) && !v.length)) next.delete(k)
          else next.set(k, Array.isArray(v) ? v.join(',') : v)
        }
        return next
      },
      { replace: true },
    )

  // Static lists
  useEffect(() => {
    getAllSpecies().then(setSpecies).catch(() => {})
  }, [])
  useEffect(() => {
    getSeries(lang).then(setSeries).catch(() => setSeries([]))
    getSetMeta(lang).then(setSetMeta).catch(() => setSetMeta({}))
    setCounts(null)
    let alive = true
    getSetCardCounts(lang)
      .then((c) => alive && setCounts(c))
      .catch(() => {}) // counts are optional: without them every set is listed
    getRarities(lang).then(setAllRarities).catch(() => setAllRarities([]))
    getIllustrators(lang)
      .then((list) => alive && setArtists(list.map((n) => ({ id: n, name: n, tag: '' }))))
      .catch(() => alive && setArtists([]))
    return () => {
      alive = false
    }
  }, [lang])
  useEffect(() => {
    if (!serie) return setSerieSets(null)
    getSerie(lang, serie)
      .then((s) => setSerieSets(s.sets.map((x) => x.id)))
      .catch(() => setSerieSets([]))
  }, [lang, serie])

  useEffect(() => setNameInput(name), [name])
  useEffect(() => setArtistInput(illustrator), [illustrator])

  // Debounced name -> URL (resolves to a Pokédex number when it matches a species)
  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = nameInput.trim()
      if (trimmed === name) return
      const match = species.find((s) => s.name.toLowerCase() === trimmed.toLowerCase())
      update({ q: trimmed, dex: match ? match.id : '' })
    }, 450)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nameInput, species])

  useEffect(() => {
    const t = setTimeout(() => artistInput.trim() !== illustrator && update({ artist: artistInput.trim() }), 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistInput])

  const sortedSets = useMemo(
    () => Object.values(setMeta).sort((a, b) => setSortKey(b).localeCompare(setSortKey(a))),
    [setMeta],
  )
  // Only offer sets with cards in this language (with images, when those are hidden). The current
  // pick always stays listed. Until the background count arrives, everything is listed.
  const setHasCards = (id) => !counts || (counts[id]?.[hideNoImg ? 1 : 0] || 0) > 0
  // One dropdown: sets grouped under their era (newest era first), each group led by an
  // "All <era> sets" choice. Eras with nothing to show are left out, unless currently picked.
  const setGroups = useMemo(() => {
    const listed = sortedSets.filter((st) => st.id === set || setHasCards(st.id))
    const known = new Set(series.map((e) => e.id))
    const groups = [...series].reverse().map((e) => ({ id: e.id, name: e.name, sets: listed.filter((st) => st.serieId === e.id) }))
    const other = listed.filter((st) => !known.has(st.serieId))
    if (other.length) groups.push({ id: '_other', name: 'Other', sets: other })
    return groups.filter((g) => g.sets.length || g.id === serie)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortedSets, series, counts, hideNoImg, set, serie])

  const hasFilter = !!(name || dex || set || serie || rarities.length || type || ptype || category || illustrator)

  // Run the search
  useEffect(() => {
    if (serie && !serieSets && !set) return // wait for era's set list
    if (ptype && !typeDex) return // wait for the type's species list
    // A specific Pokémon plus a Pokémon type: only search it if it has that type.
    const dexIds = ptype ? (dex ? (typeDex.includes(Number(dex)) ? null : []) : typeDex) : null
    let setIds = set ? [set] : serie ? serieSets : []
    let fallback = null
    if (!hasFilter) {
      if (!sortedSets.length) return
      fallback = sortedSets.find((s) => s.total > 20 && !/promo/i.test(s.name) && !isPocketSet(s.id, s)) || sortedSets[0]
      setIds = [fallback.id]
    }
    let alive = true
    setLoading(true)
    setError(null)
    searchCards(lang, {
      name: dex || dexIds ? '' : name,
      dexId: dex,
      dexIds,
      setIds,
      rarities,
      type,
      category,
      illustrator,
    })
      .then((res) => {
        if (!alive) return
        const q = name.trim().toLowerCase()
        setCards(dexIds && q ? res.filter((c) => c.name.toLowerCase().includes(q)) : res)
        setDefaultSet(fallback)
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, name, dex, set, serie, serieSets, rarities, type, typeDex, ptype, category, illustrator, hasFilter, sortedSets])

  // new filters: start again from the first page of results
  useChangeEffect(() => setShown(PAGE), [lang, name, dex, set, serie, rarityStr, type, ptypeStr, category, illustrator, sort])

  const visible = useMemo(() => {
    let list = hideNoImg ? cards.filter((c) => c.image) : cards
    if (!showPocket) list = list.filter((c) => !isPocketSet(c.setId, setMeta[c.setId]))
    list = list.map((c) => ({ ...c, setName: setMeta[c.setId]?.name || c.setName }))
    const bySet = (a, b) => setSortKey(setMeta[a.setId]).localeCompare(setSortKey(setMeta[b.setId]))
    const sorters = {
      newest: (a, b) => bySet(b, a) || numKey(a.number) - numKey(b.number),
      oldest: (a, b) => bySet(a, b) || numKey(a.number) - numKey(b.number),
      name: (a, b) => a.name.localeCompare(b.name) || bySet(b, a),
      number: (a, b) => numKey(b.number) - numKey(a.number) || bySet(b, a),
    }
    return [...list].sort(sorters[sort] || sorters.newest)
  }, [cards, hideNoImg, showPocket, sort, setMeta])

  const togglePtype = (t) => update({ ptype: ptypes.includes(t) ? ptypes.filter((x) => x !== t) : [...ptypes, t] })
  const toggleRarity = (r) => update({ rarity: rarities.includes(r) ? rarities.filter((x) => x !== r) : [...rarities, r] })
  const quick = QUICK_RARITIES.filter((r) => allRarities.includes(r))
  const others = allRarities.filter((r) => !quick.includes(r))
  const pocketOf = (c) => isPocketSet(c.setId, setMeta[c.setId])
  const pocketHidden = showPocket ? 0 : cards.filter(pocketOf).length
  const hiddenCount = hideNoImg ? cards.filter((c) => !c.image && (showPocket || !pocketOf(c))).length : 0

  return (
    <div className="page search-page">
      <FiltersPanel title="Pokémon cards">
        <label>
          Pokémon or card name
          <NameCombo value={nameInput} onChange={setNameInput} options={species} placeholder="e.g. Charizard, Umbreon, Iono…" />
          {dex ? (
            <small className="hint ok">Matched Pokédex #{dex} — finds every card of this Pokémon in any language.</small>
          ) : lang !== 'en' && name ? (
            <small className="hint">Free-text names must be in the selected language. Pick a Pokémon from the suggestions to search across languages.</small>
          ) : null}
        </label>

        <label>
          Language
          <select value={lang} onChange={(e) => update({ lang: e.target.value, era: '', set: '', rarity: [] })}>
            {LANGUAGES.map((l) => (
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
                {g.id !== '_other' && <option value={`era:${g.id}`}>All {g.name} sets</option>}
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

        <div className="field">
          <span>Rarity</span>
          <div className="chips">
            {quick.map((r) => (
              <button
                key={r}
                className={`chip ${rarities.includes(r) ? 'on' : ''}`}
                title={RARITY_INFO[r]?.note || r}
                onClick={() => toggleRarity(r)}
              >
                {RARITY_INFO[r]?.abbr ? <b>{RARITY_INFO[r].abbr.split(' / ')[0]}</b> : null} {r}
              </button>
            ))}
          </div>
          {others.length > 0 && (
            <select value="" onChange={(e) => e.target.value && toggleRarity(e.target.value)}>
              <option value="">More rarities…</option>
              {others.map((r) => (
                <option key={r} value={r}>
                  {r}
                  {rarities.includes(r) ? ' (selected)' : ''}
                </option>
              ))}
            </select>
          )}
          {rarities.filter((r) => !quick.includes(r)).length > 0 && (
            <div className="chips">
              {rarities
                .filter((r) => !quick.includes(r))
                .map((r) => (
                  <button key={r} className="chip on" onClick={() => toggleRarity(r)}>
                    {r} <PixelIcon name="close" size={8} />
                  </button>
                ))}
            </div>
          )}
        </div>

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
                  className={`chip type-chip t-${t.toLowerCase()} ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  disabled={!on && ptypes.length >= 2}
                  onClick={() => togglePtype(t)}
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
          <NameCombo id="artist" clearLabel="Clear illustrator" value={artistInput} onChange={setArtistInput} options={artists} placeholder="e.g. Mitsuhiro Arita" />
        </label>

        <label className="check">
          <input type="checkbox" checked={hideNoImg} onChange={(e) => update({ img: e.target.checked ? '' : 'all' })} /> Hide cards without images
        </label>
        {serie !== 'tcgp' && !(set && isPocketSet(set)) && (
          <label className="check">
            <input type="checkbox" checked={showPocket} onChange={(e) => update({ pocket: e.target.checked ? '1' : '' })} /> Show TCG Pocket (digital) cards
          </label>
        )}

        {hasFilter && (
          <button className="btn ghost" onClick={() => setParams(lang !== 'en' ? { lang } : {}, { replace: true })}>
            Clear filters
          </button>
        )}
      </FiltersPanel>

      <section className="results">
        <div className="results-bar">
          <div>
            {loading ? (
              'Searching…'
            ) : error ? (
              <span className="error">Search failed: {error}</span>
            ) : (
              <>
                <b>{visible.length}</b> card{visible.length === 1 ? '' : 's'}
                {defaultSet && !hasFilter && <span className="muted"> · newest set: {defaultSet.name}</span>}
                {hiddenCount > 0 && <span className="muted"> · {hiddenCount} without images hidden</span>}
                {pocketHidden > 0 && <span className="muted"> · {pocketHidden} TCG Pocket hidden</span>}
              </>
            )}
          </div>
          <label className="inline">
            Sort
            <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="newest">Newest set first</option>
              <option value="oldest">Oldest set first</option>
              <option value="name">Name A–Z</option>
              <option value="number">Card number (high → low)</option>
            </select>
          </label>
        </div>
        {!loading && !error && visible.length === 0 && (
          <div className="empty">No cards match these filters. Try removing a filter or switching language.</div>
        )}
        <div className={loading ? 'dim' : ''}>
          <CardGrid cards={visible} pageSize={shown} />
        </div>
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
