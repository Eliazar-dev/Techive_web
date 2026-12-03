import { useState, useEffect } from 'react'
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react'
import { api } from '../lib/api'
import { Card, Table, errText, fmt } from './adminKit'

const LESSON_KINDS = { video: 'Video', text: 'Reading', file: 'File' }

// Module form
function ModuleForm({ module, courseId, onSaved, onCancel }) {
  const [f, setF] = useState({ title: module?.title || '', order: module?.order || 0 })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await api(module?.id ? `/admin/modules/${module.id}/` : '/admin/modules/', {
        method: module?.id ? 'PATCH' : 'POST',
        body: { ...f, course: courseId, order: Number(f.order) }
      })
      onSaved()
    } catch (x) {
      setErr(errText(x))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 border-b border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-2">
      <label className="block text-sm font-medium">Module title
        <input required className="input mt-1" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </label>
      <label className="block text-sm font-medium">Order
        <input type="number" className="input mt-1" value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} />
      </label>
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <div className="flex gap-3 sm:col-span-2">
        <button disabled={busy} className="btn-dark !py-2">{busy ? 'Saving…' : 'Save module'}</button>
        <button type="button" onClick={onCancel} className="btn-light !py-2">Cancel</button>
      </div>
    </form>
  )
}

// Lesson form
function LessonForm({ lesson, moduleId, onSaved, onCancel }) {
  const [f, setF] = useState({
    title: lesson?.title || '',
    kind: lesson?.kind || 'text',
    video_url: lesson?.video_url || '',
    body: lesson?.body || '',
    file_url: lesson?.file_url || '',
    order: lesson?.order || 0
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await api(lesson?.id ? `/admin/lessons/${lesson.id}/` : '/admin/lessons/', {
        method: lesson?.id ? 'PATCH' : 'POST',
        body: { ...f, module: moduleId, order: Number(f.order) }
      })
      onSaved()
    } catch (x) {
      setErr(errText(x))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 border-b border-zinc-200 bg-zinc-50 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Lesson title
          <input required className="input mt-1" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </label>
        <label className="block text-sm font-medium">Kind
          <select className="input mt-1" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            {Object.entries(LESSON_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Order
          <input type="number" className="input mt-1" value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} />
        </label>
        {f.kind === 'video' && (
          <label className="block text-sm font-medium">Video URL
            <input className="input mt-1" value={f.video_url} onChange={(e) => setF({ ...f, video_url: e.target.value })} />
          </label>
        )}
        {f.kind === 'file' && (
          <label className="block text-sm font-medium">File URL
            <input className="input mt-1" value={f.file_url} onChange={(e) => setF({ ...f, file_url: e.target.value })} />
          </label>
        )}
      </div>
      <label className="block text-sm font-medium">Body (text content)
        <textarea rows={4} className="input mt-1" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
      </label>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex gap-3">
        <button disabled={busy} className="btn-dark !py-2">{busy ? 'Saving…' : 'Save lesson'}</button>
        <button type="button" onClick={onCancel} className="btn-light !py-2">Cancel</button>
      </div>
      <LessonResources lessonId={lesson?.id} isNew={!lesson?.id} />
    </form>
  )
}

// Downloadable resources attached to a lesson (PDFs, cheatsheets, starter files)
function LessonResources({ lessonId, isNew = false }) {
  const [items, setItems] = useState(null)
  const [nf, setNf] = useState({ title: '', url: '' })
  const [uploading, setUploading] = useState(null)
  const load = () => { if (lessonId) api(`/admin/lessons/${lessonId}/resources/`).then(setItems).catch(() => setItems([])) }
  useEffect(() => { load() }, [lessonId]) // eslint-disable-line react-hooks/exhaustive-deps
  const add = async () => {
    if (!lessonId) { alert('Save the lesson first, then add resources.'); return }
    try { await api(`/admin/lessons/${lessonId}/resources/`, { method: 'POST', body: nf }); setNf({ title: '', url: '' }); load() }
    catch (x) { alert(x.message) }
  }
  const del = async (r) => { if (confirm(`Remove "${r.title}"?`)) { await api(`/admin/resources/${r.id}/`, { method: 'DELETE' }).catch((e) => alert(e.message)); load() } }
  const uploadPDF = async (r, file) => {
    setUploading(r.id)
    try {
      const reader = new FileReader()
      reader.onload = async (e) => {
        const base64 = e.target.result.split(',')[1]
        await api(`/admin/resources/${r.id}/pdf/`, { method: 'POST', body: { data: base64, name: file.name } })
        load()
        setUploading(null)
      }
      reader.readAsDataURL(file)
    } catch (x) { alert(x.message); setUploading(null) }
  }
  const removePDF = async (r) => {
    if (confirm(`Remove PDF from "${r.title}"?`)) {
      await api(`/admin/resources/${r.id}/pdf/`, { method: 'DELETE' }).catch((e) => alert(e.message))
      load()
    }
  }
  return (
    <div className="mt-2 rounded-xl border border-zinc-200 bg-white p-4 sm:col-span-2">
      <p className="text-sm font-bold">Resources (downloads for students)</p>
      {isNew && <p className="mt-1 text-xs text-zinc-500">Save the lesson above first, then add resources here.</p>}
      <ul className="mt-2 space-y-2">
        {(items || []).map((r) => (
          <li key={r.id} className="rounded-lg border border-zinc-100 p-3">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-sm">{r.title}</p>
              <button onClick={() => del(r)} className="text-red-600"><Trash2 size={14} /></button>
            </div>
            {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="mt-1 block text-xs text-brand-cyan underline">External link</a>}
            {r.has_pdf ? (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-emerald-600">✓ PDF uploaded</span>
                <button onClick={() => removePDF(r)} className="text-xs text-red-600 underline">Remove</button>
              </div>
            ) : (
              <div className="mt-2">
                <label className="cursor-pointer text-xs font-semibold text-brand-cyan underline">
                  {uploading === r.id ? 'Uploading…' : 'Upload PDF'}
                  <input type="file" accept=".pdf" className="hidden" onChange={(e) => e.target.files[0] && uploadPDF(r, e.target.files[0])} disabled={uploading === r.id} />
                </label>
              </div>
            )}
          </li>
        ))}
        {items?.length === 0 && !isNew && <li className="text-sm text-zinc-500">No resources yet.</li>}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <input required disabled={isNew} className="input flex-1 !py-1.5 text-sm" placeholder="Title (e.g. Cheat sheet PDF)" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
        <input type="url" disabled={isNew} className="input flex-1 !py-1.5 text-sm" placeholder="https://… link to file (optional if uploading PDF)" value={nf.url} onChange={(e) => setNf({ ...nf, url: e.target.value })} />
        <button type="button" disabled={isNew} onClick={add} className="btn-light !py-1.5 text-sm"><Plus size={14} className="inline mr-1" />Add</button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">Tip: You can add a resource with just a title, then upload a PDF to it. Or paste an external link.</p>
    </div>
  )
}

// Question form
function QuestionForm({ question, courseId, onSaved, onCancel }) {
  const [f, setF] = useState({
    text: question?.text || '',
    options: question?.options || ['', ''],
    correct: question?.correct || 0,
    order: question?.order || 0
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const addOption = () => setF({ ...f, options: [...f.options, ''] })
  const removeOption = (i) => setF({ ...f, options: f.options.filter((_, n) => n !== i) })
  const updateOption = (i, val) => setF({ ...f, options: f.options.map((x, n) => n === i ? val : x) })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await api(question?.id ? `/admin/questions/${question.id}/` : '/admin/questions/', {
        method: question?.id ? 'PATCH' : 'POST',
        body: { ...f, course: courseId, order: Number(f.order) }
      })
      onSaved()
    } catch (x) {
      setErr(errText(x))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 border-b border-zinc-200 bg-zinc-50 p-4">
      <label className="block text-sm font-medium">Question text
        <input required className="input mt-1" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
      </label>
      <div className="space-y-2">
        <p className="text-sm font-medium">Options (2-6)</p>
        {f.options.map((opt, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input
              type="radio"
              name={`correct-${question?.id || 'new'}`}
              checked={f.correct === i}
              onChange={() => setF({ ...f, correct: i })}
              className="h-4 w-4"
            />
            <input
              className="input flex-1"
              value={opt}
              onChange={(e) => updateOption(i, e.target.value)}
              placeholder={`Option ${i + 1}`}
            />
            {f.options.length > 2 && (
              <button type="button" onClick={() => removeOption(i)} className="text-red-600">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        {f.options.length < 6 && (
          <button type="button" onClick={addOption} className="text-sm font-semibold text-brand-grad">
            <Plus size={14} className="inline mr-1" />Add option
          </button>
        )}
      </div>
      <label className="block text-sm font-medium">Order
        <input type="number" className="input mt-1" value={f.order} onChange={(e) => setF({ ...f, order: e.target.value })} />
      </label>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <div className="flex gap-3">
        <button disabled={busy} className="btn-dark !py-2">{busy ? 'Saving…' : 'Save question'}</button>
        <button type="button" onClick={onCancel} className="btn-light !py-2">Cancel</button>
      </div>
    </form>
  )
}

// Module with lessons
function ModuleCard({ module, courseId, onRefresh }) {
  const [expanded, setExpanded] = useState(false)
  const [lessons, setLessons] = useState([])
  const [editLesson, setEditLesson] = useState(null)
  const [editModule, setEditModule] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (expanded) {
      api(`/admin/lessons/?course=${courseId}`).then((all) => {
        setLessons(all.filter((l) => l.module === module.id))
      })
    }
  }, [expanded, module.id, courseId])

  const delLesson = async (l) => {
    if (confirm(`Delete "${l.title}"?`)) {
      await api(`/admin/lessons/${l.id}/`, { method: 'DELETE' }).catch((e) => alert(e.message))
      setLessons(lessons.filter((x) => x.id !== l.id))
      onRefresh()
    }
  }

  const delModule = async () => {
    if (confirm(`Delete module "${module.title}" and all its lessons?`)) {
      await api(`/admin/modules/${module.id}/`, { method: 'DELETE' }).catch((e) => alert(e.message))
      onRefresh()
    }
  }

  return (
    <div className="border border-zinc-200 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between bg-zinc-50 px-4 py-3">
        <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-2 font-semibold">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          {module.title}
          <span className="text-xs text-zinc-500">(Order: {module.order})</span>
        </button>
        <div className="flex gap-2">
          <button onClick={() => setEditModule(module)} className="text-sm font-semibold underline">Edit</button>
          <button onClick={delModule} className="text-red-600"><Trash2 size={16} /></button>
        </div>
      </div>
      {editModule && <ModuleForm module={editModule} courseId={courseId} onCancel={() => setEditModule(null)} onSaved={() => { setEditModule(null); onRefresh() }} />}
      {expanded && (
        <div className="p-4 space-y-3">
          {lessons.map((l) => (
            <div key={l.id} className="flex items-center justify-between border border-zinc-200 rounded p-3">
              <div>
                <p className="font-medium">{l.title}</p>
                <p className="text-xs text-zinc-500">{LESSON_KINDS[l.kind]} · Order: {l.order}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditLesson(l)} className="text-sm font-semibold underline">Edit</button>
                <button onClick={() => delLesson(l)} className="text-red-600"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
          {editLesson && <LessonForm lesson={editLesson} moduleId={module.id} onCancel={() => setEditLesson(null)} onSaved={() => { setEditLesson(null); setLessons(lessons); onRefresh() }} />}
          <button onClick={() => setEditLesson({})} className="btn-light !py-2 text-sm">
            <Plus size={14} className="inline mr-1" />Add lesson
          </button>
        </div>
      )}
    </div>
  )
}

// Project submissions for the selected course
function ProjectReview({ courseId }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [fb, setFb] = useState({})
  const [busy, setBusy] = useState(0)

  const load = () => api(`/admin/projects/?course=${courseId}`).then((r) => setItems(Array.isArray(r) ? r : r.results || [])).catch(() => setItems([])).finally(() => setLoading(false))
  useEffect(() => { setLoading(true); load() }, [courseId]) // eslint-disable-line react-hooks/exhaustive-deps

  const setStatus = async (p, status) => {
    setBusy(p.id)
    try {
      await api(`/admin/projects/${p.id}/`, { method: 'PATCH', body: { status, feedback: fb[p.id] ?? p.feedback ?? '' } })
      await load()
    } catch (e) { alert(e.message) } finally { setBusy(0) }
  }

  const badge = { pending: 'bg-amber-100 text-amber-700', approved: 'bg-emerald-100 text-emerald-700', changes: 'bg-sky-100 text-sky-700' }
  return (
    <Card title="Project Submissions">
      <Table head={['Student', 'Link', 'Notes', 'Status', 'Review']} loading={loading} empty={!loading && items.length === 0}>
        {items.map((p) => (
          <tr key={p.id} className="hover:bg-zinc-50">
            <td className="px-4 py-3"><p className="font-semibold">{p.name || p.email}</p><p className="text-xs text-zinc-500">{p.email}</p></td>
            <td className="max-w-[180px] truncate px-4 py-3">{p.link ? <a href={p.link} target="_blank" rel="noreferrer" className="text-sm font-semibold text-brand-cyan underline">Open</a> : '—'}</td>
            <td className="max-w-[220px] truncate px-4 py-3 text-sm text-zinc-600">{p.notes || '—'}</td>
            <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${badge[p.status] || badge.pending}`}>{p.status}</span></td>
            <td className="px-4 py-3">
              <div className="flex flex-col gap-2">
                <input className="input !w-56 !py-1.5 text-xs" placeholder="Feedback to student (optional)" value={fb[p.id] ?? p.feedback ?? ''} onChange={(e) => setFb({ ...fb, [p.id]: e.target.value })} />
                <div className="flex gap-2">
                  <button disabled={busy === p.id} onClick={() => setStatus(p, 'approved')} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white disabled:opacity-50">Approve</button>
                  <button disabled={busy === p.id} onClick={() => setStatus(p, 'changes')} className="rounded-full bg-sky-600 px-3 py-1 text-xs font-bold text-white disabled:opacity-50">Request changes</button>
                </div>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </Card>
  )
}

// Announcements for the selected course
function AnnouncementsCard({ courseId }) {
  const [items, setItems] = useState([])
  const [nf, setNf] = useState({ title: '', body: '', pinned: false })
  const [show, setShow] = useState(false)
  const load = () => api(`/admin/announcements/?course=${courseId}`).then((r) => setItems(Array.isArray(r) ? r : [])).catch(() => setItems([]))
  useEffect(() => { load() }, [courseId]) // eslint-disable-line react-hooks/exhaustive-deps
  const post = async () => {
    try { await api('/admin/announcements/', { method: 'POST', body: { ...nf, course: courseId } }); setNf({ title: '', body: '', pinned: false }); setShow(false); load() }
    catch (e) { alert(e.message) }
  }
  const del = async (a) => { if (confirm(`Delete announcement "${a.title}"?`)) { await api(`/admin/announcements/${a.id}/`, { method: 'DELETE' }).catch((e) => alert(e.message)); load() } }
  return (
    <Card title="Announcements" extra={<button onClick={() => setShow(!show)} className="btn-dark !px-4 !py-2"><Plus size={16} />New</button>}>
      {show && (
        <div className="grid gap-3 border-b border-zinc-200 bg-zinc-50 p-4">
          <input required className="input" placeholder="Title" value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
          <textarea required rows={3} className="input" placeholder="Message to students…" value={nf.body} onChange={(e) => setNf({ ...nf, body: e.target.value })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={nf.pinned} onChange={(e) => setNf({ ...nf, pinned: e.target.checked })} className="h-4 w-4 accent-ink" />Pin to top</label>
          <div><button onClick={post} className="btn-dark !py-2">Post announcement</button></div>
        </div>
      )}
      <Table head={['Title', 'Author', 'Date', '']} loading={false} empty={items.length === 0}>
        {items.map((a) => (
          <tr key={a.id} className="hover:bg-zinc-50">
            <td className="px-4 py-3"><p className="font-semibold">{a.pinned && <span className="mr-1 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Pinned</span>}{a.title}</p><p className="max-w-md truncate text-sm text-zinc-500">{a.body}</p></td>
            <td className="px-4 py-3 text-sm">{a.author_name}</td>
            <td className="px-4 py-3 text-zinc-500">{fmt(a.created_at)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-right"><button onClick={() => del(a)} className="text-red-600"><Trash2 size={16} /></button></td>
          </tr>
        ))}
      </Table>
    </Card>
  )
}

// Main content editor
export default function AdminContent() {
  const [courses, setCourses] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [modules, setModules] = useState([])
  const [questions, setQuestions] = useState([])
  const [editModule, setEditModule] = useState(null)
  const [editQuestion, setEditQuestion] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api('/admin/courses/').then((data) => {
      const list = data.results || data
      setCourses(list)
      if (list.length > 0 && !selectedCourse) setSelectedCourse(list[0])
    })
  }, [])

  useEffect(() => {
    if (selectedCourse) {
      setLoading(true)
      Promise.all([
        api(`/admin/modules/?course=${selectedCourse.id}`),
        api(`/admin/questions/?course=${selectedCourse.id}`)
      ]).then(([mods, qs]) => {
        setModules(mods)
        setQuestions(qs)
        setLoading(false)
      }).catch(() => setLoading(false))
    }
  }, [selectedCourse])

  const delQuestion = async (q) => {
    if (confirm(`Delete question "${q.text}"?`)) {
      await api(`/admin/questions/${q.id}/`, { method: 'DELETE' }).catch((e) => alert(e.message))
      setQuestions(questions.filter((x) => x.id !== q.id))
    }
  }

  return (
    <div className="space-y-6">
      <Card title="Course Content">
        <div className="p-4">
          <label className="block text-sm font-medium mb-4">Select course
            <select
              className="input mt-1"
              value={selectedCourse?.id || ''}
              onChange={(e) => {
                const course = courses.find((c) => c.id === Number(e.target.value))
                setSelectedCourse(course)
              }}
            >
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
      </Card>

      {selectedCourse && (
        <>
          <Card title="Modules" extra={<button onClick={() => setEditModule({})} className="btn-dark !px-4 !py-2"><Plus size={16} />New module</button>}>
            {editModule && <ModuleForm module={editModule} courseId={selectedCourse.id} onCancel={() => setEditModule(null)} onSaved={() => { setEditModule(null); setModules([...modules]); api(`/admin/modules/?course=${selectedCourse.id}`).then(setModules) }} />}
            <div className="p-4 space-y-3">
              {modules.map((m) => (
                <ModuleCard key={m.id} module={m} courseId={selectedCourse.id} onRefresh={() => api(`/admin/modules/?course=${selectedCourse.id}`).then(setModules)} />
              ))}
              {modules.length === 0 && !loading && <p className="text-zinc-500">No modules yet.</p>}
            </div>
          </Card>

          <Card title="Quiz Questions" extra={<button onClick={() => setEditQuestion({})} className="btn-dark !px-4 !py-2"><Plus size={16} />New question</button>}>
            {editQuestion && <QuestionForm question={editQuestion} courseId={selectedCourse.id} onCancel={() => setEditQuestion(null)} onSaved={() => { setEditQuestion(null); api(`/admin/questions/?course=${selectedCourse.id}`).then(setQuestions) }} />}
            <Table head={['Question', 'Options', 'Correct', 'Order', '']} loading={loading} empty={!loading && questions.length === 0}>
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium">{q.text}</td>
                  <td className="px-4 py-3">{q.options.length} options</td>
                  <td className="px-4 py-3">{q.correct + 1}</td>
                  <td className="px-4 py-3">{q.order}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button onClick={() => setEditQuestion(q)} className="mr-3 text-sm font-semibold underline">Edit</button>
                    <button onClick={() => delQuestion(q)} className="text-red-600"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>

          <AnnouncementsCard courseId={selectedCourse.id} />
          <ProjectReview courseId={selectedCourse.id} />
        </>
      )}
    </div>
  )
}
