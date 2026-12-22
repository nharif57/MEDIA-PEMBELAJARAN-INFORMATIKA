# KELAS PAK ARIF v2 — Audit Awal dan Panduan Implementasi

## Status
Paket ini adalah **baseline hasil audit dan perbaikan bug awal**, bukan klaim bahwa seluruh target master plan sudah selesai atau aman dipakai untuk penilaian resmi.

## Perbaikan yang diterapkan
1. Latihan Sumatif tidak lagi menampilkan hitung mundur dan tidak otomatis dikumpulkan setelah 60 menit. Batas waktu hanya aktif pada mode ujian atau jika kelak diaktifkan secara eksplisit.
2. Mesin soal menangani soal Benar–Salah atau Menjodohkan yang kosong dengan skor 0, bukan `NaN`.
3. Kesalahan pengiriman data Supabase tidak lagi dibungkam di modul backend; siswa mendapat pemberitahuan jika pengiriman gagal.
4. Evaluasi kosong ditangani dengan pesan yang jelas, bukan membuka layar soal kosong.
5. Sintaks seluruh modul JavaScript dan validitas JSON data diperiksa.

## Hasil pemeriksaan statis
- Semua file JavaScript di `assets/js/` dan `api/` lolos `node --check`.
- Seluruh file JSON lolos parsing.
- BAB 1–4 masing-masing memiliki materi, bank kuis, dan 40 soal sumatif.
- Bank soal BAB 1–4 memakai lima tipe yang sudah ada: PG, PG kompleks, Benar–Salah, Menjodohkan, dan Esai.
- Data BAB 1–4 memiliki variasi tipe soal yang konsisten; tidak ditemukan soal PG/PGK tanpa opsi/jawaban, Benar–Salah tanpa pernyataan, atau Menjodohkan tanpa pasangan pada pemeriksaan struktur dasar.

## Temuan penting yang belum boleh dianggap selesai
1. **Akses siswa tanpa login belum terhubung ke daftar induk siswa.** Beranda saat ini meminta nama dan kelas/absen secara bebas dan menyimpannya di perangkat (`localStorage`). Jadi identitas belum divalidasi dengan roster guru.
2. **Supabase schema lama belum aman untuk produksi.** Fungsi `simpan_data` menerima kiriman anonim tanpa memvalidasi ID siswa/roster, kode kelas, sesi, atau batas frekuensi. Fungsi `ambil_data_kelas` mengandalkan kode yang diketahui pengguna. Jangan gunakan schema lama untuk data nilai resmi sebelum diganti.
3. **Login guru saat ini bukan autentikasi server.** Hash kata sandi guru berada di `data/config.json`, yang dapat diunduh publik. Ini hanya gerbang tampilan, bukan pengamanan dashboard atau data. Target final harus memakai Supabase Auth untuk guru/admin.
4. **Kunci jawaban ada di berkas JSON yang diunduh browser.** Karena itu mode ujian statis bukan ujian aman. Penilaian berisiko tinggi memerlukan bank kunci di server dan fungsi penilaian server-side.
5. **Rekap saat ini menggabungkan data lokal dan data server yang dimuat manual.** Belum ada jaminan satu hasil tersimpan persis sekali atau sinkronisasi lintas perangkat.
6. **Post-test khusus per BAB belum tersedia sebagai jenis evaluasi terpisah.** Saat ini terdapat Kuis berlevel, Latihan Sumatif, dan Ujian Aman. Jangan menganggap kuis berlevel otomatis sama dengan Post-test.
7. Pemeriksaan ini adalah audit statis dan pemeriksaan struktur data. Belum termasuk pengujian browser end-to-end di HP/komputer, pengujian beban, penetrasi keamanan, atau verifikasi koneksi ke proyek Supabase milik pengguna.

## Arsitektur final yang disepakati
- Guru sekaligus admin: satu akun Supabase Auth dengan hak pengelolaan penuh.
- Siswa: tanpa username/password. Masuk melalui QR/alamat platform, memilih kelas, lalu mengidentifikasi diri dengan data roster (kelas + nomor absen; nama ditampilkan untuk konfirmasi). PIN opsional dapat diaktifkan untuk evaluasi tertentu.
- Server memvalidasi siswa terhadap roster, menerbitkan sesi terbatas, menerima jawaban/hasil, dan mengaitkan data dengan ID siswa. Jangan mempercayai nama/kelas yang dikirim browser begitu saja.
- Siswa hanya melihat materi, aktivitas, dan hasil miliknya. Guru melihat rekap semua siswa dan dapat mengekspor laporan.
- Satu Assessment Engine bergaya CBT untuk Post-test dan Latihan Sumatif, mendukung PG, PG kompleks, Benar–Salah, Menjodohkan, dan Esai. CBT formal ditunda dari tahap implementasi saat ini.

## Panduan penerapan bertahap
### Tahap 0 — Cadangan dan staging
1. Duplikasikan repo GitHub ke branch baru, misalnya `staging-kpa`.
2. Simpan ZIP versi saat ini sebagai cadangan.
3. Jangan menimpa situs produksi sebelum semua pengujian selesai.

### Tahap 1 — Terapkan baseline perbaikan
1. Ekstrak ZIP ini.
2. Periksa perubahan di `assets/js/app.js`, `assets/js/soal.js`, `assets/js/backend.js`, dan `assets/js/util.js`.
3. Uji secara lokal melalui server statis (misalnya `npx serve .`); jangan membuka `index.html` langsung dengan `file://` karena aplikasi menggunakan JavaScript module dan fetch JSON.
4. Pastikan semua BAB terbuka, soal dapat dijawab, navigasi soal berfungsi, dan Latihan Sumatif tidak memiliki hitung mundur.

### Tahap 2 — Rancang database baru (sebelum mengaktifkan Supabase)
1. Buat proyek Supabase khusus staging.
2. Buat tabel guru/kelas/roster siswa, sesi siswa, asesmen, percobaan, jawaban, dan hasil.
3. Aktifkan RLS pada semua tabel.
4. Batasi akses baca/tulis guru berdasarkan `auth.uid()`.
5. Tutup akses langsung anonim ke tabel roster, jawaban, dan hasil.
6. Sediakan RPC terbatas untuk memulai sesi siswa dan menyimpan jawaban. RPC wajib memvalidasi sesi, siswa aktif, asesmen aktif, dan batas percobaan.
7. Pisahkan kunci jawaban dari JSON publik dan lakukan penilaian di server.
8. Jangan jalankan `supabase/schema.sql` lama pada produksi; skema tersebut hanya prototipe dan memiliki celah validasi identitas.

### Tahap 3 — Autentikasi guru/admin
1. Buat satu akun guru melalui Supabase Auth.
2. Ganti gerbang kata sandi lokal di `guru.js` dengan login Supabase Auth.
3. Pastikan semua RPC pengelolaan data memeriksa sesi Auth guru.
4. Hapus hash kata sandi guru dari `data/config.json`.

### Tahap 4 — Akses siswa tanpa login
1. Guru mengimpor roster (kelas, nomor absen, nama, status aktif) melalui CSV.
2. Buat kode akses kelas/QR untuk mengarahkan siswa ke kelas yang benar.
3. Siswa memilih kelas dan memasukkan nomor absen; nama ditampilkan untuk konfirmasi.
4. Server mencocokkan data dengan roster dan membuat sesi terbatas.
5. PIN opsional dapat diwajibkan untuk evaluasi yang memerlukan verifikasi lebih kuat.
6. Jangan menyimpan token sesi permanen di URL atau menampilkan data siswa lain.

### Tahap 5 — Assessment Engine dan rekap
1. Satukan tampilan pengerjaan Post-test dan Latihan Sumatif.
2. Pertahankan tipe soal: `pg`, `pgk`, `bs`, `jodoh`, `esai`.
3. Tambahkan tabel pemetaan soal ke tujuan pembelajaran agar nilai dapat direkap per kompetensi.
4. Simpan jawaban per percobaan di server dan cegah duplikasi submit menggunakan ID percobaan/idempotency key.
5. Dashboard guru menampilkan hasil per siswa, kelas, BAB, jenis evaluasi, dan tujuan pembelajaran.
6. Tambahkan ekspor CSV/XLSX setelah data server terverifikasi.

### Tahap 6 — Pengujian penerimaan
Uji minimal:
- Guru login/logout dan sesi kedaluwarsa.
- Siswa valid, siswa tidak terdaftar, siswa nonaktif, nomor absen salah, dan kode kelas salah.
- Dua siswa menggunakan perangkat yang sama secara bergantian.
- Siswa membuka dua tab/perangkat.
- Koneksi putus saat menyimpan dan pulih kembali.
- Jawaban semua tipe soal, termasuk skor parsial.
- Submit ganda, refresh halaman, dan sesi kedaluwarsa.
- Siswa tidak dapat membaca jawaban/kunci atau hasil siswa lain.
- Guru dapat melihat dan mengunduh rekap yang cocok dengan data uji.

## Catatan keamanan
Anon public key Supabase memang boleh berada di frontend, tetapi bukan pengganti RLS. Jangan pernah menaruh `service_role` key, password guru, atau kunci jawaban di file publik. Akses siswa tanpa login mengurangi friksi, tetapi tidak membuktikan secara kuat siapa yang mengerjakan; gunakan PIN/verifikasi guru untuk asesmen berisiko tinggi.
