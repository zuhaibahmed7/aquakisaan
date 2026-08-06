// Weather layer: fetch from Open-Meteo (free, no API key) with a graceful
// fallback to the bundled synthetic dataset when the live call fails.

import { buildFallbackWeather } from './fallback-weather.js';

const OPEN_METEO = process.env.OPEN_METEO_URL || 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 6000;

/**
 * Fetch a daily forecast + past observations.
 * @returns {Promise<{daily: object, source: 'live'|'fallback'}>}
 */
export async function getDailyWeather(lat, lng, pastDays = 7, forecastDays = 5) {
  const url =
    `${OPEN_METEO}?latitude=${lat}&longitude=${lng}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&past_days=${pastDays}&forecast_days=${forecastDays}&timezone=auto`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = await res.json();
    if (!json?.daily?.time?.length) throw new Error('Empty Open-Meteo response');
    return { daily: json.daily, source: 'live' };
  } catch (err) {
    console.warn(`[weather] live API failed (${err.message}); using offline demo data`);
    return { daily: buildFallbackWeather(pastDays, forecastDays), source: 'fallback' };
  }
}
