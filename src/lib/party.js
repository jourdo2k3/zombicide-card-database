import { clearLayout, currentLayout, emptySlot, newBoard, placeCard, restoreBoard } from './board.js'

// A party is up to six boards that share one page and one game. Every function
// returns a new party.

export const MAX_SURVIVORS = 6
export const SIZE_OPTIONS = Array.from({ length: MAX_SURVIVORS }, (_, i) => String(i + 1))
export const USUAL_SURVIVORS = 4

const isSize = (value) => Number.isInteger(value) && value >= 1 && value <= MAX_SURVIVORS

// Accepts whatever was saved and returns a party that is safe to show. All six
// members always exist, so showing fewer Survivors loses nothing.
export function restoreParty(saved, gameNames) {
  const { game, controlsHidden, linkedAt } = restoreBoard(saved, gameNames)
  const members = Array.isArray(saved?.members) ? saved.members : []
  return {
    game,
    controlsHidden,
    linkedAt,
    // The last code loaded from the page's address; see partyCode.js.
    code: typeof saved?.code === 'string' ? saved.code : '',
    // Outlines around the boards, to line up crops in OBS.
    // Off in a new party. Parties saved before there was a choice had them on.
    cropLines: Boolean(saved?.cropLines ?? saved?.members),
    size: isSize(saved?.size) ? saved.size : USUAL_SURVIVORS,
    members: Array.from({ length: MAX_SURVIVORS }, (_, i) => ({
      ...(members[i] ? restoreBoard(members[i], gameNames) : newBoard(game)), game,
    })),
  }
}

export const setGame = (party, game) => ({
  ...party, game, members: party.members.map((member) => ({ ...member, game })),
})

export const setMember = (party, index, member) => ({
  ...party, members: party.members.map((old, i) => (i === index ? member : old)),
})

export const clearParty = (party) => ({ ...party, members: party.members.map(clearLayout) })

// Moves a card between any two slots in the party, given as { member, slotId }.
// If the second slot is taken, the two cards trade places.
export function moveInParty(party, from, to) {
  const cardAt = ({ member, slotId }) => currentLayout(party.members[member]).slots[slotId]
  const moving = cardAt(from)
  const displaced = cardAt(to)
  if (!moving) return party
  const set = (state, { member, slotId }, card) => {
    const board = state.members[member]
    return setMember(state, member, card ? placeCard(board, slotId, card) : emptySlot(board, slotId))
  }
  return set(set(party, from, displaced), to, moving)
}
