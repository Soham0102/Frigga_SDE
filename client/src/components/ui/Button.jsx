export function Button({ variant = 'secondary', icon: Icon, busy = false, children, className = '', ...props }) {
  return (
    <button type="button" className={`button button-${variant} ${className}`} disabled={busy} {...props}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Icon-only button; the label is read by screen readers and shown as a tooltip. */
export function IconButton({ icon: Icon, label, className = '', ...props }) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...props}>
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
