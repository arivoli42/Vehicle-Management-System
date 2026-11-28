import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  MdAdd,
  MdArrowBack,
  MdEdit,
  MdDelete,
  MdClose,
  MdDirectionsCar,
  MdCheckCircle,
  MdCancel,
  MdSearch,
  MdRefresh,
  MdWarning,
  MdImage,
} from 'react-icons/md'

import { supabase } from '../../lib/supabase'

// =====================================================
// VEHICLE BRAND MASTER
// =====================================================

function VehicleBrand() {
  const navigate = useNavigate()

  // ===================================================
  // STATE
  // ===================================================

  const [brands, setBrands] = useState([])

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState(false)

  const [search, setSearch] = useState('')

  const [error, setError] = useState('')

  const [showModal, setShowModal] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [editingBrand, setEditingBrand] = useState(null)

  const [deletingBrand, setDeletingBrand] = useState(null)

  const [form, setForm] = useState({
    brand_name: '',
    vehicle_type: 'Car',
    logo_url: '',
    is_active: true,
  })

  // ===================================================
  // VEHICLE TYPES
  // ===================================================

  const vehicleTypes = [
    'Car',
    'Bike',
    'Construction',
    'Tractor',
    'Truck',
    'Scooty',
    'Van',
    'Bus',
    'Other',
  ]

  // ===================================================
  // FETCH BRANDS
  // ===================================================

  const fetchBrands = async () => {
    try {
      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('vehicle_brands')
        .select(
          `
          id,
          brand_name,
          vehicle_type,
          logo_path,
          logo_url,
          is_active,
          created_at,
          updated_at
          `
        )
        .order('brand_name', {
          ascending: true,
        })

      if (fetchError) {
        throw fetchError
      }

      setBrands(data || [])
    } catch (err) {
      console.error('Vehicle brand fetch error:', err)

      setError(
        err?.message ||
          'Unable to load vehicle brands.'
      )
    } finally {
      setLoading(false)
    }
  }

  // ===================================================
  // INITIAL LOAD
  // ===================================================

  useEffect(() => {
    fetchBrands()
  }, [])

  // ===================================================
  // OPEN ADD MODAL
  // ===================================================

  const openAddModal = () => {
    setEditingBrand(null)

    setForm({
      brand_name: '',
      vehicle_type: 'Car',
      logo_url: '',
      is_active: true,
    })

    setError('')
    setShowModal(true)
  }

  // ===================================================
  // OPEN EDIT MODAL
  // ===================================================

  const openEditModal = (brand) => {
    setEditingBrand(brand)

    setForm({
      brand_name: brand.brand_name || '',
      vehicle_type: brand.vehicle_type || 'Car',
      logo_url: brand.logo_url || '',
      is_active: brand.is_active !== false,
    })

    setError('')
    setShowModal(true)
  }

  // ===================================================
  // CLOSE ADD / EDIT MODAL
  // ===================================================

  const closeModal = () => {
    if (saving) {
      return
    }

    setShowModal(false)
    setEditingBrand(null)
    setError('')
  }

  // ===================================================
  // HANDLE FORM CHANGE
  // ===================================================

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // ===================================================
  // HANDLE STATUS CHANGE
  // ===================================================

  const handleStatusChange = (event) => {
    const value = event.target.value === 'true'

    setForm((previous) => ({
      ...previous,
      is_active: value,
    }))
  }

  // ===================================================
  // SAVE BRAND
  // ===================================================

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.brand_name.trim()) {
      setError('Brand name is required.')
      return
    }

    if (!form.vehicle_type.trim()) {
      setError('Vehicle type is required.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        brand_name: form.brand_name.trim(),
        vehicle_type: form.vehicle_type.trim(),
        logo_url: form.logo_url.trim() || null,
        is_active: form.is_active,
        updated_at: new Date().toISOString(),
      }

      // =================================================
      // EDIT
      // =================================================

      if (editingBrand) {
        const { error: updateError } = await supabase
          .from('vehicle_brands')
          .update(payload)
          .eq('id', editingBrand.id)

        if (updateError) {
          throw updateError
        }
      }

      // =================================================
      // ADD
      // =================================================

      else {
        const { error: insertError } = await supabase
          .from('vehicle_brands')
          .insert([
            {
              ...payload,
            },
          ])

        if (insertError) {
          throw insertError
        }
      }

      setShowModal(false)
      setEditingBrand(null)

      await fetchBrands()
    } catch (err) {
      console.error('Vehicle brand save error:', err)

      setError(
        err?.message ||
          'Unable to save vehicle brand.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ===================================================
  // OPEN DELETE MODAL
  // ===================================================

  const openDeleteModal = (brand) => {
    setDeletingBrand(brand)
    setError('')
    setShowDeleteModal(true)
  }

  // ===================================================
  // CLOSE DELETE MODAL
  // ===================================================

  const closeDeleteModal = () => {
    if (deleting) {
      return
    }

    setShowDeleteModal(false)
    setDeletingBrand(null)
    setError('')
  }

  // ===================================================
  // PERMANENT DELETE
  // ===================================================

  const handleDelete = async () => {
    if (!deletingBrand) {
      return
    }

    try {
      setDeleting(true)
      setError('')

      const { error: deleteError } = await supabase
        .from('vehicle_brands')
        .delete()
        .eq('id', deletingBrand.id)

      if (deleteError) {
        throw deleteError
      }

      setShowDeleteModal(false)
      setDeletingBrand(null)

      await fetchBrands()
    } catch (err) {
      console.error('Vehicle brand delete error:', err)

      setError(
        err?.message ||
          'Unable to delete vehicle brand.'
      )
    } finally {
      setDeleting(false)
    }
  }

  // ===================================================
  // SEARCH
  // ===================================================

  const filteredBrands = brands.filter((brand) => {
    const searchText = search
      .toLowerCase()
      .trim()

    if (!searchText) {
      return true
    }

    return (
      brand.brand_name
        ?.toLowerCase()
        .includes(searchText) ||
      brand.vehicle_type
        ?.toLowerCase()
        .includes(searchText)
    )
  })

  // ===================================================
  // LOGO FALLBACK
  // ===================================================

  const BrandLogo = ({
    brand,
    large = false,
  }) => {
    const [imageError, setImageError] =
      useState(false)

    const logoUrl = brand?.logo_url

    return (
      <div
        className={
          large
            ? 'flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm'
            : 'flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm'
        }
      >
        {logoUrl && !imageError ? (
          <img
            src={logoUrl}
            alt={brand?.brand_name || 'Brand logo'}
            className={
              large
                ? 'h-11 w-11 object-contain p-1.5'
                : 'h-8 w-8 object-contain p-1'
            }
            onError={() => setImageError(true)}
          />
        ) : (
          <MdDirectionsCar
            size={large ? 28 : 23}
            className="text-blue-500"
          />
        )}
      </div>
    )
  }

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="min-h-full bg-[#eef3f9] p-4 sm:p-6 lg:p-8">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <MdDirectionsCar size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[#0d1830]">
              Vehicle Brands
            </h1>

            <p className="text-sm text-slate-500">
              Manage vehicle brands and their information.
            </p>
          </div>

        </div>

        {/* =================================================
            HEADER BUTTONS
        ================================================= */}

        <div className="flex flex-col gap-3 sm:flex-row">

          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md"
          >
            <MdArrowBack size={21} />
            Back
          </button>

          {/* ADD BUTTON */}

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md"
          >
            <MdAdd size={21} />
            Add Vehicle Brand
          </button>

        </div>

      </div>

      {/* =================================================
          ERROR
      ================================================= */}

      {error &&
        !showModal &&
        !showDeleteModal && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

      {/* =================================================
          TABLE
      ================================================= */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* =================================================
            SEARCH BAR
        ================================================= */}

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
              placeholder="Search vehicle brands..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <button
            type="button"
            onClick={fetchBrands}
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

                {/* FIRST COLUMN CONTAINS LOGO */}

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Vehicle Brand
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Vehicle Type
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

              {/* =================================================
                  LOADING
              ================================================= */}

              {loading ? (
                <tr>
                  <td
                    colSpan="4"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Loading vehicle brands...
                  </td>
                </tr>
              ) : filteredBrands.length === 0 ? (
                <tr>
                  <td
                    colSpan="4"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No vehicle brands found.
                  </td>
                </tr>
              ) : (
                filteredBrands.map((brand) => (
                  <tr
                    key={brand.id}
                    className="border-b border-slate-100 transition hover:bg-slate-50"
                  >

                    {/* =================================================
                        BRAND + LOGO
                    ================================================= */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <BrandLogo brand={brand} />

                        <div>

                          <p className="font-semibold text-[#0d1830]">
                            {brand.brand_name}
                          </p>

                          <p className="text-xs text-slate-400">
                            {brand.id?.slice(0, 8)}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* =================================================
                        VEHICLE TYPE
                    ================================================= */}

                    <td className="px-5 py-4">

                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600">
                        {brand.vehicle_type || '-'}
                      </span>

                    </td>

                    {/* =================================================
                        STATUS
                    ================================================= */}

                    <td className="px-5 py-4">

                      {brand.is_active ? (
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

                    {/* =================================================
                        ACTIONS
                    ================================================= */}

                    <td className="px-5 py-4">

                      <div className="flex justify-end gap-2">

                        {/* EDIT */}

                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(brand)
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                          title="Edit"
                        >
                          <MdEdit size={19} />
                        </button>

                        {/* DELETE */}

                        <button
                          type="button"
                          onClick={() =>
                            openDeleteModal(brand)
                          }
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

          <div className="max-h-[95vh] w-full max-w-2xl overflow-hidden rounded-[28px] bg-white shadow-2xl">

            {/* =================================================
                BLUE MODAL HEADER
            ================================================= */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#142c68] via-[#19499d] to-[#2167f3] px-7 py-6 text-white">

              {/* Decorative circle */}

              <div className="absolute -right-8 -top-14 h-36 w-36 rounded-full bg-white/10" />

              <div className="relative flex items-start justify-between">

                <div>

                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 shadow-inner">
                    <MdDirectionsCar size={27} />
                  </div>

                  <h2 className="text-2xl font-bold">
                    {editingBrand
                      ? 'Edit Vehicle Brand'
                      : 'Add Vehicle Brand'}
                  </h2>

                  <p className="mt-1 text-sm text-blue-100">
                    {editingBrand
                      ? 'Update vehicle brand information'
                      : 'Create a new vehicle brand'}
                  </p>

                </div>

                {/* CLOSE */}

                <button
                  type="button"
                  onClick={closeModal}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                >
                  <MdClose size={24} />
                </button>

              </div>

            </div>

            {/* =================================================
                FORM
            ================================================= */}

            <form
              onSubmit={handleSubmit}
              className="max-h-[calc(95vh-180px)] overflow-y-auto"
            >

              <div className="space-y-5 p-7">

                {/* ERROR */}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {/* =================================================
                    BRAND NAME + VEHICLE TYPE
                ================================================= */}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                  {/* BRAND NAME */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                      Brand Name <span className="text-red-500">*</span>
                    </label>

                    <input
                      type="text"
                      name="brand_name"
                      value={form.brand_name}
                      onChange={handleChange}
                      placeholder="Maruti Suzuki / Toyota / Honda"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-[#33415c] outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                    />

                  </div>

                  {/* VEHICLE TYPE */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                      Vehicle Type <span className="text-red-500">*</span>
                    </label>

                    <select
                      name="vehicle_type"
                      value={form.vehicle_type}
                      onChange={handleChange}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-[#33415c] outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                    >
                      {vehicleTypes.map((type) => (
                        <option
                          key={type}
                          value={type}
                        >
                          {type}
                        </option>
                      ))}
                    </select>

                  </div>

                </div>

                {/* =================================================
                    LOGO URL
                ================================================= */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                    Logo URL
                  </label>

                  <input
                    type="text"
                    name="logo_url"
                    value={form.logo_url}
                    onChange={handleChange}
                    placeholder="https://example.com/logo.png"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-[#33415c] outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />

                </div>

                {/* =================================================
                    STATUS
                ================================================= */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                    Status <span className="text-red-500">*</span>
                  </label>

                  <select
                    value={form.is_active ? 'true' : 'false'}
                    onChange={handleStatusChange}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-[#33415c] outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  >

                    <option value="true">
                      Active
                    </option>

                    <option value="false">
                      Inactive
                    </option>

                  </select>

                </div>

                {/* =================================================
                    LOGO PREVIEW
                ================================================= */}

                <div className="rounded-xl border border-blue-100 bg-[#f5f9ff] p-4">

                  <div className="flex items-center gap-4">

                    {form.logo_url ? (
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                        <img
                          src={form.logo_url}
                          alt="Logo preview"
                          className="h-11 w-11 object-contain p-1"
                          onError={(event) => {
                            event.currentTarget.style.display =
                              'none'
                          }}
                        />

                      </div>
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                        <MdImage
                          size={28}
                          className="text-blue-500"
                        />
                      </div>
                    )}

                    <div>

                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-500">
                        Logo Preview
                      </p>

                      <p className="mt-1 font-semibold text-[#1d2b44]">
                        {form.brand_name ||
                          'Enter a brand'}
                      </p>

                      <p className="text-xs text-slate-500">
                        Logo automatically appears in the brand table.
                      </p>

                    </div>

                  </div>

                </div>

              </div>

              {/* =================================================
                  FOOTER
              ================================================= */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-white px-7 py-5 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  <MdCheckCircle size={19} />

                  {saving
                    ? 'Saving...'
                    : editingBrand
                      ? 'Save Changes'
                      : 'Add Vehicle Brand'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* =================================================
          DELETE MODAL
      ================================================= */}

      {showDeleteModal && deletingBrand && (

        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-2xl">

            {/* =================================================
                RED DELETE HEADER
            ================================================= */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#ff2939] via-[#ed1020] to-[#d90010] px-7 py-7 text-white">

              <div className="absolute -right-8 -top-14 h-36 w-36 rounded-full bg-white/10" />

              <div className="relative">

                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                  <MdDelete size={30} />
                </div>

                <h2 className="text-2xl font-bold">
                  Delete Vehicle Brand?
                </h2>

                <p className="mt-2 text-sm leading-6 text-red-100">
                  This action permanently removes the
                  vehicle brand from your database.
                </p>

              </div>

            </div>

            {/* =================================================
                DELETE CONTENT
            ================================================= */}

            <div className="p-7">

              {/* BRAND DETAILS */}

              <div className="mb-5 flex items-center gap-4 rounded-xl border border-slate-200 bg-[#f8fafc] p-4">

                <BrandLogo
                  brand={deletingBrand}
                  large
                />

                <div className="min-w-0">

                  <p className="truncate text-base font-bold text-[#26344d]">
                    {deletingBrand.brand_name}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {deletingBrand.vehicle_type ||
                      'Vehicle Brand'}
                  </p>

                </div>

              </div>

              {/* WARNING */}

              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">

                <div className="flex items-start gap-3">

                  <MdWarning
                    size={24}
                    className="mt-0.5 shrink-0 text-red-600"
                  />

                  <div>

                    <p className="text-sm font-bold text-red-700">
                      Permanent deletion
                    </p>

                    <p className="mt-1 text-sm leading-6 text-red-600">
                      The vehicle brand record will be
                      permanently deleted from the
                      Supabase vehicle_brands table and
                      cannot be recovered from this
                      application.
                    </p>

                  </div>

                </div>

              </div>

              {/* ERROR */}

              {error && (
                <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* =================================================
                  DELETE FOOTER
              ================================================= */}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deleting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#ed0715] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-200 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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

export default VehicleBrand