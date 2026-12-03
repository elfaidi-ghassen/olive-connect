import { Sidebar } from './Sidebar'

export function Layout({ children, currentView, onNavigate }) {
  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar currentView={currentView} onNavigate={onNavigate} />
      <main className="flex-1 p-12 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  )
}