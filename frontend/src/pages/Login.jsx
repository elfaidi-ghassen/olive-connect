import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sprout, User, Lock, ArrowRight, ShieldCheck } from 'lucide-react'

const OLIVE_IMAGE = "https://images.unsplash.com/photo-1592069200809-90266ffaf0f5?q=80&w=1074&auto=format&fit=crop"

export function Login({ onLogin }) {
  const navigate = useNavigate()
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
      const url = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      // Check if the response is JSON before parsing
      const contentType = res.headers.get("content-type");
      let data;
      
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      }

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Invalid username or password');
        }
        
        const msg = data?.message || (mode === 'login' ? 'Login failed' : 'Registration failed');
        throw new Error(msg);
      }

      // ✅ SUCCESS FLOW - FIXED TO INCLUDE ID
      console.log("📦 Raw Auth Response:", data);
      
      // Save ALL fields including id to localStorage
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('username', data.username);
      localStorage.setItem('userId', data.id); // <-- CRITICAL FIX

      // Pass the ENTIRE response object so AuthContext gets the id
      onLogin(data); 
      
      navigate('/', { replace: true });

    } catch (err) {
      setError(err.message)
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
    <div className="h-screen flex overflow-hidden bg-white font-sans">
      {/* Left Side: Image & Branding */}
      <div className="hidden lg:flex lg:w-[55%] relative">
        <img
          src={OLIVE_IMAGE}
          alt="Olive Harvest"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        <div className="relative z-10 p-16 flex flex-col justify-end h-full text-white">
          <div className="mb-8">
            <h1 className="text-6xl font-black tracking-tighter mb-6 leading-[0.9]">
              OLIVE<span className="text-olive-400">.</span>CONNECT
            </h1>
            <p className="text-lg text-gray-200 max-w-lg leading-relaxed font-light border-l-2 border-olive-500 pl-6">
              Streamlining agricultural operations from the grove to the pressoir.
              Manage your harvest, track production, and coordinate with precision.
            </p>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-[45%] overflow-y-auto bg-gray-50">
        <div className="min-h-full flex items-center justify-center p-8 lg:p-16">
          <div className="w-full max-w-md space-y-10">

            <div className="space-y-2">
              <h2 className="text-4xl font-black text-olive-900 tracking-tight">
                {mode === 'login' ? 'Sign in.' : 'Join the Grove.'}
              </h2>
              <p className="text-gray-500 font-medium">
                {mode === 'login' ? 'Welcome back to the platform.' : 'Create your farmer profile to get started.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-6">
                <div className="group">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 group-focus-within:text-olive-600 transition-colors">Username</label>
                  <div className="relative">
                    <User className="absolute left-4 top-3.5 h-5 w-5 text-gray-400 group-focus-within:text-olive-600 transition-colors" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="input-field pl-12 py-3.5 bg-white border-2 border-gray-200 focus:border-olive-600"
                      placeholder="Enter your ID"
                      required
                    />
                  </div>
                </div>

                <div className="group">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 group-focus-within:text-olive-600 transition-colors">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-3.5 h-5 w-5 text-gray-400 group-focus-within:text-olive-600 transition-colors" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field pl-12 py-3.5 bg-white border-2 border-gray-200 focus:border-olive-600"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-800 text-sm font-medium flex items-center gap-2">
                  <ShieldCheck size={16} /> {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary py-4 text-base flex items-center justify-center gap-3 group shadow-xl shadow-olive-900/10"
              >
                {isLoading ? 'PROCESSING...' : mode === 'login' ? 'ACCESS DASHBOARD' : 'CREATE FARMER ACCOUNT'}
                {!isLoading && <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />}
              </button>
            </form>

            <div className="pt-8 border-t border-gray-200">
              <button
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
                className="text-sm font-bold text-gray-500 hover:text-olive-900 transition-colors"
              >
                {mode === 'login' ? "Don't have an account? Register as Farmer" : 'Already registered? Sign in'}
              </button>
            </div>

            {testUsers.length > 0 && mode === 'login' && (
              <div className="pt-8">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <span className="w-2 h-2 bg-olive-500 rounded-none"></span>
                  Development Access
                </p>
                <div className="grid grid-cols-1 gap-3">
                  {testUsers.map((u) => (
                    <button
                      key={u.username}
                      onClick={() => fillUser(u)}
                      className="flex items-center justify-between px-5 py-4 bg-white border-2 border-gray-100 hover:border-olive-600 hover:bg-olive-50/30 transition-all group text-left"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-1.5 h-8 ${
                          u.role === 'admin' ? 'bg-red-500' :
                          u.role?.includes('coordinator') ? 'bg-blue-500' : 'bg-olive-500'
                        }`} />
                        <div>
                          <span className="block font-bold text-gray-900">{u.username}</span>
                          <span className="text-xs font-mono text-gray-400">{u.password}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-olive-700 bg-olive-100 px-3 py-1 border border-olive-200">
                        {u.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}