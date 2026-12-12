import axios from 'axios'

// All requests go through the Vite dev proxy (see vite.config.js) in
// development; in production the client is served behind the same origin
// as /api. No absolute backend URL is hardcoded either way.
const client = axios.create({
  baseURL: '/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

/**
 * Normalize axios errors into a small, predictable shape:
 *   { status, message, fieldErrors }
 * The backend returns validation failures as
 *   { message: 'Validation failed', errors: { field: ['...'] } }
 * and other errors as { message: '...' }. Network failures (backend down)
 * have no response at all.
 */
function toApiError(error) {
  if (error?.response) {
    const { status, data } = error.response
    const fieldErrors = data?.errors ?? null
    const message =
      data?.message ||
      (status === 404
        ? 'The requested ticket was not found.'
        : 'Unexpected response from the server.')
    return { status, message, fieldErrors }
  }
  if (error?.code === 'ECONNABORTED') {
    return {
      status: 0,
      message: 'The request timed out. Please try again.',
      fieldErrors: null,
    }
  }
  return {
    status: 0,
    message: 'Cannot reach the server. Is the backend running on port 5000?',
    fieldErrors: null,
  }
}

async function request(promise) {
  try {
    const response = await promise
    return response.data
  } catch (error) {
    throw toApiError(error)
  }
}

/**
 * GET /api/tickets — build query params omitting empty / ALL values so the
 * backend treats them as "no filter". The backend's search param is `q`.
 */
export function fetchTickets({ status, priority, category, q } = {}) {
  const params = {}
  if (status && status !== 'ALL') params.status = status
  if (priority && priority !== 'ALL') params.priority = priority
  if (category && category !== 'ALL') params.category = category
  const term = q?.trim()
  if (term) params.q = term
  return request(client.get('/tickets', { params }))
}

/** GET /api/tickets/stats → { total, byStatus, overdueOpen } */
export function fetchStats() {
  return request(client.get('/tickets/stats'))
}

/** POST /api/tickets */
export function createTicket(payload) {
  return request(client.post('/tickets', payload))
}

/** PATCH /api/tickets/:id */
export function updateTicket(id, payload) {
  return request(client.patch(`/tickets/${id}`, payload))
}

/** DELETE /api/tickets/:id */
export function deleteTicket(id) {
  return request(client.delete(`/tickets/${id}`))
}
