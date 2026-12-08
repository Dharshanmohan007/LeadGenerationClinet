let unauthorizedHandler = null;

/**
 * Allows AuthContext to register a callback that runs when a non-login API call
 * receives a 401 Unauthorized response (e.g., an expired session).
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export function notifyUnauthorized() {
  if (typeof unauthorizedHandler === 'function') {
    unauthorizedHandler();
  }
}
