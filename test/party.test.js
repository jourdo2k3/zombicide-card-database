import assert from 'node:assert/strict'
import test from 'node:test'
import { toBase64Url } from '../src/lib/base64url.js'
import { currentLayout, placeCard, restoreBoard } from '../src/lib/board.js'
import { FULL_INVENTORIES } from '../src/data/games.js'
import { moveInParty, restoreParty, setGame, setMember } from '../src/lib/party.js'
import { cropAreas, fitParty } from '../src/lib/partyLayout.js'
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

test('a board link carries the setup to a browser with nothing saved', () => {
  const restoreOne = (saved) => restoreBoard(saved, GAMES)
  const board = stampLink(placeCard(restoreOne(null), 'hand-1', 'axe'))
  assert.deepEqual(applySetup(restoreOne(null), encodeSetup(board), restoreOne), { ...board, controlsHidden: true })
})

// Party links copied before partyCode.js held the party as JSON.
const oldLink = (party) => toBase64Url(new TextEncoder().encode(JSON.stringify(party)))

test('an old party link still loads, and only a newer one replaces later changes', () => {
  const first = stampLink(restore(null))
  const link = oldLink(first)
  const changed = give(applySetup(restore(null), link, restore), 0, 'hand-1', 'axe')
  assert.equal(applySetup(changed, link, restore), changed)
  assert.equal(applySetup(changed, 'damaged', restore), changed)
  const newer = oldLink(stampLink(give(first, 0, 'hand-1', 'gun')))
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

test('crop areas are whole pixels, all the same size, and hold their board without touching', () => {
  const EDGE = 8
  const LINE = 2
  for (let count = 1; count <= 6; count += 1) {
    for (const page of [{}, { width: 1264, height: 420 }, { width: 484, height: 700 }]) {
      const { width, height } = { width: 1904, height: 704, ...page }
      const layout = fit(count, page)
      const areas = cropAreas(layout, EDGE)
      assert.equal(areas.length, count)
      areas.forEach((area, i) => {
        assert.ok(Object.values(area).every(Number.isInteger))
        assert.deepEqual([area.width, area.height], [areas[0].width, areas[0].height])
        const step = layout.cardWidth * 0.3
        const left = EDGE + (i % layout.columns) * (layout.memberWidth + step)
        const top = EDGE + Math.floor(i / layout.columns) * (layout.memberHeight + step)
        assert.ok(area.left <= left && area.left + area.width >= left + layout.memberWidth)
        assert.ok(area.top <= top && area.top + area.height >= top + layout.memberHeight)
        // The lines stay on the page and clear of the controls below.
        assert.ok(area.left >= LINE && area.top >= LINE)
        assert.ok(area.left + area.width + LINE <= width + 2 * EDGE)
        assert.ok(area.top + area.height + LINE <= EDGE + layout.height + EDGE)
        for (const other of areas.slice(i + 1)) {
          assert.ok(
            area.left + area.width + 2 * LINE <= other.left
            || area.top + area.height + 2 * LINE <= other.top,
          )
        }
      })
    }
  }
})
