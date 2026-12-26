import { useEffect, useRef, useState } from 'react'
import { filterGroups, groupPrintings, uniqueValues } from '../lib/cards.js'
import CardTile from './CardTile.jsx'
import Select from './Select.jsx'

// Opens in the space below a board, so it never covers the cards on stream.
export default function CardPicker({ title, cards, onPick, onClose }) {
  const searchBox = useRef(null)
  const [search, setSearch] = useState('')
  const [expansion, setExpansion] = useState('')
  const [type, setType] = useState('')
  const shown = filterGroups(groupPrintings(cards), { search, expansion, type })

  useEffect(() => searchBox.current.focus(), [])

  return (
    <section
      className="picker" aria-label={title}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <div className="picker-bar">
        <h2>{title}</h2>
        <label className="field field-search">
          <span>Search</span>
          <input ref={searchBox} type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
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
          {shown.map((group) => (
            <li key={`${group.id} ${group.match.id}`}><CardTile group={group} onPick={onPick} /></li>
          ))}
        </ul>
      )}
    </section>
  )
}
