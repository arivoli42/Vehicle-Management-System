import { useEffect, useState } from 'react'

import {
  MdAdd,
  MdEdit,
  MdDelete,
  MdClose,
  MdCategory,
  MdSearch,
  MdRefresh,
  MdCheckCircle,
  MdCancel,
  MdArrowBack,
  MdWarning,
} from 'react-icons/md'

import { useNavigate } from 'react-router-dom'

import { supabase } from '../../lib/supabase'

// =====================================================
// VEHICLE TYPE MASTER
// =====================================================

function VehicleType() {

  const navigate = useNavigate()

  const [vehicleTypes, setVehicleTypes] = useState([])

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState(false)

  const [search, setSearch] = useState('')

  const [showModal, setShowModal] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [editingType, setEditingType] = useState(null)

  const [deletingType, setDeletingType] = useState(null)

  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    is_active: true,
  })

  // ===================================================
  // FETCH
  // ===================================================

  const fetchVehicleTypes = async () => {

    try {

      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('vehicle_types')
        .select('*')
        .order('name', { ascending: true })

      if (fetchError) {
        throw fetchError
      }

      setVehicleTypes(data || [])

    } catch (err) {

      console.error('Vehicle type fetch error:', err)

      setError(
        err?.message ||
        'Unable to load vehicle types.'
      )

    } finally {

      setLoading(false)

    }

  }

  useEffect(() => {
    fetchVehicleTypes()
  }, [])

  // ===================================================
  // ADD
  // ===================================================

  const openAddModal = () => {

    setEditingType(null)

    setForm({
      name: '',
      code: '',
      description: '',
      is_active: true,
    })

    setError('')
    setShowModal(true)

  }

  // ===================================================
  // EDIT
  // ===================================================

  const openEditModal = (type) => {

    setEditingType(type)

    setForm({
      name: type.name || '',
      code: type.code || '',
      description: type.description || '',
      is_active: type.is_active ?? true,
    })

    setError('')
    setShowModal(true)

  }

  // ===================================================
  // DELETE
  // ===================================================

  const openDeleteModal = (type) => {

    setDeletingType(type)

    setError('')

    setShowDeleteModal(true)

  }

  const closeDeleteModal = () => {

    if (deleting) {
      return
    }

    setShowDeleteModal(false)

    setDeletingType(null)

    setError('')

  }

  // ===================================================
  // CLOSE
  // ===================================================

  const closeModal = () => {

    if (saving) {
      return
    }

    setShowModal(false)

    setEditingType(null)

    setError('')

  }

  // ===================================================
  // CHANGE
  // ===================================================

  const handleChange = (event) => {

    const {
      name,
      value,
      type,
      checked,
    } = event.target

    setForm((previous) => ({
      ...previous,
      [name]:
        type === 'checkbox'
          ? checked
          : value,
    }))

  }

  // ===================================================
  // SAVE
  // ===================================================

  const handleSubmit = async (event) => {

    event.preventDefault()

    if (!form.name.trim()) {

      setError('Vehicle type name is required.')

      return

    }

    if (!form.code.trim()) {

      setError('Vehicle type code is required.')

      return

    }

    try {

      setSaving(true)

      setError('')

      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description:
          form.description.trim() || null,
        is_active: form.is_active,
      }

      if (editingType) {

        const { error: updateError } = await supabase
          .from('vehicle_types')
          .update(payload)
          .eq('id', editingType.id)

        if (updateError) {
          throw updateError
        }

      } else {

        const { error: insertError } = await supabase
          .from('vehicle_types')
          .insert([payload])

        if (insertError) {
          throw insertError
        }

      }

      setShowModal(false)

      setEditingType(null)

      await fetchVehicleTypes()

    } catch (err) {

      console.error('Vehicle type save error:', err)

      setError(
        err?.message ||
        'Unable to save vehicle type.'
      )

    } finally {

      setSaving(false)

    }

  }

  // ===================================================
  // PERMANENT DELETE
  // ===================================================

  const handleDelete = async () => {

    if (!deletingType) {
      return
    }

    try {

      setDeleting(true)

      setError('')

      const { error: deleteError } = await supabase
        .from('vehicle_types')
        .delete()
        .eq('id', deletingType.id)

      if (deleteError) {
        throw deleteError
      }

      setShowDeleteModal(false)

      setDeletingType(null)

      await fetchVehicleTypes()

    } catch (err) {

      console.error('Vehicle type delete error:', err)

      setError(
        err?.message ||
        'Unable to delete vehicle type.'
      )

    } finally {

      setDeleting(false)

    }

  }

  // ===================================================
  // FILTER
  // ===================================================

  const filteredVehicleTypes = vehicleTypes.filter(
    (type) => {

      const searchText =
        search.toLowerCase().trim()

      if (!searchText) {
        return true
      }

      return (
        type.name
          ?.toLowerCase()
          .includes(searchText) ||

        type.code
          ?.toLowerCase()
          .includes(searchText) ||

        type.description
          ?.toLowerCase()
          .includes(searchText)
      )

    }
  )

  // ===================================================
  // RENDER
  // ===================================================

  return (

    <div className="min-h-full bg-[#eef3f9] p-4 sm:p-6 lg:p-8">

      {/* HEADER */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
            <MdCategory size={25} />
          </div>

          <div>

            <h1 className="text-2xl font-bold text-[#0d1830]">
              Vehicle Types
            </h1>

            <p className="text-sm text-slate-500">
              Manage vehicle categories used throughout the system.
            </p>

          </div>

        </div>

        {/* BUTTONS */}

        <div className="flex flex-col gap-3 sm:flex-row">

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <MdArrowBack size={21} />
            Back
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <MdAdd size={21} />
            Add Vehicle Type
          </button>

        </div>

      </div>

      {/* ERROR */}

      {error &&
        !showModal &&
        !showDeleteModal && (

          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>

        )}

      {/* TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="relative w-full sm:max-w-md">

            <MdSearch
              size={21}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search vehicle types..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <button
            type="button"
            onClick={fetchVehicleTypes}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <MdRefresh size={20} />
            Refresh
          </button>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[750px]">

            <thead>

              <tr className="border-b border-slate-200 bg-slate-50">

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Vehicle Type
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Code
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Description
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Status
                </th>

                <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Actions
                </th>

              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>

                  <td
                    colSpan="5"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Loading vehicle types...
                  </td>

                </tr>

              ) : filteredVehicleTypes.length === 0 ? (

                <tr>

                  <td
                    colSpan="5"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No vehicle types found.
                  </td>

                </tr>

              ) : (

                filteredVehicleTypes.map(
                  (type) => (

                    <tr
                      key={type.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                            <MdCategory size={22} />
                          </div>

                          <span className="font-semibold text-[#0d1830]">
                            {type.name}
                          </span>

                        </div>

                      </td>

                      <td className="px-5 py-4">

                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                          {type.code}
                        </span>

                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {type.description || '-'}
                      </td>

                      <td className="px-5 py-4">

                        {type.is_active ? (

                          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-600">
                            <MdCheckCircle size={16} />
                            Active
                          </span>

                        ) : (

                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">
                            <MdCancel size={16} />
                            Inactive
                          </span>

                        )}

                      </td>

                      <td className="px-5 py-4">

                        <div className="flex justify-end gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              openEditModal(type)
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                          >
                            <MdEdit size={19} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openDeleteModal(type)
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                          >
                            <MdDelete size={19} />
                          </button>

                        </div>

                      </td>

                    </tr>

                  )
                )

              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="relative overflow-hidden bg-gradient-to-r from-[#173d87] to-[#2167f3] px-6 py-6 text-white">

              <div className="absolute -right-10 -top-16 h-32 w-32 rounded-full bg-white/10" />

              <div className="relative flex items-start justify-between">

                <div>

                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                    <MdCategory size={26} />
                  </div>

                  <h2 className="text-xl font-bold">
                    {editingType
                      ? 'Edit Vehicle Type'
                      : 'Add Vehicle Type'}
                  </h2>

                  <p className="mt-1 text-sm text-blue-100">
                    {editingType
                      ? 'Update vehicle type information'
                      : 'Create a new vehicle type'}
                  </p>

                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <MdClose size={24} />
                </button>

              </div>

            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5 p-6"
            >

              {error && (

                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>

              )}

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Vehicle Type Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Example: SUV"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />

              </div>

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Code *
                </label>

                <input
                  type="text"
                  name="code"
                  value={form.code}
                  onChange={handleChange}
                  placeholder="Example: SUV"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm uppercase outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />

              </div>

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Description of this vehicle type..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />

              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">

                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleChange}
                  className="h-4 w-4 accent-[#2167f3]"
                />

                <div>

                  <p className="text-sm font-semibold text-slate-700">
                    Active Vehicle Type
                  </p>

                  <p className="text-xs text-slate-500">
                    Active types can be selected in vehicle forms.
                  </p>

                </div>

              </label>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? 'Saving...'
                    : editingType
                      ? 'Save Changes'
                      : 'Add Vehicle Type'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* DELETE MODAL */}

      {showDeleteModal && deletingType && (

        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">

            <div className="bg-gradient-to-br from-red-500 to-red-700 px-7 py-7 text-white">

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                <MdDelete size={30} />
              </div>

              <h2 className="mt-5 text-2xl font-bold">
                Delete Vehicle Type?
              </h2>

              <p className="mt-2 text-sm leading-6 text-red-100">
                This action permanently removes the vehicle type
                from your database.
              </p>

            </div>

            <div className="p-6">

              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-purple-600 shadow-sm">
                  <MdCategory size={25} />
                </div>

                <div>

                  <p className="font-bold text-[#0d1830]">
                    {deletingType.name}
                  </p>

                  <p className="text-sm text-slate-500">
                    {deletingType.code}
                  </p>

                </div>

              </div>

              <div className="mt-5 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">

                <MdWarning
                  size={24}
                  className="mt-0.5 shrink-0 text-red-600"
                />

                <p className="text-sm leading-6 text-red-700">

                  <span className="font-bold">
                    Permanent deletion:
                  </span>{' '}

                  The vehicle type record will be deleted
                  from the Supabase vehicle_types table and
                  cannot be recovered from this application.

                </p>

              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deleting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >

                  <MdDelete size={19} />

                  {deleting
                    ? 'Deleting...'
                    : 'Permanently Delete'}

                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>

  )
}

export default VehicleType