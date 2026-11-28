import React, { useEffect, useMemo, useState } from 'react'
import {
  MdNotifications,
  MdRefresh,
  MdDelete,
  MdSearch,
  MdExpandMore,
  MdCheckCircle,
  MdError,
  MdClose,
  MdArrowBack,
} from 'react-icons/md'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import ModuleHeader from '../../components/common/ModuleHeader'
import ModuleToolbar from '../../components/common/ModuleToolbar'
import ModuleTableCard from '../../components/common/ModuleTableCard'
import CommonDeleteModel from '../../components/modals/CommonDeleteModel'

const isDismissed = (row) => {
  const v = String(row?.is_dismissed ?? 'false').toLowerCase()
  return v === 'true' || v === '1' || row?.is_dismissed === true
}

const isUnread = (row) => {
  if (typeof row?.is_read === 'boolean') return !row.is_read
  const v = String(row?.is_read ?? 'false').toLowerCase()
  return v === 'false' || v === '0' || v === ''
}

const formatTime = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  const raw = String(value).trim()
  if (!raw || raw.toLowerCase() === 'null') return '—'

  // Support Postgres timestamps: "2026-09-11 10:30:00+00" and ISO
  const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T')
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) {
    const date2 = new Date(raw)
    if (Number.isNaN(date2.getTime())) return '—'
    return date2.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

const getNotificationTime = (row) =>
  row?.created_at ||
  row?.updated_at ||
  row?.createdAt ||
  row?.timestamp ||
  row?.date ||
  null

const typeClass = (type) => {
  const v = String(type || '').toLowerCase()
  if (v.includes('success')) return 'border-green-200 bg-green-50 text-green-700'
  if (v.includes('warn')) return 'border-amber-200 bg-amber-50 text-amber-700'
  if (v.includes('alert') || v.includes('error') || v.includes('delete'))
    return 'border-red-200 bg-red-50 text-red-700'
  return 'border-blue-200 bg-blue-50 text-blue-700'
}

function Notifications() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('all')
  const [rowsPerPage, setRowsPerPage] = useState(20)
  const [currentPage, setCurrentPage] = useState(1)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selected, setSelected] = useState(null)

  const showSuccess = (msg) => {
    setSuccessMessage(msg)
    window.setTimeout(() => setSuccessMessage(''), 2500)
  }

  const fetchAll = async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)

    if (error) throw error
    setRows(data || [])
  }

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setErrorMessage('')
        await fetchAll()
      } catch (error) {
        console.error('NOTIFICATIONS PAGE LOAD:', error)
        setErrorMessage(error?.message || 'Unable to load notifications.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const modules = useMemo(() => {
    const set = new Set()
    rows.forEach((row) => {
      const m = row.module || row.related_table
      if (m) set.add(m)
    })
    return Array.from(set).sort()
  }, [rows])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((row) => {
      const mod = row.module || row.related_table || ''
      const matchMod = moduleFilter === 'all' || mod === moduleFilter
      const matchQ =
        !q ||
        [row.title, row.message, mod, row.type, row.notification_type]
          .some((v) => String(v || '').toLowerCase().includes(q))
      return matchMod && matchQ
    })
  }, [rows, search, moduleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const start = (safePage - 1) * rowsPerPage
  const pageRows = filtered.slice(start, start + rowsPerPage)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, moduleFilter, rowsPerPage])

  const openDelete = (row) => {
    setSelected(row)
    setShowDeleteModal(true)
  }

  const handleConfirmDelete = async () => {
    if (!selected?.id) return
    try {
      setSaving(true)
      setErrorMessage('')
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', selected.id)
      if (error) throw error
      setRows((prev) => prev.filter((r) => r.id !== selected.id))
      setShowDeleteModal(false)
      setSelected(null)
      showSuccess('Notification permanently deleted.')
    } catch (error) {
      setErrorMessage(error?.message || 'Unable to delete.')
    } finally {
      setSaving(false)
    }
  }

  const restoreToNavbar = async (row) => {
    if (!row?.id) return
    try {
      setSaving(true)
      const { error } = await supabase
        .from('notifications')
        .update({ is_dismissed: 'false' })
        .eq('id', row.id)
      if (error) throw error
      setRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, is_dismissed: 'false' } : r))
      )
      showSuccess('Notification restored to navbar.')
    } catch (error) {
      setErrorMessage(error?.message || 'Unable to restore.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-full bg-[#eef3f8] p-4 sm:p-5 lg:p-6">
      <ModuleHeader
        icon={<MdNotifications size={27} />}
        title="Notifications"
        description="Full history of system notifications (navbar dismiss does not remove these)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/master-data')}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <MdArrowBack size={18} />
              Back
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  setLoading(true)
                  await fetchAll()
                  showSuccess('Refreshed.')
                } catch (e) {
                  setErrorMessage(e?.message || 'Refresh failed')
                } finally {
                  setLoading(false)
                }
              }}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <MdRefresh size={18} />
              Refresh
            </button>
          </div>
        }
      />

      {errorMessage && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
          <MdError size={22} className="mt-0.5 shrink-0" />
          <p className="text-sm font-semibold">{errorMessage}</p>
          <button type="button" onClick={() => setErrorMessage('')}>
            <MdClose size={18} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700">
          <MdCheckCircle size={22} />
          <p className="text-sm font-semibold">{successMessage}</p>
        </div>
      )}

      <ModuleToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search title, message, module..."
        showFilter={false}
        onRefresh={async () => {
          try {
            setLoading(true)
            await fetchAll()
          } finally {
            setLoading(false)
          }
        }}
      >
        <div className="relative w-full sm:w-44">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          >
            <option value="all">All modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <MdExpandMore
            size={22}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
        <div className="relative w-full sm:w-36">
          <select
            value={rowsPerPage}
            onChange={(e) => setRowsPerPage(Number(e.target.value))}
            className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-medium text-slate-700 outline-none focus:border-blue-400 focus:bg-white"
          >
            <option value={10}>10 rows</option>
            <option value={20}>20 rows</option>
            <option value={50}>50 rows</option>
          </select>
          <MdExpandMore
            size={22}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </ModuleToolbar>

      <div className="mt-6">
        <ModuleTableCard>
          <div className="max-h-[640px] overflow-auto">
            <table className="min-w-[1100px] w-full table-fixed">
              <thead className="sticky top-0 z-10">
                <tr className="bg-gradient-to-r from-[#0d162d] via-[#12244a] to-[#173c80] text-left text-xs font-bold text-white">
                  <th className="w-[14%] px-4 py-4">Time</th>
                  <th className="w-[12%] px-4 py-4">Module</th>
                  <th className="w-[18%] px-4 py-4">Title</th>
                  <th className="w-[28%] px-4 py-4">Message</th>
                  <th className="w-[10%] px-4 py-4">Type</th>
                  <th className="w-[10%] px-4 py-4">Navbar</th>
                  <th className="w-[8%] px-4 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-slate-500">
                      Loading notifications...
                    </td>
                  </tr>
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-slate-500">
                      No notifications found.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => (
                    <tr key={row.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-3 text-xs font-medium text-slate-600">
                        {formatTime(getNotificationTime(row))}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-[#0d1b3e]">
                        {row.module || row.related_table || '—'}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        {row.title || '—'}
                        {isUnread(row) && (
                          <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                            Unread
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">{row.message || '—'}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${typeClass(
                            row.type || row.notification_type
                          )}`}
                        >
                          {row.type || row.notification_type || 'info'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {isDismissed(row) ? (
                          <span className="font-semibold text-slate-400">Hidden</span>
                        ) : (
                          <span className="font-semibold text-green-600">Visible</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {isDismissed(row) && (
                            <button
                              type="button"
                              title="Show in navbar again"
                              disabled={saving}
                              onClick={() => restoreToNavbar(row)}
                              className="rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-600 hover:bg-blue-100"
                            >
                              Restore
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete permanently from database"
                            disabled={saving}
                            onClick={() => openDelete(row)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                          >
                            <MdDelete size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && filtered.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing {start + 1}–{Math.min(start + rowsPerPage, filtered.length)} of{' '}
                {filtered.length}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </ModuleTableCard>
      </div>

      <CommonDeleteModel
        open={showDeleteModal && Boolean(selected)}
        onClose={() => {
          if (!saving) {
            setShowDeleteModal(false)
            setSelected(null)
          }
        }}
        onConfirm={handleConfirmDelete}
        entityName="Notification"
        title="Delete Notification"
        description="Are you sure you want to permanently delete this notification? This will remove it from the database. Navbar history for this item will also be gone."
        entity={{
          name: selected?.title || 'Notification',
          ...selected,
        }}
        loading={saving}
        avatar={<MdNotifications size={25} />}
      />
    </div>
  )
}

export default Notifications
