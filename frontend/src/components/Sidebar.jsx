import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, Settings,
  ClipboardList, Sprout, BarChart3,
  Factory, CheckCircle, Package,
  Home, CheckSquare, CloudSun, LogOut,
  Truck, MapPin, Warehouse, // NEW icons for logistics
  TreeDeciduous,
  Bell
} from 'lucide-react'

const menuItems = {
  admin: [
    { path: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
    { path: '/admin/users', label: 'User Management', icon: Users },
    { path: '/admin/settings', label: 'System Settings', icon: Settings },
  ],
  coordinator_general: [
    { path: '/coord-general/overview', label: 'Overview', icon: LayoutDashboard },
    { path: '/coord-general/harvest-plans', label: 'Harvest Plans', icon: ClipboardList },
    { path: '/coord-general/staff', label: 'Staff Management', icon: Users },
    { path: '/coord-general/farmers', label: 'Farmers', icon: Sprout },
    { path: '/coord-general/reports', label: 'Reports', icon: BarChart3 },
  ],
  coordinator_pressoir: [
    { path: '/', label: 'Production', icon: Factory },
    { path: '/pressoir/harvest-plans', label: 'Harvest Plans', icon: ClipboardList },
    { path: '/pressoir/quality', label: 'Quality Control', icon: CheckCircle },
    { path: '/pressoir/inventory', label: 'Inventory', icon: Package },
  ],
  coordinator_logistique: [ // NEW
    { path: '/logistics/overview', label: 'Overview', icon: Truck },
    { path: '/logistics/harvest-plans', label: 'Harvest Plans', icon: ClipboardList },
    { path: '/logistics/shipments', label: 'Shipments', icon: Package },
    { path: '/logistics/routes', label: 'Routes & Maps', icon: MapPin },
    { path: '/logistics/warehouse', label: 'Warehouse', icon: Warehouse },
  ],
  farmer: [
    { path: '/farmer/overview', label: 'Field Overview', icon: LayoutDashboard },
    { path: '/farmer/groves', label: 'My Groves', icon: TreeDeciduous },
    { path: '/farmer/harvests', label: 'Harvest Plans', icon: ClipboardList }, // NEW
    { path: '/farmer/alerts', label: 'Requests & Alerts', icon: Bell }

  ],
}

export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  if (!user) return null;

  const items = menuItems[user.role] || menuItems.farmer
  const IconComponent = LogOut // For the logout button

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
            const Icon = item.icon

            return (
              <li key={item.path}>
                <button
                  onClick={() => navigate(item.path)}
                  className={`w-full text-left sidebar-link flex items-center gap-3 ${
                    isActive ? 'sidebar-link-active' : ''
                  }`}
                >
                  <Icon size={20} strokeWidth={2} />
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
          className="w-full btn-secondary text-xs py-2 flex items-center justify-center gap-2"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}