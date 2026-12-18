import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cardInfo, getCard, extractPrices, getOtherPrintings, getSetMeta, LANGUAGES, RARITY_INFO } from '../lib/tcgdex'
import CopyStepper from './CopyStepper'
import { useOpenCard } from '../App'
import { baseName, getAllRiftbound } from '../lib/riftbound'
import { addToBinder, copiesOf, logPrice, rememberOwnedCard, setCopies, toggleOwned, updateFavorite, useStore } from '../lib/store'
import { CardImage, FavButton } from './CardTile'
import LineChart from './LineChart'
import PixelIcon from './PixelIcon'

const usd = (v) => (v == null ? '—' : `$${Number(v).toFixed(2)}`)
const eur = (v) => (v == null ? '—' : `€${Number(v).toFixed(2)}`)

export function ebaySoldUrl(card) {
  const q = card.game === 'pokemon' ? `${card.name} ${card.setName} ${card.number} pokemon` : `${card.name} ${card.setName} riftbound`
  return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1&_sop=13`
}

export default function CardModal({ card, onClose }) {
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const owned = useStore('owned')
  // Only binders for this card's game (older binders without a game are Pokémon)
  const binders = useStore('binders').filter((b) => (b.game || 'pokemon') === card.game)
  const favorites = useStore('favorites')
  const priceLog = useStore('priceLog')
  const [binderMsg, setBinderMsg] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    if (card.game !== 'pokemon') return
    let alive = true
    setDetail(null)
    setError(null)
    Promise.all([getCard(card.lang, card.id), getSetMeta(card.lang).catch(() => ({}))])
      .then(([d, meta]) => {
        if (!alive) return
        setDetail({ ...d, setMeta: meta[card.setId] })
        const prices = extractPrices(d)
        logPrice(card.key, { usd: prices.usd, eur: prices.eur })
        // keep My Team's copy of this card's details fresh
        if (owned[card.key]) rememberOwnedCard({ ...card, rarity: d.rarity || card.rarity, price: prices.usd ?? null }, cardInfo(d))
        if (favorites[card.key]) {
          updateFavorite(card.key, { rarity: d.rarity || card.rarity, price: prices.usd ?? null, priceEur: prices.eur ?? null })
        }
      })
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.key])

  const full = { ...card, rarity: detail?.rarity || card.rarity }
  const prices = detail ? extractPrices(detail) : null
  const log = priceLog[card.key] || []

  function putInBinder(id) {
    if (!id) return
    const idx = addToBinder(id, full)
    const b = binders.find((x) => x.id === id)
    setBinderMsg(idx === -1 ? `“${b.name}” is full — add pages first.` : `Added to “${b.name}” (slot ${idx + 1}).`)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={card.name}>
        <div className="win-title">
          <PixelIcon name="star" size={14} />
          <span>Card data</span>
          <span className="spacer" />
          <button onClick={onClose} aria-label="Close" autoFocus>
            <PixelIcon name="close" size={16} />
          </button>
        </div>
        <div className="modal-grid">
          <div className="modal-img">
            <CardImage card={card} large />
          </div>
          <div className="modal-info">
            <div className="modal-title">
              <h2>{card.name}</h2>
              <FavButton card={full} size="lg" />
            </div>
            <div className="muted">
              {card.setName} · #{card.number}
              {card.game === 'pokemon' && card.lang !== 'en' && ` · ${LANGUAGES.find((l) => l.code === card.lang)?.label}`}
            </div>

            <div className="actions">
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!owned[card.key]}
                  onChange={() => toggleOwned(card.key, detail ? { ...card, rarity: detail.rarity || card.rarity } : card)}
                />{' '}
                I own this card
              </label>
              {owned[card.key] && (
                <CopyStepper count={copiesOf(owned, card.key)} onChange={(n) => setCopies(card.key, n)} />
              )}
              {binders.length > 0 ? (
                <select value="" onChange={(e) => putInBinder(e.target.value)}>
                  <option value="">Add to binder…</option>
                  {binders.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              ) : (
                <Link to={card.game === 'riftbound' ? '/rift/binders' : '/binders'} onClick={onClose} className="btn ghost small">
                  <PixelIcon name="plus" size={10} /> Create a binder
                </Link>
              )}
            </div>
            {binderMsg && <div className="notice small">{binderMsg}</div>}

            {card.game === 'pokemon' ? (
              <>
                <PokemonDetails card={card} detail={detail} error={error} />
                <OtherPrintings card={card} detail={detail} />
              </>
            ) : (
              <>
                <RiftboundDetails card={card} />
                <RiftboundPrintings card={card} />
              </>
            )}

            <section className="prices">
              <h3>Prices</h3>
              {card.game === 'pokemon' && !detail && !error && <div className="muted">Loading prices…</div>}
              {prices && <PriceBlock prices={prices} log={log} card={card} />}
              {card.game === 'riftbound' && (
                <p className="muted small">
                  No free price feed exists for Riftbound yet — use the links below to see current listings and recent sales.
                </p>
              )}
              <div className="links">
                <a className="btn small" href={ebaySoldUrl(card)} target="_blank" rel="noreferrer">
                  eBay sold listings <PixelIcon name="link" size={10} />
                </a>
                {(prices?.tcgProductId || card.tcgplayerId) && (
                  <a className="btn small ghost" href={`https://www.tcgplayer.com/product/${prices?.tcgProductId || card.tcgplayerId}`} target="_blank" rel="noreferrer">
                    TCGplayer sales history <PixelIcon name="link" size={10} />
                  </a>
                )}
                {prices?.cmProductId && (
                  <a
                    className="btn small ghost"
                    href={`https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=${encodeURIComponent(card.name)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Cardmarket <PixelIcon name="link" size={10} />
                  </a>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ k, v }) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return null
  return (
    <div className="kv">
      <span>{k}</span>
      <span>{Array.isArray(v) ? v.join(', ') : v}</span>
    </div>
  )
}

const FINISH = { normal: 'Non-holo', holo: 'Holo', reverse: 'Reverse holo' }
const SUBTYPE = { shadowless: 'Shadowless', unlimited: 'Unlimited', '1999-2000-copyright': '1999–2000 copyright' }
const titleCase = (s) => s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
const STAMP = { '1st-edition': '1st Edition', 'eb-games': 'EB Games', gamestop: 'GameStop', 'set-logo': 'Set logo', 'trick-or-trade': 'Trick or Trade' }

/** Human names for the ways this card was printed (finish, run and promo stamps). */
function printings(detail) {
  const out = []
  for (const v of detail.variants_detailed || []) {
    const stamps = (v.stamp || []).map((st) => STAMP[st] || titleCase(st))
    const first = stamps.includes('1st Edition')
    const others = stamps.filter((st) => st !== '1st Edition')
    let label = [first && '1st Edition', SUBTYPE[v.subtype] || (v.subtype && titleCase(v.subtype)), FINISH[v.type] || titleCase(v.type || '')]
      .filter(Boolean)
      .join(' ')
    if (others.length) label += ` (${others.join(', ')} stamp)`
    if (label && !out.includes(label)) out.push(label)
  }
  if (out.length) return out
  const simple = { firstEdition: '1st Edition', holo: 'Holo', normal: 'Non-holo', reverse: 'Reverse holo', wPromo: 'WotC Black Star promo' }
  return Object.entries(detail.variants || {}).filter(([, on]) => on).map(([k]) => simple[k] || k)
}

function PokemonDetails({ card, detail, error }) {
  if (error) return <div className="error">Could not load card details: {error}</div>
  if (!detail) return <div className="muted">Loading details…</div>
  const variants = printings(detail)
  return (
    <div className="kvs">
      <Row k="Rarity" v={detail.rarity && (RARITY_INFO[detail.rarity]?.note || detail.rarity) + (RARITY_INFO[detail.rarity]?.abbr ? ` (${RARITY_INFO[detail.rarity].abbr})` : '')} />
      <Row k="Illustrator" v={detail.illustrator} />
      <Row k="HP" v={detail.hp} />
      <Row k="Types" v={detail.types} />
      <Row k="Stage" v={detail.stage} />
      <Row k="Evolves from" v={detail.evolveFrom} />
      <Row k="Trainer type" v={detail.trainerType} />
      <Row
        k="Regulation"
        v={
          detail.regulationMark &&
          `${detail.regulationMark} · ${detail.legal?.standard ? 'Standard legal' : detail.legal?.expanded ? 'Expanded only' : 'Not tournament legal'}`
        }
      />
      <Row k="Printed as" v={variants} />
      {detail.dexId?.length > 0 && (
        <Row k="Pokédex" v={detail.dexId.map((n) => `#${n}`).join(', ')} />
      )}
      {detail.attacks?.length > 0 && (
        <details className="attacks">
          <summary>Attacks & abilities</summary>
          {(detail.abilities || []).map((a) => (
            <p key={a.name}>
              <b>{a.type}: {a.name}</b> — {a.effect}
            </p>
          ))}
          {detail.attacks.map((a) => (
            <p key={a.name}>
              <b>
                {a.name} {a.damage ? `· ${a.damage}` : ''}
              </b>
              {a.effect ? ` — ${a.effect}` : ''}
            </p>
          ))}
        </details>
      )}
      {detail.effect && <p className="small">{detail.effect}</p>}
    </div>
  )
}

/** Same artwork printed elsewhere (same name + same artist), so lookalike tiles make sense. */
function OtherPrintings({ card, detail }) {
  const openCard = useOpenCard()
  const [others, setOthers] = useState(null)
  useEffect(() => {
    setOthers(null)
    if (!detail) return
    let alive = true
    getOtherPrintings(card.lang, detail)
      .then((list) => alive && setOthers(list))
      .catch(() => alive && setOthers([]))
    return () => {
      alive = false
    }
  }, [card.lang, detail])
  if (!others?.length) return null
  const thisDate = detail.setMeta?.date || ''
  const earliest = [...others.map((o) => o.date), thisDate].filter(Boolean).sort()[0]
  return (
    <div className="printings">
      <h3>Also printed in</h3>
      <ul>
        {others.map((o) => (
          <li key={o.id}>
            <button className="link-btn" onClick={() => openCard(o)}>
              {o.setName} · #{o.number}
            </button>
            <span className="muted small">
              {o.date ? ` ${o.date.slice(0, 4)}` : ''}
              {o.date && o.date === earliest ? ' · original' : ''}
            </span>
          </li>
        ))}
      </ul>
      {thisDate && thisDate !== earliest && <p className="muted small">This one is a reprint of an earlier card.</p>}
    </div>
  )
}

/** Other Riftbound printings of the same card (promos, reprints and variants). */
function RiftboundPrintings({ card }) {
  const openCard = useOpenCard()
  const [others, setOthers] = useState(null)
  useEffect(() => {
    let alive = true
    getAllRiftbound()
      .then((all) => {
        const b = baseName(card.name)
        alive && setOthers(all.filter((c) => c.key !== card.key && baseName(c.name) === b))
      })
      .catch(() => alive && setOthers([]))
    return () => {
      alive = false
    }
  }, [card.key, card.name])
  if (!others?.length) return null
  const variant = (c) => c.name.match(/\(([^)]*)\)\s*$/)?.[1]
  return (
    <div className="printings">
      <h3>Also printed in</h3>
      <ul>
        {others.map((o) => (
          <li key={o.key}>
            <button className="link-btn" onClick={() => openCard(o)}>
              {o.setName} · #{o.number}
            </button>
            <span className="muted small">
              {variant(o) ? ` ${variant(o)}` : ''}
              {o.printTag ? ` · ${o.printTag.toLowerCase()}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function RiftboundDetails({ card }) {
  return (
    <div className="kvs">
      <Row k="Rarity" v={card.rarity} />
      <Row k="Type" v={[card.supertype, card.type].filter(Boolean).join(' ')} />
      <Row k="Domains" v={card.domains} />
      <Row k="Energy" v={card.energy} />
      <Row k="Might" v={card.might} />
      <Row k="Power" v={card.power} />
      <Row k="Artist" v={card.artist} />
      <Row k="Variant" v={[card.alternateArt && 'Alternate art', card.overnumbered && 'Overnumbered', card.signature && 'Signature'].filter(Boolean)} />
      {card.text && <p className="small">{card.text}</p>}
      {card.flavour && <p className="small muted"><i>{card.flavour}</i></p>}
    </div>
  )
}

function PriceBlock({ prices, log, card }) {
  const cm = prices.cardmarket
  const hasTcg = prices.tcgplayer.length > 0
  const trend =
    cm &&
    [
      { label: '30-day avg', value: cm.avg30 },
      { label: '7-day avg', value: cm.avg7 },
      { label: '1-day avg', value: cm.avg1 },
      { label: 'Trend now', value: cm.trend },
    ].filter((p) => p.value)

  const last10 = log.slice(-10)
  const logSeries = last10.map((p) => ({ label: p.date.slice(5), value: p.usd ?? p.eur }))
  const logCurrency = last10.some((p) => p.usd != null) ? '$' : '€'

  if (!hasTcg && !cm) {
    return (
      <p className="muted small">
        No price data for this printing{card.lang !== 'en' ? ' (prices are mostly tracked for English and European cards)' : ''}. Check
        recent sales below.
      </p>
    )
  }

  return (
    <>
      {hasTcg && (
        <table className="price-table">
          <thead>
            <tr>
              <th>TCGplayer</th>
              <th>Low</th>
              <th>Market</th>
              <th>Mid</th>
              <th>High</th>
            </tr>
          </thead>
          <tbody>
            {prices.tcgplayer.map((v) => (
              <tr key={v.variant}>
                <td>{v.variant.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}</td>
                <td>{usd(v.lowPrice)}</td>
                <td>
                  <b>{usd(v.marketPrice)}</b>
                </td>
                <td>{usd(v.midPrice)}</td>
                <td>{usd(v.highPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {trend?.length >= 2 && (
        <div className="chart-box">
          <div className="chart-title">
            Cardmarket average sale price <span className="muted small">(EUR, from recent sales)</span>
          </div>
          <LineChart points={trend} currency="€" />
        </div>
      )}
      {cm && (
        <div className="muted small">
          Cardmarket: low {eur(cm.low)} · avg {eur(cm.avg)} · trend {eur(cm.trend)}
        </div>
      )}

      <div className="chart-box">
        <div className="chart-title">
          Your price log <span className="muted small">(last {last10.length} recorded on this device)</span>
        </div>
        {last10.length >= 2 ? (
          <LineChart points={logSeries} currency={logCurrency} color="#9b7bd6" />
        ) : (
          <p className="muted small">
            A snapshot of the market price is saved each day you open this card (or refresh prices on the Favorites page), building
            a history over time.
          </p>
        )}
        {last10.length > 0 && (
          <table className="price-table compact">
            <thead>
              <tr>
                <th>Date</th>
                <th>TCGplayer market</th>
                <th>Cardmarket trend</th>
              </tr>
            </thead>
            <tbody>
              {[...last10].reverse().map((p) => (
                <tr key={p.date}>
                  <td>{p.date}</td>
                  <td>{usd(p.usd)}</td>
                  <td>{eur(p.eur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="muted small">
        Individual “last sold” transactions aren’t available from any free API — use the eBay / TCGplayer links for the latest real
        sales.
      </p>
    </>
  )
}
