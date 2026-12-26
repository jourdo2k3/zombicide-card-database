import CardTile from '../components/CardTile.jsx'
import Select from '../components/Select.jsx'
import { CARD_GROUPS, CARDS, GAME_NAMES } from '../lib/cardData.js'
import { filterCards, filterGroups, uniqueValues } from '../lib/cards.js'
import { replaceHash } from '../lib/useHash.js'

const TEXT_FILTERS = ['search', 'game', 'deck', 'type']
const YES_FILTERS = ['dualWield', 'opensDoors', 'hideWounds']

function readFilters(query) {
  return {
    ...Object.fromEntries(TEXT_FILTERS.map((key) => [key, query.get(key) ?? ''])),
    ...Object.fromEntries(YES_FILTERS.map((key) => [key, query.get(key) === 'yes'])),
    expansion: query.getAll('expansion').filter(Boolean),
  }
}

function filtersHash(filters) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    for (const item of [value].flat()) {
      if (item) query.append(key, item === true ? 'yes' : item)
    }
  }
  const text = query.toString()
  return text ? `#/?${text}` : '#/'
}

// The decks and types among the cards that the tags and Hide Wound Cards leave.
function menuOptions({ game, expansion, hideWounds }) {
  const cards = filterCards(CARDS, { game, expansion, hideWounds })
  return {
    deck: uniqueValues(cards, (card) => card.deck),
    type: uniqueValues(cards, (card) => card.types),
  }
}

// With onAll, an "All" tag comes first and is lit while nothing is picked.
function FilterTags({ label, options, selected, onToggle, onAll }) {
  return (
    <div className="filter-tags" role="group" aria-label={label}>
      {onAll && (
        <button type="button" className="tag" aria-pressed={selected.length === 0} onClick={onAll}>
          All
        </button>
      )}
      {options.map((option) => (
        <button
          key={option} type="button" className="tag" aria-pressed={selected.includes(option)}
          onClick={() => onToggle(option)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

export default function CardsPage({ query }) {
  // Filters live in the address, so a filtered view can be linked or refreshed.
  const filters = readFilters(query)
  const options = menuOptions(filters)
  const shown = filterGroups(CARD_GROUPS, filters)
  const filtered = filtersHash(filters) !== '#/'

  // Expansion tags appear once a game is picked. Two games can share an
  // expansion name, so a link can also name an expansion without a game.
  const inGame = filters.game ? filterCards(CARDS, { game: filters.game }) : []
  const expansions = [
    ...new Set([...uniqueValues(inGame, (card) => card.expansion), ...filters.expansion]),
  ]

  const update = (changes) => {
    const next = { ...filters, ...changes }
    // A deck or type that is no longer in its menu would hide every card.
    const available = menuOptions(next)
    for (const key of ['deck', 'type']) {
      if (!available[key].includes(next[key])) next[key] = ''
    }
    replaceHash(filtersHash(next))
  }

  const toggleExpansion = (name) =>
    update({
      expansion: filters.expansion.includes(name)
        ? filters.expansion.filter((other) => other !== name)
        : [...filters.expansion, name],
    })

  return (
    <>
      <h1>Card Database</h1>
      <div className="tag-filters">
        <FilterTags
          label="Game" options={GAME_NAMES} selected={[filters.game]}
          onToggle={(game) => update({ game: game === filters.game ? '' : game, expansion: [] })}
        />
        {expansions.length > 0 && (
          <FilterTags
            label="Expansion" options={expansions} selected={filters.expansion}
            onToggle={toggleExpansion} onAll={() => update({ expansion: [] })}
          />
        )}
        <label className="check">
          <input
            type="checkbox" checked={filters.hideWounds}
            onChange={(event) => update({ hideWounds: event.target.checked })}
          />
          Hide Wound Cards
        </label>
      </div>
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
          label="Deck" anyLabel="All decks" value={filters.deck}
          options={options.deck}
          onChange={(deck) => update({ deck })}
        />
        <Select
          label="Type" anyLabel="All types" value={filters.type}
          options={options.type}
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
