import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'

const menuItems = {
  admin: [
    { path: '/', label: 'Overview', icon: '📊' },
    { path: '/admin/users', label: 'User Management', icon: '👥' },
    { path: '/admin/settings', label: 'System Settings', icon: '⚙️' },
  ],
  coordinator_general: [
    { path: '/', label: 'Operations', icon: '📋' },
    { path: '/coord-general/farmers', label: 'Farmers', icon: '🌾' },
    { path: '/coord-general/reports', label: 'Reports', icon: '📈' },
  ],
  coordinator_pressoir: [
    { path: '/', label: 'Production', icon: '🏭' },
    { path: '/pressoir/quality', label: 'Quality Control', icon: '✅' },
    { path: '/pressoir/inventory', label: 'Inventory', icon: '📦' },
  ],
  farmer: [
    { path: '/', label: 'My Dashboard', icon: '🏠' },
    { path: '/farmer/tasks', label: 'Assigned Tasks', icon: '📝' },
    { path: '/farmer/weather', label: 'Weather & Alerts', icon: '🌤️' },
  ],
}

export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  
  if (!user) return null;

  const items = menuItems[user.role] || menuItems.farmer

  return (
    <aside className="w-64 bg-gray-50 border-r-2 border-gray-100 flex flex-col h-screen sticky top-0">
      <div className="p-8 border-b-2 border-gray-100">
        <h1 
          className="text-2xl font-black tracking-tighter text-olive-900 cursor-pointer hover:text-olive-700 transition-colors" 
          onClick={() => navigate('/')}
        >
          OLIVE<span className="text-olive-600">.</span>CONNECT
        </h1>
      </div>

      <nav className="flex-1 py-6">
        <ul className="space-y-1">
          {items.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <li key={item.path}>
                <button
                  onClick={() => navigate(item.path)}
                  className={`w-full text-left sidebar-link ${
                    isActive ? 'sidebar-link-active' : ''
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="p-6 border-t-2 border-gray-100">
        <div className="mb-4">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Logged in as</p>
          <p className="font-bold text-olive-900 truncate">{user.username}</p>
          <p className="text-xs text-olive-600 font-mono uppercase">{user.role}</p>
        </div>
        <button
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="w-full btn-secondary text-xs py-2"
        >
          Sign Out
        </button>
      </div>
    </aside>
  )
}