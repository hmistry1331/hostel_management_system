import { NavLink } from 'react-router-dom'
import Icon from './Icon'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'

export default function Sidebar({ role, open, onClose }) {
  const navigate = useNavigate()
  const logout = useAuthStore((state) => state.logout)
  const { t } = useLanguage()
  const basePath = `/${role}`
  const navItems = role === 'admin'
    ? [[`${basePath}`, t('overview'), 'grid'], [`${basePath}/jobs`, t('jobRequests'), 'clipboard'], [`${basePath}/staff`, t('maintenanceStaff'), 'users']]
    : role === 'system-head'
      ? [[basePath, 'College import', 'grid']]
      : role === 'worker'
      ? [[basePath, t('assignedRequests'), 'clipboard']]
      : [[basePath, t('createRequest'), 'plus']]
  const workspaceLabel = role === 'admin' ? 'Supervisor workspace' : role === 'system-head' ? 'System head' : role === 'worker' ? t('workerWorkspace') : t('studentWorkspace')
  return <><div className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden ${open ? '' : 'hidden'}`} onClick={onClose} /><aside className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-72 flex-col border-r border-white/[0.06] bg-[#0a1a1a] px-3.5 py-6 shadow-2xl lg:static lg:flex lg:w-64 lg:shadow-none`}>
    <div className="flex items-center gap-3 px-3 pb-10"><div className="grid size-9 place-items-center rounded-xl bg-[#e8c547] text-lg font-extrabold text-[#071414] shadow-lg shadow-[#e8c547]/20">S</div><div><strong className="block font-['Plus_Jakarta_Sans'] text-base font-extrabold tracking-tight text-white">Service<span className="text-[#e8c547]">Connect</span></strong><small className="block text-[8px] font-bold tracking-[1.3px] text-[#4a7070]">{workspaceLabel}</small></div></div>
    <div className="px-3 pb-3 text-[10px] font-bold tracking-widest text-[#4a7070]">{t('workspace')}</div>
    <nav className="grid gap-1">{navItems.map(([to, label, icon]) => <NavLink onClick={onClose} className={({ isActive }) => `flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-[13px] transition hover:bg-white/[0.04] hover:text-white ${isActive ? 'bg-[#e8c547]/10 font-semibold text-[#e8c547]' : 'text-[#6f9494]'}`} key={to} to={to}><Icon name={icon} />{label}</NavLink>)}</nav>
    <div className="mt-auto"><NavLink className="mb-2 flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-[13px] text-[#6f9494] transition hover:bg-white/[0.04] hover:text-white" to="/profile"><Icon name="user" />{t('myProfile')}</NavLink><button className="mb-5 flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-[13px] text-[#6f9494] transition hover:bg-red-400/10 hover:text-red-300" onClick={() => { logout(); navigate('/') }}><Icon name="logout" />{t('logout')}</button><div className="flex items-center gap-2.5 border-t border-white/[0.06] px-2 pt-4"><div className="grid size-8 place-items-center rounded-full bg-[#e8c547]/10 text-[9px] font-bold text-[#e8c547]">{role === 'admin' ? 'SV' : role.slice(0, 2).toUpperCase()}</div><div><strong className="block text-xs capitalize text-white">{role === 'admin' ? 'Supervisor' : role === 'system-head' ? 'System head' : role}</strong><small className="text-[10px] text-[#4a7070]">{t('workspace')}</small></div></div></div>
  </aside></>
}
