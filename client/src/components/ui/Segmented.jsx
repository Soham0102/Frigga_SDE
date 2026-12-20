/** Radio buttons that look like a switch: arrow keys and screen readers work natively. */
export function Segmented({ label, name, options, value, onChange }) {
  return (
    <fieldset className="segmented">
      <legend className="visually-hidden">{label}</legend>
      {options.map(({ value: option, label: text, icon: Icon }) => (
        <label key={option}>
          <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
          <span>
            {Icon && <Icon size={14} aria-hidden="true" />}
            {text}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
