// Deterministic synthetic weather used ONLY when the live Open-Meteo API is
// unreachable (e.g., no internet during a demo). Mirrors the exact shape of
// Open-Meteo's daily response so downstream code never changes.
//
// Climate is modelled as a realistic wheat-season (Nov-Mar) week in south
// Punjab: warm days, cool nights, mostly dry, with a couple of rain events —
// one in the recent past (drives the savings chart) and one ~3 days ahead.

import { dayOfYear } from './eto.js';

/** Build a fallback daily series of `pastDays` past + 1 today + `forecastDays` future. */
export function buildFallbackWeather(pastDays, forecastDays) {
  const out = { time: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_sum: [] };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const total = pastDays + 1 + forecastDays;

  for (let i = 0; i < total; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + (i - pastDays));
    const doy = dayOfYear(d);

    // Gentle seasonal + cyclic variation around a ~25°C day / ~11°C night
    const season = 1.5 * Math.sin((doy - 35) * (Math.PI / 180) / 25);
    const tmax = 25.5 + season + 2.4 * Math.sin(i / 2.2);
    const tmin = 10.8 + 1.6 * Math.sin(i / 2.7 + 1.3);

    let rain = 0;
    if (i === pastDays - 4) rain = 6.5; // rain event a few days ago (drives savings chart)
    if (i === pastDays + 1) rain = 8.0; // expected rain tomorrow (shows in the 3-day outlook)

    // Use local-date formatting (toISOString would shift the date by the timezone)
    const pad = (n) => String(n).padStart(2, '0');
    out.time.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    out.temperature_2m_max.push(+tmax.toFixed(1));
    out.temperature_2m_min.push(+tmin.toFixed(1));
    out.precipitation_sum.push(rain);
  }
  return out;
}
