// Remembers where you were on each page for this browser tab (sessionStorage), so switching
// between pages and coming back picks up where you left off. Closing the tab starts fresh.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

const PREFIX = 'pl.ss:'
const read = (key, fallback) => {
  try {
    const v = sessionStorage.getItem(PREFIX + key)
    return v == null ? fallback : JSON.parse(v)
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage full or blocked: just don't remember */
  }
}

/** Like useState, but the value survives leaving the page and coming back. */
export function useRememberedState(key, initial) {
  const [state, setState] = useState(() => read(key, initial))
  const [currentKey, setCurrentKey] = useState(key)
  if (currentKey !== key) {
    // key changed (e.g. a different binder): load that key's value
    setCurrentKey(key)
    setState(read(key, initial))
  }
  const set = useCallback(
    (v) =>
      setState((prev) => {
        const next = typeof v === 'function' ? v(prev) : v
        write(key, next)
        return next
      }),
    [key],
  )
  return [state, set]
}

/** A setting that stays across visits (localStorage), e.g. "show prices". */
export function usePref(key, initial) {
  const k = 'pl.pref:' + key
  const [v, setV] = useState(() => {
    try {
      const s = localStorage.getItem(k)
      return s == null ? initial : JSON.parse(s)
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (next) =>
      setV((prev) => {
        const val = typeof next === 'function' ? next(prev) : next
        try {
          localStorage.setItem(k, JSON.stringify(val))
        } catch {
          /* ignore */
        }
        return val
      }),
    [k],
  )
  return [v, set]
}

// ---------- last address per section (for the top menu) ----------
// Riftlist pages live under /rift, so there a section is the second part: /rift/cards, /rift/favorites…
const sectionOf = (pathname) => {
  const [, a = '', b = ''] = pathname.split('/')
  return a === 'rift' ? `/rift/${b}` : `/${a}`
}

/** Where a menu link should go: the last place you were in that section, or the section itself. */
export function rememberedPath(to) {
  const saved = read('nav:' + sectionOf(to), to)
  // Ignore addresses that now belong to the other site, e.g. the old /info/riftbound tab
  // (which redirects to Riftlist) remembered from before the sites were split
  const isRift = (p) => /^\/rift(\/|$|\?)/.test(p) || /^\/(info\/)?riftbound(\/|$|\?)/.test(p)
  return isRift(saved) === isRift(to) ? saved : to
}

/**
 * Mount once inside the router. Records the last address per section and the scroll position per
 * address, and restores scroll when you come back to a page (not when filters change on the same page).
 */
export function usePageMemory() {
  const { pathname, search } = useLocation()
  const here = pathname + search
  const hereRef = useRef(here)
  hereRef.current = here
  const lastPath = useRef(null)

  useEffect(() => {
    write('nav:' + sectionOf(pathname), here)
  }, [pathname, here])

  // keep the scroll position of the current address up to date
  useEffect(() => {
    let t = null
    const onScroll = () => {
      clearTimeout(t)
      t = setTimeout(() => write('scroll:' + hereRef.current, window.scrollY), 120)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // on arriving at a different page, go back to where you were on it (or the top)
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    const target = read('scroll:' + here, 0)
    if (!target) return void window.scrollTo(0, 0)
    // results may still be loading: keep trying until the page is tall enough (up to ~3s)
    let tries = 0
    let raf = 0
    const attempt = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      window.scrollTo(0, Math.min(target, max))
      if (max >= target || ++tries > 180) return
      raf = requestAnimationFrame(attempt)
    }
    attempt()
    const stop = () => cancelAnimationFrame(raf)
    window.addEventListener('wheel', stop, { once: true, passive: true })
    window.addEventListener('touchstart', stop, { once: true, passive: true })
    return () => {
      stop()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
}

/**
 * Run fn only when one of deps actually changes — not on mount (or React's dev double-mount),
 * so "reset to page 1 when filters change" doesn't wipe a remembered value on the way back in.
 */
export function useChangeEffect(fn, deps) {
  const prev = useRef(deps)
  useEffect(() => {
    if (deps.some((d, i) => !Object.is(d, prev.current[i]))) {
      prev.current = deps
      fn()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
