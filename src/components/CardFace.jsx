const AMMO_LABELS = { Bullet: 'Bullets', Shell: 'Shells' }

const KIND_BY_TYPE = {
  Melee: 'melee',
  Ranged: 'ranged',
  Pistol: 'ranged',
  Rifle: 'ranged',
  Invention: 'invention',
  Wound: 'wound',
}

function formatRange({ minRange, maxRange }) {
  if (minRange === null) return '–'
  return maxRange === null || minRange === maxRange ? minRange : `${minRange}–${maxRange}`
}

const formatSuccess = (value) =>
  value === null ? '–' : /^\d+$/.test(value) ? `${value}+` : 'Auto'

function Profile({ profile, showType }) {
  const automatic = profile.success === 'AUTO'
  return (
    <div className="profile">
      {showType && <p className="profile-type">{profile.type}</p>}
      <dl className="stats">
        <div><dt>Range</dt><dd>{formatRange(profile)}</dd></div>
        <div><dt>Dice</dt><dd>{automatic ? '–' : profile.dice}</dd></div>
        <div><dt>Hits on</dt><dd>{formatSuccess(profile.success)}</dd></div>
        <div><dt>Damage</dt><dd>{profile.damage === 'ALL' ? 'All' : (profile.damage ?? '–')}</dd></div>
      </dl>
    </div>
  )
}

// "[bullet]" and "[shell]" in the card text stand for the ammo symbols.
function CardText({ text }) {
  return text.split(/(\[[a-z]+\])/i).map((part, i) =>
    /^\[[a-z]+\]$/i.test(part) ? (
      <span key={i} className="ammo">{part.slice(1, -1)}</span>
    ) : (
      part
    ),
  )
}

function TextCard({ card }) {
  const traits = [
    ...new Set(card.profiles.map((profile) => AMMO_LABELS[profile.ammo]).filter(Boolean)),
    card.dualWield && 'Dual wield',
    card.opensDoors && 'Opens doors',
  ].filter(Boolean)

  return (
    <div className="card" data-kind={KIND_BY_TYPE[card.types[0]] ?? 'other'}>
      <div className="card-head">
        <h3>{card.name}</h3>
        <p>{card.types.join(' / ')}</p>
      </div>
      <div className="card-body">
        {card.profiles.map((profile, i) => (
          <Profile key={i} profile={profile} showType={card.profiles.length > 1} />
        ))}
        {traits.length > 0 && <p className="traits">{traits.join(' · ')}</p>}
        {card.text && <p className="card-text"><CardText text={card.text} /></p>}
      </div>
    </div>
  )
}

// The frame has the proportions of a real card, whether it holds an image or text.
export default function CardFace({ card, showSource = false }) {
  return (
    <div className="card-item">
      <div className="card-frame">
        {card.image ? (
          <img
            className="card-image" src={card.image} alt={card.name}
            loading={showSource ? 'lazy' : 'eager'}
          />
        ) : (
          <TextCard card={card} />
        )}
      </div>
      {showSource && (
        <p className="card-source">{card.expansion}, {card.deck} ×{card.quantity}</p>
      )}
    </div>
  )
}
