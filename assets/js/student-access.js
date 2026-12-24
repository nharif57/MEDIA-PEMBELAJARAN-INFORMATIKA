import {$,esc,P,saveP,toast,xpChip,setStudentContext,clearStudentContext,hydrateStudentLearningState} from './util.js';

let authenticatedStudent = null;
let sessionCheckPromise = null;
let sessionCheckedAt = 0;
const SESSION_CHECK_TTL = 8000;
export const isStudentAuthenticated = () => !!authenticatedStudent;
export const getAuthenticatedStudent = () => authenticatedStudent;
export async function initializeStudentSession({force=false}={}){
  const now=Date.now();
  if(!force&&sessionCheckPromise)return sessionCheckPromise;
  if(!force&&sessionCheckedAt&&now-sessionCheckedAt<SESSION_CHECK_TTL)return authenticatedStudent;
  sessionCheckPromise=(async()=>{
    try{
      const data=await request(API.session,{method:'GET'});
      if(data.authenticated&&data.student){
        const changed=authenticatedStudent?.id!==data.student.id;
        authenticatedStudent=data.student;
        sessionCheckedAt=Date.now();
        if(changed)setStudentContext(data.student.id);
        const p=P();
        p.nama=data.student.full_name;p.kelas=data.student.class_name;
        p.student_id=data.student.id;p.student_number=String(data.student.student_number);p.student_verified=true;
        saveP(p);
        // Sinkronisasi progres tidak menghalangi tampilan konfirmasi/halaman utama.
        if(changed)hydrateStudentLearningState().catch(error=>console.warn('[Student Sync]',error.message));
        return data.student;
      }
    }catch(error){console.warn('[Student Access] Sesi awal:',error.message)}
    authenticatedStudent=null;sessionCheckedAt=Date.now();clearStudentContext();xpChip();return null;
  })();
  try{return await sessionCheckPromise}finally{sessionCheckPromise=null}
}

const API={
  classes:'/api/student-classes',
  login:'/api/student-login',
  session:'/api/student-session',
  logout:'/api/student-logout'
};

async function request(url,options={}){
  const response=await fetch(url,{
    cache:'no-store',
    credentials:'same-origin',
    ...options,
    headers:{Accept:'application/json',...(options.headers||{})}
  });
  let data={};
  try{data=await response.json()}catch{}
  if(!response.ok)throw new Error(data.error||`Permintaan gagal (HTTP ${response.status}).`);
  return data;
}

function status(message,type=''){
  const el=$('#sa-login-status');
  if(!el)return;
  el.textContent=message;
  el.className=`student-access-status ${type}`.trim();
}

function renderLogin(classes,message=''){
  $('#main').innerHTML=`
    <div class="student-access-wrap">
      <div class="student-access-brand">
        <img src="assets/img/icon.jpg" alt="Logo KELAS PAK ARIF">
        <div><h1 style="margin:0">Ruang Belajar Siswa</h1><p class="mut" style="margin:0">Masuk ke perjalanan belajarmu</p></div>
      </div>
      <section class="card">
        <h2>Selamat datang!</h2>
        <p class="mut">Gunakan kelas, nomor absen, dan PIN yang diberikan gurumu. Kamu tidak perlu membuat akun atau kata sandi pribadi.</p>
        <form id="sa-login-form" class="student-access-form" autocomplete="on">
          <label for="sa-class-select">Pilih kelas</label>
          <select id="sa-class-select" required>
            <option value="">Pilih kelasmu</option>
            ${classes.map(c=>`<option value="${esc(c.id)}">${esc(c.class_name)}</option>`).join('')}
          </select>
          <label for="sa-student-number">Nomor absen</label>
          <input id="sa-student-number" type="text" inputmode="numeric" pattern="[0-9]{1,4}" maxlength="4" autocomplete="off" placeholder="Contoh: 12" required>
          <label for="sa-student-pin">PIN kelas</label>
          <input id="sa-student-pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="current-password" placeholder="Masukkan PIN 4–8 digit" required>
          <p id="sa-login-status" class="student-access-status" role="status" aria-live="polite">${esc(message)}</p>
          <button class="btn" id="sa-login-submit" type="submit">Masuk ke Ruang Belajar <span aria-hidden="true">→</span></button>
        </form>
      </section>
      <div class="student-access-note"><strong>🔒 Akses aman</strong><br>Identitasmu dicocokkan dengan data kelas yang dikelola guru. Jangan bagikan PIN kelas kepada orang di luar kelasmu.</div>
      <p class="mut" style="text-align:center;margin-top:1rem"><a href="#/">← Kembali ke beranda</a></p>
    </div>`;

  const form=$('#sa-login-form');
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=$('#sa-login-submit');
    const classId=$('#sa-class-select').value;
    const studentNumber=$('#sa-student-number').value.trim();
    const pin=$('#sa-student-pin').value.trim();
    if(!classId||!/^\d{1,4}$/.test(studentNumber)||!/^\d{4,8}$/.test(pin)){
      status('Periksa kembali kelas, nomor absen, dan PIN.','error');
      return;
    }
    button.disabled=true;
    button.textContent='Memeriksa identitas...';
    status('Sedang mencocokkan data dengan sekolah...');
    try{
      const data=await request(API.login,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({class_id:classId,student_number:studentNumber,pin})
      });
      if(!data.ok||!data.student)throw new Error('Server belum mengembalikan identitas siswa.');
      const student=data.student;
      authenticatedStudent=student;
      setStudentContext(student.id);
      // Tampilkan konfirmasi login segera; sinkronisasi progres berjalan di belakang.
      hydrateStudentLearningState().catch(error=>console.warn('[Student Sync]',error.message));
      sessionCheckedAt=Date.now();
      const profile=P();
      profile.nama=student.full_name;
      profile.kelas=student.class_name;
      profile.student_id=student.id;
      profile.student_number=String(student.student_number);
      profile.student_verified=true;
      saveP(profile);
      sessionStorage.setItem('kpa_student_display',JSON.stringify({
        id:student.id,name:student.full_name,className:student.class_name,number:String(student.student_number)
      }));
      renderAuthenticated(student);
    }catch(error){
      status(error.message||'Login belum berhasil. Coba kembali.','error');
      button.disabled=false;
      button.textContent='Masuk ke Ruang Belajar →';
      $('#sa-student-pin').value='';
    }
  });
}

function renderAuthenticated(student){
  $('#main').innerHTML=`
    <div class="student-access-wrap">
      <div class="student-access-brand">
        <img src="assets/img/icon.jpg" alt="Logo KELAS PAK ARIF">
        <div><h1 style="margin:0">Berhasil masuk!</h1><p class="mut" style="margin:0">Identitas belajarmu sudah terverifikasi</p></div>
      </div>
      <section class="card">
        <p class="mut">Selamat belajar,</p>
        <h2>${esc(student.full_name)}</h2>
        <div class="grid">
          <div><small class="mut">Kelas</small><h3>${esc(student.class_name)}</h3></div>
          <div><small class="mut">Nomor absen</small><h3>${esc(student.student_number)}</h3></div>
          <div><small class="mut">Tahun ajaran</small><h3>${esc(student.academic_year||'')}</h3></div>
        </div>
        <div class="student-access-note">Sesi belajar aktif pada perangkat ini. Jangan gunakan perangkat bersama tanpa keluar setelah selesai belajar.</div>
        <div class="student-access-actions">
          <a class="btn" href="#/">Mulai belajar →</a>
          <button class="btn ghost" id="sa-logout" type="button">Keluar dari sesi</button>
        </div>
      </section>
    </div>`;
  $('#sa-logout').addEventListener('click',logout);
}

async function logout(){
  const button=$('#sa-logout');
  if(button){button.disabled=true;button.textContent='Mengakhiri sesi...'}
  try{
    await request(API.logout,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  }catch(error){
    status(error.message||'Sesi belum dapat diakhiri di server.','error');
    if(button){button.disabled=false;button.textContent='Keluar dari sesi'}
    return;
  }
  authenticatedStudent=null;
  sessionCheckPromise=null;
  sessionCheckedAt=0;
  sessionStorage.removeItem('kpa_student_display');
  clearStudentContext();
  xpChip();
  toast('Kamu sudah keluar dari sesi belajar.');
  location.hash='#/student-access';
}

export async function viewStudentAccess(){
  $('#side').innerHTML='';
  $('#main').innerHTML='<div class="card"><p class="mut">Memeriksa sesi dan menyiapkan akses siswa...</p></div>';
  const currentStudent=await initializeStudentSession();
  if(currentStudent){
    sessionStorage.setItem('kpa_student_display',JSON.stringify({id:currentStudent.id,name:currentStudent.full_name,className:currentStudent.class_name,number:String(currentStudent.student_number)}));
    return renderAuthenticated(currentStudent);
  }
  try{
    const data=await request(API.classes,{method:'GET'});
    renderLogin(Array.isArray(data.classes)?data.classes:[]);
    if(!data.classes?.length)status('Belum ada kelas aktif pada tahun ajaran aktif. Hubungi guru.','error');
  }catch(error){
    renderLogin([]);
    status(error.message||'Daftar kelas belum dapat dimuat. Muat ulang halaman.','error');
  }
}
