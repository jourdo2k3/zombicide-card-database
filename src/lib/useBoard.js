import { useCallback, useEffect, useState } from 'react'
import { restoreBoard } from './board.js'
import { GAME_NAMES, PARTY_CODE_DATA } from './cardData.js'
import { sortByLastOpened } from './lastOpened.js'
import { restoreParty } from './party.js'
import { applyCode } from './partyCode.js'
import { applySetup } from './setupLink.js'

// The site's first name. Changing this would lose everyone's saved boards.
const PREFIX = 'survivor-kit:board:'
const PARTY_PREFIX = 'survivor-kit:party:'
const OPENED_KEY = 'survivor-kit:opened'

const toBoard = (saved) => restoreBoard(saved, GAME_NAMES)
const toParty = (saved) => restoreParty(saved, GAME_NAMES)

function read(key, restore) {
  try {
    return restore(JSON.parse(localStorage.getItem(key)))
  } catch {
    return restore(null)
  }
}

function write(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

function useSaved(key, restore, load) {
  const [state, setState] = useState(() => load(read(key, restore)))
  const [saveFailed, setSaveFailed] = useState(false)

  // Saves a setup that came from a link, so later changes build on it.
  useEffect(() => {
    const saved = read(key, restore)
    if (state.linkedAt > saved.linkedAt || state.code !== saved.code) {
      setSaveFailed(!write(key, state))
    }
  }, [key, restore, state])

  // Lets the list of saved boards start with the one used last.
  useEffect(() => {
    write(OPENED_KEY, { ...read(OPENED_KEY, (saved) => saved), [key]: Date.now() })
  }, [key])

  // Keeps two tabs of the same browser on the same board in step.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === key || event.key === null) setState(read(key, restore))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, restore])

  const change = useCallback(
    (next) => {
      setState(next)
      setSaveFailed(!write(key, next))
    },
    [key],
  )

  return [state, change, saveFailed]
}

export function useBoard(boardId, setup) {
  const [board, change, saveFailed] = useSaved(
    PREFIX + boardId, toBoard, (saved) => applySetup(saved, setup, toBoard),
  )
  return { board, change, saveFailed }
}

export function useParty(partyId, setup, code) {
  const [party, change, saveFailed] = useSaved(
    PARTY_PREFIX + partyId, toParty,
    (saved) => applyCode(applySetup(saved, setup, toParty), code, PARTY_CODE_DATA),
  )
  return { party, change, saveFailed }
}

function savedIds(prefix) {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length))
  } catch {
    return []
  }
}

// Every party and board saved in this browser, the last one opened first.
export function savedList() {
  const parties = savedIds(PARTY_PREFIX).map((id) => {
    const { members, size } = read(PARTY_PREFIX + id, toParty)
    const names = members.slice(0, size).map((member) => member.survivor).filter(Boolean)
    return { kind: 'party', id, key: PARTY_PREFIX + id, size, names }
  })
  const boards = savedIds(PREFIX).map((id) => {
    const { survivor } = read(PREFIX + id, toBoard)
    return { kind: 'board', id, key: PREFIX + id, size: 1, names: survivor ? [survivor] : [] }
  })
  return sortByLastOpened([...parties, ...boards], read(OPENED_KEY, (saved) => saved))
}

// Saves an empty party with the chosen number of Survivors, ready to open.
export const startParty = (partyId, size) => write(PARTY_PREFIX + partyId, toParty({ size }))

// Deletes a party or board from this browser. `key` comes from savedList.
export function deleteSaved(key) {
  try {
    localStorage.removeItem(key)
    const { [key]: _, ...opened } = read(OPENED_KEY, (saved) => saved) ?? {}
    write(OPENED_KEY, opened)
  } catch {
    // Storage is blocked, so the board stays in the list.
  }
}
