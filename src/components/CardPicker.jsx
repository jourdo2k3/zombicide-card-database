import { useEffect, useRef, useState } from 'react'
import { filterCards, uniqueValues } from '../lib/cards.js'
import CardFace from './CardFace.jsx'
import Select from './Select.jsx'

export default function CardPicker({ title, cards, onPick, onClose }) {
  const dialog = useRef(null)
  const [search, setSearch] = useState('')
  const [expansion, setExpansion] = useState('')
  const [type, setType] = useState('')
  const shown = filterCards(cards, { search, expansion, type })

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog} className="picker" aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="picker-bar">
        <h2>{title}</h2>
        <label className="field field-search">
          <span>Search</span>
          <input type="search" autoFocus value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <Select
          label="Expansion" anyLabel="All expansions" value={expansion} onChange={setExpansion}
          options={uniqueValues(cards, (card) => card.expansion)}
        />
        <Select
          label="Type" anyLabel="All types" value={type} onChange={setType}
          options={uniqueValues(cards, (card) => card.types)}
        />
        <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
      </div>
      {shown.length === 0 ? (
        <p className="empty">No cards match. Try a shorter search.</p>
      ) : (
        <ul className="card-grid picker-grid">
          {shown.map((card) => (
            <li key={card.id}>
              <CardFace card={card} showSource />
              <button
                type="button" className="cover" onClick={() => onPick(card.id)}
                aria-label={`${card.name}, ${card.expansion}, ${card.deck}`}
              />
            </li>
          ))}
        </ul>
      )}
    </dialog>
  )
}
