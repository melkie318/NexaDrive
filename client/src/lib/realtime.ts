// Run a reload whenever the server reports a change
export function onDataChanged(reload: () => void) {
  window.addEventListener("data-changed", reload);
  return () => window.removeEventListener("data-changed", reload);
}
