import { useEffect, useState } from 'react'
import { createStaff, importStaffCsv } from '../api/workers'
import { getApiErrorMessage } from '../api/client'
import Badge from '../components/Badge'
import Icon from '../components/Icon'
import { Shell, PageHeader, ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'

const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const initialForm = {
  name: '', email: '', password: '', tradeCategory: 'GENERAL', experienceYears: 0,
  shiftStart: '09:00', shiftEnd: '17:00', workingDays: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  preferredLanguage: 'ENGLISH',
}

function Modal({ title, text, onClose, children }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
    <section className={`${ui.card} max-h-[92vh] w-full overflow-y-auto rounded-b-none p-5 sm:max-w-xl sm:rounded-b-2xl sm:p-6`} style={{ animation: 'scRise .3s ease both' }} role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="sc-text text-lg font-semibold">{title}</h2>
          {text && <p className="sc-muted mt-1 text-xs leading-relaxed">{text}</p>}
        </div>
        <button type="button" className="sc-iconbtn size-10 shrink-0 text-xl leading-none" aria-label="Close" onClick={onClose}>×</button>
      </div>
      {children}
    </section>
  </div>
}

export default function StaffPage({ staff, onCreated }) {
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [csvOpen, setCsvOpen] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [csvKey, setCsvKey] = useState(0)
  const [csvBusy, setCsvBusy] = useState(false)
  const [csvResult, setCsvResult] = useState(null)
  const [search, setSearch] = useState('')
  const [availability, setAvailability] = useState('All')

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const toggleDay = (day) => update('workingDays', form.workingDays.includes(day)
    ? form.workingDays.filter((item) => item !== day)
    : [...form.workingDays, day])

  const openAdd = () => { setMessage(''); setAddOpen(true) }
  const closeAdd = () => setAddOpen(false)
  const openCsv = () => { setCsvResult(null); setCsvFile(null); setCsvKey((key) => key + 1); setCsvOpen(true) }
  const closeCsv = () => setCsvOpen(false)

  const submit = (event) => {
    event.preventDefault()
    if (!form.workingDays.length) return setMessage('Select at least one working day.')
    setBusy(true)
    setMessage('')
    createStaff({ ...form, available: true, slotDurationMinutes: 60, hasSmartphone: true, managedBySupervisor: false, experienceYears: Number(form.experienceYears), workingDays: form.workingDays.join(',') })
      .then(() => {
        setForm(initialForm)
        setAddOpen(false)
        setNotice('Worker created successfully. Slots were generated from the schedule.')
        onCreated()
      })
      .catch((error) => setMessage(getApiErrorMessage(error)))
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
      setCsvKey((key) => key + 1)
    } catch (error) {
      setCsvResult({ error: getApiErrorMessage(error) })
    } finally {
      setCsvBusy(false)
    }
  }

  const filtered = staff.filter((worker) => {
    const matchesSearch = `${worker.name} ${worker.role}`.toLowerCase().includes(search.toLowerCase())
    const matchesAvailability = availability === 'All' || worker.status === availability
    return matchesSearch && matchesAvailability
  })
  const statusKind = (worker) => worker.status === 'On duty' ? 'COMPLETED' : 'CANCELLED'

  return <Shell>
    <PageHeader crumb="Operations / Staff" title="Maintenance staff" text="Create the worker login and profile together. The worker will receive access using these credentials." />

    <div className="mb-6 flex flex-col gap-3 sm:flex-row">
      <Button type="button" size="lg" onClick={openAdd}><Icon name="plus" size={16} />Add worker</Button>
      <Button type="button" size="lg" variant="outline" onClick={openCsv}>Import workers via CSV</Button>
    </div>

    {notice && <p className={`${ui.notice} mb-4`} role="status">{notice}</p>}

    <section className={`${ui.card} overflow-hidden`}>
      <div className="border-b border-white/[0.06] p-4 sm:p-5">
        <h2 className="sc-text text-[15px] font-semibold">Current workers</h2>
        <p className="sc-subtle mt-1 text-xs">{filtered.length} of {staff.length} worker profiles</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="sc-filter flex items-center gap-2 !py-0 text-[#4a7070] focus-within:border-[#e8c547]/50"><Icon name="search" size={16} /><input className="sc-text h-10 w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-[#4a7070]" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or trade..." aria-label="Search workers" /></div>
          <select className={`${ui.filter} h-10`} aria-label="Filter by availability" value={availability} onChange={(event) => setAvailability(event.target.value)}>
            <option value="All">All availability</option>
            <option value="On duty">On duty</option>
            <option value="Unavailable">Unavailable</option>
          </select>
        </div>
      </div>

      {staff.length === 0 ? <div className="p-10 text-center">
        <p className="sc-subtle text-xs">No workers yet. Add one to get started.</p>
        <Button type="button" className="mt-4" onClick={openAdd}><Icon name="plus" size={16} />Add worker</Button>
      </div> : filtered.length === 0 ? <p className="sc-subtle p-10 text-center text-xs">No workers match these filters.</p> : <>
        <div className="hidden md:block">
          <table className="w-full border-collapse text-left">
            <thead><tr className="bg-white/[0.03] text-[10px] uppercase tracking-wide text-[#4a7070]"><th className="px-5 py-3 font-semibold">Worker</th><th className={ui.th}>Trade</th><th className={ui.th}>Availability</th></tr></thead>
            <tbody>{filtered.map((worker) => <tr className="border-t border-white/[0.06] text-xs text-[#8aacac] transition hover:bg-white/[0.02]" key={worker.id}>
              <td className="px-5 py-3"><div className="flex items-center gap-3">
                <div className="sc-avatar grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold">{worker.initials}</div>
                <strong className="sc-text text-sm font-medium">{worker.name}</strong>
              </div></td>
              <td className={ui.td}>{worker.role}</td>
              <td className={ui.td}><Badge kind={statusKind(worker)}>{worker.status}</Badge></td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="md:hidden">{filtered.map((worker) => <div className="flex items-center gap-3 border-t border-white/[0.06] p-4 first:border-t-0" key={worker.id}>
          <div className="sc-avatar grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold">{worker.initials}</div>
          <div className="min-w-0 flex-1"><strong className="sc-text block truncate text-sm font-medium">{worker.name}</strong><span className="sc-muted text-xs">{worker.role}</span></div>
          <Badge kind={statusKind(worker)}>{worker.status}</Badge>
        </div>)}</div>
      </>}
    </section>

    {addOpen && <Modal title="Add worker" text="The worker will sign in with this email and temporary password." onClose={closeAdd}>
      <form onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="staff-name">Full name *</Label><Input id="staff-name" required autoComplete="off" value={form.name} onChange={(e) => update('name', e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="staff-email">Email *</Label><Input id="staff-email" required type="email" autoComplete="off" value={form.email} onChange={(e) => update('email', e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="staff-password">Temporary password *</Label><Input id="staff-password" required minLength="8" maxLength="72" type="password" autoComplete="new-password" value={form.password} onChange={(e) => update('password', e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="staff-trade">Trade *</Label><select id="staff-trade" className={`${ui.select} !mt-0`} required value={form.tradeCategory} onChange={(e) => update('tradeCategory', e.target.value)}>{['ELECTRICAL', 'PLUMBING', 'CARPENTRY', 'CLEANING', 'GENERAL'].map((value) => <option key={value}>{value}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="staff-exp">Experience (years) *</Label><Input id="staff-exp" min="0" required type="number" value={form.experienceYears} onChange={(e) => update('experienceYears', e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="staff-lang">Preferred language *</Label><select id="staff-lang" className={`${ui.select} !mt-0`} required value={form.preferredLanguage} onChange={(e) => update('preferredLanguage', e.target.value)}><option>ENGLISH</option><option>HINDI</option><option>GUJARATI</option></select></div>
          <div className="space-y-2"><Label htmlFor="staff-start">Shift start *</Label><Input id="staff-start" required type="time" value={form.shiftStart} onChange={(e) => update('shiftStart', e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="staff-end">Shift end *</Label><Input id="staff-end" required type="time" value={form.shiftEnd} onChange={(e) => update('shiftEnd', e.target.value)} /></div>
        </div>

        <fieldset className="mt-5">
          <legend className="sc-label">Working days *</legend>
          <div className="mt-2 flex flex-wrap gap-2">{days.map((day) => <label className={`flex min-h-10 cursor-pointer items-center rounded-lg border px-3.5 text-xs font-bold transition focus-within:ring-2 focus-within:ring-[#e8c547]/40 ${form.workingDays.includes(day) ? 'border-[#e8c547]/50 bg-[#e8c547]/10 text-[#e8c547]' : 'border-white/10 text-[#6f9494] hover:border-white/20'}`} key={day}><input className="sr-only" type="checkbox" checked={form.workingDays.includes(day)} onChange={() => toggleDay(day)} />{day}</label>)}</div>
        </fieldset>

        {message && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{message}</p>}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" onClick={closeAdd}>Cancel</Button>
          <Button type="submit" size="lg" disabled={busy}>{busy ? 'Creating worker...' : 'Create worker'}</Button>
        </div>
      </form>
    </Modal>}

    {csvOpen && <Modal title="Import workers via CSV" text="Upload a CSV file to bulk-create worker accounts. Each row creates one worker." onClose={closeCsv}>
      <form onSubmit={submitCsv}>
        <div className="flex justify-end"><Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>Download template</Button></div>
        <div className={`${ui.inner} mt-3 p-4`}>
          <p className="sc-subtle mb-2 text-[11px] font-semibold uppercase tracking-wide">Required columns (in order)</p>
          <code className="sc-muted block text-xs leading-5">name, email, password, tradeCategory, experienceYears, shiftStart, shiftEnd, workingDays, preferredLanguage</code>
        </div>
        <div className="mt-4">
          <Label htmlFor="staff-csv">Select CSV file *</Label>
          <input id="staff-csv" key={csvKey} type="file" accept=".csv,text/csv" required className={ui.file} onChange={(e) => { setCsvFile(e.target.files[0] || null); setCsvResult(null) }} />
        </div>

        {csvResult && !csvResult.error && <div className={`mt-4 rounded-xl border p-3 text-xs ${csvResult.failed > 0 ? 'border-[#e8c547]/25 bg-[#e8c547]/[0.06] text-[#e8c547]' : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'}`} role="status">
          <p className="font-bold">{csvResult.created} worker{csvResult.created !== 1 ? 's' : ''} created{csvResult.failed > 0 ? `, ${csvResult.failed} failed` : '.'}</p>
          {csvResult.errors?.map((err, i) => <p key={i} className="mt-1 text-[11px]">{err}</p>)}
        </div>}
        {csvResult?.error && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{csvResult.error}</p>}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" onClick={closeCsv}>Close</Button>
          <Button type="submit" size="lg" disabled={csvBusy || !csvFile}>{csvBusy ? 'Importing...' : 'Import workers'}</Button>
        </div>
      </form>
    </Modal>}
  </Shell>
}