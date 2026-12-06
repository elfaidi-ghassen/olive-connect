import { useState, useEffect, useCallback } from 'react'
import { getToken, getRole, getUsername, setToken } from '../lib/api'

export function useAuth() {
  const [user, setUser] = useState(null)

  // Initialize from storage on mount
  useEffect(() => {
    const token = getToken()
    const role = getRole()
    const username = getUsername()
    
    if (token && role && username) {
      setUser({ username, role })
    }
  }, [])

  const login = useCallback((userData) => {
    setUser({
      username: userData.username,
      role: userData.role,
    })
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  return {
    isAuthenticated: !!user,
    user,
    login,
    logout,
  }
}