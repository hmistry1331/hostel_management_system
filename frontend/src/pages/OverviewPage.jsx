import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import { Shell, PageHeader, ui } from '../components/ui'

const CLOSED = ['COMPLETED', 'CANCELLED']
const OPEN = ['SUBMITTED', 'ASSIGNED', 'SCHEDULED', 'IN_PROGRESS', 'NOT_SOLVED']
const ACTIVE = ['ASSIGNED', 'SCHEDULED', 'IN_PROGRESS']
const viewAll = 'inline-flex shrink-0 items-center gap-1 py-1 text-xs font-semibold text-[#e8c547] hover:text-[#d4b33e]'

const timeRange = (job) => job.scheduledStartTime
  ? `${job.scheduledStartTime.slice(0, 5)}${job.scheduledEndTime ? `–${job.scheduledEndTime.slice(0, 5)}` : ''}`
  : '—'

function Section({ title, text, action, className = '', children }) {
  return <section className={`${ui.card} min-w-0 ${className}`}>
    <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
      <div>
        <h2 className="sc-text text-[15px] font-semibold">{title}</h2>
        {text && <p className="sc-subtle mt-1 text-xs">{text}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
}

function Empty({ children }) {
  return <p className="sc-subtle border-t border-white/[0.06] px-4 py-6 text-center text-xs sm:px-5">{children}</p>
}

function StatCard({ icon, label, value, note, highlight }) {
  return <div className={`${ui.card} flex items-start gap-3 p-4 sm:p-5`} style={highlight ? { borderColor: 'var(--sc-accent-line)' } : undefined}>
    <div className="sc-avatar grid size-10 shrink-0 place-items-center rounded-xl"><Icon name={icon} /></div>
    <div className="min-w-0">
      <p className="sc-muted mb-1 truncate text-xs">{label}</p>
      <strong className={`${ui.display} block text-3xl leading-none tabular-nums sm:text-4xl`} style={highlight ? { color: 'var(--sc-accent-text)' } : undefined}>{value}</strong>
      <small className="sc-subtle mt-1.5 block text-[11px]">{note}</small>
    </div>
  </div>
}

export default function OverviewPage({ jobs, staff }) {
  const [today] = useState(() => new Date().toLocaleDateString('en-CA'))

  const open = jobs.filter((job) => OPEN.includes(job.status)).length
  const inProgress = jobs.filter((job) => job.status === 'IN_PROGRESS').length
  const completed = jobs.filter((job) => job.status === 'COMPLETED').length
  const onDuty = staff.filter((person) => person.status === 'On duty').length
  const urgentJobs = jobs.filter((job) => job.urgency === 'URGENT' && !CLOSED.includes(job.status))
  const todaysJobs = jobs
    .filter((job) => job.scheduledSlotDate === today && job.status !== 'CANCELLED')
    .sort((a, b) => String(a.scheduledStartTime).localeCompare(String(b.scheduledStartTime)))
  const recent = [...jobs].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5)
  const activeCount = (person) => jobs.filter((job) => String(job.workerId) === String(person.id) && ACTIVE.includes(job.status)).length

  return <Shell max="max-w-[1440px]">
    <PageHeader crumb="Supervisor workspace" title="Operations overview" text="Monitor requests, workers, and hostel maintenance activity." />

    <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <StatCard icon="clipboard" label="Open requests" value={open} note={urgentJobs.length ? `${urgentJobs.length} urgent` : 'Active'} highlight />
      <StatCard icon="clock" label="In progress" value={inProgress} note="Being worked on" />
      <StatCard icon="chart" label="Completed" value={completed} note="Resolved" />
      <StatCard icon="users" label="Staff on duty" value={onDuty} note="Available now" />
    </section>

    <div className="mb-6 grid gap-4 xl:grid-cols-2">
      <Section title="Today’s schedule" text={`${todaysJobs.length} visit${todaysJobs.length === 1 ? '' : 's'} planned for today.`} action={<Link className={viewAll} to="/admin/jobs">View all <Icon name="arrow" size={15} /></Link>}>
        {todaysJobs.length ? todaysJobs.slice(0, 6).map((job) => <div className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-3 sm:px-5" key={job.id}>
          <span className="sc-avatar w-[88px] shrink-0 rounded-lg py-1.5 text-center text-[11px] font-bold tabular-nums">{timeRange(job)}</span>
          <div className="min-w-0 flex-1">
            <strong className="sc-text block truncate text-xs">{job.title}</strong>
            <small className="sc-subtle block truncate text-[11px]">{job.location} · {job.staff}</small>
          </div>
          <Badge kind={job.status}>{job.status}</Badge>
        </div>) : <Empty>No visits scheduled for today.</Empty>}
      </Section>

      <Section title="Urgent open requests" text="Items needing supervisor attention.">
        {urgentJobs.length ? urgentJobs.slice(0, 5).map((job) => <div className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-3 sm:px-5" key={job.id}>
          <div className="min-w-0 flex-1">
            <strong className="sc-text block truncate text-xs">{job.title}</strong>
            <small className="sc-subtle block truncate text-[11px]">{job.location} · {job.category}</small>
          </div>
          <Badge kind={job.status}>{job.status}</Badge>
        </div>) : <Empty>No urgent open requests.</Empty>}
      </Section>
    </div>

    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(290px,.8fr)]">
      <Section title="Recent job requests" text="Track and manage the latest maintenance requests." action={<Link className={viewAll} to="/admin/jobs">View all <Icon name="arrow" size={15} /></Link>}>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead><tr className="bg-white/[0.03] text-[10px] uppercase tracking-wide text-[#4a7070]"><th className="px-5 py-2.5 font-semibold">Request</th><th className={ui.th}>Location</th><th className={ui.th}>Urgency</th><th className={ui.th}>Status</th></tr></thead>
            <tbody>{recent.map((job) => <tr className="border-t border-white/[0.06] text-xs text-[#8aacac]" key={job.id}>
              <td className="px-5 py-3"><strong className="sc-text mb-1 block text-xs">{job.title}</strong><small className="sc-subtle text-[11px]">{job.id} · {job.category}</small></td>
              <td className={ui.td}>{job.location}</td>
              <td className={ui.td}><Badge kind={job.urgency}>{job.urgency}</Badge></td>
              <td className={ui.td}><Badge kind={job.status}>{job.status}</Badge></td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="md:hidden">
          {recent.map((job) => <div className="border-t border-white/[0.06] px-4 py-3" key={job.id}>
            <strong className="sc-text block text-xs">{job.title}</strong>
            <small className="sc-subtle mt-1 block text-[11px]">{job.location} · {job.category}</small>
            <div className="mt-2 flex flex-wrap gap-2"><Badge kind={job.urgency}>{job.urgency}</Badge><Badge kind={job.status}>{job.status}</Badge></div>
          </div>)}
        </div>
        {recent.length === 0 && <Empty>No requests yet.</Empty>}
      </Section>

      <Section title="Staff on duty" text="Today’s maintenance team." action={<Link className={viewAll} to="/admin/staff">Manage <Icon name="arrow" size={15} /></Link>}>
        {staff.length ? staff.slice(0, 6).map((person) => <div className="flex items-center gap-3 border-t border-white/[0.06] px-4 py-3 sm:px-5" key={person.id}>
          <div className="sc-avatar grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold">{person.initials}</div>
          <div className="min-w-0 flex-1">
            <strong className="sc-text block truncate text-xs">{person.name}</strong>
            <small className="sc-subtle text-[11px]">{person.role} · {activeCount(person)} active jobs</small>
          </div>
          <span className={`inline-flex shrink-0 items-center text-[11px] ${person.status === 'On duty' ? 'text-emerald-300' : 'sc-subtle'}`}>
            <i className={`mr-1.5 inline-block size-1.5 rounded-full ${person.status === 'On duty' ? 'bg-emerald-400' : 'bg-slate-400'}`} />{person.status}
          </span>
        </div>) : <Empty>No staff added yet.</Empty>}
      </Section>
    </div>
  </Shell>
}