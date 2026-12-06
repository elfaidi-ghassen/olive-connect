export function CoordinatorGeneralDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Coordinator General Dashboard</h1>
        <p className="text-gray-600 mt-2">Oversee operations, manage farmers, and generate reports</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* TODO: Manage Farmers Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Manage Farmers</h3>
          <p className="text-gray-600 text-sm mb-4">
            View and manage farmer profiles, assignments, and performance
          </p>
          <div className="text-sm text-gray-400 italic">Coming soon...</div>
        </div>

        {/* TODO: Coordinate Operations Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Coordinate Operations</h3>
          <p className="text-gray-600 text-sm mb-4">
            Plan and coordinate daily farming operations and logistics
          </p>
          <div className="text-sm text-gray-400 italic">Coming soon...</div>
        </div>

        {/* TODO: Reports Card */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Reports</h3>
          <p className="text-gray-600 text-sm mb-4">
            Generate and view operational reports and analytics
          </p>
          <div className="text-sm text-gray-400 italic">Coming soon...</div>
        </div>
      </div>
    </div>
  )
}