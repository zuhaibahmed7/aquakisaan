// Backend input validation + sanitization.
//
// All user-supplied values are validated here — never trust the client.
//   - free-text (name) is stripped of HTML/control characters and length-capped
//   - crop / growth stage are whitelisted against the fixed FAO-56 lists
//   - city is whitelisted against the supported locations list
//   - numeric fields are checked to be finite and within sane ranges
//
// Validation failures return `{ errors: [...] }` so routes can reply 400.

import { CROPS, STAGES } from './kc.js';
import { CITIES } from './cities.js';

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

/** Strip angle brackets (tags), control characters, then trim + cap length. */
const cleanText = (s, maxLen) =>
  String(s ?? '')
    .replace(/[<>]/g, '') // no < or > from any free-text field
    .replace(/[\u0000-\u001f\u007f]/g, '') // no control characters
    .trim()
    .slice(0, maxLen);

const present = (v) => v !== undefined && v !== null && v !== '';

export function validateFarm(body) {
  const errors = [];

  const name = cleanText(body?.name, 60);
  if (!name) errors.push('name is required (max 60 chars)');

  const city = String(body?.city ?? '');
  if (!CITIES.some((c) => c.city === city)) errors.push('city must be one of the supported locations');

  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  if (!present(body?.lat) || !isFiniteNumber(lat) || lat < -90 || lat > 90) {
    errors.push('lat must be a number in [-90, 90]');
  }
  if (!present(body?.lng) || !isFiniteNumber(lng) || lng < -180 || lng > 180) {
    errors.push('lng must be a number in [-180, 180]');
  }

  const crop = String(body?.crop ?? '');
  if (!CROPS.includes(crop)) errors.push(`crop must be one of: ${CROPS.join(', ')}`);

  const stage = String(body?.stage ?? '');
  if (!STAGES.includes(stage)) errors.push(`stage must be one of: ${STAGES.join(', ')}`);

  const acres = Number(body?.acres);
  if (!present(body?.acres) || !isFiniteNumber(acres) || acres < 0.5 || acres > 10000) {
    errors.push('acres must be a number between 0.5 and 10000');
  }

  if (errors.length) return { errors };
  return { value: { name, city, lat, lng, crop, stage, acres } };
}

export function validateSettings(body) {
  const errors = [];
  const int = (v) => Number.isInteger(Number(v)) ? Number(v) : NaN;

  const baselineIntervalDays = int(body?.baselineIntervalDays);
  if (!isFiniteNumber(baselineIntervalDays) || baselineIntervalDays < 1 || baselineIntervalDays > 30) {
    errors.push('baselineIntervalDays must be an integer between 1 and 30');
  }

  const baselineDepthMm = Number(body?.baselineDepthMm);
  if (!present(body?.baselineDepthMm) || !isFiniteNumber(baselineDepthMm) || baselineDepthMm < 1 || baselineDepthMm > 500) {
    errors.push('baselineDepthMm must be a number between 1 and 500');
  }

  const waterCostPer1000l = Number(body?.waterCostPer1000l);
  if (!present(body?.waterCostPer1000l) || !isFiniteNumber(waterCostPer1000l) || waterCostPer1000l < 0 || waterCostPer1000l > 100000) {
    errors.push('waterCostPer1000l must be a number between 0 and 100000');
  }

  if (errors.length) return { errors };
  return { value: { baselineIntervalDays, baselineDepthMm, waterCostPer1000l } };
}

export function validateLog(body) {
  const errors = [];
  const date = String(body?.date ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    errors.push('date must be a valid YYYY-MM-DD date');
  }
  if (typeof body?.followed !== 'boolean') {
    errors.push('followed must be a boolean');
  }
  if (errors.length) return { errors };
  return { value: { date, followed: body.followed } };
}

export function validateAuth(body) {
  const errors = [];

  const rawUsername = String(body?.username ?? '');
  const username = cleanText(rawUsername, 30);
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(rawUsername)) {
    errors.push('username must be 3-30 characters (letters, numbers, underscore)');
  }

  const password = typeof body?.password === 'string' ? body.password : '';
  if (password.length < 6 || password.length > 72) {
    errors.push('password must be 6-72 characters');
  }

  if (errors.length) return { errors };
  return { value: { username, password } };
}
