const { rest, setNoStore } = require('./_lib/student-auth');

module.exports = async (req, res) => {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Gunakan GET.' });
  try {
    const [classes, years] = await Promise.all([
      rest('classes?select=id,class_name,academic_year_id,is_active&is_active=eq.true&order=class_name.asc'),
      rest('academic_years?select=id,year_name,is_active&is_active=eq.true')
    ]);
    const activeYearIds = new Set((years || []).map(y => y.id));
    const result = (classes || [])
      .filter(c => c.is_active !== false && activeYearIds.has(c.academic_year_id))
      .map(c => ({ id: c.id, class_name: c.class_name }));
    return res.status(200).json({ classes: result });
  } catch (error) {
    console.error('student-classes:', error.message);
    return res.status(503).json({ error: 'Daftar kelas belum dapat dimuat. Coba lagi nanti.' });
  }
};
