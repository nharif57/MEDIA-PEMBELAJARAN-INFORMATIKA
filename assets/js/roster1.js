import { supabase } from './supabase-client.js';
import { $, esc, dl, toast } from './util.js';

const E = esc;
const notice = (message, ok = false) => `<p class="msg ${ok ? 'ok' : 'no'}">${E(message)}</p>`;
const csvQ = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';

function parseCSV(source) {
  const text = String(source || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], value = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(value); value = ''; }
    else if (char === '\n') {
      row.push(value.replace(/\r$/, ''));
      if (row.some(cell => cell.trim())) rows.push(row);
      row = []; value = '';
    } else value += char;
  }
  if (value.length || row.length) {
    row.push(value.replace(/\r$/, ''));
    if (row.some(cell => cell.trim())) rows.push(row);
  }
  return rows;
}

const positiveInteger = value => /^[1-9]\d*$/.test(String(value ?? '').trim());

export async function viewRoster(nav) {
  const root = $('#main');
  root.innerHTML = nav + `<div class="card">
    <h2>Manajemen Kelas & Peserta Didik</h2>
    <p class="mut">Nomor absen unik dalam masing-masing kelas. Perpindahan kelas mempertahankan ID siswa sehingga riwayat belajarnya tetap terhubung.</p>
    <div class="tabs">
      <button class="btn sm" data-tab="siswa">Peserta didik</button>
      <button class="btn ghost sm" data-tab="kelas">Kelas</button>
      <button class="btn ghost sm" data-tab="tahun">Tahun ajaran</button>
      <button class="btn ghost sm" data-tab="impor">Impor / ekspor CSV</button>
    </div>
    <div id="roster-body" aria-live="polite">Memuat...</div>
  </div>`;

  $('#out')?.addEventListener('click', async event => {
    event.preventDefault();
    await supabase.auth.signOut();
    location.hash = '#/';
  });

  let tab = 'siswa';
  let years = [], classes = [], students = [];
  const body = $('#roster-body');

  async function load() {
    const [yearResult, classResult, studentResult] = await Promise.all([
      supabase.from('academic_years')
        .select('id,year_name,is_active,start_date,end_date')
        .order('year_name', { ascending: false }),
      supabase.from('classes')
        .select('id,class_name,academic_year_id,is_active,description')
        .order('class_name'),
      supabase.from('students')
        .select('id,class_id,student_number,full_name,is_active')
        .order('student_number')
    ]);
    for (const result of [yearResult, classResult, studentResult]) {
      if (result.error) throw result.error;
    }
    years = yearResult.data || [];
    classes = classResult.data || [];
    students = studentResult.data || [];
  }

  const yearName = id => years.find(item => item.id === id)?.year_name || 'Tahun ajaran tidak ditemukan';
  const className = id => classes.find(item => item.id === id)?.class_name || 'Kelas tidak ditemukan';
  const activeClasses = () => classes.filter(item => item.is_active !== false);

  async function refresh() {
    await draw();
  }

  async function draw() {
    document.querySelectorAll('[data-tab]').forEach(button => {
      button.className = `btn sm ${button.dataset.tab === tab ? '' : 'ghost'}`;
    });
    body.innerHTML = '<p class="mut">Memuat data...</p>';
    try { await load(); }
    catch (error) {
      body.innerHTML = notice(`Gagal memuat data: ${error.message}`);
      return;
    }

    if (tab === 'siswa') drawStudents();
    else if (tab === 'kelas') drawClasses();
    else if (tab === 'tahun') drawYears();
    else drawImportExport();
  }

  function drawStudents() {
    const available = activeClasses();
    const options = available.map(item => `<option value="${E(item.id)}">${E(item.class_name)} — ${E(yearName(item.academic_year_id))}</option>`).join('');
    const filterOptions = classes.map(item => `<option value="${E(item.id)}">${E(item.class_name)} — ${E(yearName(item.academic_year_id))}${item.is_active === false ? ' (nonaktif)' : ''}</option>`).join('');
    body.innerHTML = `
      <div class="stat"><span>${classes.length} kelas</span><span>${students.length} peserta didik</span><span>${students.filter(item => item.is_active !== false).length} aktif</span></div>
      <div class="card"><h3>Tambah peserta didik</h3>
        ${available.length ? `<form id="new-student">
          <label class="f">Kelas<select name="class_id" required>${options}</select></label>
          <div class="grid">
            <label class="f">Nomor absen<input name="student_number" type="number" min="1" step="1" required></label>
            <label class="f">Nama lengkap<input name="full_name" maxlength="150" required></label>
          </div>
          <button class="btn">Simpan peserta didik</button><div id="student-msg"></div>
        </form>` : notice('Belum ada kelas aktif. Buat atau aktifkan kelas terlebih dahulu.')}
      </div>
      <label class="f">Filter kelas<select id="class-filter"><option value="">Semua kelas</option>${filterOptions}</select></label>
      <div style="overflow:auto"><table>
        <tr><th>Kelas</th><th>Absen</th><th>Nama</th><th>Status</th><th>Aksi</th></tr>
        ${students.map(student => `<tr data-row="${E(student.id)}">
          <td>${E(className(student.class_id))}</td><td>${E(student.student_number)}</td><td>${E(student.full_name)}</td>
          <td>${student.is_active === false ? 'Nonaktif' : 'Aktif'}</td>
          <td><div class="row">
            <button class="btn ghost sm" data-edit="${E(student.id)}">Edit</button>
            <button class="btn ghost sm" data-move="${E(student.id)}">Pindah kelas</button>
            <button class="btn sm ${student.is_active === false ? 'ok' : 'bad'}" data-active="${E(student.id)}">${student.is_active === false ? 'Aktifkan' : 'Nonaktifkan'}</button>
          </div></td>
        </tr>`).join('') || '<tr><td colspan="5">Belum ada data siswa.</td></tr>'}
      </table></div>`;

    $('#class-filter').onchange = event => {
      document.querySelectorAll('[data-row]').forEach(row => {
        const student = students.find(item => item.id === row.dataset.row);
        row.hidden = !!event.target.value && student?.class_id !== event.target.value;
      });
    };

    $('#new-student')?.addEventListener('submit', async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const number = String(form.get('student_number') || '').trim();
      const name = String(form.get('full_name') || '').trim();
      if (!positiveInteger(number)) {
        $('#student-msg').innerHTML = notice('Nomor absen harus bilangan bulat positif.'); return;
      }
      if (!name) { $('#student-msg').innerHTML = notice('Nama lengkap wajib diisi.'); return; }
      const button = event.currentTarget.querySelector('button[type="submit"],button:not([type])');
      if (button) button.disabled = true;
      const { error } = await supabase.from('students').insert({
        class_id: form.get('class_id'), student_number: number, full_name: name, is_active: true
      });
      if (error) {
        $('#student-msg').innerHTML = notice(error.code === '23505' ? 'Nomor absen sudah digunakan di kelas tersebut.' : error.message);
        if (button) button.disabled = false;
      } else { toast('Peserta didik ditambahkan'); await refresh(); }
    });

    body.querySelectorAll('[data-active]').forEach(button => button.addEventListener('click', async () => {
      const student = students.find(item => item.id === button.dataset.active);
      if (!student || !confirm(`${student.is_active === false ? 'Aktifkan' : 'Nonaktifkan'} ${student.full_name}?`)) return;
      button.disabled = true;
      const { error } = await supabase.from('students').update({ is_active: student.is_active === false }).eq('id', student.id);
      if (error) { alert(error.message); button.disabled = false; }
      else await refresh();
    }));

    body.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', async () => {
      const student = students.find(item => item.id === button.dataset.edit);
      if (!student) return;
      const name = prompt('Nama lengkap:', student.full_name);
      if (name === null) return;
      const cleanName = name.trim();
      if (!cleanName) { alert('Nama lengkap tidak boleh kosong.'); return; }
      const number = prompt('Nomor absen:', student.student_number);
      if (number === null) return;
      const cleanNumber = number.trim();
      if (!positiveInteger(cleanNumber)) { alert('Nomor absen harus bilangan bulat positif.'); return; }
      const { error } = await supabase.from('students').update({ full_name: cleanName, student_number: cleanNumber }).eq('id', student.id);
      if (error) alert(error.code === '23505' ? 'Nomor absen sudah digunakan di kelas tersebut.' : error.message);
      else { toast('Data peserta didik diperbarui'); await refresh(); }
    }));

    body.querySelectorAll('[data-move]').forEach(button => button.addEventListener('click', async () => {
      const student = students.find(item => item.id === button.dataset.move);
      if (!student) return;
      const choices = available.filter(item => item.id !== student.class_id);
      if (!choices.length) { alert('Belum ada kelas aktif lain sebagai tujuan.'); return; }
      const menu = choices.map((item, index) => `${index + 1}. ${item.class_name} — ${yearName(item.academic_year_id)}`).join('\n');
      const answer = prompt(`Pindahkan ${student.full_name} ke kelas nomor berapa?\n${menu}`);
      if (answer === null) return;
      const index = Number(answer) - 1;
      if (!Number.isInteger(index) || index < 0 || index >= choices.length) { alert('Pilihan kelas tidak valid.'); return; }
      const destination = choices[index];
      const { error } = await supabase.from('students').update({ class_id: destination.id }).eq('id', student.id);
      if (error) alert(error.code === '23505' ? `Nomor absen ${student.student_number} sudah digunakan di ${destination.class_name}. Ubah nomor absen terlebih dahulu.` : error.message);
      else { toast(`Siswa dipindahkan ke ${destination.class_name}. Riwayat belajar tetap memakai ID siswa yang sama.`); await refresh(); }
    }));
  }

  function drawClasses() {
    const activeYear = years.find(item => item.is_active) || years[0];
    body.innerHTML = `
      <div class="card"><h3>Tambah kelas</h3>
        ${years.length ? `<form id="new-class">
          <label class="f">Tahun ajaran<select name="academic_year_id" required>${years.map(item => `<option value="${E(item.id)}" ${item.id === activeYear?.id ? 'selected' : ''}>${E(item.year_name)}</option>`).join('')}</select></label>
          <label class="f">Nama kelas<input name="class_name" maxlength="80" placeholder="9A" required></label>
          <label class="f">Keterangan<input name="description" maxlength="250"></label>
          <button class="btn">Tambah kelas</button>
        </form>` : notice('Tambahkan tahun ajaran terlebih dahulu.')}
      </div>
      <div style="overflow:auto"><table><tr><th>Kelas</th><th>Tahun ajaran</th><th>Jumlah siswa</th><th>Status</th><th>Aksi</th></tr>
        ${classes.map(item => `<tr><td>${E(item.class_name)}</td><td>${E(yearName(item.academic_year_id))}</td><td>${students.filter(student => student.class_id === item.id).length}</td><td>${item.is_active === false ? 'Nonaktif' : 'Aktif'}</td><td><button class="btn ghost sm" data-class="${E(item.id)}">${item.is_active === false ? 'Aktifkan' : 'Nonaktifkan'}</button></td></tr>`).join('') || '<tr><td colspan="5">Belum ada kelas.</td></tr>'}
      </table></div>`;

    $('#new-class')?.addEventListener('submit', async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const name = String(form.get('class_name') || '').trim();
      if (!name) return;
      const { error } = await supabase.from('classes').insert({
        academic_year_id: form.get('academic_year_id'), class_name: name,
        description: String(form.get('description') || '').trim() || null
      });
      if (error) alert(error.code === '23505' ? 'Kelas sudah ada pada tahun ajaran tersebut.' : error.message);
      else { toast('Kelas ditambahkan'); await refresh(); }
    });

    body.querySelectorAll('[data-class]').forEach(button => button.addEventListener('click', async () => {
      const classroom = classes.find(item => item.id === button.dataset.class);
      if (!classroom) return;
      const next = classroom.is_active === false;
      if (!confirm(`${next ? 'Aktifkan' : 'Nonaktifkan'} kelas ${classroom.class_name}?`)) return;
      const { error } = await supabase.from('classes').update({ is_active: next }).eq('id', classroom.id);
      if (error) alert(error.message); else await refresh();
    }));
  }

  function drawYears() {
    body.innerHTML = `
      <div class="card"><h3>Tambah tahun ajaran</h3><form id="new-year">
        <label class="f">Nama tahun ajaran<input name="year_name" maxlength="20" placeholder="2027/2028" required></label>
        <div class="grid"><label class="f">Tanggal mulai<input name="start_date" type="date"></label><label class="f">Tanggal selesai<input name="end_date" type="date"></label></div>
        <button class="btn">Tambah tahun ajaran</button>
      </form></div>
      <div style="overflow:auto"><table><tr><th>Tahun ajaran</th><th>Status</th><th>Aksi</th></tr>
        ${years.map(item => `<tr><td>${E(item.year_name)}</td><td>${item.is_active ? 'Aktif' : 'Tidak aktif'}</td><td>${item.is_active ? '—' : `<button class="btn sm" data-year="${E(item.id)}">Jadikan aktif</button>`}</td></tr>`).join('') || '<tr><td colspan="3">Belum ada tahun ajaran.</td></tr>'}
      </table></div>
      <p class="mut">Pengaktifan tahun ajaran dilakukan berurutan. Jika langkah kedua gagal, sistem berusaha mengaktifkan kembali tahun ajaran sebelumnya.</p>`;

    $('#new-year').addEventListener('submit', async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const name = String(form.get('year_name') || '').trim();
      const start = form.get('start_date') || null;
      const end = form.get('end_date') || null;
      if (!name) return;
      if (start && end && end < start) { alert('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.'); return; }
      const { error } = await supabase.from('academic_years').insert({ year_name: name, start_date: start, end_date: end, is_active: false });
      if (error) alert(error.code === '23505' ? 'Tahun ajaran tersebut sudah terdaftar.' : error.message);
      else { toast('Tahun ajaran ditambahkan'); await refresh(); }
    });

    body.querySelectorAll('[data-year]').forEach(button => button.addEventListener('click', async () => {
      if (!confirm('Jadikan tahun ajaran ini aktif?')) return;
      const previous = years.find(item => item.is_active);
      const targetId = button.dataset.year;
      if (previous?.id === targetId) return;
      button.disabled = true;
      const deactivate = await supabase.from('academic_years').update({ is_active: false }).eq('is_active', true);
      if (deactivate.error) { alert(deactivate.error.message); button.disabled = false; return; }
      const activate = await supabase.from('academic_years').update({ is_active: true }).eq('id', targetId);
      if (activate.error) {
        if (previous) {
          const rollback = await supabase.from('academic_years').update({ is_active: true }).eq('id', previous.id);
          if (rollback.error) alert(`Gagal mengaktifkan tahun ajaran dan pemulihan otomatis juga gagal: ${rollback.error.message}. Segera periksa status tahun ajaran di Supabase.`);
        }
        alert(activate.error.message);
        button.disabled = false;
      } else { toast('Tahun ajaran aktif diperbarui'); await refresh(); }
    }));
  }

  function drawImportExport() {
    const classOptions = classes.map(item => `<option value="${E(item.id)}">${E(item.class_name)} — ${E(yearName(item.academic_year_id))}</option>`).join('');
    body.innerHTML = `
      <div class="card"><h3>Impor peserta didik dari CSV</h3>
        <p class="mut">Header wajib: <code>class_name,student_number,full_name</code>. Nomor absen harus bilangan bulat positif dan nama kelas harus cocok dengan kelas aktif.</p>
        <input id="csv-file" type="file" accept=".csv,text/csv"><div id="preview"></div>
      </div>
      <div class="card"><h3>Ekspor data peserta didik</h3>
        <label class="f">Kelas<select id="export-class"><option value="">Semua kelas</option>${classOptions}</select></label>
        <button class="btn" id="export">Unduh CSV</button>
      </div>`;

    $('#csv-file').addEventListener('change', async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      const rows = parseCSV(await file.text());
      if (rows.length < 2) { $('#preview').innerHTML = notice('File CSV kosong atau hanya berisi header.'); return; }
      const headers = rows.shift().map(value => value.trim().toLowerCase());
      const indexes = ['class_name', 'student_number', 'full_name'].map(header => headers.indexOf(header));
      if (indexes.some(index => index < 0)) { $('#preview').innerHTML = notice('Header wajib: class_name,student_number,full_name.'); return; }

      const seen = new Set(), valid = [], invalid = [];
      rows.forEach((row, index) => {
        const classLabel = String(row[indexes[0]] || '').trim();
        const number = String(row[indexes[1]] || '').trim();
        const name = String(row[indexes[2]] || '').trim();
        const classroom = classes.find(item => item.is_active !== false && item.class_name.toLowerCase() === classLabel.toLowerCase());
        const key = `${classroom?.id || classLabel.toLowerCase()}|${number}`;
        let reason = '';
        if (!classroom) reason = 'Kelas tidak ditemukan atau nonaktif';
        else if (!positiveInteger(number)) reason = 'Nomor absen tidak valid';
        else if (!name) reason = 'Nama kosong';
        else if (seen.has(key)) reason = 'Duplikat dalam file';
        else if (students.some(student => student.class_id === classroom.id && String(student.student_number) === number)) reason = 'Nomor absen sudah terdaftar';
        if (reason) invalid.push(`Baris ${index + 2}: ${reason}`);
        else { seen.add(key); valid.push({ class_id: classroom.id, student_number: number, full_name: name, is_active: true }); }
      });

      if (valid.length > 500) { $('#preview').innerHTML = notice('Maksimal 500 siswa per sekali impor. Pecah file menjadi beberapa bagian agar proses lebih aman.'); return; }
      $('#preview').innerHTML = `<p><strong>${valid.length} baris valid</strong>; ${invalid.length} bermasalah.</p>
        ${invalid.length ? `<ul>${invalid.slice(0, 30).map(item => `<li>${E(item)}</li>`).join('')}</ul>${invalid.length > 30 ? `<p class="mut">Dan ${invalid.length - 30} baris lainnya.</p>` : ''}` : ''}
        <button class="btn" id="save-import" ${valid.length ? '' : 'disabled'}>Simpan ${valid.length} siswa valid</button><div id="import-msg"></div>`;

      $('#save-import')?.addEventListener('click', async buttonEvent => {
        const button = buttonEvent.currentTarget;
        button.disabled = true;
        const { error } = await supabase.from('students').insert(valid);
        if (error) {
          $('#import-msg').innerHTML = notice(error.code === '23505' ? 'Impor dibatalkan oleh database karena ada nomor absen yang sudah digunakan. Periksa data lalu coba kembali.' : error.message);
          button.disabled = false;
        } else {
          $('#preview').innerHTML = notice(`${valid.length} siswa berhasil diimpor.`, true);
          toast('Impor selesai');
          await load();
        }
      });
    });

    $('#export').addEventListener('click', () => {
      const classId = $('#export-class').value;
      const list = students.filter(student => !classId || student.class_id === classId);
      const rows = [
        ['class_name', 'student_number', 'full_name', 'is_active'],
        ...list.map(student => [className(student.class_id), student.student_number, student.full_name, student.is_active !== false])
      ];
      dl('data-peserta-didik.csv', '\uFEFF' + rows.map(row => row.map(csvQ).join(',')).join('\r\n'));
    });
  }

  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    tab = button.dataset.tab;
    draw();
  }));
  await draw();
}
