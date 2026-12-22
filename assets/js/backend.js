// Backend opsional (Supabase) tanpa login siswa: semua akses lewat fungsi RPC. Lihat supabase/schema.sql
import {ST,ls} from './util.js';
const c=()=>ST.CFG?.backend||{};
export const aktif=()=>c().tipe==='supabase'&&!!c().url&&!!c().anonKey;
async function rpc(fn,args){const k=c();const r=await fetch(`${k.url.replace(/\/$/,'')}/rest/v1/rpc/${fn}`,{method:'POST',headers:{apikey:k.anonKey,Authorization:'Bearer '+k.anonKey,'Content-Type':'application/json'},body:JSON.stringify(args)});if(!r.ok)throw new Error('Backend '+r.status);const t=await r.text();return t?JSON.parse(t):null}
export const simpan=(jenis,data,kode='')=>aktif()?rpc('simpan_data',{p_jenis:jenis,p_kode:kode,p_data:data}):Promise.resolve(null);
export const ambilKelas=(jenis,kode)=>aktif()?rpc('ambil_data_kelas',{p_jenis:jenis,p_kode:kode}):Promise.reject(new Error('Backend belum diatur'));
export const ambilGuru=jenis=>aktif()?rpc('ambil_semua',{p_kunci:ls.get('kpa_kunci_guru',''),p_jenis:jenis||''}):Promise.reject(new Error('Backend belum diatur'));
export const hook=h=>simpan(h.mode==='studio'?'studio':h.mode==='lkpd'?'lkpd':'hasil',h,h.kelas||'');
