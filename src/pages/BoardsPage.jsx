import { useState } from 'react'
import { boardHash, toBoardId } from '../lib/routes.js'
import { savedBoards } from '../lib/useBoard.js'

export default function BoardsPage() {
  const [name, setName] = useState('')
  const [boards] = useState(savedBoards)
  const boardId = toBoardId(name)
  const address = `${window.location.href.split('#')[0]}${boardHash(boardId || 'your-board')}`

  const open = (event) => {
    event.preventDefault()
    if (boardId) window.location.hash = boardHash(boardId)
  }

  return (
    <div className="boards">
      <h1>Player boards</h1>
      <p className="lead">
        A player board shows one survivor's inventory on a see-through page, ready to lay over
        your stream. Each board has its own address.
      </p>

      <form className="open-board" onSubmit={open}>
        <label className="field">
          <span>Board name</span>
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <button type="submit" className="button" disabled={!boardId}>Open board</button>
      </form>
      <p className="address">{address}</p>

      {boards.length > 0 && (
        <section>
          <h2>Boards saved in this browser</h2>
          <ul className="board-list">
            {boards.map(({ id, survivor }) => (
              <li key={id}><a href={boardHash(id)}>{id}</a>{survivor && ` (${survivor})`}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Add a board to OBS</h2>
        <ol>
          <li>Add a Browser source and paste the board's address as the URL.</li>
          <li>Set the width to 1280 and the height to 600. Scale it in the scene as you like.</li>
          <li>Right-click the source and choose Interact to fill the board.</li>
          <li>Choose Hide controls. Click the board in Interact to bring them back.</li>
        </ol>
        <p>
          OBS keeps its own saved boards. Changes made in a normal browser tab do not reach OBS,
          so make live changes through Interact.
        </p>
      </section>
    </div>
  )
}
