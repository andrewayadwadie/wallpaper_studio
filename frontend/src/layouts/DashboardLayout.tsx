import { useState } from 'react'
import { Outlet } from '@tanstack/react-router'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export default function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="min-h-screen bg-brand-bg flex">
      {/* Desktop sidebar (always visible ≥ md) */}
      <div className="hidden md:flex flex-shrink-0 fixed inset-y-0 start-0 z-30 w-16">
        <Sidebar />
      </div>

      {/* Mobile overlay drawer */}
      {drawerOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
            onClick={() => setDrawerOpen(false)}
          />
          {/* Drawer panel */}
          <div className="fixed inset-y-0 start-0 z-50 w-16 md:hidden flex animate-in slide-in-from-start duration-300">
            <Sidebar onClose={() => setDrawerOpen(false)} />
          </div>
        </>
      )}

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0 md:ms-16">
        <div className="sticky top-0 z-20">
          <TopBar onMenuClick={() => setDrawerOpen(true)} />
        </div>

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
