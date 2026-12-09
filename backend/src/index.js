import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import nodemailer from 'nodemailer';
import { randomBytes, createHash } from 'node:crypto';

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
const appUrl = new URL(process.env.APP_URL || 'http://localhost:8080');
if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '16kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));
const mail = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'mailpit', port: Number(process.env.SMTP_PORT || 1025), secure: process.env.SMTP_SECURE === 'true', ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } } : {}) });
const hash = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(32).toString('hex');
const cookieOptions = { httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'lax', path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 };
const emailValid = email => typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const getCookie = req => (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('session='))?.slice(8);
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
// Browser requests that change state must originate from the configured frontend.
app.use('/api', (req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') !== appUrl.origin) return res.status(403).json({ error: 'Invalid request origin.' });
  next();
});
app.get('/api/health', asyncRoute(async (_req, res) => { await pool.query('SELECT 1'); res.json({ ok: true }); }));
app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body?.password;
  if (!emailValid(email) || typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ error: 'Enter a valid email and a password of at least 12 characters (maximum 72 UTF-8 bytes).' });
  const passwordHash = await bcrypt.hash(password, 12);
  const result = await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id', [email, passwordHash]);
  if (result.rowCount) {
    const raw = token();
    await pool.query("INSERT INTO verification_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '24 hours')", [result.rows[0].id, hash(raw)]);
    const link = new URL('/verify', appUrl); link.searchParams.set('token', raw);
    try { await mail.sendMail({ from: process.env.MAIL_FROM || 'SaaS Starter <hello@example.test>', to: email, subject: 'Please confirm your email address', text: `Welcome! Confirm your email address within 24 hours:\n\n${link.href}\n\nIf you did not sign up, please ignore this message.` }); }
    catch (err) { console.error('Verification email failed:', err.message); }
  }
  res.status(202).json({ message: 'If registration was possible, you will receive a confirmation email.' });
}));
app.post('/api/auth/resend', asyncRoute(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!emailValid(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  const result = await pool.query('SELECT id FROM users WHERE email = $1 AND verified_at IS NULL', [email]);
  if (result.rowCount) {
    const raw = token();
    await pool.query("INSERT INTO verification_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '24 hours')", [result.rows[0].id, hash(raw)]);
    const link = new URL('/verify', appUrl); link.searchParams.set('token', raw);
    try { await mail.sendMail({ from: process.env.MAIL_FROM || 'SaaS Starter <hello@example.test>', to: email, subject: 'Please confirm your email address', text: `Confirm your email address within 24 hours:\n\n${link.href}\n\nIf you did not sign up, please ignore this message.` }); }
    catch (err) { console.error('Verification email failed:', err.message); }
  }
  res.json({ message: 'If confirmation is pending, you will receive an email.' });
}));
app.post('/api/auth/verify', asyncRoute(async (req, res) => {
  const raw = req.body?.token;
  if (typeof raw !== 'string' || !/^[a-f0-9]{64}$/.test(raw)) return res.status(400).json({ error: 'The confirmation link is invalid or expired.' });
  const result = await pool.query(`WITH consumed AS (DELETE FROM verification_tokens WHERE token_hash = $1 AND expires_at > NOW() RETURNING user_id) UPDATE users SET verified_at = NOW() FROM consumed WHERE users.id = consumed.user_id RETURNING users.id`, [hash(raw)]);
  if (!result.rowCount) return res.status(400).json({ error: 'The confirmation link is invalid or expired.' });
  res.json({ message: 'Your email address has been confirmed. You can now sign in.' });
}));
app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body?.password;
  if (!emailValid(email) || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) return res.status(401).json({ error: 'Invalid email or password, or email address has not been confirmed.' });
  const result = await pool.query('SELECT id, email, password_hash, verified_at FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  const valid = await bcrypt.compare(password, user?.password_hash || '$2a$12$C6UzMDM.H6dfI/f/IKcEe.3P7Yk0n2A8p5LnWx7v8h.6m6P1RebDS');
  if (!user || !valid || !user.verified_at) return res.status(401).json({ error: 'Invalid email or password, or email address has not been confirmed.' });
  const raw = token();
  await pool.query("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')", [user.id, hash(raw)]);
  res.cookie('session', raw, cookieOptions).json({ user: { id: user.id, email: user.email } });
}));
app.get('/api/auth/me', asyncRoute(async (req, res) => {
  const raw = getCookie(req);
  if (!raw || !/^[a-f0-9]{64}$/.test(raw)) return res.status(401).json({ error: 'Not signed in.' });
  const result = await pool.query('SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > NOW()', [hash(raw)]);
  if (!result.rowCount) return res.status(401).json({ error: 'Not signed in.' });
  res.json({ user: result.rows[0] });
}));
app.post('/api/auth/logout', asyncRoute(async (req, res) => {
  const raw = getCookie(req);
  if (raw) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hash(raw)]);
  res.clearCookie('session', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Signed out.' });
}));
app.use((err, _req, res, _next) => { console.error(err); res.status(err.status === 400 ? 400 : 500).json({ error: 'The request could not be processed.' }); });
await pool.query(`CREATE TABLE IF NOT EXISTS users (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, verified_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS verification_tokens (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());`);
app.listen(3000, '0.0.0.0', () => console.log('API listening on port 3000'));
