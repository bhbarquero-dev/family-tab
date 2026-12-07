/** Botones grandes para elegir una persona (por ejemplo, quién pagó). */
export function PersonPicker({
  people,
  value,
  onChange,
  label,
}: {
  people: { id: string; name: string }[]
  value: string
  onChange: (id: string) => void
  label: string
}) {
  return (
    <div className="choice-row" role="radiogroup" aria-label={label}>
      {people.map((p) => (
        <button
          key={p.id}
          type="button"
          role="radio"
          className="choice"
          aria-checked={value === p.id}
          onClick={() => onChange(p.id)}
        >
          {p.name}
        </button>
      ))}
    </div>
  )
}
