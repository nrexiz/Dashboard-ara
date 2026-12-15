/** Tombol on/off ringan: CSS murni, hanya transform yang beranimasi. */
export default function Switch({ checked, onChange, disabled, id, ...rest }) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={!!checked}
      disabled={disabled}
      className="switch"
      onClick={() => onChange(!checked)}
      {...rest}
    ><span className="knob" /></button>
  );
}
