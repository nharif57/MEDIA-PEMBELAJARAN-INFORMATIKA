// Pemanasan 5 menit: pengulangan terjadwal (kotak Leitner) lintas bab, soal diselang-seling, tanpa login
import {$,esc,ls,ST,P,addXP,toast,shuffle} from './util.js';
import * as Q from './soal.js';
const HARI=864e5,INT=[0,1,3,7,14,30];
const st=()=>ls.get('kpa_leitner',{});
export function pool(){const out=[];for(const id of ST.CFG.bab){const c=ST.COURSES[id];if(!c)continue;
  (c.soal||[]).forEach((s,i)=>s.tipe!=='esai'&&out.push({key:`${id}.b.${i}`,bab:id,s}));
  (c.sumatif||[]).forEach((s,i)=>s.tipe!=='esai'&&out.push({key:`${id}.u.${i}`,bab:id,s}));
  ((c.studio&&c.studio.tracing)||[]).forEach((s,i)=>out.push({key:`${id}.t.${i}`,bab:id,s}))}return out}
export function catat(key,s){const d=st(),b=d[key]?.box||0,nb=s>=.99?Math.min(5,b+1):1;d[key]={box:nb,due:Date.now()+INT[nb]*HARI,seen:(d[key]?.seen||0)+1};ls.set('kpa_leitner',d)}
export const jatuhTempo=()=>{const d=st();return pool().filter(x=>d[x.key]&&d[x.key].due<=Date.now()).length};
function pilih(n=5){const d=st(),all=pool(),sel=P().selesai||{};
  const due=all.filter(x=>d[x.key]&&d[x.key].due<=Date.now()).sort((a,b)=>d[a.key].box-d[b.key].box||d[a.key].due-d[b.key].due);
  const baru=all.filter(x=>!d[x.key]),by={};
  shuffle(baru).forEach(x=>{(by[x.bab]=by[x.bab]||[]).push(x)});
  Object.values(by).forEach(a=>a.sort((x,y)=>((sel[x.bab]||[]).includes(x.s.p)?0:1)-((sel[y.bab]||[]).includes(y.s.p)?0:1)));
  const mix=[];let go=true;while(go){go=false;for(const k of Object.keys(by))if(by[k].length){mix.push(by[k].shift());go=true}}
  return [...due.slice(0,n),...mix].slice(0,n);
}
export function viewPemanasan(){
  const items=pilih(5),due=jatuhTempo();
  const main=$('#main');$('#side').innerHTML='';
  if(!items.length){main.innerHTML='<h1>Pemanasan 5 menit</h1><p class="mut">Belum ada soal. Guru perlu menambahkan soal di bank latihan.</p>';return}
  let i=0,sum=0;const T=items.map((x,k)=>Q.prep(x.s,k));
  const streak=()=>{const t=new Date().toISOString().slice(0,10),s=ls.get('kpa_streak',{last:'',n:0});if(s.last===t)return s.n;const y=new Date(Date.now()-HARI).toISOString().slice(0,10);s.n=s.last===y?s.n+1:1;s.last=t;ls.set('kpa_streak',s);return s.n};
  const next=()=>{ if(i>=T.length){const n=streak(),pct=Math.round(sum/T.length*100);addXP(5*T.length);
      main.innerHTML=`<h1>Pemanasan selesai</h1><div class="card"><h2>${pct}% tepat</h2><p>Beruntun ${n} hari. Soal yang masih keliru akan muncul lagi besok, soal yang sudah kuat muncul dengan jeda lebih lama. Jeda ini yang membuat ingatan bertahan.</p><a class="btn" href="#/">Beranda</a></div>`;return}
    const q=T[i];main.innerHTML=`<h1>Pemanasan 5 menit</h1><div class="stat"><span>Soal ${i+1} dari ${T.length}</span><span>${due} soal jatuh tempo</span></div><div class="card" id="qa"></div>`;
    Q.runItem($('#qa'),q,{n:'p'+i,onDone:(fin,s)=>{catat(items[i].key,s);sum+=fin;i++;next()}})};
  next();
}
