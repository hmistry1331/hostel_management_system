import { useState } from 'react'
import { getApiErrorMessage } from '../api/client'
import { importColleges, previewCollegeImport } from '../api/auth'
import { PageHeader, Shell, ui } from '../components/ui'

const csvTemplate = `College Name,Number of Wings,Number of Floors,Number of Rooms,Number of Subwings,Supervisor Email
DAIICT,14,4,20,,
`

export default function SystemHeadPage() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([csvTemplate], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'college-hostel-template.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const validate = async (event) => {
    event.preventDefault()
    if (!file) return
    setBusy(true)
    setMessage('')
    setPreview(null)
    try {
      const { data } = await previewCollegeImport(file)
      setPreview(data)
      if (data.valid) setMessage(`${data.rowCount} college row(s) passed validation. Confirm the import to save colleges and any supervisor email roster entries.`)
    } catch (error) {
      setMessage(getApiErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!file || !preview?.valid) return
    setBusy(true)
    setMessage('')
    try {
      const { data } = await importColleges(file)
      setPreview(data)
      setMessage(`${data.importedCount} college(s) imported or updated. Existing location history is preserved.`)
      setFile(null)
    } catch (error) {
      setMessage(getApiErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return <Shell max="max-w-[1000px]">
    <PageHeader crumb="System administration" title="College configuration" text="Import colleges, hostel locations, and the supervisor email authorized to sign up for each college." />
    <section className={`${ui.card} p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white">Import colleges from CSV</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6f9494]">Each row configures one college. Wing, floor, and room counts apply to each parent. A blank or zero subwing count creates no subwing level. A supervisor can sign up only with the email listed for their selected college.</p>
        </div>
        <button type="button" className={ui.btnGhost} onClick={downloadTemplate}>Download CSV template</button>
      </div>
      <div className={`${ui.inner} mt-5 overflow-x-auto p-4`}>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">Required columns first; optional columns follow</p>
        <code className="whitespace-nowrap text-xs text-[#cfe0e0]">College Name, Number of Wings, Number of Floors, Number of Rooms, Number of Subwings, Supervisor Email</code>
        <p className="mt-2 text-xs leading-relaxed text-[#6f9494]"><code>Number of Subwings</code> and <code>Supervisor Email</code> are optional. If provided, supervisor email must be valid and unique across colleges; a blank value leaves the existing supervisor email unchanged. Wings are named A, B, C…; subwings are named A1, A2… Floors and rooms are numbered within each parent. Imports add or update counts but never remove locations that may have complaint history.</p>
      </div>
      <form className="mt-5" onSubmit={validate}>
        <label className={ui.label}>CSV file *
          <input className={ui.file} type="file" accept=".csv,text/csv" required onChange={(event) => { setFile(event.target.files?.[0] || null); setPreview(null); setMessage('') }} />
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className={ui.btn} type="submit" disabled={!file || busy}>{busy ? 'Validating...' : 'Validate CSV'}</button>
          {preview?.valid && <button className={ui.btnGreen} type="button" disabled={busy} onClick={save}>{busy ? 'Importing...' : `Import ${preview.rowCount} college(s)`}</button>}
        </div>
      </form>
      {message && <p className={`${ui.notice} mt-4`} role="status">{message}</p>}
      {preview?.errors?.length > 0 && <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/[0.06] p-4 text-xs text-red-300" role="alert">
        <p className="font-bold">The file has errors and was not imported:</p>
        <ul className="mt-2 list-inside list-disc space-y-1">{preview.errors.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}</ul>
      </div>}
    </section>
  </Shell>
}
