import { findCard } from '../lib/cardData.js'
import CardFace from './CardFace.jsx'
import SlotIcon from './SlotIcon.jsx'

// "clean" keeps instructions and buttons off the slot, for a page that shows
// them somewhere else.
export default function Slot({
  id, label, icon, cardId, editing, selected, moving, dragging, clean = false,
  onClick, onReplace, onRemove,
}) {
  const card = cardId && findCard(cardId)
  const action = selected ? `Cancel ${label}` : moving ? `Move to ${label}` : card ? `${card.name} in ${label}` : `Add a card to ${label}`
  return (
    <div
      className="slot" data-slot={id} data-dragged={dragging.drag?.from === id}
      data-over={Boolean(dragging.drag) && dragging.drag.over === id && dragging.drag.from !== id}
      data-filled={Boolean(card)} data-selected={selected} data-target={moving && !clean}
    >
      {card ? <CardFace card={card} /> : (
        <span className="slot-empty">{editing && !clean ? (moving ? 'Move here' : 'Add card') : ''}</span>
      )}
      <span className="slot-badge" data-on-text={Boolean(card) && !card.image}><SlotIcon name={icon} /></span>
      {editing && (clean || !selected) && (
        <button
          type="button" className="cover" aria-label={action}
          onPointerDown={card ? dragging.start : undefined} onClick={dragging.guardClick(onClick)}
        />
      )}
      {editing && selected && !clean && (
        <div className="slot-actions">
          <p>Click another slot to move this card.</p>
          <button type="button" className="button" onClick={onReplace}>Replace</button>
          <button type="button" className="button" onClick={onRemove}>Remove</button>
          <button type="button" className="button button-quiet" onClick={onClick}>Cancel</button>
        </div>
      )}
    </div>
  )
}
