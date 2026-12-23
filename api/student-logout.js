const {
  rest, setNoStore, originAllowed, parseCookies, COOKIE_NAME,
  hashToken, clearSessionCookie
} = require('./_lib/student-auth');

module.exports = async (req, res) => {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'Permintaan ditolak.' });
  const token = parseCookies(req)[COOKIE_NAME];
  res.setHeader('Set-Cookie', clearSessionCookie());
  if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) return res.status(200).json({ ok: true });
  try {
    await rest(`student_sessions?token_hash=eq.${hashToken(token)}&revoked_at=is.null`, {
      method: 'PATCH', headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ revoked_at: new Date().toISOString() })
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('student-logout:', error.message);
    return res.status(503).json({ error: 'Sesi lokal diakhiri, tetapi pencatatan keluar belum berhasil.' });
  }
};
