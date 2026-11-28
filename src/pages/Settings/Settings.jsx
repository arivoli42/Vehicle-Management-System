import React, { useEffect, useMemo, useState } from 'react'
import {
  MdSettings,
  MdBusiness,
  MdDirectionsCar,
  MdNotifications,
  MdPalette,
  MdSave,
  MdCheckCircle,
  MdError,
  MdClose,
  MdRefresh,
  MdInfo,
  MdSpeed,
  MdAttachMoney,
  MdCalendarToday,
  MdEmail,
  MdPhone,
  MdPlace,
  MdShield,
} from 'react-icons/md'

import ModuleHeader from '../../components/common/ModuleHeader'
import { useTheme } from '../../context/ThemeContext'
import {
  defaultSettings,
  useSettings,
} from '../../context/SettingsContext'

const currencyOptions = [
  { value: 'INR', label: 'INR — Indian Rupee (₹)' },
  { value: 'USD', label: 'USD — US Dollar ($)' },
  { value: 'EUR', label: 'EUR — Euro (€)' },
  { value: 'AED', label: 'AED — UAE Dirham' },
]

const distanceOptions = [
  { value: 'km', label: 'Kilometres (km)' },
  { value: 'mi', label: 'Miles (mi)' },
]

const dateFormatOptions = [
  { value: 'DD MMM YYYY', label: '12 Sep 2026' },
  { value: 'DD/MM/YYYY', label: '12/09/2026' },
  { value: 'MM/DD/YYYY', label: '09/12/2026' },
  { value: 'YYYY-MM-DD', label: '2026-09-12' },
]

const fuelUnitOptions = [
  { value: 'litre', label: 'Litre (L)' },
  { value: 'gallon', label: 'Gallon (gal)' },
]

const rowsOptions = [
  { value: '5', label: '5 rows' },
  { value: '10', label: '10 rows' },
  { value: '20', label: '20 rows' },
  { value: '50', label: '50 rows' },
]

const SectionCard = ({ icon: Icon, title, description, children, iconClass }) => (
  <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:shadow-slate-200/60">
    <div className="flex items-start gap-4 border-b border-slate-100 bg-gradient-to-r from-[#f8fafc] via-white to-[#f1f5f9] px-5 py-4 sm:px-6">
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ring-1 ring-black/5 ${iconClass}`}
      >
        <Icon size={22} />
      </div>
      <div className="min-w-0 pt-0.5">
        <h2 className="text-base font-bold tracking-tight text-[#0d1b3e] sm:text-lg">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
        )}
      </div>
    </div>
    <div className="space-y-5 p-5 sm:p-6">{children}</div>
  </section>
)

const Field = ({ label, hint, children }) => (
  <div className="min-w-0">
    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
      {label}
    </label>
    {children}
    {hint && <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{hint}</p>}
  </div>
)

const inputClass =
  'h-11 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100/80'

const selectClass = `${inputClass} appearance-none`

const Toggle = ({ checked, onChange, label, description }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="flex w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white px-4 py-3.5 text-left transition-all hover:border-blue-200 hover:shadow-sm"
  >
    <div className="min-w-0">
      <p className="text-sm font-semibold text-slate-700">{label}</p>
      {description && (
        <p className="mt-0.5 text-xs text-slate-400">{description}</p>
      )}
    </div>
    <span
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
        checked ? 'bg-blue-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </span>
  </button>
)

const TabButton = ({ active, onClick, icon: Icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
      active
        ? 'bg-gradient-to-r from-[#1769ff] to-[#0757e8] text-white shadow-md shadow-blue-200/80'
        : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-600'
    }`}
  >
    <Icon size={18} />
    <span className="hidden sm:inline">{label}</span>
  </button>
)

function Settings() {
  const { settings, saveSettings, resetSettings } = useSettings()
  const { setTheme } = useTheme()
  const [form, setForm] = useState(settings)
  const [activeTab, setActiveTab] = useState('company')
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setForm(settings)
    setDirty(false)
  }, [settings])

  const updateField = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }))
    setDirty(true)
    setErrorMessage('')
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    updateField(name, value)
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setErrorMessage('')

      if (!String(form.company_name || '').trim()) {
        setErrorMessage('Company name is required.')
        setActiveTab('company')
        return
      }

      const saved = saveSettings(form)

      // Sync theme toggle used in Navbar
      if (saved.theme === 'dark') setTheme('dark')
      else if (saved.theme === 'light') setTheme('light')
      else {
        const prefersDark = window.matchMedia(
          '(prefers-color-scheme: dark)',
        ).matches
        setTheme(prefersDark ? 'dark' : 'light')
      }

      setDirty(false)
      setSuccessMessage(
        'Settings saved. Company name, theme and preferences now apply across the app.',
      )
      window.setTimeout(() => setSuccessMessage(''), 4000)
    } catch (error) {
      console.error('SETTINGS SAVE ERROR:', error)
      setErrorMessage(error?.message || 'Unable to save settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    resetSettings()
    setForm({ ...defaultSettings })
    setTheme('light')
    setDirty(false)
    setErrorMessage('')
    setSuccessMessage('Defaults restored and applied.')
    window.setTimeout(() => setSuccessMessage(''), 3000)
  }

  const tabs = useMemo(
    () => [
      { id: 'company', label: 'Company', icon: MdBusiness },
      { id: 'fleet', label: 'Fleet', icon: MdDirectionsCar },
      { id: 'notifications', label: 'Alerts', icon: MdNotifications },
      { id: 'appearance', label: 'Display', icon: MdPalette },
    ],
    [],
  )

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdSettings size={27} />}
        title="Settings"
        description="Company profile, fleet defaults and display — changes apply after Save"
        showAction={false}
      />

      {errorMessage && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          <MdError size={22} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-1 break-words text-sm">{errorMessage}</p>
          </div>
          <button type="button" onClick={() => setErrorMessage('')}>
            <MdClose size={20} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700">
          <MdCheckCircle size={22} className="shrink-0" />
          <p className="text-sm font-semibold">{successMessage}</p>
        </div>
      )}

      {/* Live preview banner */}
      <div className="mb-5 overflow-hidden rounded-2xl border border-[#1e3a5f]/30 bg-gradient-to-r from-[#0c1730] via-[#12244a] to-[#173c80] p-5 text-white shadow-lg shadow-blue-900/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
              <MdDirectionsCar size={28} className="text-blue-200" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-200/90">
                Live preview
              </p>
              <h3 className="text-xl font-bold tracking-tight">
                {form.company_name || 'Company name'}
              </h3>
              <p className="text-sm text-blue-100/80">
                {form.company_tagline || 'Fleet Management System'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-medium text-blue-100/90">
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">
              {form.currency} · {form.distance_unit}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">
              Theme: {form.theme}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15">
              {form.rows_per_page} rows
            </span>
          </div>
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <TabButton
              key={tab.id}
              active={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              icon={tab.icon}
              label={tab.label}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-600 ring-1 ring-amber-200">
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <MdRefresh size={18} />
            Reset defaults
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#1769ff] to-[#0757e8] px-5 text-sm font-bold text-white shadow-md shadow-blue-200 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MdSave size={18} />
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-5">
        {activeTab === 'company' && (
          <SectionCard
            icon={MdBusiness}
            title="Company profile"
            description="Shown in the sidebar brand area after you click Save"
            iconClass="bg-blue-50 text-blue-600"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Company name" hint="Required — updates sidebar title">
                <input
                  name="company_name"
                  value={form.company_name}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Shakthi Solar"
                />
              </Field>
              <Field label="Tagline" hint="Updates sidebar subtitle">
                <input
                  name="company_tagline"
                  value={form.company_tagline}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Fleet Management System"
                />
              </Field>
              <Field label="Email">
                <div className="relative">
                  <MdEmail
                    size={18}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    name="company_email"
                    type="email"
                    value={form.company_email}
                    onChange={handleChange}
                    className={`${inputClass} pl-10`}
                    placeholder="fleet@shakthipower.com"
                  />
                </div>
              </Field>
              <Field label="Phone">
                <div className="relative">
                  <MdPhone
                    size={18}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    name="company_phone"
                    value={form.company_phone}
                    onChange={handleChange}
                    className={`${inputClass} pl-10`}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </Field>
              <Field label="GSTIN / Tax ID">
                <div className="relative">
                  <MdShield
                    size={18}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    name="company_gstin"
                    value={form.company_gstin}
                    onChange={handleChange}
                    className={`${inputClass} pl-10`}
                    placeholder="22AAAAA0000A1Z5"
                  />
                </div>
              </Field>
              <Field
                label="Alert email (optional)"
                hint="Reference only — production alerts still use Supabase/Resend secrets"
              >
                <input
                  name="alert_email_to"
                  value={form.alert_email_to || ''}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="admin@company.com"
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Address">
                  <div className="relative">
                    <MdPlace
                      size={18}
                      className="pointer-events-none absolute left-3 top-3 text-slate-400"
                    />
                    <textarea
                      name="company_address"
                      value={form.company_address}
                      onChange={handleChange}
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-3 pl-10 pr-3.5 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      placeholder="Office address"
                    />
                  </div>
                </Field>
              </div>
            </div>
          </SectionCard>
        )}

        {activeTab === 'fleet' && (
          <SectionCard
            icon={MdDirectionsCar}
            title="Fleet defaults"
            description="Units and reminder windows used across the system"
            iconClass="bg-emerald-50 text-emerald-600"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Currency">
                <div className="relative">
                  <select
                    name="currency"
                    value={form.currency}
                    onChange={handleChange}
                    className={selectClass}
                  >
                    {currencyOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <MdAttachMoney
                    size={18}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </Field>
              <Field label="Distance unit">
                <div className="relative">
                  <select
                    name="distance_unit"
                    value={form.distance_unit}
                    onChange={handleChange}
                    className={selectClass}
                  >
                    {distanceOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <MdSpeed
                    size={18}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </Field>
              <Field label="Date format">
                <div className="relative">
                  <select
                    name="date_format"
                    value={form.date_format}
                    onChange={handleChange}
                    className={selectClass}
                  >
                    {dateFormatOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <MdCalendarToday
                    size={18}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </Field>
              <Field label="Fuel unit">
                <select
                  name="default_fuel_unit"
                  value={form.default_fuel_unit}
                  onChange={handleChange}
                  className={selectClass}
                >
                  {fuelUnitOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Service reminder (days before)">
                <input
                  name="service_reminder_days"
                  type="number"
                  min="1"
                  value={form.service_reminder_days}
                  onChange={handleChange}
                  className={inputClass}
                />
              </Field>
              <Field label="Insurance reminder (days before)">
                <input
                  name="insurance_reminder_days"
                  type="number"
                  min="1"
                  value={form.insurance_reminder_days}
                  onChange={handleChange}
                  className={inputClass}
                />
              </Field>
              <Field label="Odometer gap warning (km)">
                <input
                  name="odometer_warning_km"
                  type="number"
                  min="0"
                  value={form.odometer_warning_km}
                  onChange={handleChange}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-blue-900">
              <MdInfo size={20} className="mt-0.5 shrink-0" />
              <p className="text-sm leading-relaxed">
                Reminder days are stored for dashboard and notification jobs (e.g.
                insurance alerts). Currency and units are available to any module
                via Settings context.
              </p>
            </div>
          </SectionCard>
        )}

        {activeTab === 'notifications' && (
          <SectionCard
            icon={MdNotifications}
            title="Alert preferences"
            description="Which events should raise alerts in the system"
            iconClass="bg-amber-50 text-amber-600"
          >
            <div className="space-y-3">
              <Toggle
                checked={form.notify_service_due}
                onChange={(v) => updateField('notify_service_due', v)}
                label="Service due alerts"
                description="When next service date is approaching"
              />
              <Toggle
                checked={form.notify_insurance_expiry}
                onChange={(v) => updateField('notify_insurance_expiry', v)}
                label="Insurance expiry alerts"
                description="When vehicle insurance is about to expire"
              />
              <Toggle
                checked={form.notify_license_expiry}
                onChange={(v) => updateField('notify_license_expiry', v)}
                label="Driver license expiry"
                description="When a driver license is near expiry"
              />
              <Toggle
                checked={form.notify_document_expiry}
                onChange={(v) => updateField('notify_document_expiry', v)}
                label="Vehicle document expiry"
                description="RC, PUC, permit and other documents"
              />
              <Toggle
                checked={form.notify_expense_pending}
                onChange={(v) => updateField('notify_expense_pending', v)}
                label="Pending expense claims"
                description="Claims waiting for approval"
              />
            </div>
          </SectionCard>
        )}

        {activeTab === 'appearance' && (
          <SectionCard
            icon={MdPalette}
            title="Display preferences"
            description="Theme applies immediately after Save (whole app)"
            iconClass="bg-violet-50 text-violet-600"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Default rows per page" hint="Stored for modules that read settings">
                <select
                  name="rows_per_page"
                  value={form.rows_per_page}
                  onChange={handleChange}
                  className={selectClass}
                >
                  {rowsOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Theme" hint="Light / Dark / follow system">
                <select
                  name="theme"
                  value={form.theme}
                  onChange={handleChange}
                  className={selectClass}
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </select>
              </Field>
            </div>
            <div className="mt-2 space-y-3">
              <Toggle
                checked={form.compact_table}
                onChange={(v) => updateField('compact_table', v)}
                label="Compact table rows"
                description="Denser tables when modules support it"
              />
              <Toggle
                checked={form.show_vehicle_avatars}
                onChange={(v) => updateField('show_vehicle_avatars', v)}
                label="Show vehicle brand avatars"
                description="Brand logos in vehicle-related tables"
              />
              <Toggle
                checked={form.show_driver_avatars}
                onChange={(v) => updateField('show_driver_avatars', v)}
                label="Show driver avatars"
                description="Driver photos/initials in tables"
              />
            </div>
          </SectionCard>
        )}

        <div className="flex justify-end gap-2 pb-2 sm:hidden">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1769ff] to-[#0757e8] text-sm font-bold text-white shadow-md disabled:opacity-50"
          >
            <MdSave size={18} />
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Settings
