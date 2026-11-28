import { useEffect, useState } from 'react'

import {
  MdAdd,
  MdEdit,
  MdDelete,
  MdClose,
  MdPeople,
  MdSearch,
  MdRefresh,
  MdCheckCircle,
  MdCancel,
  MdArrowBack,
  MdWarning,
} from 'react-icons/md'

import { supabase } from '../../lib/supabase'

// =====================================================
// USERS MASTER
// =====================================================

function Users() {

  const [users, setUsers] = useState([])

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState(false)

  const [search, setSearch] = useState('')

  const [showModal, setShowModal] = useState(false)

  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [editingUser, setEditingUser] = useState(null)

  const [deletingUser, setDeletingUser] = useState(null)

  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'user',
    phone: '',
    status: 'active',
  })

  // ===================================================
  // FETCH USERS
  // ===================================================

  const fetchUsers = async () => {

    try {

      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('users')
        .select('id, name, email, role, phone, status')
        .order('name', { ascending: true })

      if (fetchError) {
        throw fetchError
      }

      setUsers(data || [])

    } catch (err) {

      console.error('Users fetch error:', err)

      setError(
        err?.message ||
        'Unable to load users.'
      )

    } finally {

      setLoading(false)

    }

  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // ===================================================
  // BACK
  // ===================================================

  const handleBack = () => {

    window.history.back()

  }

  // ===================================================
  // ADD USER
  // ===================================================

  const openAddModal = () => {

    setEditingUser(null)

    setForm({
      name: '',
      email: '',
      role: 'user',
      phone: '',
      status: 'active',
    })

    setError('')
    setShowModal(true)

  }

  // ===================================================
  // EDIT USER
  // ===================================================

  const openEditModal = (user) => {

    setEditingUser(user)

    setForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'user',
      phone: user.phone || '',
      status: user.status || 'active',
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
    setEditingUser(null)
    setError('')

  }

  // ===================================================
  // FORM CHANGE
  // ===================================================

  const handleChange = (event) => {

    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

  }

  // ===================================================
  // SAVE USER
  // ===================================================

  const handleSubmit = async (event) => {

    event.preventDefault()

    if (!form.name.trim()) {

      setError('User name is required.')
      return

    }

    if (!form.email.trim()) {

      setError('Email is required.')
      return

    }

    try {

      setSaving(true)
      setError('')

      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        phone: form.phone.trim() || null,
        status: form.status,
      }

      // =================================================
      // EDIT
      // =================================================

      if (editingUser) {

        const { error: updateError } = await supabase
          .from('users')
          .update(payload)
          .eq('id', editingUser.id)

        if (updateError) {
          throw updateError
        }

      }

      // =================================================
      // ADD
      // =================================================

      else {

        const { error: insertError } = await supabase
          .from('users')
          .insert([
            {
              ...payload,
              password: null,
            },
          ])

        if (insertError) {
          throw insertError
        }

      }

      // Close modal after successful database operation

      setShowModal(false)
      setEditingUser(null)

      // Reload actual database data

      await fetchUsers()

    } catch (err) {

      console.error('User save error:', err)

      setError(
        err?.message ||
        'Unable to save user.'
      )

    } finally {

      setSaving(false)

    }

  }

  // ===================================================
  // OPEN DELETE MODAL
  // ===================================================

  const openDeleteModal = (user) => {

    setDeletingUser(user)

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

    setDeletingUser(null)

  }

  // ===================================================
  // PERMANENT DELETE
  // ===================================================

  const handleDelete = async () => {

    if (!deletingUser) {
      return
    }

    try {

      setDeleting(true)
      setError('')

      const { error: deleteError } = await supabase
        .from('users')
        .delete()
        .eq('id', deletingUser.id)

      if (deleteError) {
        throw deleteError
      }

      // Close delete modal

      setShowDeleteModal(false)

      setDeletingUser(null)

      // Fetch latest database records

      await fetchUsers()

    } catch (err) {

      console.error('User delete error:', err)

      setError(
        err?.message ||
        'Unable to delete user.'
      )

    } finally {

      setDeleting(false)

    }

  }

  // ===================================================
  // FILTER
  // ===================================================

  const filteredUsers = users.filter((user) => {

    const searchText = search.toLowerCase().trim()

    if (!searchText) {
      return true
    }

    return (
      user.name?.toLowerCase().includes(searchText) ||
      user.email?.toLowerCase().includes(searchText) ||
      user.role?.toLowerCase().includes(searchText) ||
      user.phone?.toLowerCase().includes(searchText) ||
      user.status?.toLowerCase().includes(searchText)
    )

  })

  // ===================================================
  // RENDER
  // ===================================================

  return (

    <div className="min-h-full bg-[#eef3f9] p-4 sm:p-6 lg:p-8">

      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-600">

            <MdPeople size={25} />

          </div>

          <div>

            <h1 className="text-2xl font-bold text-[#0d1830]">
              Users
            </h1>

            <p className="text-sm text-slate-500">
              Manage system users and their access information.
            </p>

          </div>

        </div>

        {/* =================================================
            BACK + ADD BUTTONS
        ================================================= */}

        <div className="flex flex-col gap-3 sm:flex-row">

          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={handleBack}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >

            <MdArrowBack size={21} />

            Back

          </button>

          {/* ADD USER */}

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >

            <MdAdd size={21} />

            Add User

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
          USERS TABLE
      ================================================= */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* =================================================
            SEARCH + REFRESH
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
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />

          </div>

          <button
            type="button"
            onClick={fetchUsers}
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >

            <MdRefresh
              size={20}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh

          </button>

        </div>

        {/* =================================================
            TABLE
        ================================================= */}

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px]">

            <thead>

              <tr className="border-b border-slate-200 bg-slate-50">

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  User
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Email
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Role
                </th>

                <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Phone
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
                    colSpan="6"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >

                    Loading users...

                  </td>

                </tr>

              )

              /* =================================================
                 EMPTY
              ================================================= */

              : filteredUsers.length === 0 ? (

                <tr>

                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >

                    No users found.

                  </td>

                </tr>

              )

              /* =================================================
                 DATA
              ================================================= */

              : (

                filteredUsers.map((user) => (

                  <tr
                    key={user.id}
                    className="border-b border-slate-100 transition hover:bg-slate-50"
                  >

                    {/* USER */}

                    <td className="px-5 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 font-bold text-green-700">

                          {user.name?.charAt(0)?.toUpperCase() || 'U'}

                        </div>

                        <div>

                          <p className="font-semibold text-[#0d1830]">

                            {user.name}

                          </p>

                          <p className="text-xs text-slate-400">

                            {user.id?.slice(0, 8)}

                          </p>

                        </div>

                      </div>

                    </td>

                    {/* EMAIL */}

                    <td className="px-5 py-4 text-sm text-slate-600">

                      {user.email}

                    </td>

                    {/* ROLE */}

                    <td className="px-5 py-4">

                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold capitalize text-blue-600">

                        {user.role || 'user'}

                      </span>

                    </td>

                    {/* PHONE */}

                    <td className="px-5 py-4 text-sm text-slate-500">

                      {user.phone || '-'}

                    </td>

                    {/* STATUS */}

                    <td className="px-5 py-4">

                      {user.status?.toLowerCase() === 'active' ? (

                        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-600">

                          <MdCheckCircle size={16} />

                          Active

                        </span>

                      ) : (

                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600">

                          <MdCancel size={16} />

                          {user.status || 'Inactive'}

                        </span>

                      )}

                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">

                      <div className="flex justify-end gap-2">

                        {/* EDIT */}

                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          title="Edit User"
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                        >

                          <MdEdit size={19} />

                        </button>

                        {/* DELETE */}

                        <button
                          type="button"
                          onClick={() => openDeleteModal(user)}
                          title="Delete User"
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-100"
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

      {/* =====================================================
          ADD / EDIT USER MODAL
      ===================================================== */}

      {showModal && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <div className="max-h-[95vh] w-full max-w-2xl overflow-hidden rounded-[28px] bg-white shadow-2xl">

            {/* =================================================
                BLUE HEADER
            ================================================= */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#163c83] via-[#1555bd] to-[#2167f3] px-7 py-6 text-white sm:px-8">

              {/* Decorative circle */}

              <div className="absolute -right-10 -top-20 h-40 w-40 rounded-full bg-white/10" />

              <div className="absolute right-5 top-5 h-10 w-10 rounded-full bg-white/10" />

              {/* Close */}

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
              >

                <MdClose size={24} />

              </button>

              {/* Icon */}

              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 shadow-sm">

                <MdPeople size={27} />

              </div>

              <h2 className="text-2xl font-bold">

                {editingUser
                  ? 'Edit User'
                  : 'Add User'}

              </h2>

              <p className="mt-1 text-sm text-blue-100">

                {editingUser
                  ? 'Update user information'
                  : 'Create a new system user'}

              </p>

            </div>

            {/* =================================================
                FORM BODY
            ================================================= */}

            <form
              onSubmit={handleSubmit}
              className="max-h-[calc(95vh-180px)] overflow-y-auto"
            >

              <div className="space-y-5 p-6 sm:p-7">

                {/* ERROR */}

                {error && (

                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">

                    {error}

                  </div>

                )}

                {/* =================================================
                    NAME + EMAIL
                ================================================= */}

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                  {/* NAME */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-[#33415c]">

                      Name

                      <span className="text-red-500">
                        {' '}*
                      </span>

                    </label>

                    <input
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter user name"
                      disabled={saving}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                    />

                  </div>

                  {/* EMAIL */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-[#33415c]">

                      Email

                      <span className="text-red-500">
                        {' '}*
                      </span>

                    </label>

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="user@example.com"
                      disabled={saving}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                    />

                  </div>

                </div>

                {/* =================================================
                    ROLE + STATUS
                ================================================= */}

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                  {/* ROLE */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                      Role
                    </label>

                    <select
                      name="role"
                      value={form.role}
                      onChange={handleChange}
                      disabled={saving}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                    >

                      <option value="admin">
                        Admin
                      </option>

                      <option value="manager">
                        Manager
                      </option>

                      <option value="user">
                        User
                      </option>

                    </select>

                  </div>

                  {/* STATUS */}

                  <div>

                    <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                      Status
                    </label>

                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      disabled={saving}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                    >

                      <option value="active">
                        Active
                      </option>

                      <option value="inactive">
                        Inactive
                      </option>

                    </select>

                  </div>

                </div>

                {/* =================================================
                    PHONE
                ================================================= */}

                <div>

                  <label className="mb-2 block text-sm font-semibold text-[#33415c]">
                    Phone
                  </label>

                  <input
                    type="text"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    disabled={saving}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                  />

                </div>

                {/* =================================================
                    AUTH INFO
                ================================================= */}

                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">

                  <p className="text-xs leading-5 text-blue-700">

                    <span className="font-bold">
                      Authentication:
                    </span>{' '}

                    Password management should later be handled through
                    Supabase Authentication. Passwords are not managed
                    from this Master Data screen.

                  </p>

                </div>

              </div>

              {/* =================================================
                  FOOTER
              ================================================= */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-6 py-5 sm:flex-row sm:justify-end sm:px-7">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#2167f3] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saving ? (

                    <>
                      <MdRefresh
                        size={19}
                        className="animate-spin"
                      />

                      Saving...

                    </>

                  ) : (

                    <>
                      <MdCheckCircle size={19} />

                      {editingUser
                        ? 'Save Changes'
                        : 'Add User'}

                    </>

                  )}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* =====================================================
          DELETE USER MODAL
      ===================================================== */}

      {showDeleteModal && deletingUser && (

        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">

          <div className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-2xl">

            {/* =================================================
                RED HEADER
            ================================================= */}

            <div className="relative overflow-hidden bg-gradient-to-br from-[#ff2938] via-[#ef1628] to-[#d90016] px-7 py-7 text-white sm:px-8">

              <div className="absolute -right-10 -top-16 h-36 w-36 rounded-full bg-white/10" />

              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
              >

                <MdClose size={24} />

              </button>

              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">

                <MdDelete size={30} />

              </div>

              <h2 className="text-2xl font-bold">
                Delete User?
              </h2>

              <p className="mt-2 max-w-md text-sm leading-6 text-red-100">

                This action permanently removes the user
                from your database.

              </p>

            </div>

            {/* =================================================
                DELETE BODY
            ================================================= */}

            <div className="p-6 sm:p-7">

              {/* USER CARD */}

              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-[#f8fafc] p-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-lg font-bold text-green-700">

                  {deletingUser.name?.charAt(0)?.toUpperCase() || 'U'}

                </div>

                <div className="min-w-0">

                  <p className="truncate text-base font-bold text-[#0d1830]">

                    {deletingUser.name}

                  </p>

                  <p className="truncate text-sm text-slate-500">

                    {deletingUser.email}

                  </p>

                </div>

              </div>

              {/* WARNING */}

              <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4">

                <div className="flex gap-3">

                  <div className="mt-0.5 shrink-0 text-red-600">

                    <MdWarning size={22} />

                  </div>

                  <div>

                    <p className="text-sm font-bold text-red-700">

                      Permanent deletion

                    </p>

                    <p className="mt-1 text-sm leading-6 text-red-600">

                      The user record will be permanently deleted
                      from the Supabase <b>users</b> table and
                      cannot be recovered from this application.

                    </p>

                  </div>

                </div>

              </div>

            </div>

            {/* =================================================
                DELETE FOOTER
            ================================================= */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-5 sm:flex-row sm:justify-end sm:px-7">

              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >

                Cancel

              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#ed0013] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-200 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >

                {deleting ? (

                  <>
                    <MdRefresh
                      size={19}
                      className="animate-spin"
                    />

                    Deleting...

                  </>

                ) : (

                  <>
                    <MdDelete size={19} />

                    Permanently Delete

                  </>

                )}

              </button>

            </div>

          </div>

        </div>

      )}

    </div>

  )

}

export default Users