import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { verifyEmail } from '../api/auth'
import { FontImport, ui } from '../components/ui'

export default function EmailVerificationPage() {
  const location = useLocation()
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

  return <main className="grid min-h-screen place-items-center bg-[#020b0b] p-5 text-white">
    <FontImport />
    <section className={`${ui.card} w-full max-w-md p-7 text-center`}>
      <h1 className={`${ui.display} text-3xl`}>Email confirmation</h1>
      <p className={`mt-4 text-sm ${status.success ? 'text-emerald-300' : status.loading ? 'text-[#8aacac]' : 'text-red-300'}`} role="status">{status.message}</p>
      {!status.loading && <Link className={`${ui.btn} mt-6 inline-flex`} to="/">Continue to sign in</Link>}
    </section>
  </main>
}
