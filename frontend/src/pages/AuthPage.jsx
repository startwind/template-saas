import { useEffect, useState } from 'react';
import { Button } from '../atoms/Button';
import { Notice } from '../atoms/Notice';
import { AuthForm } from '../organisms/AuthForm';
import { authRequest } from '../services/auth';
import { AuthLayout } from '../templates/AuthLayout';

export function AuthPage() {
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
      authRequest('verify', { token }).then(r => setMessage(r.message)).catch(e => setError(e.message)).finally(() => setLoading(false));
    } else authRequest('me').then(r => setUser(r.user)).catch(() => {}).finally(() => setLoading(false));
  }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await authRequest(mode, mode === 'resend' ? { email: form.get('email') } : { email: form.get('email'), password: form.get('password') });
      if (result.user) setUser(result.user); else { setMessage(result.message); setMode('login'); }
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function logout() { setBusy(true); setError(''); try { await authRequest('logout', {}); setUser(null); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  const changeMode = next => { setMode(next); setError(''); setMessage(''); };
  return <AuthLayout>{loading ? <p>Loading …</p> : user ? <>
    <div className="eyebrow">YOUR WORKSPACE</div><h1>Welcome aboard.</h1><p>You are signed in as <strong>{user.email}</strong>.</p>
    <Notice type="error">{error}</Notice><Button onClick={logout} disabled={busy}>Sign out</Button>
  </> : <>
    <div className="eyebrow">YOUR NEXT PROJECT STARTS HERE</div>
    <h1>{mode === 'register' ? 'Create an account.' : mode === 'resend' ? 'Confirm your email.' : 'Welcome back.'}</h1>
    <p>{mode === 'register' ? 'Create your account and confirm your email address.' : mode === 'resend' ? 'We will send you a new confirmation link.' : 'Sign in to your account.'}</p>
    <Notice type="success">{message}</Notice><Notice type="error">{error}</Notice>
    <AuthForm mode={mode} busy={busy} onSubmit={submit} onChangeMode={changeMode} />
  </>}</AuthLayout>;
}
