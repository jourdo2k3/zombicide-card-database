import { useCallback, useEffect, useState } from 'react'
import { restoreBoard } from './board.js'
import { GAME_NAMES } from './cardData.js'

// The site's first name. Changing this would lose everyone's saved boards.
const PREFIX = 'survivor-kit:board:'

function read(boardId) {
  try {
    return restoreBoard(JSON.parse(localStorage.getItem(PREFIX + boardId)), GAME_NAMES)
  } catch {
    return restoreBoard(null, GAME_NAMES)
  }
}

export function useBoard(boardId) {
  const [board, setBoard] = useState(() => read(boardId))
  const [saveFailed, setSaveFailed] = useState(false)

  // Keeps two tabs of the same browser on the same board in step.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === PREFIX + boardId || event.key === null) setBoard(read(boardId))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [boardId])

  const change = useCallback(
    (next) => {
      setBoard(next)
      try {
        localStorage.setItem(PREFIX + boardId, JSON.stringify(next))
        setSaveFailed(false)
      } catch {
        setSaveFailed(true)
      }
    },
    [boardId],
  )

  return { board, change, saveFailed }
}

export function savedBoards() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => key.slice(PREFIX.length))
      .sort()
      .map((id) => ({ id, survivor: read(id).survivor }))
  } catch {
    return []
  }
}
