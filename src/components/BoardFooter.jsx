import Disclaimer from './Disclaimer.jsx'
import SiteMenu from './SiteMenu.jsx'

// The bar along the bottom of board pages. It goes away with the controls, so
// it never shows on stream.
export default function BoardFooter({ page }) {
  return (
    <footer className="board-footer">
      <SiteMenu page={page} />
      <Disclaimer />
    </footer>
  )
}
