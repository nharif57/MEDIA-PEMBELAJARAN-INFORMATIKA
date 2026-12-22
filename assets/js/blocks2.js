// Blok tambahan: tautan (ke Studio/halaman lain) dan dataset (Dataset Kelas Hidup)
import {simpan,ambilKelas,aktif} from './backend.js';
let X;export const bindCtx=c=>X=c;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const COL=['#00C2FF','#0A84FF','#ec4899','#10b981','#f59e0b','#a78bfa'];
export const BLK_Y={
  tautan:b=>`<section class="blk card callout"><h3>${X.esc(b.judul)}</h3><div class="prose">${X.md(b.teks||'')}</div><a class="btn" href="${X.esc(b.href||'#/')}">${X.esc(b.label||'Buka')}</a></section>`,
  dataset:(b,k)=>`<section class="blk card" data-blk="dataset" data-key="${X.esc(k||'')}" data-cfg="${X.esc(JSON.stringify(b))}"><h3>${X.esc(b.judul)}</h3><p class="mut">${X.esc(b.petunjuk||'Masukkan data hasil pengamatanmu. Data seluruh kelas digabung otomatis jika guru sudah menghubungkan backend.')}</p><label class="f">Kode kelas</label><input type="text" data-kode placeholder="mis. SMP57-9C-SAMPAH" autocomplete="off"><div class="grid ds-form"></div><div class="row"><button class="btn sm" data-add>Tambah data</button><button class="btn ghost sm" data-load>Muat data kelas</button><button class="btn ghost sm" data-csv>Unduh CSV</button><select data-type aria-label="Jenis diagram"><option value="bar">Batang</option><option value="pie">Lingkaran</option></select></div><div class="msg" hidden></div><div class="chart" role="img" aria-label="Diagram data kelas"></div><div style="overflow:auto"><table class="ds-tab"></table></div></section>`
};
export const INIT_Y={dataset(el,b){
  const K=b.kolom||[],key='kpa_ds_'+el.dataset.key;let mine=X.ls.get(key,[]),kelas=[],type='bar';const kodeEl=$('[data-kode]',el);kodeEl.value=X.ls.get('kpa_kodekelas',b.kode||'');
  $('.ds-form',el).innerHTML=K.map((c,i)=>`<div><label class="f">${X.esc(c.label)}</label><input type="${c.tipe==='num'?'number':'text'}" data-c="${i}" ${c.tipe==='num'?'step="any"':''}></div>`).join('');
  const msg=(t,ok)=>{const m=$('.msg',el);m.hidden=false;m.className='msg '+(ok?'ok':'no');m.textContent=t};
  const rows=()=>kelas.length?kelas:mine;
  const draw=()=>{const R=rows(),cat=K.findIndex(c=>c.tipe!=='num'),val=K.findIndex(c=>c.tipe==='num'),agg={};R.forEach(r=>{const a=r[cat]??'?';agg[a]=(agg[a]||0)+(+r[val]||0)});const d=Object.entries(agg),mx=Math.max(...d.map(x=>x[1]),1),tot=d.reduce((a,x)=>a+x[1],0)||1,n=d.length||1;let s='';
    if(type==='bar'){const bw=340/n;s=d.map(([k,v],i)=>{const h=v/mx*150;return `<rect x="${40+i*bw+bw*.15}" y="${180-h}" width="${bw*.7}" height="${h}" fill="${COL[i%6]}"/><text x="${40+i*bw+bw/2}" y="${175-h}" text-anchor="middle" font-size="12" fill="currentColor">${Math.round(v*10)/10}</text><text x="${40+i*bw+bw/2}" y="198" text-anchor="middle" font-size="11" fill="currentColor">${X.esc(String(k).slice(0,10))}</text>`}).join('')+'<line x1="40" y1="180" x2="390" y2="180" stroke="currentColor" opacity=".4"/>'}
    else{let a0=-Math.PI/2;s=d.map(([k,v],i)=>{const a1=a0+v/tot*2*Math.PI,big=a1-a0>Math.PI?1:0,p=v/tot>=.9999?`<circle cx="110" cy="105" r="85" fill="${COL[i%6]}"/>`:`<path d="M110 105 L${110+85*Math.cos(a0)} ${105+85*Math.sin(a0)} A85 85 0 ${big} 1 ${110+85*Math.cos(a1)} ${105+85*Math.sin(a1)}Z" fill="${COL[i%6]}"/>`;a0=a1;return p+`<rect x="230" y="${20+i*22}" width="12" height="12" fill="${COL[i%6]}"/><text x="248" y="${31+i*22}" font-size="12" fill="currentColor">${X.esc(String(k).slice(0,14))}: ${Math.round(v*10)/10} (${Math.round(v/tot*100)}%)</text>`}).join('')}
    $('.chart',el).innerHTML=R.length?`<svg viewBox="0 0 400 210" width="100%">${s}</svg>`:'<p class="mut">Belum ada data.</p>';
    $('.ds-tab',el).innerHTML=`<tr>${K.map(c=>`<th>${X.esc(c.label)}</th>`).join('')}</tr>`+R.slice(-30).map(r=>`<tr>${K.map((c,i)=>`<td>${X.esc(r[i])}</td>`).join('')}</tr>`).join('')};
  $('[data-add]',el).onclick=()=>{const row=K.map((c,i)=>{const v=$(`[data-c="${i}"]`,el).value.trim();return c.tipe==='num'?(v===''?NaN:+v):v});if(row.some(v=>v===''||Number.isNaN(v)))return msg('Lengkapi semua kolom dengan benar.');
    mine.push(row);X.ls.set(key,mine);const kode=kodeEl.value.trim();X.ls.set('kpa_kodekelas',kode);$$('[data-c]',el).forEach(i=>i.value='');
    if(kode&&aktif())simpan('dataset',{row,judul:b.judul},kode).then(()=>msg('Data tersimpan dan dikirim ke kelas.',1));else msg(aktif()?'Tersimpan di perangkat ini. Isi kode kelas agar masuk ke data kelas.':'Tersimpan di perangkat ini. Guru belum menghubungkan backend.',1);draw()};
  $('[data-load]',el).onclick=async()=>{const kode=kodeEl.value.trim();if(kode.length<6)return msg('Isi kode kelas dari guru (minimal 6 karakter).');X.ls.set('kpa_kodekelas',kode);
    try{const r=await ambilKelas('dataset',kode);kelas=(r||[]).map(x=>x.row).filter(Boolean);msg(`${kelas.length} data kelas dimuat.`,1);draw()}catch{msg('Gagal memuat. Backend belum aktif atau kode salah.')}};
  $('[data-csv]',el).onclick=()=>X.dl('dataset.csv',K.map(c=>c.label).join(',')+'\n'+rows().map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n'));
  $('[data-type]',el).onchange=e=>{type=e.target.value;draw()};draw();
}};

// ---- Blok keamanan digital (Bab 4): sandi, caesar, pilah, tandai
const W=(t,b,k,inner)=>`<section class="blk card" data-blk="${t}" data-key="${X.esc(k||'')}" data-cfg="${X.esc(JSON.stringify(b))}"><h3>${X.esc(b.judul)}</h3>${inner}</section>`;
Object.assign(BLK_Y,{
  sandi:(b,k)=>W('sandi',b,k,`<div class="msg no"><strong>Penting:</strong> jangan mengetik kata sandi aslimu. Ketik contoh saja. Perhitungan terjadi di perangkatmu; tidak disimpan dan tidak dikirim ke mana pun.</div><p class="mut">${X.esc(b.petunjuk||'')}</p><div class="row"><input type="text" data-pw aria-label="Kata sandi contoh" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ketik kata sandi contoh"><button class="btn ghost sm" data-hide>Sembunyikan</button></div><div class="bar" aria-hidden="true" style="margin:.6rem 0"><i data-bar style="width:0"></i></div><p data-verd aria-live="polite"><strong>Ketik untuk mulai</strong></p><ul class="steps" data-chk></ul><p class="mut" data-est></p>`),
  caesar:(b,k)=>W('caesar',b,k,`<p class="mut">${X.esc(b.petunjuk||'Geser positif: huruf maju (A menjadi B). Geser negatif: huruf mundur (B menjadi A).')}</p><div class="grid"><div><label class="f">Teks</label><textarea data-in rows="3"></textarea></div><div><label class="f">Geser (-25 sampai 25)</label><input type="number" data-n min="-25" max="25" value="${+b.geser||3}"><label class="f">Mode</label><select data-m><option value="e">Enkripsi (plaintext ke ciphertext)</option><option value="d">Dekripsi (ciphertext ke plaintext)</option></select></div></div><label class="f">Hasil</label><pre class="code" data-out aria-live="polite"></pre><div style="overflow:auto"><table class="map"></table></div>${(b.tantangan||[]).length?'<h4>Tantangan: pecahkan kodenya</h4><div class="tant"></div>':''}`),
  pilah:(b,k)=>W('pilah',b,k,`<p class="mut">${X.esc(b.petunjuk||'Pilih kategori yang tepat untuk setiap butir.')}</p><div class="rows"></div><div class="row"><button class="btn sm" data-ck>Periksa</button><button class="btn ghost sm" data-rs>Ulangi</button></div><div class="msg" hidden></div>`),
  tandai:(b,k)=>W('tandai',b,k,`<p class="mut">${X.esc(b.petunjuk||'Ketuk bagian yang mencurigakan, lalu periksa.')}</p><p><strong>${X.esc(b.konteks||'')}</strong></p><div class="pesan" role="group" aria-label="Pesan yang diperiksa"></div><div class="row"><button class="btn sm" data-ck>Periksa</button><button class="btn ghost sm" data-rs>Ulangi</button></div><div class="msg" hidden></div><ul class="alasan"></ul>`)
});
const xpOnce=(key)=>{const k='kpa_xp_'+key;if(X.ls.get(k,false))return;X.ls.set(k,true);X.addXP(10)};
const COMMON=['password','qwerty','abc123','123456','12345678','123456789','111111','000000','iloveyou','admin','welcome','letmein','dragon','monkey','sayang','rahasia','indonesia','bismillah','garuda','cinta','kucing','persib','persija','surabaya','12345','123123','katasandi','sandi'];
const dur=s=>s<1?'kurang dari 1 detik':s<60?Math.round(s)+' detik':s<3600?Math.round(s/60)+' menit':s<86400?Math.round(s/3600)+' jam':s<31536000?Math.round(s/86400)+' hari':s<3.15e9?Math.round(s/31536000).toLocaleString('id-ID')+' tahun':'lebih dari 100 tahun (praktis mustahil ditebak dengan cara ini)';
export const nilaiSandi=p=>{
  const L=p.length,low=/[a-z]/.test(p),up=/[A-Z]/.test(p),dg=/[0-9]/.test(p),sy=/[^A-Za-z0-9]/.test(p),pl=p.toLowerCase(),
    exact=COMMON.includes(pl),contains=!exact&&COMMON.some(w=>w.length>=4&&pl.includes(w)),rep=/(.)\1{2,}/.test(p),seq=/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|wert|asdf)/i.test(p),yr=/(19|20)\d{2}/.test(p);
  const cs=(low?26:0)+(up?26:0)+(dg?10:0)+(sy?33:0);let bits=L*Math.log2(cs||1);
  if(exact)bits=Math.min(bits,8);if(contains)bits-=18;if(rep)bits*=.75;if(seq)bits*=.8;if(yr)bits-=8;bits=Math.max(bits,0);
  const sec=Math.pow(2,bits)/2/1e10,lv=!L?-1:sec<60?0:sec<3.15e7?1:sec<3.15e10?2:3;
  return {L,low,up,dg,sy,exact,contains,rep,seq,yr,bits,sec,lv,ok:[L>=12,low&&up,dg,sy,!exact&&!contains&&!rep&&!seq,!yr]};
};
const CRIT=['Panjang minimal 12 karakter','Ada huruf besar dan huruf kecil','Ada angka','Ada simbol (@, #, $, dan sebagainya)','Bukan kata umum, pola berulang, atau urutan (1234, qwer)','Tidak memuat tahun (mis. tahun lahir)'];
const NAMA=['Sangat lemah','Lemah','Sedang','Kuat'];
const geser=(s,n)=>s.replace(/[a-z]/gi,c=>{const b=c<='Z'?65:97;return String.fromCharCode((c.charCodeAt(0)-b+n%26+26)%26+b)});
Object.assign(INIT_Y,{
  sandi(el,b){
    const inp=$('[data-pw]',el);
    $('[data-hide]',el).onclick=e=>{const h=inp.type==='text';inp.type=h?'password':'text';e.target.textContent=h?'Tampilkan':'Sembunyikan'};
    inp.oninput=()=>{const r=nilaiSandi(inp.value);
      $('[data-bar]',el).style.width=(r.lv<0?0:[15,40,70,100][r.lv])+'%';$('[data-bar]',el).style.background=r.lv>=2?'var(--ok)':r.lv===1?'var(--warn)':'var(--bad)';
      $('[data-verd]',el).innerHTML=r.lv<0?'<strong>Ketik untuk mulai</strong>':`<strong>${NAMA[r.lv]}</strong>${r.exact?' (termasuk kata sandi yang sangat umum)':r.contains?' (memuat kata yang umum dipakai)':''}`;
      $('[data-chk]',el).innerHTML=CRIT.map((c,i)=>`<li>${r.L&&r.ok[i]?'<span class="okt">✓</span>':'<span class="badt">✗</span>'} ${X.esc(c)}</li>`).join('');
      $('[data-est]',el).textContent=r.L?`Perkiraan waktu menebak dengan serangan brute force: ${dur(r.sec)}. Ini hitungan kasar (anggap penyerang mencoba 10 miliar tebakan per detik); keadaan nyata bergantung pada cara situs menyimpan dan membatasi percobaan.`:'';
      if(r.L&&r.ok.every(Boolean))xpOnce('sandi_'+el.dataset.key)};
    inp.oninput();
  },
  caesar(el,b){
    const inp=$('[data-in]',el),n=$('[data-n]',el),m=$('[data-m]',el),out=$('[data-out]',el);inp.value=b.teks||'selamat ulang tahun';
    const run=()=>{let k=Math.max(-25,Math.min(25,Math.round(+n.value||0)));const eff=m.value==='e'?k:-k;out.textContent=geser(inp.value,eff);
      const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ',row2=[...A].map(c=>geser(c,eff)).join('');
      $('.map',el).innerHTML=`<tr><th>${m.value==='e'?'Asli':'Cipher'}</th>${[...A].map(c=>`<td>${c}</td>`).join('')}</tr><tr><th>${m.value==='e'?'Menjadi':'Menjadi (asli)'}</th>${[...row2].map(c=>`<td>${c}</td>`).join('')}</tr>`};
    inp.oninput=n.oninput=m.onchange=run;run();
    const T=b.tantangan||[],host=$('.tant',el);
    if(host)host.innerHTML=T.map((t,i)=>`<div class="card"><p>Ciphertext: <code>${X.esc(t.cipher)}</code></p><p class="mut">${X.esc(t.petunjuk||'')}</p><div class="row"><input type="text" data-a="${i}" aria-label="Jawaban tantangan ${i+1}" autocomplete="off"><button class="btn ghost sm" data-c="${i}">Cek</button></div><div class="msg" data-f="${i}" hidden></div></div>`).join('');
    el.onclick=e=>{const c=e.target.closest('[data-c]');if(!c)return;const i=+c.dataset.c,t=T[i],v=$(`[data-a="${i}"]`,el).value.trim().toLowerCase().replace(/\s+/g,' '),ok=v===String(t.kunci).toLowerCase().replace(/\s+/g,' '),f=$(`[data-f="${i}"]`,el);
      f.hidden=false;f.className='msg '+(ok?'ok':'no');f.textContent=ok?'Benar!':'Belum tepat. Coba geser dengan arah dan jumlah lain.';if(ok)xpOnce('caesar_'+el.dataset.key+'_'+i)};
  },
  pilah(el,b){
    const K=b.kategori||[],I=b.item||[];
    const draw=()=>{$('.rows',el).innerHTML=I.map((x,i)=>`<div class="opt bs"><span>${X.esc(x.t)}</span><select data-i="${i}" aria-label="Kategori untuk ${X.esc(x.t)}"><option value="">Pilih...</option>${K.map((k,j)=>`<option value="${j}">${X.esc(k)}</option>`).join('')}</select></div>`).join('')};
    draw();const msg=$('.msg',el);
    $('[data-ck]',el).onclick=()=>{let ok=0,done=0;$$('.opt.bs',el).forEach((row,i)=>{const v=$('select',row).value;row.querySelector('.fb')?.remove();if(v==='')return;done++;const good=+v===I[i].k;if(good)ok++;row.insertAdjacentHTML('beforeend',`<small class="fb ${good?'okt':'badt'}">${good?'Tepat':'Seharusnya: '+X.esc(K[I[i].k])}${I[i].jelas&&!good?'. '+X.esc(I[i].jelas):''}</small>`)});
      msg.hidden=false;msg.className='msg '+(ok===I.length?'ok':'no');msg.textContent=done<I.length?`Baru ${done} dari ${I.length} butir terjawab. Benar: ${ok}.`:`Benar ${ok} dari ${I.length}.${b.jelas&&ok<I.length?' '+b.jelas:''}`;if(ok===I.length)xpOnce('pilah_'+el.dataset.key)};
    $('[data-rs]',el).onclick=()=>{draw();msg.hidden=true};
  },
  tandai(el,b){
    const S=b.segmen||[],sel=new Set(),host=$('.pesan',el),msg=$('.msg',el);
    const draw=()=>{host.innerHTML=S.map((s,i)=>`<button type="button" class="seg" data-i="${i}" aria-pressed="false">${X.esc(s.t)}</button>`).join(' ');$('.alasan',el).innerHTML='';sel.clear();msg.hidden=true};
    draw();
    host.onclick=e=>{const s=e.target.closest('.seg');if(!s||s.disabled)return;const i=+s.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);s.setAttribute('aria-pressed',sel.has(i))};
    $('[data-ck]',el).onclick=()=>{let hit=0,miss=0,bad=0;const why=[];$$('.seg',el).forEach((s,i)=>{const c=!!S[i].c,p=sel.has(i);s.classList.remove('ok','miss','bad');if(c&&p){hit++;s.classList.add('ok')}else if(c&&!p){miss++;s.classList.add('miss')}else if(!c&&p){bad++;s.classList.add('bad')}if(c&&S[i].a)why.push(`<li><strong>${X.esc(S[i].t.length>60?S[i].t.slice(0,57)+'...':S[i].t)}</strong>: ${X.esc(S[i].a)}</li>`);s.disabled=true});
      const tot=S.filter(s=>s.c).length;msg.hidden=false;msg.className='msg '+(hit===tot&&!bad?'ok':'no');msg.textContent=`Ditemukan ${hit} dari ${tot} tanda. Terlewat: ${miss}. Salah tandai: ${bad}. (Hijau tepat, kuning terlewat, merah salah tandai.)`;
      $('.alasan',el).innerHTML=why.join('');if(hit===tot&&!bad)xpOnce('tandai_'+el.dataset.key)};
    $('[data-rs]',el).onclick=draw;
  }
});
