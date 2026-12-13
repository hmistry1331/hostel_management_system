import { useEffect, useState } from 'react'
import { getLocations } from '../api/workers'
import { createJobRequest, findSimilarJobs } from '../api/jobRequests'
import { useAuthStore } from '../store/authStore'
import { ui } from './ui'
import { Button } from './ui/button'
import { Label } from './ui/label'

const CATEGORIES = ['ELECTRICAL', 'PLUMBING', 'CARPENTRY', 'CLEANING', 'OTHER']
const initialForm = { problemDescription: '', category: 'ELECTRICAL', urgency: 'NORMAL', contactNumber: '' }

const uploadToCloudinary = async (file) => {
  const body = new FormData()
  body.append('file', file)
  body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET)
  const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body })
  if (!response.ok) throw new Error('Photo upload failed.')
  return (await response.json()).secure_url
}

export default function CreateJobModal({ onClose, onCreated }) {
  const user = useAuthStore((state) => state.user)
  const [form, setForm] = useState(initialForm)
  const [beforeImage, setBeforeImage] = useState(null)
  const [photoKey, setPhotoKey] = useState(0)
  const [levels, setLevels] = useState([])
  const [locationId, setLocationId] = useState('')
  const [locationsLoading, setLocationsLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [similarCount, setSimilarCount] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getLocations()
      .then(({ data }) => { if (active) setLevels([{ options: data, selectedId: '' }]) })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Locations could not be loaded.') })
      .finally(() => { if (active) setLocationsLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape' && !submitting) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, submitting])

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    if (field === 'category') setSimilarCount(null)
  }

  const selectLocation = async (index, selectedId) => {
    const next = levels.slice(0, index + 1)
    next[index] = { ...next[index], selectedId }
    setLevels(next)
    setLocationId('')
    setSimilarCount(null)
    if (!selectedId) return
    const selected = next[index].options.find((option) => String(option.id) === selectedId)
    if (!selected) return

    setLocationsLoading(true)
    try {
      const { data } = await getLocations(selected.id)
      if (!data.length) {
        setLocationId(selectedId)
        return
      }
      setLevels([...next, { options: data, selectedId: '' }])
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.response?.data?.message || 'Child locations could not be loaded.')
    } finally {
      setLocationsLoading(false)
    }
  }

  const levelFor = (name) => levels.find((level) => level.options[0]?.level?.toLowerCase() === name.toLowerCase())
  const locationSelect = (name, placeholder) => {
    const level = levelFor(name)
    const index = level ? levels.indexOf(level) : -1
    return <div className="space-y-2" key={name}>
      <Label htmlFor={`loc-${name}`}>{name} *</Label>
      <select id={`loc-${name}`} className={`${ui.select} !mt-0`} required value={level?.selectedId || ''} disabled={locationsLoading || !level} onChange={(event) => selectLocation(index, event.target.value)}>
        <option value="">{placeholder}</option>
        {level?.options.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}
      </select>
    </div>
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!locationId || submitting) return
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      if (similarCount === null) {
        setMessage('Checking similar complaints...')
        const { data: similar } = await findSimilarJobs({ locationId, category: form.category })
        if (similar.length) {
          setSimilarCount(similar.length)
          setMessage('')
          return
        }
      }
      let beforeImageUrl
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
      onCreated()
    } catch (requestError) {
      setUploading(false)
      setMessage('')
      setError(requestError.response?.data?.detail || requestError.response?.data?.message || requestError.message || 'Issue could not be submitted.')
    } finally {
      setSubmitting(false)
    }
  }

  const hasSubwings = Boolean(levelFor('Subwing'))
  const notConfigured = levels.length === 1 && levels[0].options.length === 0 && !locationsLoading

  return <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => { if (!submitting) onClose() }}>
    <section className={`${ui.card} max-h-[92vh] w-full overflow-y-auto rounded-b-none p-5 sm:max-w-xl sm:rounded-b-2xl sm:p-6`} style={{ animation: 'scRise .3s ease both' }} role="dialog" aria-modal="true" aria-label="New request" onClick={(event) => event.stopPropagation()}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="sc-text text-lg font-semibold">New request</h2>
          <p className="sc-muted mt-1 text-xs leading-relaxed">Tell us what is broken and where. The maintenance team will take it from there.</p>
        </div>
        <button type="button" className="sc-iconbtn size-10 shrink-0 text-xl leading-none" aria-label="Close" disabled={submitting} onClick={onClose}>×</button>
      </div>

      <form onSubmit={submit}>
        <div className="space-y-2">
          <Label htmlFor="job-description">Description *</Label>
          <textarea id="job-description" className={`${ui.textarea} !mt-0`} required value={form.problemDescription} onChange={(event) => update('problemDescription', event.target.value)} />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {locationSelect('Wing', 'Select wing')}
          {hasSubwings && locationSelect('Subwing', 'Select subwing')}
          {locationSelect('Floor', 'Select floor')}
          {locationSelect('Room', 'Select room')}
          <div className="space-y-2">
            <Label htmlFor="job-category">Category *</Label>
            <select id="job-category" required className={`${ui.select} !mt-0`} value={form.category} onChange={(event) => update('category', event.target.value)}>{CATEGORIES.map((value) => <option key={value}>{value}</option>)}</select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="job-urgency">Urgent req *</Label>
            <select id="job-urgency" required className={`${ui.select} !mt-0`} value={form.urgency} onChange={(event) => update('urgency', event.target.value)}><option value="NORMAL">No</option><option value="URGENT">Yes</option></select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="job-contact">Contact number <span className="sc-subtle font-normal">(optional)</span></Label>
            <input id="job-contact" type="tel" inputMode="tel" autoComplete="tel" className={`${ui.input} !mt-0`} value={form.contactNumber} onChange={(event) => update('contactNumber', event.target.value)} />
          </div>
        </div>
        {levels.length === 1 && levels[0].options.length > 0 && <p className="sc-subtle mt-3 text-xs">Choose a wing, then select its floor and room. A subwing selector appears when configured.</p>}
        {notConfigured && <p className="mt-3 text-sm text-orange-300">Your college locations have not been configured. Contact the system head.</p>}

        <div className={`${ui.inner} mt-4 p-4`}>
          <Label htmlFor="job-photo">Before photo <span className="sc-subtle font-normal">(optional)</span></Label>
          <p className="sc-subtle mt-1 text-xs">Attach a photo of the issue to help the maintenance team.</p>
          <input id="job-photo" key={photoKey} type="file" accept="image/*" className={ui.file} onChange={(event) => setBeforeImage(event.target.files[0] || null)} />
          {beforeImage && <p className="sc-muted mt-2 flex items-center gap-2 text-xs"><span className="truncate">📎 {beforeImage.name}</span><button type="button" className="shrink-0 font-semibold text-red-300 hover:text-red-200" onClick={() => { setBeforeImage(null); setPhotoKey((key) => key + 1) }}>Remove</button></p>}
        </div>

        {similarCount > 0 && <p className="mt-4 rounded-xl p-3 text-xs leading-relaxed" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }} role="status">{similarCount} similar complaint(s) already exist for this place and category. You can still submit yours.</p>}
        {message && <p className="sc-muted mt-3 text-sm" role="status">{message}</p>}
        {error && <p className="mt-3 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{error}</p>}

        <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex flex-col-reverse gap-2 px-5 pb-5 pt-3 sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end sm:px-6 sm:pb-6" style={{ background: 'var(--sc-card)', borderTop: '1px solid var(--sc-border)' }}>
          <Button type="button" variant="outline" size="lg" disabled={submitting} onClick={onClose}>Cancel</Button>
          <Button type="submit" size="lg" disabled={uploading || submitting || locationsLoading || !locationId}>{uploading ? 'Uploading...' : submitting ? 'Submitting...' : similarCount > 0 ? 'Submit anyway' : 'Submit request'}</Button>
        </div>
      </form>
    </section>
  </div>
}