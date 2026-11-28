import { useEffect, useState } from 'react'
import Sidebar from './Sidebar'
import Navbar from './Navbar'

function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('vms_sidebar_collapsed') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(
        'vms_sidebar_collapsed',
        sidebarCollapsed ? '1' : '0'
      )
    } catch {
      // ignore
    }
  }, [sidebarCollapsed])

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef3f9]">

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div
        className={`
          flex min-w-0 flex-1 flex-col
          ${sidebarCollapsed ? 'md:ml-0' : 'md:ml-[270px]'}
        `}
        style={{ transition: 'margin-left 180ms ease' }}
      >
        <Navbar
          sidebarCollapsed={sidebarCollapsed}
          onMenuClick={() => {
            if (sidebarCollapsed) {
              setSidebarCollapsed(false)
            } else {
              setSidebarOpen(true)
            }
          }}
          onShowSidebar={() => setSidebarCollapsed(false)}
        />

        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}

export default MainLayout
