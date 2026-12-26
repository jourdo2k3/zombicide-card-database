import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addInPlay, countInPlay, currentLayout, emptySlot, moveCard, newBoard, placeCard, removeInPlay, restoreBoard,
} from '../src/lib/board.js'
import { GAMES as LAYOUTS, hasHoard, slotIds } from '../src/data/games.js'
import { parseHash } from '../src/lib/routes.js'

const GAMES = ['A', 'B']

test('moving to an empty slot moves, moving to a full slot swaps', () => {
  let board = placeCard(newBoard('A'), 'hand-1', 'axe')
  board = moveCard(board, 'hand-1', 'backpack-1')
  assert.deepEqual(currentLayout(board).slots, { 'backpack-1': 'axe' })
  board = moveCard(placeCard(board, 'hand-1', 'gun'), 'hand-1', 'backpack-1')
  assert.deepEqual(currentLayout(board).slots, { 'hand-1': 'axe', 'backpack-1': 'gun' })
  assert.deepEqual(currentLayout(emptySlot(board, 'hand-1')).slots, { 'backpack-1': 'gun' })
})

test('removing one of two identical cards in play leaves the other', () => {
  const board = addInPlay(addInPlay(newBoard('A'), 'light'), 'light')
  assert.deepEqual(currentLayout(removeInPlay(board, 0)).inPlay, ['light'])
})

test('each game keeps its own layout', () => {
  const board = placeCard(newBoard('A'), 'hand-1', 'axe')
  assert.deepEqual(currentLayout({ ...board, game: 'B' }).slots, {})
  assert.equal(currentLayout({ ...board, game: 'A' }).slots['hand-1'], 'axe')
})

test('restoring survives a round trip and damaged data', () => {
  const board = { ...placeCard(newBoard('B'), 'hand-1', 'axe'), survivor: 'Ned', controlsHidden: true, hoard: true }
  assert.deepEqual(restoreBoard(JSON.parse(JSON.stringify(board)), GAMES), board)
  for (const bad of [null, 7, 'x', [], { game: 'gone', layouts: { A: null, B: { slots: [], inPlay: 4 } } }]) {
    assert.equal(restoreBoard(bad, GAMES).game, 'A')
  }
})

test('slot counts for each game', () => {
  const counts = (name, options) => LAYOUTS[name].groups.map((group) => slotIds(group, options).length)
  assert.deepEqual(counts('2nd Edition'), [2, 3])
  assert.deepEqual(counts('2nd Edition', { hoard: true }), [2, 5])
  assert.deepEqual(counts('Undead or Alive'), [2, 1, 3])
  // A card saved in the third hand slot shows up as the Favorite Weapon.
  assert.deepEqual(slotIds(LAYOUTS['Undead or Alive'].groups[1]), ['hand-3'])
  assert.equal(hasHoard(LAYOUTS['Undead or Alive']), false)
})

test('switching Hoard off keeps an extra slot until its card is gone', () => {
  const backpack = LAYOUTS['2nd Edition'].groups[1]
  const board = placeCard({ ...newBoard('A'), hoard: false }, 'backpack-5', 'axe')
  const shown = (b) => slotIds(backpack, { hoard: b.hoard, filled: currentLayout(b).slots })
  assert.deepEqual(shown(board), ['backpack-1', 'backpack-2', 'backpack-3', 'backpack-5'])
  assert.deepEqual(shown(moveCard(board, 'backpack-5', 'backpack-1')), ['backpack-1', 'backpack-2', 'backpack-3'])
})

test('a board saved before Hoard existed keeps its cards, with Hoard off', () => {
  const old = { survivor: 'Ned', game: 'A', layouts: { A: { slots: { 'hand-1': 'axe', 'backpack-3': 'gun' }, inPlay: ['light'] } } }
  const board = restoreBoard(old, GAMES)
  assert.equal(board.hoard, false)
  assert.deepEqual(board.layouts, old.layouts)
})

test('addresses', () => {
  assert.deepEqual(parseHash('#/board/matt'), { page: 'board', boardId: 'matt', setup: null })
  assert.deepEqual(parseHash('#/board/Big%20Ned/'), { page: 'board', boardId: 'big-ned', setup: null })
  assert.deepEqual(parseHash('#/party/us?setup=abc'), { page: 'party', partyId: 'us', setup: 'abc', code: '' })
  assert.equal(parseHash('#/party/').page, 'boards')
  assert.equal(parseHash('#/board/').page, 'boards')
  assert.equal(parseHash('#/board/%').page, 'boards')
  assert.equal(parseHash('').page, 'cards')
  assert.equal(parseHash('#/?game=A').query.get('game'), 'A')
})

test('repeats in play share one tag and go away one at a time', () => {
  let board = newBoard('A')
  for (const id of ['light', 'dazed', 'light', 'light']) board = addInPlay(board, id)
  const tags = () => countInPlay(currentLayout(board).inPlay)
  assert.deepEqual(tags().map(({ cardId, count }) => [cardId, count]), [['light', 3], ['dazed', 1]])
  for (const left of [2, 1]) {
    board = removeInPlay(board, tags()[0].last)
    assert.deepEqual(tags().map(({ cardId, count }) => [cardId, count]), [['light', left], ['dazed', 1]])
  }
  board = removeInPlay(board, tags()[0].last)
  assert.deepEqual(tags().map(({ cardId }) => cardId), ['dazed'])
})
