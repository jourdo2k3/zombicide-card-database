import { useSyncExternalStore } from 'react'

const subscribe = (notify) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash)

// Changes the address without adding a Back step, for filters.
export function replaceHash(hash) {
  window.history.replaceState(null, '', hash)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
