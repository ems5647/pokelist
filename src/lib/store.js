// Tiny persistent store (localStorage) with React bindings.
import { useSyncExternalStore } from 'react'

const KEYS = {
  favorites: 'pl.favorites', // { [cardKey]: { ...card, addedAt } }
  owned: 'pl.owned', // { [cardKey]: true | copies } (true = 1 copy, from before counts existed)
  ownedCards: 'pl.ownedCards', // { [cardKey]: { ...card, addedAt, info? } } so My Team can show and filter owned cards
  binders: 'pl.binders', // [ { id, name, layout, pages, color, slots: [card|null] } ]
  priceLog: 'pl.priceLog', // { [cardKey]: [ { date, usd, eur } ] }
}

const DEFAULTS = { favorites: {}, owned: {}, ownedCards: {}, binders: [], priceLog: {} }

const state = {}
for (const name of Object.keys(KEYS)) {
  try {
    const raw = localStorage.getItem(KEYS[name])
    state[name] = raw ? JSON.parse(raw) : DEFAULTS[name]
  } catch {
    state[name] = DEFAULTS[name]
  }
}

const listeners = new Set()
function emit() {
  for (const l of listeners) l()
}

function set(name, value) {
  state[name] = value
  try {
    localStorage.setItem(KEYS[name], JSON.stringify(value))
  } catch (e) {
    alert('Could not save to browser storage: ' + e.message)
  }
  emit()
}

// Keep tabs in sync.
window.addEventListener('storage', (e) => {
  const name = Object.keys(KEYS).find((n) => KEYS[n] === e.key)
  if (!name) return
  try {
    state[name] = e.newValue ? JSON.parse(e.newValue) : DEFAULTS[name]
  } catch { /* ignore */ }
  emit()
})

export function useStore(name) {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state[name],
  )
}

export const getState = (name) => state[name]

// ---------- favorites ----------
export function slimCard(card) {
  const { key, game, lang, id, name, image, imageLarge, setId, setName, number, rarity, price, printTag } = card
  return { key, game, lang, id, name, image, imageLarge, setId, setName, number, rarity, price, ...(printTag ? { printTag } : {}) }
}

export function isFavorite(key) {
  return !!state.favorites[key]
}

export function toggleFavorite(card) {
  const favs = { ...state.favorites }
  if (favs[card.key]) delete favs[card.key]
  else favs[card.key] = { ...slimCard(card), addedAt: Date.now() }
  set('favorites', favs)
}

export function updateFavorite(key, patch) {
  if (!state.favorites[key]) return
  set('favorites', { ...state.favorites, [key]: { ...state.favorites[key], ...patch } })
}

// ---------- owned ----------
/** How many copies are owned (0 if not owned). */
export const copiesOf = (owned, key) => (owned[key] === true ? 1 : Number(owned[key]) || 0)

/** Own / stop owning a card. Pass the card when owning it so My Team can show it later. */
export function toggleOwned(key, card) {
  const owned = { ...state.owned }
  if (owned[key]) {
    delete owned[key]
    const cards = { ...state.ownedCards }
    delete cards[key]
    set('ownedCards', cards)
  } else {
    owned[key] = 1
    if (card) rememberOwnedCard(card)
  }
  set('owned', owned)
}

/** Set the number of copies; 0 stops owning it. */
export function setCopies(key, n, card) {
  if (n <= 0) return state.owned[key] && toggleOwned(key)
  if (!state.owned[key] && card) rememberOwnedCard(card)
  set('owned', { ...state.owned, [key]: Math.min(999, Math.round(n)) })
}

/** Save (or update) the snapshot of an owned card: what's needed to show and filter it. */
export function rememberOwnedCard(card, info) {
  const prev = state.ownedCards[card.key]
  set('ownedCards', {
    ...state.ownedCards,
    [card.key]: { ...prev, ...slimCard(card), addedAt: prev?.addedAt || Date.now(), ...(info ? { info } : prev?.info ? { info: prev.info } : {}) },
  })
}

/** Save several snapshots at once (used when My Team fills in details it fetched). */
export function rememberOwnedCards(entries) {
  const next = { ...state.ownedCards }
  for (const { card, info } of entries) {
    const prev = next[card.key]
    next[card.key] = { ...prev, ...slimCard(card), addedAt: prev?.addedAt || Date.now(), ...(info ? { info } : {}) }
  }
  set('ownedCards', next)
}

// ---------- binders ----------
export const LAYOUTS = {
  '2x2': { cols: 2, rows: 2, label: '4-pocket (2×2)' },
  '3x3': { cols: 3, rows: 3, label: '9-pocket (3×3)' },
  '4x3': { cols: 4, rows: 3, label: '12-pocket (4×3)' },
  '4x4': { cols: 4, rows: 4, label: '16-pocket (4×4)' },
}

export const perPage = (layout) => LAYOUTS[layout].cols * LAYOUTS[layout].rows

export function createBinder({ name, layout = '3x3', pages = 10, color = 'pink', game = 'pokemon' }) {
  const binder = {
    id: Math.random().toString(36).slice(2, 10),
    name: name || 'New binder',
    layout,
    pages,
    color,
    game,
    createdAt: Date.now(),
    slots: Array(perPage(layout) * pages).fill(null),
  }
  set('binders', [...state.binders, binder])
  return binder
}

export function updateBinder(id, patch) {
  set(
    'binders',
    state.binders.map((b) => {
      if (b.id !== id) return b
      const next = { ...b, ...patch }
      const size = perPage(next.layout) * next.pages
      if (next.slots.length !== size) {
        const slots = next.slots.slice(0, size)
        while (slots.length < size) slots.push(null)
        next.slots = slots
      }
      return next
    }),
  )
}

export function deleteBinder(id) {
  set('binders', state.binders.filter((b) => b.id !== id))
}

export function setSlots(id, slots) {
  updateBinder(id, { slots })
}

/** Puts a card in the first empty slot. Returns the slot index or -1 if full. */
export function addToBinder(id, card) {
  const b = state.binders.find((x) => x.id === id)
  if (!b) return -1
  const idx = b.slots.findIndex((s) => !s)
  if (idx === -1) return -1
  const slots = [...b.slots]
  slots[idx] = slimCard(card)
  updateBinder(id, { slots })
  return idx
}

// ---------- price log ----------
export function logPrice(key, { usd = null, eur = null }) {
  if (usd == null && eur == null) return
  const date = new Date().toISOString().slice(0, 10)
  const list = (state.priceLog[key] || []).filter((p) => p.date !== date)
  list.push({ date, usd, eur })
  list.sort((a, b) => a.date.localeCompare(b.date))
  set('priceLog', { ...state.priceLog, [key]: list.slice(-60) })
}

// ---------- backup ----------
export function exportAll() {
  return JSON.stringify(
    { version: 1, exportedAt: new Date().toISOString(), favorites: state.favorites, owned: state.owned, ownedCards: state.ownedCards, binders: state.binders, priceLog: state.priceLog },
    null,
    2,
  )
}

export function importAll(json) {
  const data = JSON.parse(json)
  for (const name of Object.keys(KEYS)) {
    if (data[name] !== undefined) set(name, data[name])
  }
}
