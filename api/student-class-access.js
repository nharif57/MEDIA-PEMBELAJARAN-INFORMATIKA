const { config, rest, parseBody, setNoStore, originAllowed, makePinMaterial } = require('./_lib/student-auth');

module.exports = async (req, res) => {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'Permintaan ditolak.' });

  const authorization = String(req.headers.authorization || '');
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const body = parseBody(req);
  const classId = String(body.class_id || '').trim();
  const pin = String(body.pin || '').trim();
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!accessToken || !uuidPattern.test(classId) || !/^\d{4,8}$/.test(pin)) {
    return res.status(400).json({ error: 'Sesi guru, kelas, atau PIN tidak valid. PIN harus 4–8 digit.' });
  }

  try {
    const c = config();
    const publishable = c.publishable;
    if (!publishable) throw new Error('SUPABASE_PUBLISHABLE_KEY belum diatur di server.');
    const authResponse = await fetch(`${c.url}/auth/v1/user`, {
      headers: { apikey: publishable, Authorization: `Bearer ${accessToken}` }
    });
    if (!authResponse.ok) return res.status(401).json({ error: 'Sesi guru tidak valid. Silakan login kembali.' });
    const authUser = await authResponse.json();
    const profiles = await rest(`profiles?select=id,role&id=eq.${authUser.id}&limit=1`);
    const profile = profiles?.[0];
    if (!profile || !['admin', 'teacher'].includes(profile.role)) {
      return res.status(403).json({ error: 'Hanya guru atau admin yang dapat mengatur PIN kelas.' });
    }
    const classes = await rest(`classes?select=id,is_active&id=eq.${classId}&limit=1`);
    if (!classes?.[0] || classes[0].is_active === false) {
      return res.status(404).json({ error: 'Kelas tidak ditemukan atau tidak aktif.' });
    }

    const { salt, hash } = makePinMaterial(pin);
    await rest('class_access_settings?on_conflict=class_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        class_id: classId,
        is_enabled: true,
        pin_enabled: true,
        pin_hash: hash,
        pin_salt: salt,
        updated_at: new Date().toISOString()
      })
    });
    return res.status(200).json({ ok: true, message: 'PIN akses kelas berhasil disimpan.' });
  } catch (error) {
    console.error('student-class-access:', error.message);
    return res.status(503).json({ error: 'Pengaturan PIN belum dapat disimpan.' });
  }
};
