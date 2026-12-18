// Pokémon TCG data via TCGdex (https://tcgdex.dev) – free, no key, multi-language, includes images and prices.
import { fetchJSON } from './cache'

const API = 'https://api.tcgdex.net/v2'

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ja', label: 'Japanese (日本語)' },
  { code: 'zh-tw', label: 'Chinese Trad. (繁體中文)' },
  { code: 'ko', label: 'Korean (한국어)' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'es', label: 'Spanish' },
  { code: 'it', label: 'Italian' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'id', label: 'Indonesian' },
  { code: 'th', label: 'Thai' },
]

// Friendly labels / collector abbreviations for TCGdex rarity names.
export const RARITY_INFO = {
  'Common': { abbr: 'C' },
  'Uncommon': { abbr: 'U' },
  'Rare': { abbr: 'R' },
  'Rare Holo': { abbr: 'Holo' },
  'Holo Rare': { abbr: 'Holo' },
  'Double rare': { abbr: 'RR' },
  'Triple Rare': { abbr: 'RRR' },
  'Illustration rare': { abbr: 'IR / AR', note: 'Illustration Rare (Japanese: Art Rare)' },
  'Special illustration rare': { abbr: 'SIR / SAR', note: 'Special Illustration Rare (Japanese: Special Art Rare)' },
  'Ultra Rare': { abbr: 'UR / SR', note: 'Full-art Ultra Rare' },
  'Hyper rare': { abbr: 'HR', note: 'Gold Hyper Rare' },
  'Mega Hyper Rare': { abbr: 'MUR' },
  'Secret Rare': { abbr: 'SR' },
  'Shiny rare': { abbr: 'S' },
  'Shiny Ultra Rare': { abbr: 'SSR' },
  'ACE SPEC Rare': { abbr: 'ACE' },
  'Character Rare': { abbr: 'CHR' },
  'Character Super Rare': { abbr: 'CSR' },
  'Amazing Rare': { abbr: 'A' },
  'Radiant Rare': { abbr: 'K' },
  'Rare Holo LV.X': { abbr: 'LV.X' },
  'Rare PRIME': { abbr: 'PRIME' },
  'LEGEND': { abbr: 'LEGEND' },
  'Shiny rare V': { abbr: 'SV' },
  'Shiny rare VMAX': { abbr: 'SV' },
  'Classic Collection': { abbr: 'CC' },
  'Full Art Trainer': { abbr: 'FA' },
  'Black White Rare': { abbr: 'BWR' },
  'Mega Attack Rare': { abbr: 'MAR' },
  'Promo': { abbr: 'PR' },
}

// Rarities most collectors care about, shown as quick chips.
export const QUICK_RARITIES = [
  'Illustration rare',
  'Special illustration rare',
  'Ultra Rare',
  'Hyper rare',
  'Double rare',
  'Shiny rare',
  'Shiny Ultra Rare',
  'Character Rare',
  'Character Super Rare',
  'Secret Rare',
  'Mega Hyper Rare',
  'ACE SPEC Rare',
]

export const rarityLabel = (r) => (RARITY_INFO[r]?.abbr ? `${r} (${RARITY_INFO[r].abbr})` : r)

export const ENERGY_TYPES = ['Grass', 'Fire', 'Water', 'Lightning', 'Psychic', 'Fighting', 'Darkness', 'Metal', 'Fairy', 'Dragon', 'Colorless']

export const imgSmall = (base) => (base ? `${base}/low.webp` : null)
export const imgLarge = (base) => (base ? `${base}/high.webp` : null)

export const setIdOf = (cardId) => cardId.slice(0, cardId.lastIndexOf('-'))

export function getRarities(lang) {
  return fetchJSON(`${API}/${lang}/rarities`, { persist: true })
}

export function getSeries(lang) {
  return fetchJSON(`${API}/${lang}/series`, { persist: true })
}

export function getSerie(lang, id) {
  return fetchJSON(`${API}/${lang}/series/${encodeURIComponent(id)}`, { persist: true })
}

export function getSet(lang, id) {
  return fetchJSON(`${API}/${lang}/sets/${encodeURIComponent(id)}`, { persist: true })
}

export function getCard(lang, id) {
  // Prices change, so only cache in memory.
  return fetchJSON(`${API}/${lang}/cards/${encodeURIComponent(id)}`)
}

/** Release dates for every English set (one GraphQL call). */
function getEnglishSetDates() {
  return fetchJSON(`${API}/graphql`, {
    persist: true,
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '{ sets { id releaseDate serie { id } } }' }),
    },
  }).then((r) => r.data.sets)
}

/**
 * Map of setId -> { id, name, logo, symbol, total, official, date, order, serieId } for a language.
 * Dates come from the English data (same set ids across most languages).
 */
const setMetaCache = {}

/**
 * Cards per set in a language: { setId: [cards, cardsWithImages] }. Built from the full card list
 * (~2 MB, can take 10+ s), so it runs in the background and the small result is kept for a week.
 */
const countCache = {}
export function getSetCardCounts(lang) {
  const key = 'pl.setcounts:' + lang
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved && Date.now() - saved.t < 7 * 24 * 3600 * 1000) return Promise.resolve(saved.v)
  } catch {
    /* ignore */
  }
  countCache[lang] ||= fetch(`${API}/${lang}/cards`)
    .then((r) => {
      if (!r.ok) throw new Error(`Request failed (${r.status})`)
      return r.json()
    })
    .then((list) => {
      const v = {}
      for (const c of list) {
        const e = (v[setIdOf(c.id)] ||= [0, 0])
        e[0]++
        if (c.image) e[1]++
      }
      try {
        localStorage.setItem(key, JSON.stringify({ t: Date.now(), v }))
      } catch {
        /* storage full: keep it for this session only */
      }
      return v
    })
  countCache[lang].catch(() => delete countCache[lang])
  return countCache[lang]
}
export function getSetMeta(lang) {
  if (setMetaCache[lang]) return setMetaCache[lang]
  setMetaCache[lang] = Promise.all([
    fetchJSON(`${API}/${lang}/sets`, { persist: true }),
    getEnglishSetDates().catch(() => []),
  ]).then(([sets, dates]) => {
    const dateMap = Object.fromEntries(dates.map((d) => [d.id, d]))
    const meta = {}
    sets.forEach((s, i) => {
      meta[s.id] = {
        id: s.id,
        name: s.name,
        logo: s.logo ? `${s.logo}.webp` : null,
        symbol: s.symbol ? `${s.symbol}.webp` : null,
        total: s.cardCount?.total,
        official: s.cardCount?.official,
        date: dateMap[s.id]?.releaseDate || null,
        serieId: dateMap[s.id]?.serie?.id || null,
        order: i,
      }
    })
    return meta
  })
  setMetaCache[lang].catch(() => delete setMetaCache[lang])
  return setMetaCache[lang]
}

/** Every illustrator credited in a language (falls back to English), cleaned and sorted. */
export function getIllustrators(lang) {
  const load = (l) => fetchJSON(`${API}/${l}/illustrators`, { persist: true, ttl: 7 * 24 * 3600 * 1000 })
  return load(lang)
    .catch(() => load('en'))
    .then((list) =>
      [...new Set(list.map((n) => String(n).trim()).filter((n) => n && (n.match(/"/g) || []).length % 2 === 0))].sort((a, b) =>
        a.localeCompare(b),
      ),
    )
}

/** TCG Pocket (the mobile game) sets are digital-only. */
export const isPocketSet = (setId, meta) =>
  meta?.serieId === 'tcgp' || /^(A\d+[a-z]?|B\d+[a-z]?|P-[A-Z])$/.test(setId || '')

/** Short tile label for sets that are promos, reprints or trainer kits (null for regular sets). */
export function setBadge(setId = '', setName = '') {
  if (isPocketSet(setId)) return 'TCG Pocket'
  if (/^tk-/.test(setId) || /trainer kit/i.test(setName)) return 'Trainer kit'
  if (['cel25cc', '30th-c', 'lc'].includes(setId) || /classic collection|legendary collection/i.test(setName)) return 'Reprint'
  if (/promo|mcdonald|futsal/i.test(setName) || /^pop\d/.test(setId)) return 'Promo'
  return null
}

/** Other physical printings of the same card: same name, artist, HP and attacks (artists reuse names across new art). */
export async function getOtherPrintings(lang, detail) {
  if (!detail?.name || !detail?.illustrator) return []
  const p = new URLSearchParams({ name: `eq:${detail.name}`, illustrator: `eq:${detail.illustrator}` })
  const [list, meta] = await Promise.all([fetchJSON(`${API}/${lang}/cards?${p}`), getSetMeta(lang).catch(() => ({}))])
  const candidates = list
    .map((c) => normalizeListCard(lang, c, meta))
    .filter((c) => c.id !== detail.id && !isPocketSet(c.setId, meta[c.setId]))
    .map((c) => ({ ...c, date: meta[c.setId]?.date || '' }))
  const sig = (d) => `${d.hp ?? ''}|${(d.attacks || []).map((x) => x.name).sort().join(',')}|${(d.abilities || []).map((x) => x.name).sort().join(',')}`
  const mine = sig(detail)
  const checked = await Promise.all(
    candidates.slice(0, 20).map((c) =>
      getCard(lang, c.id)
        .then((d) => (sig(d) === mine ? c : null))
        .catch(() => null),
    ),
  )
  return checked.filter(Boolean).sort((a, b) => a.date.localeCompare(b.date))
}

/** Sortable key for "release order" — date first, then API order. */
export function setSortKey(meta) {
  if (!meta) return '0000'
  return (meta.date || '0000-00-00') + String(meta.order).padStart(5, '0')
}

/**
 * Search cards. filters: { name, dexId, setIds:[], rarities:[], type, category, illustrator }
 * Returns normalized card summaries.
 */
export async function searchCards(lang, filters) {
  // Several species (Pokémon type filter): TCGdex has no exact multi-value dexId
  // filter, so run one exact query per species, a few at a time, and merge.
  if (filters.dexIds) {
    const ids = filters.dexIds
    const out = new Map()
    let next = 0
    const worker = async () => {
      while (next < ids.length) {
        const id = ids[next++]
        const res = await searchCards(lang, { ...filters, dexIds: null, dexId: `eq:${id}`, name: '' })
        for (const c of res) out.set(c.id, c)
      }
    }
    await Promise.all(Array.from({ length: Math.min(8, ids.length) }, worker))
    return [...out.values()]
  }
  const p = new URLSearchParams()
  if (filters.dexId) p.set('dexId', String(filters.dexId).startsWith('eq:') ? filters.dexId : `eq:${filters.dexId}`)
  else if (filters.name) p.set('name', filters.name)
  if (filters.setIds?.length) p.set('set.id', 'eq:' + filters.setIds.join('|'))
  if (filters.rarities?.length) p.set('rarity', 'eq:' + filters.rarities.join('|'))
  if (filters.type) p.set('types', filters.type)
  if (filters.category) p.set('category', filters.category)
  if (filters.illustrator) p.set('illustrator', filters.illustrator)
  const [list, meta] = await Promise.all([
    fetchJSON(`${API}/${lang}/cards?${p.toString()}`),
    getSetMeta(lang).catch(() => ({})),
  ])
  return list.map((c) => normalizeListCard(lang, c, meta))
}

export function normalizeListCard(lang, c, meta = {}) {
  const setId = setIdOf(c.id)
  return {
    key: `pokemon:${lang}:${c.id}`,
    game: 'pokemon',
    lang,
    id: c.id,
    name: c.name,
    number: c.localId,
    setId,
    setName: meta[setId]?.name || setId,
    image: imgSmall(c.image),
    imageLarge: imgLarge(c.image),
  }
}

/** Pull the most useful price numbers out of a card detail response. */
/** The parts of a card's full record that My Team filters on (kept with each owned card). */
export function cardInfo(d) {
  return {
    dexIds: d.dexId || [],
    types: d.types || [],
    category: d.category || '',
    illustrator: d.illustrator || '',
  }
}

export function extractPrices(detail) {
  const pricing = detail?.pricing || {}
  const cm = pricing.cardmarket || null
  const tp = pricing.tcgplayer || null
  const tcgVariants = []
  if (tp) {
    for (const [variant, v] of Object.entries(tp)) {
      if (v && typeof v === 'object' && ('marketPrice' in v || 'midPrice' in v || 'lowPrice' in v)) {
        tcgVariants.push({ variant, ...v })
      }
    }
  }
  const usd = tcgVariants.find((v) => v.marketPrice)?.marketPrice ?? tcgVariants.find((v) => v.midPrice)?.midPrice ?? null
  const eur = cm ? cm.trend ?? cm.avg ?? null : null
  const tcgProductId = tcgVariants.find((v) => v.productId)?.productId ?? null
  return { cardmarket: cm, tcgplayer: tcgVariants, tcgUpdated: tp?.updated, usd, eur, tcgProductId, cmProductId: cm?.idProduct ?? null }
}
