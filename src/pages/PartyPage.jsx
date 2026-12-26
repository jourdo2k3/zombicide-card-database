import { useLayoutEffect, useRef, useState } from 'react'
import CardPicker from '../components/CardPicker.jsx'
import CopyLink from '../components/CopyLink.jsx'
import Select from '../components/Select.jsx'
import Slot from '../components/Slot.jsx'
import { getGame, hasHoard, slotIds } from '../data/games.js'
import { addInPlay, currentLayout, emptySlot, placeCard, removeInPlay } from '../lib/board.js'
import { CARDS, findCard, GAME_NAMES } from '../lib/cardData.js'
import { clearParty, MAX_SURVIVORS, moveInParty, setGame, setMember } from '../lib/party.js'
import { fitParty, SIZES } from '../lib/partyLayout.js'
import { partyHash } from '../lib/routes.js'
import { useParty } from '../lib/useBoard.js'

const SIZE_OPTIONS = Array.from({ length: MAX_SURVIVORS }, (_, i) => String(i + 1))
const SIZE_VARIABLES = Object.fromEntries(
  Object.entries(SIZES).map(([name, size]) => [`--${name}`, `calc(var(--card) * ${size})`]),
)

function useSize() {
  const ref = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0, pageHeight: 0 })
  useLayoutEffect(() => {
    const measure = () => setSize({
      width: ref.current.clientWidth,
      height: ref.current.clientHeight,
      pageHeight: window.innerHeight,
    })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, size]
}

export default function PartyPage({ partyId, setup }) {
  const { party, change, saveFailed } = useParty(partyId, setup)
  const [stage, stageSize] = useSize()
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

  // Backpack starts the second row when a Survivor's cards are stacked.
  const breakAt = game.groups.findIndex((group) => group.id !== game.groups[0].id)
  const fit = fitParty({
    ...stageSize,
    members: members.map(({ groups }) => groups.map((group) => group.ids.length)),
    breakAt,
    hasStrip: members.some(({ layout }) => layout.inPlay.length > 0),
  })

  const updateMember = (index, board) => change(setMember(party, index, board))
  const isSelected = (member, slotId) => selected?.member === member && selected.slotId === slotId

  const setHidden = (controlsHidden) => {
    setSelected(null)
    setConfirmingClear(false)
    change({ ...party, controlsHidden })
  }

  const clickSlot = (member, slotId) => {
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
    <section key={group.label} className="party-group">
      <h3>{group.label}</h3>
      <div className="party-slots">
        {group.ids.map((slotId, i) => (
          <Slot
            key={slotId}
            label={`${name}'s ${group.label.toLowerCase()} slot${group.ids.length > 1 ? ` ${i + 1}` : ''}`}
            cardId={layout.slots[slotId]}
            editing={editing}
            selected={isSelected(index, slotId)}
            moving={selected !== null && !isSelected(index, slotId)}
            onClick={() => clickSlot(index, slotId)}
            onReplace={() => setPicking({ member: index, slotId })}
            onRemove={() => {
              updateMember(index, emptySlot(board, slotId))
              setSelected(null)
            }}
          />
        ))}
      </div>
    </section>
  )

  return (
    <div
      className="party" data-editing={editing}
      onClick={editing ? undefined : () => setHidden(false)}
    >
      {editing ? (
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
          <CopyLink hash={partyHash(partyId)} state={party} onStamp={change} />
          <button
            type="button" className="button" title="Click the page to bring them back"
            onClick={() => setHidden(true)}
          >
            Hide controls
          </button>
          {selected && (
            <p className="hint" role="status">Click any slot to move the card there, even another Survivor's.</p>
          )}
          {saveFailed && (
            <p className="warning" role="alert">
              This browser is blocking storage, so the party will be lost on refresh.
            </p>
          )}
        </div>
      ) : (
        <button type="button" className="show-controls" onClick={() => setHidden(false)}>
          Show controls
        </button>
      )}

      <div className="party-stage" ref={stage}>
        <div
          className="party-grid"
          style={{
            ...SIZE_VARIABLES,
            '--card': `${fit.cardWidth}px`,
            gridTemplateColumns: `repeat(${fit.columns}, max-content)`,
          }}
        >
          {members.map((member) => {
            const { board, groups, index, layout, name } = member
            const rows = fit.stacked ? [groups.slice(0, breakAt), groups.slice(breakAt)] : [groups]
            return (
              <article key={index} className="party-member" aria-label={name}>
                <div className="party-name">
                  {editing ? (
                    <>
                      <input
                        aria-label={`Name of Survivor ${index + 1}`} placeholder={`Survivor ${index + 1}`}
                        value={board.survivor}
                        onChange={(event) => updateMember(index, { ...board, survivor: event.target.value })}
                      />
                      {hasHoard(game) && (
                        <label>
                          <input
                            type="checkbox" checked={board.hoard}
                            onChange={(event) => updateMember(index, { ...board, hoard: event.target.checked })}
                          />
                          Hoard
                        </label>
                      )}
                      <button
                        type="button" onClick={() => setPicking({ member: index, inPlay: true })}
                        aria-label={`Add to ${name}'s ${game.inPlay.label.toLowerCase()}`}
                      >
                        + {game.inPlay.label}
                      </button>
                    </>
                  ) : (
                    board.survivor && <h2>{board.survivor}</h2>
                  )}
                </div>
                {rows.map((row, i) => (
                  <div key={i} className="party-row">{row.map((group) => renderGroup(group, member))}</div>
                ))}
                {layout.inPlay.length > 0 && (
                  <ul className="party-strip" aria-label={game.inPlay.label}>
                    {layout.inPlay.map((cardId, i) => {
                      const card = findCard(cardId)
                      return (
                        <li key={`${cardId}-${i}`} title={card.text}>
                          <span>{card.name}</span>
                          {editing && (
                            <button
                              type="button" aria-label={`Remove ${card.name} from ${name}`}
                              onClick={() => updateMember(index, removeInPlay(board, i))}
                            >
                              ×
                            </button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
      </div>

      {picking && (
        <CardPicker
          title={`${members[picking.member].name}: ${picking.inPlay ? game.inPlay.label.toLowerCase() : 'choose a card'}`}
          cards={CARDS.filter((card) =>
            card.game === party.game && goesInPlay(card) === Boolean(picking.inPlay))}
          onPick={pick}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
