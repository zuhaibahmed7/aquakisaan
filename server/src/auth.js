// Authentication: session cookies, httpOnly, scrypt-hashed passwords.
//
// The client never sees the token — it lives in an HttpOnly cookie set by the
// server, so it cannot be read or stolen by JavaScript. SameSite=Lax keeps it
// from being sent on cross-site requests.
import { getSession, getUserById, createSession, deleteSession } from './db.js';
import { randomToken } from './crypto.js';

export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const SESSION_COOKIE = 'ak_session';

// ---- Cookies -------------------------------------------------------------
export function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function setSessionCookie(res, token) {
  const secure = process.env.COOKIE_SECURE === 'true'; // enable when serving over HTTPS
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure ? '; Secure' : ''}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

// ---- Sessions ------------------------------------------------------------
/** Resolve the request's session (null if missing/expired). */
export function currentSession(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const session = getSession(token);
  if (!session) return null;
  if (new Date(session.expires_at) <= new Date()) return null;
  return session;
}

/** Express middleware: 401 unless a valid session exists. Sets req.userId. */
export function requireAuth(req, res, next) {
  const session = currentSession(req);
  if (!session) return res.status(401).json({ error: 'Authentication required' });
  req.userId = session.user_id;
  next();
}

/** Create a session for the user and store it in the response cookie. */
export function loginUser(res, userId) {
  const token = randomToken();
  createSession(token, userId);
  setSessionCookie(res, token);
}

export const currentUserId = (req) => req.userId ?? null;

export { getUserById };
