const API_BASE = '/api'

export function getToken() {
  return localStorage.getItem('token')
}

export function setToken(token) {
  if (token) {
    localStorage.setItem('token', token)
  } else {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('username')
  }
}

export function getRole() {
  return localStorage.getItem('role')
}

export function getUsername() {
  return localStorage.getItem('username')
}

export function isAuthenticated() {
  return !!getToken()
}

export async function apiFetch(path, options = {}) {
  const token = getToken()
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })

  if (res.status === 401) {
    setToken(null)
    throw new Error('UNAUTHORIZED')
  }

  return res
}

export async function login(username, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (!res.ok) {
    throw new Error('Login failed')
  }

  const data = await res.json()
  setToken(data.token)
  localStorage.setItem('role', data.role)
  localStorage.setItem('username', data.username)
  
  return data
}

export async function register(username, password, role = 'farmer') {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role }),
  })

  if (!res.ok) {
    throw new Error('Registration failed')
  }

  return res.json()
}

export function logout() {
  setToken(null)
}