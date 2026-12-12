import { useRef, useState } from 'react'
import { AlertTriangle, Loader2, X } from 'lucide-react'
import { CATEGORIES, PRIORITIES } from '../utils/sla.js'
import { useDialog } from '../hooks/useDialog.js'

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Bug',
  priority: 'Medium',
  assignee: '',
}

/**
 * Create Ticket modal. Submits to POST /api/tickets via the parent's
 * onCreate. On a 400 the backend's per-field errors render under their
 * fields (and the summary line at the top), input is preserved, and the
 * modal stays open.
 */
export default function CreateTicketModal({ onClose, onCreate }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const titleRef = useRef(null)
  const panelRef = useDialog({
    onClose,
    onEscapeBlocked: () => submitting,
    initialFocusRef: titleRef,
  })

  const updateField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }))
    // Clear that field's server error as soon as the user edits it.
    setFieldErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setFormError(null)
    setFieldErrors({})

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      priority: form.priority,
    }
    // Omit an empty assignee so the backend default ("Unassigned") applies.
    if (form.assignee.trim()) payload.assignee = form.assignee.trim()

    try {
      await onCreate(payload)
    } catch (error) {
      setSubmitting(false)
      // A plain-message 400 from Mongoose ("Path `title` is required.")
      // names the field; route it to that field when recognizable.
      const matchedField = ['title', 'description', 'category'].find((name) =>
        new RegExp(`\`${name}\`|'${name}'|${name}`).test(error.message ?? ''),
      )
      if (error.fieldErrors) {
        setFieldErrors(error.fieldErrors)
        setFormError('Please fix the highlighted fields and try again.')
      } else if (matchedField) {
        setFieldErrors({ [matchedField]: [error.message] })
        setFormError(null)
      } else {
        setFormError(error.message)
      }
    }
  }

  const renderFieldError = (name) => {
    const messages = fieldErrors[name]
    if (!messages?.length) return null
    return (
      <p className="field-error" id={`create-${name}-error`} role="alert">
        {messages.join(' ')}
      </p>
    )
  }

  const fieldProps = (name, required = false) => ({
    'aria-invalid': Boolean(fieldErrors[name]),
    ...(fieldErrors[name]
      ? { 'aria-describedby': `create-${name}-error` }
      : {}),
    ...(required ? { required: true, 'aria-required': true } : {}),
  })

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose()
      }}
    >
      <div
        className="modal"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        tabIndex={-1}
      >
        <div className="modal__header">
          <h2 id="create-ticket-title">Create Ticket</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={onClose}
            disabled={submitting}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {formError ? (
          <p className="form-alert" role="alert">
            <AlertTriangle size={15} aria-hidden="true" /> {formError}
          </p>
        ) : null}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="create-title">
              Title <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              id="create-title"
              ref={titleRef}
              type="text"
              value={form.title}
              maxLength={120}
              placeholder="Short summary of the issue"
              onChange={(event) => updateField('title', event.target.value)}
              disabled={submitting}
              {...fieldProps('title', true)}
            />
            {renderFieldError('title')}
          </div>

          <div className="form-field">
            <label htmlFor="create-description">
              Description{' '}
              <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <textarea
              id="create-description"
              value={form.description}
              rows={4}
              placeholder="What happened? Steps to reproduce, impact, context…"
              onChange={(event) =>
                updateField('description', event.target.value)
              }
              disabled={submitting}
              {...fieldProps('description', true)}
            />
            {renderFieldError('description')}
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="create-category">
                Category{' '}
                <span className="required-mark" aria-hidden="true">*</span>
              </label>
              <select
                id="create-category"
                value={form.category}
                onChange={(event) =>
                  updateField('category', event.target.value)
                }
                disabled={submitting}
                {...fieldProps('category', true)}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {renderFieldError('category')}
            </div>

            <div className="form-field">
              <label htmlFor="create-priority">Priority</label>
              <select
                id="create-priority"
                value={form.priority}
                onChange={(event) =>
                  updateField('priority', event.target.value)
                }
                disabled={submitting}
                {...fieldProps('priority')}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
              {renderFieldError('priority')}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="create-assignee">Assignee</label>
            <input
              id="create-assignee"
              type="text"
              value={form.assignee}
              placeholder="Unassigned if left blank"
              onChange={(event) => updateField('assignee', event.target.value)}
              disabled={submitting}
              {...fieldProps('assignee')}
            />
            {renderFieldError('assignee')}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="spin" aria-hidden="true" />
                  Creating…
                </>
              ) : (
                'Create Ticket'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
