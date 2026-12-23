// Area guru: edit & tambah semua (bab, materi, bank soal, sumatif, situs), lihat hasil, publikasi ke GitHub
import {$,$$,esc as e,ls,ST,GAYA,LEVEL,dl,toast,sha,getP,setP} from './util.js';
import {TIPE,NEW} from './soal.js';
import {kelompokDari} from './util.js';
import {modulAjar,kisiKisi,naskah,kartu,DIMENSI} from './perangkat.js';
import {ambilGuru,aktif as beAktif} from './backend.js';
import {supabase, supabaseConfigured} from './supabase-client.js';
import {viewRoster} from './roster.js';
let DR=null,DC=null,saveT,OPEN=new Set(),REMOTE=[];
const set=h=>{$('#main').innerHTML=h};
const treeTxt=n=>{const o=[],w=(x,d)=>{o.push('  '.repeat(d)+x.n);(x.a||[]).forEach(c=>w(c,d+1))};if(n)w(n,0);return o.join('\n')};
const treeParse=t=>{const L=t.split('\n').filter(x=>x.trim());if(!L.length)return {n:'Root'};const root={n:L[0].trim()},st=[[0,root]];
  for(const l of L.slice(1)){const d=Math.max(1,Math.floor((l.length-l.trimStart().length)/2));while(st.length>1&&st[st.length-1][0]>=d)st.pop();const par=st[st.length-1][1],nd={n:l.trim()};(par.a=par.a||[]).push(nd);st.push([d,nd])}return root};
const fld=(label,path,val,o={})=>{
  const a=`data-p="${path}"${o.num?' data-num':''}${o.lines?' data-lines':''}${o.tree?' data-tree':''}`,v=o.lines?(val||[]).join('\n'):o.tree?treeTxt(val):val??'';
  const lab=label?`<label class="f">${label}</label>`:'';
  if(o.area||o.lines||o.tree)return lab+`<textarea ${a} placeholder="${e(o.ph||'')}" ${o.tall?'style="min-height:150px"':''}>${e(v)}</textarea>`;
  return lab+`<input type="${o.color?'color':o.num?'number':'text'}" ${a} value="${e(v)}" placeholder="${e(o.ph||'')}">`};
const sel=(path,val,opts,o={})=>`<select data-p="${path}" ${o.num?'data-num':''} ${o.bool?'data-bool':''} aria-label="${e(o.label||'pilihan')}">${opts.map(([k,v])=>`<option value="${k}" ${String(k)===String(val)?'selected':''}>${e(v)}</option>`).join('')}</select>`;
const ctl=(path,i,n)=>`<span class="row"><button class="btn ghost sm" data-act="mv" data-path="${path}" data-i="${i}" data-d="-1" ${i?'':'disabled'} aria-label="Naik">▲</button><button class="btn ghost sm" data-act="mv" data-path="${path}" data-i="${i}" data-d="1" ${i<n-1?'':'disabled'} aria-label="Turun">▼</button><button class="btn bad sm" data-act="del" data-path="${path}" data-i="${i}">Hapus</button></span>`;
const push=(path,tpl,label)=>`<button class="btn ghost sm" data-act="push" data-path="${path}" data-tpl="${e(JSON.stringify(tpl))}">${label}</button>`;
const det=(key,title,body)=>`<details class="card" data-k="${key}" ${OPEN.has(key)?'open':''}><summary><strong>${title}</strong></summary>${body}</details>`;
const BLOCKS={sandi:{t:'sandi',judul:'Simulator kata sandi',petunjuk:'Coba beberapa contoh kata sandi dan amati hasilnya.',gaya:['kinestetik','visual']},caesar:{t:'caesar',judul:'Alat Caesar Cipher',petunjuk:'',teks:'selamat belajar',geser:3,tantangan:[{cipher:'fdhvdu',kunci:'caesar',petunjuk:'Geser -3'}],gaya:['kinestetik']},pilah:{t:'pilah',judul:'Pilah butir',petunjuk:'Pilih kategori yang tepat.',kategori:['Kategori A','Kategori B'],item:[{t:'Butir 1',k:0},{t:'Butir 2',k:1}],gaya:['kinestetik']},tandai:{t:'tandai',judul:'Kenali tanda mencurigakan',konteks:'Periksa pesan berikut.',petunjuk:'Ketuk bagian yang mencurigakan.',segmen:[{t:'Bagian mencurigakan',c:true,a:'Alasan'},{t:'Bagian aman',c:false,a:''}],gaya:['kinestetik','visual']},tautan:{t:'tautan',judul:'Tautan',teks:'',href:'#/',label:'Buka',gaya:['kinestetik']},dataset:{t:'dataset',judul:'Dataset kelas hidup',petunjuk:'',kode:'',kolom:[{label:'Kategori',tipe:'text'},{label:'Nilai',tipe:'num'}],gaya:['kinestetik']},teks:{t:'teks',judul:'Judul',isi:'',gaya:['baca']},callout:{t:'callout',judul:'Coba sendiri',isi:'',gaya:['kinestetik']},video:{t:'video',judul:'Video',yt:'',gaya:['visual','auditori']},urut:{t:'urut',judul:'Susun langkah',langkah:['Langkah 1','Langkah 2'],gaya:['kinestetik']},
  tree:{t:'tree',judul:'Struktur',simpul:{n:'Root',a:[{n:'Anak 1'},{n:'Anak 2'}]},gaya:['visual']},grafik:{t:'grafik',judul:'Grafik data',data:[['A',10],['B',20]],gaya:['visual']},
  hitung:{t:'hitung',judul:'Simulasi hitung',kode:'x = (b + c) / a',rumus:'(b + c) / a',hasil:'Nilai x',vars:[{k:'a',v:2},{k:'b',v:4},{k:'c',v:6}],gaya:['kinestetik']},
  banding:{t:'banding',judul:'Perbandingan',kiri:{judul:'A',kode:''},kanan:{judul:'B',kode:''},gaya:['visual']},lkpd:{t:'lkpd',judul:'LKPD',item:[{tipe:'esai',q:'Pertanyaan?'}],gaya:['kinestetik','baca']}};
const BNAME={sandi:'Simulator kata sandi',caesar:'Alat Caesar Cipher',pilah:'Aktivitas memilah',tandai:'Kenali tanda (phishing dll.)',tautan:'Tautan / tombol',dataset:'Dataset kelas hidup',teks:'Teks',callout:'Kotak aktivitas',video:'Video YouTube',urut:'Susun urutan',tree:'Pohon (tree)',grafik:'Tabel + diagram',hitung:'Simulasi rumus',banding:'Bandingkan dua kode',lkpd:'LKPD / refleksi'};

function blockForm(b,bp){
  const t=b.t;let h=fld('Judul',bp+'.judul',b.judul);
  if(t==='teks'||t==='callout')h+=fld('Isi (**tebal**; baris kosong = paragraf baru)',bp+'.isi',b.isi,{area:1,tall:1});
  if(t==='video')h+=fld('ID video YouTube',bp+'.yt',b.yt,{ph:'contoh: dQw4w9WgXcQ'});
  if(t==='urut')h+=fld('Langkah (satu per baris, urutan yang benar)',bp+'.langkah',b.langkah,{lines:1});
  if(t==='tree')h+=fld('Struktur pohon (anak = menjorok 2 spasi)',bp+'.simpul',b.simpul,{tree:1,tall:1});
  if(t==='grafik')h+=`<label class="f">Data (kategori dan nilai)</label>`+(b.data||[]).map((r,i,a)=>`<div class="row">${fld('',`${bp}.data.${i}.0`,r[0])}${fld('',`${bp}.data.${i}.1`,r[1],{num:1})}${ctl(bp+'.data',i,a.length)}</div>`).join('')+push(bp+'.data',['Baru',10],'Tambah baris');
  if(t==='hitung'){h+=fld('Kode yang ditampilkan',bp+'.kode',b.kode,{area:1})+fld('Rumus (pakai nama variabel, + - * / dan kurung)',bp+'.rumus',b.rumus)+fld('Label hasil',bp+'.hasil',b.hasil)+`<label class="f">Variabel</label>`+(b.vars||[]).map((v,i,a)=>`<div class="row">${fld('',`${bp}.vars.${i}.k`,v.k,{ph:'nama'})}${fld('',`${bp}.vars.${i}.v`,v.v,{num:1})}${ctl(bp+'.vars',i,a.length)}</div>`).join('')+push(bp+'.vars',{k:'z',v:1},'Tambah variabel')}
  if(t==='banding')h+=fld('Judul kiri',bp+'.kiri.judul',b.kiri?.judul)+fld('Kode kiri',bp+'.kiri.kode',b.kiri?.kode,{area:1})+fld('Judul kanan',bp+'.kanan.judul',b.kanan?.judul)+fld('Kode kanan',bp+'.kanan.kode',b.kanan?.kode,{area:1});
  if(t==='lkpd')h+=`<label class="f">Butir LKPD</label>`+(b.item||[]).map((it,i,a)=>`<div class="sub"><div class="row">${sel(`${bp}.item.${i}.tipe`,it.tipe,[['esai','Esai / refleksi'],['isian','Isian berkunci'],['skala','Skala paham 1-5']])}${ctl(bp+'.item',i,a.length)}</div>${fld('Pertanyaan',`${bp}.item.${i}.q`,it.q,{area:1})}${it.tipe==='isian'?fld('Kode soal (opsional)',`${bp}.item.${i}.kode`,it.kode,{area:1})+fld('Kunci jawaban (satu per baris, semua diterima)',`${bp}.item.${i}.kunci`,it.kunci,{lines:1})+fld('Pesan jika benar',`${bp}.item.${i}.benar`,it.benar)+fld('Pesan jika salah',`${bp}.item.${i}.salah`,it.salah):''}${it.tipe!=='skala'?fld('Petunjuk isian (placeholder)',`${bp}.item.${i}.ph`,it.ph):''}</div>`).join('')+push(bp+'.item',{tipe:'esai',q:'Pertanyaan baru'},'Tambah butir');
  if(t==='sandi')h+=fld('Petunjuk',bp+'.petunjuk',b.petunjuk,{area:1});
  if(t==='caesar')h+=fld('Petunjuk (opsional)',bp+'.petunjuk',b.petunjuk,{area:1})+fld('Teks awal',bp+'.teks',b.teks)+fld('Geser awal',bp+'.geser',b.geser,{num:1})+`<label class="f">Tantangan (siswa memecahkan ciphertext)</label>`+(b.tantangan||[]).map((x,i,a)=>`<div class="sub">${fld('Ciphertext',`${bp}.tantangan.${i}.cipher`,x.cipher)}${fld('Jawaban (plaintext)',`${bp}.tantangan.${i}.kunci`,x.kunci)}${fld('Petunjuk',`${bp}.tantangan.${i}.petunjuk`,x.petunjuk)}${ctl(bp+'.tantangan',i,a.length)}</div>`).join('')+push(bp+'.tantangan',{cipher:'',kunci:'',petunjuk:''},'Tambah tantangan');
  if(t==='pilah')h+=fld('Petunjuk',bp+'.petunjuk',b.petunjuk,{area:1})+fld('Kategori (satu per baris)',bp+'.kategori',b.kategori,{lines:1})+`<label class="f">Butir dan kategori yang benar</label>`+(b.item||[]).map((x,i,a)=>`<div class="row">${fld('',`${bp}.item.${i}.t`,x.t)}${sel(`${bp}.item.${i}.k`,x.k,(b.kategori||[]).map((k,j)=>[j,k]),{num:1})}${ctl(bp+'.item',i,a.length)}</div>`).join('')+push(bp+'.item',{t:'',k:0},'Tambah butir')+fld('Pesan jika ada yang salah (opsional)',bp+'.jelas',b.jelas,{area:1});
  if(t==='tandai')h+=fld('Konteks (mis. jenis pesan)',bp+'.konteks',b.konteks)+fld('Petunjuk',bp+'.petunjuk',b.petunjuk,{area:1})+`<label class="f">Segmen pesan (tandai mana yang mencurigakan dan alasannya)</label>`+(b.segmen||[]).map((x,i,a)=>`<div class="sub">${fld('',`${bp}.segmen.${i}.t`,x.t,{area:1})}<div class="row">${sel(`${bp}.segmen.${i}.c`,x.c?1:0,[[1,'Mencurigakan'],[0,'Aman']],{bool:1})}${fld('',`${bp}.segmen.${i}.a`,x.a,{ph:'Alasan (untuk yang mencurigakan)'})}${ctl(bp+'.segmen',i,a.length)}</div></div>`).join('')+push(bp+'.segmen',{t:'',c:false,a:''},'Tambah segmen');
  if(t==='tautan')h+=fld('Teks',bp+'.teks',b.teks,{area:1})+fld('Alamat tujuan (mis. #/c/bab2/studio)',bp+'.href',b.href)+fld('Label tombol',bp+'.label',b.label);
  if(t==='dataset')h+=fld('Petunjuk untuk siswa',bp+'.petunjuk',b.petunjuk,{area:1})+fld('Kode kelas bawaan (mis. SMP57-9C-SAMPAH, min 6 karakter)',bp+'.kode',b.kode)+`<label class="f">Kolom isian (kolom teks pertama = kategori, kolom angka pertama = nilai grafik)</label>`+(b.kolom||[]).map((k,i,a)=>`<div class="row">${fld('',`${bp}.kolom.${i}.label`,k.label)}${sel(`${bp}.kolom.${i}.tipe`,k.tipe,[['text','Teks'],['num','Angka']])}${ctl(bp+'.kolom',i,a.length)}</div>`).join('')+push(bp+'.kolom',{label:'Kolom baru',tipe:'text'},'Tambah kolom');
  h+=`<label class="f">Cocok untuk gaya belajar (kosong = semua)</label><div class="pick">${Object.keys(GAYA).map(g=>`<label><input type="checkbox" data-arr="${bp}.gaya" value="${g}" ${(b.gaya||[]).includes(g)?'checked':''}> ${g}</label>`).join('')}</div>
   <label class="f">Tampil untuk level (kosong = semua)</label><div class="pick">${[1,2,3].map(v=>`<label><input type="checkbox" data-arr="${bp}.level" data-num value="${v}" ${(b.level||[]).includes(v)?'checked':''}> ${LEVEL[v].split(' ')[0]}</label>`).join('')}</div>`;
  return h;
}
function soalForm(s,pp,lessons){
  const t=s.tipe||'pg';s.miskonsepsi=s.miskonsepsi||[];let h=`<div class="row"><select data-tipe="${pp}" aria-label="Bentuk soal">${Object.entries(TIPE).map(([k,v])=>`<option value="${k}" ${k===t?'selected':''}>${v}</option>`).join('')}</select>
   ${sel(pp+'.lv',s.lv||1,[[1,'Level 1'],[2,'Level 2'],[3,'Level 3']],{num:1,label:'Level'})}
   ${sel(pp+'.p',s.p??'',[['','Pelajaran terkait: -'],...lessons.map((l,i)=>[i,`Pelajaran ${i+1}: ${l.judul.slice(0,30)}`])],{num:1,label:'Pelajaran terkait'})}</div>`+fld('Pertanyaan / pokok soal',pp+'.q',s.q,{area:1});
  if(t==='pg'||t==='pgk')h+=`<label class="f">Pilihan jawaban (tandai ${t==='pg'?'satu':'semua'} yang benar)</label>`+(s.opsi||[]).map((o,i,a)=>`<div class="row">${t==='pg'?`<input type="radio" name="r${pp}" data-radio="${pp}.jawab" value="${i}" ${s.jawab===i?'checked':''} aria-label="Benar">`:`<input type="checkbox" data-arr="${pp}.jawab" data-num value="${i}" ${(s.jawab||[]).includes(i)?'checked':''} aria-label="Benar">`}${fld('',`${pp}.opsi.${i}`,o)}<input type="text" data-p="${pp}.miskonsepsi.${i}" value="${e(s.miskonsepsi[i]||'')}" placeholder="Miskonsepsi jika dipilih (opsional)" style="flex:1;min-width:140px"><button class="btn bad sm" data-act="del" data-path="${pp}.opsi" data-i="${i}" ${a.length<=2?'disabled':''}>Hapus</button></div>`).join('')+push(pp+'.opsi','','Tambah pilihan');
  if(t==='bs')h+=`<label class="f">Pernyataan</label>`+(s.pernyataan||[]).map((x,i,a)=>`<div class="row">${fld('',`${pp}.pernyataan.${i}.t`,x.t)}${sel(`${pp}.pernyataan.${i}.b`,x.b?1:0,[[1,'Benar'],[0,'Salah']],{bool:1})}${ctl(pp+'.pernyataan',i,a.length)}</div>`).join('')+push(pp+'.pernyataan',{t:'',b:true},'Tambah pernyataan');
  if(t==='jodoh')h+=`<label class="f">Pasangan (kiri ↔ kanan)</label>`+(s.pasangan||[]).map((x,i,a)=>`<div class="row">${fld('',`${pp}.pasangan.${i}.l`,x.l,{ph:'kiri'})}${fld('',`${pp}.pasangan.${i}.r`,x.r,{ph:'pasangan kanan'})}${ctl(pp+'.pasangan',i,a.length)}</div>`).join('')+push(pp+'.pasangan',{l:'',r:''},'Tambah pasangan');
  if(t==='esai')h+=fld('Kata kunci penilaian otomatis (satu per baris)',pp+'.kata',s.kata,{lines:1})+fld('Jawaban model / rubrik singkat',pp+'.kunci',s.kunci,{area:1});
  return h+fld('Kode yang ditampilkan pada soal (opsional)',pp+'.kode',s.kode,{area:1})+(pp.startsWith('studio.tracing')?`<label class="f">Konsep (untuk Cek Mandiri)</label>${sel(pp+'.konsep',s.konsep||'variabel',['variabel','input/output','percabangan','perulangan','fungsi','daftar','library'].map(x=>[x,x]))}`:'')+fld('Petunjuk bertingkat (satu per baris: petunjuk 1, petunjuk 2)',pp+'.petunjuk',s.petunjuk,{lines:1})+fld('Pembahasan',pp+'.jelas',s.jelas,{area:1});
}
const soalTitle=(s,i)=>`${i+1}. [${TIPE[s.tipe||'pg']}] ${e((s.q||'(kosong)').slice(0,80))}`;
function soalList(path,arr,lessons){
  return arr.map((s,i)=>det(`${path}.${i}`,soalTitle(s,i),soalForm(s,`${path}.${i}`,lessons)+`<div class="row">${ctl(path,i,arr.length)}<button class="btn ghost sm" data-act="dup" data-path="${path}" data-i="${i}">Gandakan</button></div>`)).join('')+
  `<div class="row"><select data-newsoal="${path}" aria-label="Bentuk soal baru">${Object.entries(TIPE).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn sm" data-act="addsoal" data-path="${path}">Tambah soal</button></div>`;
}
const saveDraft=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{if(DR){ls.set('kpa_draf_'+DR.id,DR);ST.COURSES[DR.id]=structuredClone(DR)}if(DC){ls.set('kpa_draf_config',DC);ST.CFG=structuredClone(DC)}const s=$('#st');if(s)s.textContent='Draf tersimpan otomatis di perangkat ini.'},350)};
const rawSave=()=>{clearTimeout(saveT);if(DR){ls.set('kpa_draf_'+DR.id,DR);ST.COURSES[DR.id]=structuredClone(DR)}if(DC){ls.set('kpa_draf_config',DC);ST.CFG=structuredClone(DC)}};

async function viewStudentAccess(nav, profile) {
  set(nav + `
    <div class="card">
      <h2>Pengaturan Akses Siswa</h2>
      <p class="mut">Buat PIN yang berbeda untuk setiap kelas. Siswa akan menggunakan kelas, nomor absen, dan PIN kelas untuk masuk.</p>
      <label class="f" for="sa-class">Pilih kelas</label>
      <select id="sa-class"><option value="">Memuat daftar kelas...</option></select>
      <label class="f" for="sa-pin">PIN kelas baru</label>
      <input id="sa-pin" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="4–8 digit angka">
      <label class="f" for="sa-pin-confirm">Ulangi PIN kelas</label>
      <input id="sa-pin-confirm" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="Ulangi PIN">
      <p class="mut">PIN tidak dapat dilihat kembali setelah disimpan. Jika lupa, buat PIN baru untuk kelas tersebut dan bagikan kepada siswa melalui jalur yang aman.</p>
      <div class="row"><button class="btn" id="sa-save" disabled>Simpan PIN kelas</button><span id="sa-status" class="mut" role="status" aria-live="polite"></span></div>
    </div>
    <div class="card">
      <h3>Petunjuk keamanan</h3>
      <ul>
        <li>Gunakan PIN berbeda untuk setiap kelas.</li>
        <li>Jangan gunakan tanggal lahir atau angka yang mudah ditebak.</li>
        <li>Bagikan PIN hanya kepada siswa kelas yang bersangkutan.</li>
        <li>Jika PIN diketahui pihak lain, segera ganti melalui halaman ini.</li>
      </ul>
    </div>`);

  const select = $('#sa-class');
  const pin = $('#sa-pin');
  const confirmPin = $('#sa-pin-confirm');
  const save = $('#sa-save');
  const status = $('#sa-status');
  const showStatus = (message, bad = false) => {
    status.textContent = message;
    status.className = bad ? 'msg no' : 'msg';
  };

  try {
    const response = await fetch('/api/student-classes', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Daftar kelas gagal dimuat.');
    const classes = Array.isArray(data.classes) ? data.classes : [];
    select.innerHTML = '<option value="">Pilih kelas</option>' + classes.map(c =>
      `<option value="${e(c.id)}">${e(c.class_name)}</option>`
    ).join('');
    if (!classes.length) showStatus('Belum ada kelas aktif pada tahun ajaran aktif.', true);
  } catch (error) {
    select.innerHTML = '<option value="">Daftar kelas tidak tersedia</option>';
    showStatus(error.message || 'Gagal memuat kelas.', true);
  }

  const validate = () => {
    save.disabled = !select.value || !/^\d{4,8}$/.test(pin.value) || pin.value !== confirmPin.value;
  };
  select.addEventListener('change', validate);
  pin.addEventListener('input', validate);
  confirmPin.addEventListener('input', validate);

  save.addEventListener('click', async () => {
    const chosenClass = select.value;
    const value = pin.value;
    if (!chosenClass || !/^\d{4,8}$/.test(value) || value !== confirmPin.value) {
      showStatus('Pilih kelas dan pastikan PIN 4–8 digit sama pada kedua kolom.', true);
      return;
    }
    save.disabled = true;
    save.textContent = 'Menyimpan...';
    showStatus('Memverifikasi akun guru dan menyimpan PIN...');
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) throw new Error('Sesi guru tidak ditemukan. Silakan login kembali.');
      const response = await fetch('/api/student-class-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ class_id: chosenClass, pin: value })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'PIN gagal disimpan.');
      pin.value = '';
      confirmPin.value = '';
      showStatus(`Berhasil. PIN akses kelas ${select.options[select.selectedIndex].text} sudah disimpan. Simpan PIN ini dan bagikan hanya kepada siswa kelas tersebut.`);
    } catch (error) {
      showStatus(error.message || 'Terjadi kesalahan saat menyimpan PIN.', true);
    } finally {
      save.disabled = true;
      save.textContent = 'Simpan PIN kelas';
      validate();
    }
  });
}

export async function viewGuru(tab){
  $('#side').innerHTML='';
  if(!supabaseConfigured || !supabase){
    set(`<h1>Area guru</h1><div class="card"><h2>Supabase belum dikonfigurasi</h2><p class="mut">Isi Project URL dan Publishable Key pada <code>assets/js/supabase-config.js</code>, lalu deploy ulang. Area guru tidak menggunakan kata sandi lokal atau guruHash.</p></div>`);return;
  }
  let {data:{session},error:sessionError}=await supabase.auth.getSession();
  if(sessionError){set(`<h1>Area guru</h1><div class="msg no">${e(sessionError.message)}</div>`);return;}
  if(!session){
    set(`<h1>Masuk Guru/Admin</h1><div class="card"><p class="mut">Gunakan akun yang sudah dibuat di Supabase Authentication. Siswa tetap dapat belajar tanpa akun konvensional.</p><label class="f" for="ge-mail">Email</label><input type="email" id="ge-mail" autocomplete="username" required><label class="f" for="ge-pass">Kata sandi</label><input type="password" id="ge-pass" autocomplete="current-password" required><p id="ge-error" class="msg no" hidden></p><button class="btn" id="ge-login">Masuk</button></div>`);
    $('#ge-login').onclick=async()=>{const email=$('#ge-mail').value.trim(),password=$('#ge-pass').value,err=$('#ge-error'),btn=$('#ge-login');if(!email||!password){err.hidden=false;err.textContent='Isi email dan kata sandi.';return;}btn.disabled=true;btn.textContent='Memeriksa...';try{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;viewGuru(tab);}catch(x){err.hidden=false;err.textContent='Login gagal: '+x.message;btn.disabled=false;btn.textContent='Masuk';}};
    return;
  }
  const {data:profile,error:profileError}=await supabase.from('profiles').select('id, full_name, role').eq('id',session.user.id).maybeSingle();
  if(profileError || !profile || !['admin','teacher'].includes(profile.role)){
    await supabase.auth.signOut();set(`<h1>Akses ditolak</h1><div class="card"><p class="msg no">Profil tidak ditemukan atau peran akun bukan admin/guru. Periksa tabel profiles di Supabase.</p><a class="btn" href="#/">Kembali</a></div>`);return;
  }
  tab=tab||'hasil';DC=DC||structuredClone(ST.CFG);
  const T=[['hasil','Hasil siswa'],['siswa','Kelas & siswa'],['akses','Akses siswa'],['bab','Bab dan materi'],['soal','Bank soal latihan'],['sumatif','Sumatif akhir'],['studio','Studio AI'],['perangkat','Perangkat ajar'],['penelitian','Penelitian'],['situs','Situs dan publikasi']];
  const nav=`<h1>Area guru</h1><div class="tabs">${T.map(([k,v])=>`<a href="#/guru/${k}" class="${tab===k?'on':''}">${v}</a>`).join('')}<a href="#/" id="out">Keluar (${e(profile.full_name||profile.role)})</a></div>`;
  const y=scrollY;
  if(tab==='hasil')return hasil(nav);
  if(tab==='siswa')return viewRoster(nav,profile);
  if(tab==='akses')return viewStudentAccess(nav,profile);
  if(tab==='situs'){return situs(nav)}
  if(tab==='penelitian')return penelitian(nav);
  // tab edit bab
  let cid=sessionStorage.getItem('kpa_edit');if(!DC.bab.includes(cid))cid=DC.bab[0];
  if(!cid){set(nav+`<div class="card"><p>Belum ada bab.</p><button class="btn" data-act="newbab">Buat bab pertama</button></div>`);wire(tab);return}
  if(!DR||DR.id!==cid)DR=structuredClone(ST.COURSES[cid]);
  const pick=`<div class="card"><div class="row"><label class="f" for="cs" style="margin:0">Bab yang diedit</label><select id="cs">${DC.bab.map(b=>`<option value="${b}" ${b===cid?'selected':''}>${e(ST.COURSES[b]?.nomor||b)}: ${e((ST.COURSES[b]?.judul||'').slice(0,40))}</option>`).join('')}</select><button class="btn ghost sm" data-act="newbab">Bab baru</button><button class="btn bad sm" data-act="delbab">Hapus bab ini</button></div><small class="mut" id="st">Perubahan tersimpan otomatis sebagai draf. Untuk menayangkannya ke siswa, buka tab Situs dan publikasi.</small></div>`;
  let body='';
  if(tab==='bab')body=`<div class="card"><h2>Identitas bab</h2><div class="grid"><div>${fld('Nomor / label','nomor',DR.nomor)}</div><div>${fld('Warna aksen','warna',DR.warna||'#00C2FF',{color:1})}</div></div>${fld('Judul','judul',DR.judul)}${fld('Ringkasan','ringkas',DR.ringkas,{area:1})}${fld('Tujuan pembelajaran (satu per baris)','tujuan',DR.tujuan,{lines:1})}</div>`+
    DR.pelajaran.map((l,li,a)=>det(`pel.${li}`,`Pelajaran ${li+1}: ${e(l.judul)}`,`<div class="grid"><div>${fld('Judul pelajaran',`pelajaran.${li}.judul`,l.judul)}</div><div>${fld('Durasi (menit)',`pelajaran.${li}.menit`,l.menit||10,{num:1})}</div></div>${fld('Tujuan pembelajaran pelajaran ini',`pelajaran.${li}.tp`,l.tp,{area:1})}${fld('Pertanyaan pemantik',`pelajaran.${li}.pemantik`,l.pemantik)}<label class="f">Dimensi Profil Lulusan</label><div class="pick">${DIMENSI.map(d=>`<label><input type="checkbox" data-arr="pelajaran.${li}.dimensi" value="${e(d)}" ${(l.dimensi||[]).includes(d)?'checked':''}> ${e(d)}</label>`).join('')}</div>${ctl('pelajaran',li,a.length)}`+
      (l.blok||[]).map((b,bi,ba)=>det(`pel.${li}.${bi}`,`${bi+1}. ${BNAME[b.t]||b.t}: ${e(b.judul||'')}`,blockForm(b,`pelajaran.${li}.blok.${bi}`)+ctl(`pelajaran.${li}.blok`,bi,ba.length))).join('')+
      `<div class="row"><select data-newb="${li}" aria-label="Jenis blok">${Object.entries(BNAME).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn sm" data-act="addblok" data-path="pelajaran.${li}.blok" data-li="${li}">Tambah blok</button></div>`)).join('')+push('pelajaran',{judul:'Pelajaran baru',menit:10,blok:[{t:'teks',judul:'Judul',isi:'',gaya:['baca']}]},'Tambah pelajaran');
  if(tab==='soal')body=`<div class="card"><h2>Bank soal kuis berlevel</h2><p class="mut">${DR.soal.length} soal. Level 1 muncul dahulu; siswa naik level jika benar minimal 2 dari 3. Semua bentuk soal didukung.</p></div>`+soalList('soal',DR.soal,DR.pelajaran);
  if(tab==='sumatif'){DR.sumatif=DR.sumatif||[];DR.ujian=DR.ujian||{token:'',menit:60};const n=DR.sumatif.length,cnt={};DR.sumatif.forEach(s=>cnt[s.tipe||'pg']=(cnt[s.tipe||'pg']||0)+1);
    body=`<div class="card"><h2>Sumatif akhir (target 40 soal)</h2><p class="${n===40?'okt':'warnt'}"><strong>${n} dari 40 soal</strong> ${n===40?'(lengkap)':'(boleh berbeda, tetapi target 40)'} · ${Object.entries(cnt).map(([k,v])=>`${TIPE[k]} ${v}`).join(', ')}</p><div class="grid"><div>${fld('Kode ujian aman','ujian.token',DR.ujian.token)}</div><div>${fld('Durasi (menit)','ujian.menit',DR.ujian.menit,{num:1})}</div></div><p class="mut">Soal yang sama dipakai untuk Latihan sumatif (dengan pembahasan) dan Ujian aman (tanpa kunci).</p></div>`+soalList('sumatif',DR.sumatif,DR.pelajaran)}
  if(tab==='studio'){DR.studio=DR.studio||{aktif:false,tema:[],aspek:[],tracing:[],catatanGuru:''};const st=DR.studio;st.tracing=st.tracing||[];
    body=`<div class="card"><h2>Studio Co-Creator AI</h2><p class="mut">Alur: Ide, Pahami (prediksi), Susun dan uji, Cek mandiri tanpa AI, Refleksi. Hasilnya adalah Indeks Kemandirian: selisih kualitas karya dan pemahaman nyata.</p><label class="row"><input type="checkbox" data-boolp="studio.aktif" ${st.aktif?'checked':''}> Aktifkan Studio untuk bab ini</label>${fld('Pilihan tema (satu per baris)','studio.tema',st.tema,{lines:1})}${fld('Aspek swa-nilai (satu per baris, kosong = bawaan)','studio.aspek',st.aspek,{lines:1})}${fld('Catatan guru untuk prompt siswa (opsional)','studio.catatanGuru',st.catatanGuru,{area:1})}</div><div class="card"><h2>Bank soal Cek Mandiri (menelusuri kode, tanpa AI)</h2><p class="mut">Tulis potongan kode pada kolom kode dan pilih konsepnya. Soal dipilih otomatis sesuai konsep pada kode siswa.</p></div>`+soalList('studio.tracing',st.tracing,DR.pelajaran)}
  if(tab==='perangkat')body=`<div class="card"><h2>Perangkat ajar otomatis</h2><p class="mut">Dibuat dari data bab ini (tujuan, blok, soal). Ubah materi di tab Bab dan hasilnya ikut berubah. Unduhan berformat Word.</p><div class="row"><select id="pl" aria-label="Pelajaran">${DR.pelajaran.map((l,i)=>`<option value="${i}">Pelajaran ${i+1}: ${e(l.judul)}</option>`).join('')}</select><button class="btn sm" data-gen="modul">Modul ajar</button></div><div class="row"><button class="btn sm" data-gen="kisi">Kisi-kisi sumatif</button><button class="btn sm" data-gen="naskah">Naskah soal</button><button class="btn sm" data-gen="kunci">Kunci dan pembahasan</button><button class="btn sm" data-gen="kartu">Kartu aktivitas unplugged</button></div></div><div class="card" id="pv2" hidden><div class="row"><button class="btn ok sm" id="pdl">Unduh (Word)</button><button class="btn ghost sm" id="ppr">Cetak</button></div><iframe id="pf" title="Pratinjau dokumen" style="width:100%;height:520px;background:#fff;border:1px solid var(--line);border-radius:10px"></iframe></div>`;
  set(nav+pick+body+`<div class="nav2"><button class="btn" id="ex">Unduh ${cid}.json (cadangan)</button><button class="btn ghost" id="rs">Buang draf, kembali ke versi publik</button></div>`);
  wire(tab);scrollTo(0,y);
  $('#cs').onchange=ev=>{sessionStorage.setItem('kpa_edit',ev.target.value);DR=null;viewGuru(tab)};
  $('#ex').onclick=()=>dl(cid+'.json',JSON.stringify(DR,null,2));
  $('#rs').onclick=async()=>{if(confirm('Buang draf bab ini dan kembali ke versi publik?')){ls.del('kpa_draf_'+cid);try{ST.COURSES[cid]=await (await fetch(`data/${cid}.json?`+Date.now())).json()}catch{}DR=null;viewGuru(tab)}};
}
function root(){return /\/(situs|penelitian)/.test(location.hash)?DC:DR}
function wire(tab){
  const m=$('#main'),E=()=>root(),rerender=()=>{saveDraft();viewGuru(tab)};
  if(m._tg)m.removeEventListener('toggle',m._tg,true);m._tg=ev=>{const k=ev.target.dataset?.k;if(k)ev.target.open?OPEN.add(k):OPEN.delete(k)};m.addEventListener('toggle',m._tg,true);
  m.oninput=ev=>{const t=ev.target,p=t.dataset.p;if(t.dataset.peta!==undefined){const o={};t.value.split('\n').forEach(l=>{const[a,b]=l.split('=');if(a&&b)o[a.trim()]=b.trim().toLowerCase()});setP(E(),'penelitian.peta',o);return saveDraft()}if(!p||/^(radio|checkbox)$/.test(t.type)||t.tagName==='SELECT')return;
    let v=t.value;if(t.dataset.lines!==undefined)v=v.split('\n').map(x=>x.trim()).filter(Boolean);else if(t.dataset.tree!==undefined)v=treeParse(v);else if(t.dataset.num!==undefined)v=t.value===''?0:+t.value;
    setP(E(),p,v);saveDraft()};
  m.onchange=ev=>{const t=ev.target;
    if(t.dataset.tipe){const pp=t.dataset.tipe,old=getP(E(),pp),nw=structuredClone(NEW[t.value]);nw.q=old.q;nw.lv=old.lv||1;if(old.p!==undefined)nw.p=old.p;nw.jelas=old.jelas||'';setP(E(),pp,nw);return rerender()}
    if(t.dataset.boolp){setP(E(),t.dataset.boolp,t.checked);return saveDraft()}
    if(t.dataset.arr){const p=t.dataset.arr,a=$$(`[data-arr="${p}"]:checked`,m).map(x=>t.dataset.num!==undefined?+x.value:x.value);setP(E(),p,a);return saveDraft()}
    if(t.dataset.radio){setP(E(),t.dataset.radio,+t.value);return saveDraft()}
    if(t.tagName==='SELECT'&&t.dataset.p){let v=t.value;if(t.dataset.bool!==undefined)v=v==='1';else if(t.dataset.num!==undefined)v=v===''?undefined:+v;setP(E(),t.dataset.p,v);
      if(t.dataset.p.endsWith('.tipe'))return rerender();return saveDraft()}};
  m.onclick=ev=>{const g=ev.target.closest('[data-gen]');if(g)return gen(g.dataset.gen);if(ev.target.id==='pdl'&&DOC)return dl(DOC.name,DOC.h,'application/msword');if(ev.target.id==='ppr')return $('#pf').contentWindow.print();const b=ev.target.closest('[data-act]');if(!b)return;const k=b.dataset.act,path=b.dataset.path,i=+b.dataset.i;
    if(k==='newbab'){newBab();return}
    if(k==='delbab'){if(confirm('Hapus bab ini dari situs? (file di repo tidak terhapus)')){DC.bab=DC.bab.filter(x=>x!==DR.id);ls.del('kpa_draf_'+DR.id);delete ST.COURSES[DR.id];DR=null;rawSave();viewGuru(tab)}return}
    const arr=path?getP(E(),path):null;
    if(k==='push'){arr.push(JSON.parse(b.dataset.tpl))}
    if(k==='addblok'){const t=$(`[data-newb="${b.dataset.li}"]`).value;arr.push(structuredClone(BLOCKS[t]))}
    if(k==='addsoal'){const t=$(`[data-newsoal="${path}"]`).value,n=structuredClone(NEW[t]);arr.push(n);OPEN.add(`${path}.${arr.length-1}`)}
    if(k==='dup'){arr.splice(i+1,0,structuredClone(arr[i]))}
    if(k==='mv'){const d=+b.dataset.d,j=i+d;if(j>=0&&j<arr.length)[arr[i],arr[j]]=[arr[j],arr[i]]}
    if(k==='del'){if(!/opsi$/.test(path)&&!confirm('Hapus item ini?'))return;arr.splice(i,1);
      if(/opsi$/.test(path)){const so=getP(E(),path.replace(/\.opsi$/,''));if(Array.isArray(so.jawab))so.jawab=so.jawab.filter(x=>x!==i).map(x=>x>i?x-1:x);else so.jawab=so.jawab===i?0:so.jawab>i?so.jawab-1:so.jawab;so.miskonsepsi?.splice(i,1)}}
    rerender()};
}
let DOC=null;
function gen(k){const c=DR,i=+($('#pl')?.value||0);let h,name;
  if(k==='modul'){h=modulAjar(c,i);name=`ModulAjar_${c.id}_P${i+1}.doc`}
  if(k==='kisi'){h=kisiKisi(c);name=`KisiKisi_${c.id}.doc`}
  if(k==='naskah'){h=naskah(c,false);name=`NaskahSoal_${c.id}.doc`}
  if(k==='kunci'){h=naskah(c,true);name=`Kunci_${c.id}.doc`}
  if(k==='kartu'){h=kartu(c);name=`KartuAktivitas_${c.id}.doc`}
  DOC={h,name};$('#pv2').hidden=false;$('#pf').srcdoc=h;$('#pv2').scrollIntoView({behavior:'smooth'});}
function extraHasil(F,H,f){
  let out='';const S=H.filter(h=>h.mode==='studio'&&(!f.bab||h.bab===f.bab));
  if(S.length)out+=`<h3 style="margin-top:1rem">Indeks Kemandirian (Studio Co-Creator)</h3><p class="mut">Gap = kualitas karya dikurangi cek mandiri tanpa AI. Gap besar berarti karya lebih maju daripada pemahaman.</p><div style="overflow:auto"><table><tr><th>Nama</th><th>Kelas</th><th>Tema</th><th>Karya</th><th>Cek mandiri</th><th>Gap</th><th>Bantuan AI</th><th>Debug</th><th>Status</th></tr>${S.map(h=>{const g=h.cek==null?null:h.karya-h.cek;return `<tr><td>${e(h.nama)}</td><td>${e(h.kelas)}</td><td>${e(h.tema)}</td><td>${h.karya}%</td><td>${h.cek==null?'-':h.cek+'%'}</td><td>${g??'-'}</td><td>${h.ai}</td><td>${h.debug}</td><td>${g==null?'-':g<=15?'Seimbang':g<=35?'Perlu ulang konsep':'Perlu pendampingan'}</td></tr>`}).join('')}</table></div>`;
  const last={};F.forEach(h=>{last[h.nama+'|'+h.kelas+'|'+h.bab]=h});const L=Object.values(last);
  if(L.length){const g={a:[],b:[],c:[]};
    L.forEach(h=>{const c=ST.COURSES[h.bab],per={};(h.detail||[]).forEach(d=>{const p=c?.sumatif?.[d.k]?.p;if(p!==undefined)(per[p]=per[p]||[]).push(+d.s)});let lemah=null,m=2;Object.entries(per).forEach(([p,a])=>{const v=a.reduce((x,y)=>x+y,0)/a.length;if(v<m){m=v;lemah=p}});
      (+h.skor<50?g.a:+h.skor<80?g.b:g.c).push(`${e(h.nama)} (${e(h.kelas)}, ${h.skor})${lemah!==null?' - lemah: '+e(c.pelajaran[lemah]?.judul||''):''}`)});
    const box=(t,tip,a)=>`<div class="card"><h3>${t} (${a.length})</h3><p class="mut">${tip}</p>${a.length?`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="mut">-</p>'}</div>`;
    out+=`<h3 style="margin-top:1rem">Kelompok belajar (diferensiasi berdasarkan kesiapan)</h3><div class="grid">${box('Perlu pendampingan','Kelompok kecil dengan guru; mulai dari pelajaran yang lemah, pakai Pemanasan dan petunjuk bertingkat.',g.a)}${box('Berkembang','Kerja berpasangan dengan LKPD dan kuis berlevel.',g.b)}${box('Mahir','Tantangan level 3, proyek STEM, dan menjadi tutor sebaya.',g.c)}</div>`}
  return out}
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN,sd=a=>{if(a.length<2)return NaN;const m=mean(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))};
const hedges=(a,b)=>{const n1=a.length,n2=b.length;if(n1<2||n2<2)return NaN;const sp=Math.sqrt(((n1-1)*sd(a)**2+(n2-1)*sd(b)**2)/(n1+n2-2));return sp?(mean(a)-mean(b))/sp*(1-3/(4*(n1+n2)-9)):NaN};
const f1=x=>Number.isFinite(x)?String(Math.round(x*100)/100):'-';
function penelitian(nav){
  DC.penelitian=DC.penelitian||{aktif:false,formAktif:['A'],menit:35,peta:{},tampilSkor:false};const R=DC.penelitian;R.peta=R.peta||{};R.formAktif=R.formAktif||['A'];
  const rows={};[...ls.get('kpa_hasil',[]),...REMOTE].forEach(h=>{if(!h.kode)return;const r=rows[h.kode]=rows[h.kode]||{kode:h.kode,kelas:h.kelas,kelompok:h.kelompok||''};const m=String(h.mode||'');
    if(m.startsWith('riset-'))r[m.slice(-1)]=+h.skor;if(m==='studio'){r.karya=h.karya;r.cek=h.cek;r.gap=h.gap;r.ai=h.ai;r.debug=h.debug}});
  const D=Object.values(rows);D.forEach(r=>{r.kelompok=r.kelompok||kelompokDari(r.kelas);r.gain=(r.A!=null&&r.B!=null&&r.A<100)?(r.B-r.A)/(100-r.A):null});
  const G=[...new Set(D.map(r=>r.kelompok||'(tanpa kelompok)'))],col=(g,k)=>D.filter(r=>(r.kelompok||'(tanpa kelompok)')===g&&r[k]!=null&&Number.isFinite(+r[k])).map(r=>+r[k]);
  const ms=(g,k)=>{const a=col(g,k);return a.length?`${f1(mean(a))} (${f1(sd(a))}) n=${a.length}`:'-'};
  const kel={};D.forEach(r=>{const k=r.kelas+'|'+(r.kelompok||'');(kel[k]=kel[k]||[]).push(r)});
  const hasG=G.includes('studio')&&G.includes('kontrol');
  set(nav+`<small class="mut" id="st">Perubahan tersimpan otomatis sebagai draf.</small><div class="card"><h2>Pengaturan penelitian</h2><label class="row"><input type="checkbox" data-boolp="penelitian.aktif" ${R.aktif?'checked':''}> Aktifkan Mode Penelitian (tes berkode di menu siswa)</label><label class="row"><input type="checkbox" data-boolp="penelitian.tampilSkor" ${R.tampilSkor?'checked':''}> Tampilkan skor ke siswa setelah tes</label>
   <label class="f">Tes yang dibuka</label><div class="pick">${['A','B','C'].map(x=>`<label><input type="checkbox" data-arr="penelitian.formAktif" value="${x}" ${R.formAktif.includes(x)?'checked':''}> Form ${x} (${{A:'pretest',B:'posttest',C:'retensi'}[x]})</label>`).join('')}</div>${fld('Durasi tes (menit)','penelitian.menit',R.menit||35,{num:1})}
   <label class="f">Peta kelas ke kelompok (satu per baris, contoh: IX-A=studio atau IX-B=kontrol)</label><textarea data-peta rows="6">${e(Object.entries(R.peta).map(([a,b])=>a+'='+b).join('\n'))}</textarea>
   <label class="f">Pengacakan kelas: daftar kelas (satu per baris)</label><textarea id="kls" rows="4" placeholder="IX-A&#10;IX-B&#10;IX-C&#10;IX-D&#10;IX-E&#10;IX-F"></textarea><div class="row"><button class="btn ghost sm" id="acak">Acak ke Studio dan Kontrol</button><small class="mut">Catat tanggal dan hasil pengacakan di laporan.</small></div></div>
   <div class="card"><h2>Naskah tes</h2><div class="row">${['A','B','C'].map(x=>`<button class="btn ghost sm" data-nk="${x}">Form ${x}</button><button class="btn ghost sm" data-kc="${x}">Kunci ${x}</button>`).join('')}</div></div>
   <div class="card"><h2>Data peserta (${D.length} kode)</h2><div style="overflow:auto"><table><tr><th>Kelompok</th><th>Pretest (A)</th><th>Posttest (B)</th><th>Retensi (C)</th><th>Gain (Hake)</th><th>Karya</th><th>Cek mandiri</th><th>Gap</th><th>Bantuan AI</th></tr>${G.map(g=>`<tr><td>${e(g)}</td><td>${ms(g,'A')}</td><td>${ms(g,'B')}</td><td>${ms(g,'C')}</td><td>${ms(g,'gain')}</td><td>${ms(g,'karya')}</td><td>${ms(g,'cek')}</td><td>${ms(g,'gap')}</td><td>${ms(g,'ai')}</td></tr>`).join('')||'<tr><td colspan=9>Belum ada data.</td></tr>'}</table></div><small class="mut">Sel: rata-rata (simpangan baku) dan jumlah data.</small>
   ${hasG?`<h3 style="margin-top:1rem">Ukuran efek Hedges g (Studio dikurangi Kontrol)</h3><table><tr><th>Ukuran</th><th>g</th></tr>${[['Pretest','A'],['Posttest','B'],['Retensi','C'],['Gain Hake','gain']].map(([n,k])=>`<tr><td>${n}</td><td>${f1(hedges(col('studio',k),col('kontrol',k)))}</td></tr>`).join('')}</table><p class="mut">Perhatian: unit perlakuan adalah kelas, bukan siswa. Dengan 3 kelas per kelompok, hasil ini eksploratif; laporkan juga rata-rata per kelas di bawah dan gunakan ANCOVA atau model bertingkat pada analisis lanjutan (lihat templat Excel).</p>`:''}
   <h3 style="margin-top:1rem">Rata-rata per kelas</h3><table><tr><th>Kelas</th><th>Kelompok</th><th>n</th><th>Pre</th><th>Post</th><th>Retensi</th></tr>${Object.entries(kel).map(([k,a])=>{const [c,g]=k.split('|'),av=x=>f1(mean(a.filter(r=>r[x]!=null).map(r=>r[x])));return `<tr><td>${e(c)}</td><td>${e(g)}</td><td>${a.length}</td><td>${av('A')}</td><td>${av('B')}</td><td>${av('C')}</td></tr>`}).join('')}</table>
   <div class="row" style="margin-top:.8rem"><button class="btn sm" id="pcsv">Unduh CSV untuk analisis</button>${beAktif()?'<button class="btn ghost sm" id="pld">Muat dari backend</button>':''}</div></div>`);
  wire('penelitian');
  const dk=(x,k)=>naskah({nomor:'Tes Form '+x,judul:'Tes Pemahaman Konsep',sumatif:ST.RISET?.[x]||[]},k);
  $$('[data-nk]').forEach(b=>b.onclick=()=>dl('Tes_Form_'+b.dataset.nk+'.doc',dk(b.dataset.nk,false),'application/msword'));
  $$('[data-kc]').forEach(b=>b.onclick=()=>dl('Kunci_Form_'+b.dataset.kc+'.doc',dk(b.dataset.kc,true),'application/msword'));
  $('#acak').onclick=()=>{const L=$('#kls').value.split('\n').map(x=>x.trim()).filter(Boolean);if(L.length<2)return toast('Isi minimal 2 kelas');const a=[...L].sort(()=>Math.random()-.5),h=Math.ceil(a.length/2),o={};a.forEach((k,i)=>o[k]=i<h?'studio':'kontrol');R.peta=o;rawSave();toast('Pengacakan selesai: '+new Date().toLocaleString('id-ID'));viewGuru('penelitian')};
  $('#pcsv').onclick=()=>dl('data_penelitian.csv','kode,kelas,kelompok,pre,post,retensi,gain_hake,karya,cek,gap,ai,debug\n'+D.map(r=>[r.kode,r.kelas,r.kelompok,r.A,r.B,r.C,r.gain==null?'':Math.round(r.gain*1000)/1000,r.karya,r.cek,r.gap,r.ai,r.debug].map(x=>x==null?'':`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n'));
  const pl=$('#pld');if(pl)pl.onclick=async()=>{try{const r=await ambilGuru('');REMOTE=(r||[]).map(x=>({...x.data,waktu:x.data.waktu||x.dibuat}));toast(REMOTE.length+' data dimuat');viewGuru('penelitian')}catch{toast('Gagal. Cek kunci guru dan backend.')}};
  $('#out').onclick=async(ev)=>{ev.preventDefault();await supabase.auth.signOut();DC=null;DR=null;location.hash='#/';};
}
function newBab(){
  if(!DR&&!DC)DC=structuredClone(ST.CFG);let k=DC.bab.length+1;while(DC.bab.includes('bab'+k))k++;const id='bab'+k;
  const c={id,nomor:'Bab '+k,warna:'#0A84FF',judul:'Judul bab baru',ringkas:'Ringkasan singkat bab.',tujuan:['Tujuan pembelajaran 1'],ujian:{token:'KPA-B'+k,menit:60},pelajaran:[{judul:'Pelajaran 1',menit:10,blok:[{t:'teks',judul:'Judul',isi:'Tulis materi di sini.',gaya:['baca']}]}],soal:[],sumatif:[]};
  ST.COURSES[id]=c;ls.set('kpa_draf_'+id,c);DC.bab.push(id);sessionStorage.setItem('kpa_edit',id);DR=structuredClone(c);rawSave();toast('Bab baru dibuat');viewGuru('bab');
}

// ---------- hasil ----------
const resolveLkpd=(key,i)=>{const [b,l,k]=String(key).split('.');return ST.COURSES[b]?.pelajaran?.[l]?.blok?.[k]?.item?.[i]?.q||'Butir '+(+i+1)};
function hasil(nav){
  const ep=ST.CFG.sheetsEndpoint;let f={bab:'',mode:'ujian'};
  const draw=()=>{const H=[...ls.get('kpa_hasil',[]),...REMOTE].filter(h=>h.skor!==undefined),F=H.filter(h=>(!f.bab||h.bab===f.bab)&&(!f.mode||h.mode===f.mode));
    const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10:'-',sk=F.map(h=>+h.skor);
    const kel={};F.forEach(h=>(kel[h.kelas]=kel[h.kelas]||[]).push(+h.skor));
    const det={};F.forEach(h=>(h.detail||[]).forEach(d=>(det[d.k]=det[d.k]||[]).push(+d.s)));
    const so=f.bab?ST.COURSES[f.bab]?.sumatif||[]:[];
    const butir=f.bab?Object.entries(det).map(([k,a])=>[+k,avg(a.map(x=>x*100)),a.length]).sort((x,y)=>x[1]-y[1]).slice(0,10):[];
    const essay=F.flatMap(h=>(h.esai||[]).map(x=>({n:h.nama,k:h.kelas,...x}))),lk=[...ls.get('kpa_hasil',[]),...REMOTE].filter(h=>h.mode==='lkpd'&&(!f.bab||String(h.bab).startsWith(f.bab+'.')));
    $('#hs').innerHTML=`<div class="stat"><span>${F.length} data</span><span>Rata-rata ${avg(sk)}</span><span>Tertinggi ${sk.length?Math.max(...sk):'-'}</span><span>Terendah ${sk.length?Math.min(...sk):'-'}</span><span>Pelanggaran rata-rata ${avg(F.map(h=>+h.pelanggaran||0))}</span></div>
    <div style="overflow:auto"><table><tr><th>Waktu</th><th>Nama</th><th>Kelas</th><th>Bab</th><th>Mode</th><th>Skor</th><th>Pelanggaran</th></tr>${F.map(h=>`<tr><td>${e(String(h.waktu).slice(0,16).replace('T',' '))}</td><td>${e(h.nama)}</td><td>${e(h.kelas)}</td><td>${e(h.bab)}</td><td>${e(h.mode)}</td><td>${h.skor}</td><td>${h.pelanggaran??''}</td></tr>`).join('')||'<tr><td colspan=7>Belum ada data.</td></tr>'}</table></div>
    <h3 style="margin-top:1rem">Rata-rata per kelas</h3><table><tr><th>Kelas</th><th>Jumlah</th><th>Rata-rata</th></tr>${Object.entries(kel).map(([k,a])=>`<tr><td>${e(k)}</td><td>${a.length}</td><td>${avg(a)}</td></tr>`).join('')}</table>
    ${butir.length?`<h3 style="margin-top:1rem">Analisis butir: 10 soal tersulit</h3><table><tr><th>Soal</th><th>Bentuk</th><th>Rata-rata benar (%)</th><th>Peserta</th></tr>${butir.map(([k,p,n])=>`<tr><td>${e((so[k]?.q||'#'+k).slice(0,90))}</td><td>${TIPE[so[k]?.tipe||'pg']}</td><td>${p}</td><td>${n}</td></tr>`).join('')}</table>`:''}
    ${essay.length?`<h3 style="margin-top:1rem">Jawaban esai ujian (perlu diperiksa guru)</h3>${essay.map(x=>`<div class="card"><strong>${e(x.n)} (${e(x.k)})</strong><p class="mut">${e(x.q)}</p><p>${e(x.a)}</p></div>`).join('')}`:''}
    ${lk.length?`<h3 style="margin-top:1rem">Jawaban LKPD</h3>${lk.map(h=>`<div class="card"><strong>${e(h.nama)} (${e(h.kelas)})</strong>${Object.entries(typeof h.jawaban==='string'?JSON.parse(h.jawaban||'{}'):h.jawaban||{}).map(([i,a])=>`<p class="mut">${e(resolveLkpd(h.bab,i))}</p><p>${e(a.v)}</p>`).join('')}</div>`).join('')}`:''}`;
    $('#hs').insertAdjacentHTML('beforeend',extraHasil(F,[...ls.get('kpa_hasil',[]),...REMOTE],f));
    $('#csv').onclick=()=>dl('hasil.csv','nama,kelas,bab,mode,skor,pelanggaran,waktu\n'+F.map(h=>[h.nama,h.kelas,h.bab,h.mode,h.skor,h.pelanggaran,h.waktu].map(x=>`"${String(x??'').replace(/"/g,'""')}"`).join(',')).join('\n'))};
  set(nav+`<div class="card"><div class="row"><select id="fb" aria-label="Bab"><option value="">Semua bab</option>${ST.CFG.bab.map(b=>`<option value="${b}">${e(b)}</option>`).join('')}</select><select id="fm" aria-label="Mode"><option value="ujian">Ujian aman</option><option value="sumatif-latihan">Latihan sumatif</option><option value="">Semua</option></select><button class="btn sm" id="csv">Unduh CSV</button>${ep?'<button class="btn ghost sm" id="ld">Muat dari Google Sheets</button>':''}${beAktif()?'<button class="btn ghost sm" id="ldb">Muat dari backend</button>':''}<button class="btn bad sm" id="clr">Hapus data perangkat ini</button></div><p class="mut">${ep?'Data dari perangkat ini ditambah data Google Sheets bila dimuat.':'Menampilkan hasil yang tersimpan di perangkat ini. Hubungkan Google Sheets di tab Situs agar hasil semua siswa terkumpul.'}</p><div id="hs"></div></div>`);
  $('#fb').onchange=ev=>{f.bab=ev.target.value;draw()};$('#fm').onchange=ev=>{f.mode=ev.target.value;draw()};
  $('#clr').onclick=()=>{if(confirm('Hapus semua hasil di perangkat ini?')){ls.del('kpa_hasil');draw()}};
  const ldb=$('#ldb');if(ldb)ldb.onclick=async()=>{try{const r=await ambilGuru('');REMOTE=(r||[]).map(x=>({...x.data,waktu:x.data.waktu||x.dibuat}));toast(REMOTE.length+' data dimuat');draw()}catch{toast('Gagal. Cek kunci guru dan backend.')}};
  const ld=$('#ld');if(ld)ld.onclick=async()=>{try{const r=await fetch(ep+'?key='+encodeURIComponent(ST.CFG.sheetsKey||''));REMOTE=await r.json();if(!Array.isArray(REMOTE))throw 0;toast(REMOTE.length+' data dimuat');draw()}catch{toast('Gagal memuat. Cek alamat Apps Script dan kunci.')}};
  $('#out').onclick=async(ev)=>{ev.preventDefault();await supabase.auth.signOut();DC=null;DR=null;location.hash='#/';};draw();
}

// ---------- situs & publikasi ----------
function situs(nav){DC.backend=DC.backend||{tipe:'',url:'',anonKey:''};DC.ai=DC.ai||{aktif:false,endpoint:'/api/tutor',batas:15};
  const g=ls.get('kpa_gh',{repo:'',branch:'main',token:''});
  set(nav+`<small class="mut" id="st">Perubahan tersimpan otomatis sebagai draf.</small><div class="card"><h2>Identitas situs</h2>${fld('Nama situs','nama',DC.nama)}${fld('Tagline','tagline',DC.tagline)}${fld('Nama guru','guru',DC.guru)}${fld('Sekolah','sekolah',DC.sekolah)}</div>
  <div class="card"><h2>Urutan bab di beranda</h2>${DC.bab.map((b,i,a)=>`<div class="row"><strong>${e(b)}</strong> ${e(ST.COURSES[b]?.judul||'')} ${ctl('bab',i,a.length)}</div>`).join('')}<p class="mut">Tambah bab baru lewat tab "Bab dan materi".</p></div>
  <div class="card"><h2>Hasil siswa ke Google Sheets</h2>${fld('Alamat web app Apps Script','sheetsEndpoint',DC.sheetsEndpoint,{ph:'https://script.google.com/macros/s/.../exec'})}${fld('Kunci rahasia (sama dengan di skrip)','sheetsKey',DC.sheetsKey)}<p class="mut">Kode skrip ada di file apps-script.gs. Panduan di README.</p></div>
  <div class="card"><h2>Koneksi Supabase</h2><p class="mut">Autentikasi guru/admin menggunakan Supabase Auth. Data akademik akan diintegrasikan bertahap melalui kebijakan RLS dan fungsi backend yang aman. Jangan memasukkan Secret Key di browser.</p><p class="msg ok">Client Supabase: ${supabaseConfigured?'terinisialisasi':'belum dikonfigurasi'}</p></div>
  <div class="card"><h2>Co-Creator AI berpagar (opsional)</h2><p class="mut">Butuh GEMINI_API_KEY di Vercel (lihat README). Tanpa itu, panel AI menampilkan pesan bahwa AI belum aktif.</p><label class="row"><input type="checkbox" data-boolp="ai.aktif" ${DC.ai.aktif?'checked':''}> Tampilkan panel AI di Studio</label>${fld('Alamat fungsi','ai.endpoint',DC.ai.endpoint)}${fld('Batas bantuan per proyek siswa','ai.batas',DC.ai.batas,{num:1})}</div>
  <div class="card"><h2>Publikasi ke semua siswa</h2><p class="prose">Tombol ini menyimpan draf bab dan pengaturan ke repo GitHub Anda. Vercel lalu menayangkannya otomatis dalam sekitar 1 menit. Buat <em>fine-grained token</em> di GitHub (Settings, Developer settings) yang hanya diberi akses ke repo ini dengan izin <strong>Contents: Read and write</strong>. Token hanya disimpan di perangkat ini.</p>
  <label class="f">Repo (pemilik/nama)</label><input type="text" id="gr" value="${e(g.repo)}" placeholder="username/kelas-pak-arif"><label class="f">Branch</label><input type="text" id="gb" value="${e(g.branch)}"><label class="f">Token GitHub</label><input type="password" id="gt" value="${e(g.token)}" autocomplete="off">
  <div class="row" style="margin-top:.6rem"><button class="btn ok" id="pub">Publikasikan semua perubahan</button><button class="btn ghost" id="dlc">Unduh config.json</button></div><div id="pm"></div></div>`);
  wire('situs');
  const sv=()=>ls.set('kpa_gh',{repo:$('#gr').value.trim(),branch:$('#gb').value.trim()||'main',token:$('#gt').value.trim()});$('#gr').oninput=$('#gb').oninput=$('#gt').oninput=sv;
  $('#dlc').onclick=()=>dl('config.json',JSON.stringify(DC,null,2));
  $('#out').onclick=async(ev)=>{ev.preventDefault();await supabase.auth.signOut();DC=null;DR=null;location.hash='#/';};
  $('#pub').onclick=async()=>{sv();const g2=ls.get('kpa_gh'),pm=$('#pm');if(!g2.repo||!g2.token){pm.innerHTML='<p class="msg no">Isi repo dan token dulu.</p>';return}
    const files=[];DC.bab.forEach(id=>{const d=ls.get('kpa_draf_'+id);if(d)files.push([`data/${id}.json`,d])});if(ls.get('kpa_draf_config')||files.length)files.push(['data/config.json',DC]);
    if(!files.length){pm.innerHTML='<p class="msg no">Belum ada draf untuk dipublikasikan.</p>';return}
    $('#pub').disabled=true;pm.innerHTML='';
    for(const [path,obj] of files){try{await ghPut(g2,path,JSON.stringify(obj,null,2));pm.innerHTML+=`<p class="msg ok">Terkirim: ${path}</p>`}catch(err){pm.innerHTML+=`<p class="msg no">Gagal ${path}: ${e(err.message)}</p>`}}
    pm.innerHTML+='<p class="mut">Tunggu sekitar 1 menit sampai Vercel selesai, lalu buka tab Bab dan klik "Buang draf" agar perangkat ini membaca versi publik.</p>';$('#pub').disabled=false};
}
async function ghPut(g,path,text){
  const base=`https://api.github.com/repos/${g.repo}/contents/${path}`,h={Authorization:'Bearer '+g.token,Accept:'application/vnd.github+json'};let sha1;
  const r=await fetch(base+'?ref='+encodeURIComponent(g.branch),{headers:h});if(r.ok)sha1=(await r.json()).sha;else if(r.status!==404)throw new Error('GitHub '+r.status+(r.status===401?' (token salah/kedaluwarsa)':''));
  const w=await fetch(base,{method:'PUT',headers:h,body:JSON.stringify({message:'Update '+path+' dari area guru',content:btoa(unescape(encodeURIComponent(text))),branch:g.branch,sha:sha1})});
  if(!w.ok)throw new Error('GitHub '+w.status+' '+(await w.text()).slice(0,100));
}
