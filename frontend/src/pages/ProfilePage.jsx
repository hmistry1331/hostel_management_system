import { useAuthStore } from '../store/authStore'
import { Shell, PageHeader, ui } from '../components/ui'

const roleLabels = { STUDENT: 'Student', WORKER: 'Maintenance staff', ADMIN: 'Supervisor', SYSTEM_HEAD: 'System head' }

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user)
  const fields = [
    ['Full name', user?.name || '—'],
    ['Email', user?.email || 'Email is not included in the login response'],
    ['Role', roleLabels[user?.role] || user?.role || '—'],
    ...(user?.collegeName ? [['College', user.collegeName]] : []),
    ['User ID', user?.userId || '—'],
    ...(user?.workerId ? [['Worker ID', user.workerId]] : []),
  ]

  return <Shell max="max-w-[760px]">
    <PageHeader crumb="Account" title="My profile" text="Your account details and workspace access." />
    <section className={`${ui.card} p-6`}>
      <div className="flex items-center gap-4 border-b border-white/[0.06] pb-5">
        <div className="grid size-16 place-items-center rounded-full border border-[#e8c547]/30 bg-[#e8c547]/10 text-2xl font-extrabold text-[#e8c547]">{user?.name?.slice(0, 1).toUpperCase() || '?'}</div>
        <div>
          <h2 className={`${ui.display} text-3xl leading-none`}>{user?.name || 'User'}</h2>
          <p className="mt-2 inline-block rounded-full bg-[#e8c547]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#e8c547]">{roleLabels[user?.role] || user?.role}</p>
        </div>
      </div>
      <dl className="grid gap-5 pt-5 sm:grid-cols-2">{fields.map(([label, value]) => <div key={label}><dt className="text-[10px] font-bold uppercase tracking-wide text-[#4a7070]">{label}</dt><dd className="mt-1 break-words text-sm text-[#cfe0e0]">{value}</dd></div>)}</dl>
    </section>
  </Shell>
}
