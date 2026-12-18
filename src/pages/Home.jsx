import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store'
import { CardGrid } from '../components/CardTile'
import PixelIcon from '../components/PixelIcon'
import { rememberedPath } from '../lib/memory'
import { gameOf, useSite } from '../lib/site'

// What each site's home screen says and links to
const COPY = {
  poke: {
    pc: 'Pokelist PC',
    lede: 'Search every Pokémon card, heart the ones you want, and lay them out in binder boxes before you buy.',
    placeholder: 'Umbreon, Pikachu ex…',
    searchLabel: 'Search Pokémon cards',
    quick: [
      ['/pokemon?rarity=Special%20illustration%20rare', 'SIR', 'Special Illustration'],
      ['/pokemon?rarity=Illustration%20rare', 'IR', 'Illustration Rare'],
      ['/pokemon?lang=ja', 'JP', 'Japanese'],
    ],
    search: ['Search Pokémon cards', 'Every set, era, rarity and language'],
    info: ['Pokédex & eras', 'Every Pokémon, set and rarity'],
    hello: 'Accessed POKELIST PC.',
    browse: 'Browse the newest set',
  },
  rift: {
    pc: 'Riftlist Vault',
    lede: 'Search every Riftbound card, heart the ones you want, and lay them out in binder boxes before you buy.',
    placeholder: 'Garen, Lux, Jinx…',
    searchLabel: 'Search Riftbound cards',
    quick: [
      ['/rift/cards?variant=alt', 'ALT', 'Alt arts'],
      ['/rift/cards?variant=over', 'OVR', 'Overnumbered'],
      ['/rift/cards?variant=sig', 'SIG', 'Signatures'],
    ],
    search: ['Search Riftbound cards', 'Alt arts, overnumbered and signatures'],
    info: ['Sets & rarities', 'Every Riftbound set and rarity'],
    hello: 'Entered the RIFTLIST VAULT.',
    browse: 'Browse the newest set',
  },
}

export default function Home() {
  const site = useSite()
  const copy = COPY[site.id]
  const favorites = Object.fromEntries(Object.entries(useStore('favorites')).filter(([, f]) => f.game === site.game))
  const binders = useStore('binders').filter((b) => gameOf(b) === site.game)
  const owned = useStore('owned')
  const teamCount = Object.keys(owned).filter((k) => k.startsWith('pokemon:')).length
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const recent = Object.values(favorites)
    .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
    .slice(0, 10)
  const total = Object.keys(favorites).length
  const wanted = Object.keys(favorites).filter((k) => !owned[k]).length

  const menu = [
    [site.searchPath, ...copy.search],
    [site.p('/favorites'), 'Favorites', `${wanted} still wanted`, total],
    ...(site.id === 'poke' ? [['/team', 'My Team', 'Every card you own', teamCount]] : []),
    [site.p('/binders'), 'Binder boxes', 'Plan your real binder pages', binders.length],
    [site.p('/info'), ...copy.info],
  ]

  return (
    <div className="page home">
      <section className="terminal" aria-labelledby="pc-title">
        <div className="win-title">
          <PixelIcon name="box" size={14} />
          <span id="pc-title">{copy.pc}</span>
        </div>
        <div className="terminal-body">
          <div>
            <h1>Which cards are you chasing?</h1>
            <p className="terminal-lede">{copy.lede}</p>
            <form
              className="hero-search"
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                nav(`${site.searchPath}?q=${encodeURIComponent(q.trim())}`)
              }}
            >
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={copy.placeholder} aria-label={copy.searchLabel} autoFocus />
              <button className="btn" type="submit">
                <PixelIcon name="search" size={14} /> Search
              </button>
            </form>
            <div className="quick">
              {copy.quick.map(([to, abbr, label]) => (
                <Link key={to} className="chip" to={to}>
                  <b>{abbr}</b> {label}
                </Link>
              ))}
            </div>
            <p className="dialog">
              {copy.hello} {total > 0 ? `${wanted} of your ${total} hearted cards are still out there.` : 'Your boxes are waiting for their first card.'}
              <PixelIcon name="down" size={10} className="adv" />
            </p>
          </div>
          <nav aria-label="PC menu">
            <ul className="pc-menu">
              {menu.map(([to, label, sub, n]) => (
                <li key={to}>
                  <Link to={rememberedPath(to)}>
                    <PixelIcon name="cursor" size={12} className="cur" />
                    <span>
                      {label}
                      <small>{sub}</small>
                    </span>
                    {n != null && <span className="count">{n}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <section className="box-strip" aria-labelledby="party-title">
        <div className="box-strip-head">
          <span className="box-label" id="party-title">
            <PixelIcon name="heart" size={14} /> Recently hearted
          </span>
          {recent.length > 0 && (
            <Link to={site.p('/favorites')} className="btn ghost small">
              All favorites <PixelIcon name="right" size={10} />
            </Link>
          )}
        </div>
        <div className="box-wall">
          {recent.length > 0 ? (
            <CardGrid cards={recent} />
          ) : (
            <div className="box-empty">
              <p>
                <b>This box is empty.</b>
              </p>
              <p className="muted">Tap the heart on any card and it lands here.</p>
              <Link className="btn" to={site.searchPath}>
                {copy.browse}
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
