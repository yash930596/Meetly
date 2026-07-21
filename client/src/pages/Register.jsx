import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const Register = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '' }); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  const { login } = useAuth(); const navigate = useNavigate()
  const submit = async e => { e.preventDefault(); if (form.password.length < 6) return setError('Use at least 6 characters for your password.'); setLoading(true); setError(''); try { const res = await api.post('/api/auth/register', form); login(res.data.user, res.data.token); navigate('/dashboard') } catch (err) { setError(err.response?.data?.message || 'Unable to create your account.') } finally { setLoading(false) } }
  return <div className="auth-page"><aside className="auth-aside"><div className="brand"><span className="brand-mark">◉</span>Meetly</div><h1>A calmer place to bring people together.</h1><p>Create your workspace in seconds and move your next conversation forward.</p><div className="auth-points"><div><span>✓</span> Instant, shareable meeting rooms</div><div><span>✓</span> Collaboration features built in</div><div><span>✓</span> Your data stays protected</div></div></aside><main className="auth-form-wrap"><div className="auth-card"><div className="eyebrow">Get started</div><h2>Create your account</h2><p>It only takes a minute to join Meetly.</p>{error && <div className="error-banner">{error}</div>}<form onSubmit={submit}><div className="field"><label>Full name</label><input value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="Alex Morgan" required /></div><div className="field"><label>Email address</label><input type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="you@company.com" required /></div><div className="field"><label>Password</label><input type="password" value={form.password} onChange={e => setForm({...form,password:e.target.value})} placeholder="At least 6 characters" required /></div><button className="form-btn" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button></form><p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p></div></main></div>
}
export default Register
