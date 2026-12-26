import { useState } from 'react'
import CardFace from '../components/CardFace.jsx'
import CardPicker from '../components/CardPicker.jsx'
import Select from '../components/Select.jsx'
import { getGame, hasHoard, slotIds } from '../data/games.js'
import {
  addInPlay, clearLayout, currentLayout, emptySlot, moveCard, placeCard, removeInPlay,
} from '../lib/board.js'
import { CARDS, CARDS_BY_ID, GAME_NAMES } from '../lib/cardData.js'
import { useBoard } from '../lib/useBoard.js'

// Stands in for a saved card that is no longer in the card list.
const missingCard = {
  name: 'Card not found', types: ['Not in the card list'], profiles: [], text: '', image: null,
}
const findCard = (id) => CARDS_BY_ID.get(id) ?? missingCard

function Slot({ label, cardId, editing, selected, moving, onClick, onReplace, onRemove }) {
  const card = cardId && findCard(cardId)
  const action = moving ? `Move to ${label}` : card ? `${card.name} in ${label}` : `Add a card to ${label}`
  return (
    <div className="slot" data-filled={Boolean(card)} data-selected={selected} data-target={moving}>
      {card ? <CardFace card={card} /> : (
        <span className="slot-empty">{editing ? (moving ? 'Move here' : 'Add card') : ''}</span>
      )}
      {editing && !selected && (
        <button type="button" className="cover" aria-label={action} onClick={onClick} />
      )}
      {editing && selected && (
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

export default function BoardPage({ boardId }) {
  const { board, change, saveFailed } = useBoard(boardId)
  const [selected, setSelected] = useState(null)
  // What the picker will fill: { slotId } or { inPlay: true }.
  const [picking, setPicking] = useState(null)
  const [confirmingClear, setConfirmingClear] = useState(false)

  const editing = !board.controlsHidden
  const game = getGame(board.game)
  const layout = currentLayout(board)
  const groups = game.groups.map((group) => ({
    ...group, ids: slotIds(group, { hoard: board.hoard, filled: layout.slots }),
  }))
  const hoardCardsLeft = !board.hoard
    && groups.some((group) => group.ids.length > group.slots)
  const goesInPlay = (card) => card.types.some((type) => game.inPlay.types.includes(type))
  const gameCards = CARDS.filter((card) => card.game === board.game)

  const setHidden = (controlsHidden) => {
    setSelected(null)
    setConfirmingClear(false)
    change({ ...board, controlsHidden })
  }

  const clickSlot = (slotId) => {
    if (selected === slotId) setSelected(null)
    else if (selected) {
      change(moveCard(board, selected, slotId))
      setSelected(null)
    } else if (layout.slots[slotId]) setSelected(slotId)
    else setPicking({ slotId })
  }

  const pick = (cardId) => {
    change(picking.inPlay ? addInPlay(board, cardId) : placeCard(board, picking.slotId, cardId))
    setPicking(null)
    setSelected(null)
  }

  return (
    <div className="board" data-editing={editing} onClick={editing ? undefined : () => setHidden(false)}>
      {editing ? (
        <div className="controls">
          <label className="field">
            <span>Survivor</span>
            <input
              value={board.survivor}
              onChange={(event) => change({ ...board, survivor: event.target.value })}
            />
          </label>
          <Select
            label="Game" value={board.game} options={GAME_NAMES}
            onChange={(name) => {
              setSelected(null)
              change({ ...board, game: name })
            }}
          />
          {hasHoard(game) && (
            <label className="check">
              <input
                type="checkbox" checked={board.hoard}
                onChange={(event) => change({ ...board, hoard: event.target.checked })}
              />
              Hoard
            </label>
          )}
          <button type="button" className="button button-quiet" onClick={() => setPicking({ inPlay: true })}>
            Add to {game.inPlay.label.toLowerCase()}
          </button>
          <button
            type="button" className="button button-quiet"
            onBlur={() => setConfirmingClear(false)}
            onClick={() => {
              if (confirmingClear) change(clearLayout(board))
              setSelected(null)
              setConfirmingClear(!confirmingClear)
            }}
          >
            {confirmingClear ? 'Remove every card?' : 'Clear board'}
          </button>
          <button
            type="button" className="button" title="Click the board to bring them back"
            onClick={() => setHidden(true)}
          >
            Hide controls
          </button>
          {hoardCardsLeft && (
            <p className="warning" role="status">
              Hoard is off. Its extra slots go away once you move or remove their cards.
            </p>
          )}
          {saveFailed && (
            <p className="warning" role="alert">
              This browser is blocking storage, so the board will be lost on refresh.
            </p>
          )}
        </div>
      ) : (
        <button type="button" className="show-controls" onClick={() => setHidden(false)}>
          Show controls
        </button>
      )}

      <div className="strip">
        {board.survivor && <h1 className="nameplate">{board.survivor}</h1>}
        <div className="groups">
          {groups.map((group) => (
            <section key={group.label} className="group"
              style={{ '--slots': group.ids.length, '--columns': Math.min(group.ids.length, 3) }}>
              <h2>{group.label}</h2>
              <div className="slots">
                {group.ids.map((slotId, i) => (
                  <Slot
                    key={slotId}
                    label={`${group.label.toLowerCase()} slot${group.ids.length > 1 ? ` ${i + 1}` : ''}`}
                    cardId={layout.slots[slotId]}
                    editing={editing}
                    selected={selected === slotId}
                    moving={selected !== null && selected !== slotId}
                    onClick={() => clickSlot(slotId)}
                    onReplace={() => setPicking({ slotId })}
                    onRemove={() => {
                      change(emptySlot(board, slotId))
                      setSelected(null)
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
        {layout.inPlay.length > 0 && (
          <section className="in-play">
            <h2>{game.inPlay.label}</h2>
            <ul>
              {layout.inPlay.map((cardId, i) => {
                const card = findCard(cardId)
                return (
                  <li key={`${cardId}-${i}`}>
                    <strong>{card.name}</strong>
                    {card.text && <span>{card.text}</span>}
                    {editing && (
                      <button
                        type="button" className="button" aria-label={`Remove ${card.name}`}
                        onClick={() => change(removeInPlay(board, i))}
                      >
                        Remove
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>

      {picking && (
        <CardPicker
          title={picking.inPlay ? `Add to ${game.inPlay.label.toLowerCase()}` : 'Choose a card'}
          cards={gameCards.filter((card) => goesInPlay(card) === Boolean(picking.inPlay))}
          onPick={pick}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
