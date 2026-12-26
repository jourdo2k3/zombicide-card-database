const slug = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2018\u2019]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// Capitals, accents, apostrophes and punctuation are ignored, so image names
// only have to match the card list loosely.
export const cardId = (game, expansion, deck, name) =>
  [game, expansion, deck, name].map(slug).join('/')

// ".../card-images/2nd Edition/Core Box/Epic/Gunblade.png" -> the card's id,
// or null if the file is not exactly three folders deep.
export function cardIdFromImagePath(path) {
  const parts = path.split('card-images/').pop().split('/')
  if (parts.length !== 4) return null
  parts[3] = parts[3].replace(/\.[^.]+$/, '')
  return cardId(...parts)
}
