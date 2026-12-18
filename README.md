# Pokelist – TCG card tracker

Search Pokémon and Riftbound cards, favorite the ones you want, and plan virtual binders.

## Run

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (works from any static host)
```

## Features

- **Pokémon search** – name / Pokédex match (works across languages), language (11), era, set, rarity (IR, SIR, UR, HR, CHR, CSR…), card type, energy type, illustrator. Sort by release, name, number.
- **Riftbound search** – name/champion/text, set, rarity, type, domain, alt art / overnumbered / signature.
- **Favorites** – ♡ any card; mark owned; wishlist value from TCGplayer market prices; refresh prices; export/import backup.
- **Binders** – 2×2, 3×3, 4×3, 4×4 layouts; drag-and-drop (or click-to-place) from favorites; swap pockets; add/remove pages; gray out cards you don't own yet.
- **Card detail** – large image, details, TCGplayer + Cardmarket prices, Cardmarket 30/7/1-day average chart, a price log recorded on this device (last 10 + chart), links to eBay sold listings and TCGplayer.
- **Info** – full Pokédex (all species, stats, flavor text, link to cards), every Pokémon TCG era & set, rarity guide, Riftbound overview.

## Data sources

- [TCGdex](https://tcgdex.dev) – Pokémon cards, images, prices
- [Riftcodex](https://api.riftcodex.com) – Riftbound cards
- [PokeAPI](https://pokeapi.co) – Pokédex (falls back to PokeAPI's GitHub data mirror if pokeapi.co is blocked)

Everything you save lives in your browser's localStorage — use **Export backup** on the Favorites page to keep a copy.

## Limitations

- No free API offers individual "last sold" transactions. The app shows aggregated recent-sales averages (Cardmarket) and current TCGplayer prices, builds its own daily price log, and links to eBay sold listings for real sales.
- Riftbound has no free price feed; links to TCGplayer / eBay are provided.
- Image coverage for non-English (especially Japanese) cards in TCGdex is partial.
