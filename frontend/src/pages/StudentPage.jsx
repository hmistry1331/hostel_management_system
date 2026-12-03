import { useEffect, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { getLocations } from '../api/workers'
import {
  cancelJobRequest,
  confirmJobCompletion,
  createJobRequest,
  findSimilarJobs,
  getJobsForStudent,
  rejectJobCompletion,
} from '../api/jobRequests'
import Badge from '../components/Badge'
import { Shell, PageHeader, ui } from '../components/ui'

export default function StudentPage() {
  const user = useAuthStore((state) => state.user)
  const [form, setForm] = useState({ problemDescription: '', category: 'ELECTRICAL', urgency: 'NORMAL', contactNumber: '' })
  const [beforeImage, setBeforeImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [jobs, setJobs] = useState([])
  const [message, setMessage] = useState('')
  const [locationLevels, setLocationLevels] = useState([])
  const [locationId, setLocationId] = useState('')
  const [locationsLoading, setLocationsLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [cancelPromptJobId, setCancelPromptJobId] = useState(null)
  const [rejectingJobId, setRejectingJobId] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [pendingJobAction, setPendingJobAction] = useState(null)
  const uploadToCloudinary = async (file) => {
    const body = new FormData()
    body.append('file', file)
    body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
    const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body })
    if (!response.ok) throw new Error('Photo upload failed.')
    return (await response.json()).secure_url
  }
  const refresh = () => getJobsForStudent(user.userId).then(({ data }) => setJobs(data)).catch((error) => setMessage(error.response?.data?.message || 'Complaints could not be loaded.'))
  const confirmCompletion = async (jobId) => {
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
  useEffect(() => {
    Promise.all([getJobsForStudent(user.userId), getLocations()])
      .then(([jobsResponse, locationsResponse]) => {
        setJobs(jobsResponse.data)
        setLocationLevels([{ options: locationsResponse.data, selectedId: '' }])
      })
      .catch((error) => setMessage(error.response?.data?.message || 'Student data could not be loaded.'))
      .finally(() => setLocationsLoading(false))
  }, [user.userId])
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const selectLocation = async (index, selectedId) => {
    const levels = locationLevels.slice(0, index + 1)
    levels[index] = { ...levels[index], selectedId }
    setLocationLevels(levels)
    setLocationId('')
    if (!selectedId) return

    const selected = levels[index].options.find((option) => String(option.id) === selectedId)
    if (!selected) {
      return
    }

    setLocationsLoading(true)
    try {
      const { data } = await getLocations(selected.id)
      if (!data.length) {
        setLocationId(selectedId)
        return
      }
      setLocationLevels([...levels, { options: data, selectedId: '' }])
    } catch (error) {
      setMessage(error.response?.data?.detail || error.response?.data?.message || 'Child locations could not be loaded.')
    } finally {
      setLocationsLoading(false)
    }
  }
  const locationLevel = (name) => locationLevels.find((level) =>
    level.options[0]?.level?.toLowerCase() === name.toLowerCase())
  const renderLocationSelect = (name, title, placeholder) => {
    const level = locationLevel(name)
    const levelIndex = level ? locationLevels.indexOf(level) : -1
    return <label className="text-sm font-semibold text-[#8aacac]" key={name}>{title} *
      <select className={ui.select} required value={level?.selectedId || ''}
        disabled={locationsLoading || !level}
        onChange={(event) => selectLocation(levelIndex, event.target.value)}>
        <option value="">{placeholder}</option>
        {level?.options.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}
      </select>
    </label>
  }
  const hasSubwings = Boolean(locationLevel('Subwing'))
  const submit = async (event) => {
    event.preventDefault()
    if (!locationId || submitting) return
    setSubmitting(true)
    setMessage('Checking similar complaints...')
    try {
      const { data: similar } = await findSimilarJobs({ locationId, category: form.category })
      if (similar.length && !window.confirm(`${similar.length} similar complaint(s) already exist. Submit anyway?`)) return setMessage('Submission cancelled.')
      let beforeImageUrl = undefined
      if (beforeImage) {
        setMessage('Uploading before photo...')
        setUploading(true)
        beforeImageUrl = await uploadToCloudinary(beforeImage)
        setUploading(false)
      }
      await createJobRequest({
        ...form,
        customerId: user.userId,
        locationId: Number(locationId),
        contactNumber: form.contactNumber.trim() || undefined,
        beforeImageUrl,
      })
      setForm({ problemDescription: '', category: 'ELECTRICAL', urgency: 'NORMAL', contactNumber: '' })
      setBeforeImage(null)
      setLocationId('')
      setLocationLevels((current) => current.length ? [{ options: current[0].options, selectedId: '' }] : [])
      setMessage('Issue submitted successfully.')
      refresh()
    } catch (error) { setUploading(false); setMessage(error.response?.data?.detail || error.response?.data?.message || error.message || 'Issue could not be submitted.') }
    finally { setSubmitting(false) }
  }
  return <Shell max="max-w-[900px]">
    <PageHeader crumb="Student workspace" title="Report an issue" text="Submit a maintenance complaint and track it below." />
    <form className={`${ui.card} p-6`} onSubmit={submit}>
      <label className="block text-sm font-semibold text-[#8aacac]">Description *<textarea className={ui.textarea} required value={form.problemDescription} onChange={(e) => update('problemDescription', e.target.value)} /></label>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {renderLocationSelect('Wing', 'Wing', 'Select wing')}
        {hasSubwings && renderLocationSelect('Subwing', 'Subwing', 'Select subwing')}
        {renderLocationSelect('Floor', 'Floor', 'Select floor')}
        {renderLocationSelect('Room', 'Room', 'Select room')}
        <label className="text-sm font-semibold text-[#8aacac]">Category *<select required className={ui.select} value={form.category} onChange={(e) => update('category', e.target.value)}>{['ELECTRICAL', 'PLUMBING', 'CARPENTRY', 'CLEANING', 'OTHER'].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Urgent req *<select required className={ui.select} value={form.urgency} onChange={(e) => update('urgency', e.target.value)}><option value="NORMAL">No</option><option value="URGENT">Yes</option></select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Contact number <span className="font-normal text-[#4a7070]">(optional)</span><input type="tel" className={ui.input} value={form.contactNumber} onChange={(e) => update('contactNumber', e.target.value)} /></label>
        {locationLevels.length === 1 && locationLevels[0].options.length > 0 && <p className="text-xs text-[#6f9494] sm:col-span-3">Choose a wing, then select its floor and room. A subwing selector appears when configured.</p>}
      </div>
      <div className={`${ui.inner} mt-4 p-4`}>
        <label className="block text-sm font-semibold text-[#8aacac]">Before photo <span className="font-normal text-[#4a7070]">(optional)</span>
          <p className="mb-1 mt-1 text-xs font-normal text-[#4a7070]">Attach a photo of the issue to help the maintenance team.</p>
          <input type="file" accept="image/*" className={ui.file} onChange={(e) => setBeforeImage(e.target.files[0] || null)} />
        </label>
        {beforeImage && <p className="mt-2 text-xs text-[#8aacac]">📎 {beforeImage.name}</p>}
      </div>
      {locationLevels.length === 1 && locationLevels[0].options.length === 0 && !locationsLoading && <p className="mt-4 text-sm text-orange-300">Your college locations have not been configured. Contact the system head.</p>}
      <button className={`${ui.btn} mt-5`} type="submit" disabled={uploading || submitting || locationsLoading || !locationId}>{uploading ? 'Uploading...' : submitting ? 'Submitting...' : 'Submit issue'}</button>
      {message && <p className="mt-3 text-sm text-[#8aacac]" role="status">{message}</p>}
    </form>

    <section className={`${ui.card} mt-6 p-6`}>
      <h2 className={`${ui.display} text-3xl`}>My complaints</h2>
      <div className="mt-4 space-y-3">{jobs.length === 0 ? <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-[#6f9494]">No complaints yet. Submit an issue above to get started.</p> : jobs.map((job) => <article className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4" key={job.id}>
        <div className="flex items-start justify-between gap-3">
          <div><h3 className="text-sm font-bold text-white">{job.problemDescription}</h3><p className="mt-1 text-xs text-[#6f9494]">{job.locationPath || `${job.block}${job.floor != null ? ` / Floor ${job.floor}` : ''}${job.roomNumber ? ` / Room ${job.roomNumber}` : ''}`} · {job.urgency}</p></div>
          <Badge kind={job.status}>{job.status}</Badge>
        </div>
        <div className="mt-3 border-l-2 border-[#e8c547]/30 pl-3 text-xs text-[#6f9494]">Submitted {job.createdAt ? new Date(job.createdAt).toLocaleString() : ''}{job.updatedAt && ` · Updated ${new Date(job.updatedAt).toLocaleString()}`}</div>
        {job.beforeImageUrl && <div className="mt-3"><p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">Before photo</p><a href={job.beforeImageUrl} target="_blank" rel="noopener noreferrer"><img className="max-h-40 w-full rounded-xl border border-white/10 object-cover" src={job.beforeImageUrl} alt="Before photo" /></a></div>}
        {job.afterImageUrl && <div className="mt-3"><p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">Completed work photo</p><a href={job.afterImageUrl} target="_blank" rel="noopener noreferrer"><img className="max-h-40 w-full rounded-xl border border-white/10 object-cover" src={job.afterImageUrl} alt="Completed work" /></a></div>}
        {job.studentConfirmation === 'CONFIRMED' && <p className="mt-3 text-xs font-bold text-emerald-300">You confirmed this complaint.</p>}
        {job.studentConfirmation === 'REJECTED' && <p className="mt-3 text-xs font-bold text-orange-300">You marked this complaint as not solved.</p>}
        {job.status === 'COMPLETED' && job.studentConfirmation === 'PENDING' && <div className={`${ui.inner} mt-4 p-3`}>
          <p className="text-xs font-bold text-white">Has this issue been fixed?</p>
          <p className="mt-1 text-[11px] text-[#6f9494]">Review the completed work photo, then confirm or report the issue as not solved.</p>
          {rejectingJobId === job.id ? <div className="mt-3">
            <label className="block text-[11px] font-semibold text-[#8aacac]">Why is it not solved? *
              <textarea className={`${ui.textarea} !mt-1 min-h-20 text-xs`} maxLength={1000} value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} />
            </label>
            <div className="mt-2 flex gap-2">
              <button type="button" className={`${ui.btnGhost} flex-1 !py-2 text-xs`} disabled={pendingJobAction === job.id} onClick={() => { setRejectingJobId(null); setRejectionReason('') }}>Back</button>
              <button type="button" className={`${ui.btnOrange} flex-1 !py-2 text-xs`} disabled={!rejectionReason.trim() || pendingJobAction === job.id} onClick={() => rejectCompletion(job.id)}>{pendingJobAction === job.id ? 'Submitting...' : 'Submit report'}</button>
            </div>
          </div> : <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={`${ui.btnGreen} flex-1 !py-2 text-xs`} disabled={pendingJobAction === job.id} onClick={() => confirmCompletion(job.id)}>{pendingJobAction === job.id ? 'Saving...' : 'Confirm resolved'}</button>
            <button type="button" className={`${ui.btnOrange} flex-1 !py-2 text-xs`} disabled={pendingJobAction === job.id} onClick={() => { setRejectingJobId(job.id); setRejectionReason('') }}>Report not solved</button>
          </div>}
        </div>}
        {['SUBMITTED', 'ASSIGNED', 'SCHEDULED'].includes(job.status) && (cancelPromptJobId === job.id ? <div className="mt-3 rounded-xl border border-red-400/20 bg-red-400/[0.04] p-3" role="group" aria-label="Confirm complaint cancellation">
          <p className="text-xs font-semibold text-white">Are you sure you want to cancel this complaint?</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={`${ui.btnGhost} flex-1 !py-2 text-xs`} disabled={pendingJobAction === job.id} onClick={() => setCancelPromptJobId(null)}>Keep complaint</button>
            <button type="button" className={`${ui.btnOrange} flex-1 !py-2 text-xs`} disabled={pendingJobAction === job.id} onClick={() => cancelComplaint(job.id)}>{pendingJobAction === job.id ? 'Cancelling...' : 'Yes, cancel'}</button>
          </div>
        </div> : <button type="button" className="mt-3 text-xs font-bold text-red-300 hover:text-red-200" onClick={() => setCancelPromptJobId(job.id)}>Cancel / reschedule</button>)}
      </article>)}</div>
    </section>
  </Shell>
}
