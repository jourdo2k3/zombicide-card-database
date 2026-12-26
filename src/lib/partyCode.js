import { slotIds } from '../data/games.js'
import { fromBase64Url, toBase64Url } from './base64url.js'
import { currentLayout } from './board.js'

// A party packed small enough that its link fits in a Twitch chat message, so a
// helper can paste it there and Streamer.bot can pass it on to OBS.
//
// The bytes, before they become text:
//   3  checksum of everything after it
//   1  format version; codes from version 1 always have crop lines on
//   2  random, so every copy is a different code
//   3  game
//   1  number of Survivors, plus 128 if crop lines are off, then for each one:
//      2  Hoard in the lowest bit, then one bit for each slot that holds a card (up to 15)
//      1  length of the name, then the name
//      1  number of cards in play
//      3  for each card: the filled slots in order, then the cards in play
//
// Games and cards are hashes of their name or id, so a code still works after
// others are added to the card list.

// Twitch allows 500 characters in a message; this leaves room for "!party ".
export const MAX_CHAT_LINK = 493
const VERSION = 2
const LINES_OFF = 128
// Far more than the page can show, and always under 255 bytes.
const MAX_NAME = 80
const MAX_IN_PLAY = 255

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// FNV-1a, folded to three bytes.
function hash(bytes) {
  let value = 0x811c9dc5
  for (const byte of bytes) value = Math.imul(value ^ byte, 0x01000193) >>> 0
  value = (value >>> 24) ^ (value & 0xffffff)
  return [value >>> 16, (value >>> 8) & 255, value & 255]
}
export const hashName = (name) => toBase64Url(hash(encoder.encode(name)))

// Every slot a game can have, in a fixed order.
const allSlots = (game) => game.groups.flatMap((group) => slotIds(group, { hoard: true }))

export function encodeParty(party, getGame, random = crypto.getRandomValues(new Uint8Array(2))) {
  const slots = allSlots(getGame(party.game))
  const body = [VERSION, ...random, ...hash(encoder.encode(party.game)), party.size | (party.cropLines ? 0 : LINES_OFF)]
  for (const board of party.members.slice(0, party.size)) {
    const layout = currentLayout(board)
    const filled = slots.filter((id) => layout.slots[id])
    const flags = filled.reduce((sum, id) => sum | (2 << slots.indexOf(id)), board.hoard ? 1 : 0)
    const name = encoder.encode(board.survivor.slice(0, MAX_NAME))
    const inPlay = layout.inPlay.slice(0, MAX_IN_PLAY)
    body.push(flags >> 8, flags & 255, name.length, ...name, inPlay.length)
    for (const id of [...filled.map((slotId) => layout.slots[slotId]), ...inPlay]) {
      body.push(...hash(encoder.encode(id)))
    }
  }
  return toBase64Url([...hash(body), ...body])
}

// Drops anything after the code, because some chat apps add hidden characters.
export const cleanCode = (value) => (value ?? '').match(/^[\w-]*/)[0]

// Returns { game, size, cropLines, members }, or null for a missing or damaged code.
export function decodeCode(code, { getGame, gameNames, cardIds }) {
  let bytes
  try {
    bytes = fromBase64Url(code)
  } catch {
    return null
  }
  const body = bytes.slice(3)
  if (![1, VERSION].includes(body[0]) || hash(body).some((byte, i) => byte !== bytes[i])) return null

  // The checksum matched, so the lengths inside can be trusted.
  let at = 3
  const take = (count) => body.slice(at, (at += count))
  const gameHash = toBase64Url(take(3))
  const game = gameNames.find((name) => hashName(name) === gameHash)
  if (!game) return null
  const idsByHash = new Map(cardIds.map((id) => [hashName(id), id]))
  const takeCard = () => {
    const cardHash = toBase64Url(take(3))
    // An unknown card keeps its place and shows as "Card not found".
    return idsByHash.get(cardHash) ?? `unknown/${cardHash}`
  }

  const slots = allSlots(getGame(game))
  const [sizeAndLines] = take(1)
  const size = sizeAndLines & ~LINES_OFF
  const members = Array.from({ length: size }, () => {
    const [high, low, nameLength] = take(3)
    const flags = (high << 8) | low
    const survivor = decoder.decode(take(nameLength))
    const [inPlayCount] = take(1)
    const filled = slots.filter((_, i) => flags & (2 << i))
    return {
      survivor,
      hoard: (flags & 1) === 1,
      layout: {
        slots: Object.fromEntries(filled.map((id) => [id, takeCard()])),
        inPlay: Array.from({ length: inPlayCount }, takeCard),
      },
    }
  })
  return { game, size, cropLines: (sizeAndLines & LINES_OFF) === 0, members }
}

// Replaces what the party shows with what a code holds. The other game's cards
// and hidden Survivors are not in a code, so they stay. Returns null for a
// damaged code.
export function loadCode(party, code, data) {
  const loaded = decodeCode(code, data)
  if (!loaded) return null
  const { game, size, cropLines } = loaded
  return {
    ...party, game, size, cropLines, code,
    members: party.members.map((board, i) => {
      const member = loaded.members[i]
      if (!member) return { ...board, game }
      const { survivor, hoard, layout } = member
      return { ...board, game, survivor, hoard, layouts: { ...board.layouts, [game]: layout } }
    }),
  }
}

// For a code in the page's address. Loading the same address again keeps the
// changes made here since. Any other code replaces them, however old it is, so
// it does not matter if the clock on the computer it came from is wrong.
export function applyCode(saved, code, data) {
  if (!code || code === saved.code) return saved
  const next = loadCode(saved, code, data)
  return next ? { ...next, controlsHidden: true } : saved
}
