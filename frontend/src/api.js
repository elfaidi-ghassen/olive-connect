const API = '/api'

export function getToken() {
  return localStorage.getItem('token')
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}

export async function apiFetch(path, options = {}) {
  const token = getToken()
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${API}${path}`, { ...options, headers })

  // 401 anywhere => token expired/invalid, force logout
  if (res.status === 401) {
    setToken(null)
    throw new Error('UNAUTHORIZED')
  }

  return res
}