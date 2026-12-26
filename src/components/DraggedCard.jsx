import CardFace from './CardFace.jsx'

export default function DraggedCard({ drag, ghost, card }) {
  const { left, top, width } = drag
  return (
    <div ref={ghost} className="dragged-card" style={{ left, top, width }} aria-hidden="true">
      <CardFace card={card} />
    </div>
  )
}
