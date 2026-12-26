import { useEffect, useRef, useState } from 'react'

const START_DISTANCE = 6 // pixels, so a slightly shaky click is still a click

const slotAt = (x, y) =>
  document.elementFromPoint(x, y)?.closest('[data-slot]')?.dataset.slot ?? null

// Lets cards be dragged between elements with a data-slot attribute. Uses plain
// pointer events, because OBS may not pass on the browser's own drag and drop.
export function useCardDrag({ onStart, onDrop }) {
  // The card on the move: { from, over, width, left, top }.
  const [drag, setDrag] = useState(null)
  const ghost = useRef(null)
  const stop = useRef(null)
  const skipClick = useRef(false)

  useEffect(() => () => stop.current?.(), [])

  const start = (event) => {
    skipClick.current = false
    if (event.button !== 0 || stop.current) return
    const { clientX: startX, clientY: startY, pointerId } = event
    const slot = event.currentTarget.closest('[data-slot]')
    const from = slot.dataset.slot
    const { left, top, width } = slot.getBoundingClientRect()
    let moving = false

    const move = (moved) => {
      if (moved.pointerId !== pointerId) return
      const x = moved.clientX - startX
      const y = moved.clientY - startY
      if (!moving) {
        if (Math.hypot(x, y) < START_DISTANCE) return
        moving = true
        skipClick.current = true
        onStart()
      }
      const over = slotAt(moved.clientX, moved.clientY)
      setDrag((old) => (old?.over === over ? old : { from, over, width, left, top }))
      if (ghost.current) ghost.current.style.transform = `translate(${x}px, ${y}px)`
    }
    const end = (ended) => {
      if (ended.pointerId !== pointerId) return
      stop.current()
      const to = slotAt(ended.clientX, ended.clientY)
      if (moving && ended.type === 'pointerup' && to && to !== from) onDrop(from, to)
    }
    const cancel = (event) => event.key === 'Escape' && stop.current()

    const listeners = { pointermove: move, pointerup: end, pointercancel: end, keydown: cancel }
    for (const [type, listener] of Object.entries(listeners)) window.addEventListener(type, listener)
    stop.current = () => {
      for (const [type, listener] of Object.entries(listeners)) window.removeEventListener(type, listener)
      stop.current = null
      setDrag(null)
    }
    // Keeps the drag going if the pointer leaves the page.
    event.currentTarget.setPointerCapture(pointerId)
  }

  // Letting go of a card also counts as a click on it, which must not select it.
  const guardClick = (onClick) => () => {
    if (skipClick.current) skipClick.current = false
    else onClick()
  }

  return { drag, ghost, start, guardClick }
}
