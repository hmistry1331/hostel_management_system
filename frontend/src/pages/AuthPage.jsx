import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getColleges, login, signup } from '../api/auth'
import { rolePath, useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { FontImport, ui } from '../components/ui'
import GridBackground from '../components/ui/GridBackground'
import { useTheme } from '../store/themeStore'
import heroImage from '../assets/hero.png'

export default function AuthPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '', collegeId: '', role: 'STUDENT' })
  const [colleges, setColleges] = useState([])
  const setUser = useAuthStore((state) => state.setUser)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  useEffect(() => {
    getColleges().then(({ data }) => setColleges(data))
      .catch(() => setError('College list could not be loaded. Please try again later.'))
  }, [])
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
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
  const tab = (active) => `rounded-lg py-2.5 text-xs font-bold transition ${active ? 'bg-[#e8c547] text-[#0d1a1a]' : 'text-[#6f9494] hover:text-white'}`

  return <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#020b0b] p-5 font-['DM_Sans'] text-white sm:p-8">
    <FontImport />
    <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
    <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(6,20,20,.55)_0%,rgba(10,31,31,.45)_40%,rgba(6,20,20,.65)_100%)]" />
    <GridBackground className="pointer-events-none absolute inset-0 !bg-transparent" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(2,11,11,.1)_0%,rgba(2,11,11,.8)_100%)]" />

    <section className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-[#0d1a1a]/90 p-7 shadow-2xl shadow-black/50 backdrop-blur-md sm:p-9" style={{ animation: 'scRise .5s ease both' }}>
      <button type="button" className="absolute left-5 top-5 grid size-8 place-items-center rounded-lg border border-white/10 text-sm text-[#8aacac] transition hover:border-[#e8c547]/50 hover:text-[#e8c547]" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>{theme === 'dark' ? '☀' : '☾'}</button>
      <select className="absolute right-5 top-5 rounded-lg border border-white/10 bg-[#0d1a1a] px-2 py-1.5 text-[11px] font-semibold text-[#8aacac] outline-none focus:border-[#e8c547]/50 [&>option]:bg-[#0d1a1a]" aria-label={t('language')} value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">{t('english')}</option>
        <option value="gu">{t('gujarati')}</option>
      </select>

      <div className="mb-8 mt-2 text-center">
        <h1 className={`${ui.display} text-5xl leading-none`}>Service<span className="text-[#e8c547]">Connect</span></h1>
        <p className="mt-3 text-sm text-[#8aacac]">{mode === 'login' ? t('signInWorkspace') : t('createAccount')}</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
        <button className={tab(mode === 'login')} onClick={() => { setMode('login'); setError(''); setNotice('') }} type="button">{t('login')}</button>
        <button className={tab(mode === 'signup')} onClick={() => { setMode('signup'); setError(''); setNotice('') }} type="button">{t('signUp')}</button>
      </div>

      <form className="space-y-4" onSubmit={submit}>
        {mode === 'signup' && <label className={ui.label}>{t('fullName')} *<input className={ui.input} required value={form.name} onChange={(event) => update('name', event.target.value)} /></label>}
        {mode === 'signup' && <>
          <label className={ui.label}>Account type *
            <select className={ui.select} required value={form.role} onChange={(event) => update('role', event.target.value)}>
              <option value="STUDENT">Student</option>
              <option value="ADMIN">Supervisor</option>
            </select>
          </label>
          <label className={ui.label}>College *
            <select className={ui.select} required value={form.collegeId} onChange={(event) => update('collegeId', event.target.value)}>
              <option value="">Select your college</option>
              {colleges.map((college) => <option value={college.id} key={college.id}>{college.name}</option>)}
            </select>
          </label>
        </>}
        <label className={ui.label}>{t('email')} *<input className={ui.input} type="email" required value={form.email} onChange={(event) => update('email', event.target.value)} /></label>
        <label className={ui.label}>{t('password')} *<input className={ui.input} minLength="8" maxLength="72" required type="password" value={form.password} onChange={(event) => update('password', event.target.value)} /></label>
        {mode === 'signup' && <p className="rounded-xl border border-[#e8c547]/20 bg-[#e8c547]/[0.06] p-3 text-xs leading-relaxed text-[#e8c547]">{form.role === 'ADMIN' ? 'Supervisor sign-up requires the email address to match the supervisor listed for the selected college by the system head. You must confirm your email before signing in.' : 'Choose a college registered by the system head. Maintenance staff accounts are created by a supervisor.'}</p>}
        {error && <p className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{error}</p>}
        {notice && <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-300" role="status">{notice}</p>}
        <button className={`${ui.btn} w-full`} disabled={busy} type="submit">{busy ? t('pleaseWait') : mode === 'login' ? t('login') : t('createAccountButton')}</button>
      </form>

      <p className="mt-6 text-center text-[11px] text-[#4a7070]">The single system-head account is provisioned by the application operator.</p>
    </section>
  </main>
}
