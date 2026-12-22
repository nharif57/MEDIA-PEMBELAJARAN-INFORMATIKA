# KELAS PAK ARIF — Integrasi Latihan Sumatif & CBT

## Yang dipertahankan
- Aplikasi pembelajaran versi upgrade tetap menjadi halaman utama.
- Modul evaluasi dari versi sebelumnya tersedia di folder `evaluasi/`.
- Tautan `Latihan Sumatif & CBT` ditambahkan ke navigasi utama.
- Dashboard guru pada modul evaluasi memiliki tab bank soal, sumatif akhir, pengaturan kode ujian/durasi, dan hasil siswa.
- BAB 1 dan BAB 2 memiliki bank 40 soal sumatif per bab pada data versi sebelumnya.

## Cara membuka
- Halaman pembelajaran: `/`
- Modul evaluasi: `/evaluasi/`
- Dashboard guru: buka `/evaluasi/#/guru` lalu masuk dengan sandi guru yang telah dikonfigurasi.

## Pengaturan CBT
Di Dashboard Guru > Sumatif akhir, atur kode ujian dan durasi. Soal sumatif yang sama digunakan untuk latihan (dengan pembahasan) dan ujian aman (tanpa kunci).

## Batasan penting sebelum digunakan resmi
1. Data dan hasil pada modul evaluasi versi ini masih disimpan di browser/perangkat (localStorage), bukan database terpusat.
2. Kata sandi dashboard guru pada versi ini merupakan pembatas akses antarmuka, bukan autentikasi server yang aman.
3. Pemeriksaan perpindahan tab/layar penuh hanya pengingat di sisi browser; tidak dapat menjamin siswa tidak melakukan kecurangan.
4. Kode ujian berada pada konfigurasi yang dikirim ke browser; jangan gunakan untuk ujian berisiko tinggi.
5. Modul evaluasi lama saat ini dikonfigurasi untuk BAB 1 dan BAB 2. Materi upgrade BAB 3 dan BAB 4 belum memiliki bank soal sumatif 40 soal yang tervalidasi di modul tersebut.
6. Gunakan untuk latihan/ujicoba terpantau sampai integrasi backend, autentikasi, dan penyimpanan terpusat selesai.

## Tahap berikutnya
Integrasikan autentikasi dan database terpusat (misalnya Supabase), pindahkan konfigurasi ujian ke server, simpan percobaan dan jawaban secara aman, serta perluas bank soal BAB 3 dan BAB 4 melalui proses validasi guru.
