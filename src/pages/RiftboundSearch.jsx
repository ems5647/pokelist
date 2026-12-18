import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useChangeEffect, useRememberedState } from '../lib/memory'
import NameCombo from '../components/NameCombo'
import { getAllRiftbound, getRiftboundSets } from '../lib/riftbound'
import { CardGrid } from '../components/CardTile'
import FiltersPanel from '../components/FiltersPanel'

const PAGE = 60
const RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Showcase', 'Promo']

export default function RiftboundSearch() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const set = params.get('set') || ''
  const rarity = params.get('rarity') || ''
  const rarities = useMemo(() => (rarity ? rarity.split(',') : []), [rarity])
  const type = params.get('type') || ''
  const domain = params.get('domain') || ''
  const variant = params.get('variant') || ''
  const artist = params.get('artist') || ''
  const sort = params.get('sort') || 'set'

  const [cards, setCards] = useState([])
  const [sets, setSets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [shown, setShown] = useRememberedState('riftbound.shown', PAGE)
  const [qInput, setQInput] = useState(q)
  const [artistInput, setArtistInput] = useState(artist)

  const update = (patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
        return next
      },
      { replace: true },
    )

  useEffect(() => {
    Promise.all([getAllRiftbound(), getRiftboundSets().catch(() => [])])
      .then(([c, s]) => {
        setCards(c)
        setSets(s)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const t = setTimeout(() => qInput !== q && update({ q: qInput.trim() }), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput])

  useEffect(() => {
    const t = setTimeout(() => artistInput.trim() !== artist && update({ artist: artistInput.trim() }), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artistInput])
  useEffect(() => setArtistInput((cur) => (cur.trim() === artist ? cur : artist)), [artist])

  useChangeEffect(() => setShown(PAGE), [q, set, rarity, type, domain, variant, artist, sort])

  const options = useMemo(() => {
    const uniq = (f) => [...new Set(cards.flatMap(f).filter(Boolean))].sort()
    const rarities = uniq((c) => [c.rarity]).sort((a, b) => {
      const ia = RARITY_ORDER.indexOf(a)
      const ib = RARITY_ORDER.indexOf(b)
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    })
    // Shared credits ("A & B") are split so each artist is suggested on their own
    const artists = uniq((c) => c.artist.split(/\s*(?:&|,|\band\b)\s*/i).map((a) => a.trim())).map((a) => ({ id: a, name: a, tag: '' }))
    return { rarities, types: uniq((c) => [c.type]), domains: uniq((c) => c.domains), artists }
  }, [cards])

  // Riftbound has no eras, so the set list is grouped by kind instead: main releases, side
  // products like Proving Grounds (named "Main: Extra"), and promo sets. Newest first in each.
  const setGroups = useMemo(() => {
    const kind = (st) => (/promo/i.test(st.name) ? 'promo' : st.name.includes(':') ? 'extra' : 'main')
    const names = { main: 'Main sets', extra: 'Supplemental sets', promo: 'Promo sets' }
    const byDate = [...sets].sort((a, b) => (b.published_on || '').localeCompare(a.published_on || ''))
    return ['main', 'extra', 'promo']
      .map((id) => ({
        id,
        name: names[id],
        sets: byDate
          .filter((st) => kind(st) === id)
          .map((st) => ({ ...st, label: st.name.replace(/^Riftbound\s+/i, '').replace(/\s+Cards$/i, '') })),
      }))
      .filter((g) => g.sets.length)
  }, [sets])
  const groupSetIds = useMemo(
    () => Object.fromEntries(setGroups.map((g) => [`group:${g.id}`, g.sets.map((st) => st.set_id)])),
    [setGroups],
  )

  const setOrder = useMemo(() => Object.fromEntries(sets.map((s, i) => [s.set_id, i])), [sets])

  const visible = useMemo(() => {
    const needle = q.toLowerCase()
    const artistNeedle = artist.toLowerCase()
    let list = cards.filter(
      (c) =>
        (!needle || c.name.toLowerCase().includes(needle) || c.tags.some((t) => t.toLowerCase().includes(needle)) || c.text.toLowerCase().includes(needle)) &&
        (!set || c.setId === set || groupSetIds[set]?.includes(c.setId)) &&
        (!rarities.length || rarities.includes(c.rarity)) &&
        (!type || c.type === type) &&
        (!domain || c.domains.includes(domain)) &&
        (!artistNeedle || c.artist.toLowerCase().includes(artistNeedle)) &&
        (!variant ||
          (variant === 'alt' && c.alternateArt) ||
          (variant === 'over' && c.overnumbered) ||
          (variant === 'sig' && c.signature) ||
          (variant === 'special' && (c.alternateArt || c.overnumbered || c.signature))),
    )
    const so = (c) => setOrder[c.setId] ?? -1
    const sorters = {
      set: (a, b) => so(b) - so(a) || a.collector - b.collector,
      name: (a, b) => a.name.localeCompare(b.name),
      rarity: (a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || Number(b.signature) - Number(a.signature),
    }
    return list.sort(sorters[sort] || sorters.set)
  }, [cards, q, set, rarities, type, domain, variant, artist, sort, setOrder, groupSetIds])

  const hasFilter = q || set || rarity || type || domain || variant || artist

  // Suggestions: every champion, plus each distinct card name (variant suffixes like "(Metal)" dropped)
  const nameOptions = useMemo(() => {
    const out = new Map()
    for (const c of cards) {
      const base = c.name.replace(/\s*\([^)]*\)\s*$/, '')
      const champ = base.includes(' - ') ? base.split(' - ')[0] : null
      if (champ && !out.has(champ)) out.set(champ, { id: 'c:' + champ, name: champ, tag: 'Champion' })
      if (!out.has(base)) out.set(base, { id: base, name: base, tag: c.type || c.supertype || 'Card' })
    }
    return [...out.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [cards])

  return (
    <div className="page search-page">
      <FiltersPanel title="Riftbound cards">
        <label>
          Name, champion or text
          <NameCombo id="rb-name" value={qInput} onChange={setQInput} options={nameOptions} placeholder="e.g. Jinx, Ahri, Yasuo…" />
        </label>
        <label>
          Set
          <select value={set} onChange={(e) => update({ set: e.target.value })}>
            <option value="">All sets</option>
            {setGroups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.sets.length > 1 && <option value={`group:${g.id}`}>All {g.name.toLowerCase()}</option>}
                {g.sets.map((s) => (
                  <option key={s.set_id} value={s.set_id}>
                    {s.label} {s.published_on ? `(${s.published_on.slice(0, 4)})` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="field">
          <span>Rarity</span>
          <div className="chips">
            {options.rarities.map((r) => (
              <button
                key={r}
                type="button"
                className={`chip ${rarities.includes(r) ? 'on' : ''}`}
                aria-pressed={rarities.includes(r)}
                onClick={() => update({ rarity: (rarities.includes(r) ? rarities.filter((x) => x !== r) : [...rarities, r]).join(',') })}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>Special versions</span>
          <div className="chips">
            {[
              ['special', 'Any special'],
              ['alt', 'Alt art'],
              ['over', 'Overnumbered'],
              ['sig', 'Signature'],
            ].map(([v, label]) => (
              <button key={v} className={`chip ${variant === v ? 'on' : ''}`} onClick={() => update({ variant: variant === v ? '' : v })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="row2">
          <label>
            Card type
            <select value={type} onChange={(e) => update({ type: e.target.value })}>
              <option value="">Any</option>
              {options.types.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Domain
            <select value={domain} onChange={(e) => update({ domain: e.target.value })}>
              <option value="">Any</option>
              {options.domains.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Artist
          <NameCombo id="rb-artist" clearLabel="Clear artist" value={artistInput} onChange={setArtistInput} options={options.artists} placeholder="e.g. Kudos Productions" />
        </label>
        {hasFilter && (
          <button
            className="btn ghost"
            onClick={() => {
              setQInput('')
              setArtistInput('')
              setParams({}, { replace: true })
            }}
          >
            Clear filters
          </button>
        )}
      </FiltersPanel>
      <section className="results">
        <div className="results-bar">
          <div>
            {loading ? 'Loading all Riftbound cards…' : error ? <span className="error">Could not load cards: {error}</span> : <><b>{visible.length}</b> cards</>}
          </div>
          <label className="inline">
            Sort
            <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="set">Newest set first</option>
              <option value="name">Name A–Z</option>
              <option value="rarity">Rarity (high → low)</option>
            </select>
          </label>
        </div>
        {!loading && !error && visible.length === 0 && <div className="empty">No cards match these filters.</div>}
        <CardGrid cards={visible} pageSize={shown} />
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
