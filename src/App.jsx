import { useEffect } from 'react'
import logo from './assets/logo.webp'
import { parseHash } from './lib/routes.js'
import { useHash } from './lib/useHash.js'
import BoardPage from './pages/BoardPage.jsx'
import BoardsPage from './pages/BoardsPage.jsx'
import CardsPage from './pages/CardsPage.jsx'

const SITE_NAME = 'Zombie Card Database'

export default function App() {
  const route = parseHash(useHash())

  // The board page is see-through so OBS can lay it over the game.
  useEffect(() => {
    document.documentElement.dataset.page = route.page
    document.title =
      route.page === 'board' ? `${route.boardId} board | ${SITE_NAME}` : SITE_NAME
  }, [route.page, route.boardId])

  if (route.page === 'board') return <BoardPage key={route.boardId} boardId={route.boardId} />

  return (
    <div className="site">
      <header className="site-header">
        <a className="site-logo" href="#/">
          <img src={logo} alt={SITE_NAME} />
        </a>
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
