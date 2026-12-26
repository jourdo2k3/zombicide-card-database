import CardTile from '../components/CardTile.jsx'
import Select from '../components/Select.jsx'
import { CARD_GROUPS, CARDS, GAME_NAMES } from '../lib/cardData.js'
import { filterCards, filterGroups, uniqueValues } from '../lib/cards.js'
import { replaceHash } from '../lib/useHash.js'

const TEXT_FILTERS = ['search', 'game', 'expansion', 'deck', 'type']
const YES_FILTERS = ['dualWield', 'opensDoors']

export default function CardsPage({ query }) {
  // Filters live in the address, so a filtered view can be linked or refreshed.
  const filters = {
    ...Object.fromEntries(TEXT_FILTERS.map((key) => [key, query.get(key) ?? ''])),
    ...Object.fromEntries(YES_FILTERS.map((key) => [key, query.get(key) === 'yes'])),
  }

  const update = (changes) => {
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries({ ...filters, ...changes })) {
      if (value) next.set(key, value === true ? 'yes' : value)
    }
    const text = next.toString()
    replaceHash(text ? `#/?${text}` : '#/')
  }

  const inGame = filterCards(CARDS, { game: filters.game })
  const inExpansion = filterCards(inGame, { expansion: filters.expansion })
  const shown = filterGroups(CARD_GROUPS, filters)
  const filtered = Object.values(filters).some(Boolean)

  return (
    <>
      <h1>Equipment cards</h1>
      <div className="filters" role="search">
        <label className="field field-search">
          <span>Search names and card text</span>
          <input
            type="search"
            value={filters.search}
            onChange={(event) => update({ search: event.target.value })}
          />
        </label>
        <Select
          label="Game" anyLabel="All games" options={GAME_NAMES} value={filters.game}
          onChange={(game) => update({ game, expansion: '', deck: '', type: '' })}
        />
        <Select
          label="Expansion" anyLabel="All expansions" value={filters.expansion}
          options={uniqueValues(inGame, (card) => card.expansion)}
          onChange={(expansion) => update({ expansion, deck: '', type: '' })}
        />
        <Select
          label="Deck" anyLabel="All decks" value={filters.deck}
          options={uniqueValues(inExpansion, (card) => card.deck)}
          onChange={(deck) => update({ deck })}
        />
        <Select
          label="Type" anyLabel="All types" value={filters.type}
          options={uniqueValues(inExpansion, (card) => card.types)}
          onChange={(type) => update({ type })}
        />
        <label className="check">
          <input
            type="checkbox" checked={filters.dualWield}
            onChange={(event) => update({ dualWield: event.target.checked })}
          />
          Dual wield
        </label>
        <label className="check">
          <input
            type="checkbox" checked={filters.opensDoors}
            onChange={(event) => update({ opensDoors: event.target.checked })}
          />
          Opens doors
        </label>
      </div>

      <div className="result-line">
        <p role="status">{shown.length} {shown.length === 1 ? 'card' : 'cards'}</p>
        {filtered && (
          <button type="button" className="link-button" onClick={() => replaceHash('#/')}>
            Clear filters
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="empty">No cards match. Try a shorter search or clear the filters.</p>
      ) : (
        <ul className="card-grid">
          {shown.map((group) => (
            <li key={`${group.id} ${group.match.id}`}><CardTile group={group} /></li>
          ))}
        </ul>
      )}
    </>
  )
}
