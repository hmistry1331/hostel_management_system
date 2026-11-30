const input = 'mt-1.5 block h-9 w-full rounded-xl border border-white/10 bg-[#0d1a1a] px-3 text-xs font-normal text-white outline-none transition placeholder:text-[#4a7070] focus:border-[#e8c547]/50'
const label = 'mb-4 block text-[11px] font-semibold text-[#8aacac]'

export default function CreateJobModal({ onClose }) {
  return <div className="fixed inset-0 z-20 grid place-items-center bg-black/60 p-5 backdrop-blur-sm" onClick={onClose}>
    <div className="w-full max-w-[480px] rounded-2xl border border-white/10 bg-[#071414] p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
      <div className="mb-5 flex justify-between">
        <div>
          <h2 className="font-['Plus_Jakarta_Sans'] text-[17px] font-bold text-white">Create job request</h2>
          <p className="mt-1 text-[11px] text-[#4a7070]">Add a maintenance request for a hostel resident.</p>
        </div>
        <button className="text-2xl leading-5 text-[#6f9494] hover:text-white" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <label className={label}>Issue title *<input required className={input} placeholder="e.g. Broken corridor light" /></label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={label}>Location *<input required className={input} placeholder="Block and room" /></label>
        <label className={label}>Category *<select required className={`${input} px-2`}><option>Electrical</option><option>Plumbing</option><option>Carpentry</option><option>Maintenance</option></select></label>
      </div>
      <label className="block text-[11px] font-semibold text-[#8aacac]">Urgent req *<select required className={`${input} px-2`}><option value="NORMAL">No</option><option value="URGENT">Yes</option></select></label>
      <div className="mt-6 flex justify-end gap-2">
        <button className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-[#8aacac] transition hover:bg-white/[0.04] hover:text-white" onClick={onClose}>Cancel</button>
        <button className="rounded-xl bg-[#e8c547] px-4 py-2.5 text-xs font-bold text-[#071414] shadow-md shadow-[#e8c547]/20 transition hover:brightness-110" onClick={onClose}>Create request</button>
      </div>
    </div>
  </div>
}
