import csvText from '../data/cards.csv?raw'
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
export const CARDS_BY_ID = new Map(CARDS.map((card) => [card.id, card]))
export const GAME_NAMES = uniqueValues(CARDS, (card) => card.game)
