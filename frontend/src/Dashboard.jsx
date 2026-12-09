import React from 'react';
import { useAuth } from '../hooks/useAuth';
import AdminDashboard from './dashboards/AdminDashboard';
import FarmerDashboard from './dashboards/FarmerDashboard';
import CoordinatorGeneralDashboard from './dashboards/CoordinatorGeneralDashboard';
import CoordinatorPressoirDashboard from './dashboards/CoordinatorPressoirDashboard';
import CoordinatorLogistiqueDashboard from './dashboards/CoordinatorLogistiqueDashboard'; // NEW

const Dashboard = () => {
  const { user } = useAuth();

  const renderDashboard = () => {
    switch (user?.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'farmer':
        return <FarmerDashboard />;
      case 'coordinator_general':
        return <CoordinatorGeneralDashboard />;
      case 'coordinator_pressoir':
        return <CoordinatorPressoirDashboard />;
      case 'coordinator_logistique':  // NEW
        return <CoordinatorLogistiqueDashboard />;
      default:
        return <div>Unauthorized</div>;
    }
  };

  return renderDashboard();
};

export default Dashboard;