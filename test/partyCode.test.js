import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getGame, slotIds } from '../src/data/games.js'
import { addInPlay, currentLayout, placeCard } from '../src/lib/board.js'
import { readCards, uniqueValues } from '../src/lib/cards.js'
import { restoreParty, setGame, setMember } from '../src/lib/party.js'
import {
  applyCode, encodeParty, hashName, loadCode, MAX_CHAT_LINK,
} from '../src/lib/partyCode.js'
import { parseHash } from '../src/lib/routes.js'

const CARDS = readCards(readFileSync(new URL('../src/data/cards.csv', import.meta.url), 'utf8'))
const gameNames = uniqueValues(CARDS, (card) => card.game)
const data = { getGame, gameNames, cardIds: CARDS.map((card) => card.id) }
const restore = (saved) => restoreParty(saved, gameNames)
const codeOf = (party) => encodeParty(party, getGame)
const linkOf = (party) =>
  `https://jourdo2k3.github.io/zombicide-card-database/#/party/stream?code=${codeOf(party)}`
const slots = (party, index) => currentLayout(party.members[index]).slots

// Every slot full, with a name and some wounds or inventions for everyone.
function fullParty(game, { size = 6, name = 'Bartholomew', inPlay = 3 } = {}) {
  const cards = CARDS.filter((card) => card.game === game)
  let next = 0
  const card = () => cards[next++ % cards.length].id
  const party = { ...setGame(restore(null), game), size }
  return party.members.slice(0, size).reduce((state, member, index) => {
    let board = { ...member, survivor: `${name} ${index}`, hoard: index % 2 === 0 }
    for (const id of getGame(game).groups.flatMap((group) => slotIds(group, { hoard: true }))) {
      board = placeCard(board, id, card())
    }
    for (let i = 0; i < inPlay; i += 1) board = addInPlay(board, card())
    return setMember(state, index, board)
  }, party)
}

test('no two cards or games share a hash', () => {
  assert.equal(new Set(data.cardIds.map(hashName)).size, data.cardIds.length)
  assert.equal(new Set(gameNames.map(hashName)).size, gameNames.length)
})

test('six full Survivors fit in one Twitch message and arrive unchanged', () => {
  for (const game of gameNames) {
    const party = fullParty(game)
    const link = linkOf(party)
    assert.ok(link.length <= MAX_CHAT_LINK, `${link.length} characters`)
    const { code } = parseHash(link.slice(link.indexOf('#')))
    const loaded = applyCode(restore(null), code, data)
    assert.deepEqual(loaded, { ...party, code, controlsHidden: true })
  }
})

test('empty slots, accents and emoji survive', () => {
  let party = { ...restore(null), size: 2 }
  party = setMember(party, 1, {
    ...placeCard(party.members[1], 'backpack-3', CARDS.find((card) => card.game === party.game).id),
    survivor: 'Zoë 🧟',
  })
  const loaded = loadCode(restore(null), codeOf(party), data)
  assert.deepEqual([loaded.size, loaded.members[1].survivor], [2, 'Zoë 🧟'])
  assert.deepEqual([slots(loaded, 0), slots(loaded, 1)], [{}, slots(party, 1)])
})

test('a very long name is cut, and the rest still arrives', () => {
  const party = fullParty(gameNames[0], { size: 1, name: '\u732b'.repeat(300) })
  const loaded = loadCode(restore(null), codeOf(party), data)
  assert.equal(loaded.members[0].survivor, '\u732b'.repeat(80))
  assert.deepEqual(slots(loaded, 0), slots(party, 0))
})

test('a damaged, shortened or missing code leaves the party alone', () => {
  const saved = fullParty(gameNames[0])
  const code = codeOf({ ...restore(null), size: 1 })
  const swapped = code.slice(0, 8) + (code[8] === 'A' ? 'B' : 'A') + code.slice(9)
  for (const bad of ['', undefined, 'hello', 'A', code.slice(0, -1), code.slice(0, 6), swapped, `${code}AAAA`]) {
    assert.equal(applyCode(saved, bad, data), saved)
  }
})

test('text that chat adds after a link is ignored', () => {
  const code = codeOf(restore(null))
  const route = { page: 'party', partyId: 'stream', setup: null }
  for (const extra of ['', ' ', ' hi', '\u{E0000}', ' \u{E0000}', '%20%F3%A0%80%80']) {
    assert.deepEqual(parseHash(`#/party/stream?code=${code}${extra}`), { ...route, code })
  }
  assert.deepEqual(parseHash('#/party/stream'), { ...route, code: '' })
})

test('reloading a code keeps later changes, and any other code replaces them', () => {
  const party = fullParty(gameNames[0])
  const first = encodeParty(party, getGame, [0, 0])
  const loaded = applyCode(restore(null), first, data)
  const changed = setMember(loaded, 0, { ...loaded.members[0], survivor: 'Ned' })
  assert.equal(applyCode(changed, first, data), changed)
  // Copying the same party again gives a new code, which puts it back.
  const again = encodeParty(party, getGame, [1, 2])
  assert.notEqual(again, first)
  assert.equal(applyCode(changed, again, data).members[0].survivor, 'Bartholomew 0')
})

test('a code keeps what it does not carry, and works after cards are added', () => {
  const [gameA, gameB] = gameNames
  const saved = setGame(fullParty(gameA), gameB)
  const incoming = fullParty(gameB, { size: 2 })
  const loaded = loadCode(saved, codeOf(incoming), { ...data, cardIds: ['new/card', ...data.cardIds] })
  assert.deepEqual(slots(loaded, 0), slots(incoming, 0))
  assert.deepEqual(slots(setGame(loaded, gameA), 0), slots(setGame(saved, gameA), 0))
  assert.deepEqual(slots(setGame(loaded, gameA), 5), slots(setGame(saved, gameA), 5))
  // A card that has left the list shows as missing; the others are unaffected.
  const gone = slots(incoming, 0)['hand-1']
  const partly = loadCode(saved, codeOf(incoming), { ...data, cardIds: data.cardIds.filter((id) => id !== gone) })
  assert.match(slots(partly, 0)['hand-1'], /^unknown\//)
  assert.equal(slots(partly, 0)['hand-2'], slots(incoming, 0)['hand-2'])
})

test('crop lines are off until switched on, and a code carries the choice', () => {
  const party = fullParty(gameNames[0])
  assert.equal(party.cropLines, false)
  const on = loadCode(party, codeOf({ ...party, cropLines: true }), data)
  assert.deepEqual([on.cropLines, on.size], [true, 6])
  assert.equal(restore(JSON.parse(JSON.stringify(on))).cropLines, true)
  const off = loadCode(on, codeOf(party), data)
  assert.deepEqual([off.cropLines, off.size], [false, 6])
  assert.equal(restore(JSON.parse(JSON.stringify(off))).cropLines, false)
})

test('a code copied before crop lines existed still loads', () => {
  // Made by the version 1 encoder: 2 Survivors, the first named Ned.
  const old = 'scCdAQECZacdAgACA05lZABet4wAAAAA'
  const loaded = loadCode(restore(null), old, data)
  assert.deepEqual([loaded.size, loaded.cropLines, loaded.members[0].survivor], [2, true, 'Ned'])
  assert.deepEqual(slots(loaded, 0), { 'hand-1': '2nd-edition/core-box/epic/mas-shotgun' })
})

test('a party saved before crop lines could be switched off still has them on', () => {
  const { cropLines, ...saved } = restore(null)
  assert.equal(cropLines, false)
  assert.equal(restore({ size: 3 }).cropLines, false)
  assert.equal(restore(saved).cropLines, true)
  assert.equal(restore({ ...saved, cropLines: false }).cropLines, false)
})
