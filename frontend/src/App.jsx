import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'

export default function App() {
  const { isAuthenticated, user, login, logout, isLoading } = useAuth()
  const [currentView, setCurrentView] = useState('dashboard')

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 font-mono text-olive-900">INITIALIZING...</div>
  }

  if (!isAuthenticated) {
    return <Login onLogin={login} />
  }

  return (
    <Layout currentView={currentView} onNavigate={setCurrentView}>
      <Dashboard currentView={currentView} />
    </Layout>
  )
}