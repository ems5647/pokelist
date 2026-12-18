// Riftbound (League of Legends TCG) data via Riftcodex (https://api.riftcodex.com) – free, no key.
import { fetchJSON } from './cache'

const API = 'https://api.riftcodex.com'
const STORE_KEY = 'pl.riftbound.cards'
const TTL = 24 * 60 * 60 * 1000

export function getRiftboundSets() {
  return fetchJSON(`${API}/sets?size=100`, { persist: true }).then((r) =>
    (r.items || r).slice().sort((a, b) => (a.published_on || '').localeCompare(b.published_on || '')),
  )
}

function normalize(c) {
  return {
    key: `riftbound:en:${c.id}`,
    game: 'riftbound',
    lang: 'en',
    id: c.id,
    name: c.name,
    number: c.riftbound_id || String(c.collector_number ?? ''),
    collector: c.collector_number ?? 0,
    setId: c.set?.set_id || '',
    setName: c.set?.label || '',
    rarity: c.classification?.rarity || '',
    type: c.classification?.type || '',
    supertype: c.classification?.supertype || '',
    domains: c.classification?.domain || [],
    text: c.text?.plain || '',
    flavour: c.text?.flavour || '',
    energy: c.attributes?.energy,
    might: c.attributes?.might,
    power: c.attributes?.power,
    artist: c.media?.artist || '',
    image: c.media?.image_url || null,
    imageLarge: c.media?.image_url || null,
    tcgplayerId: c.tcgplayer_id || null,
    tags: c.tags || [],
    alternateArt: !!c.metadata?.alternate_art,
    overnumbered: !!c.metadata?.overnumbered,
    signature: !!c.metadata?.signature,
    landscape: c.orientation === 'landscape',
    updatedOn: c.metadata?.updated_on || '',
  }
}

/**
 * Newer sets (e.g. Vendetta) arrive without variant flags or name suffixes, so an alt art looks
 * like a repeat of the normal card. The collector id still tells them apart: "ven-042a-166" has a
 * letter (alternate art), "ven-170-166" is past the set size (overnumbered), "235*" is a signature.
 */
function inferVariants(cards) {
  for (const c of cards) {
    const m = /-(\d+)([a-z]*)(\*?)-(\d+)$/i.exec(c.number || '')
    if (!m) continue
    const [, num, letter, star, total] = m
    if (letter) c.alternateArt = true
    if (Number(num) > Number(total)) c.overnumbered = true
    if (star) c.signature = true
    if (/\([^)]*\)\s*$/.test(c.name)) continue // already named, e.g. "(Metal)"
    // A second alt art of one card ("246b") gets its letter so the two can be told apart
    const alt = letter && letter.toLowerCase() !== 'a' ? `Alternate Art ${letter.toUpperCase()}` : 'Alternate Art'
    const label = c.signature ? 'Signature' : c.overnumbered ? 'Overnumbered' : c.alternateArt ? alt : null
    if (label) c.name = `${c.name} (${label})`
  }
  return cards
}

/**
 * Riftcodex sometimes holds two records for the same printing (an older import
 * and a newer, more complete one). Keep one per set + collector id + name,
 * preferring the record with a TCGplayer id, then the most recently updated.
 * Real variants (Metal, Alternate Art, Overnumbered…) have different names, so they stay.
 */
function dedupe(cards) {
  const best = new Map()
  for (const c of cards) {
    const k = `${c.setId}|${c.number}|${c.name.trim().toLowerCase()}`
    const prev = best.get(k)
    const score = (x) => (x.tcgplayerId ? 2 : 0) + (x.flavour ? 1 : 0)
    if (!prev || score(c) > score(prev) || (score(c) === score(prev) && (c.updatedOn || '') > (prev.updatedOn || ''))) {
      best.set(k, c)
    }
  }
  // Old Legend records lack the champion prefix ("Eye of Twilight" beside the current
  // "Shen - Eye of Twilight", same collector id): drop the one without it.
  const kept = [...best.values()]
  const byNumber = new Map()
  for (const c of kept) {
    const k = `${c.setId}|${c.number}`
    byNumber.set(k, [...(byNumber.get(k) || []), c])
  }
  return kept.filter((c) => {
    const n = c.name.trim().toLowerCase()
    return !byNumber.get(`${c.setId}|${c.number}`).some((o) => o !== c && o.name.trim().toLowerCase().endsWith(` - ${n}`))
  })
}

/** Name without a variant suffix: "Yasuo - Unforgiven (Metal)" -> "Yasuo - Unforgiven". */
export const baseName = (name) => name.replace(/\s*\([^)]*\)\s*$/, '')

/** Tile tag per card key ('Promo' | 'Reprint'), filled once the card list has loaded. */
export const riftboundTags = new Map()

/**
 * Promo: anything from a promotional set. Reprint: the same card (same base name) was already in an
 * earlier regular set; at equal dates the main set counts as first (e.g. Origins before Proving Grounds).
 */
function tagPrintings(cards, sets) {
  const info = Object.fromEntries(
    sets.map((s) => [s.set_id, { date: (s.published_on || '').slice(0, 10), promo: /promo/i.test(s.name || ''), side: /:/.test(s.name || '') }]),
  )
  const rank = (setId) => {
    const i = info[setId] || {}
    return `${i.date || '9999'}|${i.side ? 1 : 0}`
  }
  const first = {}
  for (const c of cards) {
    if (info[c.setId]?.promo) continue
    const b = baseName(c.name)
    if (!first[b] || rank(c.setId) < rank(first[b])) first[b] = c.setId
  }
  for (const c of cards) {
    const tag = info[c.setId]?.promo ? 'Promo' : first[baseName(c.name)] && first[baseName(c.name)] !== c.setId ? 'Reprint' : null
    c.printTag = tag
    if (tag) riftboundTags.set(c.key, tag)
    else riftboundTags.delete(c.key)
  }
  return cards
}

let allPromise = null

/** All Riftbound cards (~1.5k), fetched once and cached for a day. */
export function getAllRiftbound() {
  if (allPromise) return allPromise
  allPromise = (async () => {
    try {
      const raw = localStorage.getItem(STORE_KEY)
      if (raw) {
        const { t, v } = JSON.parse(raw)
        if (Date.now() - t < TTL && Array.isArray(v) && v.length) {
          return tagPrintings(dedupe(inferVariants(v)), await getRiftboundSets().catch(() => []))
        }
      }
    } catch { /* ignore */ }

    const first = await fetchJSON(`${API}/cards?size=100&page=1`)
    const pages = first.pages || 1
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, (_, i) => fetchJSON(`${API}/cards?size=100&page=${i + 2}`)),
    )
    const raw = [first, ...rest].flatMap((r) => r.items).map(normalize)
    const cards = tagPrintings(dedupe(inferVariants(raw)), await getRiftboundSets().catch(() => []))
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ t: Date.now(), v: cards }))
    } catch { /* too big for storage – fine, memory only */ }
    return cards
  })()
  allPromise.catch(() => (allPromise = null))
  return allPromise
}
