// Compares card-images/ with the card list: npm run check-images
import { readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cardIdFromImagePath } from '../src/lib/cardId.js'
import { assignImages } from '../src/lib/cardImages.js'
import { readCards } from '../src/lib/cards.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const cards = readCards(readFileSync(join(root, 'src/data/cards.csv'), 'utf8'))
const ids = new Set(cards.map((card) => card.id))

const files = readdirSync(join(root, 'card-images'), { recursive: true })
  .map((file) => file.split(sep).join('/'))
  .filter((file) => /\.(png|jpe?g|webp)$/i.test(file))
const found = new Map()
const unmatched = []
const hidden = []
for (const file of files) {
  // The build skips names that start with a dot, so these would not show.
  if (file.split('/').pop().startsWith('.')) {
    hidden.push(file)
    continue
  }
  const id = cardIdFromImagePath(file)
  if (ids.has(id)) found.set(id, file)
  else unmatched.push(file)
}

const assigned = assignImages(cards, found)
console.log(`${found.size} of ${cards.length} cards have their own image.`)
console.log(`${assigned.size - found.size} more borrow one from an identical card.`)
if (unmatched.length > 0) {
  console.log(`\nImages that match no card (${unmatched.length}). Check the folders and the name:`)
  for (const file of unmatched) console.log(`  ${file}`)
}
if (hidden.length > 0) {
  console.log(`\nImages whose name starts with a dot (${hidden.length}). Remove the dot:`)
  for (const file of hidden) console.log(`  ${file}`)
}
const missing = cards.filter((card) => !assigned.has(card.id))
if (files.length > 0 && missing.length > 0) {
  console.log(`\nCards with no image yet (${missing.length}):`)
  for (const card of missing) {
    console.log(`  ${card.game}/${card.expansion}/${card.deck}/${card.name}`)
  }
}
