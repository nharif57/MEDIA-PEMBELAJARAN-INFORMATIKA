// Generator perangkat ajar dari data bab: modul ajar (Pembelajaran Mendalam), kisi-kisi, naskah soal, kunci, kartu aktivitas
import {esc as e,ST} from './util.js';
import {TIPE} from './soal.js';
export const DIMENSI=['Keimanan dan Ketakwaan terhadap Tuhan YME','Kewargaan','Penalaran Kritis','Kreativitas','Kolaborasi','Kemandirian','Kesehatan','Komunikasi'];
const CSS='<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4}h1{font-size:18pt}h2{font-size:13pt;border-bottom:1px solid #999;margin-top:14pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #666;padding:4px;vertical-align:top}th{background:#e8eef7}.kartu{border:2px dashed #555;padding:10px;margin:8px;width:44%;display:inline-block;vertical-align:top;page-break-inside:avoid}</style>';
const wrap=(t,b)=>`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${e(t)}</title>${CSS}</head><body>${b}</body></html>`;
const TAHAP={teks:'Memahami',video:'Memahami',tree:'Memahami',banding:'Memahami',callout:'Mengaplikasi',urut:'Mengaplikasi',hitung:'Mengaplikasi',grafik:'Mengaplikasi',dataset:'Mengaplikasi',tautan:'Mengaplikasi',sandi:'Mengaplikasi',caesar:'Mengaplikasi',pilah:'Mengaplikasi',tandai:'Mengaplikasi',lkpd:'Merefleksi'};
const ringkas=(b)=>b.t==='teks'||b.t==='callout'?String(b.isi||'').replace(/\*\*/g,'').replace(/\s+/g,' ').slice(0,180):b.t==='urut'?'Urutan: '+(b.langkah||[]).join(' → '):b.t==='lkpd'?(b.item||[]).length+' butir LKPD / refleksi':b.t==='tree'?'Simulasi struktur pohon interaktif':b.t==='grafik'?'Simulasi tabel dan diagram':b.t==='hitung'?'Simulasi rumus: '+(b.rumus||''):b.t==='dataset'?'Pengumpulan data kelas dan analisis grafik':b.t==='banding'?'Perbandingan dua kode':b.t==='video'?'Video pembelajaran':b.t==='sandi'?'Simulator kekuatan kata sandi (offline)':b.t==='caesar'?'Alat dan tantangan Caesar Cipher':b.t==='pilah'?'Aktivitas memilah atau mengklasifikasi':b.t==='tandai'?'Aktivitas mengenali tanda mencurigakan':'';
export function modulAjar(c,li){
  const l=c.pelajaran[li],CFG=ST.CFG,tp=l.tp||`Peserta didik mampu menjelaskan dan menerapkan: ${l.judul}.`,pem=l.pemantik||`Mengapa "${l.judul}" penting dalam kehidupanmu sehari-hari?`;
  const by={Memahami:[],Mengaplikasi:[],Merefleksi:[]};(l.blok||[]).forEach(b=>(by[TAHAP[b.t]||'Memahami']).push(b));
  const lv=[1,2,3].map(v=>[v,(l.blok||[]).filter(b=>(b.level||[]).includes(v))]);
  const soalTerkait=[...(c.soal||[]),...(c.sumatif||[])].filter(s=>s.p===li).length;
  return wrap('Modul Ajar '+l.judul,`<h1>Modul Ajar Informatika</h1><table><tr><th>Satuan pendidikan</th><td>${e(CFG.sekolah)}</td><th>Penyusun</th><td>${e(CFG.guru)}</td></tr><tr><th>Mata pelajaran</th><td>Informatika</td><th>Fase / Kelas</th><td>D / IX</td></tr><tr><th>Bab</th><td>${e(c.nomor)}: ${e(c.judul)}</td><th>Alokasi waktu</th><td>${l.menit||10} menit</td></tr></table>
  <h2>Tujuan pembelajaran</h2><p>${e(tp)}</p><h2>Pertanyaan pemantik</h2><p>${e(pem)}</p>
  <h2>Dimensi Profil Lulusan</h2><p>${(l.dimensi&&l.dimensi.length?l.dimensi:['Penalaran Kritis','Kreativitas']).map(e).join('; ')}</p>
  <h2>Praktik pedagogis: Pembelajaran Mendalam</h2><p>Berkesadaran (mindful): siswa menetapkan tujuan, merefleksi cara belajar. Bermakna (meaningful): konteks nyata dan proyek. Menggembirakan (joyful): simulasi, tantangan, dan kuis berlevel.</p>
  <h2>Pengalaman belajar</h2>${Object.entries(by).map(([k,a])=>`<h3>${k}</h3>${a.length?`<ul>${a.map(b=>`<li><strong>${e(b.judul)}</strong> (${e(b.t)}): ${e(ringkas(b))}</li>`).join('')}</ul>`:'<p>-</p>'}`).join('')}
  <h2>Diferensiasi</h2><table><tr><th>Level</th><th>Kegiatan</th></tr>${lv.map(([v,a])=>`<tr><td>${['','Dasar (dengan bantuan)','Inti','Tantangan'][v]}</td><td>${a.length?a.map(b=>e(b.judul)).join('; '):'Seluruh blok umum'}</td></tr>`).join('')}</table><p>Representasi ganda: teks, diagram, audio (tombol dengarkan), dan praktik; siswa boleh memilih jalur yang membantunya.</p>
  <h2>Asesmen</h2><ul><li>Formatif: simulasi dan aktivitas urutan, LKPD, pemanasan terjadwal, ${soalTerkait} soal bank terkait pelajaran ini.</li><li>Sumatif: ${(c.sumatif||[]).length} soal sumatif bab.</li><li>Cek mandiri tanpa bantuan untuk melihat pemahaman yang sebenarnya.</li></ul>`);
}
export function kisiKisi(c){
  const rows=(c.sumatif||[]).map((s,i)=>`<tr><td>${i+1}</td><td>${e(c.pelajaran[s.p]?.judul||'-')}</td><td>${TIPE[s.tipe||'pg']}</td><td>Level ${s.lv||1}</td><td>${e((s.q||'').slice(0,90))}</td></tr>`).join('');
  const cnt={};(c.sumatif||[]).forEach(s=>cnt[s.tipe||'pg']=(cnt[s.tipe||'pg']||0)+1);
  return wrap('Kisi-kisi '+c.nomor,`<h1>Kisi-kisi Sumatif ${e(c.nomor)}</h1><p>${e(c.judul)} · Jumlah soal: ${(c.sumatif||[]).length} · ${Object.entries(cnt).map(([k,v])=>`${TIPE[k]} ${v}`).join(', ')}</p><table><tr><th>No</th><th>Materi</th><th>Bentuk</th><th>Level</th><th>Indikator / pokok soal</th></tr>${rows}</table>`);
}
const opt=(s)=>(s.opsi||[]).map((o,i)=>`<div>${'ABCDEFGH'[i]}. ${e(o)}</div>`).join('');
export function naskah(c,kunci){
  const body=(c.sumatif||[]).map((s,i)=>{const t=s.tipe||'pg';let b=`<p><strong>${i+1}.</strong> ${e(s.q)}</p>${s.kode?`<pre>${e(s.kode)}</pre>`:''}`;
    if(t==='pg'||t==='pgk')b+=opt(s);if(t==='bs')b+=`<table><tr><th>Pernyataan</th><th>Benar</th><th>Salah</th></tr>${s.pernyataan.map(x=>`<tr><td>${e(x.t)}</td><td></td><td></td></tr>`).join('')}</table>`;
    if(t==='jodoh')b+=`<table><tr><th>Kiri</th><th>Pasangan</th></tr>${s.pasangan.map(x=>`<tr><td>${e(x.l)}</td><td>${kunci?e(x.r):''}</td></tr>`).join('')}</table>${kunci?'':`<p>Pilihan: ${s.pasangan.map(x=>e(x.r)).sort().join(' | ')}</p>`}`;
    if(t==='esai'&&!kunci)b+='<p>Jawab: ______________________________________________</p>';
    if(kunci){b+=`<p style="color:#064"><strong>Kunci:</strong> ${t==='pg'?'ABCDEFGH'[s.jawab]:t==='pgk'?s.jawab.map(j=>'ABCDEFGH'[j]).join(', '):t==='bs'?s.pernyataan.map((x,k)=>`${k+1}${x.b?'B':'S'}`).join(' '):t==='jodoh'?'sesuai tabel':e(s.kunci||'')+(s.kata?.length?' (kata kunci: '+e(s.kata.join(', '))+')':'')}${s.jelas?' · '+e(s.jelas):''}</p>`}
    return b}).join('');
  return wrap('Naskah '+c.nomor,`<h1>${kunci?'Kunci dan Pembahasan':'Naskah Soal Sumatif'} ${e(c.nomor)}</h1><p>${e(c.judul)}${kunci?'':'<br>Nama: ________________ Kelas: ______'}</p>${body}`);
}
export function kartu(c){
  const cards=[];c.pelajaran.forEach((l,li)=>(l.blok||[]).forEach(b=>{
    if(b.t==='callout')cards.push(`<div class="kartu"><small>${e(c.nomor)} · Pelajaran ${li+1}</small><h3>${e(b.judul)}</h3><p>${e(String(b.isi||'').replace(/\*\*/g,''))}</p></div>`);
    if(b.t==='urut')cards.push(`<div class="kartu"><small>${e(c.nomor)} · Susun urutan</small><h3>${e(b.judul)}</h3><p>Gunting potongan, lalu susun urutan yang benar:</p><ul>${[...(b.langkah||[])].sort(()=>Math.random()-.5).map(x=>`<li>${e(x)}</li>`).join('')}</ul></div>`)}));
  return wrap('Kartu aktivitas '+c.nomor,`<h1>Kartu Aktivitas Unplugged ${e(c.nomor)}</h1><p>Cetak, gunting, dan bagikan. Tidak memerlukan internet atau perangkat.</p>${cards.join('')||'<p>Belum ada aktivitas.</p>'}`);
}
