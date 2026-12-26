export default function Select({ label, value, options, onChange, anyLabel }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {anyLabel && <option value="">{anyLabel}</option>}
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  )
}
