import { useEffect, useState } from 'react'

import {
  MdAdd,
  MdArrowBack,
  MdEdit,
  MdDelete,
  MdClose,
  MdLocalGasStation,
  MdSearch,
  MdRefresh,
  MdCheckCircle,
  MdCancel,
  MdWarning,
} from 'react-icons/md'

import { supabase } from '../../lib/supabase'


function FuelType() {

  const [fuelTypes, setFuelTypes] = useState([])

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState(false)

  const [search, setSearch] = useState('')

  const [showModal, setShowModal] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [editingFuelType, setEditingFuelType] = useState(null)

  const [deletingFuelType, setDeletingFuelType] = useState(null)

  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    is_active: true,
  })


  // =====================================================
  // FETCH FUEL TYPES
  // =====================================================

  const fetchFuelTypes = async () => {

    try {

      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('fuel_types')
        .select('id, name, code, description, is_active, created_at')
        .order('name', { ascending: true })

      if (fetchError) {
        throw fetchError
      }

      setFuelTypes(data || [])

    } catch (err) {

      console.error('Fuel type fetch error:', err)

      setError(
        err?.message ||
        'Unable to load fuel types.'
      )

    } finally {

      setLoading(false)

    }

  }


  useEffect(() => {
    fetchFuelTypes()
  }, [])


  // =====================================================
  // BACK BUTTON
  // =====================================================

  const handleBack = () => {

    window.history.back()

  }


  // =====================================================
  // OPEN ADD MODAL
  // =====================================================

  const openAddModal = () => {

    setEditingFuelType(null)

    setForm({
      name: '',
      code: '',
      description: '',
      is_active: true,
    })

    setError('')

    setShowModal(true)

  }


  // =====================================================
  // OPEN EDIT MODAL
  // =====================================================

  const openEditModal = (fuelType) => {

    setEditingFuelType(fuelType)

    setForm({
      name: fuelType.name || '',
      code: fuelType.code || '',
      description: fuelType.description || '',
      is_active: fuelType.is_active ?? true,
    })

    setError('')

    setShowModal(true)

  }


  // =====================================================
  // CLOSE ADD / EDIT MODAL
  // =====================================================

  const closeModal = () => {

    if (saving) {
      return
    }

    setShowModal(false)

    setEditingFuelType(null)

    setError('')

  }


  // =====================================================
  // FORM CHANGE
  // =====================================================

  const handleChange = (event) => {

    const { name, value, type, checked } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))

  }


  // =====================================================
  // SAVE FUEL TYPE
  // =====================================================

  const handleSubmit = async (event) => {

    event.preventDefault()

    if (!form.name.trim()) {

      setError('Fuel type name is required.')

      return

    }

    if (!form.code.trim()) {

      setError('Fuel type code is required.')

      return

    }

    try {

      setSaving(true)

      setError('')

      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        is_active: form.is_active,
      }


      // EDIT
      if (editingFuelType) {

        const { error: updateError } = await supabase
          .from('fuel_types')
          .update(payload)
          .eq('id', editingFuelType.id)

        if (updateError) {
          throw updateError
        }

      }

      // ADD
      else {

        const { error: insertError } = await supabase
          .from('fuel_types')
          .insert([payload])

        if (insertError) {
          throw insertError
        }

      }


      setShowModal(false)

      setEditingFuelType(null)

      setForm({
        name: '',
        code: '',
        description: '',
        is_active: true,
      })

      await fetchFuelTypes()

    } catch (err) {

      console.error('Fuel type save error:', err)

      setError(
        err?.message ||
        'Unable to save fuel type.'
      )

    } finally {

      setSaving(false)

    }

  }


  // =====================================================
  // OPEN DELETE MODAL
  // =====================================================

  const openDeleteModal = (fuelType) => {

    setDeletingFuelType(fuelType)

    setError('')

    setShowDeleteModal(true)

  }


  // =====================================================
  // CLOSE DELETE MODAL
  // =====================================================

  const closeDeleteModal = () => {

    if (deleting) {
      return
    }

    setShowDeleteModal(false)

    setDeletingFuelType(null)

  }


  // =====================================================
  // DELETE FUEL TYPE
  // =====================================================

  const handleDelete = async () => {

    if (!deletingFuelType) {
      return
    }

    try {

      setDeleting(true)

      setError('')

      const { error: deleteError } = await supabase
        .from('fuel_types')
        .delete()
        .eq('id', deletingFuelType.id)

      if (deleteError) {
        throw deleteError
      }


      setShowDeleteModal(false)

      setDeletingFuelType(null)

      await fetchFuelTypes()

    } catch (err) {

      console.error('Fuel type delete error:', err)

      setError(
        err?.message ||
        'Unable to delete fuel type.'
      )

    } finally {

      setDeleting(false)

    }

  }


  // =====================================================
  // SEARCH
  // =====================================================

  const filteredFuelTypes = fuelTypes.filter((fuelType) => {

    const searchText = search.toLowerCase().trim()

    if (!searchText) {
      return true
    }

    return (
      fuelType.name?.toLowerCase().includes(searchText) ||
      fuelType.code?.toLowerCase().includes(searchText) ||
      fuelType.description?.toLowerCase().includes(searchText)
    )

  })


  // =====================================================
  // RENDER
  // =====================================================

  return (

    <div className="min-h-full bg-[#eef3f9] p-4 sm:p-6 lg:p-8">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">

            <MdLocalGasStation size={25} />

          </div>

          <div>

            <h1 className="text-2xl font-bold text-[#0d1830]">
              Fuel Types
            </h1>

            <p className="text-sm text-slate-500">
              Manage fuel types used by company vehicles.
            </p>

          </div>

        </div>


        <div className="flex flex-col gap-3 sm:flex-row">

          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={handleBack}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >

            <MdArrowBack size={20} />

            Back

          </button>


          {/* ADD BUTTON */}

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >

            <MdAdd size={21} />

            Add Fuel Type

          </button>

        </div>

      </div>


      {/* =================================================
          ERROR
      ================================================= */}

      {error && !showModal && !showDeleteModal && (

        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">

          {error}

        </div>

      )}


      {/* =================================================
          TABLE CARD
      ================================================= */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">


        {/* SEARCH / REFRESH */}

        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="relative w-full sm:max-w-md">

            <MdSearch
              size={21}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search fuel types..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />

          </div>


          <button
            type="button"
            onClick={fetchFuelTypes}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >

            <MdRefresh size={20} />

            Refresh

          </button>

        </div>


        {/* =================================================
            TABLE
        ================================================= */}

        <div className="overflow-x-auto">

          <table className="w-full min-w-[750px]">

            <thead>

              <tr className="border-b border-slate-200 bg-slate-50">

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fuel Type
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

                    Loading fuel types...

                  </td>

                </tr>

              ) : filteredFuelTypes.length === 0 ? (

                <tr>

                  <td
                    colSpan="5"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >

                    No fuel types found.

                  </td>

                </tr>

              ) : (

                filteredFuelTypes.map((fuelType) => (

                  <tr
                    key={fuelType.id}
                    className="border-b border-slate-100 transition hover:bg-slate-50"
                  >

                    {/* FUEL TYPE */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">

                          <MdLocalGasStation size={21} />

                        </div>

                        <div>

                          <p className="font-semibold text-[#0d1830]">
                            {fuelType.name}
                          </p>

                        </div>

                      </div>

                    </td>


                    {/* CODE */}

                    <td className="px-5 py-4">

                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600">

                        {fuelType.code}

                      </span>

                    </td>


                    {/* DESCRIPTION */}

                    <td className="px-5 py-4 text-sm text-slate-500">

                      {fuelType.description || '-'}

                    </td>


                    {/* STATUS */}

                    <td className="px-5 py-4">

                      {fuelType.is_active ? (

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


                    {/* ACTIONS */}

                    <td className="px-5 py-4">

                      <div className="flex justify-end gap-2">

                        <button
                          type="button"
                          onClick={() => openEditModal(fuelType)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                          title="Edit"
                        >

                          <MdEdit size={19} />

                        </button>


                        <button
                          type="button"
                          onClick={() => openDeleteModal(fuelType)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-100"
                          title="Delete"
                        >

                          <MdDelete size={19} />

                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>


      {/* =================================================
          ADD / EDIT MODAL
      ================================================= */}

      {showModal && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">


            {/* BLUE HEADER */}

            <div className="relative bg-gradient-to-br from-[#102d69] via-[#1852b7] to-[#2167f3] px-6 py-5 text-white">

              <div className="absolute -right-10 -top-16 h-32 w-32 rounded-full bg-white/10" />


              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
              >

                <MdClose size={22} />

              </button>


              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">

                  <MdLocalGasStation size={26} />

                </div>

                <div>

                  <h2 className="text-xl font-bold">

                    {editingFuelType
                      ? 'Edit Fuel Type'
                      : 'Add Fuel Type'}

                  </h2>

                  <p className="mt-0.5 text-xs text-blue-100">

                    {editingFuelType
                      ? 'Update fuel type information'
                      : 'Create a new fuel type'}

                  </p>

                </div>

              </div>

            </div>


            {/* FORM */}

            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-6"
            >


              {error && (

                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">

                  {error}

                </div>

              )}


              {/* NAME */}

              <div>

                <label className="mb-1.5 block text-sm font-semibold text-slate-700">

                  Fuel Type <span className="text-red-500">*</span>

                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Example: Diesel"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />

              </div>


              {/* CODE */}

              <div>

                <label className="mb-1.5 block text-sm font-semibold text-slate-700">

                  Code <span className="text-red-500">*</span>

                </label>

                <input
                  type="text"
                  name="code"
                  value={form.code}
                  onChange={handleChange}
                  placeholder="Example: DSL"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm uppercase text-slate-700 outline-none transition placeholder:normal-case placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />

              </div>


              {/* DESCRIPTION */}

              <div>

                <label className="mb-1.5 block text-sm font-semibold text-slate-700">

                  Description

                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter description"
                  rows="3"
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />

              </div>


              {/* ACTIVE STATUS */}

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">

                <div>

                  <p className="text-sm font-semibold text-slate-700">
                    Active Status
                  </p>

                  <p className="text-xs text-slate-400">
                    Allow this fuel type to be used
                  </p>

                </div>


                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleChange}
                  className="h-5 w-5 accent-blue-600"
                />

              </label>


              {/* BUTTONS */}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >

                  Cancel

                </button>


                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-[#2167f3] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  <MdCheckCircle size={18} />

                  {saving
                    ? 'Saving...'
                    : editingFuelType
                      ? 'Save Changes'
                      : 'Add Fuel Type'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}


      {/* =================================================
          DELETE MODAL
      ================================================= */}

      {showDeleteModal && deletingFuelType && (

        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">


            {/* RED HEADER */}

            <div className="bg-gradient-to-br from-[#ff2d3f] via-[#ed1025] to-[#d90018] px-6 py-5 text-white">

              <div className="flex items-start justify-between">

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">

                  <MdDelete size={27} />

                </div>


                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deleting}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-50"
                >

                  <MdClose size={22} />

                </button>

              </div>


              <h2 className="mt-4 text-xl font-bold">
                Delete Fuel Type?
              </h2>

              <p className="mt-1 text-sm leading-6 text-red-100">
                This action permanently removes the fuel type from your database.
              </p>

            </div>


            {/* DELETE CONTENT */}

            <div className="space-y-4 p-6">


              {/* FUEL TYPE INFO */}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">

                <div className="flex items-center gap-3">

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">

                    <MdLocalGasStation size={23} />

                  </div>


                  <div>

                    <p className="font-semibold text-[#0d1830]">

                      {deletingFuelType.name}

                    </p>

                    <p className="text-xs text-slate-500">

                      Code: {deletingFuelType.code}

                    </p>

                  </div>

                </div>

              </div>


              {/* WARNING */}

              <div className="rounded-xl border border-red-200 bg-red-50 p-4">

                <div className="flex gap-3">

                  <MdWarning
                    size={23}
                    className="mt-0.5 shrink-0 text-red-600"
                  />

                  <div>

                    <p className="text-sm font-semibold text-red-700">

                      Permanent deletion

                    </p>

                    <p className="mt-1 text-xs leading-5 text-red-600">

                      The fuel type record will be deleted permanently from the Supabase fuel_types table and cannot be recovered from this application.

                    </p>

                  </div>

                </div>

              </div>


              {/* BUTTONS */}

              <div className="flex justify-end gap-3 pt-2">

                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deleting}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >

                  Cancel

                </button>


                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center gap-2 rounded-xl bg-[#ed1025] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  <MdDelete size={18} />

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


export default FuelType