const {
  rest, setNoStore, parseCookies, COOKIE_NAME, hashToken, safeStudent
} = require('./_lib/student-auth');

module.exports = async (req, res) => {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Gunakan GET.' });
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) {
    return res.status(401).json({ authenticated: false });
  }

  try {
    const tokenHash = hashToken(token);
    const sessions = await rest(`student_sessions?select=id,student_id,class_id,expires_at,revoked_at,last_seen_at&token_hash=eq.${tokenHash}&revoked_at=is.null&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`);
    const session = sessions?.[0];
    if (!session) return res.status(401).json({ authenticated: false });

    const [students, classes] = await Promise.all([
      rest(`students?select=id,class_id,student_number,full_name,is_active&id=eq.${session.student_id}&limit=1`),
      rest(`classes?select=id,class_name,academic_year_id,is_active&id=eq.${session.class_id}&limit=1`)
    ]);
    const student = students?.[0];
    const classroom = classes?.[0];
    if (!student || !classroom || student.is_active === false || classroom.is_active === false || student.class_id !== classroom.id) {
      await rest(`student_sessions?id=eq.${session.id}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ revoked_at: new Date().toISOString() })
      });
      res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
      return res.status(401).json({ authenticated: false });
    }
    const years = await rest(`academic_years?select=id,year_name,is_active&id=eq.${classroom.academic_year_id}&is_active=eq.true&limit=1`);
    const year = years?.[0];
    if (!year) return res.status(401).json({ authenticated: false });

    // Hindari UPDATE database pada setiap pemeriksaan sesi.
    // last_seen_at cukup diperbarui maksimal sekali setiap lima menit.
    const lastSeen = session.last_seen_at ? Date.parse(session.last_seen_at) : 0;
    if (!Number.isFinite(lastSeen) || Date.now() - lastSeen > 5 * 60 * 1000) {
      await rest(`student_sessions?id=eq.${session.id}`, {
        method: 'PATCH', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ last_seen_at: new Date().toISOString() })
      });
    }
    return res.status(200).json({ authenticated: true, student: safeStudent(student, classroom, year) });
  } catch (error) {
    console.error('student-session:', error.message);
    return res.status(503).json({ error: 'Sesi siswa belum dapat diperiksa.' });
  }
};
