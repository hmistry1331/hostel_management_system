import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { rolePath, useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { useTheme } from '../store/themeStore'
import Icon from './Icon'
import { ui } from './ui'
import { Button } from './ui/button'

const glyphs = {
  cube: <><path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" /><path d="m4 7 8 4.5L20 7M12 11.5v10" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />,
}

function Glyph({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{glyphs[name]}</svg>
}

/*
 * links:      [[sectionId, label], ...]
 * copy:       { getStarted, dashboard }
 * onNavigate: (sectionId) => (event) => void   (smooth scroll handler)
 */
export default function LandingNavbar({ links, copy, onNavigate }) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [indicator, setIndicator] = useState({})

  const dashboard = user ? rolePath(user.role) : null
  const initial = user?.name?.slice(0, 1).toUpperCase() || 'U'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event) => { if (event.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  const showIndicator = (event) => {
    const el = event.currentTarget
    setIndicator({ width: el.offsetWidth, left: el.offsetLeft, opacity: 1 })
  }
  const hideIndicator = () => setIndicator((current) => ({ ...current, opacity: 0 }))
  const go = (id) => (event) => {
    setMobileOpen(false)
    onNavigate(id)(event)
  }
  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate('/')
  }

  const themeButton = (className) => <button type="button" className={`sc-iconbtn size-10 ${className}`} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}><Glyph name={theme === 'dark' ? 'sun' : 'moon'} size={16} /></button>
  const languageOptions = <>
    <option value="en">{t('english')}</option>
    <option value="gu">{t('gujarati')}</option>
  </>

  return <>
    <header className="sc-lnav" data-scrolled={scrolled}>
      <div className="sc-lnav-bar">
        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="ServiceConnect">
          <span className="grid size-8 place-items-center rounded-lg" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }}><Glyph name="cube" size={18} /></span>
          <strong className="sc-text text-[15px] font-extrabold tracking-tight">Service<span style={{ color: 'var(--sc-accent-text)' }}>Connect</span></strong>
        </Link>

        {/* Centre links (desktop) */}
        <nav className="relative hidden items-center gap-0.5 lg:flex" aria-label="Sections" onMouseLeave={hideIndicator}>
          <div className="sc-nav-indicator" style={indicator} />
          {links.map(([id, label]) => <a key={id} href={`#${id}`} className="sc-nav-link" onMouseEnter={showIndicator} onClick={go(id)}>{label}</a>)}
        </nav>

        {/* Right side (desktop) */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <label className="sr-only" htmlFor="lnav-language">{t('language')}</label>
          <select id="lnav-language" className="sc-chip" value={language} onChange={(event) => setLanguage(event.target.value)}>{languageOptions}</select>
          {themeButton('')}
          {user ? <>
            <Button asChild size="sm" variant="outline"><Link to={dashboard}><span className="sc-avatar grid size-6 place-items-center rounded-full text-[11px] font-bold">{initial}</span>{copy.dashboard}</Link></Button>
            <Button type="button" size="sm" variant="destructive" onClick={handleLogout}><Icon name="logout" size={14} />{t('logout')}</Button>
          </> : <>
            <Button asChild size="sm" variant="outline"><Link to="/login">{t('login')}</Link></Button>
            <Button asChild size="sm"><Link to="/login?mode=signup">{copy.getStarted}<Icon name="arrow" size={14} /></Link></Button>
          </>}
        </div>

        {/* Right side (mobile) */}
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          {themeButton('')}
          <button type="button" className="sc-iconbtn size-10" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
            <span className="flex flex-col gap-[5px]">
              <span className="sc-hamburger-line" style={{ transform: mobileOpen ? 'rotate(45deg) translate(4.5px, 4.5px)' : 'none' }} />
              <span className="sc-hamburger-line" style={{ width: mobileOpen ? 0 : 20, opacity: mobileOpen ? 0 : 1 }} />
              <span className="sc-hamburger-line" style={{ transform: mobileOpen ? 'rotate(-45deg) translate(4.5px, -4.5px)' : 'none' }} />
            </span>
          </button>
        </div>
      </div>
    </header>

    {mobileOpen && <div className="sc-lnav-backdrop lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />}

    {/* Mobile drawer */}
    <div className="sc-lnav-drawer lg:hidden" data-open={mobileOpen} aria-hidden={!mobileOpen}>
      {links.map(([id, label]) => <a key={id} href={`#${id}`} className="sc-drawer-link" onClick={go(id)}>{label}<Icon name="arrow" size={15} /></a>)}
      <div className="my-2 h-px" style={{ background: 'var(--sc-border)' }} />

      <div>
        <label className="sc-label" htmlFor="lnav-language-mobile">{t('language')}</label>
        <select id="lnav-language-mobile" className={`${ui.select} !mt-2`} value={language} onChange={(event) => setLanguage(event.target.value)}>{languageOptions}</select>
      </div>

      <div className="mt-2 grid gap-2">
        {user ? <>
          <Link to={dashboard} className="sc-drawer-link" onClick={() => setMobileOpen(false)}>
            <span className="flex min-w-0 items-center gap-3">
              <span className="sc-avatar grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold">{initial}</span>
              <span className="truncate">{copy.dashboard}</span>
            </span>
            <Icon name="arrow" size={15} />
          </Link>
          <Button type="button" size="lg" variant="destructive" className="w-full" onClick={handleLogout}><Icon name="logout" size={15} />{t('logout')}</Button>
        </> : <>
          <Button asChild size="lg" variant="outline" className="w-full"><Link to="/login" onClick={() => setMobileOpen(false)}>{t('login')}</Link></Button>
          <Button asChild size="lg" className="w-full"><Link to="/login?mode=signup" onClick={() => setMobileOpen(false)}>{copy.getStarted}<Icon name="arrow" size={15} /></Link></Button>
        </>}
      </div>

      <p className="sc-subtle mt-auto pt-6 text-center text-[11px]">© {new Date().getFullYear()} ServiceConnect</p>
    </div>
  </>
}