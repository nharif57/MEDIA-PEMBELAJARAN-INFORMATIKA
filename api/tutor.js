// Fungsi serverless Vercel (gratis di paket Hobby): perantara AI berpagar. Kunci API hanya ada di environment variable.
// Set di Vercel: GEMINI_API_KEY (wajib), GEMINI_MODEL (opsional), ALLOWED_ORIGIN (opsional, mis. https://situsmu.vercel.app)
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const hits = new Map();
const MODES = {
  ide: 'MODE IDE: tawarkan tepat 3 ide program sesuai tema dengan tingkat mudah, sedang, menantang. Tiap ide 2 kalimat. Akhiri dengan satu pertanyaan agar siswa memilih dan menjelaskan alasannya. Jangan menulis kode.',
  kerangka: 'MODE KERANGKA BERLUBANG: beri kerangka program Python maksimal 25 baris dengan minimal 3 bagian bertanda "# TODO:" yang harus diisi siswa sendiri. Jangan mengisi bagian TODO. Jelaskan tiap bagian singkat dan ajukan satu pertanyaan cek pemahaman.',
  debug: 'MODE PETUNJUK DEBUGGING: jangan menulis perbaikan atau baris kode yang benar. Tunjukkan jenis kesalahan (sintaks, logika, tipe data, indentasi), area baris yang dicurigai, dan ajukan satu pertanyaan yang membuat siswa menemukan sendiri penyebabnya. Jika siswa sudah mencoba berkali-kali, beri petunjuk yang lebih spesifik, tetap tanpa jawaban.',
  jelaskan: 'MODE JELASKAN KONSEP: jelaskan konsep dengan analogi sehari-hari dan contoh sangat pendek (maksimal 8 baris kode), lalu minta siswa memprediksi keluaran contoh lain.'
};
const SISTEM = 'Kamu adalah pendamping belajar Informatika untuk siswa kelas 9 SMP di Indonesia. Gunakan bahasa Indonesia yang ramah dan sederhana. ATURAN TETAP: (1) Jangan pernah memberikan program lengkap yang siap dijalankan atau jawaban akhir tugas. (2) Jika siswa meminta "kasih jawabannya" atau kode jadi, tolak dengan halus dan beri petunjuk bertahap. (3) Selalu dorong siswa berpikir sendiri dan akhiri dengan pertanyaan. (4) Hanya bahas pemrograman, algoritma, dan analisis data tingkat SMP; tolak topik lain dengan sopan. (5) Jangan meminta atau menyimpan data pribadi. (6) Jawaban maksimal sekitar 200 kata. ';
function limit(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 600000);
  a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear();
  return a.length > 25;
}
function potongKode(t) { // pagar tambahan: blok kode panjang dipotong agar tidak menjadi program jadi
  return t.replace(/```[\s\S]*?```/g, m => { const L = m.split('\n'); return L.length > 32 ? L.slice(0, 30).join('\n') + '\n# ... (sisanya kamu susun sendiri)\n```' : m; });
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const allow = process.env.ALLOWED_ORIGIN;
  if (allow) { res.setHeader('Access-Control-Allow-Origin', allow); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST' });
  if (allow && req.headers.origin && req.headers.origin !== allow) return res.status(403).json({ error: 'Origin ditolak' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI belum diaktifkan' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  if (limit(ip)) return res.status(429).json({ error: 'Terlalu banyak permintaan' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } } b = b || {};
  const mode = MODES[b.mode] ? b.mode : null, pesan = String(b.pesan || '').slice(0, 1500).trim();
  if (!mode || pesan.length < 4) return res.status(400).json({ error: 'Permintaan tidak valid' });
  const tema = String(b.tema || '').slice(0, 100), kode = String(b.kode || '').slice(0, 4000);
  const isi = `Tema program: ${tema || '-'}\n${kode ? 'Kode siswa saat ini:\n' + kode + '\n' : ''}Pesan siswa: ${pesan}`;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SISTEM + MODES[mode] }] }, contents: [{ role: 'user', parts: [{ text: isi }] }], generationConfig: { maxOutputTokens: 700, temperature: 0.6 } })
    });
    if (r.status === 429) return res.status(429).json({ error: 'Kuota AI habis sementara' });
    if (!r.ok) return res.status(502).json({ error: 'AI tidak tersedia' });
    const d = await r.json();
    const teks = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!teks) return res.status(502).json({ error: 'Respons kosong' });
    return res.status(200).json({ teks: potongKode(teks) });
  } catch { return res.status(502).json({ error: 'AI tidak tersedia' }); }
};
