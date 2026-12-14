import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'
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
import LandingNavbar from '../components/LandingNavbar'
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
  pulse: <path d="M3 12h4l2.5-7 5 14 2.5-7h4" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4V8Z" /><circle cx="12" cy="13" r="3.5" /></>,
  file: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
}

function Glyph({ name, size = 18, className = '' }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>{glyphs[name]}</svg>
}

const makeIcon = (name) => function GlyphIcon({ size, className }) {
  return <Glyph name={name} size={size} className={className} />
}
const ICONS = Object.fromEntries(Object.keys(glyphs).map((name) => [name, makeIcon(name)]))
const ROLE_ICONS = ['user', 'hammer', 'clipboard', 'building']
const ROLE_KINDS = ['student', 'worker', 'supervisor', 'head']
const HIGHLIGHT_ICONS = ['layers', 'pulse', 'upload', 'globe']
const FEATURE_ICONS = ['bolt', 'drop', 'wifi', 'hammer', 'alert', 'key', 'building']
const STEP_KINDS = ['SUBMITTED', 'ASSIGNED', 'COMPLETED']

/* ---------- page text (English + Gujarati) ---------- */
const COPY = {
  en: {
    nav: { features: 'Features', roles: 'Roles', how: 'How it works' },
    getStarted: 'Get started',
    dashboard: 'Go to dashboard',
    eyebrow: 'Hostel maintenance, simplified',
    visualAlt: 'A maintenance team repairing rooms inside a hostel building',
    headline: ['Smart', 'hostel', 'maintenance', 'for', 'colleges.'],
    sub: 'Report room issues in seconds, assign workers fast, and track every repair live.',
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
    heroPills: { fixed: { room: 'Room B-204', status: 'Fixed' }, assigned: { label: 'Urgent', status: 'Assigned' } },
    highlightsLabel: 'Key capabilities',
    highlights: [
      { title: '4 role workspaces', text: 'From students to system head' },
      { title: 'Real-time status', text: 'Every update, instantly' },
      { title: 'CSV college setup', text: 'Wings, floors and rooms' },
      { title: 'English & Gujarati', text: 'Switch language anytime' },
    ],
    previews: {
      student: { title: 'My request', issue: 'Ceiling fan not working', place: 'Wing B · Floor 2 · Room B-204', urgent: 'Urgent', steps: ['Submitted', 'Assigned', 'Completed'], photo: 'Photo attached', confirm: 'Confirm fixed', notSolved: 'Not solved' },
      worker: { title: 'Today’s jobs', count: '3 jobs', issue: 'Ceiling fan repair', place: 'Room B-204 · 10:30', urgent: 'Urgent', call: 'Call student', proof: 'Proof photo added', next: 'Leaking tap', nextPlace: 'Room A-112 · 12:15', scheduled: 'Scheduled' },
      supervisor: { title: 'Assign worker', issue: 'Ceiling fan · Room B-204', urgent: 'Urgent', onDuty: 'On duty', workers: [{ name: 'Ramesh', skill: 'Electrician' }, { name: 'Suresh', skill: 'Plumber' }], assign: 'Assign', keyLog: 'Key log', keyOut: 'Key out 10:42', keyBack: 'Returned 11:20' },
      head: { title: 'College setup', file: 'colleges.csv', rows: '124 rows', valid: '121 valid', fix: '3 to fix', error: 'Row 14 · Room number missing', email: 'Supervisor email', save: 'Save college' },
    },
  },
  gu: {
    nav: { features: 'સુવિધાઓ', roles: 'ભૂમિકાઓ', how: 'કેવી રીતે કામ કરે છે' },
    getStarted: 'શરૂ કરો',
    dashboard: 'ડૅશબોર્ડ પર જાઓ',
    eyebrow: 'હોસ્ટેલની જાળવણી, સરળ રીતે',
    visualAlt: 'હોસ્ટેલની ઇમારતમાં રૂમ રિપેર કરતી જાળવણી ટીમ',
    headline: ['કૉલેજો', 'માટે', 'સ્માર્ટ', 'હોસ્ટેલ', 'જાળવણી.'],
    sub: 'રૂમની સમસ્યા સેકન્ડોમાં નોંધાવો, વર્કરને ઝડપથી સોંપો અને દરેક રિપેર લાઇવ ટ્રૅક કરો.',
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
    heroPills: { fixed: { room: 'રૂમ B-204', status: 'ઠીક થયું' }, assigned: { label: 'તાત્કાલિક', status: 'સોંપાયું' } },
    highlightsLabel: 'મુખ્ય ક્ષમતાઓ',
    highlights: [
      { title: '4 ભૂમિકા વર્કસ્પેસ', text: 'વિદ્યાર્થીથી સિસ્ટમ હેડ સુધી' },
      { title: 'રિયલ-ટાઇમ સ્ટેટસ', text: 'દરેક અપડેટ તરત જ' },
      { title: 'CSV થી કૉલેજ સેટઅપ', text: 'વિંગ, માળ અને રૂમ' },
      { title: 'અંગ્રેજી અને ગુજરાતી', text: 'ગમે ત્યારે ભાષા બદલો' },
    ],
    previews: {
      student: { title: 'મારી વિનંતી', issue: 'સીલિંગ પંખો ચાલતો નથી', place: 'વિંગ B · માળ 2 · રૂમ B-204', urgent: 'તાત્કાલિક', steps: ['નોંધાયું', 'સોંપાયું', 'પૂર્ણ'], photo: 'ફોટો જોડ્યો', confirm: 'ઠીક થયું કન્ફર્મ કરો', notSolved: 'ઉકેલાયું નથી' },
      worker: { title: 'આજના કામ', count: '3 કામ', issue: 'સીલિંગ પંખો રિપેર', place: 'રૂમ B-204 · 10:30', urgent: 'તાત્કાલિક', call: 'વિદ્યાર્થીને કૉલ', proof: 'પુરાવાનો ફોટો ઉમેર્યો', next: 'નળ લીકેજ', nextPlace: 'રૂમ A-112 · 12:15', scheduled: 'શેડ્યૂલ થયેલ' },
      supervisor: { title: 'વર્કર સોંપો', issue: 'સીલિંગ પંખો · રૂમ B-204', urgent: 'તાત્કાલિક', onDuty: 'ડ્યુટી પર', workers: [{ name: 'રમેશ', skill: 'ઇલેક્ટ્રિશિયન' }, { name: 'સુરેશ', skill: 'પ્લમ્બર' }], assign: 'સોંપો', keyLog: 'ચાવી લૉગ', keyOut: 'ચાવી બહાર 10:42', keyBack: 'પરત 11:20' },
      head: { title: 'કૉલેજ સેટઅપ', file: 'colleges.csv', rows: '124 પંક્તિ', valid: '121 માન્ય', fix: '3 સુધારવી', error: 'પંક્તિ 14 · રૂમ નંબર ખૂટે છે', email: 'સુપરવાઇઝર ઇમેઇલ', save: 'કૉલેજ સાચવો' },
    },
  },
}

/* ---------- helpers ---------- */
const DESKTOP = '(min-width: 1024px)'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const CURRENT_YEAR = new Date().getFullYear()
const subscribeDesktop = (callback) => {
  const media = window.matchMedia(DESKTOP)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
const getDesktop = () => window.matchMedia(DESKTOP).matches
const useIsDesktop = () => useSyncExternalStore(subscribeDesktop, getDesktop, () => false)

const subscribeReducedMotion = (callback) => {
  const media = window.matchMedia(REDUCED_MOTION)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches
const useReducedMotion = () => useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false)

const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-6'
const STEP_STATES = ['done', 'now', 'todo']

/* Fades and slides content up once, when it first scrolls into view. No packages needed. */
function Reveal({ as: Component = 'div', delay = 0, className = '', children }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const [seen, setSeen] = useState(false)
  const canObserve = typeof IntersectionObserver !== 'undefined'
  const visible = seen || reduced || !canObserve

  useEffect(() => {
    const node = ref.current
    if (!node || visible) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true)
        observer.disconnect()
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  return <Component ref={ref} className={`sc-reveal ${visible ? 'is-in' : ''} ${className}`} style={delay ? { '--sc-delay': `${delay}ms` } : undefined}>{children}</Component>
}

function Heading({ eyebrow, title, text }) {
  return <Reveal className="mx-auto mb-10 max-w-2xl text-center">
    <p className="sc-crumb mb-3">{eyebrow}</p>
    <h2 className={`${ui.display} text-3xl leading-tight sm:text-4xl`}>{title}</h2>
    {text && <p className="sc-muted mt-3 text-sm leading-relaxed sm:text-base">{text}</p>}
  </Reveal>
}

function Logo() {
  return <Link to="/" className="flex items-center gap-2.5" aria-label="ServiceConnect">
    <span className="grid size-9 place-items-center rounded-xl" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)', color: 'var(--sc-accent-text)' }}><Glyph name="cube" size={20} /></span>
    <strong className="sc-text text-base font-bold tracking-tight">Service<span style={{ color: 'var(--sc-accent-text)' }}>Connect</span></strong>
  </Link>
}

/* ---------- mini UI previews (decorative, theme-aware) ---------- */
function Pill({ kind, icon, children }) {
  return <span className="sc-badge gap-1.5" data-kind={kind}>{icon && <Glyph name={icon} size={11} />}{children}</span>
}

function MiniWindow({ icon, title, meta, children }) {
  const MiniIcon = ICONS[icon]
  return <div aria-hidden="true" className="sc-mini w-full min-w-0 overflow-hidden rounded-2xl">
    <div className="flex items-center justify-between gap-3 px-4 py-3" style={{ borderBottom: '1px solid var(--sc-border)' }}>
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="sc-avatar grid size-8 shrink-0 place-items-center rounded-lg"><MiniIcon size={16} /></span>
        <strong className="sc-text truncate text-sm font-semibold">{title}</strong>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        {meta && <span className="sc-subtle text-[11px] font-medium">{meta}</span>}
        <span className="sc-live" />
      </div>
    </div>
    <div className="space-y-3 p-4">{children}</div>
  </div>
}

function StepDot({ state }) {
  if (state === 'done') return <span className="grid size-4 shrink-0 place-items-center rounded-full" style={{ background: 'var(--sc-accent)', color: 'var(--sc-on-accent)' }}><Glyph name="check" size={10} /></span>
  if (state === 'now') return <span className="size-4 shrink-0 rounded-full" style={{ border: '2px solid var(--sc-accent)', boxShadow: '0 0 0 3px var(--sc-accent-soft)' }} />
  return <span className="size-4 shrink-0 rounded-full" style={{ border: '2px solid var(--sc-border-strong)' }} />
}

function StudentPreview({ d }) {
  return <>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="sc-text text-sm font-semibold leading-snug">{d.issue}</p>
        <p className="sc-subtle mt-1 text-xs">{d.place}</p>
      </div>
      <Pill kind="URGENT">{d.urgent}</Pill>
    </div>
    <div className="flex items-center gap-2">
      {d.steps.map((label, i) => <Fragment key={label}>
        <span className="flex min-w-0 items-center gap-1.5">
          <StepDot state={STEP_STATES[i]} />
          <span className={`truncate text-[11px] font-medium ${i < 2 ? 'sc-text' : 'sc-subtle'}`}>{label}</span>
        </span>
        {i < d.steps.length - 1 && <span className="h-px min-w-3 flex-1" style={{ background: i === 0 ? 'var(--sc-accent)' : 'var(--sc-border-strong)' }} />}
      </Fragment>)}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <span className="sc-inner sc-muted inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium"><Glyph name="camera" size={13} />{d.photo}</span>
      <span className="sc-mini-btn sc-mini-btn-primary sm:ml-auto"><Glyph name="check" size={12} />{d.confirm}</span>
      <span className="sc-mini-btn sc-mini-btn-warn">{d.notSolved}</span>
    </div>
  </>
}

function WorkerPreview({ d }) {
  return <>
    <div className="rounded-xl p-3.5" style={{ background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="sc-text text-sm font-semibold leading-snug">{d.issue}</p>
          <p className="sc-muted mt-1 flex items-center gap-1.5 text-xs"><Glyph name="clock" size={12} />{d.place}</p>
        </div>
        <Pill kind="URGENT">{d.urgent}</Pill>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="sc-mini-btn sc-mini-btn-primary"><Glyph name="phone" size={12} />{d.call}</span>
        <Pill kind="COMPLETED" icon="camera">{d.proof}</Pill>
      </div>
    </div>
    <div className="sc-inner flex items-center justify-between gap-3 px-3.5 py-3 opacity-80">
      <div className="min-w-0">
        <p className="sc-text truncate text-xs font-semibold">{d.next}</p>
        <p className="sc-subtle mt-0.5 text-[11px]">{d.nextPlace}</p>
      </div>
      <Pill kind="SCHEDULED">{d.scheduled}</Pill>
    </div>
  </>
}

function SupervisorPreview({ d }) {
  return <>
    <div className="flex items-start justify-between gap-3">
      <p className="sc-text text-sm font-semibold leading-snug">{d.issue}</p>
      <Pill kind="URGENT">{d.urgent}</Pill>
    </div>
    <div className="space-y-2">
      {d.workers.map((worker, i) => <div key={worker.name} className="flex items-center gap-3 rounded-xl px-3 py-2" style={i === 0 ? { background: 'var(--sc-accent-soft)', border: '1px solid var(--sc-accent-line)' } : { background: 'var(--sc-inner)', border: '1px solid var(--sc-border)' }}>
        <span className="sc-avatar grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold">{Array.from(worker.name)[0]}</span>
        <span className="min-w-0 flex-1">
          <span className="sc-text block truncate text-xs font-semibold">{worker.name}</span>
          <span className="sc-subtle flex items-center gap-1.5 truncate text-[11px]"><span className="size-1.5 shrink-0 rounded-full" style={{ background: 'var(--b-completed)' }} />{worker.skill} · {d.onDuty}</span>
        </span>
        {i === 0 && <span className="sc-mini-btn sc-mini-btn-primary">{d.assign}</span>}
      </div>)}
    </div>
    <div className="sc-inner flex flex-wrap items-center gap-2 px-3 py-2.5">
      <span className="flex items-center gap-1.5" style={{ color: 'var(--sc-accent-text)' }}><Glyph name="key" size={14} /><span className="sc-muted text-xs font-semibold">{d.keyLog}</span></span>
      <span className="ml-auto flex flex-wrap gap-1.5">
        <Pill kind="SUBMITTED">{d.keyOut}</Pill>
        <Pill kind="COMPLETED">{d.keyBack}</Pill>
      </span>
    </div>
  </>
}

function HeadPreview({ d }) {
  return <>
    <div className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2" style={{ color: 'var(--sc-accent-text)' }}><Glyph name="file" size={16} /><span className="sc-text truncate text-sm font-semibold">{d.file}</span></span>
      <span className="sc-subtle shrink-0 text-xs tabular-nums">{d.rows}</span>
    </div>
    <div>
      <div className="flex h-2 overflow-hidden rounded-full" style={{ background: 'var(--sc-fill-2)' }}>
        <span style={{ width: '97%', background: 'var(--b-completed)' }} />
        <span style={{ width: '3%', background: 'var(--sc-orange)' }} />
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <Pill kind="COMPLETED" icon="check">{d.valid}</Pill>
        <Pill kind="NOT_SOLVED" icon="alert">{d.fix}</Pill>
      </div>
    </div>
    <div className="sc-inner flex items-center gap-2 px-3 py-2.5 text-xs" style={{ color: 'var(--sc-orange)' }}>
      <Glyph name="alert" size={14} /><span className="min-w-0 font-medium">{d.error}</span>
    </div>
    <div className="sc-inner flex items-center justify-between gap-3 px-3 py-2">
      <span className="min-w-0">
        <span className="sc-subtle block text-[10px] font-medium">{d.email}</span>
        <span className="sc-text block truncate text-xs font-semibold">supervisor@college.edu</span>
      </span>
      <span className="sc-mini-btn sc-mini-btn-primary">{d.save}</span>
    </div>
  </>
}

const PREVIEWS = { student: StudentPreview, worker: WorkerPreview, supervisor: SupervisorPreview, head: HeadPreview }

function RolePreview({ kind, icon, data }) {
  const Body = PREVIEWS[kind]
  return <MiniWindow icon={icon} title={data.title} meta={data.count}><Body d={data} /></MiniWindow>
}

function BulletChips({ bullets }) {
  return <ul className="flex flex-wrap gap-1.5">{bullets.map((bullet) => <li className="sc-muted inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium" style={{ background: 'var(--sc-fill-1)', border: '1px solid var(--sc-border)' }} key={bullet}>
    <span style={{ color: 'var(--sc-accent-text)' }}><Glyph name="check" size={12} /></span>{bullet}
  </li>)}</ul>
}

function RolePanel({ role, kind, icon, data }) {
  return <div className="w-full min-w-0 space-y-3">
    <RolePreview kind={kind} icon={icon} data={data} />
    <BulletChips bullets={role.bullets} />
  </div>
}

export default function LandingPage() {
  const user = useAuthStore((state) => state.user)
  const { language, t } = useLanguage()
  const { theme } = useTheme()
  const isDesktop = useIsDesktop()
  const copy = COPY[language] || COPY.en
  const dashboard = user ? rolePath(user.role) : null
  const headline = copy.headline.join(' ')

  const goTo = (id) => (event) => {
    event.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const links = [['features', copy.nav.features], ['roles', copy.nav.roles], ['how', copy.nav.how]]
  const features = copy.features.map((feature, i) => ({ title: feature.title, description: feature.text, icon: ICONS[FEATURE_ICONS[i]] }))
  const stickyRoles = copy.roles.map((role, i) => ({
    title: role.title,
    description: role.text,
    tag: role.tag,
    tagIcon: ICONS[ROLE_ICONS[i]],
    content: <RolePanel role={role} kind={ROLE_KINDS[i]} icon={ROLE_ICONS[i]} data={copy.previews[ROLE_KINDS[i]]} />,
  }))

  const ctas = (size, extra = '', outlineExtra = '') => dashboard
    ? <Button asChild size={size} className={extra}><Link to={dashboard}>{copy.dashboard}<Glyph name="arrow" size={16} /></Link></Button>
    : <>
      <Button asChild size={size} className={extra}><Link to="/login?mode=signup">{copy.getStarted}<Glyph name="arrow" size={16} /></Link></Button>
      <Button asChild size={size} variant="outline" className={`${extra} ${outlineExtra}`.trim()}><Link to="/login">{t('login')}</Link></Button>
    </>

  return <div className="sc-shell min-h-screen">
    <LandingNavbar links={links} copy={copy} onNavigate={goTo} />


    {/* ---------- Hero: centered text, then a wide glass-framed visual (slides up under the floating navbar on desktop) ---------- */}
    <div className="md:-mt-10">
      <GridBackground>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-80" style={{ backgroundImage: 'radial-gradient(ellipse 60% 100% at 50% 0%, var(--sc-accent-line), transparent 75%)', opacity: 0.55 }} />
          <div className="absolute left-1/2 top-[46%] h-[26rem] w-[80%] max-w-5xl -translate-x-1/2 rounded-full blur-3xl" style={{ background: 'radial-gradient(ellipse at center, var(--sc-accent-line), transparent 68%)', opacity: 0.45 }} />
        </div>
        <div className={`${wrap} relative flex flex-col items-center pb-14 pt-24 text-center sm:pb-16 sm:pt-28 md:pt-28 lg:pb-20 lg:pt-32`}>
          <span className="sc-avatar inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"><Glyph name="cube" size={14} />{copy.eyebrow}</span>
          <h1 className="sr-only">{headline}</h1>
          <div className="sc-headline mt-4 w-full max-w-5xl" aria-hidden="true">
            {language === 'gu'
              ? <p className={`${ui.display} text-balance text-3xl leading-tight sm:text-4xl lg:text-5xl`}>{copy.headline.slice(0, -1).join(' ')} <span className="sc-shimmer-text">{copy.headline[copy.headline.length - 1]}</span></p>
              : <TypewriterEffect
                key={language}
                words={copy.headline.map((text, i) => ({ text, className: i === copy.headline.length - 1 ? 'sc-shimmer-text' : '' }))}
                className="justify-center text-balance text-center text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:whitespace-nowrap lg:text-5xl"
                cursorClassName="sc-cursor h-7 sm:h-9 md:h-11 lg:h-12"
              />}
          </div>
          <p className="sc-muted mx-auto mt-5 max-w-3xl text-balance text-sm leading-relaxed sm:text-base lg:text-lg">{copy.sub}</p>
          <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">{ctas('lg', 'sm:min-w-40', 'sc-hero-outline')}</div>

          <div className="relative mt-12 w-full min-w-0 max-w-4xl sm:mt-14">
            <div aria-hidden="true" className="pointer-events-none absolute -inset-x-8 -inset-y-6 rounded-[3rem] opacity-80 blur-3xl" style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--sc-accent-line), transparent 68%)' }} />
            <div className="sc-glass sc-hero-frame relative rounded-3xl p-1.5 sm:p-2.5" style={{ boxShadow: '0 40px 90px -36px var(--sc-accent-line)' }}>
              <div className="sc-hero-shot relative aspect-[7/4] overflow-hidden rounded-[1.125rem] sm:aspect-[2/1] sm:rounded-[0.875rem]">
                <img src="/hero.jpg" width="1344" height="768" alt={copy.visualAlt} decoding="async" className="absolute inset-0 size-full object-cover object-center" />
              </div>
            </div>

            {/* floating status pills: inside the frame corners on phones, hovering just past them from sm up (clear of the building) */}
            <div aria-hidden="true" className="sc-glass sc-float-a absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold sm:-left-4 sm:top-10 sm:gap-2 sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs lg:-left-8">
              <span className="grid size-5 shrink-0 place-items-center rounded-full" style={{ background: 'color-mix(in srgb, var(--b-completed) 18%, transparent)', color: 'var(--b-completed)' }}><Glyph name="check" size={12} /></span>
              <span className="sc-text whitespace-nowrap">{copy.heroPills.fixed.room}</span>
              <span className="sc-subtle">·</span>
              <span className="whitespace-nowrap" style={{ color: 'var(--b-completed)' }}>{copy.heroPills.fixed.status}</span>
            </div>
            <div aria-hidden="true" className="sc-glass sc-float-b absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold sm:-right-4 sm:bottom-10 sm:gap-2 sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs lg:-right-8">
              <span className="sc-live" style={{ '--sc-live-color': 'var(--b-urgent)' }} />
              <span className="whitespace-nowrap" style={{ color: 'var(--b-urgent)' }}>{copy.heroPills.assigned.label}</span>
              <span className="sc-subtle">·</span>
              <span className="whitespace-nowrap" style={{ color: 'var(--b-assigned)' }}>{copy.heroPills.assigned.status}</span>
            </div>
          </div>
        </div>
      </GridBackground>
    </div>

    {/* ---------- Highlight strip ---------- */}
    <section className="relative z-10 -mt-4 px-4 sm:-mt-8 sm:px-6" aria-label={copy.highlightsLabel}>
      <Reveal className="mx-auto max-w-6xl">
        <ul className="sc-glass sc-strip list-none overflow-hidden rounded-2xl">
          {copy.highlights.map((item, i) => {
            const HighlightIcon = ICONS[HIGHLIGHT_ICONS[i]]
            return <li className="sc-strip-cell flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:gap-3.5 sm:p-5" key={item.title}>
              <span className="sc-avatar grid size-10 shrink-0 place-items-center rounded-xl"><HighlightIcon size={20} /></span>
              <span className="min-w-0">
                <strong className="sc-text block text-sm font-semibold leading-snug">{item.title}</strong>
                <span className="sc-muted mt-0.5 block text-xs leading-snug">{item.text}</span>
              </span>
            </li>
          })}
        </ul>
      </Reveal>
    </section>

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
            return <Reveal key={role.title} delay={(i % 2) * 100} className="min-w-0">
              <article className={`${ui.card} h-full p-5`}>
                <div className="flex items-center gap-3">
                  <div className="sc-avatar grid size-11 shrink-0 place-items-center rounded-xl"><RoleIcon size={22} /></div>
                  <h3 className="sc-text text-lg font-semibold">{role.title}</h3>
                </div>
                <p className="sc-muted mt-3 text-sm leading-relaxed">{role.text}</p>
                <div className="mt-4 space-y-3">
                  <RolePreview kind={ROLE_KINDS[i]} icon={ROLE_ICONS[i]} data={copy.previews[ROLE_KINDS[i]]} />
                  <BulletChips bullets={role.bullets} />
                </div>
              </article>
            </Reveal>
          })}</div>}
      </div>
    </section>

    {/* ---------- How it works: connected flow ---------- */}
    <section id="how" className="scroll-mt-20 py-16 sm:py-20" aria-label={copy.howHead.eyebrow}>
      <div className={wrap}>
        <Heading {...copy.howHead} />
        <div className="grid gap-4 md:grid-cols-3 md:gap-6 lg:gap-12">{copy.steps.map((step, i) => <Reveal key={step.title} delay={i * 120} className="relative min-w-0">
          <article className={`${ui.card} sc-lift h-full p-5 sm:p-6`}>
            <div className="flex items-center justify-between">
              <span className="sc-avatar grid size-10 place-items-center rounded-full text-sm font-bold tabular-nums" style={{ boxShadow: '0 0 0 4px var(--sc-accent-soft)' }}>{i + 1}</span>
              <Badge kind={STEP_KINDS[i]}>{STEP_KINDS[i]}</Badge>
            </div>
            <h3 className="sc-text mt-4 text-lg font-semibold">{step.title}</h3>
            <p className="sc-muted mt-2 text-sm leading-relaxed">{step.text}</p>
          </article>
          {i < copy.steps.length - 1 && <span aria-hidden="true" className="sc-connector hidden md:block md:w-6 lg:w-12" style={{ '--sc-ctr-delay': `${i * 1.1}s` }} />}
        </Reveal>)}</div>
      </div>
    </section>

    {/* ---------- CTA ---------- */}
    <section className="px-4 pb-16 sm:px-6 sm:pb-24">
      <Reveal className="mx-auto max-w-4xl">
        <div className={`${ui.card} relative overflow-hidden px-5 py-12 text-center sm:px-10 sm:py-16`} style={{ boxShadow: '0 30px 80px -40px var(--sc-accent-line)' }}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'radial-gradient(ellipse 70% 80% at 50% 0%, var(--sc-accent-soft), transparent 75%)' }} />
          {theme === 'dark' && <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"><Meteors number={10} className="bg-[#E8A93C] before:from-[#E8A93C]" /></div>}
          <div className="relative z-10">
            <h2 className={`${ui.display} text-2xl leading-tight sm:text-4xl`}>{copy.cta.title}</h2>
            <p className="sc-muted mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-base">{copy.cta.text}</p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">{ctas('lg', 'sm:min-w-40', 'sc-hero-outline')}</div>
          </div>
        </div>
      </Reveal>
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