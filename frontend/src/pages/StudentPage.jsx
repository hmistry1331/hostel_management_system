import { useEffect, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import {
  cancelJobRequest,
  confirmJobCompletion,
  getJobsForStudent,
  rejectJobCompletion,
} from '../api/jobRequests'
import Badge from '../components/Badge'
import CreateJobModal from '../components/CreateJobModal'
import Icon from '../components/Icon'
import { Shell, PageHeader, ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'

const isActive = (job) => !['COMPLETED', 'CANCELLED'].includes(job.status) || (job.status === 'COMPLETED' && job.studentConfirmation === 'PENDING')
const filters = [['all', 'All'], ['active', 'Active'], ['closed', 'Closed']]
const dateText = (value) => value ? new Date(value).toLocaleString() : ''

function Photo({ label, url, alt }) {
  return <div>
    <p className="sc-subtle mb-1 text-[11px] font-semibold uppercase tracking-wide">{label}</p>
    <a href={url} target="_blank" rel="noopener noreferrer"><img className="h-36 w-full rounded-xl border border-white/10 object-cover" src={url} alt={alt} /></a>
  </div>
}

export default function StudentPage() {
  const user = useAuthStore((state) => state.user)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [cancelPromptJobId, setCancelPromptJobId] = useState(null)
  const [rejectingJobId, setRejectingJobId] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [pendingJobAction, setPendingJobAction] = useState(null)

  const refresh = () => getJobsForStudent(user.userId).then(({ data }) => setJobs(data)).catch((error) => setMessage(error.response?.data?.message || 'Complaints could not be loaded.'))

  useEffect(() => {
    getJobsForStudent(user.userId)
      .then(({ data }) => setJobs(data))
      .catch((error) => setMessage(error.response?.data?.message || 'Complaints could not be loaded.'))
      .finally(() => setLoading(false))
  }, [user.userId])

  const confirmCompletion = async (jobId) => {
    if (pendingJobAction !== null) return
    setPendingJobAction(jobId)
    try {
      await confirmJobCompletion(jobId)
      setMessage('Completion confirmed.')
      await refresh()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not confirm completion.')
    } finally {
      setPendingJobAction(null)
    }
  }
  const rejectCompletion = async (jobId) => {
    const reason = rejectionReason.trim()
    if (!reason || pendingJobAction !== null) return
    setPendingJobAction(jobId)
    try {
      await rejectJobCompletion(jobId, { reason })
      setRejectingJobId(null)
      setRejectionReason('')
      setMessage('The issue was reported as not solved.')
      await refresh()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not report this issue.')
    } finally {
      setPendingJobAction(null)
    }
  }
  const cancelComplaint = async (jobId) => {
    if (pendingJobAction !== null) return
    setPendingJobAction(jobId)
    try {
      await cancelJobRequest(jobId)
      setCancelPromptJobId(null)
      setMessage('Complaint cancelled.')
      await refresh()
    } catch (error) {
      setMessage(error.response?.data?.message || 'Cancellation failed.')
    } finally {
      setPendingJobAction(null)
    }
  }

  const onCreated = () => {
    setCreateOpen(false)
    setMessage('Issue submitted successfully.')
    refresh()
  }

  const needsConfirmation = jobs.filter((job) => job.status === 'COMPLETED' && job.studentConfirmation === 'PENDING').length
  const counts = { all: jobs.length, active: jobs.filter(isActive).length, closed: jobs.filter((job) => !isActive(job)).length }
  const visible = [...jobs]
    .filter((job) => filter === 'all' || (filter === 'active' ? isActive(job) : !isActive(job)))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))

  return <Shell max="max-w-[900px]">
    <PageHeader crumb="Student workspace" title="Report an issue" text="Submit a maintenance complaint and track it below." />

    <Button type="button" size="lg" className="mb-6 w-full sm:w-auto" onClick={() => setCreateOpen(true)}><Icon name="plus" size={16} />New request</Button>

    {message && <p className={`${ui.notice} mb-4`} role="status">{message}</p>}

    {needsConfirmation > 0 && <div className="mb-4 rounded-xl p-3 text-xs font-semibold" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }}>
      {needsConfirmation} request{needsConfirmation === 1 ? '' : 's'} waiting for your confirmation.
    </div>}

    <section className={`${ui.card} p-4 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="sc-text text-lg font-semibold">My complaints</h2>
        <div className="sc-inner flex gap-1 p-1" role="tablist" aria-label="Filter complaints">
          {filters.map(([value, label]) => <button type="button" role="tab" aria-selected={filter === value} key={value} className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${filter === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`} onClick={() => setFilter(value)}>{label} <span className="tabular-nums opacity-70">{counts[value]}</span></button>)}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {loading ? <p className="sc-subtle p-4 text-sm">Loading...</p> : visible.length === 0 ? <p className="sc-subtle rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm">{jobs.length === 0 ? 'No complaints yet. Tap “New request” above to get started.' : 'No complaints in this view.'}</p> : visible.map((job) => <article className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4" key={job.id}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="sc-text break-words text-sm font-semibold">{job.problemDescription}</h3>
              <p className="sc-subtle mt-1 text-xs">{job.locationPath || `${job.block}${job.floor != null ? ` / Floor ${job.floor}` : ''}${job.roomNumber ? ` / Room ${job.roomNumber}` : ''}`}</p>
            </div>
            <Badge kind={job.status}>{job.status}</Badge>
          </div>
          <div className="mt-2"><Badge kind={job.urgency}>{job.urgency}</Badge></div>

          <div className="sc-subtle mt-3 border-l-2 border-[#e8c547]/30 pl-3 text-xs">Submitted {dateText(job.createdAt)}{job.updatedAt && ` · Updated ${dateText(job.updatedAt)}`}</div>

          {(job.beforeImageUrl || job.afterImageUrl) && <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {job.beforeImageUrl && <Photo label="Before photo" url={job.beforeImageUrl} alt="Before photo" />}
            {job.afterImageUrl && <Photo label="Completed work photo" url={job.afterImageUrl} alt="Completed work" />}
          </div>}

          {job.studentConfirmation === 'CONFIRMED' && <p className="mt-3"><Badge kind="COMPLETED">You confirmed this complaint</Badge></p>}
          {job.studentConfirmation === 'REJECTED' && <p className="mt-3"><Badge kind="NOT_SOLVED">You marked this complaint as not solved</Badge></p>}

          {job.status === 'COMPLETED' && job.studentConfirmation === 'PENDING' && <div className={`${ui.inner} mt-4 p-4`}>
            <p className="sc-text text-sm font-semibold">Has this issue been fixed?</p>
            <p className="sc-muted mt-1 text-xs">Review the completed work photo, then confirm or report the issue as not solved.</p>
            {rejectingJobId === job.id ? <div className="mt-3">
              <Label htmlFor={`reject-${job.id}`}>Why is it not solved? *</Label>
              <textarea id={`reject-${job.id}`} className={`${ui.textarea} !mt-2 min-h-20 text-sm`} maxLength={1000} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} />
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row">
                <button type="button" className={`${ui.btnGhost} flex-1`} disabled={pendingJobAction === job.id} onClick={() => { setRejectingJobId(null); setRejectionReason('') }}>Back</button>
                <button type="button" className={`${ui.btnOrange} flex-1`} disabled={!rejectionReason.trim() || pendingJobAction === job.id} onClick={() => rejectCompletion(job.id)}>{pendingJobAction === job.id ? 'Submitting...' : 'Submit report'}</button>
              </div>
            </div> : <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button type="button" className={`${ui.btnGreen} flex-1`} disabled={pendingJobAction === job.id} onClick={() => confirmCompletion(job.id)}>{pendingJobAction === job.id ? 'Saving...' : 'Confirm resolved'}</button>
              <button type="button" className={`${ui.btnOrange} flex-1`} disabled={pendingJobAction === job.id} onClick={() => { setRejectingJobId(job.id); setRejectionReason('') }}>Report not solved</button>
            </div>}
          </div>}

          {['SUBMITTED', 'ASSIGNED', 'SCHEDULED'].includes(job.status) && (cancelPromptJobId === job.id ? <div className="mt-3 rounded-xl border border-red-400/20 bg-red-400/[0.04] p-3" role="group" aria-label="Confirm complaint cancellation">
            <p className="sc-text text-sm font-semibold">Are you sure you want to cancel this complaint?</p>
            <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row">
              <button type="button" className={`${ui.btnGhost} flex-1`} disabled={pendingJobAction === job.id} onClick={() => setCancelPromptJobId(null)}>Keep complaint</button>
              <button type="button" className={`${ui.btnOrange} flex-1`} disabled={pendingJobAction === job.id} onClick={() => cancelComplaint(job.id)}>{pendingJobAction === job.id ? 'Cancelling...' : 'Yes, cancel'}</button>
            </div>
          </div> : <button type="button" className="mt-2 min-h-10 py-2 text-xs font-semibold text-red-300 hover:text-red-200" onClick={() => setCancelPromptJobId(job.id)}>Cancel / reschedule</button>)}
        </article>)}
      </div>
    </section>

    {createOpen && <CreateJobModal onClose={() => setCreateOpen(false)} onCreated={onCreated} />}
  </Shell>
}