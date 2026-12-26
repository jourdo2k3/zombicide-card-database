import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getGame, GAMES } from '../src/data/games.js'
import { cardIdFromImagePath } from '../src/lib/cardId.js'
import { assignImages } from '../src/lib/cardImages.js'
import {
  filterCards, filterGroups, groupPrintings, printingLabel, readCards,
} from '../src/lib/cards.js'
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

test('a card without an image borrows one from an identical card', () => {
  const id = (path) => cardIdFromImagePath(`card-images/${path}`)
  const images = assignImages(cards, new Map([
    [id('2nd Edition/Core Box/Advanced/Chainsaw.png'), 'core'],
    [id('2nd Edition/PariZ/Advanced/Chainsaw.png'), 'pariz'],
    [id('2nd Edition/Core Box/Advanced/Fire Axe.png'), 'axe'],
  ]))
  const imageOf = (path) => images.get(id(path))
  assert.deepEqual(imageOf('2nd Edition/PariZ/Advanced/Chainsaw.png'), { image: 'pariz', borrowed: false })
  assert.deepEqual(imageOf('2nd Edition/Fort Hendrix/Advanced/Chainsaw.png'), { image: 'core', borrowed: true })
  assert.deepEqual(imageOf('2nd Edition/Core Box/Starter/Fire Axe.png'), { image: 'axe', borrowed: true })
  assert.equal(imageOf('Undead or Alive/Gears and Guns/Classic/Chainsaw.png'), undefined)
  assert.equal(imageOf('2nd Edition/Core Box/Epic/Gunblade.png'), undefined)
})

const groups = groupPrintings(cards)
const findGroups = (filters) => filterGroups(groups, filters)

test('identical cards share one entry, and every printing is kept', () => {
  const ids = groups.flatMap((group) => group.printings.map((card) => card.id))
  assert.deepEqual(ids.sort(), cards.map((card) => card.id).sort())

  const [axe, ...others] = findGroups({ search: 'fire axe' })
  assert.equal(others.length, 0)
  const decks = axe.printings.map((card) => card.deck)
  assert.equal(decks.indexOf('Starter'), decks.lastIndexOf('Advanced') + 1)
  assert.equal(axe.match.deck, 'Advanced')
})

test('cards that differ between games or expansions stay apart', () => {
  assert.deepEqual(
    findGroups({ search: 'chainsaw' }).map((group) => group.match.game).sort(),
    ['2nd Edition', 'Undead or Alive'],
  )
  assert.equal(findGroups({ search: 'colt saa' }).length, 2)
})

test('filters find a card by any printing and show that printing', () => {
  const [axe] = findGroups({ search: 'fire axe', expansion: 'PariZ', deck: 'Starter' })
  assert.equal(axe.match.id, '2nd-edition/pariz/starter/fire-axe')
  // Rio Z Janeiro has the Fire Axe, but only as a starter card.
  assert.equal(findGroups({ search: 'fire axe', expansion: 'Rio Z Janeiro', deck: 'Advanced' }).length, 0)
})

test('several expansions can be picked at once', () => {
  const count = (expansion) => filterCards(cards, { game: '2nd Edition', expansion }).length
  assert.equal(count(['PariZ', 'Reboot Box']), count('PariZ') + count('Reboot Box'))
  assert.equal(count([]), count(''))
})

test('Hide Wound Cards leaves out the Wound cards and nothing else', () => {
  const kept = filterCards(cards, { hideWounds: true })
  const wounds = filterCards(cards, { type: 'Wound' })
  assert.ok(wounds.length > 0)
  assert.equal(kept.length, cards.length - wounds.length)
  assert.ok(kept.every((card) => card.deck !== 'Wound'))
})

test('tags name the deck only when an expansion has the card in two', () => {
  const [{ printings }] = findGroups({ search: 'flashlight' })
  const labels = printings.map((card) => printingLabel(card, printings))
  assert.equal(new Set(labels).size, labels.length)
  assert.ok(labels.includes('Core Box'))
  assert.ok(labels.includes('Fort Hendrix Military'))
})

test('games.js and the card list use the same game names', () => {
  for (const name of new Set(cards.map((card) => card.game))) assert.ok(GAMES[name], name)
  assert.ok(getGame('Some other game').groups.length > 0)
})
