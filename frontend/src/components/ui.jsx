/* Shared design tokens for the ServiceConnect theme. Styles live in index.css (sc-* classes). */

// Kept so existing pages that import it do not break. Fonts and animations now live in index.css.
export function FontImport() {
  return null
}

export const ui = {
  display: 'sc-display',
  card: 'sc-card',
  inner: 'sc-inner',
  label: 'sc-label',
  input: 'sc-input',
  select: 'sc-input sc-select',
  filter: 'sc-filter',
  textarea: 'sc-input sc-textarea',
  file: 'sc-file',
  btn: 'sc-btn sc-btn-primary',
  btnGhost: 'sc-btn sc-btn-ghost',
  btnGreen: 'sc-btn sc-btn-green',
  btnOrange: 'sc-btn sc-btn-orange',
  th: 'px-3 py-3 font-semibold',
  td: 'px-3 py-3',
  notice: 'sc-notice p-3 text-sm',
}

export function Shell({ max = 'max-w-[1100px]', children }) {
  return <div className="sc-shell">
    <div className={`mx-auto ${max} px-4 py-6 sm:px-8 sm:py-8`}>{children}</div>
  </div>
}

export function PageHeader({ crumb, title, text }) {
  return <header className="mb-6 sm:mb-8">
    <p className="sc-crumb mb-2">{crumb}</p>
    <h1 className={`${ui.display} text-[clamp(26px,4vw,32px)] leading-tight`}>{title}</h1>
    {text && <p className="sc-muted mt-2 max-w-xl text-sm leading-relaxed">{text}</p>}
  </header>
}