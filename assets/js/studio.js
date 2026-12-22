// Studio Co-Creator AI: siklus Ide, Pahami (prediksi), Susun & uji, Cek mandiri tanpa AI, Refleksi. Menghasilkan Indeks Kemandirian.
import {$,$$,esc,ls,ST,P,addXP,toast,dl,kirim} from './util.js';
import * as Q from './soal.js';
import {catat} from './pemanasan.js';
const LANGKAH=['Ide','Pahami','Susun dan uji','Cek mandiri','Refleksi dan rapor'];
const KONS={variabel:/\b[a-zA-Z_]\w*\s*=[^=]/,'input/output':/\b(input|print)\s*\(/,percabangan:/\b(if|elif|else)\b/,perulangan:/\b(for|while)\b/,fungsi:/\bdef\s+\w+/,daftar:/\[[^\]]*\]/,library:/\bimport\b/};
export const deteksi=k=>Object.keys(KONS).filter(x=>KONS[x].test(k||''));
const DEF={tema:'',prompt:'',ide:'',ubah:'',kodeAI:'',pred:'',jelas:'',curiga:'',kode:'',debug:[],konsep:[],rubrik:{},cek:null,r:{m1:'',m2:'',m3:'',yakin:50},ai:{n:0},langkah:0,selesai:false};
const ASPEK=['Ideku orisinal dan sudah kuubah dari saran AI','Programku berjalan sesuai tujuan','Aku bisa menjelaskan kodenya dengan kata-kataku','Aku menemukan dan memperbaiki kesalahan (debugging)'];
const JENIS=['sintaks','logika','tipe data','indentasi','nama variabel','lainnya'];
const MODE={ide:'Cari ide (3 pilihan)',kerangka:'Kerangka berlubang',debug:'Petunjuk debugging',jelaskan:'Jelaskan konsep'};
const promptAwal=(tema,extra)=>`Aku siswa kelas 9 SMP yang sedang belajar pemrograman Python.\nBantu aku mengembangkan ide program bertema "${tema||'(isi tema)'}".\n1) Beri 3 ide dengan tingkat kesulitan berbeda, lengkap dengan alasan singkat.\n2) Setelah aku memilih satu ide, beri KERANGKA kode yang berlubang (minimal 3 bagian bertanda # TODO untuk kuisi sendiri), bukan kode lengkap.\n3) Jelaskan tiap bagian dengan bahasa sederhana, lalu ajukan satu pertanyaan untuk mengecek pemahamanku sebelum memberi petunjuk berikutnya.${extra?'\nCatatan dari guru: '+extra:''}`;
export function viewStudio(id,side){
  const c=ST.COURSES[id],cfg=c.studio||{},key='kpa_studio_'+id;side(id,'st');
  const S={...structuredClone(DEF),...ls.get(key,{})};S.r={...DEF.r,...S.r};S.ai={...DEF.ai,...S.ai};
  const save=()=>ls.set(key,S),main=$('#main'),aspek=cfg.aspek?.length?cfg.aspek:ASPEK;
  const cekPct=()=>S.cek&&S.cek.total?Math.round(S.cek.skor/S.cek.total*100):null;
  const karya=()=>{const v=aspek.map((_,i)=>+S.rubrik[i]||0);return Math.round(v.reduce((a,b)=>a+b,0)/(aspek.length*4)*100)};
  const valid=[()=>S.tema.trim()&&S.ide.trim().length>=20&&S.ubah.trim().length>=15,()=>S.pred.trim().length>=15&&S.jelas.trim().length>=25&&S.curiga.trim().length>=10,()=>S.kode.trim().length>=20,()=>S.cek!==null,()=>aspek.every((_,i)=>+S.rubrik[i]>0)&&S.r.m1.length>=10&&S.r.m2.length>=10&&S.r.m3.length>=10];
  const field=(f,label,o={})=>`<label class="f" for="f_${f}">${label}</label>${o.pre?`<textarea id="f_${f}" data-f="${f}" class="code" rows="${o.rows||8}" spellcheck="false" placeholder="${esc(o.ph||'')}">${esc(S[f])}</textarea>`:`<textarea id="f_${f}" data-f="${f}" rows="${o.rows||3}" placeholder="${esc(o.ph||'')}">${esc(S[f])}</textarea>`}`;
  const stepper=()=>`<ol class="stepper">${LANGKAH.map((l,i)=>`<li class="${i===S.langkah?'on':''} ${i<S.langkah?'done':''}"><button data-go="${i}" ${i>S.langkah&&!valid.slice(0,i).every(f=>f())?'disabled':''}>${i+1}. ${l}</button></li>`).join('')}</ol>`;
  function body(){
    const k=S.langkah;
    if(k===0)return `<div class="card"><h2>1. Ide: mulai dari rasa ingin tahu</h2><p class="prose mut">AI boleh membantu mencari ide dan kerangka. Tugasmu: memilih, mengubah, dan memahaminya. Hasil akhirnya harus tetap karyamu.</p>
      <label class="f">Tema programku</label><div class="pick" id="tema">${(cfg.tema||['Gamifikasi (poin dan level)','Modul program (fungsi)','Kalkulator','Kuis interaktif']).map(t=>`<label><input type="radio" name="tema" value="${esc(t)}" ${S.tema===t?'checked':''}> ${esc(t)}</label>`).join('')}</div><input type="text" id="temaX" placeholder="atau tulis tema lain" value="${esc((cfg.tema||[]).includes(S.tema)?'':S.tema)}" style="margin-top:.5rem">
      <label class="f">Prompt pembuka untuk AI (boleh kamu ubah)</label><textarea id="pr" data-f="prompt" rows="7">${esc(S.prompt||promptAwal(S.tema,cfg.catatanGuru))}</textarea>
      <div class="row"><button class="btn ghost sm" id="rp">Buat ulang dari tema</button><button class="btn ghost sm" id="cp">Salin prompt</button><a class="btn ghost sm" href="https://gemini.google.com/app" target="_blank" rel="noopener">Buka Gemini</a></div></div>
      <div id="aip"></div><div class="card">${field('ide','Ide yang kupilih dan alasannya',{ph:'Aku memilih ide ... karena ...'})}${field('ubah','Bagian yang kuubah dari saran AI (supaya jadi karyaku)',{ph:'Aku mengganti ... dengan ...'})}</div>`;
    if(k===1)return `<div class="card"><h2>2. Pahami sebelum menjalankan</h2><p class="prose mut">Tempel kerangka atau panduan dari AI. Sebelum menjalankannya, prediksi dulu apa yang terjadi. Menebak lebih dulu melatih nalar, bukan sekadar menyalin.</p>${field('kodeAI','Kerangka kode dari AI',{pre:1,rows:9,ph:'Tempel di sini'})}${field('pred','Prediksiku: apa yang tampil jika program dijalankan?',{ph:'Menurutku keluarannya...'})}${field('jelas','Jelaskan dengan kata-katamu fungsi bagian utama kode ini',{rows:4})}${field('curiga','Bagian mana yang menurutmu paling mungkin error, dan mengapa?')}</div><div id="aip"></div>`;
    if(k===2){if(!S.konsep.length)S.konsep=deteksi(S.kode);const det=deteksi(S.kode);return `<div class="card"><h2>3. Susun dan uji</h2><p class="prose mut">Tulis kode versimu sendiri berdasarkan ide dan panduan, jalankan, lalu catat setiap kesalahan yang kamu temukan. Debugging adalah tempat belajar paling banyak.</p>${field('kode','Kode versiku',{pre:1,rows:12,ph:'Tulis atau tempel kode finalmu'})}<p class="mut" id="det">Konsep terdeteksi: ${det.length?det.map(esc).join(', '):'(belum ada)'}</p>
      <h3>Catatan debugging</h3><div id="dbg">${S.debug.map((d,i)=>`<div class="sub"><div class="row"><select data-d="${i}.jenis">${JENIS.map(j=>`<option ${d.jenis===j?'selected':''}>${j}</option>`).join('')}</select><button class="btn bad sm" data-ddel="${i}">Hapus</button></div><input type="text" data-d="${i}.gejala" placeholder="Gejala (apa yang salah?)" value="${esc(d.gejala)}"><input type="text" data-d="${i}.sebab" placeholder="Penyebab" value="${esc(d.sebab)}"><input type="text" data-d="${i}.fix" placeholder="Cara memperbaiki" value="${esc(d.fix)}"></div>`).join('')}</div><button class="btn ghost sm" id="dadd">Tambah catatan</button>
      <label class="f">Konsep yang kupahami setelah praktik</label><div class="pick">${Object.keys(KONS).map(x=>`<label><input type="checkbox" data-k="${x}" ${S.konsep.includes(x)?'checked':''}> ${x}</label>`).join('')}</div></div><div id="aip"></div>`}
    if(k===3)return `<div class="card"><h2>4. Cek mandiri (tanpa AI)</h2><p class="prose mut">Tidak ada AI dan tidak ada petunjuk di sini. Soal diambil dari konsep yang ada di kodemu. Hasilnya menunjukkan seberapa kuat pemahamanmu, jadi jawablah jujur.</p><div id="cek"></div></div>`;
    const kp=karya(),cp=cekPct(),gap=cp===null?null:kp-cp,cal=cp===null?null:S.r.yakin-cp;
    return `<div class="card"><h2>5. Refleksi dan rapor</h2>${aspek.map((a,i)=>`<div class="sub"><p>${esc(a)}</p><div class="pick">${[1,2,3,4].map(v=>`<label><input type="radio" name="rb${i}" data-rb="${i}" value="${v}" ${S.rubrik[i]==v?'checked':''}> ${v}</label>`).join('')}</div></div>`).join('')}<small class="mut">1 = belum, 4 = sangat baik. Nilailah dirimu apa adanya.</small>
      <label class="f">Mindful: apa yang kusadari tentang caraku belajar hari ini?</label><textarea data-r="m1" rows="2">${esc(S.r.m1)}</textarea><label class="f">Meaningful: program ini bisa berguna untuk siapa atau apa?</label><textarea data-r="m2" rows="2">${esc(S.r.m2)}</textarea><label class="f">Joyful: bagian paling menyenangkan dan paling menantang?</label><textarea data-r="m3" rows="2">${esc(S.r.m3)}</textarea>
      <label class="f">Seberapa bagian kode ini yang bisa kujelaskan sendiri: <strong id="yv">${S.r.yakin}</strong>%</label><input type="range" min="0" max="100" step="5" value="${S.r.yakin}" id="yk"></div>
      <div class="card" id="rapor"><h2>Rapor Co-Creator</h2><div class="grid"><div class="card"><small class="mut">Kualitas karya (swa-nilai)</small><h2>${kp}%</h2></div><div class="card"><small class="mut">Cek mandiri tanpa AI</small><h2>${cp===null?'-':cp+'%'}</h2></div><div class="card"><small class="mut">Bantuan AI di aplikasi</small><h2>${S.ai.n}x</h2></div></div>
      <p>${gap===null?'':gap<=15?'Seimbang: pemahamanmu sejalan dengan karyamu.':gap<=35?'Karyamu sedikit lebih maju daripada pemahamanmu. Ulangi konsep yang masih keliru lewat Pemanasan.':'Karyamu jauh lebih maju daripada pemahamanmu. Bahas bersama guru dan ulangi konsepnya sebelum membuat karya berikutnya.'}</p>${cal===null?'':`<p class="mut">Keyakinanmu ${S.r.yakin}% dibanding hasil cek ${cp}%: ${Math.abs(cal)<=15?'penilaian dirimu cukup akurat.':cal>0?'kamu cenderung terlalu percaya diri. Latihan mengutip kode dari ingatan akan membantu.':'kamu lebih mampu daripada yang kamu kira.'}`}</p>
      <div class="row"><button class="btn ok" id="kirim">Simpan dan kirim ke guru</button><button class="btn ghost" id="cetak">Cetak rapor</button><button class="btn ghost" id="unduh">Unduh data (JSON)</button></div><div id="km"></div></div>`;
  }
  function draw(){
    main.innerHTML=`<p class="mut">${esc(c.nomor)} · Studio Co-Creator AI</p><h1>Studio Co-Creator</h1>${stepper()}<div id="stp">${body()}</div><div class="nav2"><button class="btn ghost" id="pv" ${S.langkah?'':'disabled'}>Sebelumnya</button><span class="mut" id="hint"></span><button class="btn" id="nx" ${S.langkah>=4?'hidden':''}>Lanjut</button></div>`;
    wire();upd();
  }
  const upd=()=>{const nx=$('#nx');if(nx)nx.disabled=!valid[S.langkah]();const h=$('#hint');if(h)h.textContent=valid[S.langkah]()?'':'Lengkapi isian di langkah ini untuk lanjut.'};
  function wire(){
    const k=S.langkah;
    main.oninput=e=>{const t=e.target;
      if(t.dataset.f){S[t.dataset.f]=t.value;if(t.dataset.f==='kode'){const d=deteksi(t.value);$('#det').textContent='Konsep terdeteksi: '+(d.length?d.join(', '):'(belum ada)')}}
      if(t.dataset.r)S.r[t.dataset.r]=t.value;if(t.id==='yk'){S.r.yakin=+t.value;$('#yv').textContent=t.value}
      if(t.id==='temaX'){S.tema=t.value;$$('input[name=tema]').forEach(x=>x.checked=false)}
      if(t.dataset.d){const[i,f]=t.dataset.d.split('.');S.debug[+i][f]=t.value}
      save();upd()};
    main.onchange=e=>{const t=e.target;
      if(t.name==='tema'){S.tema=t.value;$('#temaX').value='';save();if(!$('#pr').dataset.edit){S.prompt='';$('#pr').value=promptAwal(S.tema,cfg.catatanGuru)}}
      if(t.dataset.k){S.konsep=$$('[data-k]:checked').map(x=>x.dataset.k);save()}
      if(t.dataset.rb){S.rubrik[t.dataset.rb]=+t.value;save();draw()}
      if(t.dataset.d){const[i,f]=t.dataset.d.split('.');S.debug[+i][f]=t.value;save()}
      upd()};
    main.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.go!==undefined){S.langkah=+b.dataset.go;save();draw();return}
      if(b.id==='pv'){S.langkah--;save();draw();return}
      if(b.id==='nx'){S.langkah++;save();draw();scrollTo(0,0);return}
      if(b.id==='rp'){S.prompt='';$('#pr').value=promptAwal(S.tema,cfg.catatanGuru)}
      if(b.id==='cp'){navigator.clipboard?.writeText($('#pr').value);toast('Prompt disalin')}
      if(b.id==='dadd'){S.debug.push({jenis:'sintaks',gejala:'',sebab:'',fix:''});save();draw()}
      if(b.dataset.ddel!==undefined){S.debug.splice(+b.dataset.ddel,1);save();draw()}
      if(b.id==='cetak'){document.body.dataset.print='1';$('#stp').classList.add('pr');print();setTimeout(()=>{delete document.body.dataset.print},500)}
      if(b.id==='unduh')dl('studio_'+id+'.json',JSON.stringify(S,null,2));
      if(b.id==='kirim')kirimRapor()};
    $('#pr')?.addEventListener('input',e=>{S.prompt=e.target.value;e.target.dataset.edit=1;save()});
    if(k<=2)aiPanel($('#aip'));
    if(k===3)runCek();
  }
  function runCek(){
    const host=$('#cek'),T=cfg.tracing||[];
    if(S.cek){host.innerHTML=`<div class="msg ok">Cek mandiri selesai: ${S.cek.skor.toFixed(1)} dari ${S.cek.total} (${cekPct()}%). Soal yang keliru dijadwalkan muncul lagi di Pemanasan.</div>`;return}
    if(!T.length){host.innerHTML='<p class="mut">Guru belum menambahkan soal cek mandiri.</p><button class="btn" id="skipc">Lewati</button>';$('#skipc').onclick=()=>{S.cek={skor:0,total:0};save();draw()};return}
    const kons=new Set([...deteksi(S.kode),...S.konsep]),idx=T.map((t,i)=>i),want=idx.filter(i=>kons.has(T[i].konsep)),rest=idx.filter(i=>!want.includes(i));
    const pick=[...want.sort(()=>Math.random()-.5),...rest.sort(()=>Math.random()-.5)].slice(0,4),Qs=pick.map(i=>Q.prep(T[i],i));let n=0,sum=0;
    const go=()=>{if(n>=Qs.length){S.cek={skor:sum,total:Qs.length,waktu:Date.now()};save();draw();return}
      host.innerHTML=`<div class="stat"><span>Soal ${n+1} dari ${Qs.length}</span></div><div id="qq"></div>`;
      Q.runItem($('#qq'),Qs[n],{hints:false,n:'c'+n,onDone:(fin,s)=>{catat(`${id}.t.${pick[n]}`,s);sum+=s;n++;go()}})};
    go();
  }
  function kirimRapor(){
    const p=P();if(!p.nama){$('#km').innerHTML='<p class="msg no">Isi nama dan kelas di Beranda dulu.</p>';return}
    const h={waktu:new Date().toISOString(),nama:p.nama,kelas:p.kelas,kode:p.kode,kelompok:p.kelompok,bab:id,mode:'studio',tema:S.tema,karya:karya(),cek:cekPct(),gap:karya()-(cekPct()??0),ai:S.ai.n,debug:S.debug.length,konsep:S.konsep,yakin:S.r.yakin};
    const all=ls.get('kpa_hasil',[]);all.push(h);ls.set('kpa_hasil',all);kirim(h);
    if(!S.selesai){S.selesai=true;save();addXP(40,'Co-Creator')}
    $('#km').innerHTML='<p class="msg ok">Tersimpan. Kamu mendapat 40 XP dan lencana Co-Creator.</p>';
  }
  // ---- Co-Creator AI berpagar (butuh /api/tutor aktif)
  function aiPanel(host){
    const A=ST.CFG.ai||{};if(!host||!A.aktif)return;const batas=A.batas||15;
    host.innerHTML=`<div class="card"><h3>Co-Creator AI di sini (berpagar)</h3><p class="mut">AI membantu dengan ide, kerangka berlubang, dan petunjuk. Ia sengaja tidak memberi program jadi. Jangan menulis nama atau data pribadi.</p>
     <div class="row"><select id="am" aria-label="Mode bantuan">${Object.entries(MODE).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><span class="mut" id="ac"></span></div><textarea id="ap" rows="3" placeholder="Tulis pertanyaanmu. Bantuan paling baik jika kamu jelaskan dulu apa yang sudah kamu coba."></textarea><button class="btn sm" id="as">Kirim</button><div id="ar" aria-live="polite"></div></div>`;
    const cnt=()=>$('#ac').textContent=`Sisa bantuan: ${Math.max(0,batas-S.ai.n)} dari ${batas}`;cnt();
    const fmt=t=>esc(t).replace(/```(?:\w+)?\n?([\s\S]*?)```/g,(_,x)=>`<pre class="code">${x}</pre>`).replace(/\n/g,'<br>').replace(/<pre class="code">([\s\S]*?)<\/pre>/g,m=>m.replace(/<br>/g,'\n'));
    $('#as').onclick=async()=>{const pesan=$('#ap').value.trim();if(pesan.length<8)return toast('Tulis pertanyaan yang lebih jelas');if(S.ai.n>=batas)return toast('Batas bantuan tercapai. Coba sendiri dulu, atau tanya guru.');
      $('#as').disabled=true;$('#ar').insertAdjacentHTML('afterbegin',`<div class="msg" id="ld">Berpikir...</div>`);
      try{const r=await fetch(A.endpoint||'/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:$('#am').value,pesan,tema:S.tema,kode:S.langkah>=2?S.kode:S.kodeAI,bab:id})});
        if(!r.ok)throw new Error(r.status===404?'AI belum diaktifkan di situs ini.':r.status===429?'Terlalu banyak permintaan. Tunggu sebentar.':'AI sedang tidak tersedia.');
        const d=await r.json();S.ai.n++;S.ai.modes=S.ai.modes||{};S.ai.modes[$('#am').value]=(S.ai.modes[$('#am').value]||0)+1;save();cnt();$('#ld').outerHTML=`<div class="msg ok"><strong>${MODE[$('#am').value]}</strong><div>${fmt(d.teks||'')}</div></div>`;$('#ap').value=''}
      catch(err){$('#ld').outerHTML=`<div class="msg no">${esc(err.message)}</div>`}
      $('#as').disabled=false};
  }
  draw();
}
