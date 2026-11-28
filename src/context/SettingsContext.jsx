import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

const STORAGE_KEY = 'vms_shakthi_settings'
const SettingsContext = createContext(null)

export const defaultSettings = {
  company_name: 'Shakthi Solar',
  company_tagline: 'Fleet Management System',
  company_email: '',
  company_phone: '',
  company_address: '',
  company_gstin: '',

  currency: 'INR',
  distance_unit: 'km',
  date_format: 'DD MMM YYYY',
  default_fuel_unit: 'litre',
  odometer_warning_km: '500',
  service_reminder_days: '7',
  insurance_reminder_days: '30',

  notify_service_due: true,
  notify_insurance_expiry: true,
  notify_license_expiry: true,
  notify_document_expiry: true,
  notify_expense_pending: true,

  theme: 'light',
  compact_table: false,
  rows_per_page: '10',
  show_vehicle_avatars: true,
  show_driver_avatars: true,

  // Alert email (optional UI config; Edge Function still uses Supabase secrets)
  alert_email_to: '',
}

export const loadSettings = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaultSettings }
    return { ...defaultSettings, ...JSON.parse(raw) }
  } catch {
    return { ...defaultSettings }
  }
}

export const saveSettingsToStorage = (settings) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  // Notify whole app (Sidebar, Navbar, modules)
  window.dispatchEvent(
    new CustomEvent('vms-settings-changed', { detail: settings }),
  )
}

const applyThemeClass = (theme) => {
  const root = document.documentElement
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme

  if (resolved === 'dark') {
    root.classList.add('dark', 'theme-dark')
  } else {
    root.classList.remove('dark', 'theme-dark')
  }

  try {
    localStorage.setItem('vms_theme', resolved === 'dark' ? 'dark' : 'light')
  } catch {
    // ignore
  }
}

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => loadSettings())

  useEffect(() => {
    applyThemeClass(settings.theme || 'light')
  }, [settings.theme])

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        setSettings(loadSettings())
      }
    }
    const onCustom = (event) => {
      if (event?.detail) setSettings({ ...defaultSettings, ...event.detail })
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('vms-settings-changed', onCustom)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('vms-settings-changed', onCustom)
    }
  }, [])

  const updateSettings = useCallback((partial) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }, [])

  const saveSettings = useCallback((next) => {
    const merged = { ...defaultSettings, ...next }
    saveSettingsToStorage(merged)
    setSettings(merged)
    applyThemeClass(merged.theme || 'light')
    return merged
  }, [])

  const resetSettings = useCallback(() => {
    saveSettingsToStorage({ ...defaultSettings })
    setSettings({ ...defaultSettings })
    applyThemeClass(defaultSettings.theme)
  }, [])

  const value = useMemo(
    () => ({
      settings,
      updateSettings,
      saveSettings,
      resetSettings,
      loadSettings,
    }),
    [settings, updateSettings, saveSettings, resetSettings],
  )

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  )
}

export const useSettings = () => {
  const ctx = useContext(SettingsContext)
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider')
  }
  return ctx
}

export default SettingsContext
