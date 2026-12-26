import { searchable } from './cards.js'

// Cards with the same key are the same card printed in several decks or
// expansions: same game, name, stats and text.
const printKey = (card) =>
  JSON.stringify([
    card.game, searchable(card.name), card.types, card.profiles,
    card.dualWield, card.opensDoors, searchable(card.text),
  ])

// Gives each card its image, as a map from card id to { image, borrowed }.
// A card's own image always wins. Without one, it borrows from an identical
// card, from its own expansion if possible. Cards left out have no image.
export function assignImages(cards, imagesById) {
  const donors = new Map()
  for (const card of cards) {
    if (!imagesById.has(card.id)) continue
    const key = printKey(card)
    donors.set(key, [...(donors.get(key) ?? []), card])
  }

  const assigned = new Map()
  for (const card of cards) {
    if (imagesById.has(card.id)) {
      assigned.set(card.id, { image: imagesById.get(card.id), borrowed: false })
      continue
    }
    const matches = donors.get(printKey(card)) ?? []
    const donor = matches.find((other) => other.expansion === card.expansion) ?? matches[0]
    if (donor) assigned.set(card.id, { image: imagesById.get(donor.id), borrowed: true })
  }
  return assigned
}
