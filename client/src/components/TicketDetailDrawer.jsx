import { useState } from 'react'
import {
  AlertTriangle,
  Clock,
  Loader2,
  Trash2,
  X,
} from 'lucide-react'
import { deleteTicket } from '../api/tickets.js'
import {
  PRIORITIES,
  STATUSES,
  formatDateTime,
  formatSlaCountdown,
  isBreached,
} from '../utils/sla.js'
import { useDialog } from '../hooks/useDialog.js'
import { PriorityBadge, StatusBadge } from './TicketTable.jsx'

const DELETE_CONFIRM_MESSAGE =
  'Delete this ticket permanently? This cannot be undone.'

const RESOLVED_NOTE_REQUIRED =
  'A resolution note is required when marking a ticket Resolved.'

const NOTE_ALREADY_RESOLVED =
  'This ticket is already Resolved, so its resolution note can no longer be changed — the backend only saves a note together with the Resolved transition.'

/**
 * Detail drawer for one ticket. An agent can change status, priority, and
 * assignee, add a resolutionNote (only sent — and only accepted by the
 * backend — together with a Resolved status), or delete the ticket. Saves
 * PATCH only the fields that actually changed; failures render inline.
 */
export default function TicketDetailDrawer({
  ticket,
  now,
  onClose,
  onUpdate,
  onDeleted,
}) {
  const [status, setStatus] = useState(ticket.status)
  const [priority, setPriority] = useState(ticket.priority)
  const [assignee, setAssignee] = useState(ticket.assignee || '')
  const [resolutionNote, setResolutionNote] = useState(
    ticket.resolutionNote || '',
  )
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)
  const [noteError, setNoteError] = useState(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [savedMessage, setSavedMessage] = useState(null)

  // Re-seed the form whenever a different ticket is opened. Uses the
  // render-phase "adjust state when a prop changes" pattern: React
  // re-renders immediately with the new values before painting.
  const ticketId = ticket._id
  const [seededTicketId, setSeededTicketId] = useState(ticketId)
  if (seededTicketId !== ticketId) {
    setSeededTicketId(ticketId)
    setStatus(ticket.status)
    setPriority(ticket.priority)
    setAssignee(ticket.assignee || '')
    setResolutionNote(ticket.resolutionNote || '')
    setError(null)
    setNoteError(null)
    setConfirmingDelete(false)
    setSavedMessage(null)
  }

  const panelRef = useDialog({
    onClose,
    onEscapeBlocked: () => saving || deleting,
  })

  const breached = isBreached(ticket, now)
  const busy = saving || deleting
  const resolving = status === 'Resolved'
  // A note can only be persisted in the same PATCH that transitions the
  // ticket into Resolved. On an already-Resolved ticket the field is
  // shown read-only (its saved value is displayed above) rather than
  // inviting an edit the backend would silently drop.
  const alreadyResolved = ticket.status === 'Resolved'
  const noteEditable = resolving && !alreadyResolved
  const trimmedAssignee = assignee.trim()
  const trimmedNote = resolutionNote.trim()

  const handleSave = async (event) => {
    event.preventDefault()
    setError(null)
    setSavedMessage(null)

    const statusChanged = status !== ticket.status
    const priorityChanged = priority !== ticket.priority
    const assigneeChanged = trimmedAssignee !== (ticket.assignee || '')
    const noteChanged =
      noteEditable && trimmedNote !== (ticket.resolutionNote || '')

    // The backend only persists a resolutionNote in the same request that
    // sets status=Resolved, and requires it for that transition.
    if (statusChanged && resolving && !trimmedNote) {
      setNoteError(RESOLVED_NOTE_REQUIRED)
      return
    }
    setNoteError(null)

    if (!statusChanged && !priorityChanged && !assigneeChanged && !noteChanged) {
      setSavedMessage('No changes to save.')
      return
    }

    const payload = {}
    if (statusChanged) payload.status = status
    if (priorityChanged) payload.priority = priority
    // A blank assignee means "Unassigned" in the UI; send that literal so
    // the stored value matches what the agent sees.
    if (assigneeChanged) payload.assignee = trimmedAssignee || 'Unassigned'
    if (statusChanged && resolving && noteEditable && trimmedNote) {
      payload.resolutionNote = trimmedNote
    }

    setSaving(true)
    try {
      await onUpdate(ticket._id, payload)
      setSavedMessage('Changes saved.')
    } catch (saveError) {
      const fieldNote = saveError.fieldErrors?.resolutionNote?.join(' ')
      if (
        saveError.status === 400 &&
        (fieldNote || saveError.message?.includes('resolutionNote'))
      ) {
        setNoteError(fieldNote || RESOLVED_NOTE_REQUIRED)
      } else {
        setError(saveError.message)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setError(null)
    setDeleting(true)
    try {
      await deleteTicket(ticket._id)
      onDeleted(ticket._id)
    } catch (deleteError) {
      setDeleting(false)
      setError(deleteError.message)
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose()
      }}
    >
      <aside
        className="drawer"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-detail-title"
        tabIndex={-1}
      >
        <div className="drawer__header">
          <div className="drawer__title-group">
            <h2 id="ticket-detail-title">{ticket.title}</h2>
            <div className="drawer__badges">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="badge badge--neutral">{ticket.category}</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close details"
            onClick={onClose}
            disabled={busy}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer__body">
          {breached ? (
            <p className="drawer-sla drawer-sla--breached">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>
                <strong>BREACHED</strong> — {formatSlaCountdown(ticket, now)}
                {ticket.slaDueAt ? ` (due ${formatDateTime(ticket.slaDueAt)})` : ''}
              </span>
            </p>
          ) : (
            <p className="drawer-sla">
              <Clock size={15} aria-hidden="true" />
              <span>
                SLA: {formatSlaCountdown(ticket, now)}
                {ticket.slaDueAt ? ` · due ${formatDateTime(ticket.slaDueAt)}` : ''}
              </span>
            </p>
          )}

          <section className="drawer-section">
            <h3>Description</h3>
            <p className="drawer-description">
              {ticket.description || 'No description provided.'}
            </p>
          </section>

          <dl className="drawer-meta">
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(ticket.createdAt)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(ticket.updatedAt)}</dd>
            </div>
            <div>
              <dt>Assignee</dt>
              <dd>{ticket.assignee || 'Unassigned'}</dd>
            </div>
          </dl>

          {ticket.resolutionNote ? (
            <section className="drawer-section">
              <h3>Resolution note</h3>
              <p className="drawer-description">{ticket.resolutionNote}</p>
            </section>
          ) : null}

          {Array.isArray(ticket.activityLog) && ticket.activityLog.length > 0 ? (
            <section className="drawer-section">
              <h3>Activity</h3>
              <ul className="activity-log">
                {ticket.activityLog.map((entry, index) => (
                  <li key={`${entry.timestamp ?? index}-${index}`}>
                    <span>{entry.action}</span>
                    <time>{formatDateTime(entry.timestamp)}</time>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {error ? (
            <p className="form-alert" role="alert">
              <AlertTriangle size={15} aria-hidden="true" /> {error}
            </p>
          ) : null}
          {savedMessage ? (
            <p className="form-success" role="status">
              {savedMessage}
            </p>
          ) : null}

          <form className="form" onSubmit={handleSave} noValidate>
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="detail-status">Status</label>
                <select
                  id="detail-status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value)
                    setNoteError(null)
                    setSavedMessage(null)
                  }}
                  disabled={busy}
                >
                  {STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="detail-priority">Priority</label>
                <select
                  id="detail-priority"
                  value={priority}
                  onChange={(event) => {
                    setPriority(event.target.value)
                    setSavedMessage(null)
                  }}
                  disabled={busy}
                >
                  {PRIORITIES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="detail-assignee">Assignee</label>
              <input
                id="detail-assignee"
                type="text"
                value={assignee}
                placeholder="Unassigned if left blank"
                onChange={(event) => {
                  setAssignee(event.target.value)
                  setSavedMessage(null)
                }}
                disabled={busy}
              />
            </div>

            <div className="form-field">
              <label htmlFor="detail-resolution-note">
                Resolution note{' '}
                {resolving ? (
                  <span className="required-mark" aria-hidden="true">*</span>
                ) : null}
              </label>
              <textarea
                id="detail-resolution-note"
                value={resolutionNote}
                rows={3}
                placeholder={
                  resolving
                    ? 'Required — describe how this was resolved'
                    : 'Available when the ticket is marked Resolved'
                }
                onChange={(event) => {
                  setResolutionNote(event.target.value)
                  setNoteError(null)
                  setSavedMessage(null)
                }}
                aria-invalid={Boolean(noteError)}
                aria-describedby={
                  noteError
                    ? 'detail-resolution-note-error'
                    : 'detail-resolution-note-hint'
                }
                required={noteEditable}
                aria-required={noteEditable || undefined}
                disabled={busy || !noteEditable}
              />
              <p className="field-hint" id="detail-resolution-note-hint">
                {alreadyResolved
                  ? NOTE_ALREADY_RESOLVED
                  : resolving
                    ? 'The backend requires — and only saves — a resolution note together with the Resolved status.'
                    : `Switch the status to Resolved to add a resolution note; a note typed while the ticket stays ${ticket.status} would not be saved.`}
              </p>
              {noteError ? (
                <p
                  className="field-error"
                  id="detail-resolution-note-error"
                  role="alert"
                >
                  {noteError}
                </p>
              ) : null}
            </div>

            <div className="drawer-actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={busy}
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  'Save changes'
                )}
              </button>
            </div>
          </form>

          <section className="drawer-danger">
            <h3>Danger zone</h3>
            {confirmingDelete ? (
              <div className="delete-confirm">
                <p>{DELETE_CONFIRM_MESSAGE}</p>
                <div className="delete-confirm__actions">
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    {deleting ? (
                      <>
                        <Loader2 size={15} className="spin" aria-hidden="true" />
                        Deleting…
                      </>
                    ) : (
                      <>
                        <Trash2 size={15} aria-hidden="true" /> Yes, delete
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn--danger-outline"
                onClick={() => setConfirmingDelete(true)}
                disabled={busy}
              >
                <Trash2 size={15} aria-hidden="true" /> Delete ticket
              </button>
            )}
          </section>
        </div>
      </aside>
    </div>
  )
}
