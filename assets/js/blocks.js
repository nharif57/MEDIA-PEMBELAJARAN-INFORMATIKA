import {BLK_Y,INIT_Y,bindCtx} from './blocks2.js';
// Tipe blok interaktif: tree, grafik, hitung, banding, lkpd. Dipanggil dari app.js
let X;export const setCtx=c=>{X=c;bindCtx(c)};
const W=(t,b,k,inner)=>`<section class="blk card" data-blk="${t}" data-key="${X.esc(k||'')}" data-cfg="${X.esc(JSON.stringify(b))}"><h3>${X.esc(b.judul)}</h3>${inner}</section>`;
export const BLK_X={
  tree:(b,k)=>W('tree',b,k,'<p class="mut">Ketuk simpul untuk melihat perannya.</p><div class="treebox"></div><button class="btn ghost sm" data-all>Tampilkan semua peran</button>'),
  grafik:(b,k)=>W('grafik',b,k,'<p class="mut">Ubah angka pada tabel, lalu pilih jenis diagram.</p><div class="grid"><div><label class="f">Jenis diagram</label><select data-type><option value="bar">Batang</option><option value="line">Garis</option><option value="pie">Lingkaran</option></select><div class="rows"></div><button class="btn ghost sm" data-add>Tambah baris</button></div><div class="chart" role="img" aria-label="Diagram dari data tabel"></div></div>'),
  hitung:(b,k)=>W('hitung',b,k,`<pre class="code">${X.esc(b.kode||'')}</pre><div class="vars"></div><button class="btn sm" data-run>Jalankan</button><div class="msg" hidden></div>`),
  banding:(b,k)=>W('banding',b,k,`<div class="grid">${[b.kiri,b.kanan].map(s=>`<div><strong>${X.esc(s?.judul)}</strong><pre class="code">${X.esc(s?.kode)}</pre></div>`).join('')}</div>`),
  lkpd:(b,k)=>W('lkpd',b,k,'<p class="mut"></p><div class="items"></div><div class="nav2"><button class="btn ghost sm" data-print>Cetak / simpan PDF</button><button class="btn ghost sm" data-txt>Unduh jawaban</button><button class="btn sm" data-send>Kirim ke guru</button></div><div class="msg" hidden></div>')
};
const COL=['#00C2FF','#0A84FF','#ec4899','#10b981','#f59e0b','#a78bfa'];
const INIT={
  tree(el,b){
    const e=X.esc,role=(n,d)=>d===0?'Root':n.a?.length?'Parent':'Leaf';
    const h=(n,d)=>`<li><button class="node" aria-pressed="false"><b hidden>${role(n,d)}</b> ${e(n.n)}</button>${n.a?.length?`<ul>${n.a.map(c=>h(c,d+1)).join('')}</ul>`:''}</li>`;
    $('.treebox',el).innerHTML=`<ul class="tree">${h(b.simpul,0)}</ul>`;
    el.onclick=ev=>{const n=ev.target.closest('.node');if(n){const t=$('b',n);t.hidden=!t.hidden;n.setAttribute('aria-pressed',!t.hidden)}if(ev.target.closest('[data-all]'))$$('.node b',el).forEach(t=>t.hidden=false)};
  },
  grafik(el,b){
    let rows=structuredClone(b.data||[]),type='bar';const e=X.esc;
    const tbl=()=>$('.rows',el).innerHTML=`<table>${rows.map((r,i)=>`<tr><td><input type="text" data-i="${i}" data-c="0" value="${e(r[0])}" aria-label="Kategori ${i+1}"></td><td><input type="number" data-i="${i}" data-c="1" value="${r[1]}" aria-label="Nilai ${i+1}"></td></tr>`).join('')}</table>`;
    const draw=()=>{const v=rows.map(r=>Math.max(0,+r[1]||0)),n=v.length,mx=Math.max(...v,1),L=rows.map(r=>e(r[0]||''));let s='';
      if(type==='bar'){const bw=340/n;s=v.map((x,i)=>{const h=x/mx*150;return `<rect x="${40+i*bw+bw*.15}" y="${180-h}" width="${bw*.7}" height="${h}" fill="${COL[i%6]}"/><text x="${40+i*bw+bw/2}" y="${175-h}" text-anchor="middle" font-size="12" fill="currentColor">${x}</text><text x="${40+i*bw+bw/2}" y="198" text-anchor="middle" font-size="11" fill="currentColor">${L[i]}</text>`}).join('')}
      if(type==='line'){const pt=v.map((x,i)=>[40+(n>1?i*340/(n-1):170),180-x/mx*150]);s=`<polyline fill="none" stroke="#00C2FF" stroke-width="3" points="${pt.map(p=>p.join(',')).join(' ')}"/>`+pt.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#0A84FF"/><text x="${p[0]}" y="${p[1]-10}" text-anchor="middle" font-size="12" fill="currentColor">${v[i]}</text><text x="${p[0]}" y="198" text-anchor="middle" font-size="11" fill="currentColor">${L[i]}</text>`).join('')}
      if(type==='pie'){const tot=v.reduce((a,c)=>a+c,0)||1;let a0=-Math.PI/2;s=v.map((x,i)=>{const a1=a0+x/tot*2*Math.PI,big=a1-a0>Math.PI?1:0,p=x/tot>=.9999?`<circle cx="110" cy="105" r="85" fill="${COL[i%6]}"/>`:`<path d="M110 105 L${110+85*Math.cos(a0)} ${105+85*Math.sin(a0)} A85 85 0 ${big} 1 ${110+85*Math.cos(a1)} ${105+85*Math.sin(a1)}Z" fill="${COL[i%6]}"/>`;a0=a1;return p+`<rect x="230" y="${20+i*22}" width="12" height="12" fill="${COL[i%6]}"/><text x="248" y="${31+i*22}" font-size="12" fill="currentColor">${L[i]}: ${x} (${Math.round(x/tot*100)}%)</text>`}).join('')}
      $('.chart',el).innerHTML=`<svg viewBox="0 0 400 210" width="100%"><line x1="40" y1="180" x2="390" y2="180" stroke="currentColor" opacity=".4" ${type==='pie'?'hidden':''}/>${s}</svg>`};
    el.oninput=ev=>{const t=ev.target;if(t.dataset.i===undefined)return;rows[+t.dataset.i][+t.dataset.c]=t.dataset.c==='1'?+t.value:t.value;draw()};
    el.onchange=ev=>{if(ev.target.dataset.type!==undefined){type=ev.target.value;draw()}};
    el.onclick=ev=>{if(ev.target.closest('[data-add]')){rows.push(['Data '+(rows.length+1),10]);tbl();draw()}};
    tbl();draw();
  },
  hitung(el,b){
    const V=b.vars||[];$('.vars',el).innerHTML=V.map(v=>`<label class="f">${X.esc(v.k)}</label><input type="number" data-k="${X.esc(v.k)}" value="${v.v}">`).join('');
    $('[data-run]',el).onclick=()=>{let ex=b.rumus||'';$$('[data-k]',el).forEach(i=>{ex=ex.replace(new RegExp('\\b'+i.dataset.k+'\\b','g'),'('+(+i.value||0)+')')});
      const m=$('.msg',el);m.hidden=false;if(!/^[\d+\-*/().\s]+$/.test(ex)){m.className='msg no';m.textContent='Rumus tidak valid.';return}
      let r;try{r=Function('"use strict";return ('+ex+')')()}catch{r=NaN}
      m.className='msg '+(isFinite(r)?'ok':'no');m.textContent=isFinite(r)?`${b.hasil||'Hasil'}: ${Math.round(r*10000)/10000}`:'Hasil tidak terdefinisi (cek apakah ada pembagian dengan nol).'};
  },
  lkpd(el,b){
    const key='kpa_lkpd_'+el.dataset.key,e=X.esc;let A=X.ls.get(key,{});const pr=X.P();
    $('p.mut',el).textContent=`Nama: ${pr.nama||'(isi di Beranda)'} · Kelas: ${pr.kelas||'-'} · Jawaban tersimpan otomatis di perangkat ini.`;
    $('.items',el).innerHTML=(b.item||[]).map((it,i)=>{const a=A[i]?.v??'';
      const q=`<label class="f" for="${key}${i}">${i+1}. ${e(it.q)}</label>${it.kode?`<pre class="code">${e(it.kode)}</pre>`:''}`;
      if(it.tipe==='esai')return `<div>${q}<textarea id="${key}${i}" data-i="${i}" placeholder="${e(it.ph||'')}">${e(a)}</textarea></div>`;
      if(it.tipe==='skala')return `<div>${q}<div class="pick">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="${key}${i}" data-i="${i}" value="${n}" ${a==n?'checked':''}> ${n}</label>`).join('')}</div><small class="mut">${e(it.ph||'1 = belum paham, 5 = sangat paham')}</small></div>`;
      return `<div>${q}<input type="text" id="${key}${i}" data-i="${i}" value="${e(a)}" placeholder="${e(it.ph||'')}" autocomplete="off"><button class="btn ghost sm" data-chk="${i}">Cek jawaban</button><div class="msg" data-fb="${i}" hidden></div></div>`}).join('');
    const save=()=>X.ls.set(key,A);
    el.oninput=ev=>{const t=ev.target,i=t.dataset.i;if(i===undefined)return;A[i]={...A[i],v:t.value};save()};
    el.onclick=ev=>{const t=ev.target;
      if(t.dataset.chk!==undefined){const i=+t.dataset.chk,it=b.item[i],v=($(`#${CSS.escape(key+i)}`).value||'').trim().toLowerCase(),ok=[].concat(it.kunci||[]).some(k=>String(k).trim().toLowerCase()===v),f=$(`[data-fb="${i}"]`);
        f.hidden=false;f.className='msg '+(ok?'ok':'no');f.textContent=ok?(it.benar||'Tepat sekali!'):(it.salah||'Belum tepat. Baca lagi kodenya dan coba sekali lagi.');
        if(ok&&!A[i]?.ok){X.addXP(10);A[i]={...A[i],v,ok:true};save()}}
      if(t.closest('[data-print]')){document.body.dataset.print='1';el.classList.add('pr');print();setTimeout(()=>{delete document.body.dataset.print;el.classList.remove('pr')},500)}
      if(t.closest('[data-txt]')){const p=X.P();X.dl('LKPD_'+(p.nama||'siswa')+'.txt',`${b.judul}\nNama: ${p.nama}\nKelas: ${p.kelas}\n\n`+(b.item||[]).map((it,i)=>`${i+1}. ${it.q}\nJawab: ${A[i]?.v||'-'}\n`).join('\n'))}
      if(t.closest('[data-send]')){const p=X.P(),m=$('.msg',el);m.hidden=false;if(!p.nama){m.className='msg no';m.textContent='Isi nama di Beranda dulu.';return}
        if(!X.CFG.sheetsEndpoint){m.className='msg no';m.textContent='Guru belum mengatur pengiriman. Gunakan Unduh jawaban atau Cetak PDF lalu kumpulkan.';return}
        X.kirim({waktu:new Date().toISOString(),nama:p.nama,kelas:p.kelas,bab:el.dataset.key,mode:'lkpd',jawaban:A});m.className='msg ok';m.textContent='Terkirim ke guru.'}};
  }
};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export function initBlocks(root){$$('[data-blk]',root).forEach(el=>{const f=INIT[el.dataset.blk]||INIT_Y[el.dataset.blk];if(f)try{f(el,JSON.parse(el.dataset.cfg))}catch(err){console.error(err)}})}

Object.assign(BLK_X,BLK_Y);
