// Short introductions to each Pokémon TCG era (keyed by TCGdex series id).
export const ERA_INFO = {
  base: {
    years: '1999–2000',
    blurb:
      'Where it all began. Wizards of the Coast brought the Japanese game to the West with Base Set, Jungle and Fossil. Iconic for the shadowless and 1st Edition Base Set holos — Charizard above all — these cards defined the original collecting craze.',
    highlights: ['1st Edition & Shadowless prints', 'Base Set Charizard', 'Holo rares as the chase cards'],
  },
  gym: {
    years: '2000',
    blurb:
      "Gym Heroes and Gym Challenge introduced 'owner's Pokémon' like Brock's Onix, Misty's Psyduck and Blaine's Charizard, tying the cards directly to the Kanto Gym Leaders.",
    highlights: ["Trainer-owned Pokémon (e.g. Blaine's Charizard)", 'Gym Leader stadium cards'],
  },
  neo: {
    years: '2000–2002',
    blurb:
      'The Neo sets brought the Johto Pokémon of Gold & Silver to the TCG, along with Dark and Light Pokémon, baby Pokémon, Shining Pokémon (the first shinies) and the Dark/Metal types.',
    highlights: ['First shiny cards (Shining Pokémon)', 'Dark & Metal types', 'Neo Destiny Shining Charizard'],
  },
  lc: {
    years: '2002',
    blurb:
      'Legendary Collection reprinted favourites from the early sets with a new firework-pattern reverse holo — the first reverse holo cards in the English game.',
    highlights: ['First reverse holos', 'Reprints of Base–Team Rocket classics'],
  },
  ecard: {
    years: '2002–2003',
    blurb:
      'The e-Card era (Expedition, Aquapolis, Skyridge) was built for the Nintendo e-Reader with scannable dot-code strips. Low print runs at the end of the WotC era make these sets highly sought after today.',
    highlights: ['e-Reader dot codes', 'Crystal-type Pokémon', 'Last Wizards of the Coast sets'],
  },
  ex: {
    years: '2003–2007',
    blurb:
      'The Pokémon Company took over publishing with the EX series, starting with Ruby & Sapphire. Powerful Pokémon-ex, Gold Star shiny Pokémon and Delta Species (unusual types) made this a beloved era.',
    highlights: ['Pokémon-ex (lowercase)', 'Gold Star ★ cards', 'Delta Species'],
  },
  pop: {
    years: '2004–2009',
    blurb: 'POP (Pokémon Organized Play) Series packs were small promotional sets given out at tournaments and events, each with a handful of exclusive cards.',
    highlights: ['Tournament prize packs', 'Gold Star promos'],
  },
  tk: {
    years: '2007–today',
    blurb: 'Trainer Kits are pre-built half decks designed to teach two players the game, often with exclusive card numbering.',
    highlights: ['Learn-to-play decks'],
  },
  dp: {
    years: '2007–2009',
    blurb:
      'Diamond & Pearl introduced the Sinnoh Pokémon and LV.X cards — powerful level-up cards placed on top of an existing Pokémon. Card design shifted to the modern layout.',
    highlights: ['Pokémon LV.X', 'Sinnoh Pokémon', 'SP Pokémon (Platinum)'],
  },
  pl: {
    years: '2009–2010',
    blurb: 'The Platinum series continued the Sinnoh era with SP Pokémon (Team Galactic and Elite Four), Arceus, and the final LV.X cards.',
    highlights: ['SP Pokémon', 'Arceus LV.X'],
  },
  hgss: {
    years: '2010–2011',
    blurb:
      'HeartGold & SoulSilver returned to Johto with Pokémon Prime and the split two-card LEGEND Pokémon, plus a redesigned card frame and new rule-box-free style.',
    highlights: ['Pokémon Prime', 'LEGEND two-part cards'],
  },
  col: {
    years: '2011',
    blurb: 'Call of Legends was a special set of reprints and Shiny Legendary Pokémon that closed out the HGSS era.',
    highlights: ['Shiny Legendaries'],
  },
  bw: {
    years: '2011–2013',
    blurb:
      'Black & White brought Unova, the return of Pokémon-EX (capital EX), the first Full Art cards and gold Secret Rares. Radiant Collection sub-sets debuted in Legendary Treasures.',
    highlights: ['Full Art Pokémon-EX & Supporters', 'Secret Rare gold items', 'Radiant Collection'],
  },
  mc: {
    years: '2011–today',
    blurb: "McDonald's Collection cards are small promotional sets included in Happy Meals, often celebrating anniversaries.",
    highlights: ['Happy Meal promos'],
  },
  xy: {
    years: '2014–2016',
    blurb:
      'XY introduced Kalos, the Fairy type, Mega Evolution and BREAK cards (printed sideways). Evolutions (2016) re-imagined the original Base Set artwork.',
    highlights: ['Mega Evolution Pokémon-EX', 'BREAK cards', 'Fairy type'],
  },
  sm: {
    years: '2017–2019',
    blurb:
      'Sun & Moon brought Alola, Pokémon-GX with once-per-game GX attacks, rainbow rares, Prism Star cards and TAG TEAM GX. Hidden Fates and its Shiny Vault are modern classics.',
    highlights: ['Pokémon-GX & TAG TEAM', 'Rainbow Rares', 'Hidden Fates Shiny Vault'],
  },
  swsh: {
    years: '2020–2023',
    blurb:
      'Sword & Shield introduced Galar, Pokémon V / VMAX / VSTAR, Alternate Art (alt-art) cards, Trainer Gallery and Amazing Rares. A huge boom era — Evolving Skies alt-arts are some of the most chased modern cards.',
    highlights: ['V, VMAX & VSTAR', 'Alternate Arts', 'Trainer Gallery', 'Radiant Pokémon'],
  },
  sv: {
    years: '2023–2025',
    blurb:
      'Scarlet & Violet returned to lowercase Pokémon ex, switched to silver card borders and introduced Illustration Rares (IR) and Special Illustration Rares (SIR) — full-scene artwork that became the main chase cards. 151, Paldean Fates and Prismatic Evolutions were standouts.',
    highlights: ['Illustration Rare (IR) & Special Illustration Rare (SIR)', 'Tera Pokémon ex', 'Silver borders', 'ACE SPEC returns'],
  },
  me: {
    years: '2025–today',
    blurb:
      'The Mega Evolution era brings back Mega Evolution as Mega Pokémon ex, with new Mega Hyper Rares and the continuation of Illustration Rares.',
    highlights: ['Mega Pokémon ex', 'Mega Hyper Rare'],
  },
  tcgp: {
    years: '2024–today',
    blurb:
      'Pokémon TCG Pocket is the digital-only mobile game with its own sets, simplified rules and Immersive cards. Rarities are shown as diamonds, stars and crowns.',
    highlights: ['Digital-only cards', 'Diamond / Star / Crown rarities', 'Immersive art'],
  },
  misc: {
    years: 'Various',
    blurb: 'Promotional cards, special releases and other odds and ends that do not belong to a main series.',
    highlights: ['Promos & special releases'],
  },
}

export const RIFTBOUND_INFO = {
  blurb:
    "Riftbound is the League of Legends trading card game from Riot Games, launched in 2025. Players pick a Legend and Champion, build decks around Domains (Fury, Calm, Mind, Body, Chaos, Order), and battle to conquer Battlefields. Collectors chase Overnumbered, Alternate Art and Signature cards.",
  rarities: [
    { name: 'Common', desc: 'Base rarity.' },
    { name: 'Uncommon', desc: 'Slightly scarcer cards.' },
    { name: 'Rare', desc: 'One per pack slot on average.' },
    { name: 'Epic', desc: 'The highest base rarity.' },
    { name: 'Overnumbered / Alt Art', desc: 'Special art versions numbered past the set size.' },
    { name: 'Signature', desc: 'Champion cards with a printed artist/champion signature — top chase cards.' },
    { name: 'Promo', desc: 'Event and promotional cards.' },
  ],
}
