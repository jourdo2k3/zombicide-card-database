import csvText from '../data/cards.csv?raw'
import { cardIdFromImagePath } from './cardId.js'
import { readCards, uniqueValues } from './cards.js'

// Images found when the site is built. A card without one shows as text.
const imageFiles = import.meta.glob('../../card-images/*/*/*/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const imagesById = new Map(
  Object.entries(imageFiles).map(([path, url]) => [cardIdFromImagePath(path), url]),
)

export const CARDS = readCards(csvText).map((card) => ({
  ...card,
  image: imagesById.get(card.id) ?? null,
}))
export const CARDS_BY_ID = new Map(CARDS.map((card) => [card.id, card]))
export const GAME_NAMES = uniqueValues(CARDS, (card) => card.game)
