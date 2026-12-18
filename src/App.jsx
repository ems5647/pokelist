import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useStore } from './lib/store'
import { rememberedPath, usePageMemory } from './lib/memory'
import CardModal from './components/CardModal'
import { ConfirmHost } from './components/ConfirmDialog'
import PixelIcon from './components/PixelIcon'
import Home from './pages/Home'
import PokemonSearch from './pages/PokemonSearch'
import RiftboundSearch from './pages/RiftboundSearch'
import Favorites from './pages/Favorites'
import Binders from './pages/Binders'
import BinderView from './pages/BinderView'
import Info from './pages/Info'
import RiftInfo from './pages/RiftInfo'
import MyTeam from './pages/MyTeam'
import { SITES, gameOf, sitePath, useSite } from './lib/site'

const CardModalContext = createContext(() => {})
export const useOpenCard = () => useContext(CardModalContext)

export default function App() {
  const [openCard, setOpenCard] = useState(null)
  const location = useLocation()
  usePageMemory()
  useEffect(() => {
    setOpenCard(null)
    document.querySelector('.topbar nav a.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [location.pathname])
  const site = useSite()
  const other = SITES[site.other]
  const favorites = useStore('favorites')
  const binders = useStore('binders')
  const favCount = Object.values(favorites).filter((f) => f.game === site.game).length
  const binderCount = binders.filter((b) => gameOf(b) === site.game).length
  const owned = useStore('owned')
  const teamCount = Object.keys(owned).filter((k) => k.startsWith('pokemon:')).length

  // Theme + tab title follow the site (styles key off <html data-site>)
  useEffect(() => {
    document.documentElement.dataset.site = site.id
    document.title = site.title
  }, [site.id, site.title])

  return (
    <CardModalContext.Provider value={setOpenCard}>
      <header className="topbar">
        <NavLink
          to={rememberedPath(sitePath(other, '/'))}
          className="brand"
          aria-label={`${site.brand.join('')} — switch to ${other.brand.join('')}`}
          title={`Switch to ${other.brand.join('')}`}
        >
          <PixelIcon name={site.id === 'rift' ? 'crest' : 'pokeball'} size={site.id === 'rift' ? 30 : 24} className="brand-mark" />
          <span className="brand-name">
            {site.brand[0]}
            <em>{site.brand[1]}</em>
          </span>
        </NavLink>
        <nav>
          {[
            [site.p('/'), 'Home', null, true],
            [site.searchPath, site.searchLabel],
            [site.p('/favorites'), 'Favorites', favCount],
            ...(site.id === 'poke' ? [['/team', 'My Team', teamCount]] : []),
            [site.p('/binders'), 'Binders', binderCount],
            [site.p('/info'), site.infoLabel],
          ].map(([to, label, n, end]) => (
            <NavLink key={to} to={end ? to : rememberedPath(to)} end={end}>
              <PixelIcon name="cursor" size={10} className="cur" />
              {label} {n > 0 && <span className="pill">{n}</span>}
            </NavLink>
          ))}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pokemon" element={<PokemonSearch />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/team" element={<MyTeam />} />
          <Route path="/binders" element={<Binders />} />
          <Route path="/binders/:id" element={<BinderView />} />
          <Route path="/info/*" element={<Info />} />
          <Route path="/rift" element={<Home />} />
          <Route path="/rift/cards" element={<RiftboundSearch />} />
          <Route path="/rift/favorites" element={<Favorites />} />
          <Route path="/rift/binders" element={<Binders />} />
          <Route path="/rift/binders/:id" element={<BinderView />} />
          <Route path="/rift/info" element={<RiftInfo />} />
          <Route path="/riftbound" element={<RiftRedirect />} />
          <Route path="/info/riftbound" element={<Navigate to="/rift/info" replace />} />
        </Routes>
      </main>
      {site.id === 'rift' ? (
        <footer className="footer">
          Card data &amp; images: <a href="https://riftcodex.com" target="_blank" rel="noreferrer">Riftcodex</a>. Your favorites
          and binders are saved in this browser. Not affiliated with Riot Games.
        </footer>
      ) : (
        <footer className="footer">
          Card data &amp; images: <a href="https://tcgdex.dev" target="_blank" rel="noreferrer">TCGdex</a>,{' '}
          <a href="https://pokeapi.co" target="_blank" rel="noreferrer">PokeAPI</a>. Prices from TCGplayer &amp; Cardmarket via
          TCGdex. Your favorites and binders are saved in this browser. Not affiliated with Nintendo or The Pokémon Company.
        </footer>
      )}
      {openCard && <CardModal card={openCard} onClose={() => setOpenCard(null)} />}
      <ConfirmHost />
    </CardModalContext.Provider>
  )
}

/** Old /riftbound links (with their filters) now live at /rift/cards. */
function RiftRedirect() {
  const { search } = useLocation()
  return <Navigate to={`/rift/cards${search}`} replace />
}
