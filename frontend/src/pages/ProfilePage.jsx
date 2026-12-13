import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { useTheme } from '../store/themeStore'
import { Shell, PageHeader, ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { Label } from '../components/ui/label'

const roleLabels = { STUDENT: 'Student', WORKER: 'Worker', ADMIN: 'Supervisor', SYSTEM_HEAD: 'System head' }
const themes = [['light', 'Light'], ['dark', 'Dark']]

export default function ProfilePage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const roleLabel = roleLabels[user?.role] || user?.role || '—'
  const fields = [
    ['Full name', user?.name || '—'],
    ['Email', user?.email || 'Not available'],
    ['Role', roleLabel],
    ...(user?.collegeName ? [['College', user.collegeName]] : []),
    ['User ID', user?.userId ?? '—'],
    ...(user?.workerId ? [['Worker ID', user.workerId]] : []),
  ]

  return <Shell max="max-w-[760px]">
    <PageHeader crumb="Account" title="My profile" text="Your account details and workspace access." />

    <section className={`${ui.card} p-5 sm:p-8`}>
      <div className="flex flex-col items-center border-b border-white/[0.06] pb-6 text-center">
        <div className="sc-avatar grid size-20 place-items-center rounded-full text-3xl font-bold" style={{ border: '1px solid var(--sc-accent-line)' }}>{user?.name?.slice(0, 1).toUpperCase() || '?'}</div>
        <h2 className={`${ui.display} mt-4 break-words text-2xl leading-tight`}>{user?.name || 'User'}</h2>
        <p className="sc-avatar mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold">{roleLabel}</p>
      </div>
      <dl className="grid gap-5 pt-6 sm:grid-cols-2">{fields.map(([label, value]) => <div key={label}>
        <dt className="sc-subtle text-[11px] font-semibold uppercase tracking-wide">{label}</dt>
        <dd className="sc-text mt-1 break-words text-sm">{value}</dd>
      </div>)}</dl>
    </section>

    <section className={`${ui.card} mt-4 p-5 sm:p-8`}>
      <h2 className="sc-text text-[15px] font-semibold">Preferences</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <Label>Theme</Label>
          <div className="sc-inner mt-2 grid grid-cols-2 gap-1 p-1" role="group" aria-label="Theme">
            {themes.map(([value, label]) => <button type="button" key={value} aria-pressed={theme === value} className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition ${theme === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`} onClick={() => { if (theme !== value) toggleTheme() }}>{label}</button>)}
          </div>
        </div>
        <div>
          <Label htmlFor="profile-language">{t('language')}</Label>
          <select id="profile-language" className={ui.select} value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="en">{t('english')}</option>
            <option value="gu">{t('gujarati')}</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex border-t border-white/[0.06] pt-5">
        <Button type="button" variant="destructive" size="lg" className="w-full sm:w-auto" onClick={() => { logout(); navigate('/') }}>{t('logout')}</Button>
      </div>
    </section>
  </Shell>
}