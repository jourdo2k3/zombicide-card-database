// Compares card-images/ with the card list: npm run check-images
import { readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cardIdFromImagePath } from '../src/lib/cardId.js'
import { readCards } from '../src/lib/cards.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const cards = readCards(readFileSync(join(root, 'src/data/cards.csv'), 'utf8'))
const ids = new Set(cards.map((card) => card.id))

const files = readdirSync(join(root, 'card-images'), { recursive: true })
  .map((file) => file.split(sep).join('/'))
  .filter((file) => /\.(png|jpe?g|webp)$/i.test(file))
const found = new Set()
const unmatched = []
for (const file of files) {
  const id = cardIdFromImagePath(file)
  if (ids.has(id)) found.add(id)
  else unmatched.push(file)
}

console.log(`${found.size} of ${cards.length} cards have an image.`)
if (unmatched.length > 0) {
  console.log(`\nImages that match no card (${unmatched.length}). Check the folders and the name:`)
  for (const file of unmatched) console.log(`  ${file}`)
}
const missing = cards.filter((card) => !found.has(card.id))
if (files.length > 0 && missing.length > 0) {
  console.log(`\nCards with no image yet (${missing.length}):`)
  for (const card of missing) {
    console.log(`  ${card.game}/${card.expansion}/${card.deck}/${card.name}`)
  }
}
