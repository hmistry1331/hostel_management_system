import { useEffect, useMemo, useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { getLocations } from '../api/workers'
import { cancelJobRequest, confirmJobCompletion, createJobRequest, findSimilarJobs, getJobsForStudent, rejectJobCompletion } from '../api/jobRequests'

const statusClass = { SUBMITTED: 'bg-slate-100 text-slate-700', ASSIGNED: 'bg-blue-50 text-blue-700', SCHEDULED: 'bg-violet-50 text-violet-700', IN_PROGRESS: 'bg-amber-50 text-amber-700', COMPLETED: 'bg-emerald-50 text-emerald-700', NOT_SOLVED: 'bg-orange-50 text-orange-700', CANCELLED: 'bg-red-50 text-red-700' }

export default function StudentPage() {
  const user = useAuthStore((state) => state.user)
  const [form, setForm] = useState({ problemDescription: '', block: '', floor: '', roomNumber: '', areaName: '', category: 'ELECTRICAL', locationType: 'ROOM', urgency: 'NORMAL', contactNumber: '' })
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
      await createJobRequest({ ...form, customerId: user.userId, floor: form.floor ? Number(form.floor) : undefined, beforeImageUrl })
      setForm({ problemDescription: '', block: '', floor: '', roomNumber: '', areaName: '', category: 'ELECTRICAL', locationType: 'ROOM', urgency: 'NORMAL', contactNumber: '' })
      setBeforeImage(null)
      setMessage('Issue submitted successfully.')
      refresh()
    } catch (error) { setUploading(false); setMessage(error.response?.data?.message || error.message || 'Issue could not be submitted.') }
  }
  return <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-10"><p className="text-[11px] text-slate-400">Student workspace</p><h1 className="mt-2 text-2xl font-bold text-slate-800">Report an issue</h1><p className="mt-1 text-sm text-slate-500">Submit a maintenance complaint and track it below.</p>
    <form className="mt-6 rounded-lg border border-slate-200 bg-white p-5" onSubmit={submit}><label className="block text-sm font-semibold text-slate-600">Description *<textarea className="mt-2 block min-h-24 w-full rounded-md border border-slate-200 p-3 text-sm" required value={form.problemDescription} onChange={(e) => update('problemDescription', e.target.value)} /></label>
      <div className="mt-4 flex gap-2"><button type="button" className={`rounded-md px-3 py-2 text-sm ${form.locationType === 'ROOM' ? 'bg-violet-600 text-white' : 'bg-slate-100'}`} onClick={() => update('locationType', 'ROOM')}>My Room</button><button type="button" className={`rounded-md px-3 py-2 text-sm ${form.locationType === 'COMMON_AREA' ? 'bg-violet-600 text-white' : 'bg-slate-100'}`} onClick={() => update('locationType', 'COMMON_AREA')}>Common Area</button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3"><label className="text-sm font-semibold text-slate-600">Block *<select className="mt-2 block h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" required value={form.block} onChange={(e) => { update('block', e.target.value); update('floor', ''); update('roomNumber', '') }}><option value="">Select block</option>{Object.keys(locations).map((block) => <option key={block}>{block}</option>)}</select></label><label className="text-sm font-semibold text-slate-600">Floor *<select className="mt-2 block h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" required={form.locationType === 'ROOM'} value={form.floor} onChange={(e) => { update('floor', e.target.value); update('roomNumber', '') }}><option value="">Select floor</option>{(locations[form.block] || []).map((floor) => <option key={floor}>{floor}</option>)}</select></label><label className="text-sm font-semibold text-slate-600">Room *<select className="mt-2 block h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" required={form.locationType === 'ROOM'} value={form.roomNumber} onChange={(e) => update('roomNumber', e.target.value)}><option value="">Select room</option>{rooms.map((room) => <option key={room}>{room}</option>)}</select></label><label className="text-sm font-semibold text-slate-600">Category *<select required className="mt-2 block h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" value={form.category} onChange={(e) => update('category', e.target.value)}>{['ELECTRICAL', 'PLUMBING', 'CARPENTRY', 'CLEANING', 'OTHER'].map((value) => <option key={value}>{value}</option>)}</select></label><label className="text-sm font-semibold text-slate-600">Urgent req *<select required className="mt-2 block h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" value={form.urgency} onChange={(e) => update('urgency', e.target.value)}><option value="NORMAL">No</option><option value="URGENT">Yes</option></select></label><label className="text-sm font-semibold text-slate-600">Contact number *<input required type="tel" className="mt-2 block h-10 w-full rounded-md border border-slate-200 px-3 text-sm" value={form.contactNumber} onChange={(e) => update('contactNumber', e.target.value)} /></label></div>
      {form.locationType === 'COMMON_AREA' && <label className="mt-4 block text-sm font-semibold text-slate-600">Area *<input className="mt-2 block h-10 w-full rounded-md border border-slate-200 px-3 text-sm" required value={form.areaName} onChange={(e) => update('areaName', e.target.value)} /></label>}
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <label className="block text-sm font-semibold text-slate-600">Before photo <span className="font-normal text-slate-400">(optional)</span>
          <p className="mt-1 mb-2 text-xs font-normal text-slate-400">Attach a photo of the issue to help the maintenance team.</p>
          <input type="file" accept="image/*" className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-violet-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-violet-700 hover:file:bg-violet-100" onChange={(e) => setBeforeImage(e.target.files[0] || null)} />
        </label>
        {beforeImage && <p className="mt-2 text-xs text-slate-500">📎 {beforeImage.name}</p>}
      </div>
      <button className="mt-5 rounded-md bg-violet-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60" type="submit" disabled={uploading}>{uploading ? 'Uploading...' : 'Submit issue'}</button>{message && <p className="mt-3 text-sm text-slate-600">{message}</p>}</form>
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold text-slate-800">My complaints</h2><div className="mt-4 space-y-3">{jobs.map((job) => <article className="rounded-md border border-slate-100 p-4" key={job.id}><div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-700">{job.problemDescription}</h3><p className="mt-1 text-xs text-slate-500">{job.block}{job.roomNumber ? `, Room ${job.roomNumber}` : ''} · {job.urgency}</p></div><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${statusClass[job.status] || 'bg-slate-100'}`}>{job.status}</span></div><div className="mt-3 border-l-2 border-violet-100 pl-3 text-xs text-slate-500">Submitted {job.createdAt ? new Date(job.createdAt).toLocaleString() : ''}{job.updatedAt && ` · Updated ${new Date(job.updatedAt).toLocaleString()}`}</div>{job.beforeImageUrl && <div className="mt-3"><p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Before photo</p><a href={job.beforeImageUrl} target="_blank" rel="noopener noreferrer"><img className="max-h-40 w-full rounded-md border border-slate-200 object-cover" src={job.beforeImageUrl} alt="Before photo" /></a></div>}{job.status === 'COMPLETED' && job.studentConfirmation === 'PENDING' && <div className="mt-3 flex gap-2"><button className="rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white" onClick={() => confirmJobCompletion(job.id).then(refresh).catch((error) => setMessage(error.response?.data?.detail || error.response?.data?.message || 'Confirmation failed.'))}>Confirm completed</button><button className="rounded-md border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700" onClick={() => rejectJobCompletion(job.id, { reason: 'Issue remains unresolved' }).then(refresh).catch((error) => setMessage(error.response?.data?.detail || error.response?.data?.message || 'Rejection failed.'))}>Not solved</button></div>}{job.studentConfirmation === 'CONFIRMED' && <p className="mt-3 text-xs font-semibold text-emerald-700">You confirmed this complaint.</p>}{job.studentConfirmation === 'REJECTED' && <p className="mt-3 text-xs font-semibold text-orange-700">You marked this complaint as not solved.</p>}{['SUBMITTED', 'ASSIGNED', 'SCHEDULED'].includes(job.status) && <button className="mt-3 text-xs font-semibold text-red-600" onClick={() => cancelJobRequest(job.id).then(refresh).catch((error) => setMessage(error.response?.data?.detail || error.response?.data?.message || 'Cancellation failed.'))}>Cancel / reschedule</button>}</article>)}</div></section>
  </div>
}
