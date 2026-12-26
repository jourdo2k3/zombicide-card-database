// Puts saved boards in the order for the list: the last one opened first, then
// any not opened since the site began keeping track, by name. `opened` maps
// each board's storage key to the time it was last opened.
export function sortByLastOpened(items, opened) {
  const time = ({ key }) => (Number.isFinite(opened?.[key]) ? opened[key] : 0)
  return items
    .map((item) => ({ ...item, opened: time(item) }))
    .sort((a, b) => b.opened - a.opened || a.id.localeCompare(b.id))
}
