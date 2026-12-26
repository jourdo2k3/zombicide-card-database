import { useEffect } from 'react'
import { parseHash } from './lib/routes.js'
import { useHash } from './lib/useHash.js'
import BoardPage from './pages/BoardPage.jsx'
import BoardsPage from './pages/BoardsPage.jsx'
import CardsPage from './pages/CardsPage.jsx'
import PartyPage from './pages/PartyPage.jsx'

export default function App() {
  const route = parseHash(useHash())

  // Board and party pages are see-through so OBS can lay it over the game.
  useEffect(() => {
    document.documentElement.dataset.page = route.page
    document.title =
      route.page === 'board' ? `${route.boardId} board | Survivor Kit` : 'Survivor Kit'
    if (route.page === 'party') document.title = `${route.partyId} party | ${document.title}`
  }, [route.page, route.boardId, route.partyId])

  // The setup is part of the key so that pasting a newer link loads it.
  if (route.page === 'board') {
    return <BoardPage key={`${route.boardId} ${route.setup}`} boardId={route.boardId} setup={route.setup} />
  }
  if (route.page === 'party') {
    return <PartyPage key={`${route.partyId} ${route.setup}`} partyId={route.partyId} setup={route.setup} />
  }

  return (
    <div className="site">
      <header className="site-header">
        <a className="site-name" href="#/">Survivor Kit</a>
        <nav aria-label="Main">
          <a href="#/" aria-current={route.page === 'cards' ? 'page' : undefined}>Cards</a>
          <a href="#/boards" aria-current={route.page === 'boards' ? 'page' : undefined}>
            Player boards
          </a>
        </nav>
      </header>
      <main>{route.page === 'boards' ? <BoardsPage /> : <CardsPage query={route.query} />}</main>
      <footer className="site-footer">
        Unofficial fan project, not affiliated with the publishers of Zombicide.
      </footer>
    </div>
  )
}
