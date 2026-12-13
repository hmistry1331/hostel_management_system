import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { useTheme } from '../store/themeStore'

const roleLabels = { admin: 'Supervisor', 'system-head': 'System head', worker: 'Worker', student: 'Student' }

export default function Navbar({ role, onMenu }) {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const roleLabel = roleLabels[role] || ''
  const path = location.pathname
  const title = path === '/profile' ? t('myProfile')
    : role === 'system-head' ? 'College configuration'
      : path.includes('/jobs') ? t('jobRequests')
        : path.includes('/staff') ? t('maintenanceStaff')
          : role === 'worker' ? t('availableRequests')
            : role === 'student' ? t('createRequest')
              : t('overview')

  return <header className="sc-navbar sticky top-0 z-[5] flex h-16 items-center justify-between gap-3 px-4 sm:px-8">
    <div className="flex min-w-0 items-center gap-3 text-xs">
      <button type="button" className="sc-iconbtn size-10 shrink-0 lg:hidden" aria-label="Open menu" onClick={onMenu}><Icon name="menu" /></button>
      <span className="sc-subtle hidden sm:inline">{roleLabel}</span>
      <b className="sc-subtle hidden font-normal sm:inline">/</b>
      <strong className="sc-text truncate text-sm font-semibold">{title}</strong>
    </div>

    <div className="flex items-center gap-2 sm:gap-3">
      <label className="sr-only" htmlFor="language-select">{t('language')}</label>
      <select id="language-select" className="sc-chip" value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">{t('english')}</option>
        <option value="gu">{t('gujarati')}</option>
      </select>
      <button type="button" className="sc-iconbtn size-10 text-sm sm:size-9" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button>
      <button type="button" className="sc-iconbtn relative size-10 sm:size-9" aria-label={t('notifications')}>
        <Icon name="bell" />
        <i className="absolute right-2 top-2 size-1.5 rounded-full bg-red-400" />
      </button>
      <button type="button" className="flex items-center gap-2 text-left" onClick={() => navigate('/profile')}>
        <div className="sc-avatar grid size-9 place-items-center rounded-full text-xs font-bold">{user?.name?.slice(0, 1).toUpperCase() || roleLabel.slice(0, 1) || '?'}</div>
        <span className="hidden sm:block">
          <span className="sc-text block text-xs font-medium leading-tight">{user?.name || roleLabel}</span>
          <span className="sc-subtle block text-[10px] leading-tight">{roleLabel}</span>
        </span>
      </button>
      <button type="button" className="sc-chip sc-chip-danger hidden sm:block" onClick={() => { logout(); navigate('/') }}>{t('logout')}</button>
    </div>
  </header>
}