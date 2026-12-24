const {
  rest, parseCookies, COOKIE_NAME, hashToken, setNoStore, originAllowed
} = require('./student-auth');

async function requireStudent(req, res) {
  setNoStore(res);
  if (!originAllowed(req)) {
    res.status(403).json({ error: 'Permintaan ditolak.' });
    return null;
  }
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    res.status(401).json({ error: 'Sesi siswa tidak ditemukan. Silakan masuk kembali.' });
    return null;
  }
  const digest = hashToken(token);
  const sessions = await rest(
    `student_sessions?select=id,student_id,class_id,expires_at&token_hash=eq.${digest}&revoked_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`
  );
  const session = sessions?.[0];
  if (!session) {
    res.status(401).json({ error: 'Sesi siswa sudah berakhir. Silakan masuk kembali.' });
    return null;
  }
  const [students, classes] = await Promise.all([
    rest(`students?select=id,class_id,is_active&id=eq.${session.student_id}&limit=1`),
    rest(`classes?select=id,is_active,academic_year_id&id=eq.${session.class_id}&limit=1`)
  ]);
  const student = students?.[0];
  const classroom = classes?.[0];
  if (!student || !classroom || student.is_active === false || classroom.is_active === false || student.class_id !== classroom.id) {
    res.status(401).json({ error: 'Identitas siswa tidak lagi aktif.' });
    return null;
  }
  const years = await rest(`academic_years?select=id,is_active&id=eq.${classroom.academic_year_id}&is_active=eq.true&limit=1`);
  if (!years?.length) {
    res.status(401).json({ error: 'Tahun ajaran tidak aktif.' });
    return null;
  }
  return { studentId: student.id, sessionId: session.id };
}

module.exports = { requireStudent };
