import { fromBase64Url, toBase64Url } from './base64url.js'
import { currentLayout } from './board.js'

// OBS cannot see what a normal browser has saved, so a link for OBS carries the
// whole setup. Each link is stamped with the time it was copied, which lets a
// page tell a newly copied link from one it has already loaded.
//
// Boards use these links. Parties have shorter ones, made in partyCode.js, but
// party links copied before that still load here.

// Leaves out what the page would not show: other games.
const trimBoard = ({ survivor, game, hoard, ...board }) => ({
  survivor, game, hoard, layouts: { [game]: currentLayout({ game, ...board }) },
})

export function encodeSetup(state) {
  return toBase64Url(new TextEncoder().encode(JSON.stringify(
    { ...trimBoard(state), linkedAt: state.linkedAt },
  )))
}

// Returns null for a missing or damaged setup.
export function decodeSetup(value) {
  try {
    return value ? JSON.parse(new TextDecoder().decode(fromBase64Url(value))) : null
  } catch {
    return null
  }
}

export const stampLink = (state) => ({
  ...state, linkedAt: Math.max(Date.now(), state.linkedAt + 1),
})

// A link wins only if it is newer than the last one copied or loaded here.
// So changes made in OBS survive a refresh or restart with the same link.
export function applySetup(saved, setup, restore) {
  const linked = decodeSetup(setup)
  if (!linked) return saved
  const next = restore(linked)
  return next.linkedAt > saved.linkedAt ? { ...next, controlsHidden: true } : saved
}
