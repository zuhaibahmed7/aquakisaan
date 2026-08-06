// The irrigation recommendation engine.
//
// For every day we compute:
//   ETo  = Hargreaves reference evapotranspiration (mm/day)
//   Kc   = FAO-56 crop coefficient (crop + growth stage)
//   ETc  = ETo * Kc                -> crop water requirement (mm/day)
//   rain = forecast/observed precipitation (mm/day)
//
// Decision rule (looking ahead 1-3 days):
//   - if cumulative forecast rain over the next 3 days covers cumulative ETc  -> skip
//   - if today's rain alone already covers today's ETc                        -> skip
//   - otherwise irrigate today by the day's shortfall: max(ETc_today - rain, 0)

import { hargreavesETo, dayOfYear } from './eto.js';
import { getCropCoefficient } from './kc.js';

/** 1 mm of water on 1 acre of land. */
export const LITERS_PER_MM_PER_ACRE = 4046.86;

/**
 * Build a per-day series with ETo/Kc/ETc/rain for every day in the weather window.
 * @param {object} daily Open-Meteo style daily object
 * @param {number} lat   farm latitude
 * @param {string} crop  crop key
 * @param {string} stage growth stage key
 */
export function buildDailySeries(daily, lat, crop, stage) {
  const kc = getCropCoefficient(crop, stage);

  // Safe fallback temperatures used when the API returns null/missing values.
  // Carries the last good reading forward so a single bad day never produces
  // NaN/Infinity in the output shown to the user.
  let lastGood = { tmin: 15, tmax: 28 };

  return daily.time.map((date, i) => {
    let tmin = Number(daily.temperature_2m_min?.[i]);
    let tmax = Number(daily.temperature_2m_max?.[i]);
    let rain = Number(daily.precipitation_sum?.[i]);

    if (!Number.isFinite(tmin) || !Number.isFinite(tmax)) {
      tmin = lastGood.tmin;
      tmax = lastGood.tmax;
    } else {
      lastGood = { tmin, tmax };
    }
    if (!Number.isFinite(rain)) rain = 0;

    const doy = dayOfYear(new Date(`${date}T00:00:00`));
    const { eto, Ra } = hargreavesETo(tmin, tmax, lat, doy);
    const etc = eto * kc;

    return {
      date,
      tmin: +tmin.toFixed(1),
      tmax: +tmax.toFixed(1),
      rain: +rain.toFixed(1),
      doy,
      Ra: Number.isFinite(Ra) ? +Ra.toFixed(2) : 0,
      eto: Number.isFinite(eto) ? +eto.toFixed(2) : 0,
      kc,
      etc: Number.isFinite(etc) ? +(etc).toFixed(2) : 0
    };
  });
}

const sum = (arr) => arr.reduce((a, b) => a + b, 0);

/**
 * Produce today's recommendation from a series (past + today + outlook).
 * @param {Array} series   built by buildDailySeries
 * @param {number} todayIdx index of "today" in the series
 */
export function recommend(series, todayIdx) {
  const today = series[todayIdx];
  const outlook = series.slice(todayIdx, todayIdx + 3);
  const etc3 = sum(outlook.map((d) => d.etc));
  const rain3 = sum(outlook.map((d) => d.rain));

  let action = 'irrigate';
  let amountMm = 0;

  if (rain3 >= etc3) {
    action = 'skip'; // expected rain over next 3 days covers the crop need
  } else if (today.rain >= today.etc) {
    action = 'skip'; // today's rain already covers today's requirement
  } else {
    amountMm = +Math.max(today.etc - today.rain, 0).toFixed(1);
  }

  return {
    action,
    amountMm,
    today,
    outlook,
    etc3: +etc3.toFixed(2),
    rain3: +rain3.toFixed(2)
  };
}

/**
 * Simple per-day recommendation used for history rows:
 * irrigate by the daily shortfall only when the crop actually needs water.
 */
export function recommendPastDay(day) {
  const need = Math.max(day.etc - day.rain, 0);
  return { action: need > 0.5 ? 'irrigate' : 'skip', amountMm: +need.toFixed(1) };
}

/** Convert mm depth on the farm to litres. */
export const mmToLitres = (mm, acres) => Math.round(mm * acres * LITERS_PER_MM_PER_ACRE);
