import { useState } from 'react'
import { boardHash, partyHash, toBoardId } from '../lib/routes.js'
import { savedBoards, savedParties } from '../lib/useBoard.js'

function OpenForm({ label, button, toHash }) {
  const [name, setName] = useState('')
  const id = toBoardId(name)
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
      <button type="submit" className="button" disabled={!id}>{button}</button>
    </form>
  )
}

function SavedList({ title, items, toHash }) {
  if (items.length === 0) return null
  return (
    <>
      <h3>{title}</h3>
      <ul className="board-list">
        {items.map(({ id, names }) => (
          <li key={id}><a href={toHash(id)}>{id}</a>{names && ` (${names})`}</li>
        ))}
      </ul>
    </>
  )
}

export default function BoardsPage() {
  const [parties] = useState(savedParties)
  const [boards] = useState(savedBoards)

  return (
    <div className="boards">
      <h1>Player boards</h1>
      <p className="lead">
        Boards show inventories on a see-through page, ready to lay over your stream.
      </p>

      <section>
        <h2>Whole party</h2>
        <p>Up to 6 Survivors on one page, so OBS needs only one source.</p>
        <OpenForm label="Party name" button="Open party" toHash={partyHash} />
        <SavedList title="Parties saved in this browser" items={parties} toHash={partyHash} />
      </section>

      <section>
        <h2>One Survivor</h2>
        <p>One Survivor on a page. Each one is a separate source in OBS.</p>
        <OpenForm label="Board name" button="Open board" toHash={boardHash} />
        <SavedList title="Boards saved in this browser" items={boards} toHash={boardHash} />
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
            source in your scene to keep it off the stream. The page tells you how many pixels.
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
