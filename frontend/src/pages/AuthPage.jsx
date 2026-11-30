import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, signup } from '../api/auth'
import { rolePath, useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { FontImport, ui } from '../components/ui'
import { useTheme } from '../store/themeStore'

export default function AuthPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const setUser = useAuthStore((state) => state.setUser)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const submit = (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const request = mode === 'login' ? login({ email: form.email, password: form.password }) : signup({ name: form.name, email: form.email, password: form.password })
    request.then(({ data }) => {
      setUser(data)
      navigate(rolePath(data.role), { replace: true })
    }).catch((requestError) => setError(requestError.response?.data?.detail || requestError.response?.data?.message || requestError.response?.data?.error || 'Authentication failed. Please check your details.')).finally(() => setBusy(false))
  }
  const tab = (active) => `rounded-lg py-2.5 text-xs font-bold transition ${active ? 'bg-[#e8c547] text-[#0d1a1a]' : 'text-[#6f9494] hover:text-white'}`

  return <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#020b0b] p-5 font-['DM_Sans'] text-white sm:p-8">
    <FontImport />
    <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
    <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(6,20,20,.55)_0%,rgba(10,31,31,.45)_40%,rgba(6,20,20,.65)_100%)]" />
    <div className="absolute inset-0 bg-[linear-gradient(rgba(232,197,71,.03)_1px,transparent_1px),linear-gradient(90deg,rgba(232,197,71,.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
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
        <button className={tab(mode === 'login')} onClick={() => { setMode('login'); setError('') }} type="button">{t('login')}</button>
        <button className={tab(mode === 'signup')} onClick={() => { setMode('signup'); setError('') }} type="button">{t('signUp')}</button>
      </div>

      <form className="space-y-4" onSubmit={submit}>
        {mode === 'signup' && <label className={ui.label}>{t('fullName')} *<input className={ui.input} required value={form.name} onChange={(event) => update('name', event.target.value)} /></label>}
        <label className={ui.label}>{t('email')} *<input className={ui.input} type="email" required value={form.email} onChange={(event) => update('email', event.target.value)} /></label>
        <label className={ui.label}>{t('password')} *<input className={ui.input} minLength="8" maxLength="72" required type="password" value={form.password} onChange={(event) => update('password', event.target.value)} /></label>
        {mode === 'signup' && <p className="rounded-xl border border-[#e8c547]/20 bg-[#e8c547]/[0.06] p-3 text-xs leading-relaxed text-[#e8c547]">Student accounts only. Staff accounts are created by a supervisor.</p>}
        {error && <p className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300" role="alert">{error}</p>}
        <button className={`${ui.btn} w-full`} disabled={busy} type="submit">{busy ? t('pleaseWait') : mode === 'login' ? t('login') : t('createAccountButton')}</button>
      </form>

      <p className="mt-6 text-center text-[11px] text-[#4a7070]">Admin accounts are created by the system administrator.</p>
    </section>
  </main>
}
