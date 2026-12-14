import { useEffect, useRef, useState } from 'react'
import Badge from '../components/Badge'
import { completeJobRequest, getJobsForWorker, notSolvedJobRequest } from '../api/jobRequests'
import { Shell, PageHeader, ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'

const icons = {
  ELECTRICAL: <><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></>,
  PLUMBING: <><path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3Z" /><path d="M9 14a3 3 0 0 0 3 3" /></>,
  CARPENTRY: <><path d="m14 4 6 6-3 3-6-6 3-3ZM11 10 4 17a1.4 1.4 0 0 0 3 3l7-7" /></>,
  CLEANING: <><path d="m4 20 9-9M9 5l2-2 8 8-2 2M4 20h6" /><path d="m5 7 .5.5M3 11l.5.5M9 3l.5.5" /></>,
}
const attachmentIcon = <><path d="m21.4 11.1-8.5 8.5a5 5 0 0 1-7.1-7.1l9.2-9.2a3.3 3.3 0 0 1 4.7 4.7l-9.2 9.2a1.7 1.7 0 0 1-2.4-2.4l8.5-8.5" /></>
const fallbackIcon = <><path d="m14 4 6 6-3 3-6-6 3-3ZM11 10 4 17a1.4 1.4 0 0 0 3 3l7-7" /></>
function Glyph({ children, size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="inline-block shrink-0 align-[-3px]">{children}</svg>
}
const FINISHED = ['COMPLETED', 'NOT_SOLVED', 'CANCELLED']
const isFinished = (job) => FINISHED.includes(job.status)

const mapJob = (job) => ({
  ...job,
  jobId: job.id,
  startTime: job.scheduledStartTime,
  endTime: job.scheduledEndTime,
})
const fetchJobs = () => getJobsForWorker().then(({ data }) => data.map(mapJob))

const sortKey = (job) => job.startTime ? `${job.scheduledSlotDate || ''} ${job.startTime}` : '9999'
const compareJobs = (a, b) =>
  Number(b.urgency === 'URGENT') - Number(a.urgency === 'URGENT')
  || Number(b.status === 'IN_PROGRESS') - Number(a.status === 'IN_PROGRESS')
  || sortKey(a).localeCompare(sortKey(b))

const uploadImage = async (file, folder) => {
  if (!file) throw new Error('Please select the required photo.')
  if (!import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || !import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET) throw new Error('Photo upload is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.')
  const body = new FormData()
  body.append('file', file)
  body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
  body.append('folder', `hostel-management/${folder}`)
  const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body })
  const result = await response.json()
  if (!response.ok || !result.secure_url) throw new Error(result.error?.message || 'Photo upload failed.')
  return result.secure_url
}

function JobCard({ job, busy, onComplete, onNotSolved }) {
  const finished = isFinished(job)
  const location = job.locationPath || `${job.block}${job.roomNumber ? ` / Room ${job.roomNumber}` : ''}`
  const slot = job.startTime ? `${job.startTime.slice(0, 5)}${job.endTime ? `–${job.endTime.slice(0, 5)}` : ''}` : 'Awaiting student time slot'
  const contact = job.contactNumber?.trim()
  return <article className={`${ui.card} flex h-full flex-col p-4 sm:p-5 ${finished ? 'opacity-60' : ''}`} style={job.urgency === 'URGENT' && !finished ? { borderColor: 'rgb(248 113 113 / 0.4)' } : undefined}>
    <div className="flex items-start justify-between gap-3">
      <p className="flex items-center gap-1.5 text-sm font-bold tabular-nums" style={{ color: 'var(--sc-accent-text)' }}><Glyph>{icons[job.category] || fallbackIcon}</Glyph>{slot}</p>
      <Badge kind={job.status}>{job.status}</Badge>
    </div>
    <h3 className={`${ui.display} mt-2 break-words text-xl leading-snug sm:text-2xl`}>{location}</h3>
    <p className="sc-muted mt-1 text-xs">{job.category}{job.scheduledSlotDate ? ` · ${job.scheduledSlotDate}` : ''}</p>
    <div className="mt-3"><Badge kind={job.urgency}>{job.urgency}</Badge></div>
    {job.problemDescription && <p className="sc-muted mt-3 line-clamp-2 text-sm">{job.problemDescription}</p>}

    {!finished && <div className="mt-auto grid gap-2 pt-4">
      {contact && <a className={`${ui.btnGhost} w-full`} href={`tel:${contact}`}>Call student: {contact}</a>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={ui.btnGreen} disabled={busy} onClick={() => onComplete(job)}>Completed</button>
        <button type="button" className={ui.btnOrange} disabled={busy} onClick={() => onNotSolved(job)}>Not solved</button>
      </div>
    </div>}
  </article>
}

function UpNext({ jobs, renderCard }) {
  const track = useRef(null)
  const [index, setIndex] = useState(0)
  const [canScroll, setCanScroll] = useState(false)

  useEffect(() => {
    const measure = () => {
      const el = track.current
      if (el) setCanScroll(el.scrollWidth > el.clientWidth + 1)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [jobs.length])

  const step = () => {
    const card = track.current?.firstElementChild
    return card ? card.getBoundingClientRect().width + 12 : 1
  }
  const onScroll = () => setIndex(Math.round(track.current.scrollLeft / step()))
  const goTo = (target) => track.current?.scrollTo({ left: target * step(), behavior: 'smooth' })

  return <section className="mb-8" aria-label="Up next">
    <div className="mb-3 flex items-center justify-between gap-3">
      <div>
        <h2 className="sc-text text-[15px] font-semibold">Up next</h2>
        <p className="sc-subtle mt-0.5 text-xs">Your top {jobs.length} job{jobs.length === 1 ? '' : 's'} — urgent first.</p>
      </div>
      {canScroll && <div className="hidden gap-2 sm:flex">
        <button type="button" className="sc-iconbtn size-10 text-lg disabled:opacity-40" aria-label="Previous job" disabled={index <= 0} onClick={() => goTo(index - 1)}>‹</button>
        <button type="button" className="sc-iconbtn size-10 text-lg disabled:opacity-40" aria-label="Next job" disabled={index >= jobs.length - 1} onClick={() => goTo(index + 1)}>›</button>
      </div>}
    </div>

    <div ref={track} onScroll={onScroll} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
      {jobs.map((job) => <div className="w-[85%] shrink-0 snap-start sm:w-80" key={job.jobId}>{renderCard(job)}</div>)}
    </div>

    {canScroll && <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
      {jobs.map((job, dot) => <button type="button" tabIndex={-1} key={job.jobId} className="h-1.5 rounded-full transition-all" style={{ width: dot === index ? 20 : 6, background: dot === index ? 'var(--sc-accent)' : 'var(--sc-border-strong)' }} onClick={() => goTo(dot)} />)}
    </div>}
  </section>
}

export default function WorkerPage() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [activeJob, setActiveJob] = useState(null)
  const [afterImage, setAfterImage] = useState(null)
  const [pendingId, setPendingId] = useState(null)
  const [completing, setCompleting] = useState(false)
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    fetchJobs().then(setJobs).catch(() => setMessage('Unable to load assigned jobs.')).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!activeJob) return
    const onKey = (event) => { if (event.key === 'Escape' && !completing) setActiveJob(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeJob, completing])

  const refresh = () => fetchJobs().then(setJobs).catch(() => setMessage('Unable to load assigned jobs.'))

  const openCompletion = (job) => {
    setAfterImage(null)
    setModalError('')
    setActiveJob(job)
  }

  const complete = async () => {
    if (completing) return
    setCompleting(true)
    setModalError('')
    try {
      const afterImageUrl = await uploadImage(afterImage, 'after-images')
      await completeJobRequest(activeJob.jobId, { afterImageUrl })
      setActiveJob(null)
      setMessage('Job marked complete.')
      await refresh()
    } catch (error) {
      setModalError(error.response?.data?.message || error.message || 'Could not complete job.')
    } finally {
      setCompleting(false)
    }
  }

  const notSolved = async (job) => {
    if (pendingId !== null) return
    setPendingId(job.jobId)
    try {
      await notSolvedJobRequest(job.jobId, { reason: 'OTHER' })
      setMessage('Job marked not solved.')
      await refresh()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not update job.')
    } finally {
      setPendingId(null)
    }
  }

  const active = jobs.filter((job) => !isFinished(job)).sort(compareJobs)
  const upNext = active.slice(0, 3)
  const rest = [...active.slice(3), ...jobs.filter(isFinished)]
  const card = (job) => <JobCard job={job} busy={pendingId === job.jobId} onComplete={openCompletion} onNotSolved={notSolved} />

  return <Shell max="max-w-[1100px]">
    <PageHeader crumb="Worker workspace" title="Today’s schedule" text="Jobs assigned by your supervisor." />

    {loading && <p className="sc-muted mb-6 text-base" role="status">Loading today’s schedule...</p>}
    {message && <p className={`${ui.notice} mb-6`} role="status">{message}</p>}

    {!loading && jobs.length === 0 && !message && <div className={`${ui.card} p-8 text-center`}>
      <p className="sc-text text-sm font-semibold">No jobs assigned yet</p>
      <p className="sc-subtle mt-1 text-xs">New jobs from your supervisor will show up here.</p>
    </div>}

    {upNext.length > 0 && <UpNext jobs={upNext} renderCard={card} />}

    {!loading && jobs.length > 0 && active.length === 0 && <div className={`${ui.card} mb-8 p-6 text-center`}>
      <p className="sc-text text-sm font-semibold">You’re all caught up</p>
      <p className="sc-subtle mt-1 text-xs">No open jobs right now.</p>
    </div>}

    {rest.length > 0 && <section aria-label="All assigned jobs">
      <div className="mb-3">
        <h2 className="sc-text text-[15px] font-semibold">All assigned jobs</h2>
        <p className="sc-subtle mt-0.5 text-xs">{rest.length} more · finished jobs are shown last.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">{rest.map((job) => <div key={job.jobId}>{card(job)}</div>)}</div>
    </section>}

    {activeJob && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => { if (!completing) setActiveJob(null) }}>
      <section className={`${ui.card} w-full rounded-b-none p-5 sm:max-w-md sm:rounded-b-2xl sm:p-6`} style={{ animation: 'scRise .3s ease both' }} role="dialog" aria-modal="true" aria-label={`Complete job #${activeJob.jobId}`} onClick={(event) => event.stopPropagation()}>
        <h2 className="sc-text text-lg font-semibold">Complete job #{activeJob.jobId}</h2>
        <p className="sc-muted mt-1 text-xs leading-relaxed">Upload an after photo to record the completed work. The student can review and confirm it from their dashboard.</p>

        <div className="mt-4">
          <Label htmlFor="after-photo">After photo *</Label>
          <input id="after-photo" className={ui.file} accept="image/*" capture="environment" required type="file" onChange={(event) => setAfterImage(event.target.files[0] || null)} />
          {afterImage && <p className="sc-muted mt-2 flex items-center gap-1.5 truncate text-xs"><Glyph size={14}>{attachmentIcon}</Glyph><span className="truncate">{afterImage.name}</span></p>}
        </div>

        {modalError && <p className="mt-4 rounded-xl p-3 text-xs" style={{ border: '1px solid color-mix(in srgb, var(--sc-danger) 25%, transparent)', background: 'color-mix(in srgb, var(--sc-danger) 10%, transparent)', color: 'var(--sc-danger)' }} role="alert">{modalError}</p>}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" disabled={completing} onClick={() => setActiveJob(null)}>Cancel</Button>
          <Button type="button" size="lg" disabled={!afterImage || completing} onClick={complete}>{completing ? 'Saving...' : 'Mark complete'}</Button>
        </div>
      </section>
    </div>}
  </Shell>
}