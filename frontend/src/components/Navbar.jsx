import { useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { useTheme } from '../store/themeStore'

export default function Navbar({ role, onMenu }) {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const roleLabel = role === 'admin' ? 'Supervisor' : role === 'system-head' ? 'System head' : role
  const title = role === 'system-head' ? 'College configuration' : location.pathname.includes('/jobs') ? t('jobRequests') : role === 'worker' ? t('availableRequests') : role === 'student' ? t('createRequest') : t('overview')
  return <header className="flex h-[78px] items-center justify-between border-b border-white/[0.06] bg-[#071414]/90 px-5 backdrop-blur sm:px-10"><div className="flex items-center gap-3 text-xs"><button className="text-[#6f9494] hover:text-white lg:hidden" aria-label="Open menu" onClick={onMenu}><Icon name="menu" /></button><span className="capitalize text-[#4a7070]">{roleLabel}</span><b className="font-normal text-[#4a7070]">/</b><strong className="text-white">{title}</strong></div><div className="flex items-center gap-2 sm:gap-3"><label className="sr-only" htmlFor="language-select">{t('language')}</label><select id="language-select" className="rounded-xl border border-white/10 bg-[#0d1a1a] px-2 py-1.5 text-[11px] font-semibold text-[#8aacac] outline-none focus:border-[#e8c547]/50" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="en">{t('english')}</option><option value="gu">{t('gujarati')}</option></select><button className="grid size-9 place-items-center rounded-xl border border-white/10 text-sm text-[#8aacac] transition hover:border-[#e8c547]/50 hover:text-[#e8c547]" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button><button className="relative text-[#8aacac] transition hover:text-white" aria-label={t('notifications')}><Icon name="bell" /><i className="absolute right-0 top-0 size-1.5 rounded-full border border-[#071414] bg-red-400" /></button><button className="flex items-center gap-2 text-left" onClick={() => navigate('/profile')}><div className="grid size-9 place-items-center rounded-full bg-[#e8c547]/10 text-[10px] font-bold text-[#e8c547]">{user?.name?.slice(0, 1).toUpperCase() || role.slice(0, 2).toUpperCase()}</div><span className="hidden text-xs font-medium text-white sm:block">{user?.name || roleLabel}</span></button><button className="rounded-xl border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#8aacac] transition hover:border-red-400/30 hover:text-red-300" onClick={() => { logout(); navigate('/') }}>{t('logout')}</button></div></header>
}
