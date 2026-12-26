// The links to the site's pages. `page` is the one showing now, if it's one of them.
export default function SiteMenu({ page }) {
  return (
    <nav className="site-menu" aria-label="Main">
      <a href="#/" aria-current={page === 'cards' ? 'page' : undefined}>Cards</a>
      <a href="#/boards" aria-current={page === 'boards' ? 'page' : undefined}>Player boards</a>
    </nav>
  )
}
