# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primarily the owner: a Pokémon TCG collector (and Riftbound player) planning which cards to chase and how their physical binder will look. Used on laptop and phone. The repo will be published on GitHub; a later version may let other people sign in with Google and keep their own lists, so first-time comprehension matters but is secondary today.

## Product Purpose

A personal card tracker: search every Pokémon card (by Pokémon, set, era, rarity incl. IR/SIR/AR/SAR, language, type, illustrator) and every Riftbound card, favorite the ones wanted, mark owned, and lay them out in virtual binders that mirror a real binder's pocket grid. Success is a wishlist that feels good to curate and a binder preview that matches the real binder.

## Positioning

Wishlist-first and binder-first rather than price-first or deck-building: the core loop is find → favorite → place in a binder pocket.

## Operating Context

Browsing sets and rarities, comparing printings across languages, checking current market prices before buying, and arranging binder pages (2×2, 3×3, 4×3, 4×4). Data from TCGdex (Pokémon, images, TCGplayer/Cardmarket prices), Riftcodex (Riftbound), PokeAPI (Pokédex, with GitHub mirror fallback).

## Capabilities and Constraints

- Static Vite + React SPA (HashRouter); data saved in browser localStorage with JSON export/import. No accounts yet (Google sign-in is a possible future).
- No free source of individual "last sold" transactions; prices are TCGplayer current prices, Cardmarket recent-sale averages, a locally recorded daily price log, and outbound eBay/TCGplayer links. Riftbound has no price feed.
- Non-English (especially Japanese) card image coverage is partial.
- Not affiliated with Nintendo, The Pokémon Company or Riot Games; must not use official logos or imply affiliation.

## Brand Commitments

- Name: Pokelist.
- User-pinned look: Pokémon-inspired pastel pixel art, led by soft pink and lilac with white sparkles (reference: pixel Cleffa/Clefairy/Clefable on a pink sparkle field). Full pixel world: pixel display font, pixel-bordered panels/buttons, pixel scenery and icons; body text stays readable. Card images are shown unaltered.

## Evidence on Hand

Real card data and images from the APIs above. No testimonials, user counts or claims exist; none should be invented.

## Product Principles

1. The card art is the hero; chrome frames it, never competes with it.
2. Favoriting and placing a card must be one obvious action from anywhere.
3. Honest data: say when prices or images are unavailable rather than faking them.
4. Personal-tool speed first, but legible enough for a stranger landing from GitHub.
