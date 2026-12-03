import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import { Shell, PageHeader, ui } from '../components/ui'

export default function OverviewPage({ jobs, staff }) {
  const openRequests = jobs.filter((job) => !['COMPLETED', 'CANCELLED'].includes(job.status)).length
  const completed = jobs.filter((job) => job.status === 'COMPLETED').length
  const onDuty = staff.filter((person) => person.status === 'On duty').length
  const urgent = jobs.filter((job) => job.urgency === 'URGENT' && !['COMPLETED', 'CANCELLED'].includes(job.status)).slice(0, 3)
  const stats = [['clipboard', 'Open requests', openRequests, 'Active'], ['chart', 'Completed', completed, 'Resolved'], ['users', 'Staff on duty', onDuty, 'Available now']]

  return <Shell max="max-w-[1440px]">
    <PageHeader crumb="Supervisor workspace" title="Operations overview" text="Monitor requests, workers, and hostel maintenance activity." />

    <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
      {stats.map(([icon, label, value, trend]) => <div className={`${ui.card} flex items-start gap-3.5 p-4 sm:p-5`} key={label}>
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8c547]/10 text-[#e8c547]"><Icon name={icon} /></div>
        <div>
          <p className="mb-1 text-[11px] text-[#6f9494]">{label}</p>
          <strong className={`${ui.display} block text-4xl leading-none`}>{value}</strong>
          <small className="mt-1.5 block text-[10px] text-[#4a7070]">{trend}</small>
        </div>
      </div>)}
    </section>

    <div className="mb-6 grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(290px,.8fr)]">
      <section className={`${ui.card} min-w-0 overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 p-5">
          <div><h2 className="text-sm font-bold text-white">Recent job requests</h2><p className="mt-1 text-[11px] text-[#4a7070]">Track and manage the latest maintenance requests.</p></div>
          <Link className="flex items-center gap-1 text-[11px] font-bold text-[#e8c547] hover:text-[#d4b33e]" to="/admin/jobs">View all <Icon name="arrow" size={15} /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead><tr className="bg-white/[0.03] text-[10px] uppercase tracking-wide text-[#4a7070]"><th className="px-5 py-2.5 font-semibold">Request</th><th className={ui.th}>Location</th><th className={ui.th}>Urgency</th><th className={ui.th}>Status</th></tr></thead>
            <tbody>{jobs.slice(0, 5).map((job) => <tr className="border-t border-white/[0.06] text-[11px] text-[#8aacac]" key={job.id}>
              <td className="px-5 py-3"><strong className="mb-1 block text-xs text-white">{job.title}</strong><small className="text-[10px] text-[#4a7070]">{job.id} · {job.category}</small></td>
              <td className={ui.td}>{job.location}</td>
              <td className={ui.td}><Badge kind={job.urgency}>{job.urgency === 'URGENT' ? 'Yes' : 'No'}</Badge></td>
              <td className={ui.td}><Badge kind={job.status}>{job.status}</Badge></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className={ui.card}>
        <div className="p-5"><h2 className="text-sm font-bold text-white">Staff on duty</h2><p className="mt-1 text-[11px] text-[#4a7070]">Today&apos;s maintenance team.</p></div>
        <div className="px-5 pb-2">{staff.map((person) => <div className="flex items-center gap-3 border-t border-white/[0.06] py-3" key={person.name}>
          <div className="grid size-9 place-items-center rounded-full border border-[#e8c547]/30 bg-[#e8c547]/10 text-[11px] font-extrabold text-[#e8c547]">{person.initials}</div>
          <div className="min-w-0 flex-1"><strong className="block text-xs text-white">{person.name}</strong><small className="text-[10px] text-[#4a7070]">{person.role} · {person.jobs} active jobs</small></div>
          <span className="text-[10px] text-emerald-300"><i className="mr-1 inline-block size-1.5 rounded-full bg-emerald-400" />{person.status}</span>
        </div>)}</div>
      </section>
    </div>

    <section className={`${ui.card} p-5`}>
      <h2 className="text-sm font-bold text-white">Urgent open requests</h2>
      <p className="mt-1 text-[11px] text-[#4a7070]">Items needing supervisor attention.</p>
      <div className="mt-5 grid gap-1">{urgent.length ? urgent.map((job) => <div className="flex items-center gap-3 border-t border-white/[0.06] py-3" key={job.id}>
        <span className="w-16 text-[11px] font-bold text-red-300">{job.urgency === 'URGENT' ? 'Yes' : 'No'}</span>
        <div className="min-w-0 flex-1"><strong className="block text-xs text-white">{job.title}</strong><small className="text-[10px] text-[#4a7070]">{job.location} · {job.category}</small></div>
        <Badge kind={job.status}>{job.status}</Badge>
      </div>) : <p className="border-t border-white/[0.06] pt-3 text-xs text-[#4a7070]">No urgent open requests.</p>}</div>
    </section>
  </Shell>
}
