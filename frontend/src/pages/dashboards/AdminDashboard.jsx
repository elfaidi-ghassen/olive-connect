export function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage users, system settings, and view analytics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* TODO: User Management Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">User Management</h3>
          <p className="text-gray-600 text-sm mb-4">
            Create, update, and manage user accounts and roles
          </p>
          <div className="text-sm text-gray-400 italic">Coming soon...</div>
        </div>

        {/* TODO: System Analytics Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">System Analytics</h3>
          <p className="text-gray-600 text-sm mb-4">
            View platform-wide statistics and performance metrics
          </p>
          <div className="text-sm text-gray-400 italic">Coming soon...</div>
        </div>

        {/* TODO: All Notes Access Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">All Notes</h3>
          <p className="text-gray-600 text-sm mb-4">
            Access and manage all notes across the platform
          </p>
          <div className="text-sm text-gray-400 italic">Coming soon...</div>
        </div>
      </div>
    </div>
  )
}