import { useState } from 'react'
import BoardFooter from '../components/BoardFooter.jsx'
import CardPicker from '../components/CardPicker.jsx'
import CopyLink from '../components/CopyLink.jsx'
import DraggedCard from '../components/DraggedCard.jsx'
import Select from '../components/Select.jsx'
import Slot from '../components/Slot.jsx'
import { FULL_INVENTORIES, getGame, hasHoard, slotIcon, slotIds } from '../data/games.js'
import {
  addInPlay, clearLayout, countInPlay, currentLayout, emptySlot, moveCard, placeCard, removeInPlay,
} from '../lib/board.js'
import { CARDS, findCard, GAME_NAMES } from '../lib/cardData.js'
import { boardHash, fullAddress } from '../lib/routes.js'
import { encodeSetup, stampLink } from '../lib/setupLink.js'
import { useBoard } from '../lib/useBoard.js'
import { useCardDrag } from '../lib/useCardDrag.js'

// The card width that fits the fullest inventory of every game in one row, so
// switching Hoard or the game never resizes the cards.
const CARD_WIDTH = `min(${FULL_INVENTORIES.map((counts) => {
  const slots = counts.reduce((total, count) => total + count, 0)
  return `(100% - ${slots - counts.length} * var(--gap) - ${counts.length - 1} * var(--group-gap)) / ${slots}`
}).join(', ')})`

export default function BoardPage({ boardId, setup }) {
  const { board, change, saveFailed } = useBoard(boardId, setup)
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

  const dragging = useCardDrag({
    onStart: () => {
      setSelected(null)
      setPicking(null)
    },
    onDrop: (from, to) => change(moveCard(board, from, to)),
  })

  const setHidden = (controlsHidden) => {
    setSelected(null)
    setConfirmingClear(false)
    change({ ...board, controlsHidden })
  }

  const clickSlot = (slotId) => {
    setPicking(null)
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
    <div className="board" data-picking={picking !== null} onClick={editing ? undefined : () => setHidden(false)}>
      {!editing && (
        <button type="button" className="show-controls" onClick={() => setHidden(false)}>
          Show controls
        </button>
      )}

      <div className="strip">
        {/* An empty name keeps its space, so the cards stay where they are. */}
        <h1 className="nameplate survivor-name" data-empty={!board.survivor}>{board.survivor || '\u00a0'}</h1>
        <div className="groups" style={{ '--card': CARD_WIDTH }}>
          {groups.map((group) => (
            <section key={group.label} className="group" aria-label={group.label}
              style={{ '--slots': group.ids.length, '--columns': Math.min(group.ids.length, 3) }}>
              <div className="slots">
                {group.ids.map((slotId, i) => (
                  <Slot
                    key={slotId}
                    id={slotId}
                    dragging={dragging}
                    label={`${group.label.toLowerCase()} slot${group.ids.length > 1 ? ` ${i + 1}` : ''}`}
                    icon={slotIcon(group, i)}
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
              {countInPlay(layout.inPlay).map(({ cardId, count, last }) => {
                const card = findCard(cardId)
                return (
                  <li key={cardId} className="in-play-tag" data-type={card.types[0]}>
                    <strong>{card.name}{count > 1 && ` ×${count}`}</strong>
                    {card.text && <span>{card.text}</span>}
                    {editing && (
                      <button
                        type="button" className="button" aria-label={`Remove ${count > 1 ? 'one ' : ''}${card.name}`}
                        onClick={() => change(removeInPlay(board, last))}
                      >
                        {count > 1 ? 'Remove one' : 'Remove'}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>

      {editing && !picking && (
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
          <CopyLink
            state={board}
            prepare={() => {
              const stamped = stampLink(board)
              change(stamped)
              return { link: fullAddress(`${boardHash(boardId)}?setup=${encodeSetup(stamped)}`), state: stamped }
            }}
          />
          <button
            type="button" className="button" title="Click the board to bring them back"
            onClick={() => setHidden(true)}
          >
            Hide controls
          </button>
          <p className="hint">
            Click an empty slot to add a card. Drag a card to move or swap it, or click it to
            replace or remove it.
          </p>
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
      )}
      {editing && !picking && <BoardFooter page="board" />}

      {dragging.drag && (
        <DraggedCard {...dragging} card={findCard(layout.slots[dragging.drag.from])} />
      )}

      {picking && (
        <CardPicker
          key={picking.slotId ?? 'in play'}
          title={picking.inPlay ? `Add to ${game.inPlay.label.toLowerCase()}` : 'Choose a card'}
          cards={gameCards.filter((card) => goesInPlay(card) === Boolean(picking.inPlay))}
          onPick={pick}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
