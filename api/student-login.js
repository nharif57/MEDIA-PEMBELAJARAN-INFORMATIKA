const {
  rest, parseBody, setNoStore, originAllowed, throttleHash,
  verifyPin, newSessionToken, hashToken, sessionCookie, SESSION_SECONDS, safeStudent
} = require('./_lib/student-auth');

module.exports = async (req, res) => {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'Permintaan ditolak.' });

  const body = parseBody(req);
  const classId = String(body.class_id || '').trim();
  const studentNumber = String(body.student_number || '').trim();
  const pin = String(body.pin || '').trim();
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(classId) || !/^\d{1,4}$/.test(studentNumber) || !/^\d{4,8}$/.test(pin)) {
    return res.status(400).json({ error: 'Kelas, nomor absen, atau PIN belum diisi dengan benar.' });
  }

  try {
    const throttleKey = throttleHash(req, classId, studentNumber);
    const rate = await rest('rpc/register_student_access_attempt', {
      method: 'POST', body: JSON.stringify({ p_key_hash: throttleKey })
    });
    const limit = Array.isArray(rate) ? rate[0] : rate;
    if (!limit || limit.allowed !== true) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan. Silakan tunggu sebelum mencoba kembali.' });
    }

    const [students, classes, settings] = await Promise.all([
      rest(`students?select=id,class_id,student_number,full_name,is_active&class_id=eq.${classId}&student_number=eq.${encodeURIComponent(studentNumber)}&limit=1`),
      rest(`classes?select=id,class_name,academic_year_id,is_active&id=eq.${classId}&limit=1`),
      rest(`class_access_settings?select=class_id,is_enabled,pin_enabled,pin_hash,pin_salt&class_id=eq.${classId}&limit=1`)
    ]);

    const student = students?.[0];
    const classroom = classes?.[0];
    const setting = settings?.[0];
    if (!student || !classroom || classroom.is_active === false || student.is_active === false ||
        student.class_id !== classId || !setting || setting.is_enabled !== true || setting.pin_enabled !== true ||
        !verifyPin(pin, setting.pin_salt, setting.pin_hash)) {
      return res.status(401).json({ error: 'Identitas atau PIN tidak sesuai, atau akses kelas belum diaktifkan oleh guru.' });
    }

    const years = await rest(`academic_years?select=id,year_name,is_active&id=eq.${classroom.academic_year_id}&is_active=eq.true&limit=1`);
    const year = years?.[0];
    if (!year) return res.status(403).json({ error: 'Tahun ajaran kelas ini belum aktif.' });

    const token = newSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
    await rest('student_sessions', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        student_id: student.id,
        class_id: classroom.id,
        token_hash: tokenHash,
        expires_at: expiresAt
      })
    });

    res.setHeader('Set-Cookie', sessionCookie(token));
    return res.status(200).json({
      ok: true,
      student: safeStudent(student, classroom, year),
      expires_in: SESSION_SECONDS
    });
  } catch (error) {
    console.error('student-login:', error.message, error.details || '');
    return res.status(503).json({ error: 'Layanan akses siswa sedang mengalami kendala. Coba lagi nanti.' });
  }
};
