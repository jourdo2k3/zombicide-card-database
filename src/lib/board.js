// Board state and the changes that can be made to it. Every function returns
// a new state, and none of them touch storage or the page.

const emptyLayout = () => ({ slots: {}, inPlay: [] })

export const newBoard = (game) => ({
  survivor: '',
  game,
  controlsHidden: false,
  hoard: false,
  // When the last link for OBS was copied or loaded here; see setupLink.js.
  linkedAt: 0,
  // One layout per game, so switching games and back loses nothing.
  layouts: {},
})

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

// Accepts whatever was in storage and returns a board that is safe to show.
export function restoreBoard(saved, gameNames) {
  const board = newBoard(gameNames[0])
  if (!isObject(saved)) return board
  if (typeof saved.survivor === 'string') board.survivor = saved.survivor
  if (gameNames.includes(saved.game)) board.game = saved.game
  board.controlsHidden = saved.controlsHidden === true
  board.hoard = saved.hoard === true
  if (Number.isFinite(saved.linkedAt)) board.linkedAt = saved.linkedAt
  if (isObject(saved.layouts)) {
    for (const [game, layout] of Object.entries(saved.layouts)) {
      if (!isObject(layout)) continue
      board.layouts[game] = {
        slots: isObject(layout.slots)
          ? Object.fromEntries(
              Object.entries(layout.slots).filter(([, id]) => typeof id === 'string'),
            )
          : {},
        inPlay: Array.isArray(layout.inPlay)
          ? layout.inPlay.filter((id) => typeof id === 'string')
          : [],
      }
    }
  }
  return board
}

export const currentLayout = (board) => board.layouts[board.game] ?? emptyLayout()

const withLayout = (board, layout) => ({
  ...board,
  layouts: { ...board.layouts, [board.game]: layout },
})

export function placeCard(board, slotId, cardId) {
  const layout = currentLayout(board)
  return withLayout(board, { ...layout, slots: { ...layout.slots, [slotId]: cardId } })
}

export function emptySlot(board, slotId) {
  const layout = currentLayout(board)
  const slots = { ...layout.slots }
  delete slots[slotId]
  return withLayout(board, { ...layout, slots })
}

// Moves a card to another slot. If that slot is taken, the two cards trade places.
export function moveCard(board, fromId, toId) {
  const layout = currentLayout(board)
  const moving = layout.slots[fromId]
  if (!moving || fromId === toId) return board
  const displaced = layout.slots[toId]
  const slots = { ...layout.slots, [toId]: moving }
  if (displaced) slots[fromId] = displaced
  else delete slots[fromId]
  return withLayout(board, { ...layout, slots })
}

export function addInPlay(board, cardId) {
  const layout = currentLayout(board)
  return withLayout(board, { ...layout, inPlay: [...layout.inPlay, cardId] })
}

export function removeInPlay(board, index) {
  const layout = currentLayout(board)
  return withLayout(board, { ...layout, inPlay: layout.inPlay.filter((_, i) => i !== index) })
}

// Repeats of a card share one tag. Returns { cardId, count, last } for each
// different card, where `last` is the index to remove to take one away.
export function countInPlay(inPlay) {
  const tags = new Map()
  inPlay.forEach((cardId, last) => {
    tags.set(cardId, { cardId, count: (tags.get(cardId)?.count ?? 0) + 1, last })
  })
  return [...tags.values()]
}

export const clearLayout = (board) => withLayout(board, emptyLayout())
