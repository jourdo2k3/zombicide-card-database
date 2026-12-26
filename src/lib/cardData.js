import csvText from '../data/cards.csv?raw'
import { getGame } from '../data/games.js'
import { cardIdFromImagePath } from './cardId.js'
import { assignImages } from './cardImages.js'
import { groupPrintings, readCards, uniqueValues } from './cards.js'

// Images found when the site is built. A card without one borrows
// from an identical card, or shows as text.
const imageFiles = import.meta.glob('../../card-images/*/*/*/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const imagesById = new Map(
  Object.entries(imageFiles).map(([path, url]) => [cardIdFromImagePath(path), url]),
)

const cards = readCards(csvText)
const images = assignImages(cards, imagesById)

export const CARDS = cards.map((card) => ({
  ...card,
  image: images.get(card.id)?.image ?? null,
}))
export const CARD_GROUPS = groupPrintings(CARDS)
const CARDS_BY_ID = new Map(CARDS.map((card) => [card.id, card]))
export const GAME_NAMES = uniqueValues(CARDS, (card) => card.game)

// What partyCode.js needs to read a code.
export const PARTY_CODE_DATA = { getGame, gameNames: GAME_NAMES, cardIds: CARDS.map((card) => card.id) }

// Stands in for a saved card that is no longer in the card list.
const missingCard = {
  name: 'Card not found', types: ['Not in the card list'], profiles: [], text: '', image: null,
}
export const findCard = (id) => CARDS_BY_ID.get(id) ?? missingCard
