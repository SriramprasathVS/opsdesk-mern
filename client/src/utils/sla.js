/**
 * Shared option lists. These mirror the backend enums in
 * server/models/Ticket.js and server/middleware/validateTicket.js exactly —
 * changing them here changes every select, badge, and filter at once.
 */
export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed']

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical']

export const CATEGORIES = ['Bug', 'Feature', 'Access', 'Infrastructure']

/** Filter dropdown sentinel: means "omit the param", never sent to the API. */
export const ALL = 'ALL'

const CLOSED_STATUSES = new Set(['Resolved', 'Closed'])

/**
 * A ticket breaches its SLA when its due time has passed and it is not in a
 * terminal state. Honors a server-provided `isBreached` flag if one ever
 * appears, otherwise computes from `slaDueAt`.
 */
export function isBreached(ticket, now = Date.now()) {
  if (!ticket) return false
  if (typeof ticket.isBreached === 'boolean') return ticket.isBreached
  if (CLOSED_STATUSES.has(ticket.status)) return false
  if (!ticket.slaDueAt) return false
  return new Date(ticket.slaDueAt).getTime() < now
}

function formatDuration(ms) {
  const abs = Math.abs(ms)
  const minutes = Math.floor(abs / 60_000)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    const rem = minutes % 60
    return rem ? `${hours}h ${rem}m` : `${hours}h`
  }
  const days = Math.floor(hours / 24)
  const remHours = hours % 24
  return remHours ? `${days}d ${remHours}h` : `${days}d`
}

/**
 * Human-readable SLA state for a ticket at a given moment:
 *   - still open:  "12h left"      (or "45m left", "2d 3h left")
 *   - overdue:     "Overdue by 3h" (paired with the BREACHED indicator)
 *   - resolved:    "Met SLA" / "Breached SLA" depending on due vs updatedAt
 *   - no due date: "No SLA set"
 */
export function formatSlaCountdown(ticket, now = Date.now()) {
  if (!ticket?.slaDueAt) return 'No SLA set'
  const due = new Date(ticket.slaDueAt).getTime()

  if (CLOSED_STATUSES.has(ticket.status)) {
    const finishedAt = ticket.updatedAt
      ? new Date(ticket.updatedAt).getTime()
      : now
    return finishedAt <= due
      ? `Met SLA · ${formatDuration(due - finishedAt)} to spare`
      : `Finished ${formatDuration(finishedAt - due)} past SLA`
  }

  const diff = due - now
  return diff >= 0
    ? `${formatDuration(diff)} left`
    : `Overdue by ${formatDuration(diff)}`
}

/** Short date label for table cells, e.g. "12 Jan, 4:30 pm". */
export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}
