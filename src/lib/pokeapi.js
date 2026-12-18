// Pokédex data via PokeAPI (https://pokeapi.co) – free, no key.
import { fetchJSON } from './cache'

const API = 'https://pokeapi.co/api/v2'
// Static copy of the same API published by PokeAPI on GitHub – used when pokeapi.co is unreachable (e.g. blocked networks).
const MIRROR = 'https://raw.githubusercontent.com/PokeAPI/api-data/master/data/api/v2'
let useMirror = false

async function api(path, opts) {
  if (!useMirror) {
    try {
      return await Promise.race([
        fetchJSON(`${API}/${path}`, opts),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000)),
      ])
    } catch {
      useMirror = true
    }
  }
  const clean = path.split('?')[0].replace(/\/$/, '')
  return fetchJSON(`${MIRROR}/${clean}/index.json`, opts)
}

export const GENERATIONS = [
  { n: 1, region: 'Kanto', from: 1, to: 151, games: 'Red / Blue / Yellow' },
  { n: 2, region: 'Johto', from: 152, to: 251, games: 'Gold / Silver / Crystal' },
  { n: 3, region: 'Hoenn', from: 252, to: 386, games: 'Ruby / Sapphire / Emerald' },
  { n: 4, region: 'Sinnoh', from: 387, to: 493, games: 'Diamond / Pearl / Platinum' },
  { n: 5, region: 'Unova', from: 494, to: 649, games: 'Black / White' },
  { n: 6, region: 'Kalos', from: 650, to: 721, games: 'X / Y' },
  { n: 7, region: 'Alola', from: 722, to: 809, games: 'Sun / Moon' },
  { n: 8, region: 'Galar & Hisui', from: 810, to: 905, games: 'Sword / Shield, Legends: Arceus' },
  { n: 9, region: 'Paldea', from: 906, to: 1025, games: 'Scarlet / Violet' },
  { n: 10, region: 'New discoveries', from: 1026, to: 99999, games: 'Newer games' },
]

export const genOf = (id) => GENERATIONS.find((g) => id >= g.from && id <= g.to)?.n ?? 10

const SPECIAL_NAMES = {
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
  'mr-mime': 'Mr. Mime',
  'mime-jr': 'Mime Jr.',
  'mr-rime': 'Mr. Rime',
  farfetchd: "Farfetch'd",
  sirfetchd: "Sirfetch'd",
  'ho-oh': 'Ho-Oh',
  'porygon-z': 'Porygon-Z',
  'type-null': 'Type: Null',
  'jangmo-o': 'Jangmo-o',
  'hakamo-o': 'Hakamo-o',
  'kommo-o': 'Kommo-o',
  flabebe: 'Flabébé',
  'tapu-koko': 'Tapu Koko',
  'tapu-lele': 'Tapu Lele',
  'tapu-bulu': 'Tapu Bulu',
  'tapu-fini': 'Tapu Fini',
  'chi-yu': 'Chi-Yu',
  'chien-pao': 'Chien-Pao',
  'ting-lu': 'Ting-Lu',
  'wo-chien': 'Wo-Chien',
}

export function prettyName(slug) {
  if (SPECIAL_NAMES[slug]) return SPECIAL_NAMES[slug]
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export const artwork = (id) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
export const sprite = (id) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`

/** The 18 Pokémon types from the games (not the TCG energy types). */
export const POKEMON_TYPES = [
  'Normal', 'Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Fighting', 'Poison', 'Ground',
  'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy',
]

/** National Dex numbers of every species that has this type (in its default form). */
export function getTypeSpecies(type) {
  // PokeAPI type ids (the GitHub mirror only has numeric paths)
  const TYPE_IDS = { normal: 1, fighting: 2, flying: 3, poison: 4, ground: 5, rock: 6, bug: 7, ghost: 8, steel: 9, fire: 10, water: 11, grass: 12, electric: 13, psychic: 14, ice: 15, dragon: 16, dark: 17, fairy: 18 }
  return api(`type/${TYPE_IDS[type.toLowerCase()]}`, { persist: true, ttl: 7 * 24 * 3600 * 1000 }).then((r) => [
    ...new Set(
      r.pokemon
        .map((p) => Number(p.pokemon.url.split('/').filter(Boolean).pop()))
        .filter((id) => id >= 1 && id <= 1025),
    ),
  ])
}

/** Every species: [{ id, slug, name, gen }] */
export function getAllSpecies() {
  return api('pokemon-species?limit=2000', { persist: true, ttl: 7 * 24 * 3600 * 1000 }).then((r) =>
    r.results
      .map((s) => {
        const id = Number(s.url.split('/').filter(Boolean).pop())
        return { id, slug: s.name, name: prettyName(s.name), gen: genOf(id) }
      })
      .sort((a, b) => a.id - b.id),
  )
}

export async function getPokemonInfo(id) {
  const [species, mon] = await Promise.all([
    api(`pokemon-species/${id}`),
    api(`pokemon/${id}`),
  ])
  const en = (arr) => arr?.find((x) => x.language.name === 'en')
  const flavor = species.flavor_text_entries.filter((f) => f.language.name === 'en')
  return {
    id,
    name: en(species.names)?.name || prettyName(species.name),
    jaName: species.names.find((n) => n.language.name === 'ja')?.name,
    genus: en(species.genera)?.genus,
    flavor: (flavor[flavor.length - 1]?.flavor_text || '').replace(/[\f\n\r]+/g, ' '),
    generation: genOf(id),
    legendary: species.is_legendary,
    mythical: species.is_mythical,
    baby: species.is_baby,
    color: species.color?.name,
    habitat: species.habitat?.name,
    types: mon.types.map((t) => t.type.name),
    height: mon.height / 10,
    weight: mon.weight / 10,
    abilities: mon.abilities.map((a) => prettyName(a.ability.name)),
    stats: mon.stats.map((s) => ({ name: s.stat.name, value: s.base_stat })),
    evolvesFrom: species.evolves_from_species ? prettyName(species.evolves_from_species.name) : null,
  }
}
