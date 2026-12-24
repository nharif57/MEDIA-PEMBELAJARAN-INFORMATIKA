// KELAS PAK ARIF - revisi pemuatan materi BAB 1-4
// Konten utama dibaca dari /data/*.json

import {$,$$,esc,md,ls,shuffle,ST,GAYA,LEVEL,P,saveP,xpChip,addXP,toast,dl,kirim,kelompokDari} from './util.js';
import {setCtx,BLK_X,initBlocks} from './blocks.js';
import * as Q from './soal.js';
import {viewGuru} from './guru.js';
import {viewStudentAccess,isStudentAuthenticated,initializeStudentSession} from './student-access.js';
import {viewStudio} from './studio.js';
import {viewPemanasan,jatuhTempo} from './pemanasan.js';
import * as BE from './backend.js';
import {supabase,supabaseConfigured} from './supabase-client.js';
import {refreshGamification} from './gamification.js';

const COURSES=ST.COURSES;

const kontrol=()=>!!ST.CFG?.penelitian?.aktif&&P().kelompok==='kontrol';

const remed=(id,m)=>{
  const c=COURSES[id];
  const e=Object.entries(m||{}).filter(([p])=>c.pelajaran[p]);
  return e.length
    ? `<div class="card"><h3>Disarankan diulang</h3><ul>${e.map(([p,n])=>`<li><a href="#/c/${id}/l/${p}">${esc(c.pelajaran[p].judul)}</a> (${n} soal kurang tepat)</li>`).join('')}</ul></div>`
    : '';
};

// ---------- tiga mode tampilan ----------
const VIEW_DEFAULTS={tema:'gelap',z:100};
function readView(){
  const saved=ls.get('kpa_view',{});
  let u=saved.u;
  // Migrasi preferensi versi lama ke tiga mode baru.
  if(u==='auto'||!u) u=innerWidth<700?'hp':'computer';
  if(u==='desktop'||u==='tablet')u='computer';
  if(u==='proyektor')u='ifp';
  if(!['computer','hp','ifp'].includes(u))u='computer';
  return {...VIEW_DEFAULTS,...saved,u};
}
function applyView(){
  const v=readView();
  const root=document.documentElement;
  root.dataset.d=v.u;
  root.dataset.tema='gelap';
  root.style.setProperty('--z',Math.max(90,Math.min(140,+v.z||100))/100);
  const button=$('#btnTampil');
  if(button)button.textContent='Tampilan: '+({computer:'Komputer',hp:'HP',ifp:'IFP / Proyektor'}[v.u]);
}
function initView(){
  const dlg=$('#dlgTampil');
  const v=readView();
  $$('input[name=u]',dlg).forEach(i=>i.checked=i.value===v.u);
  $('#zoom').value=v.z;
  const save=()=>{
    const selected=$('input[name=u]:checked',dlg)?.value||v.u;
    const zoom=+$('#zoom').value||100;
    ls.set('kpa_view',{u:selected,tema:'gelap',z:zoom});
    applyView();
  };
  dlg.addEventListener('change',save);
  $('#btnTampil').onclick=()=>dlg.showModal();
  $('#btnMenu').onclick=()=>$('#side').classList.toggle('open');
  addEventListener('resize',()=>{
    // Mode yang dipilih pengguna tidak berubah ketika ukuran jendela berubah.
    if(readView().u==='hp'&&innerWidth>900) return;
    applyView();
  });
}

// ---------- pemuatan konfigurasi dan materi ----------

function validCourse(data){
  return !!data &&
    typeof data==='object' &&
    Array.isArray(data.pelajaran) &&
    data.pelajaran.length>0;
}

async function loadCourse(id){
  const draft=ls.get('kpa_draf_'+id);

  if(validCourse(draft)){
    console.info(
      `[KELAS PAK ARIF] ${id}: menggunakan draf lokal (${draft.pelajaran.length} pelajaran).`
    );
    return draft;
  }

  if(draft){
    console.warn(
      `[KELAS PAK ARIF] Draf lokal ${id} tidak valid. Menggunakan file server.`
    );
  }

  const url=new URL(`data/${encodeURIComponent(id)}.json`,document.baseURI);
  const response=await fetch(url,{cache:'no-store'});

  if(!response.ok){
    throw new Error(`${id}.json gagal dimuat: HTTP ${response.status}`);
  }

  let data;

  try{
    data=await response.json();
  }catch(error){
    throw new Error(`${id}.json bukan JSON valid: ${error.message}`);
  }

  if(!validCourse(data)){
    throw new Error(
      `${id}.json memiliki struktur tidak valid atau daftar pelajaran kosong.`
    );
  }

  return data;
}

async function loadConfig(){
  const url=new URL('data/config.json',document.baseURI);
  const response=await fetch(url,{cache:'no-store'});

  if(!response.ok){
    throw new Error(`config.json gagal dimuat: HTTP ${response.status}`);
  }

  const config=await response.json();

  if(!Array.isArray(config.bab)||config.bab.length===0){
    throw new Error('Daftar BAB pada config.json tidak valid.');
  }

  // Konfigurasi server menjadi sumber utama daftar BAB.
  // Draf lama tidak boleh menimpa daftar BAB terbaru.
  const draft=ls.get('kpa_draf_config')||{};

  const merged={
    ...config,
    ...draft,
    bab:config.bab
  };

  merged.bab=[
    ...new Set(
      merged.bab
        .map(x=>String(x).trim().toLowerCase())
        .filter(x=>/^bab[1-4]$/.test(x))
    )
  ];

  if(merged.bab.length===0){
    throw new Error('Tidak ditemukan BAB 1 sampai BAB 4 pada konfigurasi.');
  }

  return merged;
}
// ---------- inisialisasi aplikasi ----------

async function boot(){
  initView();
  applyView();
  xpChip();

  try{
    ST.CFG=await loadConfig();
  }catch(error){
    console.error('[KELAS PAK ARIF] Gagal memuat konfigurasi:',error);
    $('#main').innerHTML=`
      <div class="card">
        <h2>Konfigurasi aplikasi gagal dimuat</h2>
        <p>${esc(error.message)}</p>
        <button class="btn" onclick="location.reload()">Muat ulang</button>
      </div>`;
    return;
  }

  document.title=ST.CFG.nama+' - Informatika';
  ST.hook=BE.hook;

  if(supabaseConfigured){
    console.info(
      '[KELAS PAK ARIF] Supabase client berhasil diinisialisasi.',
      !!supabase
    );
  }else{
    console.warn(
      '[KELAS PAK ARIF] Supabase belum dikonfigurasi. Periksa supabase-config.js.'
    );
  }

  try{
    const r=await fetch('data/penelitian.json',{cache:'no-store'});
    ST.RISET=r.ok?await r.json():null;
  }catch{
    ST.RISET=null;
  }

  setCtx({
    esc,md,ls,P,addXP,toast,dl,kirim,
    get CFG(){return ST.CFG;}
  });

  Object.assign(BLK,BLK_X);

  if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
    navigator.serviceWorker.register('sw.js').catch(error=>{
      console.warn('[KELAS PAK ARIF] Service worker gagal:',error);
    });
  }

  const gagal=[];
  const daftarBab=ST.CFG.bab;

  console.info(
    '[KELAS PAK ARIF] Daftar BAB dari konfigurasi server:',
    daftarBab
  );

  // Bersihkan entri BAB lama yang tidak ada dalam konfigurasi aktif.
  for(const key of Object.keys(COURSES)){
    if(/^bab[1-4]$/.test(key)&&!daftarBab.includes(key)){
      delete COURSES[key];
    }
  }

  // Muat BAB secara paralel agar waktu tunggu tidak menumpuk.
  // Kegagalan satu BAB tidak menghentikan BAB lainnya.
  const hasilBab=await Promise.allSettled(daftarBab.map(id=>loadCourse(id)));
  hasilBab.forEach((hasil,index)=>{
    const id=daftarBab[index];
    if(hasil.status==='fulfilled'){
      COURSES[id]=hasil.value;
      console.info(`[KELAS PAK ARIF] ${id} berhasil dimuat: ${hasil.value.pelajaran.length} pelajaran.`);
    }else{
      gagal.push({id,pesan:hasil.reason?.message||'Gagal dimuat'});
      console.error(`[KELAS PAK ARIF] Gagal memuat ${id}:`,hasil.reason);
    }
  });

  const jumlahBerhasil=daftarBab.filter(id=>validCourse(COURSES[id])).length;

  console.info(
    `[KELAS PAK ARIF] Ringkasan pemuatan: ${jumlahBerhasil}/${daftarBab.length} BAB berhasil.`
  );

  if(gagal.length){
    console.error(
      '[KELAS PAK ARIF] Daftar BAB gagal dimuat:',
      gagal
    );
  }

  await initializeStudentSession();
  addEventListener('hashchange',route);
  route();
}

const prog=id=>{
  const c=COURSES[id];
  if(!c)return 0;

  const s=(P().selesai[id]||[]).length;
  return Math.round(s/Math.max(1,c.pelajaran.length)*100);
};

// ---------- router ----------

function route(){
  const [,a,id,b,n]=location.hash.split('/');

  $('#side').classList.remove('open');
  $('#main').oninput=$('#main').onchange=$('#main').onclick=null;
  document.onkeydown=null;

  $('#main').focus({preventScroll:true});
  scrollTo(0,0);

  if(a==='guru')return viewGuru(id);
  if(a==='student-access')return viewStudentAccess();
  // Area belajar hanya boleh dibuka setelah sesi siswa diverifikasi server.
  if(!isStudentAuthenticated()){
    if(location.hash!=='#/student-access')location.hash='#/student-access';
    else viewStudentAccess();
    return;
  }
  if(a==='pemanasan')return viewPemanasan();
  if(a==='riset')return viewRiset();

  if(a==='c'&&COURSES[id]){
    if(b==='l')return viewLesson(id,+n||0);
    if(b==='kuis')return viewKuis(id);
    if(b==='sumatif')return viewSumatif(id);

    if(b==='studio'&&COURSES[id].studio?.aktif){
      return kontrol()
        ? (side(id,'o'),set('<h1>Studio belum dibuka</h1><p class="mut">Studio Co-Creator belum dibuka untuk kelasmu pada periode ini.</p>'))
        : viewStudio(id,side);
    }

    if(b==='ujian')return viewUjian(id);

    return viewCourse(id);
  }

  viewHome();
}

function side(id,active){
  const c=COURSES[id];
  const sel=P().selesai[id]||[];

  $('#side').innerHTML=
    `<a href="#/">Beranda</a>
    <div class="sec">${esc(c.nomor)}</div>
    <a href="#/c/${id}" class="${active==='o'?'on':''}">Ringkasan</a>`+
    c.pelajaran.map((l,i)=>
      `<a href="#/c/${id}/l/${i}" class="${active==='l'+i?'on':''} ${sel.includes(i)?'done':''}">${esc(l.judul)}</a>`
    ).join('')+
    `${c.studio?.aktif&&!kontrol()
      ? `<div class="sec">Berkarya bersama AI</div>
         <a href="#/c/${id}/studio" class="${active==='st'?'on':''}">Studio Co-Creator AI</a>`
      : ''
    }
    <div class="sec">Uji kemampuan</div>
    <a href="#/c/${id}/kuis" class="${active==='k'?'on':''}">Kuis berlevel</a>
    <a href="#/c/${id}/sumatif" class="${active==='s'?'on':''}">Latihan sumatif akhir</a>
    <a href="#/c/${id}/ujian" class="${active==='u'?'on':''}">Ujian aman (CBT)</a>`;
}

const set=h=>{
  $('#main').innerHTML=h;
};

// ---------- beranda ----------

function viewHome(){
  $('#side').innerHTML='';

  const p=P();
  const CFG=ST.CFG;

  const babTersedia=CFG.bab.filter(id=>validCourse(COURSES[id]));

  set(`
    <section class="hero">
      <div>
        <h1>Belajar Informatika dengan caramu sendiri</h1>
        <p class="mut">
          ${esc(CFG.guru)} · ${esc(CFG.sekolah)}.
          Masuk menggunakan identitas kelas untuk melihat perjalanan belajarmu.
          Pilih gaya belajar dan level, lalu pelajari BAB 1–4.
        </p>
      </div>
      <img src="assets/img/logo.jpg"
           alt="Logo ${esc(CFG.nama)}"
           width="1000"
           height="747">
    </section>

    <section class="card">
      <h2>Profil belajarku</h2>

      <div class="grid">
        <div>
          <label class="f" for="pn">Nama</label>
          <input type="text" id="pn" value="${esc(p.nama)}" autocomplete="name" readonly aria-readonly="true">
        </div>

        <div>
          <label class="f" for="pk">Kelas / no. absen</label>
          <input type="text" id="pk" value="${esc(p.kelas)}" readonly aria-readonly="true">
        </div>

        ${CFG.penelitian?.aktif
          ? `<div>
              <label class="f" for="pc">Kode peserta (dari guru)</label>
              <input type="text" id="pc" value="${esc(p.kode||'')}" autocomplete="off">
            </div>`
          : ''
        }
      </div>

      <label class="f">Gaya belajar utamaku</label>
      <div class="pick">
        ${Object.entries(GAYA).map(([k,v])=>
          `<label>
            <input type="radio" name="g" value="${k}" ${p.gaya===k?'checked':''}>
            ${v}
          </label>`
        ).join('')}
      </div>

      <label class="f">Levelku saat ini</label>
      <div class="pick">
        ${Object.entries(LEVEL).map(([k,v])=>
          `<label>
            <input type="radio" name="l" value="${k}" ${p.level==k?'checked':''}>
            ${v}
          </label>`
        ).join('')}
      </div>

      <p class="mut">Identitas dikelola guru. Preferensi belajar dapat disesuaikan.</p>

      ${p.badge.length
        ? `<p><strong>Lencana:</strong> ${p.badge.map(esc).join(', ')}</p>`
        : ''
      }
    </section>

    <div id="gamificationSummary" aria-live="polite">
      <section class="card"><h2>Perjalanan pencapaian</h2><p class="mut">Memuat XP dan lencana dari server...</p></section>
    </div>

    ${CFG.penelitian?.aktif
      ? `<a class="card bab" style="--c:var(--warn)" href="#/riset">
          <h3>Tes penelitian</h3>
          <p class="mut">Tes pemahaman konsep untuk penelitian pembelajaran. Gunakan kode peserta dari gurumu.</p>
        </a>`
      : ''
    }

    <a class="card bab" style="--c:var(--ok)" href="#/pemanasan">
      <h3>Pemanasan 5 menit</h3>
      <p class="mut">
        Ulangan singkat terjadwal lintas bab agar ingatan bertahan.
        ${jatuhTempo()?`<strong>${jatuhTempo()} soal siap diulang.</strong>`:'Mulai hari ini.'}
      </p>
    </a>

    <h2>Pilih bab</h2>

    <div class="grid">
      ${babTersedia.map(id=>{
        const c=COURSES[id];

        return `
          <a class="card bab"
             style="--c:${esc(c.warna||'#00C2FF')}"
             href="#/c/${id}">
            <h3>${esc(c.nomor)}: ${esc(c.judul)}</h3>
            <p class="mut">${esc(c.ringkas)}</p>
            <div class="bar"><i style="width:${prog(id)}%"></i></div>
            <small>${prog(id)}% selesai</small>
          </a>`;
      }).join('')}
    </div>

    ${babTersedia.length<CFG.bab.length
      ? `<div class="card">
          <h3>Beberapa materi belum termuat</h3>
          <p class="mut">
            ${babTersedia.length} dari ${CFG.bab.length} BAB berhasil dimuat.
            Silakan muat ulang halaman atau hubungi guru.
          </p>
        </div>`
      : ''
    }
  `);

  refreshGamification();

  const sv=()=>{
    const q=P();

    // Nama dan kelas berasal dari identitas terverifikasi; tidak dapat diedit dari profil.

    if($('#pc'))q.kode=$('#pc').value.trim().toUpperCase();

    q.kelompok=kelompokDari(q.kelas);
    q.gaya=$('input[name=g]:checked').value;
    q.level=+$('input[name=l]:checked').value;

    saveP(q);
  };

  $('#main').oninput=sv;
  $('#main').onchange=sv;
}

// ---------- bab ----------

function viewCourse(id){
  const c=COURSES[id];
  side(id,'o');

  set(`
    <h1>${esc(c.nomor)}: ${esc(c.judul)}</h1>
    <p class="prose mut">${esc(c.ringkas)}</p>

    <div class="card">
      <h2>Tujuan pembelajaran</h2>
      <ul>${(c.tujuan||[]).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    </div>

    <div class="grid">
      ${c.pelajaran.map((l,i)=>
        `<a class="card bab" style="--c:${esc(c.warna||'#00C2FF')}" href="#/c/${id}/l/${i}">
          <h3>${esc(l.judul)}</h3>
          <p class="mut">${esc(l.tujuan||'')}</p>
          <div class="bar"><i style="width:${(P().selesai[id]||[]).includes(i)?100:0}%"></i></div>
        </a>`
      ).join('')}
    </div>
  `);
}
// ---------- pelajaran (diferensiasi) ----------

const BLK={
  teks:b=>`
    <section class="blk card">
      <h3>${esc(b.judul)}</h3>
      <div class="prose">${md(b.isi)}</div>
      <button class="btn ghost sm" data-baca="${esc(b.isi)}">Dengarkan</button>
    </section>`,

  callout:b=>`
    <section class="blk card callout">
      <h3>${esc(b.judul)}</h3>
      <div class="prose">${md(b.isi)}</div>
    </section>`,

  video:b=>`
    <section class="blk">
      <h3>${esc(b.judul)}</h3>
      <div class="video">
        ${b.yt
          ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.yt)}" title="${esc(b.judul)}" allowfullscreen loading="lazy"></iframe>`
          : '<span class="mut">Video belum ditambahkan guru.</span>'
        }
      </div>
    </section>`,

  urut:b=>`
    <section class="blk card urut" data-s="${esc(JSON.stringify(b.langkah))}">
      <h3>${esc(b.judul)}</h3>
      <p class="mut">Ketuk langkah sesuai urutan yang benar.</p>
      <div class="opts pool"></div>
      <ol class="steps ans"></ol>
      <div class="msg" hidden></div>
      <button class="btn sm chk">Periksa</button>
      <button class="btn ghost sm rst">Ulangi</button>
    </section>`
};

function viewLesson(id,n){
  const c=COURSES[id];
  const l=c.pelajaran[n];

  if(!l)return viewCourse(id);

  side(id,'l'+n);

  const p=P();

  const blok=(l.blok||[])
    .map((b,i)=>({
      b,i,
      w:(b.gaya||[]).includes(p.gaya)?0:1
    }))
    .filter(x=>
      !x.b.level||
      !x.b.level.length||
      x.b.level.includes(+p.level)
    )
    .sort((x,y)=>x.w-y.w||x.i-y.i);

  set(`
    <p class="mut">
      ${esc(c.nomor)} · gaya: ${GAYA[p.gaya].split(' ')[0]}
      · level: ${LEVEL[p.level].split(' ')[0]} (ubah di Beranda)
    </p>

    <h1>${esc(l.judul)}</h1>

    ${blok.map(x=>
      (BLK[x.b.t]||(()=>''))(x.b,`${id}.${n}.${x.i}`)
    ).join('')}

    <div class="nav2">
      ${n>0
        ? `<a class="btn ghost" href="#/c/${id}/l/${n-1}">Sebelumnya</a>`
        : '<span></span>'
      }

      <button class="btn ok" id="fin">Tandai selesai (+20 XP)</button>

      ${n<c.pelajaran.length-1
        ? `<a class="btn" href="#/c/${id}/l/${n+1}">Berikutnya</a>`
        : `<a class="btn" href="#/c/${id}/kuis">Ke kuis</a>`
      }
    </div>
  `);

  $$('[data-baca]').forEach(b=>{
    b.onclick=()=>{
      speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(
        b.dataset.baca.replace(/\*\*/g,'')
      );
      u.lang='id-ID';
      speechSynthesis.speak(u);
    };
  });

  $$('.urut').forEach(initUrut);
  initBlocks($('#main'));

  $('#fin').onclick=()=>{
    const q=P();

    q.selesai[id]=q.selesai[id]||[];

    if(!q.selesai[id].includes(n)){
      q.selesai[id].push(n);
      q.xp+=20;

      if(
        q.selesai[id].length===c.pelajaran.length&&
        !q.badge.includes('Tuntas '+c.nomor)
      ){
        q.badge.push('Tuntas '+c.nomor);
      }
    }

    saveP(q);
    toast('Tersimpan');
    side(id,'l'+n);
  };

  document.onkeydown=e=>{
    if(
      document.documentElement.dataset.d!=='ifp'||
      /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
    )return;

    if(e.key==='ArrowRight'&&n<c.pelajaran.length-1){
      location.hash=`#/c/${id}/l/${n+1}`;
    }

    if(e.key==='ArrowLeft'&&n>0){
      location.hash=`#/c/${id}/l/${n-1}`;
    }
  };
}

function initUrut(el){
  const real=JSON.parse(el.dataset.s);
  let pool=shuffle(real.map((t,i)=>({t,i})));
  let ans=[];

  const draw=()=>{
    $('.pool',el).innerHTML=pool.map(x=>
      `<button class="opt" data-i="${x.i}">${esc(x.t)}</button>`
    ).join('');

    $('.ans',el).innerHTML=ans.map(x=>
      `<li>${esc(x.t)}</li>`
    ).join('');
  };

  el.onclick=e=>{
    const b=e.target.closest('.opt');
    if(!b)return;

    const x=pool.find(o=>o.i===+b.dataset.i);
    pool=pool.filter(o=>o!==x);
    ans.push(x);
    draw();
  };

  $('.rst',el).onclick=()=>{
    pool=shuffle(real.map((t,i)=>({t,i})));
    ans=[];
    $('.msg',el).hidden=true;
    draw();
  };

  $('.chk',el).onclick=()=>{
    const m=$('.msg',el);
    const ok=ans.length===real.length&&ans.every((x,k)=>x.i===k);

    m.hidden=false;
    m.className='msg '+(ok?'ok':'no');
    m.textContent=ok
      ? 'Urutan benar. Bagus!'
      : 'Belum tepat. Coba ulangi dan pikirkan langkah mana yang harus lebih dulu.';

    if(ok)addXP(10);
  };

  draw();
}

// ---------- kuis berlevel ----------

function viewKuis(id){
  const c=COURSES[id];
  side(id,'k');

  const bank=c.soal||[];
  const LV=[...new Set(bank.map(s=>s.lv||1))].sort();

  if(!bank.length){
    return set('<h1>Kuis berlevel</h1><p class="mut">Guru belum menambahkan soal.</p>');
  }

  let S;

  const draw=lv=>
    shuffle(
      bank.map((s,k)=>({s,k})).filter(x=>(x.s.lv||1)===lv)
    ).slice(0,3).map(x=>Q.prep(x.s,x.k));

  const head=()=>`
    <div class="stat">
      <span>Level ${S.li+1} dari ${LV.length}</span>
      <span class="heart">${'♥'.repeat(S.hearts)||'habis'}</span>
      <span>+${S.xp} XP</span>
    </div>`;

  const start=()=>{
    S={li:0,hearts:3,xp:0,i:0,ok:0,miss:{}};
    S.q=draw(LV[0]);
    ask();
  };

  function ask(){
    const q=S.q[S.i];

    set(`
      <h1>Kuis berlevel</h1>
      ${head()}
      <div class="card">
        <p><strong>Soal ${S.i+1} dari ${S.q.length}</strong> · ${Q.TIPE[q.t]}</p>
        <div id="qa"></div>
      </div>
    `);

    Q.runItem($('#qa'),q,{
      n:'k',
      onDone:(fin)=>{
        S.xp+=Math.round(10*(S.li+1)*fin);

        if(fin>=.6){
          S.ok++;
        }else{
          S.hearts--;

          if(q.p!==undefined){
            S.miss[q.p]=(S.miss[q.p]||0)+1;
          }
        }

        next();
      }
    });
  }

  function next(){
    S.i++;

    if(S.hearts<=0)return end(false);
    if(S.i<S.q.length)return ask();

    if(S.ok>=2){
      addXP(S.xp);
      S.xp=0;

      if(S.li>=LV.length-1){
        addXP(50,'Master '+c.nomor);
        return end(true);
      }

      S.li++;
      S.q=draw(LV[S.li]);
      S.i=0;
      S.ok=0;

      toast('Naik ke level '+(S.li+1));
      ask();
    }else{
      S.q=draw(LV[S.li]);
      S.i=0;
      S.ok=0;

      toast('Ulangi level ini');
      ask();
    }
  }

  function end(win){
    addXP(S.xp);

    set(`
      <h1>${win?'Semua level selesai':'Nyawa habis'}</h1>

      <div class="card">
        <p>
          ${win
            ? 'Kamu menyelesaikan semua level dan mendapat lencana Master.'
            : 'Tidak apa-apa. Baca ulang materi lalu coba lagi.'
          }
        </p>

        <button class="btn" id="ag">Main lagi</button>
        <a class="btn ghost" href="#/c/${id}/l/0">Buka materi</a>
      </div>

      ${remed(id,S.miss)}
    `);

    $('#ag').onclick=start;
  }

  set(`
    <h1>Kuis berlevel</h1>
    <div class="card">
      <p class="prose">
        Mulai dari level 1. Skor minimal 2 dari 3 soal untuk naik level.
        Kamu punya 3 nyawa. Jika jawabanmu belum tepat, kamu mendapat
        petunjuk bertingkat dan boleh mencoba lagi sebelum kunci ditampilkan.
      </p>
      <button class="btn" id="go">Mulai</button>
    </div>
  `);

  $('#go').onclick=start;
}

// ---------- sumatif: latihan & ujian aman ----------

function viewSumatif(id){
  const c=COURSES[id];
  side(id,'s');

  const n=(c.sumatif||[]).length;
  const p=P();

  set(`
    <h1>Latihan sumatif akhir</h1>

    <div class="card prose">
      <p>
        ${n} soal campuran sesuai ${esc(c.nomor)}.
        Kerjakan dengan tenang; tidak ada batas waktu.
        Setelah selesai kamu melihat skor, kunci jawaban, pembahasan,
        dan pelajaran yang perlu diulang. Tidak perlu kode ujian.
      </p>

      ${n
        ? '<button class="btn" id="go">Mulai latihan</button>'
        : '<p class="mut">Guru belum menambahkan soal sumatif.</p>'
      }
    </div>
  `);

  if(n){
    $('#go').onclick=()=>runSet(id,{
      aman:false,
      nama:p.nama||'Latihan',
      kelas:p.kelas||'-'
    });
  }
}

function viewUjian(id){
  const c=COURSES[id];
  side(id,'u');

  const p=P();
  const u=c.ujian||{token:'',menit:60};
  const n=(c.sumatif||[]).length;

  set(`
    <h1>Ujian aman</h1>

    <div class="card prose">
      <p>
        ${n} soal sumatif, diacak, tanpa kunci jawaban.
        Layar penuh akan dibuka. Berpindah tab atau keluar layar penuh dicatat,
        dan pada pelanggaran ketiga ujian dikumpulkan otomatis.
        Waktu: ${u.menit} menit.
      </p>

      <label class="f" for="en">Nama lengkap</label>
      <input type="text" id="en" value="${esc(p.nama)}">

      <label class="f" for="ek">Kelas / no. absen</label>
      <input type="text" id="ek" value="${esc(p.kelas)}">

      <label class="f" for="et">Kode ujian dari guru</label>
      <input type="text" id="et" autocomplete="off">

      <p id="er" class="msg no" hidden></p>

      <button class="btn" id="go" ${n?'':'disabled'}>Mulai ujian</button>
    </div>
  `);

  $('#go').onclick=()=>{
    const nm=$('#en').value.trim();
    const k=$('#ek').value.trim();
    const t=$('#et').value.trim();
    const er=$('#er');

    const bad=
      !nm||!k
        ? 'Isi nama dan kelas.'
        : t.toLowerCase()!==String(u.token).toLowerCase()
          ? 'Kode ujian salah.'
          : '';

    if(bad){
      er.hidden=false;
      er.textContent=bad;
      return;
    }

    if(ls.get('kpa_hasil',[]).some(h=>
      h.bab===id&&
      h.mode==='ujian'&&
      h.nama.toLowerCase()===nm.toLowerCase()&&
      h.kelas===k
    )){
      er.hidden=false;
      er.textContent='Ujian ini sudah kamu kerjakan di perangkat ini. Minta guru untuk membukanya.';
      return;
    }

    runSet(id,{
      aman:true,
      nama:nm,
      kelas:k,
      menit:u.menit||60
    });
  };
}

// ---------- mesin pengerjaan soal ----------

function runSet(id,o){
  const c=COURSES[id]||{};

  const T=shuffle(
    (o.soal||c.sumatif||[]).map((s,k)=>({s,k}))
  ).map(x=>Q.prep(x.s,x.k));

  if(!T.length){
    set(`
      <h1>Evaluasi belum tersedia</h1>
      <p class="mut">Guru belum menambahkan soal untuk evaluasi ini.</p>
    `);
    return;
  }

  let i=0,viol=0,left=(o.menit||0)*60,done=false,timer;

  const timed=!!o.aman||o.batasWaktu===true;
  const t0=Date.now();
  const root=document.documentElement;

  const block=e=>{
    if(!done)e.preventDefault();
  };

  const keyb=e=>{
    if(!done&&(
      ((e.ctrlKey||e.metaKey)&&/[cvxpsu]/i.test(e.key))||
      e.key==='F12'||
      e.key==='PrintScreen'
    )){
      e.preventDefault();
    }
  };

  const flag=why=>{
    if(done)return;

    viol++;
    toast(`Pelanggaran ${viol}/3: ${why}`);

    if(viol>=3)finish();
  };

  const onVis=()=>document.hidden&&flag('meninggalkan tab');
  const onFs=()=>!document.fullscreenElement&&flag('keluar layar penuh');
  const onBlur=()=>flag('jendela tidak aktif');

  const evs=['copy','cut','paste','contextmenu','dragstart'];

  if(o.aman){
    try{
      root.requestFullscreen?.();
    }catch{}

    evs.forEach(e=>document.addEventListener(e,block));
    document.addEventListener('keydown',keyb);
    document.addEventListener('visibilitychange',onVis);
    document.addEventListener('fullscreenchange',onFs);
    addEventListener('blur',onBlur);
  }

  const warn=e=>{
    if(!done){
      e.preventDefault();
      e.returnValue='';
    }
  };

  addEventListener('beforeunload',warn);

  const bye=()=>{
    evs.forEach(e=>document.removeEventListener(e,block));
    document.removeEventListener('keydown',keyb);
    document.removeEventListener('visibilitychange',onVis);
    document.removeEventListener('fullscreenchange',onFs);
    removeEventListener('blur',onBlur);
    removeEventListener('beforeunload',warn);
    clearInterval(timer);

    if(document.fullscreenElement){
      document.exitFullscreen?.();
    }
  };

  const tick=()=>{
    const t=$('#tm');

    if(t){
      t.textContent=timed
        ? `Sisa ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`
        : 'Tanpa batas waktu';
    }
  };

  function draw(){
    const q=T[i];

    set(`
      <div class="${o.aman?'exam':''}">
        <div class="stat">
          <span>Soal ${i+1}/${T.length} · ${Q.TIPE[q.t]}</span>
          <span id="tm"></span>
          ${o.aman?`<span>Pelanggaran: ${viol}/3</span>`:''}
        </div>

        <div class="card" id="qa">${Q.html(q,'e'+i)}</div>

        <div class="qgrid">
          ${T.map((x,k)=>
            `<button data-g="${k}" class="${Q.answered(x)?'a':''} ${k===i?'cur':''}" aria-label="Soal ${k+1}">${k+1}</button>`
          ).join('')}
        </div>

        <div class="nav2">
          <button class="btn ghost" id="pv" ${i?'':'disabled'}>Sebelumnya</button>
          <button class="btn bad" id="sb">Kumpulkan</button>
          <button class="btn" id="nx" ${i<T.length-1?'':'disabled'}>Berikutnya</button>
        </div>
      </div>
    `);

    tick();

    Q.bind($('#qa'),q,()=>{
      $(`[data-g="${i}"]`).classList.toggle('a',Q.answered(q));
    });

    $$('[data-g]').forEach(b=>{
      b.onclick=()=>{
        i=+b.dataset.g;
        draw();
      };
    });

    $('#pv').onclick=()=>{
      i--;
      draw();
    };

    $('#nx').onclick=()=>{
      i++;
      draw();
    };

    $('#sb').onclick=()=>{
      const miss=T.filter(x=>!Q.answered(x)).length;

      if(confirm(
        miss
          ? `${miss} soal belum dijawab. Kumpulkan sekarang?`
          : 'Kumpulkan jawaban?'
      )){
        finish();
      }
    };
  }

  if(timed&&left>0){
    timer=setInterval(()=>{
      left--;
      tick();

      if(left<=0)finish();
    },1000);
  }

  async function finish(){
    if(done)return;

    done=true;
    bye();

    const sc=T.map(Q.score);
    const sum=sc.reduce((a,b)=>a+b,0);
    let skor=Math.round(sum/T.length*100);
    const miss={};

    T.forEach((q,k)=>{
      if(sc[k]<.6&&q.p!==undefined){
        miss[q.p]=(miss[q.p]||0)+1;
      }
    });

    const assessmentMode=!o.mode?(o.aman?'ujian':'sumatif-latihan'):null;
    const clientAttemptId=assessmentMode&&crypto.randomUUID?crypto.randomUUID():null;
    const answersForServer=T.map(q=>{
      let answer=q.a;
      if(q.t==='pg') answer=q.a===null?null:(q.o[q.a]?.idx??null);
      else if(q.t==='pgk') answer=q.a.map(index=>q.o[index]?.idx).filter(Number.isInteger);
      return {question_index:q.k,answer};
    }).sort((a,b)=>a.question_index-b.question_index);

    const h={
      waktu:new Date().toISOString(),
      nama:o.nama,
      kelas:o.kelas,
      bab:id,
      mode:o.mode||(o.aman?'ujian':'sumatif-latihan'),
      kode:o.kode,
      form:o.form,
      kelompok:o.kelompok,
      skor,
      benar:Math.round(sum*10)/10,
      total:T.length,
      pelanggaran:viol,
      menit:Math.round((Date.now()-t0)/60000),
      detail:T.map((q,k)=>({k:q.k,s:Math.round(sc[k]*100)/100})),
      esai:T.filter(q=>q.t==='esai'&&q.a.trim()).map(q=>({q:q.q,a:q.a})),
      sync_status:assessmentMode?'pending':'local',
      ...(assessmentMode?{client_attempt_id:clientAttemptId}:{})
    };

    let serverAttempt=null;
    let syncError='';
    const assessmentPayload=assessmentMode?{
      chapter_id:id,
      assessment_type:assessmentMode,
      client_attempt_id:clientAttemptId,
      answers:answersForServer,
      duration_seconds:Math.max(0,Math.round((Date.now()-t0)/1000)),
      violation_count:viol
    }:null;
    const sendAssessment=async()=>{
      if(!clientAttemptId) throw new Error('Browser tidak mendukung pembuatan ID percobaan yang aman.');
      const response=await fetch('/api/student-assessment',{
        method:'POST',
        credentials:'same-origin',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(assessmentPayload)
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok||!result.attempt) throw new Error(result.error||`HTTP ${response.status}`);
      return result.attempt;
    };
    const applyServerAttempt=attempt=>{
      serverAttempt=attempt;
      h.client_attempt_id=clientAttemptId;
      h.server_attempt_id=attempt.id;
      h.score_status=attempt.score_status;
      h.essay_pending=!!attempt.essay_pending;
      h.objective_score=Number(attempt.objective_score||0);
      h.provisional_score=Number(attempt.provisional_score||0);
      h.skor=h.score_status==='final'?h.objective_score:h.provisional_score;
      h.benar=Number(attempt.correct_points||0);
      h.sync_status='synced';
      delete h.sync_error;
      skor=h.skor;
    };
    if(assessmentMode){
      try{
        applyServerAttempt(await sendAssessment());
        await refreshGamification();
      }catch(error){
        syncError=error.message||'Hasil belum berhasil disimpan.';
        h.sync_status='pending';
        h.sync_error=syncError;
      }
    }

    const all=ls.get('kpa_hasil',[]);
    all.push(h);
    ls.set('kpa_hasil',all);

    if(!assessmentMode&&(o.aman||ST.CFG.kirimLatihan)){
      kirim(h);
    }

    // XP untuk asesmen diberikan pada tahap Gamification setelah aturan server tervalidasi.

    const rev=o.aman
      ? ''
      : `<h2>Pembahasan</h2>`+
        T.map((q,k)=>`
          <div class="card">
            <p>
              <strong>${k+1}. ${Q.TIPE[q.t]}</strong> ·
              <span class="${sc[k]>=.99?'ok':sc[k]>=.6?'warn':'bad'}t">
                ${sc[k]>=.99?'Benar':sc[k]>=.6?'Sebagian benar':'Kurang tepat'}
              </span>
            </p>
            <p>${esc(q.q)}</p>
            <div class="msg">${Q.kunci(q)} ${esc(q.jelas||'')}</div>
          </div>
        `).join('');

    set(`
      <h1>${o.aman?'Ujian dikumpulkan':'Latihan selesai'}</h1>

      <div class="card">
        <h2>${o.mode?'Terima kasih, tes sudah dikumpulkan':'Skor: '+skor}</h2>

        <p>
          ${
            String(o.mode||'').startsWith('riset-')&&
            !ST.CFG.penelitian?.tampilSkor
              ? 'Jawabanmu sudah tercatat.'
              : `Nilai ${h.benar} dari ${T.length} poin.`
          }
          <span id="assessmentSyncStatus">${assessmentMode&&serverAttempt?(serverAttempt.score_status==='provisional'?'Hasil tersimpan; nilai masih sementara karena jawaban esai menunggu pemeriksaan guru.':'Hasil tersimpan dan tervalidasi di server.'):''}${assessmentMode&&syncError?`Hasil belum tersimpan ke server (${esc(syncError)}). Silakan coba kirim ulang.`:''}</span>

          ${
            o.aman&&!o.mode
              ? ` Pelanggaran tercatat: ${viol}. Esai dinilai sementara dari kata kunci dan akan diperiksa guru.`
              : ''
          }
        </p>

        ${assessmentMode&&syncError?'<button class="btn" id="retryAssessment" type="button">Coba kirim hasil lagi</button>':''}
        <a class="btn" href="${COURSES[id]?'#/c/'+id:'#/'}">
          ${COURSES[id]?'Kembali ke bab':'Ke beranda'}
        </a>
      </div>

      ${COURSES[id]?remed(id,miss):''}
      ${rev}
    `);

    const retry=$('#retryAssessment');
    if(retry){
      retry.onclick=async()=>{
        retry.disabled=true;
        retry.textContent='Mengirim...';
        try{
          applyServerAttempt(await sendAssessment());
          await refreshGamification();
          const records=ls.get('kpa_hasil',[]);
          const record=records.find(x=>x.client_attempt_id===clientAttemptId);
          if(record){Object.assign(record,h);ls.set('kpa_hasil',records)}
          retry.remove();
          const status=$('#assessmentSyncStatus');
          if(status)status.textContent=serverAttempt.score_status==='provisional'?'Hasil tersimpan; nilai masih sementara karena jawaban esai menunggu pemeriksaan guru.':'Hasil tersimpan dan tervalidasi di server.';
          toast('Hasil asesmen berhasil disimpan.');
        }catch(error){
          retry.disabled=false;
          retry.textContent='Coba kirim hasil lagi';
          toast(error.message||'Pengiriman belum berhasil.');
        }
      };
    }
  }

  draw();
}

// ---------- tes penelitian ----------

function viewRiset(){
  $('#side').innerHTML='';

  const R=ST.CFG.penelitian||{};
  const p=P();
  const F=ST.RISET;

  if(!R.aktif||!F){
    return set('<h1>Tes penelitian</h1><p class="mut">Tes belum dibuka oleh guru.</p>');
  }

  const aktif=(R.formAktif||['A']).filter(x=>F[x]);

  set(`
    <h1>Tes pemahaman konsep</h1>

    <div class="card prose">
      <p>
        Tes ini untuk penelitian pembelajaran dan tidak memengaruhi nilai rapor.
        Kerjakan sendiri tanpa AI, tanpa bertanya, dan tanpa membuka catatan.
        Waktu ${R.menit||35} menit.
        Layar penuh akan dibuka dan perpindahan tab dicatat.
      </p>

      <label class="f" for="rk">Kode peserta (dari guru)</label>
      <input type="text" id="rk" value="${esc(p.kode||'')}" autocomplete="off">

      <label class="f" for="rl">Kelas</label>
      <input type="text" id="rl" value="${esc(p.kelas||'')}">

      <label class="f" for="rf">Tes</label>
      <select id="rf">
        ${aktif.map(x=>
          `<option value="${x}">${esc(F.peran?.[x]||x)} (Form ${x})</option>`
        ).join('')}
      </select>

      <p id="re" class="msg no" hidden></p>
      <button class="btn" id="rg">Mulai tes</button>
    </div>
  `);

  $('#rg').onclick=()=>{
    const kode=$('#rk').value.trim().toUpperCase();
    const kelas=$('#rl').value.trim();
    const f=$('#rf').value;
    const er=$('#re');

    const bad=
      !/^[A-Z0-9-]{3,12}$/.test(kode)
        ? 'Kode peserta 3 sampai 12 karakter (huruf atau angka).'
        : !kelas
          ? 'Isi kelas.'
          : '';

    if(bad){
      er.hidden=false;
      er.textContent=bad;
      return;
    }

    if(ls.get('kpa_hasil',[]).some(h=>
      h.mode==='riset-'+f&&h.kode===kode
    )){
      er.hidden=false;
      er.textContent='Kode ini sudah mengerjakan tes tersebut di perangkat ini.';
      return;
    }

    const q=P();
    q.kode=kode;
    q.kelas=kelas;
    q.kelompok=kelompokDari(kelas);
    saveP(q);

    runSet('riset',{
      aman:true,
      nama:'Peserta '+kode,
      kelas,
      kode,
      kelompok:q.kelompok,
      form:f,
      mode:'riset-'+f,
      menit:R.menit||35,
      soal:F[f]
    });
  };
}

// ---------- jalankan aplikasi ----------

boot();
