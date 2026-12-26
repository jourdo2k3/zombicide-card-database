import { parseCsv } from './csv.js'
import { cardId } from './cardId.js'

const REQUIRED_COLUMNS = [
  'Card Name', 'Zombicide Edition', 'Expansion', 'Deck', 'QTY', 'Type',
  'Range Type', 'Min Range', 'Max Range', 'Dice', 'Success', 'Damage',
  'Dual Wield', 'Open Door', 'Text',
]

// "N" is how the card list marks a value that does not apply.
const orNull = (value) => (value === '' || value === 'N' ? null : value)
const isTrue = (value) => value.toUpperCase() === 'TRUE'
const titleCase = (value) => value && value[0].toUpperCase() + value.slice(1).toLowerCase()

// One way to attack with a card. Cards without attack values have none.
function readProfile(row) {
  const dice = orNull(row['Dice'])
  if (dice === null) return null
  return {
    type: row['Type'],
    ammo: titleCase(orNull(row['Range Type'])),
    minRange: orNull(row['Min Range']),
    maxRange: orNull(row['Max Range']),
    dice,
    success: orNull(row['Success']),
    damage: orNull(row['Damage']),
  }
}

// Turns the CSV into cards. A card with two ways to attack (a gun with a
// bayonet, for example) is two rows with the same name and deck in the CSV;
// those rows become one card with two profiles.
export function readCards(csvText) {
  const rows = parseCsv(csvText)
  if (rows.length === 0) throw new Error('The card list is empty.')
  const missing = REQUIRED_COLUMNS.filter((column) => !(column in rows[0]))
  if (missing.length > 0) {
    throw new Error(`The card list is missing these columns: ${missing.join(', ')}`)
  }

  const byId = new Map()
  for (const row of rows) {
    const id = cardId(row['Zombicide Edition'], row['Expansion'], row['Deck'], row['Card Name'])
    const profile = readProfile(row)
    const existing = byId.get(id)
    if (existing) {
      if (profile) existing.profiles.push(profile)
      if (!existing.types.includes(row['Type'])) existing.types.push(row['Type'])
      if (row['Text'] && !existing.text.includes(row['Text'])) {
        existing.text = `${existing.text} ${row['Text']}`.trim()
      }
      existing.dualWield ||= isTrue(row['Dual Wield'])
      existing.opensDoors ||= isTrue(row['Open Door'])
      continue
    }
    byId.set(id, {
      id,
      name: row['Card Name'],
      game: row['Zombicide Edition'],
      expansion: row['Expansion'],
      deck: row['Deck'],
      quantity: Number(row['QTY']) || 1,
      types: [row['Type']],
      profiles: profile ? [profile] : [],
      dualWield: isTrue(row['Dual Wield']),
      opensDoors: isTrue(row['Open Door']),
      text: row['Text'],
    })
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export const uniqueValues = (cards, pick) => [...new Set(cards.flatMap(pick))].sort()

export const searchable = (value) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function filterCards(cards, filters) {
  const words = searchable(filters.search ?? '').split(/\s+/).filter(Boolean)
  return cards.filter((card) => {
    if (filters.game && card.game !== filters.game) return false
    if (filters.expansion && card.expansion !== filters.expansion) return false
    if (filters.deck && card.deck !== filters.deck) return false
    if (filters.type && !card.types.includes(filters.type)) return false
    if (filters.dualWield && !card.dualWield) return false
    if (filters.opensDoors && !card.opensDoors) return false
    const haystack = searchable(`${card.name} ${card.text}`)
    return words.every((word) => haystack.includes(word))
  })
}
