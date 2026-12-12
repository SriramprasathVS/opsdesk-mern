import { AlertTriangle, Clock, Inbox, RefreshCw, SearchX } from 'lucide-react'
import {
  formatDateTime,
  formatSlaCountdown,
  isBreached,
} from '../utils/sla.js'

const STATUS_BADGE_CLASS = {
  Open: 'badge--status-open',
  'In Progress': 'badge--status-progress',
  Resolved: 'badge--status-resolved',
  Closed: 'badge--status-closed',
}

export function StatusBadge({ status }) {
  const className = STATUS_BADGE_CLASS[status] ?? 'badge--status-closed'
  return <span className={`badge ${className}`}>{status}</span>
}

export function PriorityBadge({ priority }) {
  const slug = String(priority ?? 'medium').toLowerCase()
  return <span className={`badge badge--priority-${slug}`}>{priority}</span>
}

function SlaCell({ ticket, now }) {
  const breached = isBreached(ticket, now)
  const closed = ticket.status === 'Resolved' || ticket.status === 'Closed'

  if (breached) {
    return (
      <span className="sla sla--breached" title={formatSlaCountdown(ticket, now)}>
        <AlertTriangle size={13} aria-hidden="true" />
        BREACHED
        <span className="sla__detail">{formatSlaCountdown(ticket, now)}</span>
      </span>
    )
  }

  return (
    <span
      className={closed ? 'sla sla--closed' : 'sla'}
      title={ticket.slaDueAt ? `Due ${formatDateTime(ticket.slaDueAt)}` : undefined}
    >
      <Clock size={13} aria-hidden="true" />
      {formatSlaCountdown(ticket, now)}
    </span>
  )
}

/**
 * Ticket list. The title in each row is a real button (and the whole row
 * is clickable) opening the detail drawer. Loading shows skeleton rows;
 * empty distinguishes "no tickets at all" from "filters matched nothing";
 * errors offer a retry without discarding the page chrome.
 */
export default function TicketTable({
  tickets,
  loading,
  error,
  hasFilters,
  now,
  onSelect,
  onClearFilters,
  onRetry,
}) {
  if (loading && tickets.length === 0) {
    return (
      <div className="table-wrap" aria-busy="true" aria-label="Loading tickets">
        <table className="ticket-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th>Created</th>
              <th>SLA</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>
                {Array.from({ length: 7 }).map((__, cell) => (
                  <td key={cell}>
                    <span className="skeleton-line skeleton-line--cell" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  if (error && tickets.length === 0) {
    return (
      <div className="state-card" role="alert">
        <AlertTriangle size={28} aria-hidden="true" />
        <h2>Couldn’t load tickets</h2>
        <p>{error.message}</p>
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" /> Try again
        </button>
      </div>
    )
  }

  if (tickets.length === 0) {
    return hasFilters ? (
      <div className="state-card">
        <SearchX size={28} aria-hidden="true" />
        <h2>No tickets match your filters</h2>
        <p>Try a different search term, or clear the filters to see everything.</p>
        <button type="button" className="btn btn--primary" onClick={onClearFilters}>
          Clear filters
        </button>
      </div>
    ) : (
      <div className="state-card">
        <Inbox size={28} aria-hidden="true" />
        <h2>No tickets yet</h2>
        <p>Create your first ticket with “New Ticket” and it will appear here.</p>
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table className="ticket-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Category</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Assignee</th>
            <th>Created</th>
            <th>SLA</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr
              key={ticket._id}
              className="ticket-row"
              onClick={() => onSelect(ticket)}
            >
              <td className="ticket-row__title">
                <button
                  type="button"
                  className="ticket-row__open"
                  aria-label={`Open ticket: ${ticket.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onSelect(ticket)
                  }}
                >
                  {ticket.title}
                </button>
                {ticket.description ? (
                  <span className="ticket-row__preview">{ticket.description}</span>
                ) : null}
              </td>
              <td>{ticket.category}</td>
              <td>
                <StatusBadge status={ticket.status} />
              </td>
              <td>
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td>{ticket.assignee || 'Unassigned'}</td>
              <td className="ticket-row__date">{formatDateTime(ticket.createdAt)}</td>
              <td>
                <SlaCell ticket={ticket} now={now} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {loading ? <p className="table-refreshing">Refreshing…</p> : null}
    </div>
  )
}
