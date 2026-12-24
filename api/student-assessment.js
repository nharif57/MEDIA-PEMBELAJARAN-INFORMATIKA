const fs = require('fs');
const path = require('path');
const { rest, parseBody, setNoStore } = require('./_lib/student-auth');
const { requireStudent } = require('./_lib/student-state-auth');

const BANK_DIR = path.join(process.cwd(), 'data');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CHAPTER_RE = /^bab[1-4]$/;

function loadBank(chapter) {
  const file = path.join(BANK_DIR, `${chapter}.json`);
  if (!fs.existsSync(file)) throw new Error('Bank soal bab tidak tersedia.');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(data.sumatif) ? data.sumatif : [];
}
function validIndex(n, max) { return Number.isInteger(n) && n >= 0 && n < max; }
function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function scoreAnswer(question, answer) {
  const type = question.tipe || 'pg';
  if (type === 'pg') return Number.isInteger(answer) && answer === question.jawab ? 1 : 0;
  if (type === 'pgk') {
    if (!Array.isArray(answer) || answer.some(x => !Number.isInteger(x))) return 0;
    const expected = Array.isArray(question.jawab) ? question.jawab : [];
    const selected = [...new Set(answer)];
    const tp = selected.filter(x => expected.includes(x)).length;
    const fp = selected.filter(x => !expected.includes(x)).length;
    return clamp((tp - fp) / Math.max(1, expected.length), 0, 1);
  }
  if (type === 'bs') {
    if (!Array.isArray(answer) || !Array.isArray(question.pernyataan)) return 0;
    return question.pernyataan.length ? question.pernyataan.reduce((n, item, i) => n + (answer[i] === item.b ? 1 : 0), 0) / question.pernyataan.length : 0;
  }
  if (type === 'jodoh') {
    if (!Array.isArray(answer) || !Array.isArray(question.pasangan)) return 0;
    return question.pasangan.length ? question.pasangan.reduce((n, _item, i) => n + (answer[i] === i ? 1 : 0), 0) / question.pasangan.length : 0;
  }
  if (type === 'esai') {
    const text = typeof answer === 'string' ? answer.toLowerCase() : '';
    const keywords = Array.isArray(question.kata) ? question.kata : [];
    return keywords.length ? keywords.filter(word => text.includes(String(word).toLowerCase())).length / keywords.length : 0;
  }
  return 0;
}
function validAnswer(question, answer) {
  const type = question.tipe || 'pg';
  if (type === 'pg') return answer === null || validIndex(answer, (question.opsi || []).length);
  if (type === 'pgk') return Array.isArray(answer) && answer.length <= (question.opsi || []).length && answer.every(x => validIndex(x, (question.opsi || []).length));
  if (type === 'bs') return Array.isArray(answer) && answer.length === (question.pernyataan || []).length && answer.every(x => typeof x === 'boolean' || x === null);
  if (type === 'jodoh') return Array.isArray(answer) && answer.length === (question.pasangan || []).length && answer.every(x => x === null || validIndex(x, (question.pasangan || []).length));
  if (type === 'esai') return typeof answer === 'string' && answer.length <= 5000;
  return false;
}
function sanitizeAnswer(question, answer) {
  if (question.tipe === 'esai') return answer.trim();
  return answer;
}

module.exports = async (req, res) => {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  try {
    const auth = await requireStudent(req, res);
    if (!auth) return;
    const body = parseBody(req);
    const chapter = String(body.chapter_id || '');
    const mode = String(body.assessment_type || '');
    const clientAttemptId = String(body.client_attempt_id || '');
    if (!CHAPTER_RE.test(chapter)) return res.status(400).json({ error: 'BAB tidak valid.' });
    if (!['sumatif-latihan', 'ujian'].includes(mode)) return res.status(400).json({ error: 'Jenis asesmen tidak valid.' });
    if (!UUID_RE.test(clientAttemptId)) return res.status(400).json({ error: 'ID percobaan tidak valid.' });
    const bank = loadBank(chapter);
    if (!bank.length || bank.length > 100) return res.status(503).json({ error: 'Bank soal belum siap.' });
    if (!Array.isArray(body.answers) || body.answers.length !== bank.length) return res.status(400).json({ error: 'Jawaban belum lengkap atau jumlah soal tidak sesuai.' });

    const seen = new Set();
    const normalized = [];
    for (const item of body.answers) {
      const index = Number(item?.question_index);
      if (!validIndex(index, bank.length) || seen.has(index)) return res.status(400).json({ error: 'Indeks soal tidak valid atau duplikat.' });
      const question = bank[index];
      if (!validAnswer(question, item.answer)) return res.status(400).json({ error: `Format jawaban soal ${index + 1} tidak valid.` });
      seen.add(index);
      normalized.push({ question_index: index, answer: sanitizeAnswer(question, item.answer) });
    }
    if (seen.size !== bank.length) return res.status(400).json({ error: 'Semua soal harus dikirim.' });
    normalized.sort((a, b) => a.question_index - b.question_index);

    const scores = normalized.map(item => scoreAnswer(bank[item.question_index], item.answer));
    const essayPending = bank.some(q => q.tipe === 'esai');
    const objectiveIndexes = bank.map((q, i) => q.tipe === 'esai' ? -1 : i).filter(i => i >= 0);
    const objectivePoints = objectiveIndexes.reduce((sum, i) => sum + scores[i], 0);
    const objectiveScore = objectiveIndexes.length ? Math.round(objectivePoints / objectiveIndexes.length * 10000) / 100 : 0;
    const provisionalScore = Math.round(scores.reduce((sum, score) => sum + score, 0) / bank.length * 10000) / 100;
    const duration = Number.isInteger(Number(body.duration_seconds)) ? clamp(Number(body.duration_seconds), 0, 86400) : 0;
    const violations = Number.isInteger(Number(body.violation_count)) ? clamp(Number(body.violation_count), 0, 100) : 0;
    const answerPayload = normalized.map((item, i) => ({ question_index: item.question_index, answer: item.answer, provisional_item_score: Math.round(scores[i] * 10000) / 10000 }));

    const awardReward = async attemptId => {
      try {
        const reward = await rest('rpc/kpa_award_assessment_xp', {
          method: 'POST',
          body: JSON.stringify({ p_student_id: auth.studentId, p_attempt_id: attemptId })
        });
        return { ok: true, ...reward };
      } catch (error) {
        // Asesmen sudah tersimpan; kegagalan reward tidak boleh menghilangkan hasil siswa.
        console.error('assessment reward pending:', error.message, error.details || '');
        return { ok: false, pending: true };
      }
    };

    const existing = await rest(`student_assessment_attempts?select=id,objective_score,provisional_score,correct_points,score_status,essay_pending,submitted_at&student_id=eq.${auth.studentId}&client_attempt_id=eq.${clientAttemptId}&limit=1`);
    if (existing?.length) {
      const reward = await awardReward(existing[0].id);
      return res.status(200).json({ ok: true, duplicate: true, attempt: existing[0], reward });
    }

    const rows = await rest('student_assessment_attempts', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        student_id: auth.studentId,
        client_attempt_id: clientAttemptId,
        chapter_id: chapter,
        assessment_type: mode,
        objective_score: objectiveScore,
        provisional_score: provisionalScore,
        correct_points: Math.round(scores.reduce((sum, score) => sum + score, 0) * 100) / 100,
        total_questions: bank.length,
        duration_seconds: duration,
        violation_count: violations,
        essay_pending: essayPending,
        score_status: essayPending ? 'provisional' : 'final',
        answer_payload: answerPayload
      })
    });
    const row = rows?.[0];
    if (!row) throw new Error('Asesmen tersimpan tetapi respons baris tidak tersedia.');
    const reward = await awardReward(row.id);
    return res.status(201).json({
      ok: true,
      duplicate: false,
      attempt: {
        id: row.id,
        objective_score: row.objective_score,
        provisional_score: row.provisional_score,
        correct_points: row.correct_points,
        score_status: row.score_status,
        essay_pending: row.essay_pending,
        submitted_at: row.submitted_at
      },
      reward
    });
  } catch (error) {
    console.error('student-assessment:', error.message, error.details || '');
    if (error.status === 409) return res.status(409).json({ error: 'Percobaan ini sudah pernah dikirim.' });
    return res.status(503).json({ error: 'Hasil asesmen belum dapat disimpan. Coba kembali.' });
  }
};
