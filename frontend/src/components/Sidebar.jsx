import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, Settings,
  ClipboardList, Sprout, BarChart3,
  Factory, CheckCircle, Package,
  Home, CheckSquare, CloudSun, LogOut,
  Truck, MapPin, Warehouse, // NEW icons for logistics
  TreeDeciduous,
  Bell,
  Map
} from 'lucide-react'

const menuItems = {
  admin: [
    { path: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
    { path: '/admin/users', label: 'User Management', icon: Users },
    { path: '/admin/settings', label: 'System Settings', icon: Settings },
  ],
  coordinator_general: [
    { path: '/coord-general/overview', label: 'Overview', icon: LayoutDashboard },
    { path: '/coord-general/forest-map', label: 'All Forests Map', icon: Map },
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
    { path: '/farmer/forest-map', label: 'Forest Map', icon: Map },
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
    <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r-2 border-gray-100 bg-gray-50 md:w-64">
      <div className="border-b-2 border-gray-100 p-3 md:p-8">
        <button
          aria-label="Go to dashboard"
          className="text-2xl font-black tracking-tighter text-olive-900 transition-colors hover:text-olive-700"
          onClick={() => navigate('/')}
        >
          <span className="md:hidden">O<span className="text-olive-600">.</span></span>
          <span className="hidden md:inline">OLIVE<span className="text-olive-600">.</span>CONNECT</span>
        </button>
      </div>

      <nav aria-label="Dashboard" className="flex-1 py-3 md:py-6">
        <ul className="space-y-1">
          {items.map((item) => {
            const isActive = location.pathname === item.path
            const Icon = item.icon

            return (
              <li key={item.path}>
                <button
                  aria-label={item.label}
                  onClick={() => navigate(item.path)}
                  className={`w-full justify-center text-left sidebar-link flex items-center gap-3 md:justify-start ${
                    isActive ? 'sidebar-link-active' : ''
                  }`}
                >
                  <Icon size={20} strokeWidth={2} />
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t-2 border-gray-100 p-2 md:p-6">
        <div className="mb-4 hidden md:block">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Logged in as</p>
          <p className="font-bold text-olive-900 truncate">{user.username}</p>
          <p className="text-xs text-olive-600 font-mono uppercase">{user.role}</p>
        </div>
        <button
          aria-label="Sign Out"
          title="Sign Out"
          onClick={() => {
            logout()
            navigate('/login')
          }}
          className="w-full btn-secondary flex items-center justify-center gap-2 px-2 py-2 text-xs"
        >
          <LogOut size={16} />
          <span className="hidden md:inline">Sign Out</span>
        </button>
      </div>
    </aside>
  )
}