import { useState } from 'react'
import { isStarter, printingLabel } from '../lib/cards.js'
import CardFace from './CardFace.jsx'

const copies = ({ deck, quantity }) =>
  `${deck} deck: ${quantity} ${quantity === 1 ? 'copy' : 'copies'}`

function Tags({ label, printings, all, shown, onPreview, onChoose }) {
  if (printings.length === 0) return null
  return (
    <div className="tags" data-starter={Boolean(label)}>
      {label && <span className="tags-label">{label}</span>}
      {printings.map((printing) => (
        <button
          key={printing.id} type="button" className="tag" aria-pressed={printing.id === shown.id}
          aria-label={`${printing.expansion}, ${copies(printing)}`}
          onMouseEnter={() => onPreview(printing)}
          onMouseLeave={() => onPreview(null)}
          onClick={() => onChoose(printing)}
        >
          {printingLabel(printing, all)}
        </button>
      ))}
    </div>
  )
}

// One card with a tag for every deck it is in. Pointing at a tag shows that
// printing and its number of copies; clicking keeps it.
export default function CardTile({ group, onPick }) {
  const [chosen, setChosen] = useState(group.match)
  const [previewed, setPreviewed] = useState(null)
  const shown = previewed ?? chosen
  const tagProps = { all: group.printings, shown, onPreview: setPreviewed, onChoose: setChosen }

  return (
    <div className="card-tile">
      <div className="card-spot">
        <CardFace card={shown} lazy />
        {onPick && (
          <button
            type="button" className="cover" onClick={() => onPick(shown.id)}
            aria-label={`${shown.name}, ${shown.expansion}, ${shown.deck}`}
          />
        )}
      </div>
      <Tags {...tagProps} printings={group.printings.filter((card) => !isStarter(card))} />
      <Tags {...tagProps} label="Starter" printings={group.printings.filter(isStarter)} />
      <p className="copies">{shown.expansion}, {copies(shown)}</p>
    </div>
  )
}
