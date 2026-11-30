/* Shared design tokens for the ServiceConnect dark-teal / gold theme (matches Home.jsx) */

export function FontImport() {
  return <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700;800&family=Cormorant+Garamond:wght@600;700&display=swap');
@keyframes scSpin { to { transform: rotate(360deg) } }
@keyframes scRise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important } }`}</style>
}

export const ui = {
  display: "font-['Cormorant_Garamond'] font-bold tracking-tight text-white",
  card: 'rounded-2xl border border-white/[0.07] bg-[#0d1a1a]/90',
  inner: 'rounded-xl border border-white/[0.07] bg-white/[0.03]',
  label: 'block text-xs font-semibold text-[#8aacac]',
  input: 'mt-2 block h-11 w-full rounded-xl border border-white/10 bg-[#0d1a1a] px-3.5 text-sm text-white outline-none transition placeholder:text-[#4a7070] focus:border-[#e8c547]/50 focus:ring-2 focus:ring-[#e8c547]/40',
  select: 'mt-2 block h-11 w-full rounded-xl border border-white/10 bg-[#0d1a1a] px-3 text-sm text-white outline-none transition focus:border-[#e8c547]/50 focus:ring-2 focus:ring-[#e8c547]/40 [&>option]:bg-[#0d1a1a]',
  filter: 'rounded-xl border border-white/10 bg-[#0d1a1a] px-3 py-2.5 text-xs text-[#8aacac] outline-none focus:border-[#e8c547]/50 [&>option]:bg-[#0d1a1a]',
  textarea: 'mt-2 block min-h-24 w-full rounded-xl border border-white/10 bg-[#0d1a1a] p-3.5 text-sm text-white outline-none transition placeholder:text-[#4a7070] focus:border-[#e8c547]/50 focus:ring-2 focus:ring-[#e8c547]/40',
  file: 'mt-2 block w-full text-sm text-[#6f9494] file:mr-3 file:rounded-lg file:border-0 file:bg-[#e8c547]/10 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#e8c547] hover:file:bg-[#e8c547]/20',
  btn: 'rounded-xl bg-[#e8c547] px-5 py-3 text-sm font-extrabold text-[#0d1a1a] transition hover:bg-[#d4b33e] disabled:cursor-not-allowed disabled:opacity-50',
  btnGhost: 'rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-[#8aacac] transition hover:border-[#e8c547]/35 hover:text-white disabled:opacity-50',
  btnGreen: 'rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-[#04130d] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50',
  btnOrange: 'rounded-xl border border-orange-400/30 px-4 py-2.5 text-sm font-semibold text-orange-300 transition hover:bg-orange-400/10 disabled:opacity-50',
  th: 'px-3 py-3 font-semibold',
  td: 'px-3 py-3',
  notice: 'rounded-xl border border-white/[0.07] bg-white/[0.04] p-3 text-sm text-[#8aacac]',
}

export function Shell({ max = 'max-w-[1100px]', children }) {
  return <div className="min-h-full bg-[#020b0b] font-['DM_Sans'] text-white">
    <FontImport />
    <div className={`mx-auto ${max} px-4 py-8 sm:px-10 sm:py-10`}>{children}</div>
  </div>
}

export function PageHeader({ crumb, title, text }) {
  return <header className="mb-8">
    <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#e8c547]">{crumb}</p>
    <h1 className={`${ui.display} text-[clamp(30px,4vw,44px)] leading-[1.05]`}>{title}</h1>
    {text && <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5a8080]">{text}</p>}
  </header>
}
