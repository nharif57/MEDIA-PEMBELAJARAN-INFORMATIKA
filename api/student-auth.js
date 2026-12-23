const crypto = require('crypto');

const COOKIE_NAME = 'kpa_student_session';
const SESSION_SECONDS = 8 * 60 * 60;

function config() {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const publishable = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Konfigurasi server Supabase belum lengkap.');
  return { url, key, publishable };
}

async function rest(path, options = {}) {
  const c = config();
  const response = await fetch(`${c.url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: c.key,
      Authorization: `Bearer ${c.key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const error = new Error('Permintaan database gagal.');
    error.status = response.status;
    error.details = data;
    throw error;
  }
  return data;
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

function setNoStore(res) {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function originAllowed(req) {
  const expected = process.env.ALLOWED_ORIGIN;
  const origin = req.headers.origin;
  if (expected && origin && origin !== expected) return false;
  if (origin) {
    try {
      const a = new URL(origin);
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
      if (host && a.host !== host) return false;
    } catch { return false; }
  }
  return true;
}

function parseCookies(req) {
  const raw = String(req.headers.cookie || '');
  const result = {};
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key) result[key] = value;
  }
  return result;
}

function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getClientIp(req) {
  const vercelIp = req.headers['x-vercel-forwarded-for'];
  const forwarded = req.headers['x-forwarded-for'];
  const value = String(vercelIp || forwarded || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim();
  return value.slice(0, 100) || 'unknown';
}

function throttleHash(req, classId, studentNumber) {
  const secret = process.env.STUDENT_ACCESS_THROTTLE_SECRET;
  if (!secret || secret.length < 32) throw new Error('STUDENT_ACCESS_THROTTLE_SECRET harus diisi minimal 32 karakter.');
  const source = `${getClientIp(req)}|${classId}|${studentNumber}`;
  return crypto.createHmac('sha256', secret).update(source).digest('hex');
}

function verifyPin(pin, salt, expectedHash) {
  if (!/^\d{4,8}$/.test(String(pin || ''))) return false;
  if (!salt || !expectedHash || !/^[0-9a-f]{128}$/i.test(expectedHash)) return false;
  const actual = crypto.scryptSync(String(pin), salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

function makePinMaterial(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pin), salt, 64).toString('hex');
  return { salt, hash };
}

function newSessionToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function safeStudent(student, classroom, year) {
  return {
    id: student.id,
    student_number: student.student_number,
    full_name: student.full_name,
    class_id: classroom.id,
    class_name: classroom.class_name,
    academic_year: year.year_name
  };
}

module.exports = {
  COOKIE_NAME, SESSION_SECONDS, config, rest, parseBody, setNoStore,
  originAllowed, parseCookies, sessionCookie, clearSessionCookie,
  hashToken, throttleHash, verifyPin, makePinMaterial, newSessionToken,
  safeStudent
};
