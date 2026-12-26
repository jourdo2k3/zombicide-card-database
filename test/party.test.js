import assert from 'node:assert/strict'
import test from 'node:test'
import { currentLayout, placeCard, restoreBoard } from '../src/lib/board.js'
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

test('four Survivors sit two by two on a stream-sized page', () => {
  const page = { width: 1904, height: 1064, pageHeight: 1080, breakAt: 1 }
  const four = fitParty({ ...page, members: Array(4).fill([2, 3]) })
  assert.deepEqual([four.columns, four.stacked], [2, false])
  assert.ok(four.cardWidth > 160)
  // Hoard for one Survivor widens only that column.
  const oneHoard = fitParty({ ...page, members: [[2, 5], [2, 3], [2, 3], [2, 3]] })
  const allHoard = fitParty({ ...page, members: Array(4).fill([2, 5]) })
  assert.ok(oneHoard.cardWidth > allHoard.cardWidth)
})

test('showing the controls or adding a wound never rearranges the party', () => {
  for (let count = 1; count <= 6; count += 1) {
    for (const slots of [[2, 3], [2, 5]]) {
      for (const pageHeight of [400, 720, 900, 1080]) {
        const fit = (height, hasStrip) => {
          const { columns, stacked } = fitParty({
            width: 1904, height, pageHeight, hasStrip, breakAt: 1, members: Array(count).fill(slots),
          })
          return [columns, stacked]
        }
        assert.deepEqual(fit(pageHeight - 100, true), fit(pageHeight - 16, false))
      }
    }
  }
})
