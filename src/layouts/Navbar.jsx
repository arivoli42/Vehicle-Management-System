import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MdSearch,
  MdCalendarToday,
  MdAccessTime,
  MdDarkMode,
  MdLightMode,
  MdNotifications,
  MdKeyboardArrowDown,
  MdMenu,
  MdMenuOpen,
  MdSettings,
  MdLogout,
  MdPerson,
  MdClose,
  MdCircle,
  MdNotificationsNone,
  MdCheckCircle,
  MdInfo,
  MdWarning,
} from 'react-icons/md'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { supabase } from '../lib/supabase'

const MODULE_LINKS = [
  { label: 'Dashboard', path: '/', keywords: ['home', 'overview', 'dashboard'] },
  { label: 'Vehicles', path: '/vehicle', keywords: ['vehicle', 'vehicles', 'car', 'fleet'] },
  { label: 'Drivers', path: '/drivers', keywords: ['driver', 'drivers'] },
  { label: 'Trip Logs', path: '/trip-logs', keywords: ['trip', 'trips', 'trip logs'] },
  { label: 'Fuel Logs', path: '/fuel-logs', keywords: ['fuel', 'fuel logs', 'petrol', 'diesel'] },
  { label: 'Maintenance', path: '/maintenance', keywords: ['maintenance', 'repair'] },
  { label: 'Service Records', path: '/service-records', keywords: ['service', 'service records'] },
  { label: 'Insurance', path: '/insurance', keywords: ['insurance', 'policy'] },
  { label: 'Expense Claims', path: '/expense-claims', keywords: ['expense', 'claims', 'claim'] },
  { label: 'Vehicle Assignments', path: '/vehicle-assignments', keywords: ['assignment', 'assignments', 'assign'] },
  { label: 'Vehicle Documents', path: '/vehicle-documents', keywords: ['document', 'documents', 'rc', 'puc'] },
  { label: 'Master Data', path: '/master-data', keywords: ['master', 'master data'] },
  { label: 'Vehicle Brands', path: '/master-data/vehicle-brand', keywords: ['brand', 'brands'] },
  { label: 'Fuel Types', path: '/master-data/fuel-type', keywords: ['fuel type', 'fuel types'] },
  { label: 'Vehicle Types', path: '/master-data/vehicle-type', keywords: ['vehicle type', 'vehicle types'] },
  { label: 'Users', path: '/master-data/users', keywords: ['users', 'user', 'staff'] },
  { label: 'Settings', path: '/settings', keywords: ['settings', 'setting', 'preferences'] },
]

const formatRelativeTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = Date.now() - date.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

const notificationIcon = (type) => {
  const value = String(type || '').toLowerCase()
  if (value.includes('warn') || value.includes('alert') || value.includes('expiry')) {
    return { Icon: MdWarning, className: 'text-amber-400 bg-amber-500/15' }
  }
  if (value.includes('success') || value.includes('complete') || value.includes('done')) {
    return { Icon: MdCheckCircle, className: 'text-green-400 bg-green-500/15' }
  }
  if (value.includes('info')) {
    return { Icon: MdInfo, className: 'text-blue-400 bg-blue-500/15' }
  }
  return { Icon: MdNotificationsNone, className: 'text-blue-300 bg-blue-500/15' }
}

function Navbar({ onMenuClick = () => {}, onShowSidebar = () => {}, sidebarCollapsed = false }) {
  const navigate = useNavigate()
  const { user, profile, signOut, displayName } = useAuth()
  const { isDark, toggleTheme } = useTheme()

  const [currentDate, setCurrentDate] = useState(new Date())
  const [search, setSearch] = useState('')
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const searchRef = useRef(null)
  const userMenuRef = useRef(null)
  const notificationsRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearchResults(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false)
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true)
      let query = supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20)

      // Navbar: hide soft-dismissed items (still kept in DB for Master Data)
      try {
        query = query.or('is_dismissed.is.null,is_dismissed.eq.false,is_dismissed.eq.False')
      } catch {
        // ignore if column missing until SQL is run
      }

      const { data, error } = await query

      if (error) {
        // Table may be empty / different shape — show helpful fallback
        console.warn('NOTIFICATIONS LOAD:', error.message)
        setNotifications([])
        return
      }

      setNotifications(data || [])
    } catch (error) {
      console.warn('NOTIFICATIONS ERROR:', error)
      setNotifications([])
    } finally {
      setNotificationsLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()

    // Live updates when any module inserts a notification
    const channel = supabase
      .channel('navbar-notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const row = payload?.new
          if (!row) return
          setNotifications((prev) => {
            const next = [row, ...prev.filter((item) => item.id !== row.id)]
            return next.slice(0, 20)
          })
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications' },
        (payload) => {
          const row = payload?.new
          if (!row?.id) return
          setNotifications((prev) =>
            prev.map((item) => (item.id === row.id ? { ...item, ...row } : item))
          )
        }
      )
      .subscribe()

    return () => {
      try {
        supabase.removeChannel(channel)
      } catch {
        // ignore
      }
    }
  }, [])

  const formattedDate = currentDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const formattedTime = currentDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })

  const resolvedName =
    displayName ||
    profile?.full_name ||
    profile?.name ||
    user?.email?.split('@')[0] ||
    'Admin'

  const initials = String(resolvedName)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'A'

  const roleLabel = profile?.role
    ? String(profile.role).charAt(0).toUpperCase() + String(profile.role).slice(1)
    : 'Administrator'

  const isNotificationUnread = (item) => {
    if (!item) return true
    if (typeof item.is_read === 'boolean') return !item.is_read
    if (typeof item.read === 'boolean') return !item.read
    const value = String(item.is_read ?? item.read ?? 'false').toLowerCase()
    return value === 'false' || value === '0' || value === ''
  }

  const unreadCount = useMemo(() => {
    if (!notifications.length) return 0
    return notifications.filter((item) => isNotificationUnread(item)).length
  }, [notifications])

  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return []
    return MODULE_LINKS.filter((item) => {
      const haystack = [item.label, item.path, ...(item.keywords || [])]
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    }).slice(0, 8)
  }, [search])

  const goToModule = (path) => {
    setSearch('')
    setShowSearchResults(false)
    navigate(path)
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Enter' && searchResults.length > 0) {
      event.preventDefault()
      goToModule(searchResults[0].path)
    }
    if (event.key === 'Escape') setShowSearchResults(false)
  }

  const handleLogout = async () => {
    try {
      setLoggingOut(true)
      setShowUserMenu(false)
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('LOGOUT ERROR:', error)
      navigate('/login', { replace: true })
    } finally {
      setLoggingOut(false)
    }
  }


  const markOneRead = async (item) => {
    if (!item?.id) return
    if (!isNotificationUnread(item)) return

    setNotifications((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, is_read: 'true' } : row
      )
    )
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: 'true' })
        .eq('id', item.id)
      if (error) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('id', item.id)
      }
    } catch (error) {
      console.warn('MARK NOTIFICATION READ:', error)
    }
  }

  const markAllRead = async () => {
    setNotifications((prev) =>
      prev.map((row) => ({ ...row, is_read: 'true' }))
    )
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: 'true' })
        .eq('is_read', 'false')
      if (error) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('is_read', false)
      }
    } catch (error) {
      console.warn('MARK ALL READ:', error)
    }
  }

  const deleteNotification = async (item, event) => {
    event?.stopPropagation?.()
    event?.preventDefault?.()
    if (!item?.id) return

    // Soft dismiss — remove from navbar only, keep in database
    setNotifications((prev) => prev.filter((row) => row.id !== item.id))
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_dismissed: 'true' })
        .eq('id', item.id)
      if (error) {
        console.warn('DISMISS NOTIFICATION:', error.message)
        loadNotifications()
      }
    } catch (error) {
      console.warn('DISMISS NOTIFICATION ERROR:', error)
      loadNotifications()
    }
  }

  const clearAllNotifications = async () => {
    const ids = notifications.map((item) => item.id).filter(Boolean)
    // Soft dismiss all visible navbar items
    setNotifications([])
    try {
      if (ids.length === 0) return
      const { error } = await supabase
        .from('notifications')
        .update({ is_dismissed: 'true' })
        .in('id', ids)
      if (error) console.warn('CLEAR (DISMISS) NOTIFICATIONS:', error.message)
    } catch (error) {
      console.warn('CLEAR NOTIFICATIONS ERROR:', error)
      loadNotifications()
    }
  }

  const openNotificationItem = async (item) => {
    await markOneRead(item)
    setShowNotifications(false)
    const path = item?.link || null
    if (path) navigate(path)
  }

  const openNotifications = () => {
    setShowUserMenu(false)
    setShowSearchResults(false)
    setShowNotifications((open) => {
      const next = !open
      if (next) loadNotifications()
      return next
    })
  }

  const getNotificationTitle = (item) =>
    item.title || item.subject || item.message || item.notification_text || 'Notification'

  const getNotificationBody = (item) =>
    item.body || item.description || item.details || item.message || ''

  return (
    <header
      className="
        relative z-40 flex min-h-[72px] h-[95px] shrink-0 items-center justify-between gap-3
        border-b border-[#26395c]
        bg-gradient-to-r from-[#0c1730] via-[#0e1b38] to-[#12244a]
        px-4 text-white sm:px-5 lg:px-7
      "
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#3b82f6]/50 to-transparent" />

      {/* LEFT — show sidebar (when hidden) + mobile menu + search */}
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        {/* Desktop: show sidebar when collapsed */}
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={onShowSidebar}
            title="Show menu"
            className="
              group hidden h-11 shrink-0 items-center gap-2
              rounded-xl border border-[#3b6eb0]
              bg-gradient-to-r from-[#12244a] via-[#1769ff] to-[#0757e8]
              px-3 text-white
              shadow-[0_4px_16px_rgba(23,105,255,0.35)]
              transition-all duration-200
              hover:scale-[1.03] hover:shadow-[0_6px_20px_rgba(59,130,246,0.45)]
              active:scale-95
              md:flex
            "
            aria-label="Show sidebar"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <MdMenuOpen size={20} className="text-[#c5dcff]" />
            </span>
            <span className="pr-1 text-xs font-bold tracking-wide">Menu</span>
          </button>
        )}

        {/* Mobile: open drawer */}
        <button
          type="button"
          onClick={onMenuClick}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#35496d] bg-[#182946] text-[#d6e1f2] transition-all duration-200 hover:border-[#4b6794] hover:bg-[#213555] hover:text-white md:hidden"
          aria-label="Open navigation menu"
        >
          <MdMenu size={24} />
        </button>

        {/* SEARCH */}
        <div className="relative w-full max-w-[300px]" ref={searchRef}>
          <MdSearch size={21} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9db1d0]" />
          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setShowSearchResults(true)
            }}
            onFocus={() => setShowSearchResults(true)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search modules..."
            className="h-10 w-full rounded-xl border border-[#35496d] bg-[#182946] pl-11 pr-9 text-sm text-white outline-none placeholder:text-[#9aabc5] transition-all duration-200 hover:border-[#496187] focus:border-[#4d8df7] focus:bg-[#1b2e4d] focus:ring-4 focus:ring-[#3b82f6]/10 sm:h-11 sm:pr-10"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setShowSearchResults(false)
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[#9db1d0] hover:text-white"
              aria-label="Clear search"
            >
              <MdClose size={18} />
            </button>
          )}

          {showSearchResults && search.trim() && (
            <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-xl border border-[#35496d] bg-[#12233f] shadow-2xl shadow-black/40">
              {searchResults.length === 0 ? (
                <div className="px-4 py-3 text-sm text-[#9fb4d2]">
                  No modules found for “{search.trim()}”
                </div>
              ) : (
                <ul className="max-h-72 overflow-y-auto py-1">
                  {searchResults.map((item) => (
                    <li key={item.path}>
                      <button
                        type="button"
                        onClick={() => goToModule(item.path)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm text-[#e8eef8] transition hover:bg-[#1b3158]"
                      >
                        <span className="font-medium">{item.label}</span>
                        <span className="truncate text-xs text-[#8ea3c2]">{item.path}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-4">
        <div className="hidden items-center gap-2 xl:flex">
          <MdCalendarToday size={17} className="text-[#a9bbd4]" />
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-medium text-[#dce6f5]">{formattedDate}</span>
            <div className="mt-1 flex items-center gap-1">
              <MdAccessTime size={14} className="text-[#8eb9f5]" />
              <span className="text-xs font-medium text-[#9fb4d2]">{formattedTime}</span>
            </div>
          </div>
        </div>

        {/* THEME TOGGLE */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#35496d] bg-[#182946] text-[#d6e1f2] transition-all duration-200 hover:border-[#4b6794] hover:bg-[#213555] hover:text-white hover:shadow-[0_4px_15px_rgba(59,130,246,0.12)] sm:h-10 sm:w-10"
          aria-label="Toggle theme"
        >
          {isDark ? <MdLightMode size={20} /> : <MdDarkMode size={20} />}
        </button>

        {/* NOTIFICATIONS */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={openNotifications}
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#35496d] bg-[#182946] text-[#d6e1f2] transition-all duration-200 hover:border-[#4b6794] hover:bg-[#213555] hover:text-white hover:shadow-[0_4px_15px_rgba(59,130,246,0.12)] sm:h-10 sm:w-10"
            aria-label="Notifications"
          >
            <MdNotifications size={20} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#0c1730] bg-[#ef4444] px-1 text-[10px] font-bold text-white shadow-[0_2px_6px_rgba(239,68,68,0.35)]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[340px] max-w-[90vw] overflow-hidden rounded-xl border border-[#35496d] bg-[#12233f] shadow-2xl shadow-black/40 sm:w-[380px]">
              <div className="flex items-center justify-between gap-2 border-b border-[#2a3f63] px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-white">Notifications</p>
                  <p className="text-xs text-[#9fb1cb]">
                    {notificationsLoading
                      ? 'Loading...'
                      : unreadCount > 0
                        ? `${unreadCount} unread`
                        : `${notifications.length} recent update${notifications.length === 1 ? '' : 's'}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-[#8eb9f5] hover:bg-white/5"
                    >
                      Mark all read
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllNotifications}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                    >
                      Clear all
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={loadNotifications}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-[#8eb9f5] hover:bg-white/5"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto">
                {notificationsLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-blue-200/20 border-t-blue-400" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-5 py-10 text-center">
                    <MdNotificationsNone size={28} className="mx-auto text-[#6f86ab]" />
                    <p className="mt-3 text-sm font-semibold text-[#d6e1f2]">No notifications yet</p>
                    <p className="mt-1 text-xs text-[#8ea3c2]">
                      New vehicles, drivers, fuel, trips, maintenance and alerts will appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#243553]">
                    {notifications.map((item) => {
                      const { Icon, className } = notificationIcon(
                        item.type || item.notification_type || item.category
                      )
                      const title = getNotificationTitle(item)
                      const body = getNotificationBody(item)
                      const time = formatRelativeTime(
                        item.created_at || item.updated_at || item.date
                      )
                      const isUnread = isNotificationUnread(item)

                      return (
                        <li
                          key={item.id || `${title}-${time}`}
                          className={`group relative flex items-stretch border-b border-[#2a3f63]/60 last:border-b-0 ${
                            isUnread ? 'bg-[#182946]/70' : ''
                          }`}
                        >
                          <button
                            type="button"
                            className="flex min-w-0 flex-1 gap-3 px-4 py-3 text-left transition hover:bg-[#1b3158]"
                            onClick={() => openNotificationItem(item)}
                          >
                            <div
                              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${className}`}
                            >
                              <Icon size={18} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2 pr-6">
                                <p className="truncate text-sm font-semibold text-white">{title}</p>
                                {isUnread && (
                                  <MdCircle size={8} className="mt-1.5 shrink-0 text-blue-400" />
                                )}
                              </div>
                              {body && body !== title && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-[#9fb1cb]">{body}</p>
                              )}
                              {time && (
                                <p className="mt-1 text-[11px] font-medium text-[#7f92b3]">{time}</p>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            title="Delete notification"
                            onClick={(event) => deleteNotification(item, event)}
                            className="
                              absolute right-2 top-2
                              flex h-7 w-7 items-center justify-center
                              rounded-lg text-[#8ea3c2]
                              opacity-70 transition
                              hover:bg-red-500/15 hover:text-red-300
                              group-hover:opacity-100
                            "
                          >
                            <MdClose size={16} />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* USER MENU */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications(false)
              setShowUserMenu((open) => !open)
            }}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-1 py-1.5 transition-all duration-200 hover:bg-white/5 sm:gap-3 sm:px-2"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#91c5ff] bg-[#73b5ff] text-base font-bold text-[#102044] shadow-[0_3px_12px_rgba(59,130,246,0.18)] sm:h-11 sm:w-11 sm:text-lg">
              {initials}
            </div>
            <div className="hidden leading-tight text-left md:block">
              <p className="text-sm font-semibold text-white">{resolvedName}</p>
              <p className="mt-1 text-xs text-[#9fb1cb]">{roleLabel}</p>
            </div>
            <MdKeyboardArrowDown
              size={22}
              className={`hidden text-[#aabbd2] transition-transform duration-200 sm:block ${
                showUserMenu ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-56 overflow-hidden rounded-xl border border-[#35496d] bg-[#12233f] shadow-2xl shadow-black/40">
              <div className="border-b border-[#2a3f63] px-4 py-3">
                <div className="flex items-center gap-2">
                  <MdPerson size={18} className="text-[#8eb9f5]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{resolvedName}</p>
                    <p className="truncate text-xs text-[#9fb1cb]">{user?.email || roleLabel}</p>
                  </div>
                </div>
              </div>
              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false)
                    navigate('/settings')
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-[#e8eef8] transition hover:bg-[#1b3158]"
                >
                  <MdSettings size={18} className="text-[#9fb4d2]" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-300 transition hover:bg-red-500/10 disabled:opacity-60"
                >
                  <MdLogout size={18} />
                  {loggingOut ? 'Signing out...' : 'Logout'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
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
          0% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
          100% { transform: translateY(0); }
        }
        @keyframes electricShine {
          0% { left: -35px; opacity: 0; }
          20% { opacity: 1; }
          50% { opacity: 0.4; }
          100% { left: 60px; opacity: 0; }
        }
      `}</style>
    </header>
  )
}

export default Navbar
