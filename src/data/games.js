// Inventory layout for each game on the Player Board.
//
// PLACEHOLDER: these slot counts are a starting point, not official rules.
// Check them against the rulebooks and edit this file to correct them.
//
// Each key must match the "Zombicide Edition" column in cards.csv.
//   groups       rows of slots; each slot holds one card
//   inPlay       cards kept beside the inventory, with no slot limit
//   inPlay.types values from the "Type" column that go there instead of a slot
//
// Slots are saved by group id and position. Renaming a label is safe;
// changing an id empties that group on boards that are already set up.

export const GAMES = {
  '2nd Edition': {
    groups: [
      { id: 'hand', label: 'Hands', slots: 2 },
      { id: 'backpack', label: 'Backpack', slots: 3 },
    ],
    inPlay: { label: 'Wounds', types: ['Wound'] },
  },
  'Undead or Alive': {
    groups: [
      { id: 'hand', label: 'Hands', slots: 2 },
      { id: 'backpack', label: 'Backpack', slots: 3 },
    ],
    inPlay: { label: 'Always equipped', types: ['Invention'] },
  },
}

// Used for any game in cards.csv that has no entry above.
const FALLBACK = {
  groups: [
    { id: 'hand', label: 'Hands', slots: 2 },
    { id: 'backpack', label: 'Backpack', slots: 3 },
  ],
  inPlay: { label: 'In play', types: ['Wound', 'Invention'] },
}

export function getGame(name) {
  return GAMES[name] ?? FALLBACK
}

export function slotIds(group) {
  return Array.from({ length: group.slots }, (_, i) => `${group.id}-${i + 1}`)
}
