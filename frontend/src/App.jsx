import { useEffect, useState } from 'react'
import { apiFetch, getToken, setToken } from './api'
import './App.css'

export default function App() {
  const [token, setTokenState] = useState(getToken())

  function handleLogin(newToken) {
    setToken(newToken)
    setTokenState(newToken)
  }

  function handleLogout() {
    setToken(null)
    setTokenState(null)
  }

  if (!token) {
    return <Login onLogin={handleLogin} />
  }
  return <Notes onLogout={handleLogout} />
}

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [testUsers, setTestUsers] = useState([])

  useEffect(() => {
    fetch('/api/dev/test-users')
      .then((r) => (r.ok ? r.json() : []))
      .then(setTestUsers)
      .catch(() => setTestUsers([]))
  }, [])

  async function submit(e) {
    e.preventDefault()
    setError('')

    const path = mode === 'login' ? '/auth/login' : '/auth/register'
    const res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })

    if (!res.ok) {
      setError(mode === 'login' ? 'Invalid username or password' : 'Registration failed (username taken?)')
      return
    }

    if (mode === 'register') {
      setMode('login')
      setError('Registered! Now log in.')
      return
    }

    const data = await res.json()
    onLogin(data.token)
  }

  function fillUser(u) {
    setUsername(u.username)
    setPassword(u.password)
    setMode('login')
    setError('')
  }

  return (
    <div className="auth-container">
      <h1>{mode === 'login' ? 'Log in' : 'Register'}</h1>
      <form onSubmit={submit} className="form">
        <input
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        />
        <button type="submit">{mode === 'login' ? 'Log in' : 'Register'}</button>
      </form>

      {error && <p className="error">{error}</p>}

      <p className="switch">
        {mode === 'login' ? "No account? " : 'Have an account? '}
        <button
          type="button"
          className="link"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
        >
          {mode === 'login' ? 'Register' : 'Log in'}
        </button>
      </p>

      {testUsers.length > 0 && (
        <div className="debug-users">
          <p>Test users (dev) — click to fill:</p>
          <ul>
            {testUsers.map((u) => (
              <li key={u.username}>
                <button type="button" className="link" onClick={() => fillUser(u)}>
                  {u.username} / {u.password}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
function Notes({ onLogout }) {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')

  async function loadNotes() {
    try {
      const res = await apiFetch('/notes')
      if (!res.ok) throw new Error('Failed to load')
      setNotes(await res.json())
    } catch (e) {
      if (e.message === 'UNAUTHORIZED') onLogout()
      else setError('Failed to load notes')
    }
  }

  useEffect(() => {
    loadNotes()
  }, [])

  async function addNote(e) {
    e.preventDefault()
    if (!title.trim()) return
    try {
      const res = await apiFetch('/notes', {
        method: 'POST',
        body: JSON.stringify({ title, content }),
      })
      if (!res.ok) throw new Error()
      setTitle('')
      setContent('')
      await loadNotes()
    } catch (e) {
      if (e.message === 'UNAUTHORIZED') onLogout()
      else setError('Failed to add note')
    }
  }

  async function deleteNote(id) {
    try {
      await apiFetch(`/notes/${id}`, { method: 'DELETE' })
      await loadNotes()
    } catch (e) {
      if (e.message === 'UNAUTHORIZED') onLogout()
      else setError('Failed to delete note')
    }
  }

  return (
    <div className="container">
      <div className="header">
        <h1>Notes</h1>
        <button className="logout" onClick={onLogout}>Logout</button>
      </div>

      <form onSubmit={addNote} className="form">
        <input
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button type="submit">Add note</button>
      </form>

      {error && <p className="error">{error}</p>}

      <ul className="list">
        {notes.map((n) => (
          <li key={n.id}>
            <div>
              <strong>{n.title}</strong>
              <p>{n.content}</p>
            </div>
            <button onClick={() => deleteNote(n.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  )
}