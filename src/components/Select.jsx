export default function Select({ label, value, options, onChange, anyLabel, disabled }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        {anyLabel && <option value="">{anyLabel}</option>}
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  )
}
