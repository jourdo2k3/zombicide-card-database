import { cleanCode } from './partyCode.js'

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
export const partyHash = (partyId) => `#/party/${partyId}`

export const fullAddress = (hash) => `${window.location.href.split('#')[0]}${hash}`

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
  const id = toBoardId(safeDecode(param))
  const params = new URLSearchParams(query)
  const setup = params.get('setup')
  if (page === 'board' && id) return { page: 'board', boardId: id, setup }
  if (page === 'party' && id) return { page: 'party', partyId: id, setup, code: cleanCode(params.get('code')) }
  if (['board', 'party', 'boards'].includes(page)) return { page: 'boards' }
  return { page: 'cards', query: new URLSearchParams(query) }
}
