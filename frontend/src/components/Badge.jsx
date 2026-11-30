const colors = {
  URGENT: 'bg-red-400/10 text-red-300', NORMAL: 'bg-white/[0.06] text-[#8aacac]',
  SUBMITTED: 'bg-[#e8c547]/10 text-[#e8c547]', ASSIGNED: 'bg-sky-400/10 text-sky-300',
  SCHEDULED: 'bg-violet-400/10 text-violet-300', IN_PROGRESS: 'bg-violet-400/10 text-violet-300',
  COMPLETED: 'bg-emerald-400/10 text-emerald-300', NOT_SOLVED: 'bg-orange-400/10 text-orange-300',
  CANCELLED: 'bg-red-400/10 text-red-300',
}

export default function Badge({ children, kind }) {
  return <span className={`inline-flex rounded-md px-2 py-1 text-[9px] font-semibold ${colors[kind] || 'bg-white/[0.06] text-[#8aacac]'}`}>{children}</span>
}
