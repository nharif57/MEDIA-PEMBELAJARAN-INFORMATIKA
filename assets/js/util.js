export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const md=s=>esc(s).split(/\n{2,}/).map(p=>`<p>${p.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>')}</p>`).join('');
// Data akademik lokal dipisahkan per student_id. Preferensi perangkat tetap global.
let activeStudentId = null;
const PERSONAL_KEYS = ['kpa_profil','kpa_hasil','kpa_leitner','kpa_streak'];
const PERSONAL_PREFIXES = ['kpa_lkpd_','kpa_studio_','kpa_xp_','kpa_ds_'];
export const setStudentContext = studentId => {
  activeStudentId = /^[0-9a-f-]{36}$/i.test(String(studentId||'')) ? String(studentId) : null;
};
export const clearStudentContext = () => { activeStudentId = null; };
export const currentStudentId = () => activeStudentId;
const isPersonalKey = k => PERSONAL_KEYS.includes(k) || PERSONAL_PREFIXES.some(prefix => String(k).startsWith(prefix));
const storageKey = k => isPersonalKey(k) ? (activeStudentId ? `${k}::student:${activeStudentId}` : null) : k;
export const ls={
  get:(k,d)=>{const key=storageKey(k);if(!key)return d;try{return JSON.parse(localStorage.getItem(key))??d}catch{return d}},
  set:(k,v)=>{const key=storageKey(k);if(!key)return;try{localStorage.setItem(key,JSON.stringify(v))}catch{}},
  del:k=>{const key=storageKey(k);if(!key)return;try{localStorage.removeItem(key)}catch{}}
};
export const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const ST={CFG:null,COURSES:{}};
export const kelompokDari=k=>{const m=ST.CFG?.penelitian?.peta||{},x=String(k||'').trim().toUpperCase();for(const [a,g] of Object.entries(m))if(a&&x.startsWith(a.toUpperCase()))return g;return''};
export const GAYA={visual:'Visual (gambar, video, diagram)',auditori:'Auditori (didengar)',kinestetik:'Kinestetik (praktik, simulasi)',baca:'Baca-tulis'};
export const LEVEL={1:'Dasar (dengan bantuan)',2:'Inti',3:'Tantangan'};
export const P=()=>({nama:'',kelas:'',kode:'',kelompok:'',gaya:'visual',level:2,xp:0,badge:[],selesai:{},...(activeStudentId?ls.get('kpa_profil',{}):{})});
export const saveP=p=>{if(!activeStudentId)return;ls.set('kpa_profil',p);xpChip()};
export const xpChip=()=>{const p=P(),e=$('#xpChip');if(e)e.textContent=`Lv ${Math.floor(p.xp/100)+1} · ${p.xp} XP`};
export function addXP(n,badge){if(!activeStudentId)return;const p=P();p.xp+=n;if(badge&&!p.badge.includes(badge))p.badge.push(badge);saveP(p)}
let tt;export function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');e.style.cssText='position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);background:var(--ok);color:#00231a;padding:.6rem 1.2rem;border-radius:99px;font-weight:700;z-index:50';document.body.append(e)}e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2200)}
export function dl(name,text,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
export const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
export function kirim(h){try{const r=ST.hook&&ST.hook(h);if(r&&typeof r.catch==='function')r.catch(()=>toast('Data belum berhasil dikirim ke server. Minta guru memeriksa koneksi.'))}catch{toast('Data belum berhasil dikirim ke server.')}if(ST.CFG?.sheetsEndpoint)fetch(ST.CFG.sheetsEndpoint,{method:'POST',mode:'no-cors',body:JSON.stringify({...h,key:ST.CFG.sheetsKey||''})}).catch(()=>toast('Pengiriman ke Google Sheets gagal.'))}
export const getP=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
export const setP=(o,p,v)=>{const k=p.split('.'),l=k.pop();k.reduce((a,x)=>a[x],o)[l]=v};
