import { useEffect, useState } from 'react'
import { api } from '../api'

const PAGE_SIZE = 8

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function initialsOf(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export default function UsersList({ currentUserId }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ users: [], total: 0, pageCount: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Debounce typing so each keystroke doesn't fire a request, and reset to the
  // first page whenever the term changes.
  const [term, setTerm] = useState('')
  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(id)
  }, [search])

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .users({ q: term, page, pageSize: PAGE_SIZE })
      .then((result) => {
        // A slower earlier request must not overwrite a newer response.
        if (!active) return
        setData(result)
        setError('')
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [term, page])

  const { users, total, pageCount } = data

  return (
    <section className="users">
      <header className="users-header">
        <h2>
          Registered users {!loading && <span className="count">{total}</span>}
        </h2>
        <input
          type="search"
          className="search"
          placeholder="Search name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search users"
        />
      </header>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="users-body" aria-busy={loading}>
        {loading && users.length === 0 ? (
          <p className="empty">Loading…</p>
        ) : users.length === 0 ? (
          <p className="empty">
            {term ? `No users match “${term}”.` : 'No users yet.'}
          </p>
        ) : (
          <ul className="user-rows">
            {users.map((user) => (
              <li key={user.id} className={user.id === currentUserId ? 'is-you' : undefined}>
                <span className="row-avatar" aria-hidden="true">
                  {initialsOf(user.name)}
                </span>
                <span className="row-main">
                  <span className="row-name">
                    {user.name}
                    {user.id === currentUserId && <span className="badge">You</span>}
                  </span>
                  <span className="row-email">{user.email}</span>
                </span>
                <span className="row-date">
                  <span className="row-date-label">Joined</span>
                  {formatDate(user.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pageCount > 1 && (
        <nav className="pager" aria-label="Users pagination">
          <button type="button" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>
            Previous
          </button>
          <span aria-live="polite">
            Page {page} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= pageCount}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  )
}
