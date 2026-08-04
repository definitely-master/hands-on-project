const BASE = '/api'

// Thrown for any non-2xx response. `fields` carries per-input validation
// messages from the server so forms can render them inline.
export class ApiError extends Error {
  constructor(message, { fields = {}, status = 0 } = {}) {
    super(message)
    this.name = 'ApiError'
    this.fields = fields
    this.status = status
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is it running?')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new ApiError(data.error || 'Request failed', { fields: data.fields, status: res.status })
  }
  return data
}

export const api = {
  signUp: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  signIn: (payload) => request('/auth/signin', { method: 'POST', body: payload }),
  signOut: () => request('/auth/signout', { method: 'POST' }),
  me: () => request('/auth/me'),
  users: ({ q = '', page = 1, pageSize = 8 } = {}) =>
    request(`/users?${new URLSearchParams({ q, page, pageSize })}`),
}
