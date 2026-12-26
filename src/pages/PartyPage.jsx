import { useLayoutEffect, useRef, useState } from 'react'
import CardPicker from '../components/CardPicker.jsx'
import CopyLink from '../components/CopyLink.jsx'
import DraggedCard from '../components/DraggedCard.jsx'
import Select from '../components/Select.jsx'
import Slot from '../components/Slot.jsx'
import { FULL_INVENTORIES, getGame, hasHoard, slotIcon, slotIds } from '../data/games.js'
import { addInPlay, currentLayout, emptySlot, placeCard, removeInPlay } from '../lib/board.js'
import { CARDS, findCard, GAME_NAMES } from '../lib/cardData.js'
import { clearParty, MAX_SURVIVORS, moveInParty, setGame, setMember } from '../lib/party.js'
import { cropAreas, fitParty, SIZES } from '../lib/partyLayout.js'
import { encodeParty, MAX_CHAT_LINK } from '../lib/partyCode.js'
import { fullAddress, partyHash } from '../lib/routes.js'
import { useParty } from '../lib/useBoard.js'
import { useCardDrag } from '../lib/useCardDrag.js'

const SIZE_OPTIONS = Array.from({ length: MAX_SURVIVORS }, (_, i) => String(i + 1))
const SIZE_VARIABLES = Object.fromEntries(
  Object.entries(SIZES).map(([name, size]) => [`--${name}`, `calc(var(--card) * ${size})`]),
)

// The page below the boards belongs to the controls and the card list. This much
// is always kept free for them, so opening the list never moves the boards.
const EDGE = 8
const panelHeight = (pageHeight) => Math.min(360, pageHeight * 0.4)

// Slots are named "0 hand-1" on the page: the Survivor, then the slot.
const toSlotName = (member, slotId) => `${member} ${slotId}`
const fromSlotName = (name) => {
  const [member, slotId] = name.split(' ')
  return { member: Number(member), slotId }
}

function useSize() {
  const ref = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const measure = () => setSize({ width: ref.current.clientWidth, height: ref.current.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, size]
}

export default function PartyPage({ partyId, setup, code }) {
  const { party, change, saveFailed } = useParty(partyId, setup, code)
  const [page, pageSize] = useSize()
  // The card being moved, as { member, slotId }.
  const [selected, setSelected] = useState(null)
  // What the picker will fill: { member, slotId } or { member, inPlay: true }.
  const [picking, setPicking] = useState(null)
  const [confirmingClear, setConfirmingClear] = useState(false)

  const editing = !party.controlsHidden
  const game = getGame(party.game)
  const goesInPlay = (card) => card.types.some((type) => game.inPlay.types.includes(type))
  const members = party.members.slice(0, party.size).map((board, index) => {
    const layout = currentLayout(board)
    return {
      board,
      index,
      layout,
      name: board.survivor || `Survivor ${index + 1}`,
      groups: game.groups.map((group) => ({
        ...group, ids: slotIds(group, { hoard: board.hoard, filled: layout.slots }),
      })),
    }
  })

  const fit = fitParty({
    width: pageSize.width - 2 * EDGE,
    height: pageSize.height - 2 * EDGE - panelHeight(pageSize.height),
    count: party.size,
    inventories: FULL_INVENTORIES,
  })
  const belowBoards = Math.floor(pageSize.height - fit.height - 2 * EDGE)

  const areas = party.cropLines ? cropAreas(fit, EDGE) : []

  // Every copy is a new link, so OBS always loads it.
  const makeLink = () => fullAddress(`${partyHash(partyId)}?code=${encodeParty(party, getGame)}`)
  const tooLongForChat = editing && makeLink().length > MAX_CHAT_LINK

  const updateMember = (index, board) => change(setMember(party, index, board))
  const isSelected = (member, slotId) => selected?.member === member && selected.slotId === slotId

  const cardAt = ({ member, slotId }) =>
    findCard(currentLayout(party.members[member]).slots[slotId])

  const dragging = useCardDrag({
    onStart: () => {
      setSelected(null)
      setPicking(null)
    },
    onDrop: (from, to) => change(moveInParty(party, fromSlotName(from), fromSlotName(to))),
  })

  const setHidden = (controlsHidden) => {
    setSelected(null)
    setConfirmingClear(false)
    change({ ...party, controlsHidden })
  }

  const clickSlot = (member, slotId) => {
    setPicking(null)
    if (isSelected(member, slotId)) setSelected(null)
    else if (selected) {
      change(moveInParty(party, selected, { member, slotId }))
      setSelected(null)
    } else if (currentLayout(party.members[member]).slots[slotId]) setSelected({ member, slotId })
    else setPicking({ member, slotId })
  }

  const pick = (cardId) => {
    const board = party.members[picking.member]
    updateMember(
      picking.member,
      picking.inPlay ? addInPlay(board, cardId) : placeCard(board, picking.slotId, cardId),
    )
    setPicking(null)
    setSelected(null)
  }

  const renderGroup = (group, { board, index, layout, name }) => (
    <section key={group.label} aria-label={group.label}>
      <div className="party-slots">
        {group.ids.map((slotId, i) => (
          <Slot
            key={slotId}
            id={toSlotName(index, slotId)}
            dragging={dragging}
            label={`${name}'s ${group.label.toLowerCase()} slot${group.ids.length > 1 ? ` ${i + 1}` : ''}`}
            icon={slotIcon(group, i)}
            cardId={layout.slots[slotId]}
            editing={editing}
            clean
            selected={isSelected(index, slotId)
              || (picking?.member === index && picking.slotId === slotId)}
            moving={selected !== null && !isSelected(index, slotId)}
            onClick={() => clickSlot(index, slotId)}
          />
        ))}
      </div>
    </section>
  )

  return (
    <div
      className="party" ref={page} style={{ padding: EDGE, gap: EDGE }}
      onClick={editing ? undefined : () => setHidden(false)}
    >
      {!editing && (
        <button type="button" className="show-controls" onClick={() => setHidden(false)}>
          Show controls
        </button>
      )}

      <div
        className="party-grid"
        style={{
          ...SIZE_VARIABLES,
          '--card': `${fit.cardWidth}px`,
          gridTemplateColumns: `repeat(${fit.columns}, ${fit.memberWidth}px)`,
          gridAutoRows: `${fit.memberHeight}px`,
        }}
      >
        {members.map((member) => {
          const { board, groups, index, layout, name } = member
          return (
            <article key={index} className="party-member" aria-label={name}>
              {board.survivor && (
                <h2 className="party-name" style={{ '--length': board.survivor.length }}>
                  <span>{board.survivor}</span>
                </h2>
              )}
              <div className="party-row">{groups.map((group) => renderGroup(group, member))}</div>
              {layout.inPlay.length > 0 && (
                <ul className="party-strip" aria-label={game.inPlay.label}>
                  {layout.inPlay.map((cardId, i) => (
                    <li key={`${cardId}-${i}`}><span>{findCard(cardId).name}</span></li>
                  ))}
                </ul>
              )}
            </article>
          )
        })}
      </div>

      {areas.map((area, i) => (
        <div key={i} className="crop-line" style={area} aria-hidden="true" />
      ))}

      {editing && !picking && (
        <div className="party-panel">
          <div className="controls">
            <Select
              label="Survivors" value={String(party.size)} options={SIZE_OPTIONS}
              onChange={(size) => {
                setSelected(null)
                change({ ...party, size: Number(size) })
              }}
            />
            <Select
              label="Game" value={party.game} options={GAME_NAMES}
              onChange={(name) => {
                setSelected(null)
                change(setGame(party, name))
              }}
            />
            <button
              type="button" className="button button-quiet"
              onBlur={() => setConfirmingClear(false)}
              onClick={() => {
                if (confirmingClear) change(clearParty(party))
                setSelected(null)
                setConfirmingClear(!confirmingClear)
              }}
            >
              {confirmingClear ? "Remove everyone's cards?" : 'Clear all cards'}
            </button>
            <label className="check">
              <input
                type="checkbox" checked={party.cropLines}
                onChange={(event) => change({ ...party, cropLines: event.target.checked })}
              />
              Crop lines
            </label>
            <CopyLink state={party} prepare={() => ({ link: makeLink(), state: party })} />
            <button
              type="button" className="button" title="Click the page to bring them back"
              onClick={() => setHidden(true)}
            >
              Hide controls
            </button>
          </div>

          <div className="party-status">
            <p role="status">
              {selected
                ? `${cardAt(selected).name}: click any slot to move it there, even another Survivor's.`
                : 'Click an empty slot to add a card. Drag a card to move or swap it, even between Survivors, or click it to replace or remove it.'}
            </p>
            {selected && (
              <>
                <button type="button" className="button" onClick={() => setPicking(selected)}>Replace</button>
                <button
                  type="button" className="button"
                  onClick={() => {
                    const { member, slotId } = selected
                    updateMember(member, emptySlot(party.members[member], slotId))
                    setSelected(null)
                  }}
                >
                  Remove
                </button>
                <button type="button" className="button button-quiet" onClick={() => setSelected(null)}>
                  Cancel
                </button>
              </>
            )}
          </div>

          <ul className="party-members" style={{ '--columns': Math.min(fit.columns, 3) }}>
            {members.map(({ board, index, layout, name }) => (
              <li key={index}>
                <input
                  aria-label={`Name of Survivor ${index + 1}`} placeholder={`Survivor ${index + 1}`}
                  value={board.survivor}
                  onChange={(event) => updateMember(index, { ...board, survivor: event.target.value })}
                />
                {hasHoard(game) && (
                  <label className="check">
                    <input
                      type="checkbox" checked={board.hoard}
                      onChange={(event) => updateMember(index, { ...board, hoard: event.target.checked })}
                    />
                    Hoard
                  </label>
                )}
                <button
                  type="button" className="button button-quiet"
                  aria-label={`Add to ${name}'s ${game.inPlay.label.toLowerCase()}`}
                  onClick={() => {
                    setSelected(null)
                    setPicking({ member: index, inPlay: true })
                  }}
                >
                  + {game.inPlay.label}
                </button>
                {layout.inPlay.map((cardId, i) => {
                  const card = findCard(cardId)
                  return (
                    <button
                      key={`${cardId}-${i}`} type="button" className="tag" title={card.text}
                      aria-label={`Remove ${card.name} from ${name}`}
                      onClick={() => updateMember(index, removeInPlay(board, i))}
                    >
                      {card.name} ×
                    </button>
                  )
                })}
                {areas[index] && (
                  <p className="crop-numbers">
                    Crop to this board: left {areas[index].left}, top {areas[index].top},
                    right {pageSize.width - areas[index].left - areas[index].width},
                    bottom {pageSize.height - areas[index].top - areas[index].height}
                  </p>
                )}
              </li>
            ))}
          </ul>

          <p className="party-crop">
            To keep everything below the boards off your stream, crop {belowBoards} pixels off the
            bottom of an OBS source that is {pageSize.width} × {pageSize.height}.
          </p>
          {tooLongForChat && (
            <p className="party-crop warning" role="status">
              The OBS link is too long to paste in Twitch chat. Shorter names make it shorter. It
              still works if you paste it into OBS yourself.
            </p>
          )}
          {saveFailed && (
            <p className="warning" role="alert">
              This browser is blocking storage, so the party will be lost on refresh.
            </p>
          )}
        </div>
      )}

      {dragging.drag && (
        <DraggedCard {...dragging} card={cardAt(fromSlotName(dragging.drag.from))} />
      )}

      {picking && (
        <CardPicker
          key={`${picking.member} ${picking.slotId ?? 'in play'}`}
          title={`${members[picking.member].name}: ${picking.inPlay ? game.inPlay.label.toLowerCase() : 'choose a card'}`}
          cards={CARDS.filter((card) =>
            card.game === party.game && goesInPlay(card) === Boolean(picking.inPlay))}
          onPick={pick}
          onClose={() => {
            setPicking(null)
            setSelected(null)
          }}
        />
      )}
    </div>
  )
}
