import { useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../api/client'
import { getColleges, importColleges, previewCollegeImport } from '../api/auth'
import Badge from '../components/Badge'
import { PageHeader, Shell, ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'

const csvTemplate = `College Name,Number of Wings,Number of Floors,Number of Rooms,Number of Subwings,Supervisor Email
DAIICT,14,4,20,,
`
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COUNT_KEYS = {
  wings: ['wingCount', 'numberOfWings', 'wingsCount', 'wings'],
  subwings: ['subwingCount', 'numberOfSubwings', 'subwingsCount', 'subwings'],
  floors: ['floorCount', 'numberOfFloors', 'floorsCount', 'floors'],
  rooms: ['roomCount', 'numberOfRooms', 'roomsCount', 'rooms'],
}
const EMAIL_KEYS = ['supervisorEmail', 'supervisor_email', 'authorizedSupervisorEmail', 'supervisor']
const LEVELS = { valid: ['COMPLETED', 'Valid'], warning: ['SUBMITTED', 'Warning'], error: ['URGENT', 'Error'] }

const glyphs = {
  upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  building: <><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" /></>,
}

function Glyph({ name, size = 18, className = '' }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>{glyphs[name]}</svg>
}

/* ---------- small helpers ---------- */
const formatSize = (bytes) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
const isCount = (value, min) => /^\d+$/.test(value) && Number(value) >= min
const countOf = (value) => {
  if (Array.isArray(value)) return value.length
  if (value === null || value === undefined || value === '' || typeof value === 'object') return null
  return Number.isFinite(Number(value)) ? Number(value) : null
}
const readCount = (college, keys) => {
  for (const key of keys) {
    const found = countOf(college[key])
    if (found !== null) return found
  }
  return null
}
const readText = (college, keys) => keys.map((key) => college[key]).find((value) => typeof value === 'string' && value.trim()) || ''
const letters = (count) => count > 0 && count <= 26 ? (count === 1 ? 'A' : `A–${String.fromCharCode(64 + count)}`) : ''
const fetchColleges = () => getColleges().then(({ data }) => (Array.isArray(data) ? data : []))

/* ---------- CSV reading (only for the preview table; the server still does the real validation) ---------- */
function parseCsv(text) {
  const table = []
  const input = text.replace(/^\uFEFF/, '')
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') { cell += '"'; i++ } else quoted = false
      } else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(cell)
      table.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  row.push(cell)
  table.push(row)
  return table.filter((cells) => cells.some((value) => value.trim() !== ''))
}

function parseRows(text) {
  const table = parseCsv(text)
  if (!table.length) return { rows: [], missing: ['College Name', 'Number of Wings', 'Number of Floors', 'Number of Rooms'] }
  const header = table[0].map((value) => value.trim().toLowerCase())
  const idx = {
    name: header.indexOf('college name'),
    wings: header.indexOf('number of wings'),
    floors: header.indexOf('number of floors'),
    rooms: header.indexOf('number of rooms'),
    subwings: header.indexOf('number of subwings'),
    email: header.indexOf('supervisor email'),
  }
  const missing = [['name', 'College Name'], ['wings', 'Number of Wings'], ['floors', 'Number of Floors'], ['rooms', 'Number of Rooms']].filter(([key]) => idx[key] < 0).map(([, label]) => label)
  const rows = table.slice(1).map((cells, i) => {
    const get = (key) => idx[key] >= 0 ? (cells[idx[key]] ?? '').trim() : ''
    return { n: i + 1, name: get('name'), wings: get('wings'), subwings: get('subwings'), floors: get('floors'), rooms: get('rooms'), email: get('email') }
  })
  return { rows, missing }
}

function checkRows(rows, colleges) {
  const known = new Map(colleges.map((college) => [String(college.name || '').trim().toLowerCase(), college]))
  const seen = new Map()
  rows.forEach((row) => { const key = row.name.toLowerCase(); seen.set(key, (seen.get(key) || 0) + 1) })
  const required = [['wings', 'Number of wings'], ['floors', 'Number of floors'], ['rooms', 'Number of rooms']]
  const compared = [['wings', 'Wings'], ['subwings', 'Subwings'], ['floors', 'Floors'], ['rooms', 'Rooms']]

  return rows.map((row) => {
    const errors = []
    const warnings = []
    if (!row.name) errors.push('College name is missing')
    required.forEach(([key, label]) => { if (!isCount(row[key], 1)) errors.push(`${label} must be a whole number above 0`) })
    if (row.subwings !== '' && !isCount(row.subwings, 0)) errors.push('Number of subwings must be a whole number (0 or more)')
    if (row.email && !EMAIL_RE.test(row.email)) errors.push('Supervisor email looks invalid')
    if (row.name && seen.get(row.name.toLowerCase()) > 1) errors.push('College appears more than once in this file')

    const existing = row.name ? known.get(row.name.toLowerCase()) : undefined
    if (existing) {
      compared.forEach(([key, label]) => {
        if (row[key] === '' || !isCount(row[key], 0)) return
        const old = readCount(existing, COUNT_KEYS[key])
        if (old !== null && Number(row[key]) < old) warnings.push(`${label} reduced from ${old} to ${row[key]} — existing locations are kept`)
      })
    } else if (row.name && colleges.length) {
      warnings.push('Not in the registered list — this will create a new college')
    }
    const level = errors.length ? 'error' : warnings.length ? 'warning' : 'valid'
    return { row, level, notes: [...errors, ...warnings] }
  })
}

function CollegeCard({ college, open, onToggle }) {
  const email = readText(college, EMAIL_KEYS)
  const wings = readCount(college, COUNT_KEYS.wings)
  const subwings = readCount(college, COUNT_KEYS.subwings)
  const floors = readCount(college, COUNT_KEYS.floors)
  const rooms = readCount(college, COUNT_KEYS.rooms)
  const tree = [
    wings !== null && { label: 'Wings', value: wings, hint: letters(wings) },
    subwings > 0 && { label: 'Subwings per wing', value: subwings, hint: 'A1, A2…' },
    floors !== null && { label: subwings > 0 ? 'Floors per subwing' : 'Floors per wing', value: floors },
    rooms !== null && { label: 'Rooms per floor', value: rooms },
  ].filter(Boolean)
  const total = wings !== null && floors !== null && rooms !== null ? wings * Math.max(subwings || 0, 1) * floors * rooms : null
  const summary = [wings !== null && `${wings} wings`, subwings > 0 && `${subwings} subwings`, floors !== null && `${floors} floors`, rooms !== null && `${rooms} rooms`].filter(Boolean).join(' · ')

  return <article className={`${ui.card} overflow-hidden`}>
    <button type="button" className="flex min-h-16 w-full items-center gap-3 p-4 text-left" aria-expanded={open} onClick={onToggle}>
      <div className="sc-avatar grid size-10 shrink-0 place-items-center rounded-xl"><Glyph name="building" /></div>
      <div className="min-w-0 flex-1">
        <strong className="sc-text block truncate text-sm font-semibold">{college.name}</strong>
        <span className="sc-subtle block truncate text-xs">{email || 'No supervisor email on file'}</span>
        {summary && <span className="sc-muted mt-1 block text-xs tabular-nums">{summary}</span>}
      </div>
      <Glyph name="chevron" className={`sc-muted transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>

    {open && <div className="border-t border-white/[0.06] p-4 sm:p-5">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="sc-subtle text-[11px] font-semibold uppercase tracking-wide">Authorized supervisor email</dt><dd className="sc-text mt-1 break-all text-sm">{email || 'Not set'}</dd></div>
        {total !== null && <div><dt className="sc-subtle text-[11px] font-semibold uppercase tracking-wide">Approx. total rooms</dt><dd className="sc-text mt-1 text-sm tabular-nums">{total.toLocaleString()}</dd></div>}
      </dl>
      <h3 className="sc-text mb-3 mt-5 text-sm font-semibold">Location hierarchy</h3>
      {tree.length ? <ul className="space-y-2">{tree.map((level, i) => <li key={level.label} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs" style={{ marginLeft: i * 14, background: 'var(--sc-fill-1)', border: '1px solid var(--sc-border)' }}>
        <span className="sc-muted">{level.label}{level.hint && <span className="sc-subtle"> ({level.hint})</span>}</span>
        <strong className="sc-text tabular-nums">{level.value}</strong>
      </li>)}</ul> : <p className="sc-subtle text-xs">Location counts are not included in the colleges list yet.</p>}
    </div>}
  </article>
}

export default function SystemHeadPage() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [rows, setRows] = useState([])
  const [missing, setMissing] = useState([])
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [issues, setIssues] = useState([])
  const [busyAction, setBusyAction] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [colleges, setColleges] = useState([])
  const [collegesState, setCollegesState] = useState('loading')
  const [openId, setOpenId] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchColleges()
      .then((list) => { setColleges(list); setCollegesState('ready') })
      .catch(() => setCollegesState('error'))
  }, [])

  const checked = useMemo(() => checkRows(rows, colleges), [rows, colleges])
  const levelCount = (level) => checked.filter((item) => item.level === level).length

  const resetResult = () => { setPreview(null); setRows([]); setMissing([]); setNotice(''); setError(''); setIssues([]) }
  const clearAll = () => { setFile(null); resetResult() }
  const pick = (picked) => {
    if (!picked) return
    if (!/\.csv$/i.test(picked.name) && picked.type !== 'text/csv') {
      setFile(null)
      resetResult()
      setError('Please choose a .csv file.')
      return
    }
    setFile(picked)
    resetResult()
  }

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([csvTemplate], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'college-hostel-template.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const validate = async () => {
    if (!file || busyAction) return
    setBusyAction('validate')
    resetResult()
    try {
      const parsed = parseRows(await file.text())
      const { data } = await previewCollegeImport(file)
      setRows(parsed.rows)
      setMissing(parsed.missing)
      setPreview(data)
      if (data.valid) setNotice(`${data.rowCount} college row(s) passed validation. Confirm the import to save colleges and any supervisor email roster entries.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setBusyAction(null)
    }
  }

  const save = async () => {
    if (!file || !preview?.valid || busyAction) return
    setBusyAction('import')
    setError('')
    setNotice('')
    try {
      const { data } = await importColleges(file)
      setNotice(`${data.importedCount} college(s) imported or updated. Existing location history is preserved.`)
      setIssues(data.errors || [])
      setFile(null)
      setPreview(null)
      setRows([])
      setMissing([])
      fetchColleges().then(setColleges).catch(() => {})
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setBusyAction(null)
    }
  }

  const fileStatus = busyAction === 'validate' ? ['IN_PROGRESS', 'Validating...']
    : busyAction === 'import' ? ['IN_PROGRESS', 'Importing...']
      : preview ? (preview.valid ? ['COMPLETED', 'Valid'] : ['URGENT', 'Has errors'])
        : ['SUBMITTED', 'Ready to validate']
  const barWidth = busyAction ? '60%' : preview ? '100%' : '0%'
  const barColor = preview && !preview.valid ? 'var(--b-urgent)' : preview ? 'var(--b-completed)' : 'var(--sc-accent)'

  const shownColleges = colleges.filter((college) => String(college.name || '').toLowerCase().includes(search.toLowerCase()))

  return <Shell max="max-w-[1100px]">
    <PageHeader crumb="System administration" title="College configuration" text="Import colleges, hostel locations, and the supervisor email authorized to sign up for each college." />

    <section className={`${ui.card} p-4 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="sc-text text-[15px] font-semibold">Import colleges from CSV</h2>
          <p className="sc-muted mt-1 max-w-2xl text-xs leading-relaxed">Each row configures one college. A supervisor can sign up only with the email listed for their selected college.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>Download CSV template</Button>
      </div>

      <label className={`mt-5 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition focus-within:ring-2 focus-within:ring-[#e8c547]/40 sm:py-10 ${busyAction ? 'pointer-events-none opacity-60' : ''}`}
        style={{ borderColor: dragging ? 'var(--sc-accent)' : 'var(--sc-border-strong)', background: dragging ? 'var(--sc-accent-soft)' : 'var(--sc-fill-1)' }}
        onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); pick(event.dataTransfer.files[0]) }}>
        <input className="sr-only" type="file" accept=".csv,text/csv" onChange={(event) => { pick(event.target.files[0]); event.target.value = '' }} />
        <div className="sc-avatar grid size-12 place-items-center rounded-2xl"><Glyph name="upload" size={22} /></div>
        <p className="sc-text mt-4 text-sm font-semibold">Drag your CSV here to import colleges</p>
        <p className="sc-subtle mt-1 text-xs">or click to browse · .csv files only</p>
        <span className="sc-btn sc-btn-ghost mt-4">Browse File</span>
      </label>

      {file && <div className={`${ui.inner} mt-4 p-4`}>
        <div className="flex items-start gap-3">
          <div className="sc-avatar grid size-10 shrink-0 place-items-center rounded-lg text-[10px] font-bold">CSV</div>
          <div className="min-w-0 flex-1">
            <p className="sc-text truncate text-sm font-medium">{file.name}</p>
            <p className="sc-subtle mt-1 flex flex-wrap items-center gap-2 text-xs"><span className="tabular-nums">{formatSize(file.size)}</span><Badge kind={fileStatus[0]}>{fileStatus[1]}</Badge></p>
          </div>
          <button type="button" className="sc-iconbtn size-10 shrink-0 text-xl leading-none" aria-label="Remove file" disabled={Boolean(busyAction)} onClick={clearAll}>×</button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--sc-fill-2)' }} aria-hidden="true">
          <div className={`h-full rounded-full transition-all duration-500 ${busyAction ? 'animate-pulse' : ''}`} style={{ width: barWidth, background: barColor }} />
        </div>
      </div>}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="button" size="lg" disabled={!file || Boolean(busyAction)} onClick={validate}>{busyAction === 'validate' ? 'Validating...' : 'Validate CSV'}</Button>
      </div>

      <details className={`${ui.inner} mt-5`}>
        <summary className="sc-text cursor-pointer select-none px-4 py-3 text-sm font-semibold">Expected CSV format</summary>
        <div className="space-y-3 px-4 pb-4 text-xs leading-relaxed">
          <div>
            <p className="sc-subtle mb-1.5 text-[11px] font-semibold uppercase tracking-wide">Required columns</p>
            <code className="sc-muted block break-words">College Name, Number of Wings, Number of Floors, Number of Rooms</code>
          </div>
          <div>
            <p className="sc-subtle mb-1.5 text-[11px] font-semibold uppercase tracking-wide">Optional columns</p>
            <code className="sc-muted block break-words">Number of Subwings, Supervisor Email</code>
          </div>
          <p className="sc-muted">A blank or zero subwing count creates no subwing level. Supervisor email must be valid and unique across colleges; a blank value leaves the existing email unchanged. Wings are named A, B, C…; subwings A1, A2…. Floors and rooms are numbered within each parent. Imports add or update counts but never remove locations that may have complaint history.</p>
        </div>
      </details>

      {notice && <p className={`${ui.notice} mt-4`} role="status">{notice}</p>}
      {issues.length > 0 && <div className="mt-4 rounded-xl p-4 text-xs" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }} role="status">
        <p className="font-bold">Some rows were skipped:</p>
        <ul className="mt-2 list-inside list-disc space-y-1">{issues.map((issue, index) => <li key={`${index}-${issue}`}>{issue}</li>)}</ul>
      </div>}
      {error && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{error}</p>}
      {preview?.errors?.length > 0 && <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-xs text-red-300" role="alert">
        <p className="font-bold">The file has errors and was not imported:</p>
        <ul className="mt-2 list-inside list-disc space-y-1">{preview.errors.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
      </div>}
    </section>

    {preview && <section className={`${ui.card} mt-6 overflow-hidden`} aria-label="Validation preview">
      <div className="border-b border-white/[0.06] p-4 sm:p-5">
        <h2 className="sc-text text-[15px] font-semibold">Validation preview</h2>
        <p className="sc-subtle mt-1 text-xs">Review every row before you confirm. Nothing is saved yet.</p>
        {rows.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="sc-muted mr-1 text-xs tabular-nums">{rows.length} row{rows.length === 1 ? '' : 's'}</span>
          <Badge kind="COMPLETED">{levelCount('valid')} valid</Badge>
          <Badge kind="SUBMITTED">{levelCount('warning')} warning{levelCount('warning') === 1 ? '' : 's'}</Badge>
          <Badge kind="URGENT">{levelCount('error')} error{levelCount('error') === 1 ? '' : 's'}</Badge>
        </div>}
        {missing.length > 0 && <p className="mt-3 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">Missing required column(s): {missing.join(', ')}</p>}
      </div>

      {checked.length > 0 && <>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead><tr className="bg-white/[0.03] text-[10px] uppercase tracking-wide text-[#4a7070]"><th className="px-5 py-3 font-semibold">#</th><th className={ui.th}>College</th><th className={ui.th}>Wings</th><th className={ui.th}>Subwings</th><th className={ui.th}>Floors</th><th className={ui.th}>Rooms</th><th className={ui.th}>Supervisor email</th><th className={ui.th}>Check</th></tr></thead>
            <tbody>{checked.map(({ row, level, notes }) => <tr className="border-t border-white/[0.06] align-top text-xs text-[#8aacac]" key={row.n}>
              <td className="px-5 py-3 tabular-nums">{row.n}</td>
              <td className={`${ui.td} sc-text font-medium`}>{row.name || '—'}</td>
              <td className={`${ui.td} tabular-nums`}>{row.wings || '—'}</td>
              <td className={`${ui.td} tabular-nums`}>{row.subwings || '—'}</td>
              <td className={`${ui.td} tabular-nums`}>{row.floors || '—'}</td>
              <td className={`${ui.td} tabular-nums`}>{row.rooms || '—'}</td>
              <td className={`${ui.td} break-all`}>{row.email || '—'}</td>
              <td className={ui.td}><Badge kind={LEVELS[level][0]}>{LEVELS[level][1]}</Badge>{notes.map((note) => <p className="sc-muted mt-1.5 max-w-xs text-[11px] leading-snug" key={note}>{note}</p>)}</td>
            </tr>)}</tbody>
          </table>
        </div>

        <div className="md:hidden">{checked.map(({ row, level, notes }) => <article className="border-t border-white/[0.06] p-4 first:border-t-0" key={row.n}>
          <div className="flex items-start justify-between gap-3">
            <strong className="sc-text min-w-0 break-words text-sm">{row.n}. {row.name || '—'}</strong>
            <Badge kind={LEVELS[level][0]}>{LEVELS[level][1]}</Badge>
          </div>
          <dl className="sc-muted mt-3 grid grid-cols-4 gap-2 text-xs tabular-nums">
            {[['Wings', row.wings], ['Sub', row.subwings], ['Floors', row.floors], ['Rooms', row.rooms]].map(([label, value]) => <div key={label}><dt className="sc-subtle text-[10px] uppercase tracking-wide">{label}</dt><dd className="mt-0.5">{value || '—'}</dd></div>)}
          </dl>
          <p className="sc-muted mt-2 break-all text-xs">{row.email || 'No supervisor email'}</p>
          {notes.map((note) => <p className="sc-muted mt-1.5 text-[11px] leading-snug" key={note}>• {note}</p>)}
        </article>)}</div>
      </>}

      <div className="flex flex-col-reverse gap-2 border-t border-white/[0.06] p-4 sm:flex-row sm:justify-end sm:p-5">
        <Button type="button" variant="outline" size="lg" disabled={Boolean(busyAction)} onClick={clearAll}>Cancel / Clear</Button>
        {preview.valid && <Button type="button" size="lg" disabled={Boolean(busyAction)} onClick={save}>{busyAction === 'import' ? 'Importing...' : `Confirm import${preview.rowCount ? ` (${preview.rowCount})` : ''}`}</Button>}
      </div>
    </section>}

    <section className="mt-8" aria-label="Registered colleges">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="sc-text text-[15px] font-semibold">Registered colleges</h2>
          <p className="sc-subtle mt-0.5 text-xs">{collegesState === 'ready' ? `${colleges.length} college${colleges.length === 1 ? '' : 's'} configured` : 'Colleges that students and supervisors can choose at sign-up.'}</p>
        </div>
        {colleges.length > 5 && <div className="w-full sm:w-64">
          <Label htmlFor="college-search" className="sr-only">Search colleges</Label>
          <Input id="college-search" type="search" placeholder="Search colleges..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>}
      </div>

      {collegesState === 'loading' && <p className={`${ui.card} sc-subtle p-6 text-center text-sm`}>Loading colleges...</p>}
      {collegesState === 'error' && <p className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-xs text-red-300" role="alert">The colleges list could not be loaded.</p>}
      {collegesState === 'ready' && colleges.length === 0 && <p className={`${ui.card} sc-subtle p-6 text-center text-sm`}>No colleges yet. Import a CSV above to add your first college.</p>}
      {collegesState === 'ready' && colleges.length > 0 && shownColleges.length === 0 && <p className={`${ui.card} sc-subtle p-6 text-center text-sm`}>No colleges match your search.</p>}
      <div className="grid gap-3">{shownColleges.map((college) => <CollegeCard key={college.id ?? college.name} college={college} open={openId === (college.id ?? college.name)} onToggle={() => setOpenId((current) => current === (college.id ?? college.name) ? null : (college.id ?? college.name))} />)}</div>
    </section>
  </Shell>
}