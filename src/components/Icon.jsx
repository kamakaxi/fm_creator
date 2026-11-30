export default function Icon({ name, className = "", size }) {
  return (
    <i
      className={`fa-solid fa-${name} ${className}`}
      style={size ? { fontSize: `${size}px` } : undefined}
    />
  );
}