import assert from 'node:assert/strict'
import test from 'node:test'
import { sortByLastOpened } from '../src/lib/lastOpened.js'

const items = ['b', 'a', 'c'].map((id) => ({ id, key: `party:${id}` }))
const order = (opened) => sortByLastOpened(items, opened).map(({ id }) => id).join('')

test('the last board opened comes first, then the rest by name', () => {
  assert.equal(order({ 'party:c': 5 }), 'cab')
  assert.equal(order({ 'party:c': 5, 'party:b': 9 }), 'bca')
})

test('missing or damaged times leave the boards in order of name', () => {
  for (const opened of [null, undefined, 'x', {}, { 'party:c': 'soon' }]) assert.equal(order(opened), 'abc')
})
