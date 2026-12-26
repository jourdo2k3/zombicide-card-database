// Drawn for this site. Dark lines are cut into the shapes with the badge's color.
// The back of a right hand, with the thumb on the left.
const hand = (
  <>
    <path d="M6 11h12v5a6 6 0 0 1-12 0z" fill="currentColor" />
    <path
      d="M7.4 12V6.4M10.5 12V3.8M13.6 12V3.8M16.7 12V6.4M7.6 17.4 3.6 13"
      fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"
    />
  </>
)

const ICONS = {
  'left-hand': <g transform="matrix(-1 0 0 1 24 0)">{hand}</g>,
  'right-hand': hand,
  backpack: (
    <>
      <path d="M9 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5 11a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v8a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19z" fill="currentColor" />
      <path d="M2.8 13v5.5M21.2 13v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M8.5 10.5h7M8 21.5V16a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v5.5M12 15v2.4"
        fill="none" stroke="var(--ground)" strokeWidth="1.3" strokeLinecap="round"
      />
    </>
  ),
  favorite: (
    <path
      d="m12 2.8 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4L2.8 9.6l6.4-.9z"
      fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"
    />
  ),
}

export default function SlotIcon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>
}
