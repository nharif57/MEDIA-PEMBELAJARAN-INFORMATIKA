# KELAS PAK ARIF — Paket Konsolidasi (Release Candidate)

## Yang sudah diperbaiki
- Sumber aplikasi tetap SPA tunggal; materi BAB 1–4 tetap memakai `data/bab1.json` sampai `data/bab4.json`.
- Loader memeriksa HTTP status dan struktur JSON; kegagalan tiap BAB dicatat jelas di Console, tidak ditelan diam-diam.
- Login area guru/admin dipindahkan dari `guruHash` publik ke Supabase Auth (`signInWithPassword`).
- Setelah login, aplikasi memeriksa baris `profiles` milik pengguna dan hanya menerima role `admin` atau `teacher`.
- Keluar menggunakan `supabase.auth.signOut()`.
- `guruHash` dan instruksi hash dihapus dari `data/config.json`.
- Supabase Secret/service_role tidak disimpan di frontend.

## Konfigurasi wajib sebelum deploy
1. Buka `assets/js/supabase-config.js`.
2. Isi `SUPABASE_URL` dengan Project URL dan `SUPABASE_PUBLISHABLE_KEY` dengan Publishable Key dari Supabase Dashboard > Connect.
3. Jangan gunakan Secret Key atau service_role.
4. Pastikan akun guru/admin sudah ada di Authentication dan `profiles.id` sama dengan Auth UID, dengan role `admin` atau `teacher`.
5. Commit seluruh isi folder proyek ke repositori GitHub yang terhubung ke Vercel.

## Catatan integrasi database yang belum boleh dianggap selesai
Paket ini mengaktifkan Supabase Auth untuk area guru dan menginisialisasi client. Penyimpanan progres, jawaban asesmen, refleksi, data siswa anonim, dan dashboard laporan belum seluruhnya dimigrasikan dari localStorage/legacy RPC ke skema akademik baru. Jangan gunakan untuk penilaian resmi/produksi sebelum alur tersebut selesai diuji dan diamankan dengan RLS/Edge Functions.

## Pengujian setelah deploy
- Beranda menampilkan empat BAB.
- Console menunjukkan `bab1` sampai `bab4 berhasil dimuat`.
- URL `https://DOMAIN/data/bab3.json` dan `bab4.json` harus merespons JSON.
- Login guru/admin harus berhasil; akun tanpa profil/peran yang sesuai harus ditolak.
- Cek tidak ada error JS pada halaman siswa dan halaman guru.
