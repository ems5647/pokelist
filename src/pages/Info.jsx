import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { GENERATIONS, artwork, getAllSpecies, getPokemonInfo } from '../lib/pokeapi'
import { RARITY_INFO, getSeries, getSetMeta } from '../lib/tcgdex'
import { getRiftboundSets } from '../lib/riftbound'
import { ERA_INFO, RIFTBOUND_INFO } from '../data/eras'
import PixelIcon from '../components/PixelIcon'
import { useChangeEffect, useRememberedState } from '../lib/memory'

export default function Info() {
  return (
    <div className="page">
      <div className="tabs">
        <NavLink end to="/info">
          Pokédex
        </NavLink>
        <NavLink to="/info/eras">Pokémon TCG eras & sets</NavLink>
        <NavLink to="/info/rarities">Rarity guide</NavLink>
      </div>
      <Routes>
        <Route index element={<Pokedex />} />
        <Route path="eras" element={<Eras />} />
        <Route path="rarities" element={<Rarities />} />
      </Routes>
    </div>
  )
}

// ---------------- Pokédex ----------------
function Pokedex() {
  const [species, setSpecies] = useState([])
  const [error, setError] = useState(null)
  const [q, setQ] = useRememberedState('info.dex.q', '')
  const [gen, setGen] = useRememberedState('info.dex.gen', 0)
  const [open, setOpen] = useState(null)
  const [limit, setLimit] = useRememberedState('info.dex.limit', 151)

  useEffect(() => {
    getAllSpecies().then(setSpecies).catch((e) => setError(e.message))
  }, [])
  useChangeEffect(() => setLimit(151), [q, gen])

  const list = useMemo(() => {
    const needle = q.toLowerCase().trim()
    return species.filter(
      (s) => (!gen || s.gen === gen) && (!needle || s.name.toLowerCase().includes(needle) || String(s.id) === needle.replace('#', '')),
    )
  }, [species, q, gen])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pokédex</h1>
          <p className="muted">Every Pokémon from #1 to #{species.length || '…'}. Click one to learn about it and jump to its cards.</p>
        </div>
      </div>
      <div className="toolbar">
        <input placeholder="Search by name or number…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">
          <button className={`chip ${gen === 0 ? 'on' : ''}`} onClick={() => setGen(0)}>
            All
          </button>
          {GENERATIONS.filter((g) => species.some((s) => s.gen === g.n)).map((g) => (
            <button key={g.n} className={`chip ${gen === g.n ? 'on' : ''}`} onClick={() => setGen(g.n)} title={g.games}>
              Gen {g.n} · {g.region}
            </button>
          ))}
        </div>
      </div>
      {gen > 0 && (
        <p className="muted small">
          Generation {gen} — {GENERATIONS[gen - 1].region} ({GENERATIONS[gen - 1].games})
        </p>
      )}
      {error && <div className="error">Could not load the Pokédex: {error}</div>}
      <div className="dex-grid">
        {list.slice(0, limit).map((s) => (
          <button key={s.id} className="dex-tile" onClick={() => setOpen(s)}>
            <img src={artwork(s.id)} alt={s.name} loading="lazy" />
            <span className="muted small">#{String(s.id).padStart(4, '0')}</span>
            <b>{s.name}</b>
          </button>
        ))}
      </div>
      {list.length > limit && (
        <div className="center">
          <button className="btn" onClick={() => setLimit((l) => l + 200)}>
            Show more ({list.length - limit} left)
          </button>
        </div>
      )}
      {open && <PokemonModal species={open} onClose={() => setOpen(null)} />}
    </>
  )
}

const STAT_NAMES = { hp: 'HP', attack: 'Attack', defense: 'Defense', 'special-attack': 'Sp. Atk', 'special-defense': 'Sp. Def', speed: 'Speed' }

function PokemonModal({ species, onClose }) {
  const [info, setInfo] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    getPokemonInfo(species.id).then(setInfo).catch((e) => setError(e.message))
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [species.id, onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal small-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="win-title">
          <PixelIcon name="star" size={14} />
          <span>Pokédex data</span>
          <span className="spacer" />
          <button onClick={onClose} aria-label="Close">
            <PixelIcon name="close" size={16} />
          </button>
        </div>
        <div className="dex-detail">
          <img src={artwork(species.id)} alt={species.name} />
          <div>
            <div className="muted">#{String(species.id).padStart(4, '0')}</div>
            <h2>{info?.name || species.name}</h2>
            {info?.jaName && <div className="muted">{info.jaName}</div>}
            {error && <div className="error">{error}</div>}
            {!info && !error && <div className="muted">Loading…</div>}
            {info && (
              <>
                <div className="types">
                  {info.types.map((t) => (
                    <span key={t} className={`type type-${t}`}>
                      {t}
                    </span>
                  ))}
                  {info.legendary && <span className="type special">Legendary</span>}
                  {info.mythical && <span className="type special">Mythical</span>}
                </div>
                <p>
                  <i>{info.genus}</i>
                </p>
                <p>{info.flavor}</p>
                <div className="kvs">
                  <div className="kv">
                    <span>Generation</span>
                    <span>
                      {info.generation} ({GENERATIONS[info.generation - 1]?.region})
                    </span>
                  </div>
                  {info.evolvesFrom && (
                    <div className="kv">
                      <span>Evolves from</span>
                      <span>{info.evolvesFrom}</span>
                    </div>
                  )}
                  <div className="kv">
                    <span>Height / Weight</span>
                    <span>
                      {info.height} m / {info.weight} kg
                    </span>
                  </div>
                  <div className="kv">
                    <span>Abilities</span>
                    <span>{info.abilities.join(', ')}</span>
                  </div>
                </div>
                <div className="stats">
                  {info.stats.map((s) => (
                    <div key={s.name} className="stat">
                      <span>{STAT_NAMES[s.name] || s.name}</span>
                      <b>{s.value}</b>
                      <div className="bar">
                        <div style={{ width: `${Math.min(100, (s.value / 200) * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            <Link className="btn" to={`/pokemon?q=${encodeURIComponent(species.name)}&dex=${species.id}`}>
              See all {species.name} cards <PixelIcon name="right" size={10} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------- Eras ----------------
function Eras() {
  const [series, setSeries] = useState([])
  const [meta, setMeta] = useState({})
  const [error, setError] = useState(null)
  const [openEra, setOpenEra] = useRememberedState('info.era', 'sv')

  useEffect(() => {
    Promise.all([getSeries('en'), getSetMeta('en')])
      .then(([s, m]) => {
        setSeries(s)
        setMeta(m)
      })
      .catch((e) => setError(e.message))
  }, [])

  const eras = useMemo(() => {
    const bySerie = {}
    for (const s of Object.values(meta)) {
      if (!s.serieId) continue
      ;(bySerie[s.serieId] ||= []).push(s)
    }
    return series
      .map((s) => {
        const sets = (bySerie[s.id] || []).sort((a, b) => (a.date || '').localeCompare(b.date || ''))
        const dates = sets.map((x) => x.date).filter(Boolean)
        return { ...s, sets, start: dates[0], end: dates[dates.length - 1] }
      })
      .sort((a, b) => (b.start || '0').localeCompare(a.start || '0'))
  }, [series, meta])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pokémon TCG eras & sets</h1>
          <p className="muted">From Base Set in 1999 to today. Open an era to see every set; click a set to browse its cards.</p>
        </div>
      </div>
      {error && <div className="error">Could not load eras: {error}</div>}
      <div className="eras">
        {eras.map((era) => {
          const info = ERA_INFO[era.id] || {}
          const isOpen = openEra === era.id
          return (
            <section key={era.id} className={`era ${isOpen ? 'open' : ''}`}>
              <button className="era-head" onClick={() => setOpenEra(isOpen ? null : era.id)}>
                {era.logo ? <img src={`${era.logo}.webp`} alt="" loading="lazy" /> : <div className="era-logo-ph">{era.name}</div>}
                <div>
                  <h2>{era.name}</h2>
                  <div className="muted small">
                    {info.years || [era.start?.slice(0, 4), era.end?.slice(0, 4)].filter(Boolean).join('–')} · {era.sets.length} sets
                  </div>
                </div>
                <span className="chev">
                  <PixelIcon name={isOpen ? 'minus' : 'plus'} size={12} />
                </span>
              </button>
              {info.blurb && <p className="era-blurb">{info.blurb}</p>}
              {info.highlights && (
                <div className="chips">
                  {info.highlights.map((h) => (
                    <span key={h} className="chip static">
                      {h}
                    </span>
                  ))}
                </div>
              )}
              {isOpen && (
                <div className="set-grid">
                  {[...era.sets].reverse().map((s) => (
                    <Link key={s.id} className="set-tile" to={`/pokemon?era=${era.id}&set=${encodeURIComponent(s.id)}`}>
                      <div className="set-logo">{s.logo ? <img src={s.logo} alt="" loading="lazy" /> : <span>{s.name}</span>}</div>
                      <b>{s.name}</b>
                      <span className="muted small">
                        {s.date || 'Date unknown'} · {s.official ?? '?'}
                        {s.total && s.total !== s.official ? ` (+${s.total - s.official} secret)` : ''} cards
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

// ---------------- Rarity guide ----------------
const RARITY_GUIDE = [
  ['Common / Uncommon / Rare', 'C / U / R', 'The base rarities, marked with a circle, diamond and star symbol at the bottom of the card.'],
  ['Double Rare', 'RR', 'Regular (non-full-art) Pokémon ex / V cards.'],
  ['Illustration Rare', 'IR (JP: AR)', 'Scarlet & Violet era. A normal Pokémon with full-card illustrated artwork that extends past the frame. Numbered past the main set.'],
  ['Ultra Rare', 'UR / SR', 'Full-art Pokémon ex and full-art Supporters with textured silver-ish finish.'],
  ['Special Illustration Rare', 'SIR (JP: SAR)', 'The big modern chase card: a Pokémon ex or Supporter in a full scene illustration, usually the most valuable cards in a set.'],
  ['Hyper Rare', 'HR (JP: UR)', 'Gold, etched cards — gold Pokémon ex, items and energy.'],
  ['Shiny Rare / Shiny Ultra Rare', 'S / SSR', 'Shiny-coloured Pokémon from special sets like Shining Fates and Paldean Fates.'],
  ['ACE SPEC Rare', 'ACE', 'Powerful one-per-deck Trainer cards with a pink/rainbow ACE SPEC banner.'],
  ['Character Rare / Character Super Rare', 'CHR / CSR', 'Japanese sub-set (and English Trainer Gallery) featuring Pokémon alongside their trainers.'],
  ['Alternate Art', 'Alt Art', 'Sword & Shield era: V / VMAX cards with special full-scene art (TCGdex usually lists them as “Ultra Rare” or “Secret Rare”).'],
  ['Secret Rare / Rainbow Rare', 'SR / RR', 'Cards numbered above the official set count — rainbow, gold or special versions.'],
  ['Mega Hyper Rare', 'MUR', 'Mega Evolution era gold/rainbow Mega Pokémon ex.'],
  ['Promo', 'PR', 'Cards from boxes, events and promotions, usually with a black-star promo number.'],
]

function Rarities() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Rarity guide</h1>
          <p className="muted">What collectors mean by IR, SIR, AR, SAR and more — and how they map to search filters.</p>
        </div>
      </div>
      <div className="rarity-wrap">
      <table className="rarity-table">
        <thead>
          <tr>
            <th>Rarity</th>
            <th>Short</th>
            <th>What it is</th>
          </tr>
        </thead>
        <tbody>
          {RARITY_GUIDE.map(([n, a, d]) => (
            <tr key={n}>
              <td>
                <b>{n}</b>
              </td>
              <td>
                <span className="chip static">{a}</span>
              </td>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="muted small quick-rarity">
        Quick search:{' '}
        {['Illustration rare', 'Special illustration rare', 'Hyper rare', 'Ultra Rare'].map((r) => (
          <Link key={r} className="chip" to={`/pokemon?rarity=${encodeURIComponent(r)}`}>
            {RARITY_INFO[r]?.abbr?.split(' / ')[0]} · {r}
          </Link>
        ))}
      </p>
    </>
  )
}

// ---------------- Riftbound ----------------
export function RiftboundInfo() {
  const [sets, setSets] = useState([])
  const [error, setError] = useState(null)
  useEffect(() => {
    getRiftboundSets().then(setSets).catch((e) => setError(e.message))
  }, [])
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Riftbound</h1>
          <p className="muted">The League of Legends trading card game.</p>
        </div>
      </div>
      <p className="era-blurb">{RIFTBOUND_INFO.blurb}</p>
      <h3>Rarities</h3>
      <div className="kvs narrow">
        {RIFTBOUND_INFO.rarities.map((r) => (
          <div key={r.name} className="kv">
            <span>{r.name}</span>
            <span>{r.desc}</span>
          </div>
        ))}
      </div>
      <h3>Sets</h3>
      {error && <div className="error">{error}</div>}
      <div className="set-grid">
        {[...sets].reverse().map((s) => (
          <Link key={s.set_id} className="set-tile" to={`/rift/cards?set=${s.set_id}`}>
            <div className="set-logo">
              <span className="rb-code">{s.set_id}</span>
            </div>
            <b>{s.name}</b>
            <span className="muted small">
              {s.published_on?.slice(0, 10) || 'Date unknown'} · {s.card_count} cards
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}
