import { useAuth } from '../context/AuthContext'
import { AdminDashboard } from './dashboards/AdminDashboard'
import { FarmerDashboard } from './dashboards/FarmerDashboard'
import { CoordinatorGeneralDashboard } from './dashboards/CoordinatorGeneralDashboard'
import { CoordinatorPressoirDashboard } from './dashboards/CoordinatorPressoirDashboard'

export function Dashboard({ currentView }) {
  const { user } = useAuth()

  if (!user) return null

  switch (user.role) {
    case 'admin':
      return <AdminDashboard />
    case 'coordinator_general':
      return <CoordinatorGeneralDashboard />
    case 'coordinator_pressoir':
      return <CoordinatorPressoirDashboard />
    case 'farmer':
    default:
      return <FarmerDashboard />
  }
}