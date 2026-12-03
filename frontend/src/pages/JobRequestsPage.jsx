import { useState } from 'react'
import Badge from '../components/Badge'
import Icon from '../components/Icon'
import { assignJobRequest } from '../api/workers'
import { completeJobForWorker, getEntryLog, markJobNotSolvedForWorker, startJobForWorker } from '../api/jobRequests'
import { Shell, PageHeader, ui } from '../components/ui'

export default function JobRequestsPage({ jobs, staff, onAssigned }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All status')
  const [urgency, setUrgency] = useState('All urgency')
  const [duration, setDuration] = useState('All time')
  const [selectedJob, setSelectedJob] = useState(null)
  const [workerId, setWorkerId] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [entryLogs, setEntryLogs] = useState([])
  const [afterImage, setAfterImage] = useState(null)
  const [idCardImage, setIdCardImage] = useState(null)
  const upload = async (file) => {
    const body = new FormData()
    body.append('file', file)
    body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
    const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body })
    if (!response.ok) throw new Error('Photo upload failed.')
    return (await response.json()).secure_url
  }
  const openJob = (job) => {
    setSelectedJob(job)
    setWorkerId('')
    setActionMessage('')
    setEntryLogs([])
    setAfterImage(null)
    getEntryLog(job.id).then(({ data }) => setEntryLogs(data)).catch(() => setActionMessage('Entry log could not be loaded.'))
  }
  const closeJob = () => { setSelectedJob(null); setWorkerId('') }
  const completeOnBehalf = async () => {
    try {
      const afterImageUrl = await upload(afterImage)
      await completeJobForWorker(selectedJob.id, selectedJob.workerId, { afterImageUrl })
      setSelectedJob((job) => job ? { ...job, status: 'COMPLETED' } : job)
      setActionMessage('Job completed.')
      onAssigned()
    } catch (error) {
      setActionMessage(error.response?.data?.message || error.message || 'Completion failed.')
    }
  }
  const getDurationCutoff = () => {
    const now = new Date()
    if (duration === 'Last week') { const d = new Date(now); d.setDate(d.getDate() - 7); return d }
    if (duration === 'Last month') { const d = new Date(now); d.setMonth(d.getMonth() - 1); return d }
    if (duration === 'Last 3 months') { const d = new Date(now); d.setMonth(d.getMonth() - 3); return d }
    if (duration === 'Last 6 months') { const d = new Date(now); d.setMonth(d.getMonth() - 6); return d }
    if (duration === 'Last year') { const d = new Date(now); d.setFullYear(d.getFullYear() - 1); return d }
    return null
  }
  const cutoff = getDurationCutoff()
  const filtered = [...jobs].filter((job) => {
    const matchesSearch = `${job.id} ${job.title} ${job.location} ${job.category} ${job.staff}`.toLowerCase().includes(query.toLowerCase())
    const matchesStatus = status === 'All status' || job.status === status
    const matchesUrgency = urgency === 'All urgency' || job.urgency === urgency
    const matchesDuration = !cutoff || (job.createdAt && new Date(job.createdAt) >= cutoff)
    return matchesSearch && matchesStatus && matchesUrgency && matchesDuration
  }).sort((a, b) => Number(b.urgency === 'URGENT') - Number(a.urgency === 'URGENT') || String(a.block).localeCompare(String(b.block)) || (a.floor || 0) - (b.floor || 0))
  const countFor = (value) => jobs.filter((job) => job.status === value).length
  const stats = [['Total requests', jobs.length, 'text-white'], ['Submitted', countFor('SUBMITTED'), 'text-[#e8c547]'], ['Completed', countFor('COMPLETED'), 'text-emerald-300']]
  const field = (label, value) => <div><span className="block text-[10px] uppercase tracking-wide text-[#4a7070]">{label}</span><strong className="mt-1 block text-white">{value}</strong></div>

  return <Shell max="max-w-[1440px]">
    <PageHeader crumb="Operations / Requests" title="Job requests" text="Review, assign, and track hostel maintenance requests." />

    <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">{stats.map(([label, value, color]) => <div className={`${ui.card} p-4 sm:p-5`} key={label}>
      <p className="text-[11px] text-[#6f9494]">{label}</p>
      <strong className={`${ui.display} mt-2 block text-4xl leading-none ${color}`}>{value}</strong>
    </div>)}</div>

    <section className={`${ui.card} overflow-hidden`}>
      <div className="flex flex-col gap-3 border-b border-white/[0.06] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div><h2 className="text-sm font-bold text-white">All requests</h2><p className="mt-1 text-[11px] text-[#4a7070]">{filtered.length} requests match the current filters.</p></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d1a1a] px-3 text-[#4a7070] focus-within:border-[#e8c547]/50"><Icon name="search" size={16} /><input className="w-full bg-transparent py-2.5 text-xs text-white outline-none placeholder:text-[#4a7070] sm:w-52" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search requests..." /></div>
          <select className={ui.filter} value={status} onChange={(event) => setStatus(event.target.value)}><option>All status</option><option>SUBMITTED</option><option>ASSIGNED</option><option>COMPLETED</option><option>CANCELLED</option></select>
          <select className={ui.filter} value={urgency} onChange={(event) => setUrgency(event.target.value)}><option>All urgency</option><option value="URGENT">Yes</option><option value="NORMAL">No</option></select>
          <select className={ui.filter} value={duration} onChange={(event) => setDuration(event.target.value)}><option>All time</option><option>Last week</option><option>Last month</option><option>Last 3 months</option><option>Last 6 months</option><option>Last year</option></select>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] border-collapse text-left">
          <thead><tr className="bg-white/[0.03] text-[10px] uppercase tracking-wide text-[#4a7070]"><th className="px-5 py-3 font-semibold">Request</th><th className={ui.th}>Location</th><th className={ui.th}>Urgency</th><th className={ui.th}>Status</th><th className={ui.th}>Assigned staff</th><th className={ui.th}>Visit window</th><th className={ui.th}>Action</th></tr></thead>
          <tbody>{filtered.map((job) => <tr className="border-t border-white/[0.06] text-[11px] text-[#8aacac] transition hover:bg-white/[0.02]" key={job.id}>
            <td className="px-5 py-3"><strong className="mb-1 block text-xs text-white">{job.title}</strong><small className="block text-[10px] text-[#4a7070]">{job.id} · {job.category}</small></td>
            <td className={`${ui.td} whitespace-nowrap`}>{job.location}</td>
            <td className={ui.td}><Badge kind={job.urgency}>{job.urgency === 'URGENT' ? 'Yes' : 'No'}</Badge></td>
            <td className={ui.td}><Badge kind={job.status}>{job.status}</Badge></td>
            <td className={`${ui.td} whitespace-nowrap`}>{job.staff}</td>
            <td className={`${ui.td} whitespace-nowrap`}>{job.time}</td>
            <td className={ui.td}><button className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#e8c547] transition hover:bg-[#e8c547]/10" onClick={() => openJob(job)}>Details</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {filtered.length === 0 && <div className="p-10 text-center text-xs text-[#4a7070]">No requests match these filters.</div>}
    </section>

    {selectedJob && <div className="fixed inset-0 z-10 flex justify-end bg-black/60 backdrop-blur-sm" onClick={closeJob}>
      <aside className="h-full w-full max-w-md overflow-y-auto border-l border-white/10 bg-[#071414] p-6 shadow-2xl" style={{ animation: 'scRise .3s ease both' }} onClick={(event) => event.stopPropagation()}>
        <div className="mb-8 flex items-start justify-between">
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#e8c547]">{selectedJob.displayId}</p>
            <h2 className={`${ui.display} text-3xl leading-tight`}>{selectedJob.title}</h2>
            <p className="mt-1 text-xs text-[#6f9494]">{selectedJob.category} · {selectedJob.location}</p>
          </div>
          <button className="text-2xl leading-5 text-[#6f9494] hover:text-white" aria-label="Close" onClick={closeJob}>×</button>
        </div>
        <div className="mb-6 flex gap-2"><Badge kind={selectedJob.urgency}>{selectedJob.urgency === 'URGENT' ? 'Yes' : 'No'}</Badge><Badge kind={selectedJob.status}>{selectedJob.status}</Badge></div>
        <div className={`${ui.inner} space-y-4 p-4 text-xs`}>
          {field('Description', selectedJob.title)}
          {field('Assigned staff', selectedJob.staff)}
          {field('Location', selectedJob.location)}
          {field('Contact', selectedJob.contactNumber || 'Not provided')}
        </div>
        {selectedJob.beforeImageUrl && <img className="mt-4 max-h-48 w-full rounded-xl border border-white/10 object-cover" src={selectedJob.beforeImageUrl} alt="Issue before photo" />}
        <div className="mt-4 grid gap-4">
          {selectedJob.afterImageUrl && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">Worker after photo</p><a href={selectedJob.afterImageUrl} target="_blank" rel="noopener noreferrer"><img className="max-h-48 w-full rounded-xl border border-white/10 object-cover" src={selectedJob.afterImageUrl} alt="Worker after photo" /></a></div>}
          {selectedJob.idCardPhotoUrl && <div><p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">Student ID photo</p><a href={selectedJob.idCardPhotoUrl} target="_blank" rel="noopener noreferrer"><img className="max-h-48 w-full rounded-xl border border-white/10 object-cover" src={selectedJob.idCardPhotoUrl} alt="Student ID photo" /></a></div>}
        </div>
        {entryLogs.length > 0 && <div className={`${ui.inner} mt-4 p-3 text-xs`}><h3 className="font-bold text-white">Entry log</h3>{entryLogs.map((log) => <p className="mt-2 text-[#8aacac]" key={log.id}>{log.enteredAt || log.createdAt || 'Entry'} · {log.exitedAt ? 'Exited' : 'Inside'}{log.keysReturned ? ' · Keys returned' : ''}</p>)}</div>}
        {actionMessage && <p className={`${ui.notice} mt-3 !p-2.5 text-xs`}>{actionMessage}</p>}
        {selectedJob.workerId && ['ASSIGNED', 'SCHEDULED'].includes(selectedJob.status) && <button className="mt-4 w-full rounded-xl border border-[#e8c547]/30 px-3 py-2.5 text-xs font-bold text-[#e8c547] transition hover:bg-[#e8c547]/10" onClick={() => startJobForWorker(selectedJob.id, selectedJob.workerId).then(() => { setActionMessage('Job started.'); onAssigned() }).catch((error) => setActionMessage(error.response?.data?.message || 'Start failed.'))}>Start on behalf of worker</button>}
        {selectedJob.workerId && ['ASSIGNED', 'SCHEDULED', 'IN_PROGRESS'].includes(selectedJob.status) && <button className={`${ui.btnOrange} mt-2 w-full !py-2.5 text-xs`} onClick={() => markJobNotSolvedForWorker(selectedJob.id, selectedJob.workerId, { reason: 'OTHER' }).then(() => { setActionMessage('Job marked not solved.'); onAssigned() }).catch((error) => setActionMessage(error.response?.data?.message || 'Update failed.'))}>Mark not solved on behalf</button>}
        {selectedJob.workerId && selectedJob.status === 'IN_PROGRESS' && <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3">
          <h3 className="text-xs font-bold text-white">Complete on behalf</h3>
          <label className="mt-2 block text-[11px] font-semibold text-[#8aacac]">After photo *<input className={`${ui.file} !text-xs`} accept="image/*" type="file" onChange={(event) => setAfterImage(event.target.files[0])} /></label>
          <button className={`${ui.btnGreen} mt-3 w-full !py-2.5 text-xs`} disabled={!afterImage} onClick={completeOnBehalf}>Complete job</button>
        </div>}
        {['SUBMITTED', 'NOT_SOLVED', 'CANCELLED'].includes(selectedJob.status) && <div className="mt-6">
          <h3 className="mb-2 text-xs font-bold text-white">{selectedJob.status === 'CANCELLED' ? 'Reopen & assign staff' : 'Assign maintenance staff'}</h3>
          {selectedJob.status === 'CANCELLED' && <p className="mb-3 rounded-xl border border-[#e8c547]/20 bg-[#e8c547]/[0.06] px-3 py-2 text-[11px] text-[#e8c547]">This request was cancelled. Assigning a worker will reopen it as <strong>ASSIGNED</strong> — no need to file a new request.</p>}
          <select className={`${ui.select} !mt-0 text-xs`} value={workerId} onChange={(event) => setWorkerId(event.target.value)}><option value="">Select available staff</option>{staff.filter((worker) => worker.status === 'On duty').map((worker) => <option value={worker.id} key={worker.id}>{worker.name} · {worker.role}</option>)}</select>
          <button className={`${ui.btn} mt-3 w-full !py-2.5 text-xs`} disabled={!workerId} onClick={() => assignJobRequest(selectedJob.id, workerId).then(() => { setSelectedJob(null); setWorkerId(''); onAssigned() }).catch((error) => alert(error.response?.data?.message || 'Assignment failed.'))}>{selectedJob.status === 'CANCELLED' ? 'Reopen & assign staff' : 'Assign staff'}</button>
        </div>}
      </aside>
    </div>}
  </Shell>
}
