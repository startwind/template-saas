import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

async function api(path, data) {
  const response = await fetch(`/api/auth/${path}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {});
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'An error occurred.');
  return body;
}
function App() {
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (location.pathname === '/verify') {
      const token = new URLSearchParams(location.search).get('token');
      history.replaceState(null, '', '/');
      api('verify', { token }).then(r => setMessage(r.message)).catch(e => setError(e.message)).finally(() => setLoading(false));
    } else api('me').then(r => setUser(r.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await api(mode, mode === 'resend' ? { email: form.get('email') } : { email: form.get('email'), password: form.get('password') });
      if (result.user) setUser(result.user); else { setMessage(result.message); setMode('login'); }
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function logout() { setBusy(true); setError(''); try { await api('logout', {}); setUser(null); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  const changeMode = next => { setMode(next); setError(''); setMessage(''); };
  return <main><section className="card"><div className="brand">✳ <span>SAAS STARTER</span></div>{loading ? <p>Loading …</p> : user ? <><div className="eyebrow">YOUR WORKSPACE</div><h1>Welcome aboard.</h1><p>You are signed in as <strong>{user.email}</strong>.</p>{error && <p role="alert" className="error">{error}</p>}<button onClick={logout} disabled={busy}>Sign out</button></> : <><div className="eyebrow">YOUR NEXT PROJECT STARTS HERE</div><h1>{mode === 'register' ? 'Create an account.' : mode === 'resend' ? 'Confirm your email.' : 'Welcome back.'}</h1><p>{mode === 'register' ? 'Create your account and confirm your email address.' : mode === 'resend' ? 'We will send you a new confirmation link.' : 'Sign in to your account.'}</p>{message && <p role="status" className="success">{message}</p>}{error && <p role="alert" className="error">{error}</p>}<form onSubmit={submit}><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>{mode !== 'resend' && <label>Password<input name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 12 : undefined} required placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'} /></label>}<button disabled={busy}>{busy ? 'Please wait …' : mode === 'register' ? 'Create account' : mode === 'resend' ? 'Send link' : 'Sign in'}</button></form><div className="links">{mode !== 'login' && <button onClick={() => changeMode('login')}>Back to sign in</button>}{mode === 'login' && <><button onClick={() => changeMode('register')}>Create account</button><button onClick={() => changeMode('resend')}>Resend confirmation link</button></>}</div></>}</section><footer>A foundation for your next idea.</footer></main>;
}
createRoot(document.getElementById('root')).render(<App />);
