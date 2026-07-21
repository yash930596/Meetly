import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  const { login } = useAuth(); const navigate = useNavigate()
  const submit = async e => { e.preventDefault(); setLoading(true); setError(''); try { const res = await api.post('/api/auth/login', form); login(res.data.user, res.data.token); navigate('/dashboard') } catch (err) { setError(err.response?.data?.message || 'Unable to sign in. Please try again.') } finally { setLoading(false) } }
  return <div className="auth-page"><aside className="auth-aside"><div className="brand"><span className="brand-mark">◉</span>Meetly</div><h1>Better meetings start with a better room.</h1><p>A focused place to connect face-to-face, share ideas, and make progress together.</p><div className="auth-points"><div><span>✓</span> Secure, password-protected accounts</div><div><span>✓</span> Real-time video powered by WebRTC</div><div><span>✓</span> Chat and screen sharing in every room</div></div></aside><main className="auth-form-wrap"><div className="auth-card"><div className="eyebrow">Welcome back</div><h2>Sign in to Meetly</h2><p>Use your account to enter your workspace.</p>{error && <div className="error-banner">{error}</div>}<form onSubmit={submit}><div className="field"><label>Email address</label><input type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="you@company.com" required /></div><div className="field"><label>Password</label><input type="password" value={form.password} onChange={e => setForm({...form,password:e.target.value})} placeholder="Your password" required /></div><button className="form-btn" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button></form><p className="auth-switch">New to Meetly? <Link to="/register">Create an account</Link></p></div></main></div>
}
export default Login
