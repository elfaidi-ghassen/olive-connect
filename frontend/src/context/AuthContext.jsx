import { createContext, useContext, useState, useEffect } from 'react'
import { getToken, getRole, getUsername, setToken as apiSetToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const role = localStorage.getItem('role')
    const username = localStorage.getItem('username')
    const id = localStorage.getItem('userId')

    console.log("🔍 Auth Init Check:", { 
      hasToken: !!token, 
      role, 
      username, 
      userIdFromStorage: id 
    })

    // Only restore if ALL fields are present and valid
    if (token && role && username && id && id !== 'undefined' && token !== 'dummy-token-for-test') {
      setUser({ id, username, role })
      console.log("✅ User restored successfully with ID:", id)
    } else {
      console.warn("❌ Incomplete auth data found. Clearing storage...")
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      localStorage.removeItem('username')
      localStorage.removeItem('userId')
      apiSetToken(null)
    }
    
    setIsLoading(false)
  }, [])

  const login = (userData) => {
    console.log("🔑 Login Payload Received:", userData)

    // Validate that ID exists before saving
    if (!userData.id || userData.id === 'undefined') {
      console.error("❌ CRITICAL: Backend returned invalid/missing ID!", userData)
      return
    }

    // Save all fields atomically
    localStorage.setItem('token', userData.token)
    localStorage.setItem('role', userData.role)
    localStorage.setItem('username', userData.username)
    localStorage.setItem('userId', userData.id)

    const newUser = {
      id: userData.id,
      username: userData.username,
      role: userData.role || 'farmer',
    }

    setUser(newUser)
    console.log("✅ User state updated:", newUser)
  }

  const logout = () => {
    console.log("🚪 Logging out - clearing all auth data")
    apiSetToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('username')
    localStorage.removeItem('userId')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}