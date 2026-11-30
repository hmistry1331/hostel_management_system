import { useState } from 'react'
import { createStaff, importStaffCsv } from '../api/workers'
import { getApiErrorMessage } from '../api/client'
import { Shell, PageHeader, ui } from '../components/ui'

const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const initialForm = {
  name: '', email: '', password: '', tradeCategory: 'GENERAL', experienceYears: 0,
  shiftStart: '09:00', shiftEnd: '17:00', workingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  preferredLanguage: 'ENGLISH',
}

export default function StaffPage({ staff, onCreated }) {
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [csvBusy, setCsvBusy] = useState(false)
  const [csvResult, setCsvResult] = useState(null)
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const toggleDay = (day) => update('workingDays', form.workingDays.includes(day)
    ? form.workingDays.filter((item) => item !== day)
    : [...form.workingDays, day])
  const submit = (event) => {
    event.preventDefault()
    if (!form.workingDays.length) return setMessage('Select at least one working day.')
    setBusy(true)
    setMessage('')
    createStaff({ ...form, available: true, slotDurationMinutes: 60, hasSmartphone: true, managedBySupervisor: false, experienceYears: Number(form.experienceYears), workingDays: form.workingDays.join(',') })
      .then(() => { setForm(initialForm); setMessage('Worker created successfully. Slots were generated from the schedule.'); onCreated() })
      .catch((error) => {
        setMessage(getApiErrorMessage(error))
      })
      .finally(() => setBusy(false))
  }
  const downloadTemplate = () => {
    const header = 'name,email,password,tradeCategory,experienceYears,shiftStart,shiftEnd,workingDays,preferredLanguage'
    const blob = new Blob([header], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'worker_import_template.csv'; a.click()
    URL.revokeObjectURL(url)
  }
  const submitCsv = async (event) => {
    event.preventDefault()
    if (!csvFile) return
    setCsvBusy(true)
    setCsvResult(null)
    try {
      const text = await csvFile.text()
      const blob = new Blob([text], { type: 'text/csv' })
      const safeFile = new File([blob], csvFile.name || 'workers.csv', { type: 'text/csv' })
      const { data } = await importStaffCsv(safeFile)
      setCsvResult(data)
      if (data.created > 0) onCreated()
      setCsvFile(null)
      event.target.reset()
    } catch (error) {
      setCsvResult({ error: getApiErrorMessage(error) })
    } finally {
      setCsvBusy(false)
    }
  }

  return <Shell>
    <PageHeader crumb="Operations / Staff" title="Maintenance staff" text="Create the worker login and profile together. The worker will receive access using these credentials." />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,.8fr)]">
      <div className="flex flex-col gap-6">
        <form className={`${ui.card} p-6`} onSubmit={submit}>
          <h2 className="text-sm font-bold text-white">Add worker</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={ui.label}>Full name *<input className={ui.input} required value={form.name} onChange={(e) => update('name', e.target.value)} /></label>
            <label className={ui.label}>Email *<input className={ui.input} required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} /></label>
            <label className={ui.label}>Temporary password *<input className={ui.input} required minLength="8" maxLength="72" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} /></label>
            <label className={ui.label}>Trade *<select className={ui.select} required value={form.tradeCategory} onChange={(e) => update('tradeCategory', e.target.value)}>{['ELECTRICAL', 'PLUMBING', 'CARPENTRY', 'CLEANING', 'GENERAL'].map((value) => <option key={value}>{value}</option>)}</select></label>
            <label className={ui.label}>Experience (years) *<input className={ui.input} min="0" required type="number" value={form.experienceYears} onChange={(e) => update('experienceYears', e.target.value)} /></label>
            <label className={ui.label}>Shift start *<input className={`${ui.input} [color-scheme:dark]`} required type="time" value={form.shiftStart} onChange={(e) => update('shiftStart', e.target.value)} /></label>
            <label className={ui.label}>Shift end *<input className={`${ui.input} [color-scheme:dark]`} required type="time" value={form.shiftEnd} onChange={(e) => update('shiftEnd', e.target.value)} /></label>
            <label className={ui.label}>Preferred language *<select className={ui.select} required value={form.preferredLanguage} onChange={(e) => update('preferredLanguage', e.target.value)}><option>ENGLISH</option><option>HINDI</option><option>GUJARATI</option></select></label>
          </div>
          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-[#8aacac]">Working days *</legend>
            <div className="mt-2 flex flex-wrap gap-2">{days.map((day) => <label className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-bold transition focus-within:ring-2 focus-within:ring-[#e8c547]/40 ${form.workingDays.includes(day) ? 'border-[#e8c547]/50 bg-[#e8c547]/10 text-[#e8c547]' : 'border-white/10 text-[#6f9494] hover:border-white/20'}`} key={day}><input className="sr-only" type="checkbox" checked={form.workingDays.includes(day)} onChange={() => toggleDay(day)} />{day}</label>)}</div>
          </fieldset>
          {message && <p className={`${ui.notice} mt-4`}>{message}</p>}
          <button className={`${ui.btn} mt-5`} disabled={busy} type="submit">{busy ? 'Creating worker...' : 'Create worker'}</button>
        </form>

        <form className={`${ui.card} p-6`} onSubmit={submitCsv}>
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-sm font-bold text-white">Import workers via CSV</h2><p className="mt-1 text-xs leading-relaxed text-[#4a7070]">Upload a CSV file to bulk-create worker accounts. Each row creates one worker.</p></div>
            <button type="button" className={`${ui.btnGhost} shrink-0 !px-3 !py-2 text-xs`} onClick={downloadTemplate}>⬇ Download template</button>
          </div>
          <div className="mt-4 rounded-xl border border-dashed border-[#e8c547]/25 bg-white/[0.03] p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#4a7070]">Required columns (in order)</p>
            <code className="block text-[11px] leading-5 text-[#8aacac]">name, email, password, tradeCategory, experienceYears,<br />shiftStart, shiftEnd, workingDays, preferredLanguage</code>
          </div>
          <label className={`${ui.label} mt-4`}>Select CSV file *
            <input type="file" accept=".csv,text/csv" required className={ui.file} onChange={(e) => setCsvFile(e.target.files[0] || null)} />
          </label>
          {csvResult && !csvResult.error && (
            <div className={`mt-4 rounded-xl border p-3 text-xs ${csvResult.failed > 0 ? 'border-[#e8c547]/25 bg-[#e8c547]/[0.06] text-[#e8c547]' : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'}`}>
              <p className="font-bold">✅ {csvResult.created} worker{csvResult.created !== 1 ? 's' : ''} created{csvResult.failed > 0 ? `, ⚠️ ${csvResult.failed} failed` : '.'}</p>
              {csvResult.errors?.map((err, i) => <p key={i} className="mt-1 text-[11px]">{err}</p>)}
            </div>
          )}
          {csvResult?.error && <p className="mt-3 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{csvResult.error}</p>}
          <button className={`${ui.btn} mt-4 !py-2.5`} type="submit" disabled={csvBusy || !csvFile}>{csvBusy ? 'Importing...' : 'Import workers'}</button>
        </form>
      </div>

      <section className={`${ui.card} h-fit p-6`}>
        <h2 className="text-sm font-bold text-white">Current workers</h2>
        <p className="mt-1 text-xs text-[#4a7070]">{staff.length} worker profiles</p>
        <div className="mt-4 space-y-3">{staff.map((worker) => <div className="flex items-center gap-3 border-t border-white/[0.06] pt-3" key={worker.id}>
          <div className="grid size-10 place-items-center rounded-full border border-[#e8c547]/30 bg-[#e8c547]/10 text-xs font-extrabold text-[#e8c547]">{worker.initials}</div>
          <div className="min-w-0 flex-1"><strong className="block text-sm text-white">{worker.name}</strong><span className="text-xs text-[#6f9494]">{worker.role}</span></div>
          <span className="text-[11px] text-[#8aacac]">{worker.status}</span>
        </div>)}</div>
      </section>
    </div>
  </Shell>
}
