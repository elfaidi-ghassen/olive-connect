import { createContext, useContext, useState, useEffect } from 'react'
import { getToken, getRole, getUsername, setToken as apiSetToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    const role = getRole()
    const username = getUsername()
    
    if (token && role && username) {
      setUser({ username, role })
    } else {
      if (token) apiSetToken(null)
    }
    setIsLoading(false)
  }, [])

  const login = (userData) => {
      console.log("Context Login Called:", userData); // Debug log

    // Ensure we always have a role
    const role = userData.role || 'farmer'
    setUser({
      username: userData.username,
      role: role,
    })
  }

  const logout = () => {
    apiSetToken(null)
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