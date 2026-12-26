// Inventory layout for each game on the Player Board.
//
// Each key must match the "Zombicide Edition" column in cards.csv.
//   groups       rows of slots; each slot holds one card
//   icon         shown on each of the group's slots, or a list with one icon
//                for each slot; see SlotIcon.jsx
//   firstSlot    number of the group's first slot, for a group that shares
//                another group's id; 1 if left out
//   hoardSlots   extra slots a group gains from the Hoard skill; leave it out
//                for a game without Hoard and its board shows no Hoard switch
//   inPlay       cards kept beside the inventory, with no slot limit
//   inPlay.types values from the "Type" column that go there instead of a slot
//
// Slots are saved by group id and position. Renaming a label is safe;
// changing an id empties that group on boards that are already set up.

export const GAMES = {
  '2nd Edition': {
    groups: [
      { id: 'hand', label: 'Hands', icon: ['left-hand', 'right-hand'], slots: 2 },
      { id: 'backpack', label: 'Backpack', icon: 'backpack', slots: 3, hoardSlots: 2 },
    ],
    inPlay: { label: 'Wounds', types: ['Wound'] },
  },
  'Undead or Alive': {
    groups: [
      { id: 'hand', label: 'Hands', icon: ['left-hand', 'right-hand'], slots: 2 },
      { id: 'hand', label: 'Favorite Weapon', icon: 'favorite', slots: 1, firstSlot: 3 },
      { id: 'backpack', label: 'Backpack', icon: 'backpack', slots: 3 },
    ],
    inPlay: { label: 'Always equipped', types: ['Invention'] },
  },
}

// Used for any game in cards.csv that has no entry above.
const FALLBACK = {
  groups: [
    { id: 'hand', label: 'Hands', icon: ['left-hand', 'right-hand'], slots: 2 },
    { id: 'backpack', label: 'Backpack', icon: 'backpack', slots: 3 },
  ],
  inPlay: { label: 'In play', types: ['Wound', 'Invention'] },
}

export function getGame(name) {
  return GAMES[name] ?? FALLBACK
}

export const hasHoard = (game) => game.groups.some((group) => group.hoardSlots > 0)

export const slotIcon = (group, index) =>
  Array.isArray(group.icon) ? group.icon[index] : group.icon

// Splits a game's groups into the rows used when they are stacked: Hands, with
// anything that shares its id, then the rest.
export const groupRows = (groups) => [
  groups.filter((group) => group.id === groups[0].id),
  groups.filter((group) => group.id !== groups[0].id),
]

// Every game's slot counts with Hoard on, in rows. Boards are always sized for
// the largest of these, so cards keep their size whatever the game or skills.
export const FULL_INVENTORIES = Object.values(GAMES).map(({ groups }) =>
  groupRows(groups).map((row) => row.map((group) => group.slots + (group.hoardSlots ?? 0))))

// The slots to show for a group. With Hoard off, an extra slot that still holds
// a card stays until it is emptied, so switching Hoard off never hides a card.
export function slotIds(group, { hoard = false, filled = {} } = {}) {
  const total = group.slots + (group.hoardSlots ?? 0)
  return Array.from({ length: total }, (_, i) => `${group.id}-${(group.firstSlot ?? 1) + i}`)
    .filter((id, i) => i < group.slots || hoard || filled[id])
}
