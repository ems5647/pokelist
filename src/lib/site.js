// The app is two sites sharing one shell: Pokelist (Pokémon, at /) and Riftlist (Riftbound, at /rift).
// Clicking the logo switches between them. Favorites, owned cards and binders live in one store;
// each site only shows its own game's cards.
import { useLocation } from 'react-router-dom'

export const SITES = {
  poke: {
    id: 'poke',
    other: 'rift',
    game: 'pokemon',
    base: '',
    brand: ['Poke', 'list'],
    title: 'Pokelist – Pokémon card tracker',
    searchPath: '/pokemon',
    searchLabel: 'Pokémon',
    infoLabel: 'Info',
  },
  rift: {
    id: 'rift',
    other: 'poke',
    game: 'riftbound',
    base: '/rift',
    brand: ['Rift', 'list'],
    title: 'Riftlist – Riftbound card tracker',
    searchPath: '/rift/cards',
    searchLabel: 'Riftbound',
    infoLabel: 'Info',
  },
}

export const siteIdOf = (pathname) => (pathname === '/rift' || pathname.startsWith('/rift/') ? 'rift' : 'poke')

/** A path inside a site: sitePath(SITES.rift, '/favorites') → '/rift/favorites'; '/' → the site's home. */
export const sitePath = (site, path) => (path === '/' ? site.base || '/' : site.base + path)

/** The site the current page belongs to, plus a helper for building its links. */
export function useSite() {
  const { pathname } = useLocation()
  const site = SITES[siteIdOf(pathname)]
  return { ...site, p: (path) => sitePath(site, path) }
}

/** Which site a card or binder belongs to (older binders have no game: they are Pokémon). */
export const gameOf = (x) => x?.game || 'pokemon'
