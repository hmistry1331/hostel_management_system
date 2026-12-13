// kind: URGENT | NORMAL | SUBMITTED | ASSIGNED | SCHEDULED | IN_PROGRESS | COMPLETED | NOT_SOLVED | CANCELLED
// Colors are set in index.css so they follow light/dark mode.
export default function Badge({ children, kind }) {
  return <span className="sc-badge" data-kind={kind}>{children}</span>
}