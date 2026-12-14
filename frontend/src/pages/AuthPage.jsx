import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getColleges, login, signup } from '../api/auth'
import { rolePath, useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { useTheme } from '../store/themeStore'
import { ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'

const glyphs = {
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <path d="M3 3l18 18M10.6 6.2A9.9 9.9 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 6 10 6a9.7 9.7 0 0 0 4.1-.9M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  cube: <><path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" /><path d="m4 7 8 4.5L20 7M12 11.5v10" /></>,
}

function Glyph({ name, size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{glyphs[name]}</svg>
}

function IconField({ icon, children }) {
  return <div className="relative">
    <span className="sc-subtle pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"><Glyph name={icon} /></span>
    {children}
  </div>
}

export default function AuthPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', collegeId: '', role: 'STUDENT' })
  const [colleges, setColleges] = useState([])
  const setUser = useAuthStore((state) => state.setUser)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const [mode, setMode] = useState(() => searchParams.get('mode') === 'signup' ? 'signup' : 'login')

  useEffect(() => {
    getColleges().then(({ data }) => setColleges(data))
      .catch(() => setError('College list could not be loaded. Please try again later.'))
  }, [])

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setNotice('')
  }

  const submit = (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    const request = mode === 'login'
      ? login({ email: form.email, password: form.password })
      : signup({ name: form.name, email: form.email, password: form.password, collegeId: Number(form.collegeId), role: form.role })
    request.then(({ data }) => {
      if (mode === 'signup' && data.verificationRequired) {
        setNotice(data.message)
        setForm((current) => ({ ...current, password: '' }))
        return
      }
      const auth = data.auth || data
      setUser(auth)
      navigate(rolePath(auth.role), { replace: true })
    }).catch((requestError) => setError(requestError.response?.data?.detail || requestError.response?.data?.message || requestError.response?.data?.error || 'Authentication failed. Please check your details.')).finally(() => setBusy(false))
  }

  const tab = (active) => `min-h-11 rounded-lg px-3 py-2 text-xs font-semibold transition ${active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`

  return <main className="sc-shell relative isolate grid min-h-screen place-items-center p-4 sm:p-8" style={{ backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 0%, var(--sc-accent-soft), transparent 70%)' }}>
    {theme === 'dark' && <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url('/auth-bg.jpg')" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" style={{ backgroundImage: 'linear-gradient(135deg, rgba(5, 12, 27, 0.6), rgba(7, 16, 36, 0.78))' }} />
    </>}
    {theme === 'light' && <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" style={{ backgroundImage: 'radial-gradient(circle, rgba(168, 106, 10, 0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />}
    <section className={`sc-card relative z-10 w-full max-w-md p-6 pt-16 sm:p-9 sm:pt-16 ${theme === 'dark' ? 'backdrop-blur-sm' : ''}`} style={{ animation: 'scRise .5s ease both', boxShadow: '0 30px 80px -40px var(--sc-accent-line)', backgroundColor: theme === 'dark' ? 'rgba(14, 20, 34, 0.88)' : undefined }}>
      <select className="sc-chip absolute left-4 top-4 sm:left-5 sm:top-5" aria-label={t('language')} value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">{t('english')}</option>
        <option value="gu">{t('gujarati')}</option>
      </select>
      <button type="button" className="sc-iconbtn absolute right-4 top-4 size-10 sm:right-5 sm:top-5 sm:size-9" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>
        <Glyph name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
      </button>

      <div className="mb-7 text-center">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }}><Glyph name="cube" size={28} /></div>
        <h1 className={`${ui.display} text-3xl leading-tight`}>Service<span style={{ color: 'var(--sc-accent-text)' }}>Connect</span></h1>
        <p className="sc-muted mt-2 text-sm">{mode === 'login' ? t('signInWorkspace') : t('createAccount')}</p>
      </div>

      <div className="sc-inner mb-6 grid grid-cols-2 gap-1 p-1">
        <button className={tab(mode === 'login')} onClick={() => switchMode('login')} type="button">{t('login')}</button>
        <button className={tab(mode === 'signup')} onClick={() => switchMode('signup')} type="button">{t('signUp')}</button>
      </div>

      <form className="space-y-4" onSubmit={submit}>
        {mode === 'signup' && <div className="space-y-2">
          <Label htmlFor="auth-name">{t('fullName')} *</Label>
          <IconField icon="user"><Input id="auth-name" className="pl-10" autoComplete="name" required value={form.name} onChange={(event) => update('name', event.target.value)} /></IconField>
        </div>}
        {mode === 'signup' && <>
          <div className="space-y-2">
            <Label htmlFor="auth-role">Account type *</Label>
            <select id="auth-role" className={`${ui.select} !mt-0`} required value={form.role} onChange={(event) => update('role', event.target.value)}>
              <option value="STUDENT">Student</option>
              <option value="ADMIN">Supervisor</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="auth-college">College *</Label>
            <select id="auth-college" className={`${ui.select} !mt-0`} required value={form.collegeId} onChange={(event) => update('collegeId', event.target.value)}>
              <option value="">Select your college</option>
              {colleges.map((college) => <option value={college.id} key={college.id}>{college.name}</option>)}
            </select>
          </div>
        </>}
        <div className="space-y-2">
          <Label htmlFor="auth-email">{t('email')} *</Label>
          <IconField icon="mail"><Input id="auth-email" className="pl-10" type="email" autoComplete="email" placeholder="you@example.com" required value={form.email} onChange={(event) => update('email', event.target.value)} /></IconField>
        </div>
        <div className="space-y-2">
          <Label htmlFor="auth-password">{t('password')} *</Label>
          <IconField icon="lock">
            <Input id="auth-password" className="pl-10 pr-11" minLength="8" maxLength="72" required type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Enter your password" value={form.password} onChange={(event) => update('password', event.target.value)} />
            <button type="button" className="sc-muted absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg transition hover:text-foreground" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((current) => !current)}>
              <Glyph name={showPassword ? 'eyeOff' : 'eye'} />
            </button>
          </IconField>
        </div>

        {mode === 'signup' && <p className="rounded-xl p-3 text-xs leading-relaxed" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }}>{form.role === 'ADMIN' ? 'Supervisor sign-up requires the email address to match the supervisor listed for the selected college by the system head. You must confirm your email before signing in.' : 'Choose a college registered by the system head. Maintenance staff accounts are created by a supervisor.'}</p>}
        {error && <p className="rounded-xl p-3 text-xs" style={{ border: '1px solid color-mix(in srgb, var(--sc-danger) 25%, transparent)', background: 'color-mix(in srgb, var(--sc-danger) 10%, transparent)', color: 'var(--sc-danger)' }} role="alert">{error}</p>}
        {notice && <p className="rounded-xl p-3 text-xs" style={{ border: '1px solid color-mix(in srgb, var(--b-completed) 25%, transparent)', background: 'color-mix(in srgb, var(--b-completed) 10%, transparent)', color: 'var(--b-completed)' }} role="status">{notice}</p>}

        <Button className="w-full" size="lg" type="submit" disabled={busy}>
          {busy ? t('pleaseWait') : mode === 'login' ? t('login') : t('createAccountButton')}
          {!busy && <Glyph name="arrow" size={16} />}
        </Button>
      </form>

      <p className="sc-subtle mt-6 text-center text-[11px]">The single system-head account is provisioned by the application operator.</p>
    </section>
  </main>
}