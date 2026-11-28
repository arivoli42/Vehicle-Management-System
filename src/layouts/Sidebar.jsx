import {
  MdDashboard,
  MdDirectionsCar,
  MdPeople,
  MdMap,
  MdLocalGasStation,
  MdDescription,
  MdPayments,
  MdAssignmentInd,
  MdFolder,
  MdSettings,
  MdStorage,
  MdToll,
  MdHealthAndSafety,
  MdMenuOpen,
  MdElectricCar,
} from 'react-icons/md'

import { NavLink, useNavigate } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext'

const menuSections = [
  {
    title: 'GENERAL',
    items: [
      { name: 'Dashboard', path: '/', icon: MdDashboard },
    ],
  },
  {
    title: 'FLEET MANAGEMENT',
    items: [
      { name: 'Vehicle', path: '/vehicle', icon: MdDirectionsCar },
      { name: 'Drivers', path: '/drivers', icon: MdPeople },
      { name: 'Vehicle Assignments', path: '/vehicle-assignments', icon: MdAssignmentInd },
      { name: 'Trip Logs', path: '/trip-logs', icon: MdMap },
      { name: 'Fuel Logs', path: '/fuel-logs', icon: MdLocalGasStation },
      { name: 'Toll Logs', path: '/toll-logs', icon: MdToll },
    ],
  },
  {
    title: 'MAINTENANCE',
    items: [
      { name: 'Service Logs', path: '/service-records', icon: MdDescription },
      { name: 'Insurance', path: '/insurance', icon: MdHealthAndSafety },
    ],
  },
  {
    title: 'DOCUMENTS & FINANCE',
    items: [
      { name: 'Expense Claims', path: '/expense-claims', icon: MdPayments },
      { name: 'Vehicle Documents', path: '/vehicle-documents', icon: MdFolder },
    ],
  },
  {
    title: 'MASTER DATA',
    items: [
      { name: 'Master Data', path: '/master-data', icon: MdStorage },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { name: 'Settings', path: '/settings', icon: MdSettings },
    ],
  },
]

function Sidebar({
  isOpen = false,
  onClose = () => {},
  collapsed = false,
  onToggleCollapse = () => {},
}) {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const brandName = (settings?.company_name || 'Shakthi Solar').toUpperCase()
  const brandTagline = settings?.company_tagline || 'Fleet Management System'

  return (
    <>
      <div
        onClick={onClose}
        className={`
          fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]
          transition-opacity duration-200 md:hidden
          ${isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}
        `}
      />

      <aside
        className={`
          fixed left-0 top-0 bottom-0 z-[90]
          flex w-[270px] flex-col overflow-hidden
          bg-[#0c1730] text-white
          shadow-[4px_0_15px_rgba(0,0,0,0.08)]
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          ${collapsed ? 'md:-translate-x-full' : 'md:translate-x-0'}
        `}
        style={{ transition: 'transform 180ms ease' }}
      >
        {/* Brand header — same height as Navbar (95px) so bottom border aligns */}
        <div
          className="
            flex h-[95px] shrink-0 items-center
            border-b border-white/10
            px-3
          "
        >
          <div className="flex w-full items-center gap-2.5">
            <div className="electric-car-logo group relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#3d6fa8] bg-gradient-to-br from-[#24518a] via-[#1b4275] to-[#122e55] shadow-[0_4px_20px_rgba(59,130,246,0.22)]">
              <div className="absolute inset-0 rounded-xl bg-[#3b82f6]/15 animate-pulse" />
              <div className="electric-shine" />
              <MdElectricCar
                size={26}
                className="electric-car relative z-10 text-[#8ec5ff] drop-shadow-[0_0_5px_rgba(96,165,250,0.5)]"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold leading-tight tracking-[0.06em] text-white">
                {brandName}
              </p>
              <p className="mt-0.5 truncate text-[9px] font-medium leading-snug tracking-[0.06em] text-[#9fb4d2]">
                {brandTagline}
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleCollapse}
              title="Hide menu"
              className="
                group hidden h-9 w-9 shrink-0 items-center justify-center
                rounded-xl border border-white/10 bg-white/5 text-slate-300
                transition-all duration-150
                hover:border-blue-400/50 hover:bg-blue-600/25 hover:text-white
                md:flex
              "
            >
              <MdMenuOpen
                size={20}
                className="rotate-180 transition-transform duration-150 group-hover:scale-110"
              />
            </button>
          </div>
        </div>

        <nav className="sidebar-navigation flex-1 overflow-y-auto px-4 pb-4 pt-4">
          <div className="space-y-6">
            {menuSections.map((section) => (
              <div key={section.title} className="space-y-1.5">
                <div className="px-3 pb-1.5 pt-1">
                  <p className="text-[10px] font-bold tracking-[0.16em] text-slate-500">
                    {section.title}
                  </p>
                </div>

                {section.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      onClick={(event) => {
                        // SPA navigation only — never full page load / HTML download
                        event.preventDefault()
                        onClose()
                        navigate(item.path)
                      }}
                      className={({ isActive }) => `
                        group relative flex h-12 w-full items-center gap-4
                        overflow-hidden rounded-xl px-4 text-[15px]
                        transition-all duration-200
                        ${
                          isActive
                            ? `
                              bg-gradient-to-r from-[#2167f3] via-[#2469ee] to-[#174fc2]
                              font-semibold text-white
                              shadow-[0_6px_18px_rgba(33,103,243,0.28)]
                              before:absolute before:left-0 before:top-1/2
                              before:h-7 before:w-1 before:-translate-y-1/2
                              before:rounded-r-full before:bg-white
                              before:shadow-[0_0_8px_rgba(255,255,255,0.8)]
                            `
                            : `
                              text-slate-300
                              hover:bg-[#142440] hover:text-white
                              hover:shadow-[inset_3px_0_0_rgba(33,103,243,0.5)]
                            `
                        }
                      `}
                    >
                      <Icon
                        size={21}
                        className="relative z-10 shrink-0 transition-transform duration-200 group-hover:scale-105"
                      />
                      <span className="relative z-10 truncate">{item.name}</span>
                    </NavLink>
                  )
                })}
              </div>
            ))}
          </div>
        </nav>

        <div className="shrink-0 border-t border-white/10 px-5 py-4 text-center">
          <p className="text-[12px] text-slate-400">Vehicle Management System</p>
          <p className="mt-1 text-[11px] text-slate-500">Version 1.0.0</p>
        </div>

        <style>{`
          .sidebar-navigation {
            scrollbar-width: thin;
            scrollbar-color: #000080 #101d35;
          }
          .sidebar-navigation::-webkit-scrollbar { width: 7px; }
          .sidebar-navigation::-webkit-scrollbar-track {
            background: #101d35;
            border-radius: 999px;
          }
          .sidebar-navigation::-webkit-scrollbar-thumb {
            background: linear-gradient(to bottom, #3b82f6, #2167f3, #174fc2);
            border-radius: 999px;
            border: 1px solid #101d35;
            box-shadow: 0 0 6px rgba(33, 103, 243, 0.35);
          }
          .sidebar-navigation::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(to bottom, #60a5fa, #3b82f6, #2167f3);
            box-shadow: 0 0 9px rgba(59, 130, 246, 0.55);
          }

          .electric-car {
            animation: electricCarFloat 2.2s ease-in-out infinite;
            transition: all 0.3s ease;
          }
          .electric-car-logo:hover .electric-car {
            transform: scale(1.15);
            color: #bfddff;
            filter: drop-shadow(0 0 10px rgba(96, 165, 250, 0.95));
          }
          .electric-shine {
            position: absolute;
            top: -20px;
            left: -30px;
            width: 12px;
            height: 90px;
            transform: rotate(25deg);
            background: rgba(255, 255, 255, 0.18);
            animation: electricShine 3s ease-in-out infinite;
          }
          @keyframes electricCarFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-2px); }
          }
          @keyframes electricShine {
            0% { left: -35px; opacity: 0; }
            20% { opacity: 1; }
            50% { opacity: 0.4; }
            100% { left: 60px; opacity: 0; }
          }
        `}</style>
      </aside>
    </>
  )
}

export default Sidebar
