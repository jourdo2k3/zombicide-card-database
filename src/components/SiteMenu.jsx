// The links to the site's pages. `page` is the page's name from routes.js.
export default function SiteMenu({ page }) {
  // Party and single boards belong to the Player boards page.
  const boards = page === 'boards' ? 'page' : page === 'board' || page === 'party' ? 'true' : undefined
  return (
    <nav className="site-menu" aria-label="Main">
      <a href="#/" aria-current={page === 'cards' ? 'page' : undefined}>Card Database</a>
      <a href="#/boards" aria-current={boards}>Player boards</a>
    </nav>
  )
}
