import { useEffect, useMemo, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { getLocations } from '../api/workers'
import { cancelJobRequest, createJobRequest, findSimilarJobs, getJobsForStudent } from '../api/jobRequests'
import Badge from '../components/Badge'
import { Shell, PageHeader, ui } from '../components/ui'

export default function StudentPage() {
  const user = useAuthStore((state) => state.user)
  const [form, setForm] = useState({ problemDescription: '', block: '', floor: '', roomNumber: '', category: 'ELECTRICAL', locationType: 'ROOM', urgency: 'NORMAL', contactNumber: '' })
  const [beforeImage, setBeforeImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [jobs, setJobs] = useState([])
  const [message, setMessage] = useState('')
  const [locations, setLocations] = useState({})
  const uploadToCloudinary = async (file) => {
    const body = new FormData()
    body.append('file', file)
    body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
    const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body })
    if (!response.ok) throw new Error('Photo upload failed.')
    return (await response.json()).secure_url
  }
  const refresh = () => getJobsForStudent(user.userId).then(({ data }) => setJobs(data)).catch((error) => setMessage(error.response?.data?.message || 'Complaints could not be loaded.'))
  useEffect(() => { Promise.all([getJobsForStudent(user.userId), getLocations()]).then(([jobsResponse, locationsResponse]) => { setJobs(jobsResponse.data); setLocations(locationsResponse.data) }).catch((error) => setMessage(error.response?.data?.message || 'Student data could not be loaded.')) }, [user.userId])
  const rooms = useMemo(() => form.floor ? Array.from({ length: 20 }, (_, index) => `${form.floor}${String(index + 1).padStart(2, '0')}`) : [], [form.floor])
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const submit = async (event) => {
    event.preventDefault()
    setMessage('Checking similar complaints...')
    try {
      const { data: similar } = await findSimilarJobs({ block: form.block, floor: Number(form.floor), category: form.category, locationType: form.locationType })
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
        floor: Number(form.floor),
        roomNumber: form.roomNumber,
        contactNumber: form.contactNumber.trim() || undefined,
        beforeImageUrl,
      })
      setForm({ problemDescription: '', block: '', floor: '', roomNumber: '', category: 'ELECTRICAL', locationType: 'ROOM', urgency: 'NORMAL', contactNumber: '' })
      setBeforeImage(null)
      setMessage('Issue submitted successfully.')
      refresh()
    } catch (error) { setUploading(false); setMessage(error.response?.data?.message || error.message || 'Issue could not be submitted.') }
  }
  const errMsg = (fallback) => (error) => setMessage(error.response?.data?.detail || error.response?.data?.message || fallback)
  return <Shell max="max-w-[900px]">
    <PageHeader crumb="Student workspace" title="Report an issue" text="Submit a maintenance complaint and track it below." />
    <form className={`${ui.card} p-6`} onSubmit={submit}>
      <label className="block text-sm font-semibold text-[#8aacac]">Description *<textarea className={ui.textarea} required value={form.problemDescription} onChange={(e) => update('problemDescription', e.target.value)} /></label>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-semibold text-[#8aacac]">Block *<select className={ui.select} required value={form.block} onChange={(e) => { update('block', e.target.value); update('floor', ''); update('roomNumber', '') }}><option value="">Select block</option>{Object.keys(locations).map((block) => <option key={block}>{block}</option>)}</select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Floor *<select className={ui.select} required value={form.floor} onChange={(e) => { update('floor', e.target.value); update('roomNumber', '') }}><option value="">Select floor</option>{(locations[form.block] || []).map((floor) => <option key={floor}>{floor}</option>)}</select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Room *<select className={ui.select} required value={form.roomNumber} onChange={(e) => update('roomNumber', e.target.value)}><option value="">Select room</option>{rooms.map((room) => <option key={room}>{room}</option>)}</select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Category *<select required className={ui.select} value={form.category} onChange={(e) => update('category', e.target.value)}>{['ELECTRICAL', 'PLUMBING', 'CARPENTRY', 'CLEANING', 'OTHER'].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Urgent req *<select required className={ui.select} value={form.urgency} onChange={(e) => update('urgency', e.target.value)}><option value="NORMAL">No</option><option value="URGENT">Yes</option></select></label>
        <label className="text-sm font-semibold text-[#8aacac]">Contact number <span className="font-normal text-[#4a7070]">(optional)</span><input type="tel" className={ui.input} value={form.contactNumber} onChange={(e) => update('contactNumber', e.target.value)} /></label>
      </div>
      <div className={`${ui.inner} mt-4 p-4`}>
        <label className="block text-sm font-semibold text-[#8aacac]">Before photo <span className="font-normal text-[#4a7070]">(optional)</span>
          <p className="mb-1 mt-1 text-xs font-normal text-[#4a7070]">Attach a photo of the issue to help the maintenance team.</p>
          <input type="file" accept="image/*" className={ui.file} onChange={(e) => setBeforeImage(e.target.files[0] || null)} />
        </label>
        {beforeImage && <p className="mt-2 text-xs text-[#8aacac]">📎 {beforeImage.name}</p>}
      </div>
      <button className={`${ui.btn} mt-5`} type="submit" disabled={uploading}>{uploading ? 'Uploading...' : 'Submit issue'}</button>
      {message && <p className="mt-3 text-sm text-[#8aacac]" role="status">{message}</p>}
    </form>

    <section className={`${ui.card} mt-6 p-6`}>
      <h2 className={`${ui.display} text-3xl`}>My complaints</h2>
      <div className="mt-4 space-y-3">{jobs.length === 0 ? <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-[#6f9494]">No complaints yet. Submit an issue above to get started.</p> : jobs.map((job) => <article className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4" key={job.id}>
        <div className="flex items-start justify-between gap-3">
          <div><h3 className="text-sm font-bold text-white">{job.problemDescription}</h3><p className="mt-1 text-xs text-[#6f9494]">{job.block}{job.floor != null ? `, Floor ${job.floor}` : ''}{job.roomNumber ? `, Room ${job.roomNumber}` : ''} · {job.urgency}</p></div>
          <Badge kind={job.status}>{job.status}</Badge>
        </div>
        <div className="mt-3 border-l-2 border-[#e8c547]/30 pl-3 text-xs text-[#6f9494]">Submitted {job.createdAt ? new Date(job.createdAt).toLocaleString() : ''}{job.updatedAt && ` · Updated ${new Date(job.updatedAt).toLocaleString()}`}</div>
        {job.beforeImageUrl && <div className="mt-3"><p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">Before photo</p><a href={job.beforeImageUrl} target="_blank" rel="noopener noreferrer"><img className="max-h-40 w-full rounded-xl border border-white/10 object-cover" src={job.beforeImageUrl} alt="Before photo" /></a></div>}
        {job.studentConfirmation === 'CONFIRMED' && <p className="mt-3 text-xs font-bold text-emerald-300">You confirmed this complaint.</p>}
        {job.studentConfirmation === 'REJECTED' && <p className="mt-3 text-xs font-bold text-orange-300">You marked this complaint as not solved.</p>}
        {['SUBMITTED', 'ASSIGNED', 'SCHEDULED'].includes(job.status) && <button className="mt-3 text-xs font-bold text-red-300 hover:text-red-200" onClick={() => cancelJobRequest(job.id).then(refresh).catch(errMsg('Cancellation failed.'))}>Cancel / reschedule</button>}
      </article>)}</div>
    </section>
  </Shell>
}
