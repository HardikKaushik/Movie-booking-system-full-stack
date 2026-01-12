const TOKEN_KEY = 'auth_token';

/**
 * Store JWT token in localStorage
 * @param {string} token - JWT token
 */
export function login(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Remove JWT token from localStorage
 */
export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Get JWT token from localStorage
 * @returns {string|null} JWT token or null
 */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Check if user is authenticated
 * @returns {boolean} True if token exists
 */
export function isAuthenticated() {
  return getToken() !== null;
}

