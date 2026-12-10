import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'
import { Toaster } from 'sonner'

// Dashboard Imports
import { AdminDashboard } from './pages/dashboards/AdminDashboard'
import { FarmerDashboard } from './pages/dashboards/FarmerDashboard'
import { CoordinatorGeneralDashboard } from './pages/dashboards/CoordinatorGeneralDashboard'
import { CoordinatorHarvestPlans } from './pages/dashboards/CoordinatorHarvestPlans'
import { CoordinatorStaff } from './pages/dashboards/CoordinatorStaff'
import { CoordinatorFarmers } from './pages/dashboards/CoordinatorFarmers'
import { CoordinatorPressoirDashboard } from './pages/dashboards/CoordinatorPressoirDashboard'
import { CoordinatorLogistiqueDashboard } from './pages/dashboards/CoordinatorLogistiqueDashboard'
import { AdminOverview } from './pages/dashboards/AdminOverview'
import { FarmerOverview } from './pages/dashboards/FarmerOverview'
import { FarmerHarvests } from './pages/dashboards/FarmerHarvests'
import { FarmerAlerts } from './pages/dashboards/FarmerAlerts' // ✅ NEW IMPORT

const FarmerForestMap = lazy(() => import('./pages/dashboards/FarmerForestMap')
  .then(({ FarmerForestMap: ForestMap }) => ({ default: ForestMap })));
const CoordinatorForestMap = lazy(() => import('./pages/dashboards/CoordinatorForestMap')
  .then(({ CoordinatorForestMap: ForestMap }) => ({ default: ForestMap })));

function ProtectedLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 font-mono text-olive-900">INITIALIZING...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

function RoleBasedDashboard() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;

  switch (user.role) {
    case 'admin':
      return <Navigate to="/admin/overview" replace />;
    case 'coordinator_general':
      return <Navigate to="/coord-general/overview" replace />;
    case 'coordinator_logistique':
      return <Navigate to="/logistics/overview" replace />;
    case 'coordinator_pressoir':
      return <CoordinatorPressoirDashboard />;
    case 'farmer':
      return <Navigate to="/farmer/overview" replace />;
    default:
      return <FarmerDashboard />;
  }
}

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginWrapper />,
  },
  {
    element: <ProtectedLayout />,
    children: [
      { path: '/', element: <RoleBasedDashboard /> },

      // Admin Routes
      { path: '/admin/users', element: <AdminDashboard /> },
      { path: '/admin/overview', element: <AdminOverview /> },
      { path: '/admin/settings', element: <div className="p-8"><h1 className="text-3xl font-black">SYSTEM SETTINGS</h1></div> },

      // Coordinator General Routes
      { path: '/coord-general/overview', element: <CoordinatorGeneralDashboard /> },
      {
        path: '/coord-general/forest-map',
        element: (
          <Suspense fallback={<div className="p-8 text-sm font-semibold text-olive-900">Loading forest map…</div>}>
            <CoordinatorForestMap />
          </Suspense>
        ),
      },
      { path: '/coord-general/harvest-plans', element: <CoordinatorHarvestPlans /> },
      { path: '/coord-general/staff', element: <CoordinatorStaff /> },
      { path: '/coord-general/farmers', element: <CoordinatorFarmers /> },
      { path: '/coord-general/reports', element: <div className="p-8"><h1 className="text-3xl font-black">OPERATIONAL REPORTS</h1></div> },

      // Logistics Routes
      { path: '/logistics/overview', element: <CoordinatorLogistiqueDashboard /> },
      { path: '/logistics/harvest-plans', element: <CoordinatorHarvestPlans /> },
      // Pressoir Routes
      { path: '/pressoir/harvest-plans', element: <CoordinatorHarvestPlans /> },
      { path: '/pressoir/quality', element: <div className="p-8"><h1 className="text-3xl font-black">QUALITY CONTROL</h1></div> },
      { path: '/pressoir/inventory', element: <div className="p-8"><h1 className="text-3xl font-black">INVENTORY LOG</h1></div> },

      // Farmer Routes - UPDATED WITH ALERTS
      { path: '/farmer/overview', element: <FarmerOverview /> },
      { path: '/farmer/groves', element: <FarmerDashboard /> },
      {
        path: '/farmer/forest-map',
        element: (
          <Suspense fallback={<div className="p-8 text-sm font-semibold text-olive-900">Loading forest map…</div>}>
            <FarmerForestMap />
          </Suspense>
        ),
      },
      { path: '/farmer/harvests', element: <FarmerHarvests /> },
      { path: '/farmer/alerts', element: <FarmerAlerts /> }, // ✅ NEW ROUTE
      { path: '/farmer/tasks', element: <div className="p-8"><h1 className="text-3xl font-black">MY TASKS</h1></div> },
      { path: '/farmer/weather', element: <div className="p-8"><h1 className="text-3xl font-black">WEATHER ALERTS</h1></div> },
    ],
  },
]);

function LoginWrapper() {
  const { login } = useAuth();
  return <Login onLogin={login} />;
}

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster
        position="top-right"
        richColors
        theme="light"
        toastOptions={{
          style: {
            fontFamily: 'sans-serif',
            fontWeight: '600',
            border: '2px solid #e5e7eb',
            borderRadius: '0px',
          }
        }}
      />
    </AuthProvider>
  );
}