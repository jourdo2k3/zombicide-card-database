import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addInPlay, currentLayout, emptySlot, moveCard, newBoard, placeCard, removeInPlay, restoreBoard,
} from '../src/lib/board.js'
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
  const board = { ...placeCard(newBoard('B'), 'hand-1', 'axe'), survivor: 'Ned', controlsHidden: true }
  assert.deepEqual(restoreBoard(JSON.parse(JSON.stringify(board)), GAMES), board)
  for (const bad of [null, 7, 'x', [], { game: 'gone', layouts: { A: null, B: { slots: [], inPlay: 4 } } }]) {
    assert.equal(restoreBoard(bad, GAMES).game, 'A')
  }
})

test('addresses', () => {
  assert.deepEqual(parseHash('#/board/matt'), { page: 'board', boardId: 'matt' })
  assert.deepEqual(parseHash('#/board/Big%20Ned/'), { page: 'board', boardId: 'big-ned' })
  assert.equal(parseHash('#/board/').page, 'boards')
  assert.equal(parseHash('#/board/%').page, 'boards')
  assert.equal(parseHash('').page, 'cards')
  assert.equal(parseHash('#/?game=A').query.get('game'), 'A')
})
