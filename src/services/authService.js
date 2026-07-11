// Auth Service — SHA-256 password auth with lockout

const LOCK_KEY = 'sif_admin_lock';
const HASH =
  '281b056ab12c7d096753111c2475c43d757d9796b2e4b25f9da74c4e30e062ef';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

let _authenticated = false;

/**
 * SHA-256 hex digest via Web Crypto API.
 */
async function sha256(message) {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Constant-time string comparison to resist timing attacks.
 */
function constantTimeCompare(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

function getLockState() {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { attempts: 0, lockedUntil: null };
}

function saveLockState(state) {
  localStorage.setItem(LOCK_KEY, JSON.stringify(state));
}

/**
 * Check if user is authenticated (in-memory flag).
 */
export function isAuthenticated() {
  return _authenticated;
}

/**
 * Returns remaining lockout minutes (0 if not locked).
 */
export function getLockoutMinutes() {
  const state = getLockState();
  if (!state.lockedUntil) return 0;
  const remaining = state.lockedUntil - Date.now();
  if (remaining <= 0) {
    // Lockout expired — clear it
    saveLockState({ attempts: 0, lockedUntil: null });
    return 0;
  }
  return Math.ceil(remaining / 60000);
}

/**
 * Returns number of attempts remaining before lockout.
 */
export function getRemainingAttempts() {
  const state = getLockState();
  return Math.max(0, MAX_ATTEMPTS - state.attempts);
}

/**
 * Attempt login. Returns null on success, or an error string on failure.
 */
export async function login(password) {
  // Check lockout
  const state = getLockState();
  if (state.lockedUntil && Date.now() < state.lockedUntil) {
    const mins = Math.ceil((state.lockedUntil - Date.now()) / 60000);
    return `Account locked. Try again in ${mins} minute${mins !== 1 ? 's' : ''}.`;
  }

  // If lockout expired, reset
  if (state.lockedUntil && Date.now() >= state.lockedUntil) {
    state.attempts = 0;
    state.lockedUntil = null;
    saveLockState(state);
  }

  const inputHash = await sha256(password);
  if (constantTimeCompare(inputHash, HASH)) {
    // Success
    _authenticated = true;
    saveLockState({ attempts: 0, lockedUntil: null });
    return null;
  }

  // Failure
  state.attempts += 1;
  if (state.attempts >= MAX_ATTEMPTS) {
    state.lockedUntil = Date.now() + LOCKOUT_MS;
  }
  saveLockState(state);

  if (state.attempts >= MAX_ATTEMPTS) {
    return 'Too many failed attempts. Account locked for 15 minutes.';
  }
  return `Invalid password. ${MAX_ATTEMPTS - state.attempts} attempt${MAX_ATTEMPTS - state.attempts !== 1 ? 's' : ''} remaining.`;
}

/**
 * Logout — clears in-memory flag.
 */
export function logout() {
  _authenticated = false;
}

/**
 * Emergency lockout reset.
 */
export function clearLockoutByAdmin() {
  localStorage.removeItem(LOCK_KEY);
}

/**
 * No-op kept for interface compatibility.
 */
export function refreshSession() {
  // no-op
}
