// Works out how large the cards can be with the whole party still on the page,
// because OBS shows no scrollbars. Every size is a multiple of the card's width.
//
// The result depends only on the page and the number of Survivors. Each one gets
// room for the fullest inventory in any game, and for a strip of wounds, so
// nothing on the stream moves or changes size during a game.

const CARD_HEIGHT = 63 / 41
export const SIZES = {
  gap: 0.1, // between cards
  badge: 0.18, // the slot icon, half of it past the card's right edge
  groupGap: 0.2, // between Hands and Backpack
  memberGap: 0.3, // between Survivors
  name: 0.24, // the upright name bar's width
  strip: 0.2, // wounds or inventions
}

// Stacked rows cover far more of the stream, so they have to earn this much
// more card width.
const STACKING_GAIN = 1.1

const sum = (values) => values.reduce((total, value) => total + value, 0)

const rowWidth = (counts) =>
  sum(counts) + sum(counts.map((count) => (count - 1) * SIZES.gap))
  + (counts.length - 1) * SIZES.groupGap

// inventories: the fullest inventory of each game, as rows of slot counts such
// as [[2], [5]] for Hands above Backpack.
export function fitParty({ width, height, count, inventories }) {
  let best = null
  for (const stacked of [false, true]) {
    const rows = inventories.flatMap((inventory) => (stacked ? inventory : [inventory.flat()]))
    const cardRows = stacked ? 2 : 1
    const memberWidth = SIZES.name + SIZES.gap + Math.max(...rows.map(rowWidth)) + SIZES.badge / 2
    const memberHeight = cardRows * CARD_HEIGHT
      + (cardRows - 1) * SIZES.gap + SIZES.gap + SIZES.strip
    for (let columns = 1; columns <= count; columns += 1) {
      const lines = Math.ceil(count / columns)
      const cardWidth = Math.floor(10 * Math.min(
        width / (columns * memberWidth + (columns - 1) * SIZES.memberGap),
        height / (lines * memberHeight + (lines - 1) * SIZES.memberGap),
      )) / 10
      const score = cardWidth / (stacked ? STACKING_GAIN : 1)
      if (!best || score > best.score) {
        best = {
          score, columns, stacked, cardWidth,
          memberWidth: memberWidth * cardWidth, memberHeight: memberHeight * cardWidth,
          height: (lines * memberHeight + (lines - 1) * SIZES.memberGap) * cardWidth,
        }
      }
    }
  }
  return best
}
