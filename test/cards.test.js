import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getGame, GAMES } from '../src/data/games.js'
import { cardIdFromImagePath } from '../src/lib/cardId.js'
import { filterCards, readCards } from '../src/lib/cards.js'
import { parseCsv } from '../src/lib/csv.js'

const csv = readFileSync(new URL('../src/data/cards.csv', import.meta.url), 'utf8')
const cards = readCards(csv)

test('CSV: quotes, commas and line breaks inside fields', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n\r\n'), [{ a: 'x, "y"', b: '1\n2' }])
})

test('every row of the card list ends up on a card', () => {
  const rows = parseCsv(csv)
  const rowsWithDice = rows.filter((row) => row['Dice'] !== 'N').length
  const profiles = cards.reduce((sum, card) => sum + card.profiles.length, 0)
  assert.equal(profiles, rowsWithDice)
  assert.equal(new Set(cards.map((card) => card.id)).size, cards.length)
})

test('a card listed twice becomes one card with two profiles', () => {
  const [gunblade] = filterCards(cards, { search: 'gunblade', expansion: 'Core Box' })
  assert.deepEqual(gunblade.types, ['Ranged', 'Melee'])
  assert.equal(gunblade.profiles.length, 2)
})

test('a missing column is reported by name', () => {
  assert.throws(() => readCards('Card Name,Deck\nPistol,Starter'), /Zombicide Edition/)
})

test('image paths match cards despite small differences in the name', () => {
  const ids = new Set(cards.map((card) => card.id))
  assert.ok(ids.has(cardIdFromImagePath("card-images/2nd Edition/Core Box/Epic/Ma's Shotgun.png")))
  assert.ok(ids.has(cardIdFromImagePath('card-images/2nd edition/core box/epic/mas shotgun.JPG')))
  assert.equal(cardIdFromImagePath('card-images/Gunblade.png'), null)
})

test('games.js and the card list use the same game names', () => {
  for (const name of new Set(cards.map((card) => card.game))) assert.ok(GAMES[name], name)
  assert.ok(getGame('Some other game').groups.length > 0)
})
