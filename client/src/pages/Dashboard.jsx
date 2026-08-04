import { useAuth } from '../AuthContext.jsx'
import UsersList from '../components/UsersList.jsx'

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <main className="dashboard-page">
      <header className="account-bar">
        <div className="avatar" aria-hidden="true">
          {initials}
        </div>
        <div className="account-meta">
          <h1>Hi, {user.name.split(' ')[0]}</h1>
          <p className="subtitle">{user.email}</p>
        </div>
        <button className="secondary" type="button" onClick={signOut}>
          Sign out
        </button>
      </header>

      <UsersList currentUserId={user.id} />
    </main>
  )
}
