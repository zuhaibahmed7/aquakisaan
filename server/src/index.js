// AquaKisaan API server (Express).
//
//   Public (no auth):
//     POST /api/auth/register          -> create account, logs you in
//     POST /api/auth/login             -> { username, password } -> session cookie
//     POST /api/auth/logout            -> ends the session
//     GET  /api/auth/me                -> { user, farm } or 401
//     GET  /api/health
//
//   Protected (session cookie required):
//     GET  /api/farm | POST /api/farm  -> the authenticated user's farm profile
//     GET  /api/cities?q=              -> searchable Pakistani city list
//     GET  /api/settings | POST /api/settings
//     GET  /api/recommendation         -> today's irrigation advice + breakdown
//     GET  /api/history                -> last 7 days + whether the farmer followed
//     POST /api/log                    -> { date, followed }
//     GET  /api/savings                -> water/cost savings vs. traditional schedule
//     GET  /api/tts?lang=ur&text=...   -> keyless TTS proxy (Urdu/English mp3)

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  db, getFarm, saveFarm, getSettings, saveSettings, getLogs, saveLog,
  getUserByUsername, getUserById, createUser
} from './db.js';
import {
  currentSession, requireAuth, loginUser, parseCookies, clearSessionCookie
} from './auth.js';
import { hashPassword, verifyPassword } from './crypto.js';
import { searchCities } from './cities.js';
import { getDailyWeather } from './weather.js';
import { validateFarm, validateSettings, validateLog, validateAuth } from './validate.js';
import { getTtsAudio } from './tts.js';
import {
  buildDailySeries, recommend, recommendPastDay, mmToLitres
} from './recommend.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// ---- Security headers (helmet) ------------------------------------------
// Content-Security-Policy restricts scripts to same-origin only. The built
// client ships a single bundled script (no inline code), so `script-src 'self'`
// works without breaking the app. Fonts/styles from Google's CDN are allowed.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'", 'https:', "'unsafe-inline'"], // React/recharts inline style attributes
      fontSrc: ["'self'", 'https:', 'data:'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'", 'https://api.open-meteo.com'],
      mediaSrc: ["'self'", 'data:'], // TTS audio is same-origin (/api/tts)
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      baseUri: ["'self'"]
    }
  }
}));

// ---- CORS: restrict to the local dev origin, never a wildcard -------------
// (In dev the browser actually talks to Vite's proxy = same-origin, so this is
//  defence-in-depth for anyone calling the API directly from a browser page.)
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
  credentials: true // allow the httpOnly session cookie on direct API calls
}));

// ---- Rate limiting: cap requests per IP so nothing (accidental or malicious)
//      can hammer the API and take the demo down -----------------------------
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 300, // 300 req / 15 min / IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please slow down.' }
}));

// Stricter limit on credential endpoints to slow brute-force attempts.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20, // 20 login/register / 15 min / IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts — try again later.' }
});

app.use(express.json({ limit: '10kb' })); // reject oversized payloads (413)

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const publicUser = ({ id, username }) => ({ id, username });

// ===========================================================================
//  AUTH (public)
// ===========================================================================
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/register', authLimiter, (req, res) => {
  const { errors, value } = validateAuth(req.body);
  if (errors) return res.status(400).json({ error: 'Invalid credentials', details: errors });

  if (getUserByUsername(value.username)) {
    return res.status(409).json({ error: 'Username already taken' });
  }
  const info = createUser(value.username, hashPassword(value.password));
  const userId = Number(info.lastInsertRowid);
  loginUser(res, userId);
  res.status(201).json({ user: publicUser(getUserById(userId)), farm: getFarm(userId) });
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const { errors, value } = validateAuth(req.body);
  if (errors) return res.status(400).json({ error: 'Invalid credentials', details: errors });

  const user = getUserByUsername(value.username);
  if (!user || !verifyPassword(value.password, user.password_hash)) {
    // Generic message — no account enumeration.
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  loginUser(res, user.id);
  res.json({ user: publicUser(user), farm: getFarm(user.id) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = parseCookies(req).ak_session;
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const session = currentSession(req);
  if (!session) return res.status(401).json({ error: 'Authentication required' });
  const user = getUserById(session.user_id);
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  res.json({ user: publicUser(user), farm: getFarm(user.id) });
});

// Everything below /api requires a valid session.
app.use('/api', requireAuth);

// ===========================================================================
//  FARM
// ===========================================================================
app.get('/api/farm', (req, res) => res.json({ farm: getFarm(req.userId) }));

app.post('/api/farm', (req, res) => {
  const { errors, value } = validateFarm(req.body);
  if (errors) return res.status(400).json({ error: 'Invalid farm profile', details: errors });
  saveFarm(req.userId, value);
  res.json({ farm: getFarm(req.userId) });
});

// ===========================================================================
//  CITIES
// ===========================================================================
app.get('/api/cities', (req, res) => {
  res.json({ cities: searchCities(req.query.q || '') });
});

// ===========================================================================
//  SETTINGS
// ===========================================================================
app.get('/api/settings', (req, res) => res.json({ settings: getSettings(req.userId) }));

app.post('/api/settings', (req, res) => {
  const { errors, value } = validateSettings(req.body);
  if (errors) return res.status(400).json({ error: 'Invalid settings', details: errors });
  saveSettings(req.userId, value);
  res.json({ settings: getSettings(req.userId) });
});

// ===========================================================================
//  RECOMMENDATION
// ===========================================================================
const PAST_DAYS = 7;
const FORECAST_DAYS = 5;

app.get('/api/recommendation', wrap(async (req, res) => {
  const farm = getFarm(req.userId);
  if (!farm) return res.status(400).json({ error: 'Set up your farm first' });
  const { daily, source } = await getDailyWeather(farm.lat, farm.lng, PAST_DAYS, FORECAST_DAYS);
  const series = buildDailySeries(daily, farm.lat, farm.crop, farm.stage);
  const rec = recommend(series, PAST_DAYS);
  res.json({
    farm,
    source,
    recommendation: {
      ...rec,
      volumeLiters: mmToLitres(rec.amountMm, farm.acres)
    }
  });
}));

// ===========================================================================
//  HISTORY
// ===========================================================================
app.get('/api/history', wrap(async (req, res) => {
  const farm = getFarm(req.userId);
  if (!farm) return res.status(400).json({ error: 'Set up your farm first' });
  const { daily, source } = await getDailyWeather(farm.lat, farm.lng, PAST_DAYS, FORECAST_DAYS);
  const series = buildDailySeries(daily, farm.lat, farm.crop, farm.stage);
  const logMap = new Map(getLogs(req.userId).map((l) => [l.date, !!l.followed]));

  const days = series.slice(0, PAST_DAYS).map((day) => {
    const r = recommendPastDay(day);
    return {
      ...day,
      action: r.action,
      amountMm: r.amountMm,
      volumeLiters: mmToLitres(r.amountMm, farm.acres),
      followed: logMap.has(day.date) ? logMap.get(day.date) : null
    };
  });

  res.json({ days, source });
}));

app.post('/api/log', (req, res) => {
  const { errors, value } = validateLog(req.body);
  if (errors) return res.status(400).json({ error: 'Invalid log entry', details: errors });
  saveLog(req.userId, value.date, value.followed);
  res.json({ ok: true });
});

// ===========================================================================
//  SAVINGS
// ===========================================================================
// Baseline: farmers traditionally irrigate a FIXED amount every N days,
// regardless of the weather. We compare that against what AquaKisaan suggests
// over the last 30 days. Water cost is a rough user-configurable estimate.
const SAVINGS_WINDOW_DAYS = 30;

app.get('/api/savings', wrap(async (req, res) => {
  const farm = getFarm(req.userId);
  if (!farm) return res.status(400).json({ error: 'Set up your farm first' });
  const settings = getSettings(req.userId);
  const { daily, source } = await getDailyWeather(farm.lat, farm.lng, SAVINGS_WINDOW_DAYS, 1);
  const series = buildDailySeries(daily, farm.lat, farm.crop, farm.stage).slice(0, SAVINGS_WINDOW_DAYS);

  const aiMm = +series.reduce((acc, d) => acc + Math.max(d.etc - d.rain, 0), 0).toFixed(1);

  const irrigations = Math.floor(SAVINGS_WINDOW_DAYS / settings.baseline_interval_days) || 1;
  const traditionalMm = +(irrigations * settings.baseline_depth_mm).toFixed(1);

  const aiVolumeL = mmToLitres(aiMm, farm.acres);
  const traditionalVolumeL = mmToLitres(traditionalMm, farm.acres);
  const savedL = Math.max(traditionalVolumeL - aiVolumeL, 0);
  const percent = traditionalVolumeL > 0 ? Math.round((savedL / traditionalVolumeL) * 100) : 0;
  const costPkr = Math.round((savedL / 1000) * settings.water_cost_per_1000l);

  res.json({
    windowDays: SAVINGS_WINDOW_DAYS,
    source,
    farm,
    settings,
    ai: { mm: aiMm, volumeL: aiVolumeL },
    traditional: { mm: traditionalMm, volumeL: traditionalVolumeL, irrigations },
    saved: { volumeL: savedL, percent, costPkr }
  });
}));

// ===========================================================================
//  TTS (text-to-speech proxy, protected)
// ===========================================================================
app.get('/api/tts', wrap(async (req, res) => {
  const lang = req.query.lang === 'ur' ? 'ur' : 'en';
  const text = String(req.query.text || '').slice(0, 300);
  if (!text) return res.status(400).json({ error: 'text query param required' });
  try {
    const audio = await getTtsAudio(text, lang);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(audio);
  } catch (err) {
    console.warn('[tts]', err.message);
    res.status(502).json({ error: 'TTS unavailable — your device will use its own voice' });
  }
}));

// ===========================================================================
//  PRODUCTION STATIC / 404 / ERRORS
// ===========================================================================
const distDir = path.join(__dirname, '..', '..', 'client', 'dist');

// Unknown API paths get a clean JSON 404 (never the SPA HTML page).
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

// Never leak stack traces or DB internals to the client. Malformed JSON and
// oversized bodies become clean 4xx responses; everything else is a generic
// 500 with details logged server-side only.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large' });
  }
  console.error('[server]', err);
  res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => {
  console.log(`\n  AquaKisaan API  ->  http://localhost:${PORT}\n`);
});
