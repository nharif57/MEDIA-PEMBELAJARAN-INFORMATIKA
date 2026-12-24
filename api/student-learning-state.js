const { rest, parseBody, setNoStore } = require('./_lib/student-auth');
const { requireStudent } = require('./_lib/student-state-auth');

const MAX_BYTES = 100 * 1024;
const ALLOWED_TOP_LEVEL = new Set(['preferences', 'chapter_progress', 'spaced_repetition', 'streak']);

function validateState(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const clean = {};
  for (const key of Object.keys(input)) {
    if (!ALLOWED_TOP_LEVEL.has(key)) continue;
    clean[key] = input[key];
  }
  if (clean.preferences !== undefined) {
    const p = clean.preferences;
    if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
    clean.preferences = {
      gaya: ['visual', 'auditori', 'kinestetik', 'baca'].includes(p.gaya) ? p.gaya : 'visual',
      level: [1, 2, 3].includes(Number(p.level)) ? Number(p.level) : 2
    };
  }
  if (clean.chapter_progress !== undefined) {
    const cp = clean.chapter_progress;
    if (!cp || typeof cp !== 'object' || Array.isArray(cp)) return null;
    const result = {};
    for (const [chapter, completed] of Object.entries(cp)) {
      if (!/^bab[1-4]$/.test(chapter) || !Array.isArray(completed) || completed.length > 500) return null;
      const numbers = completed.map(Number);
      if (numbers.some(n => !Number.isInteger(n) || n < 0 || n > 500)) return null;
      result[chapter] = [...new Set(numbers)];
    }
    clean.chapter_progress = result;
  }
  if (clean.spaced_repetition !== undefined) {
    if (!clean.spaced_repetition || typeof clean.spaced_repetition !== 'object' || Array.isArray(clean.spaced_repetition)) return null;
  }
  if (clean.streak !== undefined) {
    const s = clean.streak;
    if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
    clean.streak = { last: typeof s.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.last) ? s.last : '', n: Number.isInteger(Number(s.n)) ? Math.max(0, Math.min(10000, Number(s.n))) : 0 };
  }
  return clean;
}

module.exports = async (req, res) => {
  setNoStore(res);
  if (!['GET', 'PUT'].includes(req.method)) return res.status(405).json({ error: 'Gunakan GET atau PUT.' });
  try {
    const auth = await requireStudent(req, res);
    if (!auth) return;

    if (req.method === 'GET') {
      const rows = await rest(`student_learning_state?select=learning_state,schema_version,updated_at&student_id=eq.${auth.studentId}&limit=1`);
      return res.status(200).json({ ok: true, state: rows?.[0]?.learning_state || {}, schema_version: rows?.[0]?.schema_version || 1, updated_at: rows?.[0]?.updated_at || null });
    }

    const body = parseBody(req);
    const serialized = JSON.stringify(body.state ?? {});
    if (Buffer.byteLength(serialized, 'utf8') > MAX_BYTES) return res.status(413).json({ error: 'Data belajar terlalu besar untuk disimpan.' });
    const state = validateState(body.state);
    if (!state) return res.status(400).json({ error: 'Format data belajar tidak valid.' });

    // Identitas tidak pernah diterima dari payload browser; student_id berasal dari sesi server.
    const saved = await rest('student_learning_state?on_conflict=student_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({ student_id: auth.studentId, learning_state: state, schema_version: 1, updated_at: new Date().toISOString() })
    });
    return res.status(200).json({ ok: true, updated_at: saved?.[0]?.updated_at || new Date().toISOString() });
  } catch (error) {
    console.error('student-learning-state:', error.message, error.details || '');
    return res.status(503).json({ error: 'Data belajar belum dapat disinkronkan. Coba kembali.' });
  }
};
