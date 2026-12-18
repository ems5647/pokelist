import { useState } from 'react'
import { toggleFavorite, useStore } from '../lib/store'
import PixelIcon from './PixelIcon'
import { useOpenCard } from '../App'
import { setBadge } from '../lib/tcgdex'
import { riftboundTags } from '../lib/riftbound'

export function CardImage({ card, large = false, className = '' }) {
  const src = large ? card.imageLarge || card.image : card.image
  if (!src) {
    return (
      <div className={`card-img placeholder ${className}`}>
        <span>{card.name}</span>
        <small>No image yet</small>
      </div>
    )
  }
  return (
    <img
      className={`card-img ${card.landscape ? 'landscape' : ''} ${className}`}
      src={src}
      alt={card.name}
      loading="lazy"
      onError={(e) => {
        e.currentTarget.replaceWith(Object.assign(document.createElement('div'), { className: 'card-img placeholder', textContent: card.name }))
      }}
    />
  )
}

export function FavButton({ card, size = '' }) {
  const favorites = useStore('favorites')
  const fav = !!favorites[card.key]
  const [pop, setPop] = useState(0)
  return (
    <button
      className={`fav-btn ${fav ? 'on' : ''} ${pop ? 'pop' : ''} ${size}`}
      title={fav ? 'Remove from favorites' : 'Add to favorites'}
      aria-label={fav ? `Remove ${card.name} from favorites` : `Add ${card.name} to favorites`}
      aria-pressed={fav}
      onClick={(e) => {
        e.stopPropagation()
        if (!fav) setPop((n) => n + 1)
        toggleFavorite(card)
      }}
      onAnimationEnd={(e) => e.target.classList?.contains('px-icon') && setPop(0)}
    >
      <PixelIcon key={pop} name={fav ? 'heart' : 'heartOutline'} size={size === 'lg' ? 22 : 16} />
      {pop > 0 && (
        <span className="burst" key={`b${pop}`}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <i key={a} style={{ '--a': `${a}deg` }} />
          ))}
        </span>
      )}
    </button>
  )
}

export default function CardTile({ card, extra }) {
  const openCard = useOpenCard()
  const badge = card.game === 'pokemon' ? setBadge(card.setId, card.setName) : card.printTag || riftboundTags.get(card.key) || null
  return (
    <div className="tile" onClick={() => openCard(card)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openCard(card)}>
      <div className="tile-img">
        <CardImage card={card} />
      </div>
      <div className="tile-body">
        <div className="tile-text">
          <div className="tile-name" title={card.name}>{card.name}</div>
          <div className="tile-meta" title={card.setName}>
            {card.setName}
          </div>
          <div className="tile-num">
            #{card.number}
            {badge && <span className={`tile-badge b-${badge.split(' ')[0].toLowerCase()}`}>{badge}</span>}
          </div>
          {card.rarity && <div className="tile-rarity">{card.rarity}</div>}
        </div>
        <FavButton card={card} />
        {extra}
      </div>
    </div>
  )
}

export function CardGrid({ cards, pageSize = 60, renderExtra }) {
  return (
    <div className="grid">
      {cards.slice(0, pageSize).map((c) => (
        <CardTile key={c.key} card={c} extra={renderExtra?.(c)} />
      ))}
    </div>
  )
}
