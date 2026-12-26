import assert from 'node:assert/strict'
import test from 'node:test'
import { currentLayout, placeCard, restoreBoard } from '../src/lib/board.js'
import { FULL_INVENTORIES } from '../src/data/games.js'
import { moveInParty, restoreParty, setGame, setMember } from '../src/lib/party.js'
import { fitParty } from '../src/lib/partyLayout.js'
import { applySetup, encodeSetup, stampLink } from '../src/lib/setupLink.js'

const GAMES = ['A', 'B']
const restore = (saved) => restoreParty(saved, GAMES)
const slots = (party, index) => currentLayout(party.members[index]).slots
const give = (party, index, slotId, card) =>
  setMember(party, index, placeCard(party.members[index], slotId, card))

test('a new party shows 4 of 6 Survivors, and damaged data is safe', () => {
  for (const bad of [null, 7, [], { size: 9, members: [null, 3] }, { size: '2', members: {} }]) {
    const party = restore(bad)
    assert.equal(party.size, 4)
    assert.equal(party.members.length, 6)
  }
  const party = give(restore(null), 5, 'hand-1', 'axe')
  assert.deepEqual(restore(JSON.parse(JSON.stringify(party))), party)
})

test('cards move and swap between Survivors', () => {
  const from = { member: 0, slotId: 'hand-1' }
  let party = moveInParty(give(restore(null), 0, 'hand-1', 'axe'), from, { member: 3, slotId: 'backpack-2' })
  assert.deepEqual([slots(party, 0), slots(party, 3)], [{}, { 'backpack-2': 'axe' }])
  party = moveInParty(give(party, 0, 'hand-1', 'gun'), from, { member: 3, slotId: 'backpack-2' })
  assert.deepEqual([slots(party, 0), slots(party, 3)], [{ 'hand-1': 'axe' }, { 'backpack-2': 'gun' }])
  party = moveInParty(party, from, { member: 0, slotId: 'hand-2' })
  assert.deepEqual(slots(party, 0), { 'hand-2': 'axe' })
})

test('the game applies to everyone and keeps the other game', () => {
  const party = setGame(give(restore(null), 1, 'hand-1', 'axe'), 'B')
  assert.deepEqual(slots(party, 1), {})
  assert.deepEqual(slots(setGame(party, 'A'), 1), { 'hand-1': 'axe' })
})

test('a link carries the setup to a browser with nothing saved', () => {
  const named = setMember(restore(null), 0, { ...restore(null).members[0], survivor: 'Zoë 🧟', hoard: true })
  const party = stampLink({ ...give(named, 2, 'hand-1', 'axe'), size: 3 })
  const loaded = applySetup(restore(null), encodeSetup(party), restore)
  assert.equal(encodeSetup(loaded), encodeSetup(party))
  assert.deepEqual([loaded.size, loaded.controlsHidden], [3, true])
  assert.equal(loaded.members[0].survivor, 'Zoë 🧟')
  assert.deepEqual(slots(loaded, 2), { 'hand-1': 'axe' })

  const restoreOne = (saved) => restoreBoard(saved, GAMES)
  const board = stampLink(placeCard(restoreOne(null), 'hand-1', 'axe'))
  assert.deepEqual(applySetup(restoreOne(null), encodeSetup(board), restoreOne), { ...board, controlsHidden: true })
})

test('reloading a link keeps later changes, and only a newer link replaces them', () => {
  const first = stampLink(restore(null))
  const link = encodeSetup(first)
  const changed = give(applySetup(restore(null), link, restore), 0, 'hand-1', 'axe')
  assert.equal(applySetup(changed, link, restore), changed)
  assert.equal(applySetup(changed, 'damaged', restore), changed)
  const newer = encodeSetup(stampLink(give(first, 0, 'hand-1', 'gun')))
  const updated = applySetup(changed, newer, restore)
  assert.deepEqual(slots(updated, 0), { 'hand-1': 'gun' })
  assert.equal(applySetup(updated, link, restore), updated)
})

const fit = (count, page = {}) =>
  fitParty({ width: 1904, height: 704, count, inventories: FULL_INVENTORIES, ...page })

test('on a stream-sized page four sit two by two, and two take up one row of that', () => {
  const four = fit(4)
  assert.equal(four.columns, 2)
  assert.ok(four.cardWidth > 110)
  const two = fit(2)
  assert.deepEqual([two.columns, two.cardWidth], [2, four.cardWidth])
  assert.ok(two.height < four.height / 2)
})

test('every party size has room for the fullest inventory in any game', () => {
  assert.deepEqual(FULL_INVENTORIES, [[2, 5], [2, 1, 3]])
  for (let count = 1; count <= 6; count += 1) {
    for (const page of [{}, { width: 1264, height: 420 }, { width: 484, height: 700 }]) {
      const { width, height } = { width: 1904, height: 704, ...page }
      const { cardWidth, columns, memberWidth, memberHeight } = fit(count, page)
      assert.ok(memberWidth >= cardWidth * 7)
      assert.ok(columns * memberWidth <= width)
      assert.ok(Math.ceil(count / columns) * memberHeight <= height)
    }
  }
})
