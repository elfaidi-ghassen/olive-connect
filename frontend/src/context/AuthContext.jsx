import { createContext, useContext, useState, useEffect } from 'react'
import { getToken, getRole, getUsername, setToken as apiSetToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // 1. Check what is actually in localStorage
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const username = localStorage.getItem('username');

    console.log("🔍 Storage Check:", { 
      hasToken: !!token, 
      role: role, 
      username: username 
    });

    if (token && role && username && token !== 'dummy-token-for-test') {
      setUser({ username, role });
      console.log("✅ User restored from storage");
    } else {
      console.log("❌ Storage incomplete or invalid. Clearing...");
      apiSetToken(null);
    }
    
    setIsLoading(false);
  }, []);

  const login = (userData) => {
    console.log("🔑 Logging in:", userData.username);
    
    // FIX: Save the REAL token from the backend response
    if (userData.token) {
        localStorage.setItem('token', userData.token);
    }
    
    localStorage.setItem('role', userData.role || 'farmer');
    localStorage.setItem('username', userData.username);

    setUser({
      username: userData.username,
      role: userData.role || 'farmer',
    });
  };

  const logout = () => {
    console.log("🚪 Logging out");
    apiSetToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}