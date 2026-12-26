import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Select from '../components/Select.jsx'
import { SIZE_OPTIONS, USUAL_SURVIVORS } from '../lib/party.js'
import { boardHash, partyHash, toBoardId } from '../lib/routes.js'
import { deleteSaved, savedList, startParty } from '../lib/useBoard.js'

function SavedBoard({ item, latest, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const deleteButton = useRef(null)
  const toHash = item.kind === 'party' ? partyHash : boardHash
  const names = item.names.join(', ').toUpperCase()

  if (confirming) {
    const cancel = () => {
      // Shows the X again first, so it can take the focus back.
      flushSync(() => setConfirming(false))
      deleteButton.current.focus()
    }
    return (
      <li
        className="saved-board saved-board-confirm" role="group" aria-label={`Delete ${item.id}`}
        onKeyDown={(event) => event.key === 'Escape' && cancel()}
      >
        <p>
          <strong>Delete {item.id}?</strong> Its Survivors and cards will be gone from this browser
          for good. OBS keeps what it already shows.
        </p>
        <button type="button" className="button button-danger" onClick={onDelete}>Delete</button>
        <button type="button" className="button button-quiet" autoFocus onClick={cancel}>Keep it</button>
      </li>
    )
  }
  return (
    <li className="saved-board" data-latest={latest}>
      <a href={toHash(item.id)}>
        <strong>{item.id}</strong>
        <span>
          {item.kind === 'party' ? `Party of ${item.size}` : 'One Survivor'}
          {names && `: ${names}`}
        </span>
        {latest && <em>Last opened</em>}
      </a>
      <button
        type="button" ref={deleteButton} className="delete-board"
        aria-label={`Delete ${item.id}`} title="Delete" onClick={() => setConfirming(true)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
      </button>
    </li>
  )
}

function NewParty({ saved }) {
  const [name, setName] = useState('')
  const [size, setSize] = useState(String(USUAL_SURVIVORS))
  const id = toBoardId(name)
  const existing = saved.find((item) => item.kind === 'party' && item.id === id)
  return (
    <form
      className="open-board"
      onSubmit={(event) => {
        event.preventDefault()
        if (!id) return
        if (!existing) startParty(id, Number(size))
        window.location.hash = partyHash(id)
      }}
    >
      <label className="field">
        <span>Party name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <Select
        label="Survivors" value={existing ? String(existing.size) : size} options={SIZE_OPTIONS}
        disabled={Boolean(existing)} onChange={setSize}
      />
      <button type="submit" className="button" disabled={!id}>
        {existing ? 'Open saved party' : 'Start new party'}
      </button>
      <p role="status">
        {existing && `You already have a party called ${id}. This opens it with its cards.`}
      </p>
    </form>
  )
}

export default function BoardsPage() {
  const [saved, setSaved] = useState(savedList)

  return (
    <div className="boards">
      <h1>Player Boards</h1>
      <p className="lead">
        Boards show inventories on a see-through page, ready to lay over your stream.
      </p>

      {saved.length > 0 && (
        <section>
          <h2>Pick up where you left off</h2>
          <p>Boards save by themselves in this browser.</p>
          <ul className="saved-boards">
            {saved.map((item, i) => (
              <SavedBoard
                key={item.key} item={item} latest={i === 0 && item.opened > 0}
                onDelete={() => {
                  deleteSaved(item.key)
                  setSaved(savedList())
                }}
              />
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Start a new party</h2>
        <p>Up to 6 Survivors on one page. You can change the number later.</p>
        <NewParty saved={saved} />
      </section>

      <section>
        <h2>Add it to OBS</h2>
        <ol>
          <li>Open a party here and set it up.</li>
          <li>Choose Copy OBS link. The link carries everything you set up.</li>
          <li>
            In OBS, add a Browser source and paste the link as the URL. Set the size to 1920 × 1080
            (1920 × 1400 for 5 or 6 Survivors).
          </li>
          <li>
            To make changes during the stream, right-click the source, choose Interact and click the
            page to show the controls.
          </li>
          <li>
            On a party page, the controls and card list open below the boards. Crop that part of the
            source in your scene to keep it off the stream.
          </li>
        </ol>
        <p>
          A party's link also fits in a Twitch message, so a helper can paste it in chat for
          Streamer.bot to set as the source's URL. Opening the last link from chat shows what it put
          on stream.
        </p>
        <p>
          OBS keeps its own copy. Changes made here after you copy the link do not reach OBS until
          you copy a new link and paste it in, and that replaces any changes made in OBS.
        </p>
      </section>
    </div>
  )
}
