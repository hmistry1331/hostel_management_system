import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { verifyEmail } from '../api/auth'
import { useTheme } from '../store/themeStore'
import { ui } from '../components/ui'
import { Button } from '../components/ui/button'

const icons = {
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />,
}

function Glyph({ name, size = 28 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

export default function EmailVerificationPage() {
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const token = new URLSearchParams(location.hash.slice(1)).get('token')
  const attemptedToken = useRef('')
  const [status, setStatus] = useState(() => token
    ? { loading: true, success: false, message: 'Confirming your email...' }
    : { loading: false, success: false, message: 'This confirmation link is missing its token.' })

  useEffect(() => {
    if (!token) return
    if (attemptedToken.current === token) return
    attemptedToken.current = token
    verifyEmail(token)
      .then(() => setStatus({ loading: false, success: true, message: 'Your email is confirmed. You can now sign in as a supervisor.' }))
      .catch((error) => setStatus({
        loading: false,
        success: false,
        message: error.response?.data?.message || 'This confirmation link is invalid or has expired.',
      }))
  }, [token])

  const tone = status.loading
    ? { ring: 'var(--sc-accent-line)', bg: 'var(--sc-accent-soft)', color: 'var(--sc-accent-text)' }
    : status.success
      ? { ring: 'color-mix(in srgb, var(--b-completed) 35%, transparent)', bg: 'color-mix(in srgb, var(--b-completed) 12%, transparent)', color: 'var(--b-completed)' }
      : { ring: 'color-mix(in srgb, var(--b-urgent) 35%, transparent)', bg: 'color-mix(in srgb, var(--b-urgent) 12%, transparent)', color: 'var(--b-urgent)' }

  return <main className="sc-shell relative isolate grid min-h-screen place-items-center p-4 sm:p-8" style={{ backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% 0%, var(--sc-accent-soft), transparent 70%)' }}>
    {theme === 'dark' && <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url('/auth-bg.jpg')" }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" style={{ backgroundImage: 'linear-gradient(135deg, rgba(5, 12, 27, 0.6), rgba(7, 16, 36, 0.78))' }} />
    </>}
    {theme === 'light' && <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" style={{ backgroundImage: 'radial-gradient(circle, rgba(168, 106, 10, 0.16) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />}
    <section className={`sc-card relative z-10 w-full max-w-md p-6 pt-16 text-center sm:p-9 sm:pt-16 ${theme === 'dark' ? 'backdrop-blur-sm' : ''}`} style={{ animation: 'scRise .5s ease both', boxShadow: '0 30px 80px -40px var(--sc-accent-line)', backgroundColor: theme === 'dark' ? 'rgba(14, 20, 34, 0.88)' : undefined }}>
      <button type="button" className="sc-iconbtn absolute right-4 top-4 size-10 sm:right-5 sm:top-5 sm:size-9" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>
        <Glyph name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
      </button>

      <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl" style={{ background: tone.bg, border: `1px solid ${tone.ring}`, color: tone.color }}>
        {status.loading
          ? <span className="block size-6 rounded-full border-2 border-current border-t-transparent" style={{ animation: 'scSpin .8s linear infinite' }} />
          : <Glyph name={status.success ? 'check' : 'cross'} />}
      </div>

      <h1 className={`${ui.display} text-2xl leading-tight sm:text-3xl`}>Email confirmation</h1>
      <p className="mt-3 text-sm leading-relaxed" style={{ color: tone.color }} role="status" aria-live="polite">{status.message}</p>

      {!status.loading && <Button asChild size="lg" className="mt-7 w-full">
        <Link to="/login">Continue to sign in</Link>
      </Button>}
    </section>
  </main>
}