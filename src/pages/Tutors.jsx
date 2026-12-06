import { useState, useEffect } from 'react'
import { Plus, Trash2, UserCheck } from 'lucide-react'
import { api } from '../lib/api'
import { Table, Card, errText } from './adminKit'

export default function Tutors() {
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [nf, setNf] = useState({ name: '', email: '', password: '' })
  const [nerr, setNerr] = useState('')
  const [users, setUsers] = useState([])

  const load = () => {
    setBusy(true)
    api('/admin/users/?page=1').then((r) => {
      const all = Array.isArray(r) ? r : r.results || []
      setUsers(all)
      // Filter for tutors (users assigned to any course)
      api('/admin/courses/?page=1').then((cr) => {
        const courses = Array.isArray(cr) ? cr : cr.results || []
        const tutorIds = new Set()
        courses.forEach((c) => (c.tutor_users || []).forEach((tid) => tutorIds.add(tid)))
        setItems(all.filter((u) => tutorIds.has(u.id)))
      }).catch(() => setItems([]))
    }).catch(() => {}).finally(() => setBusy(false))
  }

  useEffect(() => { load() }, [])

  const createUser = async (e) => {
    e.preventDefault(); setBusy(true); setNerr('')
    try {
      await api('/admin/tutors/create/', { method: 'POST', body: { email: nf.email, name: nf.name, password: nf.password } })
      setShowNew(false); setNf({ name: '', email: '', password: '' }); load()
    } catch (x) { setNerr(x.data?.detail || x.message) } finally { setBusy(false) }
  }

  const assignToCourse = async (userId, courseId) => {
    setBusy(true)
    try {
      const course = users.find((u) => u.id === userId)?.taught_courses?.find((c) => c.id === courseId)
      if (course) {
        await api(`/admin/courses/${courseId}/`, { method: 'PATCH', body: { tutor_users: course.tutor_users.filter((id) => id !== userId) } })
      } else {
        const coursesResp = await api('/admin/courses/?page=1')
        const allCourses = Array.isArray(coursesResp) ? coursesResp : coursesResp.results || []
        const c = allCourses.find((c) => c.id === courseId)
        await api(`/admin/courses/${courseId}/`, { method: 'PATCH', body: { tutor_users: [...(c.tutor_users || []), userId] } })
      }
      load()
    } catch (x) { alert(errText(x)) } finally { setBusy(false) }
  }

  const removeTutor = async (userId) => {
    if (!confirm('Remove this tutor from all courses?')) return
    setBusy(true)
    try {
      const coursesResp = await api('/admin/courses/?page=1')
      const allCourses = Array.isArray(coursesResp) ? coursesResp : coursesResp.results || []
      for (const c of allCourses) {
        if (c.tutor_users?.includes(userId)) {
          await api(`/admin/courses/${c.id}/`, { method: 'PATCH', body: { tutor_users: c.tutor_users.filter((id) => id !== userId) } })
        }
      }
      load()
    } catch (x) { alert(errText(x)) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <Card title="Tutors" extra={<button onClick={() => setShowNew(!showNew)} className="btn-light !py-2"><Plus size={16} className="mr-2" />New tutor</button>}>
        {showNew && (
          <form onSubmit={createUser} className="mb-6 grid gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3">
            <input placeholder="Full name" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} className="input" required />
            <input placeholder="Email" type="email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} className="input" required />
            <input placeholder="Password" type="password" value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} className="input" required />
            <div className="col-span-3 flex items-center gap-3">
              <button type="submit" disabled={busy} className="btn-dark">{busy ? 'Creating…' : 'Create tutor'}</button>
              <button type="button" onClick={() => setShowNew(false)} className="btn-light">Cancel</button>
            </div>
            {nerr && <p className="col-span-3 text-sm text-red-600">{nerr}</p>}
          </form>
        )}
        <Table head={['Name', 'Email', 'Assigned courses', 'Actions']} loading={busy} error="" empty={items.length === 0}>
          {items.map((u) => (
            <tr key={u.id} className="hover:bg-zinc-50">
              <td className="px-4 py-3 font-semibold">{u.first_name} {u.last_name}</td>
              <td className="px-4 py-3">{u.email}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {(u.taught_courses || []).map((c) => (
                    <span key={c.id} className="rounded-full bg-brand-cyan/10 px-2 py-0.5 text-xs font-semibold text-brand-cyan">{c.name}</span>
                  ))}
                  {(u.taught_courses || []).length === 0 && <span className="text-zinc-400">—</span>}
                </div>
              </td>
              <td className="px-4 py-3">
                <button onClick={() => removeTutor(u.id)} className="text-red-600 hover:text-red-800" title="Remove from all courses"><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  )
}
