// Addresses look like  https://example.github.io/site/#/board/matt
//
// Everything after the # stays in the browser and is never sent to the server,
// so direct links and refreshes work on GitHub Pages without a fallback page.

export const toBoardId = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const boardHash = (boardId) => `#/board/${boardId}`

const safeDecode = (value) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function parseHash(hash) {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const [page, param = ''] = path.split('/').filter(Boolean)
  const boardId = toBoardId(safeDecode(param))
  if (page === 'board' && boardId) return { page: 'board', boardId }
  if (page === 'board' || page === 'boards') return { page: 'boards' }
  return { page: 'cards', query: new URLSearchParams(query) }
}
