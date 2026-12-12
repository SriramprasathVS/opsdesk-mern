import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import {
  createTicket,
  fetchStats,
  fetchTickets,
  updateTicket,
} from './api/tickets.js'
import { ALL } from './utils/sla.js'
import KpiCards from './components/KpiCards.jsx'
import FilterBar from './components/FilterBar.jsx'
import TicketTable from './components/TicketTable.jsx'
import CreateTicketModal from './components/CreateTicketModal.jsx'
import TicketDetailDrawer from './components/TicketDetailDrawer.jsx'
import './App.css'

/** Shared clock so every SLA countdown in the page ticks together. */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

/** Debounce a rapidly changing value (the search box) before refetching. */
function useDebouncedValue(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(id)
  }, [value, delayMs])
  // Imperative reset (used when clearing filters / after create) so the
  // debounced value cannot lag behind an emptied search box and cause a
  // stale-search refetch to supersede an explicit unfiltered one.
  const reset = useCallback((nextValue) => {
    setDebounced(nextValue)
  }, [])
  return [debounced, reset]
}

export default function App() {
  // List + stats data and their independent loading/error states.
  const [tickets, setTickets] = useState([])
  const [stats, setStats] = useState(null)
  const [ticketsLoading, setTicketsLoading] = useState(true)
  const [ticketsError, setTicketsError] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState(null)

  // Filters: status/priority/category default to ALL ("no filter").
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [priorityFilter, setPriorityFilter] = useState(ALL)
  const [categoryFilter, setCategoryFilter] = useState(ALL)
  const [debouncedSearch, resetDebouncedSearch] = useDebouncedValue(search)

  // Overlays: create modal and the selected ticket in the detail drawer.
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState(null)

  const now = useNow()

  // Guard against out-of-order responses when filters change quickly.
  // State is only ever settled from promise callbacks (never synchronously
  // in an effect); loading flags are raised by the event handlers below.
  const ticketsRequestRef = useRef(0)
  const statsRequestRef = useRef(0)

  // `overrides` lets post-mutation refreshes fetch with explicit params
  // (e.g. unfiltered after create) instead of the closure's current ones.
  const loadTickets = useCallback(
    (overrides) => {
      const requestId = ++ticketsRequestRef.current
      fetchTickets({
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        q: debouncedSearch,
        ...overrides,
      })
        .then((data) => {
          if (ticketsRequestRef.current !== requestId) return
          setTickets(Array.isArray(data) ? data : [])
          setTicketsError(null)
        })
        .catch((error) => {
          if (ticketsRequestRef.current !== requestId) return
          setTicketsError(error)
        })
        .finally(() => {
          if (ticketsRequestRef.current === requestId) {
            setTicketsLoading(false)
          }
        })
    },
    [statusFilter, priorityFilter, categoryFilter, debouncedSearch],
  )

  const loadStats = useCallback(() => {
    const requestId = ++statsRequestRef.current
    fetchStats()
      .then((data) => {
        if (statsRequestRef.current !== requestId) return
        setStats(data)
        setStatsError(null)
      })
      .catch((error) => {
        if (statsRequestRef.current !== requestId) return
        setStatsError(error)
      })
      .finally(() => {
        if (statsRequestRef.current === requestId) {
          setStatsLoading(false)
        }
      })
  }, [])

  useEffect(() => {
    loadTickets()
  }, [loadTickets])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  // Filter changes are user events, so the loading flag is set here rather
  // than inside the fetch effect. Mount loads rely on the initial `true`.
  const handleSearchChange = useCallback((value) => {
    setSearch(value)
    setTicketsLoading(true)
  }, [])

  const handleStatusChange = useCallback((value) => {
    setStatusFilter(value)
    setTicketsLoading(true)
  }, [])

  const handlePriorityChange = useCallback((value) => {
    setPriorityFilter(value)
    setTicketsLoading(true)
  }, [])

  const handleCategoryChange = useCallback((value) => {
    setCategoryFilter(value)
    setTicketsLoading(true)
  }, [])

  const retryTickets = useCallback(() => {
    setTicketsLoading(true)
    loadTickets()
  }, [loadTickets])

  const retryStats = useCallback(() => {
    setStatsLoading(true)
    loadStats()
  }, [loadStats])

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== ALL ||
    priorityFilter !== ALL ||
    categoryFilter !== ALL

  const clearFilters = useCallback(() => {
    setSearch('')
    resetDebouncedSearch('')
    setStatusFilter(ALL)
    setPriorityFilter(ALL)
    setCategoryFilter(ALL)
    setTicketsLoading(true)
  }, [resetDebouncedSearch])

  /** After any create/update/delete, list and KPIs both refresh. */
  const refreshAll = useCallback(() => {
    setTicketsLoading(true)
    setStatsLoading(true)
    loadTickets()
    loadStats()
  }, [loadTickets, loadStats])

  const handleCreate = useCallback(
    async (payload) => {
      const created = await createTicket(payload)
      // Reset filters, then fetch the unfiltered list explicitly — the
      // closure still holds pre-reset values, and no optimistic prepend is
      // needed since the refetch replaces the whole list atomically.
      clearFilters()
      setCreateOpen(false)
      setStatsLoading(true)
      setTicketsLoading(true)
      loadTickets({ status: ALL, priority: ALL, category: ALL, q: '' })
      loadStats()
      return created
    },
    [clearFilters, loadStats, loadTickets],
  )

  const handleUpdate = useCallback(
    async (id, payload) => {
      const updated = await updateTicket(id, payload)
      setSelectedTicket((current) =>
        current?._id === updated._id ? updated : current,
      )
      // Reconcile the list with the active filters: a ticket whose status
      // or priority was just changed may no longer match them. The refetch
      // replaces the rows; the drawer above already shows the saved ticket.
      setTicketsLoading(true)
      setStatsLoading(true)
      loadTickets()
      loadStats()
      return updated
    },
    [loadStats, loadTickets],
  )

  const handleDeleted = useCallback(
    (id) => {
      setTickets((current) => current.filter((ticket) => ticket._id !== id))
      setSelectedTicket((current) => (current?._id === id ? null : current))
      refreshAll()
    },
    [refreshAll],
  )

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>OpsDesk</h1>
          <p>Support ticket dashboard</p>
        </div>
      </header>

      <main className="app-main">
        <KpiCards
          stats={stats}
          loading={statsLoading}
          error={statsError}
          onRetry={retryStats}
        />

        <FilterBar
          search={search}
          status={statusFilter}
          priority={priorityFilter}
          category={categoryFilter}
          onSearchChange={handleSearchChange}
          onStatusChange={handleStatusChange}
          onPriorityChange={handlePriorityChange}
          onCategoryChange={handleCategoryChange}
          onCreateClick={() => setCreateOpen(true)}
        />

        {ticketsError && tickets.length > 0 ? (
          <p className="inline-alert" role="alert">
            <AlertTriangle size={14} aria-hidden="true" />
            Refresh failed: {ticketsError.message}
            <button
              type="button"
              className="inline-alert__retry"
              onClick={retryTickets}
            >
              Retry
            </button>
          </p>
        ) : null}

        <TicketTable
          tickets={tickets}
          loading={ticketsLoading}
          error={ticketsError}
          hasFilters={hasActiveFilters}
          now={now}
          onSelect={setSelectedTicket}
          onClearFilters={clearFilters}
          onRetry={retryTickets}
        />
      </main>

      {createOpen ? (
        <CreateTicketModal
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreate}
        />
      ) : null}

      {selectedTicket ? (
        <TicketDetailDrawer
          ticket={selectedTicket}
          now={now}
          onClose={() => setSelectedTicket(null)}
          onUpdate={handleUpdate}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  )
}
