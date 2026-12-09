// Small fetch wrapper for the Laravel API.
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')
const TOKEN_KEY = 'auth_token'

// Fired when the server says the saved token is no longer valid.
export const SESSION_EXPIRED_EVENT = 'auth:session-expired'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

/**
 * Call the API. `body` can be a plain object (sent as JSON) or FormData (for file uploads).
 * Returns the parsed JSON, or null for "204 No Content".
 */
export async function api(path, { method = 'GET', body } = {}) {
  const isFormData = body instanceof FormData
  const headers = { Accept: 'application/json' }
  if (body && !isFormData) headers['Content-Type'] = 'application/json'

  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && token) {
      tokenStore.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    throw new ApiError(data.message || 'Something went wrong. Please try again.', response.status, data.errors || {})
  }

  return data
}
