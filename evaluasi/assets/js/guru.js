// Area guru: edit & tambah semua (bab, materi, bank soal, sumatif, situs), lihat hasil, publikasi ke GitHub
import {$,$$,esc as e,ls,ST,GAYA,LEVEL,dl,toast,sha,getP,setP} from './util.js';
import {TIPE,NEW} from './soal.js';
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
const BLOCKS={teks:{t:'teks',judul:'Judul',isi:'',gaya:['baca']},callout:{t:'callout',judul:'Coba sendiri',isi:'',gaya:['kinestetik']},video:{t:'video',judul:'Video',yt:'',gaya:['visual','auditori']},urut:{t:'urut',judul:'Susun langkah',langkah:['Langkah 1','Langkah 2'],gaya:['kinestetik']},
  tree:{t:'tree',judul:'Struktur',simpul:{n:'Root',a:[{n:'Anak 1'},{n:'Anak 2'}]},gaya:['visual']},grafik:{t:'grafik',judul:'Grafik data',data:[['A',10],['B',20]],gaya:['visual']},
  hitung:{t:'hitung',judul:'Simulasi hitung',kode:'x = (b + c) / a',rumus:'(b + c) / a',hasil:'Nilai x',vars:[{k:'a',v:2},{k:'b',v:4},{k:'c',v:6}],gaya:['kinestetik']},
  banding:{t:'banding',judul:'Perbandingan',kiri:{judul:'A',kode:''},kanan:{judul:'B',kode:''},gaya:['visual']},lkpd:{t:'lkpd',judul:'LKPD',item:[{tipe:'esai',q:'Pertanyaan?'}],gaya:['kinestetik','baca']}};
const BNAME={teks:'Teks',callout:'Kotak aktivitas',video:'Video YouTube',urut:'Susun urutan',tree:'Pohon (tree)',grafik:'Tabel + diagram',hitung:'Simulasi rumus',banding:'Bandingkan dua kode',lkpd:'LKPD / refleksi'};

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
  h+=`<label class="f">Cocok untuk gaya belajar (kosong = semua)</label><div class="pick">${Object.keys(GAYA).map(g=>`<label><input type="checkbox" data-arr="${bp}.gaya" value="${g}" ${(b.gaya||[]).includes(g)?'checked':''}> ${g}</label>`).join('')}</div>
   <label class="f">Tampil untuk level (kosong = semua)</label><div class="pick">${[1,2,3].map(v=>`<label><input type="checkbox" data-arr="${bp}.level" data-num value="${v}" ${(b.level||[]).includes(v)?'checked':''}> ${LEVEL[v].split(' ')[0]}</label>`).join('')}</div>`;
  return h;
}
function soalForm(s,pp,lessons){
  const t=s.tipe||'pg';let h=`<div class="row"><select data-tipe="${pp}" aria-label="Bentuk soal">${Object.entries(TIPE).map(([k,v])=>`<option value="${k}" ${k===t?'selected':''}>${v}</option>`).join('')}</select>
   ${sel(pp+'.lv',s.lv||1,[[1,'Level 1'],[2,'Level 2'],[3,'Level 3']],{num:1,label:'Level'})}
   ${sel(pp+'.p',s.p??'',[['','Pelajaran terkait: -'],...lessons.map((l,i)=>[i,`Pelajaran ${i+1}: ${l.judul.slice(0,30)}`])],{num:1,label:'Pelajaran terkait'})}</div>`+fld('Pertanyaan / pokok soal',pp+'.q',s.q,{area:1});
  if(t==='pg'||t==='pgk')h+=`<label class="f">Pilihan jawaban (tandai ${t==='pg'?'satu':'semua'} yang benar)</label>`+(s.opsi||[]).map((o,i,a)=>`<div class="row">${t==='pg'?`<input type="radio" name="r${pp}" data-radio="${pp}.jawab" value="${i}" ${s.jawab===i?'checked':''} aria-label="Benar">`:`<input type="checkbox" data-arr="${pp}.jawab" data-num value="${i}" ${(s.jawab||[]).includes(i)?'checked':''} aria-label="Benar">`}${fld('',`${pp}.opsi.${i}`,o)}<button class="btn bad sm" data-act="del" data-path="${pp}.opsi" data-i="${i}" ${a.length<=2?'disabled':''}>Hapus</button></div>`).join('')+push(pp+'.opsi','','Tambah pilihan');
  if(t==='bs')h+=`<label class="f">Pernyataan</label>`+(s.pernyataan||[]).map((x,i,a)=>`<div class="row">${fld('',`${pp}.pernyataan.${i}.t`,x.t)}${sel(`${pp}.pernyataan.${i}.b`,x.b?1:0,[[1,'Benar'],[0,'Salah']],{bool:1})}${ctl(pp+'.pernyataan',i,a.length)}</div>`).join('')+push(pp+'.pernyataan',{t:'',b:true},'Tambah pernyataan');
  if(t==='jodoh')h+=`<label class="f">Pasangan (kiri ↔ kanan)</label>`+(s.pasangan||[]).map((x,i,a)=>`<div class="row">${fld('',`${pp}.pasangan.${i}.l`,x.l,{ph:'kiri'})}${fld('',`${pp}.pasangan.${i}.r`,x.r,{ph:'pasangan kanan'})}${ctl(pp+'.pasangan',i,a.length)}</div>`).join('')+push(pp+'.pasangan',{l:'',r:''},'Tambah pasangan');
  if(t==='esai')h+=fld('Kata kunci penilaian otomatis (satu per baris)',pp+'.kata',s.kata,{lines:1})+fld('Jawaban model / rubrik singkat',pp+'.kunci',s.kunci,{area:1});
  return h+fld('Pembahasan',pp+'.jelas',s.jelas,{area:1});
}
const soalTitle=(s,i)=>`${i+1}. [${TIPE[s.tipe||'pg']}] ${e((s.q||'(kosong)').slice(0,80))}`;
function soalList(path,arr,lessons){
  return arr.map((s,i)=>det(`${path}.${i}`,soalTitle(s,i),soalForm(s,`${path}.${i}`,lessons)+`<div class="row">${ctl(path,i,arr.length)}<button class="btn ghost sm" data-act="dup" data-path="${path}" data-i="${i}">Gandakan</button></div>`)).join('')+
  `<div class="row"><select data-newsoal="${path}" aria-label="Bentuk soal baru">${Object.entries(TIPE).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn sm" data-act="addsoal" data-path="${path}">Tambah soal</button></div>`;
}
const saveDraft=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{if(DR){ls.set('kpa_draf_'+DR.id,DR);ST.COURSES[DR.id]=structuredClone(DR)}if(DC){ls.set('kpa_draf_config',DC);ST.CFG=structuredClone(DC)}const s=$('#st');if(s)s.textContent='Draf tersimpan otomatis di perangkat ini.'},350)};
const rawSave=()=>{clearTimeout(saveT);if(DR){ls.set('kpa_draf_'+DR.id,DR);ST.COURSES[DR.id]=structuredClone(DR)}if(DC){ls.set('kpa_draf_config',DC);ST.CFG=structuredClone(DC)}};

export function viewGuru(tab){
  $('#side').innerHTML='';
  if(sessionStorage.getItem('kpa_guru')!=='1'){
    set(`<h1>Masuk guru</h1><div class="card"><label class="f" for="gp">Kata sandi</label><input type="password" id="gp" autocomplete="current-password"><p id="ge" class="msg no" hidden>Kata sandi salah.</p><button class="btn" id="gl">Masuk</button></div><p class="mut">Siswa tetap bebas belajar tanpa akun. Kata sandi ini hanya membuka menu guru di perangkat ini. Yang benar-benar melindungi situs adalah token GitHub untuk publikasi (lihat tab Situs).</p>`);
    $('#gl').onclick=async()=>{if(await sha($('#gp').value)===ST.CFG.guruHash){sessionStorage.setItem('kpa_guru','1');viewGuru(tab)}else $('#ge').hidden=false};return}
  tab=tab||'hasil';DC=DC||structuredClone(ST.CFG);
  const T=[['hasil','Hasil siswa'],['bab','Bab dan materi'],['soal','Bank soal latihan'],['sumatif','Sumatif akhir'],['situs','Situs dan publikasi']];
  const nav=`<h1>Area guru</h1><div class="tabs">${T.map(([k,v])=>`<a href="#/guru/${k}" class="${tab===k?'on':''}">${v}</a>`).join('')}<a href="#/" id="out">Keluar</a></div>`;
  const y=scrollY;
  if(tab==='hasil')return hasil(nav);
  if(tab==='situs'){return situs(nav)}
  // tab edit bab
  let cid=sessionStorage.getItem('kpa_edit');if(!DC.bab.includes(cid))cid=DC.bab[0];
  if(!cid){set(nav+`<div class="card"><p>Belum ada bab.</p><button class="btn" data-act="newbab">Buat bab pertama</button></div>`);wire(tab);return}
  if(!DR||DR.id!==cid)DR=structuredClone(ST.COURSES[cid]);
  const pick=`<div class="card"><div class="row"><label class="f" for="cs" style="margin:0">Bab yang diedit</label><select id="cs">${DC.bab.map(b=>`<option value="${b}" ${b===cid?'selected':''}>${e(ST.COURSES[b]?.nomor||b)}: ${e((ST.COURSES[b]?.judul||'').slice(0,40))}</option>`).join('')}</select><button class="btn ghost sm" data-act="newbab">Bab baru</button><button class="btn bad sm" data-act="delbab">Hapus bab ini</button></div><small class="mut" id="st">Perubahan tersimpan otomatis sebagai draf. Untuk menayangkannya ke siswa, buka tab Situs dan publikasi.</small></div>`;
  let body='';
  if(tab==='bab')body=`<div class="card"><h2>Identitas bab</h2><div class="grid"><div>${fld('Nomor / label','nomor',DR.nomor)}</div><div>${fld('Warna aksen','warna',DR.warna||'#00C2FF',{color:1})}</div></div>${fld('Judul','judul',DR.judul)}${fld('Ringkasan','ringkas',DR.ringkas,{area:1})}${fld('Tujuan pembelajaran (satu per baris)','tujuan',DR.tujuan,{lines:1})}</div>`+
    DR.pelajaran.map((l,li,a)=>det(`pel.${li}`,`Pelajaran ${li+1}: ${e(l.judul)}`,`<div class="grid"><div>${fld('Judul pelajaran',`pelajaran.${li}.judul`,l.judul)}</div><div>${fld('Durasi (menit)',`pelajaran.${li}.menit`,l.menit||10,{num:1})}</div></div>${ctl('pelajaran',li,a.length)}`+
      (l.blok||[]).map((b,bi,ba)=>det(`pel.${li}.${bi}`,`${bi+1}. ${BNAME[b.t]||b.t}: ${e(b.judul||'')}`,blockForm(b,`pelajaran.${li}.blok.${bi}`)+ctl(`pelajaran.${li}.blok`,bi,ba.length))).join('')+
      `<div class="row"><select data-newb="${li}" aria-label="Jenis blok">${Object.entries(BNAME).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn sm" data-act="addblok" data-path="pelajaran.${li}.blok" data-li="${li}">Tambah blok</button></div>`)).join('')+push('pelajaran',{judul:'Pelajaran baru',menit:10,blok:[{t:'teks',judul:'Judul',isi:'',gaya:['baca']}]},'Tambah pelajaran');
  if(tab==='soal')body=`<div class="card"><h2>Bank soal kuis berlevel</h2><p class="mut">${DR.soal.length} soal. Level 1 muncul dahulu; siswa naik level jika benar minimal 2 dari 3. Semua bentuk soal didukung.</p></div>`+soalList('soal',DR.soal,DR.pelajaran);
  if(tab==='sumatif'){DR.sumatif=DR.sumatif||[];DR.ujian=DR.ujian||{token:'',menit:60};const n=DR.sumatif.length,cnt={};DR.sumatif.forEach(s=>cnt[s.tipe||'pg']=(cnt[s.tipe||'pg']||0)+1);
    body=`<div class="card"><h2>Sumatif akhir (target 40 soal)</h2><p class="${n===40?'okt':'warnt'}"><strong>${n} dari 40 soal</strong> ${n===40?'(lengkap)':'(boleh berbeda, tetapi target 40)'} · ${Object.entries(cnt).map(([k,v])=>`${TIPE[k]} ${v}`).join(', ')}</p><div class="grid"><div>${fld('Kode ujian aman','ujian.token',DR.ujian.token)}</div><div>${fld('Durasi (menit)','ujian.menit',DR.ujian.menit,{num:1})}</div></div><p class="mut">Soal yang sama dipakai untuk Latihan sumatif (dengan pembahasan) dan Ujian aman (tanpa kunci).</p></div>`+soalList('sumatif',DR.sumatif,DR.pelajaran)}
  set(nav+pick+body+`<div class="nav2"><button class="btn" id="ex">Unduh ${cid}.json (cadangan)</button><button class="btn ghost" id="rs">Buang draf, kembali ke versi publik</button></div>`);
  wire(tab);scrollTo(0,y);
  $('#cs').onchange=ev=>{sessionStorage.setItem('kpa_edit',ev.target.value);DR=null;viewGuru(tab)};
  $('#ex').onclick=()=>dl(cid+'.json',JSON.stringify(DR,null,2));
  $('#rs').onclick=async()=>{if(confirm('Buang draf bab ini dan kembali ke versi publik?')){ls.del('kpa_draf_'+cid);try{ST.COURSES[cid]=await (await fetch(`data/${cid}.json?`+Date.now())).json()}catch{}DR=null;viewGuru(tab)}};
}
function root(){return location.hash.includes('/situs')?DC:DR}
function wire(tab){
  const m=$('#main'),E=()=>root(),rerender=()=>{saveDraft();viewGuru(tab)};
  if(m._tg)m.removeEventListener('toggle',m._tg,true);m._tg=ev=>{const k=ev.target.dataset?.k;if(k)ev.target.open?OPEN.add(k):OPEN.delete(k)};m.addEventListener('toggle',m._tg,true);
  m.oninput=ev=>{const t=ev.target,p=t.dataset.p;if(!p||/^(radio|checkbox)$/.test(t.type)||t.tagName==='SELECT')return;
    let v=t.value;if(t.dataset.lines!==undefined)v=v.split('\n').map(x=>x.trim()).filter(Boolean);else if(t.dataset.tree!==undefined)v=treeParse(v);else if(t.dataset.num!==undefined)v=t.value===''?0:+t.value;
    setP(E(),p,v);saveDraft()};
  m.onchange=ev=>{const t=ev.target;
    if(t.dataset.tipe){const pp=t.dataset.tipe,old=getP(E(),pp),nw=structuredClone(NEW[t.value]);nw.q=old.q;nw.lv=old.lv||1;if(old.p!==undefined)nw.p=old.p;nw.jelas=old.jelas||'';setP(E(),pp,nw);return rerender()}
    if(t.dataset.arr){const p=t.dataset.arr,a=$$(`[data-arr="${p}"]:checked`,m).map(x=>t.dataset.num!==undefined?+x.value:x.value);setP(E(),p,a);return saveDraft()}
    if(t.dataset.radio){setP(E(),t.dataset.radio,+t.value);return saveDraft()}
    if(t.tagName==='SELECT'&&t.dataset.p){let v=t.value;if(t.dataset.bool!==undefined)v=v==='1';else if(t.dataset.num!==undefined)v=v===''?undefined:+v;setP(E(),t.dataset.p,v);
      if(t.dataset.p.endsWith('.tipe'))return rerender();return saveDraft()}};
  m.onclick=ev=>{const b=ev.target.closest('[data-act]');if(!b)return;const k=b.dataset.act,path=b.dataset.path,i=+b.dataset.i;
    if(k==='newbab'){newBab();return}
    if(k==='delbab'){if(confirm('Hapus bab ini dari situs? (file di repo tidak terhapus)')){DC.bab=DC.bab.filter(x=>x!==DR.id);ls.del('kpa_draf_'+DR.id);delete ST.COURSES[DR.id];DR=null;rawSave();viewGuru(tab)}return}
    const arr=path?getP(E(),path):null;
    if(k==='push'){arr.push(JSON.parse(b.dataset.tpl))}
    if(k==='addblok'){const t=$(`[data-newb="${b.dataset.li}"]`).value;arr.push(structuredClone(BLOCKS[t]))}
    if(k==='addsoal'){const t=$(`[data-newsoal="${path}"]`).value,n=structuredClone(NEW[t]);arr.push(n);OPEN.add(`${path}.${arr.length-1}`)}
    if(k==='dup'){arr.splice(i+1,0,structuredClone(arr[i]))}
    if(k==='mv'){const d=+b.dataset.d,j=i+d;if(j>=0&&j<arr.length)[arr[i],arr[j]]=[arr[j],arr[i]]}
    if(k==='del'){if(!/opsi$/.test(path)&&!confirm('Hapus item ini?'))return;arr.splice(i,1);
      if(/opsi$/.test(path)){const so=getP(E(),path.replace(/\.opsi$/,''));if(Array.isArray(so.jawab))so.jawab=so.jawab.filter(x=>x!==i).map(x=>x>i?x-1:x);else so.jawab=so.jawab===i?0:so.jawab>i?so.jawab-1:so.jawab}}
    rerender()};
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
    $('#csv').onclick=()=>dl('hasil.csv','nama,kelas,bab,mode,skor,pelanggaran,waktu\n'+F.map(h=>[h.nama,h.kelas,h.bab,h.mode,h.skor,h.pelanggaran,h.waktu].map(x=>`"${String(x??'').replace(/"/g,'""')}"`).join(',')).join('\n'))};
  set(nav+`<div class="card"><div class="row"><select id="fb" aria-label="Bab"><option value="">Semua bab</option>${ST.CFG.bab.map(b=>`<option value="${b}">${e(b)}</option>`).join('')}</select><select id="fm" aria-label="Mode"><option value="ujian">Ujian aman</option><option value="sumatif-latihan">Latihan sumatif</option><option value="">Semua</option></select><button class="btn sm" id="csv">Unduh CSV</button>${ep?'<button class="btn ghost sm" id="ld">Muat dari Google Sheets</button>':''}<button class="btn bad sm" id="clr">Hapus data perangkat ini</button></div><p class="mut">${ep?'Data dari perangkat ini ditambah data Google Sheets bila dimuat.':'Menampilkan hasil yang tersimpan di perangkat ini. Hubungkan Google Sheets di tab Situs agar hasil semua siswa terkumpul.'}</p><div id="hs"></div></div>`);
  $('#fb').onchange=ev=>{f.bab=ev.target.value;draw()};$('#fm').onchange=ev=>{f.mode=ev.target.value;draw()};
  $('#clr').onclick=()=>{if(confirm('Hapus semua hasil di perangkat ini?')){ls.del('kpa_hasil');draw()}};
  const ld=$('#ld');if(ld)ld.onclick=async()=>{try{const r=await fetch(ep+'?key='+encodeURIComponent(ST.CFG.sheetsKey||''));REMOTE=await r.json();if(!Array.isArray(REMOTE))throw 0;toast(REMOTE.length+' data dimuat');draw()}catch{toast('Gagal memuat. Cek alamat Apps Script dan kunci.')}};
  $('#out').onclick=()=>sessionStorage.removeItem('kpa_guru');draw();
}

// ---------- situs & publikasi ----------
function situs(nav){
  const g=ls.get('kpa_gh',{repo:'',branch:'main',token:''});
  set(nav+`<small class="mut" id="st">Perubahan tersimpan otomatis sebagai draf.</small><div class="card"><h2>Identitas situs</h2>${fld('Nama situs','nama',DC.nama)}${fld('Tagline','tagline',DC.tagline)}${fld('Nama guru','guru',DC.guru)}${fld('Sekolah','sekolah',DC.sekolah)}</div>
  <div class="card"><h2>Urutan bab di beranda</h2>${DC.bab.map((b,i,a)=>`<div class="row"><strong>${e(b)}</strong> ${e(ST.COURSES[b]?.judul||'')} ${ctl('bab',i,a.length)}</div>`).join('')}<p class="mut">Tambah bab baru lewat tab "Bab dan materi".</p></div>
  <div class="card"><h2>Hasil siswa ke Google Sheets</h2>${fld('Alamat web app Apps Script','sheetsEndpoint',DC.sheetsEndpoint,{ph:'https://script.google.com/macros/s/.../exec'})}${fld('Kunci rahasia (sama dengan di skrip)','sheetsKey',DC.sheetsKey)}<p class="mut">Kode skrip ada di file apps-script.gs. Panduan di README.</p></div>
  <div class="card"><h2>Ganti kata sandi guru</h2><input type="password" id="np" placeholder="Kata sandi baru" autocomplete="new-password"><button class="btn sm" id="sp" style="margin-top:.5rem">Simpan kata sandi</button></div>
  <div class="card"><h2>Publikasi ke semua siswa</h2><p class="prose">Tombol ini menyimpan draf bab dan pengaturan ke repo GitHub Anda. Vercel lalu menayangkannya otomatis dalam sekitar 1 menit. Buat <em>fine-grained token</em> di GitHub (Settings, Developer settings) yang hanya diberi akses ke repo ini dengan izin <strong>Contents: Read and write</strong>. Token hanya disimpan di perangkat ini.</p>
  <label class="f">Repo (pemilik/nama)</label><input type="text" id="gr" value="${e(g.repo)}" placeholder="username/kelas-pak-arif"><label class="f">Branch</label><input type="text" id="gb" value="${e(g.branch)}"><label class="f">Token GitHub</label><input type="password" id="gt" value="${e(g.token)}" autocomplete="off">
  <div class="row" style="margin-top:.6rem"><button class="btn ok" id="pub">Publikasikan semua perubahan</button><button class="btn ghost" id="dlc">Unduh config.json</button></div><div id="pm"></div></div>`);
  wire('situs');
  const sv=()=>ls.set('kpa_gh',{repo:$('#gr').value.trim(),branch:$('#gb').value.trim()||'main',token:$('#gt').value.trim()});$('#gr').oninput=$('#gb').oninput=$('#gt').oninput=sv;
  $('#sp').onclick=async()=>{const v=$('#np').value;if(v.length<6)return toast('Minimal 6 karakter');DC.guruHash=await sha(v);rawSave();toast('Kata sandi diganti. Publikasikan agar berlaku di semua perangkat.')};
  $('#dlc').onclick=()=>dl('config.json',JSON.stringify(DC,null,2));
  $('#out').onclick=()=>sessionStorage.removeItem('kpa_guru');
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
