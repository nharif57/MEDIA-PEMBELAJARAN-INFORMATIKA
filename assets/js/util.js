export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const md=s=>esc(s).split(/\n{2,}/).map(p=>`<p>${p.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>')}</p>`).join('');
// Data akademik lokal dipisahkan per student_id. Preferensi perangkat tetap global.
let activeStudentId = null;
let serverGamificationProfile = null;
let studentStateReady = false;
let syncTimer = null;
let syncInFlight = false;
let syncQueued = false;
const PERSONAL_KEYS = ['kpa_profil','kpa_hasil','kpa_leitner','kpa_streak'];
const PERSONAL_PREFIXES = ['kpa_lkpd_','kpa_studio_','kpa_xp_','kpa_ds_'];
export const setStudentContext = studentId => {
  serverGamificationProfile = null;
  activeStudentId = /^[0-9a-f-]{36}$/i.test(String(studentId||'')) ? String(studentId) : null;
  studentStateReady = false;
};
export const clearStudentContext = () => {
  activeStudentId = null; studentStateReady = false;
  clearTimeout(syncTimer); syncQueued = false;
};
export const currentStudentId = () => activeStudentId;
export const setServerGamificationProfile = profile => {
  serverGamificationProfile = profile && typeof profile === 'object' ? profile : null;
  xpChip();
};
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
export const saveP=p=>{if(!activeStudentId)return;ls.set('kpa_profil',p);xpChip();if(studentStateReady)scheduleStudentStateSync()};

const STATE_API='/api/student-learning-state';
let lastSyncErrorAt=0;
function localStatePayload(){
  const p=P();
  const chapter_progress={};
  for(const [key,value] of Object.entries(p.selesai||{})){
    if(/^bab[1-4]$/.test(key)&&Array.isArray(value))
      chapter_progress[key]=[...new Set(value.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=500))];
  }
  return {
    preferences:{gaya:['visual','auditori','kinestetik','baca'].includes(p.gaya)?p.gaya:'visual',level:[1,2,3].includes(Number(p.level))?Number(p.level):2},
    chapter_progress
  };
}
function scheduleStudentStateSync(){
  clearTimeout(syncTimer);
  syncTimer=setTimeout(()=>flushStudentStateSync(),700);
}
async function flushStudentStateSync(){
  if(!activeStudentId||!studentStateReady)return;
  if(syncInFlight){syncQueued=true;return}
  syncInFlight=true;
  try{
    const response=await fetch(STATE_API,{method:'PUT',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({state:localStatePayload()})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||`HTTP ${response.status}`);
    lastSyncErrorAt=0;
    document.documentElement.dataset.studentSync='ok';
  }catch(error){
    document.documentElement.dataset.studentSync='error';
    const now=Date.now();
    if(now-lastSyncErrorAt>15000){toast('Sinkronisasi tertunda. Periksa koneksi internet lalu coba lagi.');lastSyncErrorAt=now}
    console.warn('[Student Sync]',error.message);
  }finally{
    syncInFlight=false;
    if(syncQueued){syncQueued=false;scheduleStudentStateSync()}
  }
}
export async function hydrateStudentLearningState(){
  if(!activeStudentId)return false;
  try{
    const response=await fetch(STATE_API,{method:'GET',credentials:'same-origin',cache:'no-store',headers:{'Accept':'application/json'}});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||`HTTP ${response.status}`);
    const remote=data.state&&typeof data.state==='object'?data.state:{};
    const p=P();
    if(remote.preferences&&typeof remote.preferences==='object'){
      if(['visual','auditori','kinestetik','baca'].includes(remote.preferences.gaya))p.gaya=remote.preferences.gaya;
      if([1,2,3].includes(Number(remote.preferences.level)))p.level=Number(remote.preferences.level);
    }
    if(remote.chapter_progress&&typeof remote.chapter_progress==='object'){
      p.selesai=p.selesai||{};
      for(const [chapter,items] of Object.entries(remote.chapter_progress)){
        if(!/^bab[1-4]$/.test(chapter)||!Array.isArray(items))continue;
        const local=Array.isArray(p.selesai[chapter])?p.selesai[chapter]:[];
        p.selesai[chapter]=[...new Set([...local,...items].map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=500))];
      }
    }
    ls.set('kpa_profil',p);
    studentStateReady=true;
    document.documentElement.dataset.studentSync='ok';
    // Migrasikan progres lokal yang sudah ada ke server tanpa menghapus data lama.
    scheduleStudentStateSync();
    xpChip();
    return true;
  }catch(error){
    studentStateReady=false;
    document.documentElement.dataset.studentSync='error';
    console.warn('[Student Sync] Data server belum termuat:',error.message);
    toast('Data belajar dari server belum termuat. Progres lokal tidak dihapus.');
    return false;
  }
}
export const xpChip=()=>{const p=P(),e=$('#xpChip');if(e){const xp=serverGamificationProfile?Math.max(0,Number(serverGamificationProfile.xp_total)||0):p.xp;const level=serverGamificationProfile?Math.max(1,Number(serverGamificationProfile.level)||1):Math.floor(p.xp/100)+1;e.textContent=`Lv ${level} · ${xp} XP`;if(serverGamificationProfile){e.title='XP dan level resmi dari server';e.dataset.source='server'}else{e.title='Poin pengalaman';delete e.dataset.source}}};
export function addXP(n,badge){if(!activeStudentId)return;const p=P();p.xp+=n;if(badge&&!p.badge.includes(badge))p.badge.push(badge);saveP(p)}
let tt;export function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');e.style.cssText='position:fixed;bottom:1rem;left:50%;transform:translateX(-50%);background:var(--ok);color:#00231a;padding:.6rem 1.2rem;border-radius:99px;font-weight:700;z-index:50';document.body.append(e)}e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2200)}
export function dl(name,text,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
export const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
export function kirim(h){try{const r=ST.hook&&ST.hook(h);if(r&&typeof r.catch==='function')r.catch(()=>toast('Data belum berhasil dikirim ke server. Minta guru memeriksa koneksi.'))}catch{toast('Data belum berhasil dikirim ke server.')}if(ST.CFG?.sheetsEndpoint)fetch(ST.CFG.sheetsEndpoint,{method:'POST',mode:'no-cors',body:JSON.stringify({...h,key:ST.CFG.sheetsKey||''})}).catch(()=>toast('Pengiriman ke Google Sheets gagal.'))}
export const getP=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);
export const setP=(o,p,v)=>{const k=p.split('.'),l=k.pop();k.reduce((a,x)=>a[x],o)[l]=v};
