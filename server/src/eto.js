// Reference evapotranspiration (ETo) via the simplified Hargreaves equation.
// We only need min/max temperature + location, which Open-Meteo gives us for free.
//
//   ETo = 0.0023 * (Tmean + 17.8) * sqrt(Tmax - Tmin) * Ra
//
// where Ra (extraterrestrial radiation, in mm/day equivalent) is computed from
// latitude and day-of-year using FAO-56 Equation 21.

const GSC = 0.0820; // solar constant, MJ m-2 min-1

/** Day of year (1-366). */
export function dayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / 86400000);
}

/**
 * Extraterrestrial radiation Ra (mm/day equivalent) — FAO-56 Eq. 21.
 * @param {number} latDeg latitude in degrees (positive = north)
 * @param {number} doy    day of year
 */
export function extraterrestrialRadiation(latDeg, doy) {
  const phi = (latDeg * Math.PI) / 180;
  const dr = 1 + 0.033 * Math.cos((2 * Math.PI * doy) / 365);          // inverse relative Earth-Sun distance
  const delta = 0.409 * Math.sin((2 * Math.PI * doy) / 365 - 1.39);    // solar declination (rad)
  // Clamp the acos argument to [-1, 1] so extreme latitudes / high-lat winters
  // never produce NaN (Math.acos of an out-of-range value is NaN).
  const cosHour = Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(delta)));
  const ws = Math.acos(cosHour);                                        // sunset hour angle (rad)
  const ra = ((24 * 60) / Math.PI) * GSC * dr *
    (ws * Math.sin(phi) * Math.sin(delta) +
     Math.cos(phi) * Math.cos(delta) * Math.sin(ws));
  return ra;
}

/** Hargreaves reference evapotranspiration, mm/day. */
export function hargreavesETo(tmin, tmax, latDeg, doy) {
  const tmean = (tmin + tmax) / 2;
  const Ra = extraterrestrialRadiation(latDeg, doy);
  const diff = Math.max(tmax - tmin, 0.1); // guard against degenerate forecasts
  const eto = 0.0023 * (tmean + 17.8) * Math.sqrt(diff) * Ra;
  return { eto, Ra, tmean };
}
