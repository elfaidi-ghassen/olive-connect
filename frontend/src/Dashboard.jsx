import { getRole, getUsername } from './api'

export default function Dashboard({ onLogout, onViewNotes }) {
  const role = getRole()
  const username = getUsername()

  // Role-specific content renderer
  function renderRoleContent() {
    switch (role) {
      case 'admin':
        return (
          <div className="dashboard-content admin-dashboard">
            <h2>👑 Admin Dashboard</h2>
            <div className="features-grid">
              <div className="feature-card">
                <h3>User Management</h3>
                <p>Manage all users and their roles</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>System Statistics</h3>
                <p>View system-wide analytics</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>All Notes</h3>
                <p>Access all notes across the system</p>
                <button onClick={onViewNotes}>View Notes</button>
              </div>
            </div>
          </div>
        )
      
      case 'coordinator_general':
        return (
          <div className="dashboard-content coordinator-dashboard">
            <h2>📋 Coordinator General Dashboard</h2>
            <div className="features-grid">
              <div className="feature-card">
                <h3>Manage Farmers</h3>
                <p>Oversee farmer activities and assignments</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>Coordinate Operations</h3>
                <p>Plan and coordinate daily operations</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>Reports</h3>
                <p>Generate and view operational reports</p>
                <button disabled>Coming Soon</button>
              </div>
            </div>
          </div>
        )
      
      case 'coordinator_pressoir':
        return (
          <div className="dashboard-content pressoir-dashboard">
            <h2>🏭 Pressoir Coordinator Dashboard</h2>
            <div className="features-grid">
              <div className="feature-card">
                <h3>Manage Pressoir</h3>
                <p>Oversee pressoir operations</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>Track Production</h3>
                <p>Monitor production metrics</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>Quality Control</h3>
                <p>Manage quality assurance processes</p>
                <button disabled>Coming Soon</button>
              </div>
            </div>
          </div>
        )
      
      case 'farmer':
      default:
        return (
          <div className="dashboard-content farmer-dashboard">
            <h2>🌾 Farmer Dashboard</h2>
            <div className="features-grid">
              <div className="feature-card">
                <h3>My Notes</h3>
                <p>View and manage your personal notes</p>
                <button onClick={onViewNotes}>View Notes</button>
              </div>
              <div className="feature-card">
                <h3>Submit Reports</h3>
                <p>Submit daily/weekly activity reports</p>
                <button disabled>Coming Soon</button>
              </div>
              <div className="feature-card">
                <h3>View Tasks</h3>
                <p>Check assigned tasks and deadlines</p>
                <button disabled>Coming Soon</button>
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="container">
      <div className="header">
        <h1>Welcome, {username}</h1>
        <div className="user-info">
          <span className="role-badge">{role}</span>
          <button className="logout" onClick={onLogout}>Logout</button>
        </div>
      </div>

      <div className="dashboard">
        <div className="dashboard-header">
          <p className="dashboard-welcome">
            You are logged in as <strong>{role}</strong>
          </p>
        </div>
        {renderRoleContent()}
      </div>
    </div>
  )
}