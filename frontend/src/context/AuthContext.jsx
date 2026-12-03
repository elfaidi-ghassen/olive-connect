import { createContext, useContext, useState, useEffect } from 'react'
import { getToken, getRole, getUsername, setToken as apiSetToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize state from localStorage on mount
  useEffect(() => {
    const token = getToken()
    const role = getRole()
    const username = getUsername()
    
    if (token && role && username) {
      setUser({ username, role })
    }
    setIsLoading(false)
  }, [])

  const login = (userData) => {
    setUser({
      username: userData.username,
      role: userData.role,
    })
  }

  const logout = () => {
    apiSetToken(null) // Clears localStorage
    setUser(null)     // Updates React state immediately
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}