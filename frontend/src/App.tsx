import { useEffect, useState } from 'react'
import axios from 'axios'
import Keycloak from 'keycloak-js'
import './App.css'

const gatewayUrl = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8080'
const keycloakUrl = (import.meta.env.VITE_KEYCLOAK_URL as string | undefined) || 'http://localhost:8181'

const keycloak = new Keycloak({
  url: keycloakUrl,
  realm: 'fitness-app',
  clientId: 'oauth2-pkce-client',
})

interface Activity {
  id: string
  type: string
  duration: number
  caloriesBurned?: number
  startTime: string
}

interface Recommendation {
  id: string
  activityId: string
  type: string
  recommendation: string
}

const activityTypes = ['RUNNING', 'WALKING', 'CYCLING', 'SWIMMING', 'WEIGHT_TRAINING', 'YOGA', 'HIIT', 'CARDIO', 'STRECHING', 'SPORTS', 'ZUMBA', 'OTHER']

function App() {
  const [ready, setReady] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [authError, setAuthError] = useState('')
  const [activities, setActivities] = useState<Activity[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [type, setType] = useState('RUNNING')
  const [duration, setDuration] = useState(30)
  const [calories, setCalories] = useState(300)

  useEffect(() => {
    keycloak.init({ onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false })
      .then((loggedIn) => {
        setAuthenticated(loggedIn)
        setReady(true)
      })
      .catch(() => {
        setAuthError('Could not connect to Keycloak. Start the backend and configure the fitness-app realm.')
        setReady(true)
      })
  }, [])

  useEffect(() => {
    if (authenticated) void loadData()
  }, [authenticated])

  const api = () => axios.create({
    baseURL: gatewayUrl,
    headers: { Authorization: `Bearer ${keycloak.token}` },
  })

  async function loadData() {
    setLoading(true)
    try {
      const userId = keycloak.tokenParsed?.sub
      const [activityResponse, recommendationResponse] = await Promise.all([
        api().get<{ content: Activity[] }>('/api/activities?page=0&size=20'),
        api().get<Recommendation[]>(`/api/recommendations/user/${userId}`),
      ])
      setActivities(activityResponse.data.content || [])
      setRecommendations(recommendationResponse.data || [])
    } catch (error) {
      setMessage(axios.isAxiosError(error) ? (error.response?.data?.detail || error.message) : 'Could not load your fitness data.')
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">F</span> FITFLOW</div>
        {authenticated && (
          <div className="profile">
            <span>{keycloak.tokenParsed?.preferred_username || keycloak.tokenParsed?.name || 'Athlete'}</span>
            <button className="ghost-button" onClick={() => keycloak.logout()}>Sign out</button>
          </div>
        )}
      </header>

      {!ready ? (
        <main className="loading"><div className="spinner" /> Connecting to your account…</main>
      ) : !authenticated ? (
        <main className="auth-state">
          <h1>Sign in required</h1>
          <p>{authError}</p>
          <button className="primary-button" onClick={() => keycloak.login()}>Try sign in</button>
        </main>
      ) : (
        <main className="dashboard">
          <section className="welcome">
            <div>
              <p className="eyebrow">YOUR TRAINING SPACE</p>
              <h1>Good to see you.</h1>
              <p>Log a workout and track your fitness journey.</p>
            </div>
            <button className="refresh-button" onClick={loadData} disabled={loading}>↻ Refresh</button>
          </section>

          {message && <div className="notice">{message}</div>}

          <section className="stats-grid">
            <article><span>Activities</span><strong>{activities.length}</strong><small>Total logged</small></article>
            <article><span>Training time</span><strong>{activities.reduce((sum, item) => sum + item.duration, 0)} <em>min</em></strong><small>Recent workouts</small></article>
            <article><span>Calories</span><strong>{activities.reduce((sum, item) => sum + (item.caloriesBurned || 0), 0)}</strong><small>Estimated burn</small></article>
          </section>

          <div className="content-grid">
            <section className="card log-card">
              <h2>Log an activity</h2>
              <form onSubmit={async (event) => {
                event.preventDefault()
                setLoading(true)
                setMessage('')
                try {
                  await api().post('/api/activities', {
                    type,
                    duration,
                    caloriesBurned: calories,
                    startTime: new Date().toISOString().slice(0, 19),
                  })
                  setMessage('Activity logged successfully.')
                  await loadData()
                } catch (error) {
                  setMessage(axios.isAxiosError(error) ? 'Could not log the activity.' : 'Could not log the activity.')
                } finally {
                  setLoading(false)
                }
              }}>
                <label>Activity
                  <select value={type} onChange={(event) => setType(event.target.value)}>
                    {activityTypes.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}
                  </select>
                </label>
                <div className="form-row">
                  <label>Duration (minutes)<input type="number" min="1" value={duration} onChange={(event) => setDuration(Number(event.target.value))} /></label>
                  <label>Calories<input type="number" min="0" value={calories} onChange={(event) => setCalories(Number(event.target.value))} /></label>
                </div>
                <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Saving…' : 'Log activity'}</button>
              </form>
            </section>

            <section className="card recommendations-card">
              <h2>AI recommendations</h2>
              {recommendations.length === 0 ? (
                <div className="empty"><span>✦</span><p>New recommendations appear after you log an activity.</p></div>
              ) : recommendations.slice(0, 3).map((item) => (
                <article className="recommendation" key={item.id}><small>{item.type}</small><p>{item.recommendation}</p></article>
              ))}
            </section>
          </div>

          <section className="card activity-card">
            <h2>Recent activities</h2>
            {activities.length === 0 ? <p className="empty-text">No activities yet.</p> : (
              <div className="activity-list">
                {activities.map((item) => (
                  <article key={item.id}><div className="activity-icon">↗</div><div><strong>{item.type.replaceAll('_', ' ')}</strong><small>{new Date(item.startTime).toLocaleString()}</small></div><div className="activity-meta"><strong>{item.duration} min</strong><small>{item.caloriesBurned || 0} kcal</small></div></article>
                ))}
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  )
}

export default App
