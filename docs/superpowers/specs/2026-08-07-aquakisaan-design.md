# AquaKisaan — Design Notes

Date: 2026-08-07

## Summary

Mobile-first bilingual (EN/Urdu) smart-irrigation advisor for smallholder farmers in
Pakistan. Single demo user, no auth, no IoT — soil moisture is estimated.

## Key decisions

- **Stack:** React 18 + Vite + Tailwind + Recharts client; Express server; SQLite via
  Node's built-in `node:sqlite` (zero native deps → no build tools needed on judge
  machines). Weather from Open-Meteo (no API key) with bundled offline fallback.
- **Dev workflow:** npm workspaces + `concurrently` → `npm run dev` starts API
  (:3001) and Vite (:5173, proxying `/api`). Production: `vite build`, then Express
  serves `client/dist` on :3001.
- **Recommendation engine:** Hargreaves ETo → FAO-56 Kc → ETc = ETo × Kc →
  3-day rain-vs-need decision rule. Numbers always shown transparently.
- **Savings:** 30-day comparison vs. configurable fixed schedule; cost is a labelled
  estimate.
- **Demo:** pre-seeded profile (Ahmad Khan, Wheat, Multan, Vegetative, 5 acres) plus
  synthetic fallback weather shaped like the south-Punjab season.
- **i18n:** simple flat-key JSON dictionaries (en/ur) + context provider; RTL + Urdu
  Nastaliq font when Urdu selected; Web Speech API for audio readout.
- **Out of scope:** auth, payments, SMS, real sensors — noted as future work.

## API

- `GET/POST /api/farm`, `GET /api/cities?q=`, `GET/POST /api/settings`
- `GET /api/recommendation`, `GET /api/history`, `POST /api/log`, `GET /api/savings`

## Verification

- All API endpoints exercised via HTTP checks (live + fallback weather).
- `vite build` passes; all app modules transform through Vite dev server.
- Production static serving confirmed on :3001.
