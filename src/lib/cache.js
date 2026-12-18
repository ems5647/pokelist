// Small fetch helper with an in-memory cache and an optional localStorage cache (with TTL).

const memory = new Map()
const DAY = 24 * 60 * 60 * 1000

export async function fetchJSON(url, { persist = false, ttl = DAY, init } = {}) {
  const key = (init?.body ? init.body : '') + url
  if (memory.has(key)) return memory.get(key)

  if (persist) {
    try {
      const raw = localStorage.getItem('pl.cache:' + key)
      if (raw) {
        const { t, v } = JSON.parse(raw)
        if (Date.now() - t < ttl) {
          const p = Promise.resolve(v)
          memory.set(key, p)
          return p
        }
      }
    } catch { /* ignore */ }
  }

  const p = fetch(url, init).then(async (r) => {
    if (!r.ok) throw new Error(`Request failed (${r.status})`)
    const v = await r.json()
    if (persist) {
      try {
        localStorage.setItem('pl.cache:' + key, JSON.stringify({ t: Date.now(), v }))
      } catch { /* quota exceeded: just skip persisting */ }
    }
    return v
  })
  memory.set(key, p)
  p.catch(() => memory.delete(key))
  return p
}
