import React from 'react';
import { Truck, Package, MapPin, ClipboardList } from 'lucide-react';

const CoordinatorLogistiqueDashboard = () => {
  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-2 text-black">Logistics Dashboard</h1>
      <p className="text-gray-600 mb-8">Manage transportation and distribution operations</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Quick Stats */}
        <div className="card p-6">
          <Truck className="w-8 h-8 mb-3 text-[#556B2F]" />
          <h3 className="text-lg font-semibold mb-1">Active Shipments</h3>
          <p className="text-3xl font-bold">0</p>
        </div>

        <div className="card p-6">
          <Package className="w-8 h-8 mb-3 text-[#556B2F]" />
          <h3 className="text-lg font-semibold mb-1">Pending Deliveries</h3>
          <p className="text-3xl font-bold">0</p>
        </div>

        <div className="card p-6">
          <MapPin className="w-8 h-8 mb-3 text-[#556B2F]" />
          <h3 className="text-lg font-semibold mb-1">Routes Today</h3>
          <p className="text-3xl font-bold">0</p>
        </div>

        <div className="card p-6">
          <ClipboardList className="w-8 h-8 mb-3 text-[#556B2F]" />
          <h3 className="text-lg font-semibold mb-1">Completed</h3>
          <p className="text-3xl font-bold">0</p>
        </div>
      </div>
    </div>
  );
};

export default CoordinatorLogistiqueDashboard;