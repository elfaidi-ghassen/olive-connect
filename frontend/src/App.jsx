import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'

// Dashboard Stubs
import { AdminDashboard } from './pages/dashboards/AdminDashboard'
import { FarmerDashboard } from './pages/dashboards/FarmerDashboard'
import { CoordinatorGeneralDashboard } from './pages/dashboards/CoordinatorGeneralDashboard'
import { CoordinatorPressoirDashboard } from './pages/dashboards/CoordinatorPressoirDashboard'

// 1. Protected Layout Component
function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

// 2. Role-Based Dashboard Component
function RoleBasedDashboard() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  switch (user.role) {
    case 'admin': return <AdminDashboard />
    case 'coordinator_general': return <CoordinatorGeneralDashboard />
    case 'coordinator_pressoir': return <CoordinatorPressoirDashboard />
    default: return <FarmerDashboard />
  }
}

// 3. Define Routes
const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginWrapper />, // Wrapper to access context
  },
  {
    element: <ProtectedLayout />,
    children: [
      {
        path: '/',
        element: <RoleBasedDashboard />,
      },
      {
        path: '/tasks',
        element: <div className="p-8"><h1 className="text-3xl font-black">TASKS MODULE</h1></div>,
      },
    ],
  },
])

// Wrapper to pass login function to Login page
function LoginWrapper() {
  const { login } = useAuth()
  return <Login onLogin={login} />
}

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}