import { useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'

const roleLabels = { admin: 'Supervisor', 'system-head': 'System head', worker: 'Worker', student: 'Student' }

const linkClass = ({ isActive }) =>
  `sc-navitem flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] ${isActive ? 'sc-navitem-active' : ''}`

export default function Sidebar({ role, open, onClose }) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const { t } = useLanguage()
  const basePath = `/${role}`
  const roleLabel = roleLabels[role] || ''
  const navItems = role === 'admin'
    ? [[basePath, t('overview'), 'grid'], [`${basePath}/jobs`, t('jobRequests'), 'clipboard'], [`${basePath}/staff`, t('maintenanceStaff'), 'users']]
    : role === 'system-head'
      ? [[basePath, 'College import', 'grid']]
      : role === 'worker'
        ? [[basePath, t('assignedRequests'), 'clipboard']]
        : [[basePath, t('createRequest'), 'plus']]
  const workspaceLabel = role === 'admin' ? 'Supervisor workspace' : role === 'system-head' ? 'System head' : role === 'worker' ? t('workerWorkspace') : t('studentWorkspace')

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return <>
    <div className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden ${open ? '' : 'hidden'}`} onClick={onClose} aria-hidden="true" />
    <aside className={`sc-sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col px-3.5 py-5 transition-[transform,visibility] duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 lg:self-start lg:visible ${open ? 'translate-x-0' : '-translate-x-full invisible'}`}>
      <div className="flex items-center gap-3 px-3 pb-8">
        <div className="grid size-9 place-items-center rounded-xl" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" />
            <path d="m4 7 8 4.5L20 7M12 11.5v10" />
          </svg>
        </div>
        <div>
          <strong className="sc-text block text-base font-bold tracking-tight">Service<span style={{ color: 'var(--sc-accent-text)' }}>Connect</span></strong>
          <small className="sc-subtle block text-[9px] font-semibold uppercase tracking-[1.2px]">{workspaceLabel}</small>
        </div>
      </div>

      <div className="sc-subtle px-3 pb-3 text-[10px] font-semibold uppercase tracking-widest">{t('workspace')}</div>
      <nav className="grid gap-1">
        {navItems.map(([to, label, icon]) => <NavLink end key={to} to={to} onClick={onClose} className={linkClass}><Icon name={icon} />{label}</NavLink>)}
      </nav>

      <div className="mt-auto">
        <NavLink className={linkClass} to="/profile" onClick={onClose}><Icon name="user" />{t('myProfile')}</NavLink>
        <button type="button" className="sc-navitem sc-navitem-danger mb-4 mt-1 flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px]" onClick={() => { logout(); navigate('/') }}><Icon name="logout" />{t('logout')}</button>
        <div className="flex items-center gap-2.5 px-2 pt-4" style={{ borderTop: '1px solid var(--sc-border)' }}>
          <div className="sc-avatar grid size-9 place-items-center rounded-full text-xs font-bold">{user?.name?.slice(0, 1).toUpperCase() || roleLabel.slice(0, 1) || '?'}</div>
          <div className="min-w-0">
            <strong className="sc-text block truncate text-xs">{user?.name || roleLabel}</strong>
            <small className="sc-subtle text-[10px]">{roleLabel}</small>
          </div>
        </div>
      </div>
    </aside>
  </>
}