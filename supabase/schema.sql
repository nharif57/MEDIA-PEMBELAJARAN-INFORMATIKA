-- Jalankan di Supabase: SQL Editor > New query > paste > Run
-- Desain tanpa login siswa: tabel TERTUTUP (RLS aktif tanpa policy). Semua akses lewat fungsi di bawah.
create extension if not exists pgcrypto;
create table if not exists data_kelas(
  id bigserial primary key,
  jenis text not null check (jenis in ('hasil','studio','lkpd','dataset')),
  kode text not null default '',
  data jsonb not null,
  dibuat timestamptz not null default now());
create index if not exists idx_data_kelas on data_kelas(jenis, kode);
create table if not exists pengaturan(k text primary key, v text not null);
alter table data_kelas enable row level security;
alter table pengaturan enable row level security;

-- Siswa menyimpan data (dibatasi jenis dan ukuran)
create or replace function simpan_data(p_jenis text, p_kode text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_jenis not in ('hasil','studio','lkpd','dataset') then raise exception 'jenis tidak valid'; end if;
  if length(p_data::text) > 20000 then raise exception 'data terlalu besar'; end if;
  insert into data_kelas(jenis, kode, data) values (p_jenis, left(coalesce(p_kode,''), 60), p_data);
end $$;

-- Dataset Kelas Hidup: siapa pun yang tahu kode kelas (minimal 6 karakter) dapat membaca dataset kelas itu
create or replace function ambil_data_kelas(p_jenis text, p_kode text) returns setof jsonb
language plpgsql security definer set search_path = public as $$
begin
  if p_jenis <> 'dataset' or length(coalesce(p_kode,'')) < 6 then raise exception 'ditolak'; end if;
  return query select data from data_kelas where jenis='dataset' and kode=p_kode order by id desc limit 500;
end $$;

-- Guru: membaca semua data dengan kunci rahasia (hash disimpan di tabel pengaturan)
create or replace function ambil_semua(p_kunci text, p_jenis text) returns table(jenis text, kode text, data jsonb, dibuat timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if encode(digest(coalesce(p_kunci,''), 'sha256'), 'hex') is distinct from (select v from pengaturan where k='kunci_guru_sha256') then
    raise exception 'ditolak'; end if;
  return query select d.jenis, d.kode, d.data, d.dibuat from data_kelas d
    where (coalesce(p_jenis,'')='' or d.jenis=p_jenis) order by d.id desc limit 5000;
end $$;

revoke all on function simpan_data(text,text,jsonb), ambil_data_kelas(text,text), ambil_semua(text,text) from public;
grant execute on function simpan_data(text,text,jsonb), ambil_data_kelas(text,text), ambil_semua(text,text) to anon;

-- LANGKAH WAJIB: ganti KUNCI-RAHASIA-ANDA, lalu jalankan baris ini sekali
-- insert into pengaturan values ('kunci_guru_sha256', encode(digest('KUNCI-RAHASIA-ANDA','sha256'),'hex'))
--   on conflict (k) do update set v = excluded.v;
