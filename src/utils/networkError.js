// Global event system for network errors
const networkErrorListeners = new Set();
let networkErrorTimeout = null;

export function triggerNetworkError() {
  // Debounce multiple rapid network errors into one popup
  if (networkErrorTimeout) clearTimeout(networkErrorTimeout);
  networkErrorTimeout = setTimeout(() => {
    networkErrorListeners.forEach(fn => fn());
  }, 300);
}

export function subscribeNetworkError(fn) {
  networkErrorListeners.add(fn);
  return () => networkErrorListeners.delete(fn);
}
