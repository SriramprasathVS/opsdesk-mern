import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
  Timer,
} from 'lucide-react'

const CARD_DEFINITIONS = [
  { key: 'total', label: 'Total Tickets', icon: Layers },
  { key: 'Open', label: 'Open', icon: CircleDot },
  { key: 'In Progress', label: 'In Progress', icon: Loader2 },
  { key: 'Resolved', label: 'Resolved', icon: CheckCircle2 },
]

/**
 * KPI summary cards driven by GET /api/tickets/stats
 * ({ total, byStatus, overdueOpen }). The Breached SLA card turns red
 * only when overdueOpen > 0. Loading and error states are independent
 * of the ticket list so one failing request never blanks the page.
 */
export default function KpiCards({ stats, loading, error, onRetry }) {
  const breached = stats?.overdueOpen ?? 0

  if (loading && !stats) {
    return (
      <section className="kpi-grid" aria-label="Ticket summary">
        {CARD_DEFINITIONS.concat({ key: 'breached', label: 'Breached SLA' }).map(
          (card) => (
            <article className="kpi-card kpi-card--skeleton" key={card.key}>
              <span className="skeleton-line skeleton-line--short" />
              <span className="skeleton-line skeleton-line--value" />
            </article>
          ),
        )}
      </section>
    )
  }

  if (error && !stats) {
    return (
      <section className="kpi-error" role="alert">
        <AlertTriangle size={18} aria-hidden="true" />
        <p>
          <strong>Could not load ticket summary.</strong> {error.message}
        </p>
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" /> Retry
        </button>
      </section>
    )
  }

  const byStatus = stats?.byStatus ?? {}

  return (
    <>
      <section className="kpi-grid" aria-label="Ticket summary">
      {CARD_DEFINITIONS.map((card) => {
        const Icon = card.icon
        const value =
          card.key === 'total' ? (stats?.total ?? 0) : (byStatus[card.key] ?? 0)
        return (
          <article className="kpi-card" key={card.key}>
            <div className="kpi-card__icon" aria-hidden="true">
              <Icon size={18} />
            </div>
            <div>
              <p className="kpi-card__label">{card.label}</p>
              <p className="kpi-card__value">{value}</p>
            </div>
          </article>
        )
      })}

      <article
        className={
          breached > 0 ? 'kpi-card kpi-card--breached' : 'kpi-card'
        }
      >
        <div className="kpi-card__icon" aria-hidden="true">
          <Timer size={18} />
        </div>
        <div>
          <p className="kpi-card__label">Breached SLA</p>
          <p className="kpi-card__value">{breached}</p>
        </div>
        <span className="kpi-card__hint">
          <Clock size={12} aria-hidden="true" />
          {breached > 0 ? 'Needs attention' : 'All within SLA'}
        </span>
      </article>
      </section>
      {error && stats ? (
        <p className="inline-alert" role="alert">
          <AlertTriangle size={14} aria-hidden="true" />
          Summary refresh failed: {error.message}
          <button type="button" className="inline-alert__retry" onClick={onRetry}>
            Retry
          </button>
        </p>
      ) : null}
    </>
  )
}
