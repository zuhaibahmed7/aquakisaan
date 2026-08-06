# AquaKisaan 💧

**AI-powered smart irrigation advisor for farmers in Pakistan.**

AquaKisaan tells a farmer **when** and **how much** to irrigate based on the weather
forecast, crop type, growth stage and estimated soil moisture — cutting water waste
while protecting yield. Built as a hackathon MVP for the **Bano Qabil AI Hackathon**
(Smart Agriculture track). Mobile-first, bilingual (English / اردو).

---

## ✨ Features

- **Farm setup** — farmer name, city search (offline Pakistani city list), crop
  (Wheat / Cotton / Sugarcane / Rice / Maize), field size (acres), growth stage.
- **Daily irrigation recommendation** — "Irrigate today: X mm" or "Skip irrigation —
  Y mm rain expected", with a fully transparent breakdown (ETo, Kc, ETc, rain) so
  judges can audit the logic.
- **Water savings estimator** — compares AquaKisaan's advice against a traditional
  fixed schedule (configurable) over the last 30 days; shows water saved, % saved and
  estimated cost saved (configurable PKR / 1000 L).
- **Urdu support** — full EN ⇄ اردو toggle, RTL layout, Urdu (Nastaliq) font, and a
  **text-to-speech** readout of the daily advice — real Urdu voices via the browser's
  Web Speech API when available, otherwise genuine Urdu MP3 audio streamed from a
  keyless backend TTS proxy.
- **History & trends** — last 7 days of advice + whether the farmer followed it, plus
  an ETo vs. rain trend chart (Recharts).
- **Demo-ready** — pre-seeded farmer profile (Wheat, Multan, Vegetative) and an
  offline weather fallback so the demo never breaks, even without internet.

## 🛠 Tech stack

| Layer     | Choice                                              |
| --------- | --------------------------------------------------- |
| Frontend  | React 18 + Vite + Tailwind CSS + Recharts + lucide  |
| Backend   | Node.js + Express                                   |
| Database  | SQLite via Node's built-in `node:sqlite` (no native deps) |
| Weather   | Open-Meteo (free, no API key) with offline fallback |
| Auth      | scrypt password hashing + httpOnly session cookies  |
| TTS       | Browser Web Speech (native Urdu voice) + keyless backend proxy |

## 🚀 Run it

> Requires **Node.js 22.5+** (uses the built-in `node:sqlite` module).

```bash
npm install
npm run dev
```

Then open **http://localhost:5173** — sign in with the demo account
(**demo** / **demo123**) to see the pre-seeded farmer (Wheat, Multan, Vegetative),
or click **Fill demo account** / **استعمال کریں** on the login screen. Create a new
account any time — each account gets its own farm, settings and history.

**Production mode** (single server serving both API + built UI on port 3001):

```bash
npm run build
npm start        # -> http://localhost:3001
```

**Reset the demo** (clears all accounts and reseeds the demo user):

```bash
del server\data\aquakisaan.db   # Windows
rm server/data/aquakisaan.db    # Linux/macOS
```

## 🔐 Authentication & accounts

- **Passwords** are hashed with Node's built-in **scrypt** (salt + hash, verified with
  constant-time comparison) — `server/src/crypto.js`.
- **Sessions** are httpOnly `ak_session` cookies (7-day TTL, `SameSite=Lax`,
  `Path=/`, `Secure` when `COOKIE_SECURE=true`) — `server/src/auth.js`.
- **Per-user data** — `farm`, `settings` and `irrigation_log` are scoped to the
  logged-in user; two accounts can never read or overwrite each other's data
  (verified by test).
- **Endpoints** — `/api/auth/register|login|logout|me` are public; everything else
  under `/api` (recommendation, farm, settings, history, TTS) requires a session and
  returns `401` otherwise.
- **Username policy** — 3–30 chars (`a–z A–Z 0–9 _`), **password 6–72 chars**;
  `<script>`-style input is rejected outright. Bad credentials return a generic `401`
  (no account enumeration); duplicate usernames → `409`.
- **Login abuse** — register/login are rate-limited separately (default
  **20 attempts / 15 min / IP**, override `AUTH_RATE_LIMIT_MAX`). Tested: 5 allowed,
  6th → `429`.

### Demo account

| Username | Password | Farm                          |
| -------- | -------- | ----------------------------- |
| `demo`   | `demo123`| Ahmad Khan · Wheat · Multan · 5 acres · Vegetative |

## 🔊 Urdu text-to-speech

- On devices with a **native Urdu voice** (mobile Chrome/Edge often have one), the
  app uses the browser's **Web Speech API** directly.
- Otherwise the client requests `GET /api/tts?lang=ur&text=…`, and the backend streams
  genuine Urdu MP3 audio through a **keyless** Google Translate TTS proxy (no API key,
  two fallback endpoints) — `server/src/tts.js`. If the proxy is unreachable, the
  client falls back to Web Speech so the Listen button never breaks.

## 🧮 How the recommendation works

1. **Weather** — Open-Meteo gives min/max temperature and precipitation for the farm's
   coordinates (`past_days` + forecast). If the live call fails, a realistic synthetic
   dataset (south-Punjab wheat-season climate) is used and flagged as "Offline demo data".

2. **Reference evapotranspiration ETo** — Hargreaves equation (needs only temperature):
   ```
   ETo = 0.0023 * (Tmean + 17.8) * sqrt(Tmax − Tmin) * Ra
   ```
   where **Ra** (extraterrestrial radiation, mm/day) is computed from latitude and
   day-of-year using **FAO-56 Equation 21** (`server/src/eto.js`).

3. **Crop coefficient Kc** — FAO-56 Table 12 published values, hardcoded for
   5 crops × 4 growth stages (`server/src/kc.js`).

4. **Crop water need** — `ETc = ETo × Kc`.

5. **Decision rule** (looks ahead 3 days):
   - cumulative forecast rain (3 days) ≥ cumulative ETc → **skip**
   - today's rain alone covers today's ETc → **skip**
   - otherwise → **irrigate today** by `max(ETc_today − rain_today, 0)`

6. **Volume** — mm depth is converted to litres for the farmer's field:
   `1 mm × 1 acre ≈ 4047 L`.

7. **Savings** — over 30 days: AquaKisaan volume = Σ max(ETc − rain, 0);
   traditional volume = (days ÷ interval) × fixed depth; savings = the difference
   (clamped at 0). Cost is a labelled **estimate** (water cost is configurable in
   Settings).

> Simplifications (documented for judges): soil moisture is **estimated** via the
> water-balance implied by ETc − rain (no IoT sensors); forecast rainfall is used at
> face value rather than an effective-rainfall factor.

## 📁 Project structure

```
aquakissan/
├─ package.json            # npm workspaces (server + client), `npm run dev`
├─ server/
│  └─ src/
│     ├─ index.js          # Express API + production static serving
│     ├─ db.js             # SQLite schema + migration + demo seed
│     ├─ auth.js           # session cookies, requireAuth middleware
│     ├─ crypto.js         # scrypt hashing, constant-time compare
│     ├─ tts.js            # keyless Urdu/English TTS proxy
│     ├─ eto.js            # Hargreaves ETo + FAO-56 Ra
│     ├─ kc.js             # FAO-56 Kc lookup table
│     ├─ weather.js        # Open-Meteo fetch + fallback
│     ├─ fallback-weather.js
│     ├─ recommend.js      # ETc, decision rule, savings math
│     ├─ validate.js       # server-side input validation/sanitization
│     └─ cities.js         # offline Pakistani city list
├─ client/
│  └─ src/
│     ├─ App.jsx           # auth boot + tab shell (Home / Savings / History / Settings)
│     ├─ i18n/             # EN + UR dictionaries + provider
│     ├─ components/       # TabBar, LangToggle, FarmForm
│     └─ views/            # Login, Onboarding, Home, Savings, History, Settings
└─ docs/superpowers/specs/ # design notes
```

## 🔒 Security hardening

Applied (OWASP-aligned, appropriate for a hackathon demo):

- **Input validation & sanitization** (`server/src/validate.js`) — every POST is
  validated server-side: free-text name is stripped of `<`/`>` and control chars and
  length-capped; crop/growth-stage/city are **whitelisted** against fixed lists;
  numeric fields (acres, lat/lng, water cost, baseline depth/interval) must be finite
  numbers within sane bounds (no negatives, no absurd magnitudes). Invalid input →
  `400` with a clear `details` array.
- **SQL injection** — all SQLite queries use **prepared/parameterized statements**
  (`node:sqlite`); no SQL is ever built by string concatenation.
- **XSS** — React's default escaping is used everywhere (no `dangerouslySetInnerHTML`);
  a **Content-Security-Policy** (`script-src 'self'`, `object-src 'none'`) is sent by
  the backend via `helmet`, plus `X-Content-Type-Options`, `X-Frame-Options`, etc.
- **Rate limiting** — `express-rate-limit` caps every `/api` endpoint
  (default 300 req / 15 min / IP; override with `RATE_LIMIT_MAX`). Tested: 5 allowed,
  6th request → `429`.
- **CORS** — restricted to `localhost:5173/3000/127.0.0.1:5173`, never `*`.
- **Error handling / glitch-proofing** — weather calls are wrapped with a
  **fallback to bundled demo data** if Open-Meteo is down (tested by simulating API
  failure); a React **error boundary** shows a friendly fallback instead of a white
  screen; a global Express error handler returns generic JSON (malformed JSON → `400`,
  oversized payload → `413`, never stack traces); ETo/Kc math is NaN/Infinity-guarded
  (missing temps, degenerate forecasts, extreme latitudes all tested).
- **Dependencies** — `npm audit` clean (0 vulnerabilities); versions pinned exactly.
- **No secrets** — no API keys in the codebase (Open-Meteo and the TTS proxy need
  none); `.env` is git-ignored for any future configuration.
- **Authentication** — scrypt password hashing, httpOnly session cookies, per-user
  data isolation, dedicated login rate limiter (see "Authentication & accounts").

### Environment overrides (all optional)

| Variable           | Purpose                                        |
| ------------------ | ---------------------------------------------- |
| `PORT`             | API port (default 3001)                        |
| `RATE_LIMIT_MAX`   | Requests per IP per 15 min (default 300)       |
| `AUTH_RATE_LIMIT_MAX` | Login/register attempts per IP per 15 min (default 20) |
| `COOKIE_SECURE`    | `true` sends session cookies with `Secure` (HTTPS) |
| `OPEN_METEO_URL`   | Override weather API base (useful for testing) |

### Production considerations (future work, not in hackathon scope)

- HTTPS/TLS (cookie `Secure` flag is ready via `COOKIE_SECURE=true`), session
  revocation/audit logging, account recovery.
- Note: only the language preference is stored in `localStorage` — no sensitive data.

## 🔮 Future work (not in this hackathon scope)

- Live IoT soil-moisture sensors instead of estimates
- SMS/voice alerts for low-literacy users
- Farmer marketplace & fertilizer/crop advisory
