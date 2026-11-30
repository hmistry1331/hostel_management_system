import { useEffect, useState } from 'react'
import Badge from '../components/Badge'
import { completeJobRequest, getJobsForWorker, notSolvedJobRequest, sendJobOtp } from '../api/jobRequests'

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
  const [otp, setOtp] = useState('')
  const [otpStatus, setOtpStatus] = useState({ sending: false, sent: false, message: '' })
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
  const handleSendOtp = async () => {
    setOtpStatus({ sending: true, sent: false, message: '' })
    try {
      const { data } = await sendJobOtp(activeJob.jobId)
      setOtpStatus({ sending: false, sent: true, message: data.message || 'OTP sent to student email' })
    } catch (error) {
      setOtpStatus({ sending: false, sent: false, message: error.response?.data?.message || 'Could not send OTP' })
    }
  }
  const complete = async () => {
    try {
      const afterImageUrl = await uploadImage(afterImage, 'after-images')
      await completeJobRequest(activeJob.jobId, { afterImageUrl, otp })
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
    setOtp('')
    setOtpStatus({ sending: false, sent: false, message: '' })
    setActiveJob(job)
  }
  return <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-10"><p className="text-xs text-slate-400">Worker workspace</p><h1 className="mt-2 text-2xl font-bold text-slate-800">Today’s schedule</h1><p className="mt-1 text-base text-slate-500">Jobs assigned by your supervisor.</p>{message && <p className="mt-8 text-base text-slate-500">{message}</p>}<div className="mt-6 grid gap-4">{jobs.map((job) => <article className="rounded-lg border border-slate-200 bg-white p-5" key={job.jobId}><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold text-violet-600">{icons[job.category] || '🛠️'} {job.startTime ? `${job.startTime.slice(0, 5)}–${job.endTime.slice(0, 5)}` : 'Awaiting student time slot'} · {job.category}</p><h2 className="mt-2 text-lg font-bold text-slate-700">{job.block}{job.roomNumber ? `, Room ${job.roomNumber}` : ''}</h2><p className="mt-2 text-base text-slate-500">{job.urgency} · {job.contactNumber || 'No contact number'}</p>{job.contactNumber && <a className="mt-2 inline-block text-base font-semibold text-violet-600" href={`tel:${job.contactNumber}`}>Call student</a>}</div><div className="flex flex-wrap items-center gap-2"><Badge kind={job.status}>{job.status}</Badge>{!['COMPLETED', 'NOT_SOLVED', 'CANCELLED'].includes(job.status) && <><button className="rounded-md bg-emerald-600 px-4 py-3 text-sm font-semibold text-white" onClick={() => openCompletion(job)}>Completed</button><button className="rounded-md border border-orange-200 px-4 py-3 text-sm font-semibold text-orange-700" onClick={() => notSolved(job)}>Not solved</button></>}</div></div></article>)}</div>{activeJob && <div className="fixed inset-0 z-10 grid place-items-center bg-slate-900/40 p-4"><section className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"><h2 className="text-lg font-bold text-slate-800">Complete job #{activeJob.jobId}</h2><p className="mt-1 text-xs text-slate-500">Provide an after photo and enter the verification OTP provided by the student.</p><label className="mt-4 block text-xs font-semibold text-slate-700">After photo *<input className="mt-2 block w-full text-xs text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-violet-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-violet-700 hover:file:bg-violet-100" accept="image/*" capture="environment" required type="file" onChange={(e) => setAfterImage(e.target.files[0])} /></label>{afterImage && <p className="mt-1 text-[11px] text-slate-500">📎 {afterImage.name}</p>}<div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-700">Student OTP Verification *</span><button type="button" className="rounded-md bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50" disabled={otpStatus.sending} onClick={handleSendOtp}>{otpStatus.sending ? 'Sending...' : otpStatus.sent ? 'Resend OTP' : '📧 Send OTP'}</button></div>{otpStatus.message && <div className={`mt-2.5 rounded p-2 text-xs ${otpStatus.sent ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}><p>{otpStatus.message}</p></div>}<label className="mt-3 block text-xs font-medium text-slate-600">Enter 6-digit OTP from student<input type="text" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="e.g. 123456" className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-center text-lg font-bold tracking-widest text-slate-800 outline-none focus:border-violet-500" /></label></div><div className="mt-5 flex gap-2"><button className="flex-1 rounded-md border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600" onClick={() => setActiveJob(null)}>Cancel</button><button className="flex-1 rounded-md bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-50" disabled={!afterImage || otp.length !== 6} onClick={complete}>Verify & Complete</button></div></section></div>}</div>
}
