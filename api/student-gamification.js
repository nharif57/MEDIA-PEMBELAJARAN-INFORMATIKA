const { rest, parseBody, setNoStore } = require('./_lib/student-auth');
const { requireStudent } = require('./_lib/student-state-auth');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

module.exports = async (req, res) => {
  setNoStore(res);
  try {
    const auth = await requireStudent(req, res);
    if (!auth) return;

    if (req.method === 'GET') {
      const [profiles, badges, ledger] = await Promise.all([
        rest(`student_gamification_profiles?select=xp_total,level,updated_at&student_id=eq.${auth.studentId}&limit=1`),
        rest(`student_badges?select=badge_code,badge_name,description,awarded_at&student_id=eq.${auth.studentId}&order=awarded_at.desc`),
        rest(`student_xp_ledger?select=chapter_id,assessment_type,xp_awarded,score,created_at&student_id=eq.${auth.studentId}&order=created_at.desc&limit=30`)
      ]);
      const profile = profiles?.[0] || { xp_total: 0, level: 1, updated_at: null };
      return res.status(200).json({ ok: true, profile, badges: badges || [], recent_rewards: ledger || [] });
    }

    if (req.method === 'POST') {
      const body = parseBody(req);
      const attemptId = String(body.attempt_id || '');
      if (!UUID_RE.test(attemptId)) return res.status(400).json({ error: 'ID asesmen tidak valid.' });
      const result = await rest('rpc/kpa_award_assessment_xp', {
        method: 'POST',
        body: JSON.stringify({ p_student_id: auth.studentId, p_attempt_id: attemptId })
      });
      return res.status(200).json(result);
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Gunakan GET atau POST.' });
  } catch (error) {
    console.error('student-gamification:', error.message, error.details || '');
    if (error.status === 404) return res.status(404).json({ error: 'Data asesmen tidak ditemukan.' });
    return res.status(503).json({ error: 'Data gamifikasi belum dapat diproses. Coba kembali.' });
  }
};
