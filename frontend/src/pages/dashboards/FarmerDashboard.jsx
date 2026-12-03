export function FarmerDashboard() {
  return (
    <div className="space-y-8">
      <header className="border-b-2 border-gray-100 pb-6">
        <h1 className="text-4xl font-black text-olive-900 tracking-tight">FARMER DASHBOARD</h1>
        <p className="text-gray-500 mt-2 font-medium">Daily operations and field management</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="panel">
          <h3 className="text-lg font-bold text-olive-900 mb-2 uppercase">Field Notes</h3>
          <p className="text-gray-600 text-sm mb-6 leading-relaxed">
            Record daily observations about crop health and soil conditions.
          </p>
          <button className="btn-primary w-full">View Notes</button>
        </div>

        <div className="panel">
          <h3 className="text-lg font-bold text-olive-900 mb-2 uppercase">Submit Report</h3>
          <p className="text-gray-600 text-sm mb-6 leading-relaxed">
            Send weekly yield estimates to the general coordinator.
          </p>
          <button className="btn-secondary w-full">Start Report</button>
        </div>

        <div className="panel">
          <h3 className="text-lg font-bold text-olive-900 mb-2 uppercase">Active Tasks</h3>
          <p className="text-gray-600 text-sm mb-6 leading-relaxed">
            You have 3 pending tasks assigned by your coordinator.
          </p>
          <div className="text-xs font-mono text-olive-600 bg-olive-50 p-2 inline-block border border-olive-200">
            NEXT: Harvest Block A
          </div>
        </div>
      </div>
    </div>
  )
}
