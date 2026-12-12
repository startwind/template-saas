export function Notice({ type, children }) {
  if (!children) return null;
  return <p role={type === 'error' ? 'alert' : 'status'} className={type}>{children}</p>;
}
