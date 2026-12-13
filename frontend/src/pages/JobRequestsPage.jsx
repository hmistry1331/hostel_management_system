import { useEffect, useState } from 'react'
import Badge from '../components/Badge'
import Icon from '../components/Icon'
import { assignJobRequest } from '../api/workers'
import { completeJobForWorker, getEntryLog, markJobNotSolvedForWorker, startJobForWorker } from '../api/jobRequests'
import { Shell, PageHeader, ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'

const STATUSES = ['SUBMITTED', 'ASSIGNED', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'NOT_SOLVED', 'CANCELLED']
const durationRules = {
  'Last week': (d) => d.setDate(d.getDate() - 7),
  'Last month': (d) => d.setMonth(d.getMonth() - 1),
  'Last 3 months': (d) => d.setMonth(d.getMonth() - 3),
  'Last 6 months': (d) => d.setMonth(d.getMonth() - 6),
  'Last year': (d) => d.setFullYear(d.getFullYear() - 1),
}
const getCutoff = (duration) => {
  const apply = durationRules[duration]
  if (!apply) return null
  const date = new Date()
  apply(date)
  return date
}
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
}
const upload = async (file) => {
  if (!file) throw new Error('Please select the after photo.')
  const body = new FormData()
  body.append('file', file)
  body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
  const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body })
  if (!response.ok) throw new Error('Photo upload failed.')
  return (await response.json()).secure_url
}

function Field({ label, value }) {
  return <div>
    <span className="sc-subtle block text-[11px] uppercase tracking-wide">{label}</span>
    <strong className="sc-text mt-1 block break-words text-sm font-medium">{value}</strong>
  </div>
}

function Photo({ label, url, alt }) {
  return <div>
    <p className="sc-subtle mb-2 text-[11px] font-semibold uppercase tracking-wide">{label}</p>
    <a href={url} target="_blank" rel="noopener noreferrer"><img className="max-h-48 w-full rounded-xl border border-white/10 object-cover" src={url} alt={alt} /></a>
  </div>
}

export default function JobRequestsPage({ jobs, staff, onAssigned }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All status')
  const [urgency, setUrgency] = useState('All urgency')
  const [category, setCategory] = useState('All categories')
  const [duration, setDuration] = useState('All time')
  const [selectedId, setSelectedId] = useState(null)
  const [workerId, setWorkerId] = useState('')
  const [message, setMessage] = useState('')
  const [entryLogs, setEntryLogs] = useState([])
  const [afterImage, setAfterImage] = useState(null)
  const [busy, setBusy] = useState(false)

  const selectedJob = jobs.find((job) => job.id === selectedId) || null

  useEffect(() => {
    if (!selectedId) return
    const onKey = (event) => { if (event.key === 'Escape') setSelectedId(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId])

  const openJob = (job) => {
    setSelectedId(job.id)
    setWorkerId('')
    setMessage('')
    setEntryLogs([])
    setAfterImage(null)
    getEntryLog(job.id).then(({ data }) => setEntryLogs(data)).catch(() => setMessage('Entry log could not be loaded.'))
  }
  const closeJob = () => { setSelectedId(null); setWorkerId('') }

  const run = async (task, success) => {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await task()
      setMessage(success)
      onAssigned()
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || 'Action failed.')
    } finally {
      setBusy(false)
    }
  }
  const startJob = (job) => run(() => startJobForWorker(job.id, job.workerId), 'Job started.')
  const notSolved = (job) => run(() => markJobNotSolvedForWorker(job.id, job.workerId, { reason: 'OTHER' }), 'Job marked not solved.')
  const completeJob = (job) => run(async () => {
    const afterImageUrl = await upload(afterImage)
    await completeJobForWorker(job.id, job.workerId, { afterImageUrl })
    setAfterImage(null)
  }, 'Job completed.')
  const assign = (job) => run(async () => {
    await assignJobRequest(job.id, workerId)
    setSelectedId(null)
    setWorkerId('')
  }, 'Staff assigned.')

  const cutoff = getCutoff(duration)
  const categories = [...new Set(jobs.map((job) => job.category).filter(Boolean))]
  const filtered = [...jobs].filter((job) => {
    const matchesSearch = `${job.id} ${job.title} ${job.location} ${job.category} ${job.staff}`.toLowerCase().includes(query.toLowerCase())
    const matchesStatus = status === 'All status' || job.status === status
    const matchesUrgency = urgency === 'All urgency' || job.urgency === urgency
    const matchesCategory = category === 'All categories' || job.category === category
    const matchesDuration = !cutoff || (job.createdAt && new Date(job.createdAt) >= cutoff)
    return matchesSearch && matchesStatus && matchesUrgency && matchesCategory && matchesDuration
  }).sort((a, b) => Number(b.urgency === 'URGENT') - Number(a.urgency === 'URGENT') || String(a.block).localeCompare(String(b.block)) || (a.floor || 0) - (b.floor || 0))

  const hasFilters = Boolean(query) || status !== 'All status' || urgency !== 'All urgency' || category !== 'All categories' || duration !== 'All time'
  const clearFilters = () => { setQuery(''); setStatus('All status'); setUrgency('All urgency'); setCategory('All categories'); setDuration('All time') }
  const countFor = (value) => jobs.filter((job) => job.status === value).length
  const stats = [['Total requests', jobs.length, ''], ['Submitted', countFor('SUBMITTED'), 'var(--sc-accent-text)'], ['In progress', countFor('IN_PROGRESS'), ''], ['Completed', countFor('COMPLETED'), 'var(--b-completed)']]
  const availableStaff = staff.filter((worker) => worker.status === 'On duty')

  return <Shell max="max-w-[1440px]">
    <PageHeader crumb="Operations / Requests" title="Job requests" text="Review, assign, and track hostel maintenance requests." />

    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([label, value, color]) => <div className={`${ui.card} p-4 sm:p-5`} key={label}>
      <p className="sc-muted text-xs">{label}</p>
      <strong className={`${ui.display} mt-2 block text-3xl leading-none tabular-nums sm:text-4xl`} style={color ? { color } : undefined}>{value}</strong>
    </div>)}</div>

    {message && !selectedJob && <p className={`${ui.notice} mb-4`} role="status">{message}</p>}

    <section className={`${ui.card} overflow-hidden`}>
      <div className="border-b border-white/[0.06] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="sc-text text-[15px] font-semibold">All requests</h2><p className="sc-subtle mt-1 text-xs">{filtered.length} requests match the current filters.</p></div>
          {hasFilters && <button type="button" className="shrink-0 py-1 text-xs font-semibold text-[#e8c547] hover:text-[#d4b33e]" onClick={clearFilters}>Clear filters</button>}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_repeat(4,auto)]">
          <div className="sc-filter flex items-center gap-2 !py-0 text-[#4a7070] focus-within:border-[#e8c547]/50 sm:col-span-2 lg:col-span-1"><Icon name="search" size={16} /><input className="sc-text h-10 w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-[#4a7070]" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search requests..." aria-label="Search requests" /></div>
          <select className={`${ui.filter} h-10`} aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}><option>All status</option>{STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <select className={`${ui.filter} h-10`} aria-label="Filter by urgency" value={urgency} onChange={(event) => setUrgency(event.target.value)}><option>All urgency</option><option value="URGENT">URGENT</option><option value="NORMAL">NORMAL</option></select>
          <select className={`${ui.filter} h-10`} aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select>
          <select className={`${ui.filter} h-10`} aria-label="Filter by time" value={duration} onChange={(event) => setDuration(event.target.value)}><option>All time</option>{Object.keys(durationRules).map((value) => <option key={value}>{value}</option>)}</select>
        </div>
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[850px] border-collapse text-left">
          <thead><tr className="bg-white/[0.03] text-[10px] uppercase tracking-wide text-[#4a7070]"><th className="px-5 py-3 font-semibold">Request</th><th className={ui.th}>Location</th><th className={ui.th}>Urgency</th><th className={ui.th}>Status</th><th className={ui.th}>Assigned staff</th><th className={ui.th}>Visit window</th><th className={ui.th}>Action</th></tr></thead>
          <tbody>{filtered.map((job) => <tr className="border-t border-white/[0.06] text-xs text-[#8aacac] transition hover:bg-white/[0.02]" key={job.id}>
            <td className="px-5 py-3"><strong className="sc-text mb-1 block text-xs">{job.title}</strong><small className="sc-subtle block text-[11px]">{job.displayId} · {job.category}</small></td>
            <td className={`${ui.td} whitespace-nowrap`}>{job.location}</td>
            <td className={ui.td}><Badge kind={job.urgency}>{job.urgency}</Badge></td>
            <td className={ui.td}><Badge kind={job.status}>{job.status}</Badge></td>
            <td className={`${ui.td} whitespace-nowrap`}>{job.staff}</td>
            <td className={`${ui.td} whitespace-nowrap tabular-nums`}>{job.time}</td>
            <td className={ui.td}><button type="button" className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#e8c547] transition hover:bg-[#e8c547]/10" onClick={() => openJob(job)}>Details</button></td>
          </tr>)}</tbody>
        </table>
      </div>

      <div className="md:hidden">
        {filtered.map((job) => <article className="border-t border-white/[0.06] p-4 first:border-t-0" key={job.id}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><strong className="sc-text block text-sm">{job.title}</strong><small className="sc-subtle mt-1 block text-[11px]">{job.displayId} · {job.category}</small></div>
            <Badge kind={job.status}>{job.status}</Badge>
          </div>
          <dl className="sc-muted mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            <div><dt className="sc-subtle text-[10px] uppercase tracking-wide">Location</dt><dd className="mt-0.5 break-words">{job.location}</dd></div>
            <div><dt className="sc-subtle text-[10px] uppercase tracking-wide">Staff</dt><dd className="mt-0.5">{job.staff}</dd></div>
            <div className="col-span-2"><dt className="sc-subtle text-[10px] uppercase tracking-wide">Visit window</dt><dd className="mt-0.5 tabular-nums">{job.time}</dd></div>
          </dl>
          <div className="mt-3 flex items-center justify-between gap-3">
            <Badge kind={job.urgency}>{job.urgency}</Badge>
            <Button type="button" variant="outline" size="sm" onClick={() => openJob(job)}>Details</Button>
          </div>
        </article>)}
      </div>

      {filtered.length === 0 && <div className="sc-subtle p-10 text-center text-xs">No requests match these filters.</div>}
    </section>

    {selectedJob && <div className="fixed inset-0 z-10 flex justify-end bg-black/60 backdrop-blur-sm" onClick={closeJob}>
      <aside className="sc-shell h-full w-full max-w-md overflow-y-auto p-5 shadow-2xl sm:p-6" style={{ animation: 'scRise .3s ease both', borderLeft: '1px solid var(--sc-border)' }} role="dialog" aria-modal="true" aria-label={selectedJob.title} onClick={(event) => event.stopPropagation()}>
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="sc-crumb mb-2">{selectedJob.displayId}</p>
            <h2 className={`${ui.display} text-2xl leading-tight`}>{selectedJob.title}</h2>
            <p className="sc-muted mt-1 text-xs">{selectedJob.category} · {selectedJob.location}</p>
          </div>
          <button type="button" className="sc-iconbtn size-10 shrink-0 text-xl leading-none" aria-label="Close" onClick={closeJob}>×</button>
        </div>

        <div className="mb-5 flex gap-2"><Badge kind={selectedJob.urgency}>{selectedJob.urgency}</Badge><Badge kind={selectedJob.status}>{selectedJob.status}</Badge></div>

        <div className={`${ui.inner} grid gap-4 p-4 sm:grid-cols-2`}>
          <div className="sm:col-span-2"><Field label="Description" value={selectedJob.title} /></div>
          <Field label="Assigned staff" value={selectedJob.staff} />
          <Field label="Contact" value={selectedJob.contactNumber || 'Not provided'} />
          <div className="sm:col-span-2"><Field label="Location" value={selectedJob.location} /></div>
          <Field label="Submitted" value={formatDate(selectedJob.createdAt)} />
          <Field label="Visit window" value={selectedJob.time} />
        </div>

        <div className="mt-4 grid gap-4">
          {selectedJob.beforeImageUrl && <Photo label="Before photo" url={selectedJob.beforeImageUrl} alt="Issue before photo" />}
          {selectedJob.afterImageUrl && <Photo label="Worker after photo" url={selectedJob.afterImageUrl} alt="Worker after photo" />}
          {selectedJob.idCardPhotoUrl && <Photo label="Student ID photo" url={selectedJob.idCardPhotoUrl} alt="Student ID photo" />}
        </div>

        <div className={`${ui.inner} mt-4 p-4`}>
          <h3 className="sc-text text-sm font-semibold">Room entry &amp; key return log</h3>
          {entryLogs.length === 0 ? <p className="sc-subtle mt-2 text-xs">No entries recorded yet.</p> : <ul className="mt-3 space-y-2">{entryLogs.map((log) => <li className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-xs first:border-t-0 first:pt-0" key={log.id}>
            <span className="sc-muted tabular-nums">{formatDate(log.enteredAt || log.createdAt)}</span>
            <span className="flex gap-2"><Badge kind={log.exitedAt ? 'COMPLETED' : 'ASSIGNED'}>{log.exitedAt ? 'Exited' : 'Inside'}</Badge>{log.keysReturned && <Badge kind="COMPLETED">Keys returned</Badge>}</span>
          </li>)}</ul>}
        </div>

        {message && <p className={`${ui.notice} mt-4 !p-2.5 text-xs`} role="status">{message}</p>}

        {selectedJob.workerId && ['ASSIGNED', 'SCHEDULED', 'IN_PROGRESS'].includes(selectedJob.status) && <div className="mt-5 grid gap-2">
          <h3 className="sc-text text-sm font-semibold">Actions on behalf of worker</h3>
          {['ASSIGNED', 'SCHEDULED'].includes(selectedJob.status) && <button type="button" className={`${ui.btnGhost} w-full`} disabled={busy} onClick={() => startJob(selectedJob)}>Start job</button>}
          <button type="button" className={`${ui.btnOrange} w-full`} disabled={busy} onClick={() => notSolved(selectedJob)}>Mark not solved</button>
        </div>}

        {selectedJob.workerId && selectedJob.status === 'IN_PROGRESS' && <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
          <h3 className="sc-text text-sm font-semibold">Complete job</h3>
          <div className="mt-3"><Label htmlFor="after-photo">After photo *</Label><input id="after-photo" className={ui.file} accept="image/*" type="file" onChange={(event) => setAfterImage(event.target.files[0] || null)} /></div>
          <button type="button" className={`${ui.btnGreen} mt-3 w-full`} disabled={!afterImage || busy} onClick={() => completeJob(selectedJob)}>{busy ? 'Saving...' : 'Complete job'}</button>
        </div>}

        {['SUBMITTED', 'NOT_SOLVED', 'CANCELLED'].includes(selectedJob.status) && <div className="mt-6">
          <h3 className="sc-text mb-2 text-sm font-semibold">{selectedJob.status === 'CANCELLED' ? 'Reopen & assign staff' : 'Assign maintenance staff'}</h3>
          {selectedJob.status === 'CANCELLED' && <p className="mb-3 rounded-xl border border-[#e8c547]/20 bg-[#e8c547]/[0.06] px-3 py-2 text-xs text-[#e8c547]">This request was cancelled. Assigning a worker will reopen it as <strong>ASSIGNED</strong> — no need to file a new request.</p>}
          {availableStaff.length === 0 && <p className="sc-subtle mb-2 text-xs">No staff are on duty right now.</p>}
          <Label htmlFor="assign-staff" className="sr-only">Select available staff</Label>
          <select id="assign-staff" className={`${ui.select} !mt-0`} value={workerId} onChange={(event) => setWorkerId(event.target.value)}><option value="">Select available staff</option>{availableStaff.map((worker) => <option value={worker.id} key={worker.id}>{worker.name} · {worker.role}</option>)}</select>
          <button type="button" className={`${ui.btn} mt-3 w-full`} disabled={!workerId || busy} onClick={() => assign(selectedJob)}>{busy ? 'Saving...' : selectedJob.status === 'CANCELLED' ? 'Reopen & assign staff' : 'Assign staff'}</button>
        </div>}
      </aside>
    </div>}
  </Shell>
}