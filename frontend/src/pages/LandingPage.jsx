import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { rolePath, useAuthStore } from '../store/authStore'
import { useLanguage } from '../store/languageStore'
import { useTheme } from '../store/themeStore'
import Badge from '../components/Badge'
import { ui } from '../components/ui'
import { Button } from '../components/ui/button'
import { GridBackground } from '../components/ui/GridBackground'
import { TypewriterEffect } from '../components/ui/typewriter-effect'
import { StickyScroll } from '../components/ui/sticky-scroll-reveal'
import { InfiniteMovingCards } from '../components/ui/infinite-moving-cards'
import { Meteors } from '../components/ui/meteors'

/* ---------- icons ---------- */
const glyphs = {
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  drop: <path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3Z" />,
  wifi: <><path d="M2 9a15 15 0 0 1 20 0M5 12.5a10.5 10.5 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0" /><circle cx="12" cy="19.5" r="1" /></>,
  hammer: <path d="M14 4l6 6-3 3-6-6 3-3ZM11 10 4 17a1.4 1.4 0 0 0 3 3l7-7" />,
  alert: <path d="M12 3 2 20h20L12 3ZM12 10v4M12 17.5v.01" />,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3M14 9l2 2" /></>,
  building: <><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M8 10h8M8 14h6" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />,
  cube: <><path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" /><path d="m4 7 8 4.5L20 7M12 11.5v10" /></>,
}

function Glyph({ name, size = 18, className = '' }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>{glyphs[name]}</svg>
}

const makeIcon = (name) => function GlyphIcon({ size, className }) {
  return <Glyph name={name} size={size} className={className} />
}
const ICONS = Object.fromEntries(Object.keys(glyphs).map((name) => [name, makeIcon(name)]))
const ROLE_ICONS = ['user', 'hammer', 'clipboard', 'building']
const FEATURE_ICONS = ['bolt', 'drop', 'wifi', 'hammer', 'alert', 'key', 'building']
const STEP_KINDS = ['SUBMITTED', 'ASSIGNED', 'COMPLETED']

/* ---------- page text (English + Gujarati) ---------- */
const COPY = {
  en: {
    nav: { features: 'Features', roles: 'Roles', how: 'How it works' },
    getStarted: 'Get started',
    dashboard: 'Go to dashboard',
    eyebrow: 'Hostel maintenance, simplified',
    headline: ['Smart', 'hostel', 'maintenance', 'for', 'colleges.'],
    sub1: 'Students report room issues, supervisors assign the right worker, and everyone sees progress in real time.',
    sub2: 'No more phone calls and paper slips.',
    featuresHead: { eyebrow: 'Features', title: 'Everything a hostel needs', text: 'From a leaking tap to a Wi-Fi problem, every request is tracked until it is fixed.' },
    features: [
      { title: 'Electrical', text: 'Lights, fans, sockets and wiring' },
      { title: 'Plumbing', text: 'Taps, leaks and drainage' },
      { title: 'Wi-Fi & Network', text: 'Connection and router issues' },
      { title: 'Carpentry', text: 'Doors, beds and furniture' },
      { title: 'Urgent tracking', text: 'Urgent requests are shown first' },
      { title: 'Room-entry logs', text: 'Entry and key-return records' },
      { title: 'Multi-college support', text: 'One system, many campuses' },
    ],
    rolesHead: { eyebrow: 'Roles', title: 'Built for every role', text: 'Each person sees only what they need to get the job done.' },
    roles: [
      { title: 'Students', tag: 'Report · Track · Confirm', text: 'Report room issues in seconds, mark how urgent they are, and follow progress. When the work is done, confirm it or report it as not solved.', bullets: ['Choose wing, floor and room', 'Mark urgent requests', 'Attach a photo of the issue'] },
      { title: 'Workers', tag: 'Schedule · Fix · Prove', text: 'See today’s assigned jobs at a glance, call the student, and finish each job with a proof photo.', bullets: ['Daily schedule, urgent jobs first', 'Call the student in one tap', 'Upload an after photo as proof'] },
      { title: 'Supervisors', tag: 'Assign · Manage · Record', text: 'Assign the right worker, manage your maintenance staff, and keep a clear record of room entry and key return.', bullets: ['Assign jobs to staff on duty', 'Add workers one by one or by CSV', 'Room-entry and key-return log'] },
      { title: 'System Head', tag: 'Onboard · Validate · Authorize', text: 'Onboard a whole college in minutes. Upload one CSV to set up wings, floors and rooms, and choose who can sign up as supervisor.', bullets: ['Import colleges from a CSV', 'Preview and validate before saving', 'Set the authorized supervisor email'] },
    ],
    howHead: { eyebrow: 'How it works', title: 'From problem to solved in three steps', text: '' },
    steps: [
      { title: 'Report', text: 'A student reports the issue with location, urgency and an optional photo.' },
      { title: 'Assign', text: 'A supervisor assigns a worker who is on duty.' },
      { title: 'Fix & confirm', text: 'The worker finishes with a proof photo and the student confirms it.' },
    ],
    cta: { title: 'Ready to fix hostel issues faster?', text: 'Sign in to your workspace, or create an account with your college.' },
    footer: 'Hostel maintenance made simple.',
  },
  gu: {
    nav: { features: 'સુવિધાઓ', roles: 'ભૂમિકાઓ', how: 'કેવી રીતે કામ કરે છે' },
    getStarted: 'શરૂ કરો',
    dashboard: 'ડૅશબોર્ડ પર જાઓ',
    eyebrow: 'હોસ્ટેલની જાળવણી, સરળ રીતે',
    headline: ['કૉલેજો', 'માટે', 'સ્માર્ટ', 'હોસ્ટેલ', 'જાળવણી.'],
    sub1: 'વિદ્યાર્થીઓ રૂમની સમસ્યા નોંધાવે છે, સુપરવાઇઝર યોગ્ય વર્કરને કામ સોંપે છે, અને દરેક જણ પ્રગતિ તરત જોઈ શકે છે.',
    sub2: 'હવે ફોન કૉલ કે કાગળની ચિઠ્ઠીઓની જરૂર નથી.',
    featuresHead: { eyebrow: 'સુવિધાઓ', title: 'હોસ્ટેલને જે જોઈએ તે બધું', text: 'નળના લીકેજથી લઈને વાઇ-ફાઇની સમસ્યા સુધી, દરેક વિનંતી ઉકેલાય ત્યાં સુધી ટ્રૅક થાય છે.' },
    features: [
      { title: 'ઇલેક્ટ્રિકલ', text: 'લાઇટ, પંખા, સૉકેટ અને વાયરિંગ' },
      { title: 'પ્લમ્બિંગ', text: 'નળ, લીકેજ અને ડ્રેનેજ' },
      { title: 'વાઇ-ફાઇ અને નેટવર્ક', text: 'કનેક્શન અને રાઉટરની સમસ્યાઓ' },
      { title: 'કારપેન્ટરી', text: 'દરવાજા, પલંગ અને ફર્નિચર' },
      { title: 'તાત્કાલિક ટ્રૅકિંગ', text: 'તાત્કાલિક વિનંતીઓ પહેલાં દેખાય છે' },
      { title: 'રૂમ પ્રવેશ લૉગ', text: 'પ્રવેશ અને ચાવી પરતના રેકોર્ડ' },
      { title: 'બહુ-કૉલેજ સપોર્ટ', text: 'એક સિસ્ટમ, ઘણાં કૅમ્પસ' },
    ],
    rolesHead: { eyebrow: 'ભૂમિકાઓ', title: 'દરેક ભૂમિકા માટે બનાવેલું', text: 'દરેક વ્યક્તિને કામ પૂરું કરવા માટે જરૂરી હોય તે જ દેખાય છે.' },
    roles: [
      { title: 'વિદ્યાર્થીઓ', tag: 'નોંધાવો · જુઓ · કન્ફર્મ કરો', text: 'રૂમની સમસ્યા થોડીક સેકન્ડમાં નોંધાવો, તે કેટલી તાત્કાલિક છે તે જણાવો અને પ્રગતિ જુઓ. કામ પૂરું થાય ત્યારે તેને કન્ફર્મ કરો અથવા ઉકેલાયું નથી તરીકે જણાવો.', bullets: ['વિંગ, માળ અને રૂમ પસંદ કરો', 'તાત્કાલિક વિનંતી ચિહ્નિત કરો', 'સમસ્યાનો ફોટો જોડો'] },
      { title: 'વર્કર્સ', tag: 'શેડ્યૂલ · સુધારો · પુરાવો', text: 'આજે સોંપાયેલા કામ એક નજરે જુઓ, વિદ્યાર્થીને કૉલ કરો અને પુરાવા તરીકે ફોટો સાથે દરેક કામ પૂર્ણ કરો.', bullets: ['દૈનિક શેડ્યૂલ, તાત્કાલિક કામ પહેલાં', 'એક ટૅપમાં વિદ્યાર્થીને કૉલ કરો', 'પુરાવા તરીકે કામ પછીનો ફોટો અપલોડ કરો'] },
      { title: 'સુપરવાઇઝર્સ', tag: 'સોંપો · સંચાલન · રેકોર્ડ', text: 'યોગ્ય વર્કરને કામ સોંપો, જાળવણી સ્ટાફનું સંચાલન કરો અને રૂમ પ્રવેશ તથા ચાવી પરતનો સ્પષ્ટ રેકોર્ડ રાખો.', bullets: ['ડ્યુટી પરના સ્ટાફને કામ સોંપો', 'વર્કર્સને એક-એક કરીને અથવા CSV થી ઉમેરો', 'રૂમ પ્રવેશ અને ચાવી પરતનો લૉગ'] },
      { title: 'સિસ્ટમ હેડ', tag: 'ઉમેરો · ચકાસો · અધિકૃત કરો', text: 'આખી કૉલેજ થોડીવારમાં ઉમેરો. વિંગ, માળ અને રૂમ ગોઠવવા એક CSV અપલોડ કરો અને સુપરવાઇઝર તરીકે કોણ સાઇન અપ કરી શકે તે નક્કી કરો.', bullets: ['CSV થી કૉલેજો ઇમ્પોર્ટ કરો', 'સાચવતા પહેલાં પ્રિવ્યૂ અને ચકાસણી કરો', 'અધિકૃત સુપરવાઇઝર ઇમેઇલ નક્કી કરો'] },
    ],
    howHead: { eyebrow: 'કેવી રીતે કામ કરે છે', title: 'સમસ્યાથી ઉકેલ સુધી ત્રણ પગલાંમાં', text: '' },
    steps: [
      { title: 'નોંધાવો', text: 'વિદ્યાર્થી સ્થળ, તાકીદ અને વૈકલ્પિક ફોટો સાથે સમસ્યા નોંધાવે છે.' },
      { title: 'સોંપો', text: 'સુપરવાઇઝર ડ્યુટી પરના વર્કરને કામ સોંપે છે.' },
      { title: 'ઠીક કરો અને કન્ફર્મ કરો', text: 'વર્કર પુરાવાના ફોટો સાથે કામ પૂરું કરે છે અને વિદ્યાર્થી તેને કન્ફર્મ કરે છે.' },
    ],
    cta: { title: 'હોસ્ટેલની સમસ્યાઓ ઝડપથી ઉકેલવા તૈયાર છો?', text: 'તમારા વર્કસ્પેસમાં સાઇન ઇન કરો અથવા તમારી કૉલેજ સાથે એકાઉન્ટ બનાવો.' },
    footer: 'હોસ્ટેલ જાળવણી સરળ બનાવી.',
  },
}

/* ---------- helpers ---------- */
const DESKTOP = '(min-width: 1024px)'
const CURRENT_YEAR = new Date().getFullYear()
const subscribeDesktop = (callback) => {
  const media = window.matchMedia(DESKTOP)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
const getDesktop = () => window.matchMedia(DESKTOP).matches
const useIsDesktop = () => useSyncExternalStore(subscribeDesktop, getDesktop, () => false)

const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-6'

function Heading({ eyebrow, title, text }) {
  return <div className="mx-auto mb-10 max-w-2xl text-center">
    <p className="sc-crumb mb-3">{eyebrow}</p>
    <h2 className={`${ui.display} text-3xl leading-tight sm:text-4xl`}>{title}</h2>
    {text && <p className="sc-muted mt-3 text-sm leading-relaxed sm:text-base">{text}</p>}
  </div>
}

function Logo() {
  return <Link to="/" className="flex items-center gap-2.5" aria-label="ServiceConnect">
    <span className="sc-logo grid size-9 place-items-center rounded-xl text-lg font-extrabold">S</span>
    <strong className="sc-text text-base font-bold tracking-tight">Service<span style={{ color: 'var(--sc-accent-text)' }}>Connect</span></strong>
  </Link>
}

function RolePanel({ role, icon }) {
  const RoleIcon = ICONS[icon]
  return <div className="min-h-[260px]">
    <div className="flex items-center gap-3">
      <div className="sc-avatar grid size-11 place-items-center rounded-xl"><RoleIcon size={22} /></div>
      <strong className="sc-text text-lg font-semibold">{role.title}</strong>
    </div>
    <ul className="mt-5 space-y-3">{role.bullets.map((bullet) => <li className="sc-inner flex items-center gap-3 px-4 py-3 text-sm" key={bullet}>
      <span className="sc-avatar grid size-6 shrink-0 place-items-center rounded-full"><Glyph name="check" size={13} /></span>
      <span className="sc-muted">{bullet}</span>
    </li>)}</ul>
  </div>
}

export default function LandingPage() {
  const user = useAuthStore((state) => state.user)
  const { language, setLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const isDesktop = useIsDesktop()
  const [menuOpen, setMenuOpen] = useState(false)
  const copy = COPY[language] || COPY.en
  const dashboard = user ? rolePath(user.role) : null
  const headline = copy.headline.join(' ')

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const goTo = (id) => (event) => {
    event.preventDefault()
    setMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const links = [['features', copy.nav.features], ['roles', copy.nav.roles], ['how', copy.nav.how]]
  const features = copy.features.map((feature, i) => ({ title: feature.title, description: feature.text, icon: ICONS[FEATURE_ICONS[i]] }))
  const stickyRoles = copy.roles.map((role, i) => ({ title: role.title, description: role.text, tag: role.tag, tagIcon: ICONS[ROLE_ICONS[i]], content: <RolePanel role={role} icon={ROLE_ICONS[i]} /> }))

  const ctas = (size, extra = '') => dashboard
    ? <Button asChild size={size} className={extra}><Link to={dashboard}>{copy.dashboard}<Glyph name="arrow" size={16} /></Link></Button>
    : <>
      <Button asChild size={size} className={extra}><Link to="/login?mode=signup">{copy.getStarted}<Glyph name="arrow" size={16} /></Link></Button>
      <Button asChild size={size} variant="outline" className={extra}><Link to="/login">{t('login')}</Link></Button>
    </>

  const languageSelect = (id) => <>
    <label className="sr-only" htmlFor={id}>{t('language')}</label>
    <select id={id} className="sc-chip" value={language} onChange={(event) => setLanguage(event.target.value)}>
      <option value="en">{t('english')}</option>
      <option value="gu">{t('gujarati')}</option>
    </select>
  </>
  const themeButton = <button type="button" className="sc-iconbtn size-10" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}><Glyph name={theme === 'dark' ? 'sun' : 'moon'} size={16} /></button>

  return <div className="sc-shell min-h-screen">
    {/* ---------- Navbar ---------- */}
    <header className="sc-navbar sticky top-0 z-30">
      <div className={`${wrap} flex h-16 max-w-6xl items-center justify-between gap-3`}>
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
          {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={goTo(id)} className="sc-navitem rounded-lg px-3 py-2 text-sm">{label}</a>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {languageSelect('landing-language')}
          {themeButton}
          {dashboard ? ctas('default') : <>
            <Button asChild variant="outline"><Link to="/login">{t('login')}</Link></Button>
            <Button asChild><Link to="/login?mode=signup">{copy.getStarted}</Link></Button>
          </>}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          {themeButton}
          <button type="button" className="sc-iconbtn size-10" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Glyph name={menuOpen ? 'close' : 'menu'} /></button>
        </div>
      </div>
      {menuOpen && <div className="md:hidden" style={{ borderTop: '1px solid var(--sc-border)' }}>
        <div className={`${wrap} space-y-1 py-3`}>
          {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={goTo(id)} className="sc-navitem flex min-h-11 items-center rounded-xl px-3 text-sm">{label}</a>)}
          <div className="flex items-center justify-between gap-3 px-1 pt-2">
            {languageSelect('landing-language-mobile')}
          </div>
          <div className="grid gap-2 pt-2">{ctas('lg', 'w-full')}</div>
        </div>
      </div>}
    </header>

    {/* ---------- Hero ---------- */}
    <GridBackground>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72" style={{ backgroundImage: 'radial-gradient(ellipse 60% 100% at 50% 0%, var(--sc-accent-soft), transparent 75%)' }} />
      <div className={`${wrap} relative max-w-4xl py-16 text-center sm:py-24`}>
        <span className="sc-avatar inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"><Glyph name="cube" size={14} />{copy.eyebrow}</span>
        <h1 className="sr-only">{headline}</h1>
        <div className="mt-6" aria-hidden="true">
          {language === 'gu'
            ? <p className={`${ui.display} text-3xl leading-tight sm:text-4xl md:text-5xl lg:text-6xl`}>{copy.headline.slice(0, -1).join(' ')} <span style={{ color: 'var(--sc-accent-text)' }}>{copy.headline[copy.headline.length - 1]}</span></p>
            : <TypewriterEffect
              key={language}
              words={copy.headline.map((text, i) => ({ text, className: i === copy.headline.length - 1 ? 'text-[#e8c547]' : '' }))}
              className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-6xl"
              cursorClassName="h-7 bg-[#E8A93C] sm:h-9 md:h-11 lg:h-14"
            />}
        </div>
        <p className="sc-muted mx-auto mt-6 max-w-2xl text-sm leading-relaxed sm:text-base">
          <span className="block">{copy.sub1}</span>
          <span className="block">{copy.sub2}</span>
        </p>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">{ctas('lg', 'sm:min-w-40')}</div>
      </div>
    </GridBackground>

    {/* ---------- Features strip ---------- */}
    <section id="features" className="scroll-mt-20 py-16 sm:py-20" aria-label={copy.featuresHead.eyebrow}>
      <div className={wrap}><Heading {...copy.featuresHead} /></div>
      <InfiniteMovingCards key={language} items={features} className="mx-auto" />
    </section>

    {/* ---------- Roles ---------- */}
    <section id="roles" className="scroll-mt-20 py-16 sm:py-20" aria-label={copy.rolesHead.eyebrow}>
      <div className={wrap}>
        <Heading {...copy.rolesHead} />
        {isDesktop
          ? <StickyScroll content={stickyRoles} />
          : <div className="grid gap-4 sm:grid-cols-2">{copy.roles.map((role, i) => {
            const RoleIcon = ICONS[ROLE_ICONS[i]]
            return <article className={`${ui.card} p-5`} key={role.title}>
              <div className="sc-avatar grid size-11 place-items-center rounded-xl"><RoleIcon size={22} /></div>
              <h3 className="sc-text mt-4 text-lg font-semibold">{role.title}</h3>
              <p className="sc-muted mt-2 text-sm leading-relaxed">{role.text}</p>
              <ul className="mt-4 space-y-2">{role.bullets.map((bullet) => <li className="sc-muted flex items-start gap-2 text-sm" key={bullet}><span style={{ color: 'var(--sc-accent-text)' }}><Glyph name="check" size={16} /></span>{bullet}</li>)}</ul>
            </article>
          })}</div>}
      </div>
    </section>

    {/* ---------- How it works ---------- */}
    <section id="how" className="scroll-mt-20 py-16 sm:py-20" aria-label={copy.howHead.eyebrow}>
      <div className={wrap}>
        <Heading {...copy.howHead} />
        <div className="grid gap-4 md:grid-cols-3">{copy.steps.map((step, i) => <article className={`${ui.card} p-5 sm:p-6`} key={step.title}>
          <div className="flex items-center justify-between">
            <span className="sc-avatar grid size-9 place-items-center rounded-full text-sm font-bold tabular-nums">{i + 1}</span>
            <Badge kind={STEP_KINDS[i]}>{STEP_KINDS[i]}</Badge>
          </div>
          <h3 className="sc-text mt-4 text-lg font-semibold">{step.title}</h3>
          <p className="sc-muted mt-2 text-sm leading-relaxed">{step.text}</p>
        </article>)}</div>
      </div>
    </section>

    {/* ---------- CTA ---------- */}
    <section className="px-4 pb-16 sm:px-6 sm:pb-24">
      <div className={`${ui.card} relative mx-auto max-w-4xl overflow-hidden px-5 py-12 text-center sm:px-10 sm:py-16`} style={{ boxShadow: '0 30px 80px -40px var(--sc-accent-line)' }}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'radial-gradient(ellipse 70% 80% at 50% 0%, var(--sc-accent-soft), transparent 75%)' }} />
        {theme === 'dark' && <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"><Meteors number={10} className="bg-[#E8A93C] before:from-[#E8A93C]" /></div>}
        <div className="relative z-10">
          <h2 className={`${ui.display} text-2xl leading-tight sm:text-4xl`}>{copy.cta.title}</h2>
          <p className="sc-muted mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-base">{copy.cta.text}</p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">{ctas('lg', 'sm:min-w-40')}</div>
        </div>
      </div>
    </section>

    {/* ---------- Footer ---------- */}
    <footer style={{ borderTop: '1px solid var(--sc-border)', background: 'var(--sc-bar)' }}>
      <div className={`${wrap} flex flex-col items-center justify-between gap-4 py-8 sm:flex-row`}>
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <Logo />
          <p className="sc-subtle text-xs">© {CURRENT_YEAR} ServiceConnect. {copy.footer}</p>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm" aria-label="Footer">
          {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={goTo(id)} className="sc-muted hover:text-foreground">{label}</a>)}
          <Link to={dashboard || '/login'} className="sc-muted hover:text-foreground">{dashboard ? copy.dashboard : t('login')}</Link>
        </nav>
      </div>
    </footer>
  </div>
}