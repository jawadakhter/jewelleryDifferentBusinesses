import { useState } from 'react'
import { useAuth } from '../auth/context'
import BrandMark from '../components/BrandMark'

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
  }

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })
    : '—'

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__brand">
          <BrandMark size={28} />
          <span>Jewellery Business Portal</span>
        </div>
        <div className="topbar__user">
          <span className="avatar" aria-hidden="true">
            {user.name?.charAt(0).toUpperCase()}
          </span>
          <span className="topbar__name">{user.name}</span>
          <button type="button" className="btn btn--ghost" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </header>

      <main className="dashboard">
        <h1>Welcome, {user.name}</h1>
        <p className="dashboard__lead">You are signed in.</p>

        <section className="card" aria-labelledby="account-heading">
          <h2 id="account-heading">Your account</h2>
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
              <dd>{memberSince}</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  )
}
