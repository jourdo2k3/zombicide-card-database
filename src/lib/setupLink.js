import { currentLayout } from './board.js'

// OBS cannot see what a normal browser has saved, so a link for OBS carries the
// whole setup. Each link is stamped with the time it was copied, which lets a
// page tell a newly copied link from one it has already loaded.

const toBase64Url = (text) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')

const fromBase64Url = (value) =>
  new TextDecoder().decode(
    Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)),
  )

// Leaves out what the page would not show: other games and hidden Survivors.
const trimBoard = ({ survivor, game, hoard, ...board }) => ({
  survivor, game, hoard, layouts: { [game]: currentLayout({ game, ...board }) },
})

export function encodeSetup(state) {
  const trimmed = state.members
    ? {
        game: state.game,
        size: state.size,
        members: state.members.slice(0, state.size).map(trimBoard),
      }
    : trimBoard(state)
  return toBase64Url(JSON.stringify({ ...trimmed, linkedAt: state.linkedAt }))
}

// Returns null for a missing or damaged setup.
export function decodeSetup(value) {
  try {
    return value ? JSON.parse(fromBase64Url(value)) : null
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
