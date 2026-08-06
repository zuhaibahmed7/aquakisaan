// Password hashing + token generation.
//
// Passwords are hashed with Node's built-in scrypt (a memory-hard KDF, in the
// same class as bcrypt/argon2) using a per-user random salt — passwords are
// never stored in plaintext. Timing-safe comparison prevents timing attacks.
import crypto from 'node:crypto';

const KEYLEN = 64;

/** Hash a password -> "salt:hash" (both hex). */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, KEYLEN).toString('hex');
  return `${salt}:${hash}`;
}

/** Constant-time password verification against a stored "salt:hash". */
export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored ?? '').split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(String(password), salt, KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

/** Opaque random session token (64 hex chars). */
export const randomToken = () => crypto.randomBytes(32).toString('hex');
