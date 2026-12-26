import { useState } from 'react'
import { boardHash, partyHash, toBoardId } from '../lib/routes.js'
import { savedList } from '../lib/useBoard.js'

const KINDS = {
  party: { noun: 'party', toHash: partyHash },
  board: { noun: 'one-Survivor board', toHash: boardHash },
}

function SavedBoard({ item, latest }) {
  const { toHash } = KINDS[item.kind]
  const names = item.names.join(', ').toUpperCase()
  return (
    <li>
      <a className="saved-board" data-latest={latest} href={toHash(item.id)}>
        <strong>{item.id}</strong>
        <span>
          {item.kind === 'party' ? `Party of ${item.size}` : 'One Survivor'}
          {names && `: ${names}`}
        </span>
        {latest && <em>Last opened</em>}
      </a>
    </li>
  )
}

function NewForm({ kind, label, saved }) {
  const [name, setName] = useState('')
  const id = toBoardId(name)
  const { noun, toHash } = KINDS[kind]
  const matches = saved.filter((item) => item.id === id)
  const existing = matches.find((item) => item.kind === kind)
  const other = matches.find((item) => item.kind !== kind)
  return (
    <form
      className="open-board"
      onSubmit={(event) => {
        event.preventDefault()
        if (id) window.location.hash = toHash(id)
      }}
    >
      <label className="field">
        <span>{label}</span>
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="submit" className="button" disabled={!id}>
        {existing ? `Open saved ${kind}` : `Start new ${kind}`}
      </button>
      <p role="status">
        {existing && `You already have a ${noun} called ${id}. This opens it with its cards.`}
        {!existing && other && (
          <>
            This starts an empty {noun}. You also have a {KINDS[other.kind].noun} called {id}:{' '}
            <a href={KINDS[other.kind].toHash(id)}>open that instead</a>.
          </>
        )}
      </p>
    </form>
  )
}

export default function BoardsPage() {
  const [saved] = useState(savedList)

  return (
    <div className="boards">
      <h1>Player boards</h1>
      <p className="lead">
        Boards show inventories on a see-through page, ready to lay over your stream.
      </p>

      {saved.length > 0 && (
        <section>
          <h2>Open a saved board</h2>
          <p>Boards save by themselves in this browser. Pick one to carry on where you left off.</p>
          <ul className="saved-boards">
            {saved.map((item, i) => (
              <SavedBoard key={item.key} item={item} latest={i === 0 && item.opened > 0} />
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Start a new board</h2>
        <p>A new name starts with no cards. A party keeps up to 6 Survivors in one OBS source.</p>
        <NewForm kind="party" label="Name for the new party" saved={saved} />
        <NewForm kind="board" label="Name for one Survivor's board" saved={saved} />
      </section>

      <section>
        <h2>Add it to OBS</h2>
        <ol>
          <li>Open a party or board here and set it up.</li>
          <li>Choose Copy OBS link. The link carries everything you set up.</li>
          <li>
            In OBS, add a Browser source and paste the link as the URL. Set the size to 1920 × 1080
            for a party (1920 × 1400 for 5 or 6 Survivors), or 1280 × 680 for one Survivor.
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
