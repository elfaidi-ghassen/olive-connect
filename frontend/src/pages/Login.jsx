import { useState, useEffect } from 'react'
import { register } from '../lib/api'

export function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [testUsers, setTestUsers] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetch('/api/dev/test-users')
      .then((r) => (r.ok ? r.json() : []))
      .then(setTestUsers)
      .catch(() => setTestUsers([]))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        })
        
        if (!res.ok) throw new Error('Login failed')
        
        const data = await res.json()
        onLogin({ username: data.username, role: data.role })
      } else {
        await register(username, password, 'farmer')
        setMode('login')
        setError('Registration successful! Please log in.')
      }
    } catch (err) {
      setError(
        mode === 'login' 
          ? 'Invalid username or password' 
          : 'Registration failed (username may be taken)'
      )
    } finally {
      setIsLoading(false)
    }
  }

  function fillUser(u) {
    setUsername(u.username)
    setPassword(u.password)
    setMode('login')
    setError('')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white border-2 border-gray-100 p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,0.05)]">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-black text-olive-900 tracking-tighter mb-2">
              OLIVE.CONNECT
            </h1>
            <p className="text-gray-500 font-mono text-sm uppercase tracking-widest">
              {mode === 'login' ? 'Secure Access' : 'New Registration'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="ENTER USERNAME"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="ENTER PASSWORD"
                required
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary"
            >
              {isLoading ? 'PROCESSING...' : mode === 'login' ? 'SIGN IN' : 'REGISTER'}
            </button>
          </form>

          <div className="mt-8 text-center border-t-2 border-gray-100 pt-6">
            <button
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login')
                setError('')
              }}
              className="text-xs font-bold text-olive-600 hover:text-olive-800 uppercase tracking-widest"
            >
              {mode === 'login' 
                ? "Need an account? Register" 
                : 'Have an account? Sign in'}
            </button>
          </div>

          {testUsers.length > 0 && (
            <div className="mt-8 pt-6 border-t-2 border-dashed border-gray-200">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 text-center">
                Development Access
              </p>
              <div className="space-y-2">
                {testUsers.map((u) => (
                  <button
                    key={u.username}
                    onClick={() => fillUser(u)}
                    className="w-full text-left px-4 py-2 text-sm bg-gray-50 hover:bg-olive-50 
                             border border-gray-200 hover:border-olive-300 transition-colors text-gray-700 font-mono"
                  >
                    <span className="font-bold">{u.username}</span>
                    <span className="text-gray-400 mx-2">/</span>
                    <span className="text-gray-500">{u.password}</span>
                    {u.role && (
                      <span className="ml-2 text-xs text-olive-600 font-sans">({u.role})</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}