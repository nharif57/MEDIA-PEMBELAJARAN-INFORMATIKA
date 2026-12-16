// Tempel di Google Apps Script (script.google.com) yang terhubung ke Google Sheet Anda.
// Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone. Salin URL /exec ke area guru > Situs.
const KEY='GANTI_DENGAN_KUNCI_RAHASIA'; // samakan dengan "Kunci rahasia" di area guru
function sheet_(){const ss=SpreadsheetApp.getActiveSpreadsheet();let s=ss.getSheetByName('Hasil');if(!s){s=ss.insertSheet('Hasil');s.appendRow(['waktu','nama','kelas','bab','mode','skor','benar','total','pelanggaran','detail','esai','jawaban'])}return s}
function doPost(e){try{const d=JSON.parse(e.postData.contents);if(d.key!==KEY)return ContentService.createTextOutput('x');
  sheet_().appendRow([d.waktu,d.nama,d.kelas,d.bab,d.mode,d.skor||'',d.benar||'',d.total||'',d.pelanggaran||0,JSON.stringify(d.detail||[]),JSON.stringify(d.esai||[]),JSON.stringify(d.jawaban||{})]);
  return ContentService.createTextOutput('ok')}catch(err){return ContentService.createTextOutput('err')}}
function doGet(e){if(!e.parameter||e.parameter.key!==KEY)return ContentService.createTextOutput('[]').setMimeType(ContentService.MimeType.JSON);
  const v=sheet_().getDataRange().getValues(),h=v.shift(),p=x=>{try{return JSON.parse(x)}catch(_){return x}};
  const out=v.map(r=>{const o={};h.forEach((k,i)=>o[k]=['detail','esai','jawaban'].includes(k)?p(r[i]):r[i]);return o});
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON)}
