import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'

const Dashboard = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [joinId, setJoinId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'ME'

  const handleLogout = () => { logout(); navigate('/login') }
  const handleNewMeeting = async () => {
    setLoading(true); setError('')
    try { const res = await api.post('/api/meetings/create'); navigate(`/meeting/${res.data.meetingId}`) }
    catch { setError('Unable to create a room. Check that the API server is running.') }
    finally { setLoading(false) }
  }
  const handleJoinMeeting = async () => {
    if (!joinId.trim()) return setError('Enter a meeting ID to continue.')
    setLoading(true); setError('')
    try { await api.get(`/api/meetings/validate/${joinId.trim()}`); navigate(`/meeting/${joinId.trim()}`) }
    catch { setError('That meeting could not be found or is no longer active.') }
    finally { setLoading(false) }
  }

  return <div className="app-shell">
    <header className="topnav"><div className="brand"><span className="brand-mark">◉</span>Meetly</div><div className="nav-user"><div className="avatar">{initials}</div><span>{user?.name}</span><button className="outline-btn" onClick={handleLogout}>Sign out</button></div></header>
    <main className="dashboard">
      <div className="hero-row"><div><div className="eyebrow">Your workspace</div><h1>Make every conversation count.</h1><p>Start a secure room, invite your team, and focus on the work that matters.</p></div></div>
      {error && <div className="error-banner">{error}</div>}
      <section className="meeting-actions">
        <article className="action-panel primary"><div className="panel-icon">▣</div><h2>Start an instant meeting</h2><p>Open a private room and share your link when you are ready.</p><button className="solid-btn" onClick={handleNewMeeting} disabled={loading}>{loading ? 'Creating room…' : 'Start meeting  →'}</button></article>
        <article className="action-panel"><div className="panel-icon">↗</div><h2>Join a meeting</h2><p>Enter the eight-character room ID shared by your host.</p><div className="join-row"><input type="text" placeholder="Room ID" value={joinId} onChange={(e) => setJoinId(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleJoinMeeting()} /><button onClick={handleJoinMeeting} disabled={loading}>{loading ? '…' : 'Join'}</button></div></article>
      </section>
      <section className="info-grid"><div className="surface"><div className="section-title"><h3>Designed for productive calls</h3><span>Included in every room</span></div><div className="feature-list"><div className="feature"><div className="feature-bullet">◌</div><div><strong>Live audio & video</strong><small>Peer-to-peer WebRTC calls with camera and mic controls.</small></div></div><div className="feature"><div className="feature-bullet">▤</div><div><strong>Built-in collaboration</strong><small>Use chat, reactions, participant list, and screen sharing.</small></div></div><div className="feature"><div className="feature-bullet">⌁</div><div><strong>Simple, secure access</strong><small>JWT-protected rooms with unique, shareable meeting IDs.</small></div></div></div></div><aside className="surface tips"><div className="section-title"><h3>Quick tip</h3><span>01 / 01</span></div><p>For the best call quality, use headphones and a stable connection. You can copy your invite link from the room header in one click.</p><code>Ready when you are</code></aside></section>
    </main>
  </div>
}

export default Dashboard
