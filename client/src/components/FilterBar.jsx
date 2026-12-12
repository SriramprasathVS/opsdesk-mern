import { Plus, Search } from 'lucide-react'
import { ALL, CATEGORIES, PRIORITIES, STATUSES } from '../utils/sla.js'

/**
 * Search input + Status / Priority / Category dropdowns, wired to
 * GET /api/tickets (q, status, priority, category). ALL means "no filter"
 * and is never sent upstream.
 */
export default function FilterBar({
  search,
  status,
  priority,
  category,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onCategoryChange,
  onCreateClick,
}) {
  return (
    <section className="filter-bar" aria-label="Filter tickets">
      <div className="filter-bar__search">
        <Search size={16} className="filter-bar__search-icon" aria-hidden="true" />
        <label className="visually-hidden" htmlFor="ticket-search">
          Search tickets
        </label>
        <input
          id="ticket-search"
          type="search"
          value={search}
          placeholder="Search by title or description…"
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <div className="filter-bar__field">
        <label htmlFor="status-filter">Status</label>
        <select
          id="status-filter"
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
        >
          <option value={ALL}>All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-bar__field">
        <label htmlFor="priority-filter">Priority</label>
        <select
          id="priority-filter"
          value={priority}
          onChange={(event) => onPriorityChange(event.target.value)}
        >
          <option value={ALL}>All priorities</option>
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-bar__field">
        <label htmlFor="category-filter">Category</label>
        <select
          id="category-filter"
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
        >
          <option value={ALL}>All categories</option>
          {CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="btn btn--primary filter-bar__create"
        onClick={onCreateClick}
      >
        <Plus size={16} aria-hidden="true" /> New Ticket
      </button>
    </section>
  )
}
