import { useEffect, useState } from 'react'
import Badge from '../components/Badge'
import { completeJobRequest, getJobsForWorker, notSolvedJobRequest } from '../api/jobRequests'
import { Shell, PageHeader, ui } from '../components/ui'

const icons = { ELECTRICAL: '🔌', PLUMBING: '🔧', CARPENTRY: '🪑', CLEANING: '🧹' }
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

export default function WorkerPage() {
  const [jobs, setJobs] = useState([])
  const [message, setMessage] = useState('Loading today’s schedule...')
  const [activeJob, setActiveJob] = useState(null)
  const [afterImage, setAfterImage] = useState(null)
  const loadJobs = () => getJobsForWorker().then(({ data }) => {
    setJobs(data.map((job) => ({
      ...job,
      jobId: job.id,
      startTime: job.scheduledStartTime,
      endTime: job.scheduledEndTime,
    })))
    setMessage('')
  }).catch(() => setMessage('Unable to load assigned jobs.'))
  useEffect(() => { loadJobs() }, [])
  const complete = async () => {
    try {
      const afterImageUrl = await uploadImage(afterImage, 'after-images')
      await completeJobRequest(activeJob.jobId, { afterImageUrl })
      setActiveJob(null)
      setMessage('Job marked complete successfully.')
      loadJobs()
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || 'Could not complete job.')
    }
  }
  const notSolved = (job) => notSolvedJobRequest(job.jobId, { reason: 'OTHER' }).then(() => { setActiveJob(null); setMessage('Job marked not solved.'); return loadJobs() }).catch((error) => setMessage(error.response?.data?.message || 'Could not update job.'))
  const openCompletion = (job) => {
    setAfterImage(null)
    setActiveJob(job)
  }

  return <Shell>
    <PageHeader crumb="Worker workspace" title="Today’s schedule" text="Jobs assigned by your supervisor." />
    {message && <p className="mb-6 text-base text-[#8aacac]" role="status">{message}</p>}

    <div className="grid gap-4">{jobs.map((job) => <article className={`${ui.card} p-5 transition hover:border-[#e8c547]/35`} key={job.jobId}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-[#e8c547]">{icons[job.category] || '🛠️'} {job.startTime ? `${job.startTime.slice(0, 5)}–${job.endTime.slice(0, 5)}` : 'Awaiting student time slot'} · {job.category}</p>
          <h2 className={`${ui.display} mt-2 text-3xl leading-tight`}>{job.locationPath || `${job.block}${job.roomNumber ? ` / Room ${job.roomNumber}` : ''}`}</h2>
          <p className="mt-2 text-base text-[#6f9494]">{job.urgency}</p>
          {job.contactNumber?.trim() && <a className="mt-2 inline-block text-base font-bold text-[#e8c547] hover:text-[#d4b33e]" href={`tel:${job.contactNumber.trim()}`}>Call student: {job.contactNumber.trim()}</a>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge kind={job.status}>{job.status}</Badge>
          {!['COMPLETED', 'NOT_SOLVED', 'CANCELLED'].includes(job.status) && <>
            <button className={ui.btnGreen} onClick={() => openCompletion(job)}>Completed</button>
            <button className={ui.btnOrange} onClick={() => notSolved(job)}>Not solved</button>
          </>}
        </div>
      </div>
    </article>)}</div>

    {activeJob && <div className="fixed inset-0 z-10 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0d1a1a] p-6 shadow-2xl" style={{ animation: 'scRise .3s ease both' }}>
        <h2 className={`${ui.display} text-3xl`}>Complete job #{activeJob.jobId}</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#6f9494]">Upload an after photo to record the completed work. The student can review and confirm it from their dashboard.</p>
        <label className="mt-4 block text-xs font-semibold text-[#8aacac]">After photo *<input className={`${ui.file} !text-xs`} accept="image/*" capture="environment" required type="file" onChange={(e) => setAfterImage(e.target.files[0])} /></label>
        {afterImage && <p className="mt-1 text-[11px] text-[#8aacac]">📎 {afterImage.name}</p>}
        <div className="mt-5 flex gap-2">
          <button className={`${ui.btnGhost} flex-1 !py-2.5 text-xs`} onClick={() => setActiveJob(null)}>Cancel</button>
          <button className={`${ui.btnGreen} flex-1 !py-2.5 text-xs`} disabled={!afterImage} onClick={complete}>Mark complete</button>
        </div>
      </section>
    </div>}
  </Shell>
}
