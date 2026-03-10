import { useCallback, useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  createStudent,
  deleteStudent,
  listStudents,
  updateStudent,
} from '../api/studentsApi.js'

function isValidEmail(email) {
  // Pragmatic email validation: checks basic local@domain.tld pattern.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

function validateStudent(values) {
  const errors = {}
  const name = values.name?.trim() ?? ''
  const email = values.email?.trim() ?? ''
  const ageRaw = values.age ?? ''
  const ageNum = Number.parseInt(String(ageRaw), 10)

  if (!name) errors.name = 'Name is required.'
  if (!email) errors.email = 'Email is required.'
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email.'
  if (String(ageRaw).trim() === '') errors.age = 'Age is required.'
  else if (Number.isNaN(ageNum)) errors.age = 'Age must be a number.'
  else if (ageNum < 1 || ageNum > 120) errors.age = 'Age must be between 1 and 120.'

  return errors
}

function downloadExcel(rows, filenameBase) {
  const dateStamp = new Date().toISOString().slice(0, 10)
  const filename = `${filenameBase}_${dateStamp}.xlsx`

  const sheetRows = rows.map((s) => ({
    Name: s.name,
    Email: s.email,
    Age: s.age,
  }))

  const ws = XLSX.utils.json_to_sheet(sheetRows, { header: ['Name', 'Email', 'Age'] })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Students')
  XLSX.writeFile(wb, filename, { compression: true })
}

export default function Table() {
  const [students, setStudents] = useState([])
  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', age: '' })
  const [errors, setErrors] = useState({})

  const refresh = useCallback(async (signal) => {
    const aborted = () => Boolean(signal?.aborted)
    if (!aborted()) {
      setError('')
      setIsLoading(true)
    }
    try {
      const rows = await listStudents(signal)
      if (aborted()) return
      setStudents(Array.isArray(rows) ? rows : [])
    } catch (e) {
      if (aborted() || e?.name === 'AbortError') return
      setStudents([])
      setError(e instanceof Error ? e.message : 'Failed to load students.')
    } finally {
      if (!aborted()) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    refresh(controller.signal)
    return () => controller.abort()
  }, [refresh])

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return students
    return students.filter((s) => {
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        String(s.age).includes(q)
      )
    })
  }, [students, query])

  function resetForm() {
    setEditingId(null)
    setForm({ name: '', email: '', age: '' })
    setErrors({})
  }

  function startEdit(student) {
    setEditingId(student.id)
    setForm({ name: student.name, email: student.email, age: String(student.age) })
    setErrors({})
  }

  async function onSubmit(e) {
    e.preventDefault()
    const nextErrors = validateStudent(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      age: Number.parseInt(String(form.age), 10),
    }

    setError('')
    setIsWorking(true)
    try {
      if (editingId) await updateStudent(editingId, payload)
      else await createStudent(payload)
      resetForm()
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed.')
    } finally {
      setIsWorking(false)
    }
  }

  async function onDelete(student) {
    const ok = window.confirm(`Delete ${student.name}? This cannot be undone.`)
    if (!ok) return

    setError('')
    setIsWorking(true)
    try {
      await deleteStudent(student.id)
      if (editingId === student.id) resetForm()
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed.')
    } finally {
      setIsWorking(false)
    }
  }

  const busy = isLoading || isWorking

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_30px_rgba(16,24,40,0.08)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-900 px-5 py-4 text-white">
        <h1 className="text-[18px] font-semibold tracking-wide">Student Table</h1>
        <div className="whitespace-nowrap text-xs/5 opacity-90">
          {students.length} total, {filteredStudents.length} visible
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[380px_1fr]">
        <aside className="border-b border-slate-200 bg-[radial-gradient(800px_400px_at_20%_0%,#f8fafc_0%,#ffffff_55%,#ffffff_100%)] px-5 py-4 md:border-b-0 md:border-r">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">
            {editingId ? 'Edit Student' : 'Add Student'}
          </h2>
          <form className="grid gap-3" onSubmit={onSubmit}>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="st_name">
                Name
              </label>
              <input
                id="st_name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                disabled={busy}
                placeholder="Enter name"
                autoComplete="name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              {errors.name ? <div className="mt-1.5 text-xs text-red-700">{errors.name}</div> : null}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="st_email">
                Email
              </label>
              <input
                id="st_email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                disabled={busy}
                placeholder="Enter email"
                autoComplete="email"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              {errors.email ? <div className="mt-1.5 text-xs text-red-700">{errors.email}</div> : null}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="st_age">
                Age
              </label>
              <input
                id="st_age"
                value={form.age}
                onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
                disabled={busy}
                placeholder="Enter age"
                inputMode="numeric"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              {errors.age ? <div className="mt-1.5 text-xs text-red-700">{errors.age}</div> : null}
            </div>

            <div className="mt-1 flex flex-wrap gap-2">
              <button
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_18px_rgba(37,99,235,0.18)] transition hover:bg-blue-700 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                type="submit"
                disabled={busy}
              >
                {editingId ? (isWorking ? 'Updating...' : 'Update') : isWorking ? 'Adding...' : 'Add'}
              </button>
              <button
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                type="button"
                onClick={resetForm}
                disabled={busy || (!editingId && !form.name && !form.email && !form.age)}
              >
                Cancel
              </button>
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
                {error}
              </div>
            ) : null}
          </form>
        </aside>

        <main className="px-5 py-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex w-full flex-1 items-center gap-2 sm:min-w-[320px]">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or age..."
                disabled={isLoading}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <button
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                type="button"
                onClick={() => setQuery('')}
                disabled={isLoading || query.trim() === ''}
              >
                Clear
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                type="button"
                onClick={() => downloadExcel(students, 'students_all')}
                disabled={busy || students.length === 0}
                title="Downloads all rows"
              >
                Download All (Excel)
              </button>
              <button
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                type="button"
                onClick={() => downloadExcel(filteredStudents, 'students_filtered')}
                disabled={busy || filteredStudents.length === 0}
                title="Downloads current filtered rows"
              >
                Download Filtered (Excel)
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200">
            {isLoading ? (
              <div className="flex items-center gap-3 px-4 py-4 text-sm text-slate-600">
                <span
                  className="h-2.5 w-2.5 animate-pulse rounded-full bg-blue-600 shadow-[0_0_0_6px_rgba(37,99,235,0.15)]"
                  aria-hidden="true"
                />
                <span className="font-medium">Loading students...</span>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="px-4 py-4 text-sm text-slate-500">
                No students match the current filter.
              </div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="w-[28%] bg-slate-50 px-3 py-3 text-left text-xs font-semibold text-slate-700">
                      Name
                    </th>
                    <th className="bg-slate-50 px-3 py-3 text-left text-xs font-semibold text-slate-700">
                      Email
                    </th>
                    <th className="w-[90px] bg-slate-50 px-3 py-3 text-left text-xs font-semibold text-slate-700">
                      Age
                    </th>
                    <th className="w-[180px] bg-slate-50 px-3 py-3 text-left text-xs font-semibold text-slate-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50/60">
                      <td className="border-t border-slate-100 px-3 py-3 text-sm text-slate-900">
                        {student.name}
                      </td>
                      <td className="border-t border-slate-100 px-3 py-3 text-sm text-slate-900">
                        {student.email}
                      </td>
                      <td className="border-t border-slate-100 px-3 py-3 text-sm text-slate-900">
                        {student.age}
                      </td>
                      <td className="border-t border-slate-100 px-3 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                            type="button"
                            onClick={() => startEdit(student)}
                            disabled={busy}
                          >
                            Edit
                          </button>
                          <button
                            className="rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
                            type="button"
                            onClick={() => onDelete(student)}
                            disabled={busy}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
