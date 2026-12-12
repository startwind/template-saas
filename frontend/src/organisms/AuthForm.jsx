import { Button } from '../atoms/Button';
import { FormField } from '../molecules/FormField';

export function AuthForm({ mode, busy, onSubmit, onChangeMode }) {
  return <>
    <form onSubmit={onSubmit}>
      <FormField label="Email address" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      {mode !== 'resend' && <FormField label="Password" name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 12 : undefined} required placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'} />}
      <Button disabled={busy}>{busy ? 'Please wait …' : mode === 'register' ? 'Create account' : mode === 'resend' ? 'Send link' : 'Sign in'}</Button>
    </form>
    <div className="links">
      {mode !== 'login' && <Button onClick={() => onChangeMode('login')}>Back to sign in</Button>}
      {mode === 'login' && <><Button onClick={() => onChangeMode('register')}>Create account</Button><Button onClick={() => onChangeMode('resend')}>Resend confirmation link</Button></>}
    </div>
  </>;
}
