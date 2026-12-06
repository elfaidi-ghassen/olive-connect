import { useAuth } from '../hooks/useAuth'

const roleColors = {
  admin: 'bg-red-100 text-red-800 border-red-200',
  coordinator_general: 'bg-blue-100 text-blue-800 border-blue-200',
  coordinator_pressoir: 'bg-orange-100 text-orange-800 border-orange-200',
  farmer: 'bg-olive-100 text-olive-800 border-olive-200',
}

const roleLabels = {
  admin: 'Admin',
  coordinator_general: 'Coordinator General',
  coordinator_pressoir: 'Pressoir Coordinator',
  farmer: 'Farmer',
}

export function Header({ onNavigate }) {
  const { user, logout } = useAuth()

  if (!user) return null

  const badgeColor = roleColors[user.role] || roleColors.farmer
  const roleLabel = roleLabels[user.role] || user.role

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-4">
            <button
              onClick={() => onNavigate('dashboard')}
              className="text-xl font-bold text-gray-900 hover:text-olive-600 transition-colors"
            >
              Olive Connect
            </button>
          </div>

          <div className="flex items-center gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium border ${badgeColor}`}>
              {roleLabel}
            </span>
            
            <span className="text-sm text-gray-600">
              {user.username}
            </span>

            <button
              onClick={logout}
              className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 
                       hover:bg-red-50 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}