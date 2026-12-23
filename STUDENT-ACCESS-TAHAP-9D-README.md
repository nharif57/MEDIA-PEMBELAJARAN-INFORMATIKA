# KELAS PAK ARIF — Student Access API (Tahap 9D)

Paket ini menambahkan endpoint server-side untuk akses siswa. Paket **belum mengubah** `index.html`, `app.js`, `util.js`, `guru.js`, `roster.js`, atau konfigurasi frontend.

## File
- `api/_lib/student-auth.js` — helper keamanan, Supabase REST, cookie, token, PIN.
- `api/student-classes.js` — daftar kelas aktif pada tahun ajaran aktif (tanpa data siswa).
- `api/student-class-access.js` — guru/admin mengatur atau mengganti PIN kelas.
- `api/student-login.js` — verifikasi siswa dan membuat sesi.
- `api/student-session.js` — memeriksa sesi dan status siswa.
- `api/student-logout.js` — mencabut sesi.

## Environment Variables di Vercel
Atur pada Project Settings → Environment Variables, untuk Production (dan Preview jika akan diuji di Preview):

1. `SUPABASE_URL` = URL proyek Supabase.
2. `SUPABASE_SERVICE_ROLE_KEY` = service_role key lama **atau** `SUPABASE_SECRET_KEY` = secret key server Supabase. Isi salah satu saja. Jangan pernah memasukkannya ke file frontend atau GitHub.
3. `SUPABASE_PUBLISHABLE_KEY` = publishable key proyek (dibutuhkan untuk memvalidasi access token guru melalui Auth).
4. `STUDENT_ACCESS_THROTTLE_SECRET` = rahasia acak minimal 32 karakter. Buat sendiri, jangan gunakan PIN kelas. Contoh pembangkit lokal: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
5. `ALLOWED_ORIGIN` = origin situs produksi, misalnya `https://nama-proyek.vercel.app` (tanpa garis miring di akhir). Jika domain custom aktif, gunakan origin domain utama tersebut.

Setelah mengubah Environment Variables, lakukan redeploy.

## Urutan pengujian
1. `GET /api/student-classes` — harus mengembalikan daftar kelas aktif.
2. Login sebagai guru di aplikasi, ambil access token dari sesi Supabase Auth (nanti akan dihubungkan melalui UI guru). Panggil `POST /api/student-class-access` dengan header `Authorization: Bearer <access_token>` dan body JSON `{ "class_id": "UUID_KELAS", "pin": "123456" }`. PIN 4–8 digit. Endpoint hanya menerima role `admin` atau `teacher` di `profiles`.
3. `POST /api/student-login` body JSON `{ "class_id": "UUID_KELAS", "student_number": "1", "pin": "123456" }`.
4. Jika berhasil, browser menerima cookie `kpa_student_session` (HttpOnly/Secure/SameSite=Lax). Respons hanya mengembalikan identitas siswa yang sudah diverifikasi.
5. `GET /api/student-session` memeriksa sesi.
6. `POST /api/student-logout` mencabut sesi dan menghapus cookie.

## Kebijakan keamanan
- Login ditolak jika pengaturan akses kelas belum dibuat, dinonaktifkan, atau PIN belum aktif.
- PIN di-hash dengan scrypt + salt acak; PIN mentah tidak disimpan.
- Token sesi acak hanya dikirim melalui cookie HttpOnly; database menyimpan SHA-256 token.
- Pembatasan percobaan memakai fungsi `register_student_access_attempt` dari migrasi 9C.
- Endpoint menggunakan service key hanya di server. Jangan menaruh key tersebut di browser.
- Endpoint belum menyimpan progres pembelajaran; integrasi progres akan menjadi tahap terpisah setelah login/session diuji.

## Catatan
Paket ini dibuat mengikuti skema audit: `students(id,class_id,student_number,full_name,is_active)`, `classes(id,class_name,academic_year_id,is_active)`, `academic_years(id,year_name,is_active)`, `profiles(id,role)`, dan tabel migrasi 9C. Jika struktur database diubah setelah audit, lakukan audit ulang sebelum deployment.
