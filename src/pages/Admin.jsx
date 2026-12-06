import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { FileText, Users, GraduationCap, Inbox, Eye, BookOpen, Copy, Trash2, Download, Check, X, LayoutDashboard, MessageSquare, Calendar, Star, CreditCard, Clock, Globe, Menu, X as XIcon, Award, Smartphone, UserCheck } from 'lucide-react'
import { useSEO } from '../components/ui'
import { api, tokens } from '../lib/api'
import { useAuth } from '../lib/auth'

import { STATUSES, pill, fmt, useList, Pager, Table } from './adminKit'
import AdminAcademy from './AdminAcademy'
import AdminPages from './AdminPages'
import AdminContent from './AdminContent'
import Tutors from './Tutors'

function Overview() {
  const [s, setS] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api('/admin/stats/').then(setS).catch((e) => setErr(e.message)) }, [])
  if (err) return <p className="text-red-600">{err}</p>
  if (!s) return <p className="text-zinc-500">Loading…</p>
  const cards = [
    [Inbox, 'New quotes', s.quotes_new], [FileText, 'Quotes (7 days)', s.quotes_week], [FileText, 'All quotes', s.quotes_total],
    [Users, 'Users', s.users_total], [GraduationCap, 'Academy waitlist', s.waitlist_total], [BookOpen, 'Course registrations', s.registrations_total], [Eye, 'Cookie visitors', s.visitors_total],
  ]
  const max = Math.max(1, ...s.by_service.map((x) => x.n))
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([I, l, v]) => (
          <div key={l} className="rounded-2xl border border-zinc-200 bg-white p-5">
            <I size={20} className="text-zinc-400" /><p className="mt-3 text-3xl font-extrabold">{v}</p><p className="text-sm text-zinc-500">{l}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h3 className="mb-4 font-bold">Quotes by service</h3>
          {s.by_service.length === 0 && <p className="text-sm text-zinc-500">No quotes yet.</p>}
          <div className="space-y-3">{s.by_service.map((x) => (
            <div key={x.service}><div className="mb-1 flex justify-between text-sm"><span>{x.service}</span><b>{x.n}</b></div>
              <div className="h-2 rounded bg-zinc-100"><div className="h-2 rounded bg-brand-grad" style={{ width: `${(x.n / max) * 100}%` }} /></div></div>
          ))}</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6">
          <h3 className="mb-4 font-bold">Pipeline</h3>
          <div className="flex flex-wrap gap-3">{Object.entries(STATUSES).map(([k, l]) => (
            <span key={k} className={`rounded-full px-4 py-2 text-sm font-semibold ${pill[k]}`}>{l}: {s.by_status[k] || 0}</span>
          ))}</div>
        </div>
      </div>
    </div>
  )
}

function Quotes() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(null)
  const [d, , setD] = useList('/admin/quotes/', page, status ? `&status=${status}` : '')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const patch = async (q, body) => {
    setSaving(true)
    try {
      const r = await api(`/admin/quotes/${q.id}/`, { method: 'PATCH', body })
      setD((x) => ({ ...x, results: x.results.map((i) => (i.id === q.id ? r : i)) }))
    } catch (e) { alert(e.message) } finally { setSaving(false) }
  }
  const toggle = (q) => { setOpen(open === q.id ? null : q.id); setNotes(q.notes || '') }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200 p-4">
        <h2 className="font-bold">Quote requests</h2>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" aria-label="Filter by status">
          <option value="">All statuses</option>{Object.entries(STATUSES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      <Table head={['Client', 'Service', 'Budget', 'Received', 'Status']} loading={d.loading} error={d.error} empty={!d.loading && !d.error && d.results.length === 0}>
        {d.results.map((q) => (
          <FragmentRow key={q.id}>
            <tr className="cursor-pointer hover:bg-zinc-50" onClick={() => toggle(q)}>
              <td className="px-4 py-3"><p className="font-semibold">{q.name}</p><p className="text-xs text-zinc-500">{q.email}</p></td>
              <td className="px-4 py-3">{q.service || '—'}</td><td className="px-4 py-3">{q.budget || '—'}</td><td className="px-4 py-3 text-zinc-500">{fmt(q.created_at)}</td>
              <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                <select value={q.status} onChange={(e) => patch(q, { status: e.target.value })} className={`rounded-full px-3 py-1 text-xs font-semibold ${pill[q.status]}`} aria-label="Quote status">
                  {Object.entries(STATUSES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </td>
            </tr>
            {open === q.id && (
              <tr className="bg-zinc-50"><td colSpan={5} className="px-4 py-5">
                <div className="grid gap-6 md:grid-cols-2">
                  <div><p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Project details</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{q.message}</p>
                    <p className="mt-3 text-sm text-zinc-600">Phone: {q.phone || '—'}</p>
                    <a href={`mailto:${q.email}?subject=Your Techive quote request`} className="mt-1 inline-block text-sm font-semibold underline">Reply by email</a></div>
                  <div><label className="text-xs font-bold uppercase tracking-widest text-zinc-500" htmlFor={`n${q.id}`}>Internal notes</label>
                    <textarea id={`n${q.id}`} rows={4} className="input mt-2" value={notes} onChange={(e) => setNotes(e.target.value)} />
                    <button disabled={saving} onClick={() => patch(q, { notes })} className="btn-dark mt-3 !py-2">{saving ? 'Saving…' : 'Save notes'}</button></div>
                </div>
              </td></tr>
            )}
          </FragmentRow>
        ))}
      </Table>
      <Pager page={page} setPage={setPage} count={d.count} />
    </div>
  )
}
const FragmentRow = ({ children }) => <>{children}</>

function Simple({ title, path, head, row, extra }) {
  const [page, setPage] = useState(1)
  const [d] = useList(path, page)
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-200 p-4"><h2 className="font-bold">{title}</h2>{extra?.(d)}</div>
      <Table head={head} loading={d.loading} error={d.error} empty={!d.loading && !d.error && d.results.length === 0}>
        {d.results.map((r) => <tr key={r.id} className="hover:bg-zinc-50">{row(r)}</tr>)}
      </Table>
      <Pager page={page} setPage={setPage} count={d.count} />
    </div>
  )
}

function UsersTab() {
  const [page, setPage] = useState(1)
  const [d, load] = useList('/admin/users/', page)
  const [busy, setBusy] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [nf, setNf] = useState({ name: '', email: '', phone: '', password: '' })
  const [nerr, setNerr] = useState('')
  const createUser = async (e) => {
    e.preventDefault(); setBusy(true); setNerr('')
    const [first_name, ...rest] = nf.name.trim().split(/\s+/)
    try {
      await api('/admin/tutors/create/', { method: 'POST', body: { email: nf.email, name: nf.name, password: nf.password } })
      setShowNew(false); setNf({ name: '', email: '', phone: '', password: '' }); load()
    } catch (x) { setNerr(x.data?.detail || x.message) } finally { setBusy(false) }
  }
  const del = async (u) => {
    if (!confirm(`Delete ${u.email}? This cannot be undone.`)) return
    setBusy(true)
    try { await api(`/admin/users/${u.id}/`, { method: 'DELETE' }); load() }
    catch (e) { alert(e.data?.detail || e.message) }
    finally { setBusy(false) }
  }
  const toggleActive = async (u) => {
    setBusy(true)
    try { await api(`/admin/users/${u.id}/`, { method: 'PATCH', body: { is_active: !u.is_active } }); load() }
    catch (e) { alert(e.data?.detail || e.message) }
    finally { setBusy(false) }
  }
  const downloadCSV = async () => {
    const t = tokens.get()
    const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/users/export/`, { headers: { Authorization: `Bearer ${t.access}` } })
    if (!res.ok) { alert('Download failed'); return }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `users-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-200 p-4">
        <h2 className="font-bold">Users</h2>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowNew(!showNew)} className="btn-light !py-2"><Users size={16} className="mr-2" />{showNew ? 'Close' : 'New account'}</button>
          <button onClick={downloadCSV} className="btn-light !py-2"><Download size={16} className="mr-2" />Download CSV</button>
        </div>
      </div>
      {showNew && (
        <form onSubmit={createUser} className="grid gap-3 border-b border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
          <p className="text-sm font-bold text-zinc-600 sm:col-span-2">Create an account (e.g. a tutor) — they sign in at academy.techiveitsolution.co.ke/tutor with this email + password.</p>
          <input required className="input" placeholder="Full name" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} />
          <input required type="email" className="input" placeholder="Email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} />
          <input className="input" placeholder="Phone (optional)" value={nf.phone} onChange={(e) => setNf({ ...nf, phone: e.target.value })} />
          <input required type="text" minLength={8} className="input" placeholder="Password (min 8 chars)" value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} />
          {nerr && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{nerr}</p>}
          <div className="sm:col-span-2"><button disabled={busy} className="btn-dark !py-2">{busy ? 'Creating…' : 'Create account'}</button></div>
        </form>
      )}
      <Table head={['Email', 'Name', 'Role', 'Quotes', 'Joined', 'Last login', '']} loading={d.loading} error={d.error} empty={!d.loading && !d.error && d.results.length === 0}>
        {d.results.map((u) => (
          <tr key={u.id} className="hover:bg-zinc-50">
            <td className="px-4 py-3 font-medium">{u.email}</td>
            <td className="px-4 py-3">{`${u.first_name} ${u.last_name}`.trim() || '—'}</td>
            <td className="px-4 py-3">{u.is_staff ? 'Staff' : u.is_tutor ? 'Tutor' : 'Client'}</td>
            <td className="px-4 py-3">{u.quotes}</td>
            <td className="px-4 py-3 text-zinc-500">{fmt(u.date_joined)}</td>
            <td className="px-4 py-3 text-zinc-500">{fmt(u.last_login)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-right">
              <button onClick={() => toggleActive(u)} className="mr-3 text-sm font-semibold underline" title={u.is_active ? 'Deactivate' : 'Reactivate'}>
                {u.is_active ? <X size={16} /> : <Check size={16} />}
              </button>
              <button onClick={() => del(u)} disabled={busy} className="text-red-600" title="Delete"><Trash2 size={16} /></button>
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={page} setPage={setPage} count={d.count} />
    </div>
  )
}

const TABS = [['overview', 'Overview'], ['quotes', 'Quotes'], ['users', 'Users'], ['courses', 'Courses'], ['content', 'Course content'], ['students', 'Students'], ['quiz', 'Quiz Attempts'], ['sessions', 'Sessions'], ['ratings', 'Ratings'], ['payments', 'Payments'], ['waitlist', 'Waitlist'], ['pages', 'Pages'], ['visitors', 'Visitors']]

export default function Admin() {
  useSEO('Admin', '', 'https://techiveitsolution.co.ke/admin', '/logo.png', true)
  useEffect(() => { document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex,nofollow') }, [])
  const { user, ready } = useAuth()
  const [tab, setTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  if (!ready) return <div className="min-h-screen bg-ink" />
  if (!user) return <Navigate to="/auth?next=/admin" replace />
  if (!user.is_staff) return (
    <section className="grid min-h-screen place-items-center bg-ink px-6 text-center text-white">
      <div><h1 className="text-3xl font-extrabold">Not authorized</h1><p className="mt-2 text-zinc-400">This area is for Techive staff only.</p></div>
    </section>
  )

  const sidebarItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'quotes', label: 'Quotes', icon: FileText },
    { key: 'users', label: 'Users', icon: Users },
    { key: 'courses', label: 'Courses', icon: GraduationCap },
    { key: 'content', label: 'Course Content', icon: BookOpen },
    { key: 'tutors', label: 'Tutors', icon: UserCheck },
    { key: 'students', label: 'Students', icon: Users },
    { key: 'sms', label: 'SMS', icon: Smartphone },
    { key: 'quiz', label: 'Quiz Attempts', icon: MessageSquare },
    { key: 'sessions', label: 'Sessions', icon: Calendar },
    { key: 'ratings', label: 'Ratings', icon: Star },
    { key: 'payments', label: 'Payments', icon: CreditCard },
    { key: 'certificates', label: 'Certificates', icon: Award },
    { key: 'waitlist', label: 'Waitlist', icon: Clock },
    { key: 'pages', label: 'Pages', icon: FileText },
    { key: 'visitors', label: 'Visitors', icon: Eye },
  ]

  return (
    <div className="flex min-h-screen bg-zinc-100">
      {/* Mobile menu button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed left-4 top-4 z-50 rounded-lg bg-white p-2 shadow-lg md:hidden"
      >
        {sidebarOpen ? <XIcon size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-ink text-white transition-transform duration-200 md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-full flex-col">
          <div className="border-b border-zinc-800 p-6">
            <h1 className="text-xl font-extrabold">Techive Admin</h1>
            <p className="mt-1 text-sm text-zinc-400 truncate">{user.email}</p>
          </div>
          <nav className="flex-1 overflow-y-auto p-4">
            <ul className="space-y-1">
              {sidebarItems.map(({ key, label, icon: Icon }) => (
                <li key={key}>
                  <button
                    onClick={() => { setTab(key); setSidebarOpen(false) }}
                    className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition ${tab === key ? 'bg-brand-grad text-white' : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'}`}
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-zinc-800 p-4">
            <button onClick={() => window.location.href = '/'} className="w-full rounded-lg bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-700">
              ← Back to site
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 md:p-10">
          {tab === 'overview' && <Overview />}
          {tab === 'quotes' && <Quotes />}
          {tab === 'users' && <UsersTab />}
          {tab === 'courses' && <AdminAcademy view="courses" />}
          {tab === 'content' && <AdminContent />}
          {tab === 'tutors' && <Tutors />}
          {tab === 'students' && <AdminAcademy view="students" />}
          {tab === 'sms' && <AdminAcademy view="sms" />}
          {tab === 'quiz' && <AdminAcademy view="quiz" />}
          {tab === 'sessions' && <AdminAcademy view="sessions" />}
          {tab === 'ratings' && <AdminAcademy view="ratings" />}
          {tab === 'payments' && <AdminAcademy view="payments" />}
          {tab === 'certificates' && <AdminAcademy view="certificates" />}
          {tab === 'pages' && <AdminPages view="pages" />}
          {tab === 'visitors' && <AdminPages view="visitors" />}
          {tab === 'waitlist' && <Simple title="Academy waitlist" path="/admin/waitlist/" head={['Email', 'Name', 'Interested in', 'Joined']}
            extra={(d) => <button onClick={() => navigator.clipboard?.writeText(d.results.map((r) => r.email).join(', '))} className="flex items-center gap-2 text-sm font-semibold text-zinc-600 hover:text-ink"><Copy size={16} />Copy page emails</button>}
            row={(w) => <><td className="px-4 py-3 font-medium">{w.email}</td><td className="px-4 py-3">{w.name || '—'}</td><td className="px-4 py-3">{w.course || '—'}</td><td className="px-4 py-3 text-zinc-500">{fmt(w.created_at)}</td></>} />}
        </div>
      </main>
    </div>
  )
}
