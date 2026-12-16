// Mesin soal: 5 bentuk (pg, pgk, bs, jodoh, esai) untuk kuis, latihan sumatif, dan ujian aman
import {esc,shuffle,$$} from './util.js';
export const TIPE={pg:'Pilihan ganda',pgk:'Pilihan ganda kompleks',bs:'Benar-Salah',jodoh:'Menjodohkan',esai:'Esai'};
export const PETUNJUK={pg:'Pilih satu jawaban yang paling tepat.',pgk:'Pilih semua jawaban yang benar (boleh lebih dari satu).',bs:'Tentukan setiap pernyataan Benar atau Salah.',jodoh:'Pasangkan setiap butir kiri dengan pilihan yang sesuai.',esai:'Tulis jawabanmu dengan kalimat sendiri.'};
export function prep(s,k){
  const t=s.tipe||'pg',q={t,q:s.q,jelas:s.jelas,p:s.p,k,raw:s};
  if(t==='pg'||t==='pgk'){const ok=t==='pg'?[s.jawab]:(s.jawab||[]);q.o=shuffle(s.opsi.map((x,i)=>({t:x,ok:ok.includes(i)})));q.a=t==='pg'?null:[]}
  if(t==='bs'){q.st=s.pernyataan;q.a=s.pernyataan.map(()=>null)}
  if(t==='jodoh'){q.l=s.pasangan.map(x=>x.l);q.r=shuffle(s.pasangan.map((x,i)=>({t:x.r,i})));q.a=s.pasangan.map(()=>null)}
  if(t==='esai')q.a='';
  return q;
}
export const answered=q=>q.t==='pg'?q.a!==null:q.t==='pgk'?q.a.length>0:q.t==='esai'?q.a.trim().length>0:q.a.some(x=>x!==null);
export function score(q){
  if(q.t==='pg')return q.a!==null&&q.o[q.a].ok?1:0;
  if(q.t==='pgk'){const n=q.o.filter(x=>x.ok).length||1,tp=q.a.filter(i=>q.o[i].ok).length,fp=q.a.length-tp;return Math.max(0,(tp-fp)/n)}
  if(q.t==='bs')return q.a.filter((x,i)=>x===q.st[i].b).length/q.a.length;
  if(q.t==='jodoh')return q.a.filter((x,i)=>x===i).length/q.a.length;
  const kw=(q.raw.kata||[]).map(x=>x.toLowerCase()),tx=q.a.toLowerCase();return kw.length?kw.filter(x=>tx.includes(x)).length/kw.length:0;
}
export function kunci(q){
  if(q.t==='pg'||q.t==='pgk')return 'Jawaban benar: '+esc(q.o.filter(x=>x.ok).map(x=>x.t).join('; '));
  if(q.t==='bs')return 'Kunci: '+q.st.map((x,i)=>`${i+1}. ${x.b?'Benar':'Salah'}`).join(', ');
  if(q.t==='jodoh')return 'Pasangan benar: '+esc(q.raw.pasangan.map(x=>`${x.l} → ${x.r}`).join('; '));
  return esc(q.raw.kunci||'')+(q.raw.kata?.length?` (kata kunci: ${esc(q.raw.kata.join(', '))})`:'');
}
export function html(q,n){
  let h=`<h2>${esc(q.q)}</h2><p class="mut">${PETUNJUK[q.t]}</p>`;
  if(q.t==='pg')h+=`<div class="opts">${q.o.map((o,k)=>`<button type="button" class="opt ${q.a===k?'sel':''}" data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`;
  if(q.t==='pgk')h+=`<div class="opts">${q.o.map((o,k)=>`<label class="opt"><input type="checkbox" data-k="${k}" ${q.a.includes(k)?'checked':''}> ${esc(o.t)}</label>`).join('')}</div>`;
  if(q.t==='bs')h+=`<div class="opts">${q.st.map((s,i)=>`<div class="opt bs"><span>${esc(s.t)}</span><span class="pick"><label><input type="radio" name="b${n}_${i}" data-i="${i}" value="1" ${q.a[i]===true?'checked':''}> Benar</label><label><input type="radio" name="b${n}_${i}" data-i="${i}" value="0" ${q.a[i]===false?'checked':''}> Salah</label></span></div>`).join('')}</div>`;
  if(q.t==='jodoh')h+=`<div class="opts">${q.l.map((l,i)=>`<div class="opt bs"><span>${esc(l)}</span><select data-i="${i}" aria-label="Pasangan untuk ${esc(l)}"><option value="">Pilih...</option>${q.r.map(r=>`<option value="${r.i}" ${q.a[i]===r.i?'selected':''}>${esc(r.t)}</option>`).join('')}</select></div>`).join('')}</div>`;
  if(q.t==='esai')h+=`<textarea data-esai rows="5" aria-label="Jawaban esai">${esc(q.a)}</textarea>`;
  return h;
}
// pasang event; cb dipanggil setiap jawaban berubah
export function bind(root,q,cb=()=>{}){
  root.onclick=e=>{const b=e.target.closest('button.opt');if(b&&q.t==='pg'){q.a=+b.dataset.k;$$('button.opt',root).forEach(x=>x.classList.toggle('sel',x===b));cb()}};
  root.onchange=e=>{const t=e.target;
    if(q.t==='pgk'&&t.dataset.k!==undefined){q.a=$$('input[data-k]:checked',root).map(x=>+x.dataset.k)}
    if(q.t==='bs'&&t.dataset.i!==undefined)q.a[+t.dataset.i]=t.value==='1';
    if(q.t==='jodoh'&&t.dataset.i!==undefined)q.a[+t.dataset.i]=t.value===''?null:+t.value;cb()};
  root.oninput=e=>{if(q.t==='esai'&&e.target.dataset.esai!==undefined){q.a=e.target.value;cb()}};
}
export const lock=root=>$$('input,select,textarea,button.opt',root).forEach(x=>x.disabled=true);
export const NEW={
  pg:{tipe:'pg',lv:1,q:'',opsi:['','','',''],jawab:0,jelas:''},
  pgk:{tipe:'pgk',lv:2,q:'',opsi:['','','',''],jawab:[0,1],jelas:''},
  bs:{tipe:'bs',lv:2,q:'Tentukan benar atau salah tiap pernyataan berikut.',pernyataan:[{t:'',b:true},{t:'',b:false}],jelas:''},
  jodoh:{tipe:'jodoh',lv:2,q:'Pasangkan istilah dengan pengertiannya.',pasangan:[{l:'',r:''},{l:'',r:''},{l:'',r:''}],jelas:''},
  esai:{tipe:'esai',lv:3,q:'',kata:[],kunci:'',jelas:''}
};
