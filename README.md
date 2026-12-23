# KELAS PAK ARIF v2 - Studio Co-Creator (siap pakai)

Situs statis tanpa login siswa. Guru mengelola isi dari menu **Guru**. Fitur AI dan backend bersifat opsional: situs tetap berfungsi penuh tanpa keduanya.

## Pasang (sekali)
1. Unggah folder ini ke repo GitHub. Di Vercel: Add New > Project > pilih repo > Deploy.
2. Buka situs > Guru (kata sandi awal `guru2026`) > Situs dan publikasi > ganti kata sandi.
3. Publikasi perubahan: isi repo dan token GitHub (fine-grained, izin Contents: read and write) lalu klik Publikasikan.

## Yang baru di versi ini
| Fase | Fitur | Perlu server? |
|---|---|---|
| 1 | Pemanasan 5 menit (pengulangan terjadwal lintas bab), petunjuk bertingkat berbasis miskonsepsi, Generator Perangkat Ajar (modul ajar, kisi-kisi, naskah, kunci, kartu cetak), mode offline | Tidak |
| 2 | Indeks Kemandirian, Dataset Kelas Hidup, kelompok belajar otomatis (diferensiasi), pengumpulan hasil semua siswa | Opsional: Supabase atau Google Sheets |
| 3 | Co-Creator AI berpagar di dalam Studio | Opsional: Vercel Function + Gemini API |

**Studio Co-Creator** (menu bab, jika diaktifkan): Ide, Pahami (prediksi sebelum menjalankan), Susun dan uji (catatan debugging), Cek mandiri tanpa AI (menelusuri kode dari konsep di kode siswa sendiri), Refleksi. Rapor menunjukkan selisih kualitas karya dan pemahaman nyata (Indeks Kemandirian) serta kecocokan keyakinan siswa dengan hasil cek.
Siswa tetap boleh memakai Gemini sendiri: Studio menyediakan prompt pembuka yang meminta kerangka berlubang, bukan kode jadi.

## Mengaktifkan backend kelas gratis (Supabase)
1. supabase.com > New project (paket Free).
2. SQL Editor: tempel isi `supabase/schema.sql` > Run. Lalu jalankan baris `insert into pengaturan ...` di bagian bawah file setelah mengganti KUNCI-RAHASIA-ANDA.
3. Project Settings > API: salin Project URL dan anon public key.
4. Situs > Guru > Situs dan publikasi: pilih Supabase, tempel URL dan anon key, isi Kunci guru (tersimpan hanya di perangkat Anda) > Publikasikan.
Desain tanpa login: tabel tertutup, siswa hanya dapat menyimpan lewat fungsi `simpan_data`; dataset kelas dibaca dengan kode kelas; guru membaca semua data dengan kunci guru.
Catatan paket gratis: proyek Free dijeda jika tidak aktif sekitar 7 hari (misalnya libur sekolah). Cukup buka dasbor Supabase untuk mengaktifkannya lagi, atau buat pengingat mingguan. Cek batas terbaru di halaman harga Supabase.

## Mengaktifkan Co-Creator AI (gratis)
1. aistudio.google.com > Get API key.
2. Vercel > Project > Settings > Environment Variables: tambahkan `GEMINI_API_KEY` (wajib). Opsional `GEMINI_MODEL` (nama model terbaru dari AI Studio) dan `ALLOWED_ORIGIN` (alamat situs Anda).
3. Redeploy. Di Guru > Situs: centang Tampilkan panel AI.
Fungsi `api/tutor.js` memegang kunci API di server, membatasi 25 permintaan per 10 menit per alamat IP, dan memaksa AI tidak memberi program jadi (mode: ide, kerangka berlubang, petunjuk debugging, jelaskan konsep). Batas bantuan per proyek siswa diatur di pengaturan.
**Privasi:** pada paket gratis Gemini API, Google menyatakan konten dapat dipakai untuk memperbaiki produknya. Karena itu panel melarang siswa menulis data pribadi dan tidak mengirim nama. Untuk data yang lebih sensitif gunakan paket berbayar.
**Firebase:** Firestore cocok untuk data, tetapi fungsi server (Cloud Functions) memerlukan paket Blaze berbayar, jadi proxy AI sebaiknya tetap di Vercel.

## Google Sheets (alternatif backend)
Tempel `apps-script.gs` di Apps Script, deploy sebagai web app, lalu isi alamat dan kunci di Situs.

## Perangkat ajar
Guru > Perangkat ajar: pilih bab. Modul ajar per pelajaran (tujuan, pemantik, dimensi profil lulusan, pengalaman belajar memahami-mengaplikasi-merefleksi, diferensiasi, asesmen), kisi-kisi, naskah, kunci, dan kartu aktivitas unplugged. Unduh sebagai Word atau cetak. Cek kesesuaian format dengan ketentuan sekolah dan Kemendikdasmen.

## Keamanan ujian
Pencegah saja (situs statis): kunci jawaban ada di berkas data. Untuk ujian bernilai tinggi tetap awasi di kelas.

## Struktur
`api/tutor.js` (AI), `supabase/schema.sql`, `assets/js/*` (app, studio, pemanasan, guru, perangkat, backend, soal, blocks, blocks2, util), `data/*.json` (seluruh isi), `legacy/` (Bab lama), `sw.js` + `manifest.webmanifest` (PWA). Tes lokal: `npx serve .` (fitur AI hanya jalan di Vercel).

## Mode Penelitian (baru)
Guru > Penelitian: aktifkan mode, pilih tes yang dibuka (Form A pretest, B posttest, C retensi), acak kelas ke kelompok Studio dan Kontrol, lalu unduh CSV untuk analisis (templat: Templat_Analisis_Penelitian.xlsx).
- Siswa memasukkan **kode peserta anonim** di Beranda dan membuka menu Tes penelitian (mode ujian aman, skor tidak ditampilkan kecuali diizinkan).
- Kelompok ditentukan dari kelas lewat peta (mis. IX-A=studio, IX-B=kontrol). Kelompok kontrol tidak melihat menu Studio.
- Tes: 3 bentuk paralel x 20 butir di `data/penelitian.json` (jawaban butir menelusuri kode diverifikasi dengan menjalankan kodenya). Naskah dan kunci dapat diunduh sebagai Word.
- Tab Penelitian menampilkan rerata (SD), gain Hake, ukuran efek Hedges g, dan rerata per kelas. Unit perlakuan adalah kelas; anggap hasil eksploratif.
- Validasi instrumen (ahli, uji coba, reliabilitas) wajib dilakukan sebelum pengambilan data.

## Bab 3 (baru): Literasi Digital untuk Produktivitas
`data/bab3.json`: 9 pelajaran, 13 soal latihan berlevel, 40 soal sumatif (24 pilihan ganda, 5 pilihan ganda kompleks, 4 benar-salah, 3 menjodohkan, 4 esai), kode ujian KPA-B3. Materi ditulis ulang (bukan salinan buku teks); cek ketentuan lisensi buku sumber bila akan mengutip lebih banyak.
Catatan: Bab 3 berfokus pada praktik di aplikasi (Word, Excel, PowerPoint, Canva). Media ini menyimpan jawaban dan tautan hasil karya (Google Drive), bukan berkas karya itu sendiri.

## Bab 4 (baru): Keamanan Digital
`data/bab4.json`: 10 pelajaran, 14 soal latihan, 40 soal sumatif, kode ujian KPA-B4.
Blok interaktif baru (bisa ditambah dan diedit guru di menu Bab dan materi): **Simulator kata sandi** (dihitung di perangkat, tidak dikirim ke mana pun), **Alat Caesar Cipher** dengan tantangan, **Aktivitas memilah**, dan **Kenali tanda mencurigakan** (phishing dan unggahan berisiko).
Catatan: LKPD Bab 4 meminta siswa menulis jenis informasi, bukan data asli. Jangan meminta siswa mengetik kata sandi, nomor identitas, atau akun asli ke LKPD maupun ke situs pengecek.


## Modul Manajemen Kelas & Peserta Didik (tambahan)

Area guru memiliki tab **Kelas & siswa** yang menggunakan Supabase Auth dan tabel `academic_years`, `classes`, serta `students` yang sudah ada. Fitur meliputi tambah/nonaktifkan kelas, tambah tahun ajaran, aktivasi tahun ajaran, tambah/edit/nonaktifkan peserta didik, impor CSV dengan pratinjau validasi, dan ekspor CSV.

Format CSV impor menggunakan tiga header wajib: `class_name,student_number,full_name`. Nama kelas harus cocok dengan kelas aktif di database. `student_number` adalah nomor absen dalam kelas, bukan NISN. Keunikan akhir tetap dijaga oleh constraint database.

**Batasan tahap ini:** impor mendukung CSV (belum XLSX); pengeditan siswa mengubah nama dan nomor absen, sedangkan pemindahan kelas belum disediakan. Student Access belum memvalidasi identitas siswa melalui roster; halaman siswa lama belum diubah. Jangan menganggap modul ini sebagai autentikasi siswa.

Sebelum deploy, pastikan kebijakan RLS untuk `academic_years`, `classes`, dan `students` mengizinkan peran staf yang dimaksud. Frontend hanya memakai Supabase Publishable Key; jangan pernah menaruh `service_role`/secret key di browser.
