// Works out how large the cards can be with the whole party still on the page,
// because OBS shows no scrollbars. Every size is a multiple of the card's width.

const CARD_HEIGHT = 63 / 41
export const SIZES = {
  gap: 0.07, // between cards
  groupGap: 0.2, // between Hands and Backpack
  memberGap: 0.3, // between Survivors
  name: 0.27,
  label: 0.16,
  strip: 0.2, // wounds or inventions, shown only when someone has one
}

// Stacked rows cover far more of the stream, so they have to earn this much
// more card width.
const STACKING_GAIN = 1.1

const sum = (values) => values.reduce((total, value) => total + value, 0)

const rowWidth = (counts) =>
  sum(counts) + sum(counts.map((count) => (count - 1) * SIZES.gap))
  + (counts.length - 1) * SIZES.groupGap

// members: for each Survivor, rows of slot counts, such as [[2], [3]].
function measure(members, columns, hasStrip) {
  const widths = members.map((rows) => Math.max(...rows.map(rowWidth)))
  const columnWidths = Array.from({ length: columns }, (_, column) =>
    Math.max(...widths.filter((_, i) => i % columns === column)))
  const lines = Math.ceil(members.length / columns)
  const cardRows = members[0].length
  const memberHeight = SIZES.name + cardRows * (SIZES.label + CARD_HEIGHT)
    + (cardRows - 1) * SIZES.gap + (hasStrip ? SIZES.strip + SIZES.gap : 0)
  return {
    width: sum(columnWidths) + (columns - 1) * SIZES.memberGap,
    height: lines * memberHeight + (lines - 1) * SIZES.memberGap,
  }
}

// members: for each Survivor, the slot count of each group in order, with
// breakAt as the group that starts the second row when the rows are stacked.
// pageHeight is the whole page and height is what the controls leave of it. The
// arrangement depends only on the page, and always allows for a strip, so
// showing the controls or adding a wound never rearranges the board.
export function fitParty({ width, height, pageHeight, members, breakAt, hasStrip = false }) {
  const cardWidth = ({ rows, columns }, available, strip) => {
    const size = measure(rows, columns, strip)
    return Math.floor(Math.min(width / size.width, available / size.height) * 10) / 10
  }

  let best = null
  for (const stacked of [false, true]) {
    const rows = members.map((counts) =>
      stacked ? [counts.slice(0, breakAt), counts.slice(breakAt)] : [counts])
    for (let columns = 1; columns <= members.length; columns += 1) {
      const option = { rows, columns, stacked }
      const score = cardWidth(option, pageHeight, true) / (stacked ? STACKING_GAIN : 1)
      if (!best || score > best.score) best = { ...option, score }
    }
  }
  return {
    columns: best.columns, stacked: best.stacked, cardWidth: cardWidth(best, height, hasStrip),
  }
}
