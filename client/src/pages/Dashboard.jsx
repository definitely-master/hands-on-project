import { useAuth } from '../AuthContext.jsx'

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <main className="auth-page">
      <section className="auth-card dashboard">
        <div className="avatar" aria-hidden="true">
          {initials}
        </div>
        <h1>Hi, {user.name.split(' ')[0]}</h1>
        <p className="subtitle">You are signed in.</p>

        <dl className="details">
          <div>
            <dt>Name</dt>
            <dd>{user.name}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
          </div>
        </dl>

        <button className="primary" type="button" onClick={signOut}>
          Sign out
        </button>
      </section>
    </main>
  )
}
