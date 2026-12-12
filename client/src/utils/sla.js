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
 * terminal state. `slaDueAt`/status are authoritative here; a hypothetical
 * server-provided `isBreached` flag is ignored for terminal tickets.
 */
export function isBreached(ticket, now = Date.now()) {
  if (!ticket) return false
  if (CLOSED_STATUSES.has(ticket.status)) return false
  if (typeof ticket.isBreached === 'boolean') return ticket.isBreached
  if (!ticket.slaDueAt) return false
  return new Date(ticket.slaDueAt).getTime() < now
}

function formatDuration(ms) {
  const abs = Math.abs(ms)
  const seconds = Math.floor(abs / 1_000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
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
 * When a ticket entered its current terminal status, taken from the
 * activity log ("Status changed to Resolved"). `updatedAt` is wrong for
 * this — it moves on every later edit. Returns null when unknown.
 */
function terminalStatusTime(ticket) {
  const target = `Status changed to ${ticket.status}`
  const entries = Array.isArray(ticket.activityLog) ? ticket.activityLog : []
  const matches = entries.filter(
    (entry) => entry.action === target && entry.timestamp,
  )
  if (matches.length === 0) return null
  const last = matches[matches.length - 1]
  const time = new Date(last.timestamp).getTime()
  return Number.isNaN(time) ? null : time
}

/**
 * Human-readable SLA state for a ticket at a given moment:
 *   - still open:  "12h left"      (or "45m left", "2d 3h left")
 *   - overdue:     "Overdue by 3h" (paired with the BREACHED indicator)
 *   - resolved:    "Met SLA" / "Finished … past SLA" using the activity-log
 *                  time the ticket became Resolved/Closed (falls back to a
 *                  neutral "Closed" label when that time is unknown)
 *   - no due date: "No SLA set"
 */
export function formatSlaCountdown(ticket, now = Date.now()) {
  if (!ticket?.slaDueAt) return 'No SLA set'
  const due = new Date(ticket.slaDueAt).getTime()

  if (CLOSED_STATUSES.has(ticket.status)) {
    const finishedAt = terminalStatusTime(ticket)
    if (finishedAt === null) return 'Closed'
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
