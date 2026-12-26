// Works out how large the cards can be with the whole party still on the page,
// because OBS shows no scrollbars. Every size is a multiple of the card's width.
//
// The result depends only on the page and the number of Survivors. Each one gets
// room for the fullest inventory in any game, and for a strip of wounds, so
// nothing on the stream moves or changes size during a game.

const CARD_HEIGHT = 63 / 41
export const SIZES = {
  gap: 0.07, // between cards
  groupGap: 0.2, // between Hands and Backpack
  memberGap: 0.3, // between Survivors
  name: 0.24, // the upright name bar's width
  strip: 0.2, // wounds or inventions
}

const sum = (values) => values.reduce((total, value) => total + value, 0)

const rowWidth = (counts) =>
  sum(counts) + sum(counts.map((count) => (count - 1) * SIZES.gap))
  + (counts.length - 1) * SIZES.groupGap

// inventories: the fullest inventory of each game, as slot counts such as [2, 5]
// for Hands and Backpack. A Survivor's cards always stay in one row.
export function fitParty({ width, height, count, inventories }) {
  const memberWidth = SIZES.name + SIZES.gap + Math.max(...inventories.map(rowWidth))
  const memberHeight = CARD_HEIGHT + SIZES.gap + SIZES.strip

  // On a wide page Survivors sit side by side, even when stacking two of them
  // would allow larger cards, so two take up the same row as in a larger party.
  const fewest = count > 1 && width > height ? 2 : 1
  let best = null
  for (let columns = fewest; columns <= count; columns += 1) {
    const lines = Math.ceil(count / columns)
    const boardsHeight = lines * memberHeight + (lines - 1) * SIZES.memberGap
    const cardWidth = Math.floor(10 * Math.min(
      width / (columns * memberWidth + (columns - 1) * SIZES.memberGap),
      height / boardsHeight,
    )) / 10
    if (!best || cardWidth > best.cardWidth) {
      best = {
        columns, cardWidth, count,
        memberWidth: memberWidth * cardWidth,
        memberHeight: memberHeight * cardWidth,
        height: boardsHeight * cardWidth,
      }
    }
  }
  return best
}

// The area to keep when cropping an OBS source to one Survivor, for each of
// them, in whole pixels. All are the same size. They reach a little past the
// boards, into space that is always empty, so the lines drawn around them
// cover nothing and a crop to these numbers leaves the lines out.
const CROP_MARGIN = 3
export function cropAreas({ columns, cardWidth, count, memberWidth, memberHeight }, edge) {
  const gap = SIZES.memberGap * cardWidth
  // One more pixel makes up for rounding the position down.
  const width = Math.ceil(memberWidth) + 2 * CROP_MARGIN + 1
  const height = Math.ceil(memberHeight) + 2 * CROP_MARGIN + 1
  return Array.from({ length: count }, (_, i) => ({
    left: Math.floor(edge + (i % columns) * (memberWidth + gap)) - CROP_MARGIN,
    top: Math.floor(edge + Math.floor(i / columns) * (memberHeight + gap)) - CROP_MARGIN,
    width,
    height,
  }))
}
