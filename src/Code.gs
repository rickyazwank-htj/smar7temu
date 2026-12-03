/**
 * SMAR7Temu — Sistem Temujanji Staf
 * Staf imbas QR → isi borang → ketua dapat noti → ketua semak jadual & sahkan
 * → staf dapat noti melalui emel dan/atau WhatsApp.
 *
 * Backend : Google Sheet (helaian "Temujanji" & "Tetapan")
 * Deploy  : Deploy > New deployment > Web app
 *           Execute as: Me | Who has access: Anyone
 */

const SHEET_REQ = 'Temujanji';
const SHEET_CFG = 'Tetapan';
const SHEET_HDR = 'Kehadiran';
const SHEET_VIS = 'Pelawat';
const VIS_HEADERS = ['Masa', 'Tarikh', 'Jam', 'Nama', 'Telefon', 'Kategori', 'Tujuan', 'Catatan', 'ID Temujanji'];
const HDR_HEADERS = ['Nama', 'Jawatan', 'Status', 'Catatan', 'Hingga', 'Susunan'];
const STATUS_HDR = ['Hadir', 'Cuti', 'Kursus', 'Mesyuarat', 'Tugas Luar'];

const HEADERS = ['ID', 'Dihantar', 'Nama', 'No Staf', 'Jawatan / Unit', 'Telefon', 'Emel', 'Tujuan', 'Butiran',
  'Tarikh Diminta', 'Masa Diminta', 'Status', 'Tarikh Sah', 'Masa Sah', 'Catatan Ketua', 'Dikemaskini', 'Noti Staf'];
const KEYS = ['id', 'dihantar', 'nama', 'noStaf', 'unit', 'telefon', 'emel', 'tujuan', 'butiran',
  'tarikhMinta', 'masaMinta', 'status', 'tarikhSah', 'masaSah', 'catatan', 'dikemaskini', 'notiStaf'];
const COL = {};
KEYS.forEach((k, i) => (COL[k] = i + 1));

const ST = { WAIT: 'Menunggu', OK: 'Disahkan', NO: 'Ditolak', DONE: 'Selesai' };

const DEFAULTS = [
  ['NAMA_UNIT', 'Unit Penyeliaan Penolong Pegawai Perubatan HTJS', 'Nama yang dipapar pada borang & poster QR'],
  ['NAMA_KETUA', 'Ketua Unit', 'Nama / jawatan ketua'],
  ['EMEL_KETUA', '', 'Emel ketua untuk noti (lebih dari satu: pisah dengan koma)'],
  ['TELEFON_KETUA', '', 'No WhatsApp ketua (cth 60123456789) — guna jika FONNTE_TOKEN diisi'],
  ['PIN_KETUA', '1234', 'PIN log masuk Papan Ketua — TUKAR SEGERA'],
  ['HARI_KERJA', '1,2,3,4,5', '0=Ahad 1=Isnin ... 6=Sabtu'],
  ['SLOT_MULA', '08:30', 'Slot pertama (HH:mm)'],
  ['SLOT_TAMAT', '16:30', 'Masa tamat terima temujanji (HH:mm)'],
  ['TEMPOH_SLOT_MINIT', '30', 'Panjang satu slot (minit)'],
  ['WAKTU_REHAT', '13:00-14:00', 'Slot tidak dibuka (Isnin–Khamis)'],
  ['WAKTU_REHAT_JUMAAT', '12:15-14:45', 'Slot tidak dibuka (Jumaat)'],
  ['HAD_SETIAP_SLOT', '1', 'Bilangan temujanji maksimum dalam satu slot'],
  ['HARI_TEMPAHAN_MAKS', '30', 'Berapa hari ke hadapan staf boleh memohon'],
  ['CUTI', '', 'Tarikh cuti/tutup, pisah koma (cth 2026-12-25,2027-01-01)'],
  ['TUJUAN', 'Perbincangan kerja,Kaunseling / hal peribadi,Cuti / pertukaran syif,Pengesahan dokumen,Lain-lain', 'Pilihan tujuan, pisah dengan koma'],
  ['FONNTE_TOKEN', '', 'Kosong = WhatsApp guna pautan wa.me (ketua tekan Hantar). Isi token Fonnte = WhatsApp dihantar automatik'],
  ['URL_APP', '', 'Pilihan: pautan app di GitHub Pages (cth https://rickyazwank-htj.github.io/smar7temu/). Jika diisi, QR, noti dan pautan guna alamat ini'],
  ['NTFY_TOPIK', '', 'Noti telefon percuma melalui app ntfy. Diisi automatik oleh setup(). Staf pejabat langgan topik ini dalam app ntfy'],
  ['TELEGRAM_BOT_TOKEN', '', 'Pilihan: token bot Telegram (dari @BotFather) untuk noti ke kumpulan Telegram pejabat'],
  ['TELEGRAM_CHAT_ID', '', 'Pilihan: ID kumpulan Telegram pejabat (cth -1001234567890)'],
  ['TELEFON_PEJABAT', '', 'Pilihan: no WhatsApp staf pejabat lain (pisah koma). Perlu FONNTE_TOKEN'],
  ['NOTI_TEMUJANJI', 'YA', 'YA = staf pejabat dapat noti telefon bila ada permohonan temujanji baharu'],
  ['NOTI_PELAWAT', 'YA', 'YA = staf pejabat dapat noti telefon bila pelawat daftar masuk'],
  ['TAMBAH_KALENDAR', 'YA', 'YA = temujanji yang disahkan dimasukkan ke Google Calendar pemilik skrip'],
  ['ZON_MASA', 'Asia/Kuala_Lumpur', 'Zon masa'],
  ['KATEGORI_PELAWAT', 'Staf unit ini,Staf jabatan lain,Orang awam,Pembekal / vendor', 'Kategori pelawat walk-in, pisah koma'],
  ['TUJUAN_PELAWAT', 'Hantar / ambil dokumen,Pertanyaan,Tuntutan / kewangan,Cuti / pertukaran syif,Temujanji yang telah disahkan,Lain-lain', 'Tujuan datang ke pejabat (daftar masuk), pisah koma'],
  ['TAJUK_TV', 'Selamat Datang', 'Tajuk besar pada paparan TV'],
  ['VIDEO_TV', '', 'Pautan/ID YouTube video atau playlist untuk TV (pisah dengan koma)'],
  ['PENGUMUMAN_TV', 'Imbas kod QR untuk sebarang urusan atau temujanji dengan unit ini,Sila beratur dan tunggu giliran anda', 'Teks bergerak di bawah TV (pisah dengan koma)']
];

const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

/* ------------------------------------------------------------------ */
/* Menu & persediaan                                                   */
/* ------------------------------------------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('SMAR7Temu')
    .addItem('1. Sediakan helaian', 'setup')
    .addItem('2. Uji emel kepada ketua', 'ujiEmelKetua')
    .addToUi();
}

function setup() {
  const ss = SpreadsheetApp.getActive();

  const sh = ss.getSheetByName(SHEET_REQ) || ss.insertSheet(SHEET_REQ);
  sh.getRange(1, 1, sh.getMaxRows(), HEADERS.length).setNumberFormat('@');
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight('bold').setBackground('#111114').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    sh.setColumnWidth(3, 200);
    sh.setColumnWidth(9, 260);
  }

  const hdr = ss.getSheetByName(SHEET_HDR) || ss.insertSheet(SHEET_HDR);
  if (hdr.getLastRow() === 0) {
    hdr.getRange(1, 1, hdr.getMaxRows(), HDR_HEADERS.length).setNumberFormat('@');
    hdr.getRange(1, 1, 1, HDR_HEADERS.length).setValues([HDR_HEADERS])
      .setFontWeight('bold').setBackground('#F97316').setFontColor('#FFFFFF');
    hdr.getRange(2, 1, 3, HDR_HEADERS.length).setValues([
      ['Contoh Nama Ketua', 'Ketua Unit', 'Hadir', '', '', '1'],
      ['Contoh Nama Staf 1', 'PPP U32', 'Cuti', '', '', '2'],
      ['Contoh Nama Staf 2', 'PPP U29', 'Kursus', 'Kursus BLS, ILKKM', '', '3']
    ]);
    hdr.setFrozenRows(1);
    hdr.setColumnWidth(1, 240);
    hdr.getRange('C2:C500').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_HDR, true).build());
  }

  const vis = ss.getSheetByName(SHEET_VIS) || ss.insertSheet(SHEET_VIS);
  if (vis.getLastRow() === 0) {
    vis.getRange(1, 1, vis.getMaxRows(), VIS_HEADERS.length).setNumberFormat('@');
    vis.getRange(1, 1, 1, VIS_HEADERS.length).setValues([VIS_HEADERS])
      .setFontWeight('bold').setBackground('#EA580C').setFontColor('#FFFFFF');
    vis.setFrozenRows(1);
    vis.setColumnWidth(4, 220);
  }

  const cfgSh = ss.getSheetByName(SHEET_CFG) || ss.insertSheet(SHEET_CFG);
  cfgSh.getRange('A:C').setNumberFormat('@');
  if (cfgSh.getLastRow() === 0) {
    cfgSh.getRange(1, 1, 1, 3).setValues([['Kunci', 'Nilai', 'Nota']])
      .setFontWeight('bold').setBackground('#F97316').setFontColor('#FFFFFF');
    cfgSh.getRange(2, 1, DEFAULTS.length, 3).setValues(DEFAULTS);
    cfgSh.setFrozenRows(1);
    cfgSh.setColumnWidth(1, 200);
    cfgSh.setColumnWidth(2, 320);
    cfgSh.setColumnWidth(3, 480);
  } else {
    const have = cfgSh.getRange(1, 1, cfgSh.getLastRow(), 1).getValues().map(r => String(r[0]).trim());
    DEFAULTS.filter(d => have.indexOf(d[0]) === -1).forEach(d => cfgSh.appendRow(d));
  }

  // Topik ntfy rawak (sukar diteka) jika belum diisi
  const keys = cfgSh.getRange(1, 1, cfgSh.getLastRow(), 2).getValues();
  const ix = keys.findIndex(r => String(r[0]).trim() === 'NTFY_TOPIK');
  if (ix > -1 && !String(keys[ix][1]).trim()) {
    cfgSh.getRange(ix + 1, 2).setNumberFormat('@').setValue('smar7temu-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12));
  }

  try {
    SpreadsheetApp.getUi().alert('SMAR7Temu sedia. Isi EMEL_KETUA & tukar PIN_KETUA di helaian "Tetapan", kemudian Deploy sebagai Web app.');
  } catch (e) { /* dijalankan dari editor */ }
}

function ujiEmelKetua() {
  const c = cfg();
  if (!c.EMEL_KETUA) throw new Error('EMEL_KETUA belum diisi di helaian Tetapan.');
  sendEmail(c.EMEL_KETUA, 'Ujian SMAR7Temu', emailShell('Ujian berjaya', 'Emel noti SMAR7Temu berfungsi.', [], null));
}

/* ------------------------------------------------------------------ */
/* Web app                                                             */
/* ------------------------------------------------------------------ */

function doGet(e) {
  const p = (e && e.parameter && e.parameter.page) || 'borang';
  const page = ['borang', 'mohon', 'masuk', 'semak', 'ketua', 'tv'].indexOf(p) >= 0 ? p : 'borang';
  const t = HtmlService.createTemplateFromFile('Index');
  t.boot = JSON.stringify({ page: page, url: appUrl(), exec: ScriptApp.getService().getUrl() });
  return t.evaluate()
    .setTitle('SMAR7Temu · Temujanji')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ------------------------------------------------------------------ */
/* Utiliti                                                             */
/* ------------------------------------------------------------------ */

/** Alamat app untuk pengguna: GitHub Pages (URL_APP) jika diisi, jika tidak pautan /exec. */
function appUrl() {
  let u = '';
  try { u = String(cfg().URL_APP || '').trim(); } catch (e) { /* belum setup */ }
  if (/^https:\/\//.test(u)) return u.replace(/[?#].*$/, '').replace(/\/?$/, '/');
  return ScriptApp.getService().getUrl();
}

let _cfg = null;
function cfg() {
  if (_cfg) return _cfg;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_CFG);
  if (!sh) throw new Error('Sistem belum disediakan. Jalankan setup() dahulu.');
  const o = {};
  DEFAULTS.forEach(d => (o[d[0]] = d[1]));
  sh.getDataRange().getDisplayValues().slice(1).forEach(r => {
    if (r[0]) o[String(r[0]).trim()] = String(r[1]).trim();
  });
  _cfg = o;
  return o;
}

function tz() { return cfg().ZON_MASA || 'Asia/Kuala_Lumpur'; }
function pad(n) { return String(n).padStart(2, '0'); }
function now() {
  const d = new Date();
  return {
    date: Utilities.formatDate(d, tz(), 'yyyy-MM-dd'),
    time: Utilities.formatDate(d, tz(), 'HH:mm'),
    stamp: Utilities.formatDate(d, tz(), 'yyyy-MM-dd HH:mm')
  };
}
function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function dow(iso) { return new Date(iso + 'T12:00:00Z').getUTCDay(); }
function labelDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00Z');
  if (isNaN(d)) return iso;
  return HARI[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}
function toMin(s) {
  const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}
function fromMin(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }

function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = '6' + d;
  else if (d.startsWith('1')) d = '60' + d;
  return d;
}

function clean(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max || 200); }

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Senarai slot untuk satu tarikh, tolak waktu rehat. */
function slotsFor(iso) {
  const c = cfg();
  const step = Math.max(5, Number(c.TEMPOH_SLOT_MINIT) || 30);
  const start = toMin(c.SLOT_MULA), end = toMin(c.SLOT_TAMAT);
  const rehatStr = dow(iso) === 5 ? c.WAKTU_REHAT_JUMAAT : c.WAKTU_REHAT;
  const rm = String(rehatStr || '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
  const rs = rm ? toMin(rm[1]) : -1, re = rm ? toMin(rm[2]) : -1;
  const out = [];
  if (isNaN(start) || isNaN(end)) return out;
  for (let m = start; m + step <= end; m += step) {
    const overlap = rs >= 0 && m < re && m + step > rs;
    if (!overlap) out.push(fromMin(m));
  }
  return out;
}

function workdays() { return String(cfg().HARI_KERJA).split(',').map(s => Number(s.trim())).filter(n => !isNaN(n)); }
function cutiList() { return String(cfg().CUTI || '').split(',').map(s => s.trim()).filter(Boolean); }

function isBookable(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const t = now().date;
  const max = addDays(t, Number(cfg().HARI_TEMPAHAN_MAKS) || 30);
  return iso >= t && iso <= max && workdays().indexOf(dow(iso)) >= 0 && cutiList().indexOf(iso) < 0;
}

function bookableDates() {
  const t = now().date, n = Number(cfg().HARI_TEMPAHAN_MAKS) || 30, out = [];
  for (let i = 0; i <= n; i++) {
    const iso = addDays(t, i);
    if (isBookable(iso) && slotsFor(iso).length) out.push(iso);
  }
  return out;
}

function sheetReq() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_REQ);
  if (!sh) throw new Error('Sistem belum disediakan. Jalankan setup() dahulu.');
  return sh;
}

function readAll() {
  const sh = sheetReq();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, KEYS.length).getDisplayValues()
    .map((r, i) => {
      const o = { _row: i + 2 };
      KEYS.forEach((k, j) => (o[k] = r[j]));
      return o;
    })
    .filter(o => o.id);
}

function eff(o) { return { date: o.tarikhSah || o.tarikhMinta, time: o.masaSah || o.masaMinta }; }

/** Kiraan tempahan per slot pada satu tarikh (Menunggu + Disahkan). */
function loadFor(iso, rows, excludeId) {
  const counts = {};
  rows.forEach(o => {
    if (o.id === excludeId) return;
    if (o.status !== ST.WAIT && o.status !== ST.OK) return;
    const e = eff(o);
    if (e.date === iso) counts[e.time] = (counts[e.time] || 0) + 1;
  });
  return counts;
}

/* ------------------------------------------------------------------ */
/* API awam (staf)                                                     */
/* ------------------------------------------------------------------ */

function getPublicConfig() {
  const c = cfg();
  return {
    unit: c.NAMA_UNIT,
    ketua: c.NAMA_KETUA,
    tujuan: String(c.TUJUAN).split(',').map(s => s.trim()).filter(Boolean),
    dates: bookableDates().map(iso => ({ iso: iso, label: labelDate(iso), dow: dow(iso) })),
    cap: Math.max(1, Number(c.HAD_SETIAP_SLOT) || 1),
    today: now().date,
    kategori: listCfg('KATEGORI_PELAWAT'),
    tujuanPelawat: listCfg('TUJUAN_PELAWAT')
  };
}

function listCfg(k) { return String(cfg()[k] || '').split(',').map(s => s.trim()).filter(Boolean); }

/* ------------------------------------------------------------------ */
/* Daftar masuk pelawat (walk-in)                                      */
/* ------------------------------------------------------------------ */

function sheetVis() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_VIS);
  if (!sh) throw new Error('Helaian Pelawat belum ada. Jalankan setup() semula.');
  return sh;
}

function checkIn(f) {
  f = f || {};
  const d = {
    nama: clean(f.nama, 120), telefon: normPhone(f.telefon), kategori: clean(f.kategori, 60),
    tujuan: clean(f.tujuan, 80), catatan: clean(f.catatan, 300), idTj: clean(f.idTj, 30).toUpperCase()
  };
  if (d.nama.length < 2) throw new Error('Sila isi nama.');
  if (listCfg('KATEGORI_PELAWAT').indexOf(d.kategori) < 0) throw new Error('Sila pilih kategori.');
  if (listCfg('TUJUAN_PELAWAT').indexOf(d.tujuan) < 0) throw new Error('Sila pilih tujuan.');

  // elak daftar berganda (nama sama dalam 10 minit)
  const cache = CacheService.getScriptCache();
  const dk = 'ci_' + Utilities.base64EncodeWebSafe(d.nama.toLowerCase()).slice(0, 200);
  if (cache.get(dk)) throw new Error('Anda sudah mendaftar masuk sebentar tadi. Terima kasih!');

  let tjNote = '';
  if (d.idTj) {
    const o = readAll().find(r => r.id.toUpperCase() === d.idTj);
    if (!o) tjNote = 'ID tidak dijumpai';
    else {
      const e = eff(o);
      tjNote = o.status + (e.date === now().date ? ' · hari ini ' + e.time : ' · ' + labelDate(e.date) + ' ' + e.time);
    }
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let no;
  try {
    const sh = sheetVis(), n = now();
    sh.appendRow([n.stamp, n.date, n.time.slice(0, 2), d.nama, d.telefon, d.kategori, d.tujuan, d.catatan, d.idTj ? d.idTj + (tjNote ? ' (' + tjNote + ')' : '') : '']);
    SpreadsheetApp.flush();
    no = visitorsOn(n.date);
  } finally {
    lock.releaseLock();
  }
  cache.put(dk, '1', 600);
  if (yes(cfg().NOTI_PELAWAT)) {
    notifyOffice('Pelawat #' + no + ' · ' + d.nama,
      d.tujuan + ' · ' + d.kategori + (d.idTj ? '\nTemujanji ' + d.idTj + (tjNote ? ' (' + tjNote + ')' : '') : '') + (d.catatan ? '\n' + d.catatan : ''),
      appUrl() + '?page=ketua', 'door', 'default', false);
  }
  return { no: no, masa: now().time, nama: d.nama, tujuan: d.tujuan, tjNote: tjNote };
}

function readVisitors(days) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_VIS);
  if (!sh || sh.getLastRow() < 2) return [];
  const from = addDays(now().date, -(days || 400));
  const last = sh.getLastRow(), start = Math.max(2, last - 6000);
  return sh.getRange(start, 1, last - start + 1, VIS_HEADERS.length).getDisplayValues()
    .filter(r => r[1] >= from)
    .map(r => ({ masa: r[0], tarikh: r[1], jam: r[2], nama: r[3], kategori: r[5], tujuan: r[6], catatan: r[7], idTj: r[8] }));
}

function visitorsOn(iso) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_VIS);
  if (!sh || sh.getLastRow() < 2) return 0;
  const last = sh.getLastRow(), start = Math.max(2, last - 1500);
  return sh.getRange(start, 2, last - start + 1, 1).getDisplayValues().filter(r => r[0] === iso).length;
}

function getSlotLoad(iso) {
  if (!isBookable(iso)) return { slots: [], taken: {}, closed: [], cap: 1 };
  const n = now();
  const slots = slotsFor(iso);
  const closed = iso === n.date ? slots.filter(s => toMin(s) <= toMin(n.time) + 15) : [];
  return {
    slots: slots,
    taken: loadFor(iso, readAll()),
    closed: closed,
    cap: Math.max(1, Number(cfg().HAD_SETIAP_SLOT) || 1)
  };
}

function submitRequest(f) {
  f = f || {};
  const c = cfg();
  const d = {
    nama: clean(f.nama, 120),
    noStaf: clean(f.noStaf, 40),
    unit: clean(f.unit, 120),
    telefon: normPhone(f.telefon),
    emel: clean(f.emel, 120).toLowerCase(),
    tujuan: clean(f.tujuan, 80),
    butiran: clean(f.butiran, 600),
    tarikh: clean(f.tarikh, 10),
    masa: clean(f.masa, 5)
  };

  if (d.nama.length < 3) throw new Error('Sila isi nama penuh.');
  if (d.telefon.length < 10 || d.telefon.length > 13) throw new Error('No telefon tidak sah.');
  if (d.emel && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.emel)) throw new Error('Format emel tidak sah.');
  if (!d.tujuan) throw new Error('Sila pilih tujuan temujanji.');
  if (!isBookable(d.tarikh)) throw new Error('Tarikh dipilih tidak dibuka untuk temujanji.');
  const sl = getSlotLoad(d.tarikh);
  if (sl.slots.indexOf(d.masa) < 0 || sl.closed.indexOf(d.masa) >= 0) throw new Error('Slot masa tidak sah atau sudah berlalu.');

  // had spam ringkas: 3 permohonan sejam bagi satu nombor
  const cache = CacheService.getScriptCache();
  const rk = 'rl_' + d.telefon;
  const cnt = Number(cache.get(rk) || 0);
  if (cnt >= 3) throw new Error('Terlalu banyak permohonan dari nombor ini. Cuba lagi sejam lagi.');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let id, n;
  try {
    const rows = readAll();
    const taken = loadFor(d.tarikh, rows)[d.masa] || 0;
    if (taken >= sl.cap) throw new Error('Maaf, slot ' + d.masa + ' baru sahaja penuh. Sila pilih slot lain.');
    const dup = rows.some(o => o.telefon === d.telefon && o.status === ST.WAIT && eff(o).date === d.tarikh);
    if (dup) throw new Error('Anda sudah ada permohonan menunggu pada tarikh ini.');

    const sh = sheetReq();
    n = now();
    id = 'TJ-' + n.date.slice(2).replace(/-/g, '') + '-' + String(sh.getLastRow()).padStart(4, '0');
    const row = {
      id: id, dihantar: n.stamp, nama: d.nama, noStaf: d.noStaf, unit: d.unit, telefon: d.telefon, emel: d.emel,
      tujuan: d.tujuan, butiran: d.butiran, tarikhMinta: d.tarikh, masaMinta: d.masa, status: ST.WAIT,
      tarikhSah: '', masaSah: '', catatan: '', dikemaskini: n.stamp, notiStaf: ''
    };
    sh.appendRow(KEYS.map(k => row[k]));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  cache.put(rk, String(cnt + 1), 3600);

  // Noti kepada ketua
  const url = appUrl() + '?page=ketua';
  const lines = [
    ['ID', id], ['Nama', d.nama], ['No Staf', d.noStaf || '-'], ['Jawatan / Unit', d.unit || '-'],
    ['Telefon', '+' + d.telefon], ['Tujuan', d.tujuan], ['Butiran', d.butiran || '-'],
    ['Tarikh diminta', labelDate(d.tarikh)], ['Masa diminta', d.masa]
  ];
  sendEmail(c.EMEL_KETUA, '[Temujanji baharu] ' + d.nama + ' · ' + labelDate(d.tarikh) + ' ' + d.masa,
    emailShell('Permohonan temujanji baharu', 'Seorang staf memohon temujanji dan menunggu pengesahan anda.', lines, { text: 'Buka Papan Ketua', url: url }));
  if (yes(c.NOTI_TEMUJANJI)) {
    notifyOffice('Temujanji baharu · ' + d.nama,
      d.tujuan + '\n' + labelDate(d.tarikh) + ', ' + d.masa + (d.unit ? '\n' + d.unit : '') + '\nID ' + id,
      url, 'calendar', 'high', true);
  }
  if (c.TELEFON_KETUA) {
    sendWA(normPhone(c.TELEFON_KETUA),
      '*Temujanji baharu* (' + id + ')\n' + d.nama + (d.unit ? ' — ' + d.unit : '') + '\n' + d.tujuan +
      '\n' + labelDate(d.tarikh) + ', ' + d.masa + '\n\nSahkan di: ' + url);
  }

  return { id: id, nama: d.nama, tujuan: d.tujuan, tarikh: d.tarikh, tarikhLabel: labelDate(d.tarikh), masa: d.masa, unit: c.NAMA_UNIT };
}

function checkStatus(id, last4) {
  id = clean(id, 30).toUpperCase();
  last4 = String(last4 || '').replace(/\D/g, '');
  if (!id || last4.length !== 4) throw new Error('Isi ID temujanji dan 4 digit akhir no telefon.');
  const o = readAll().find(r => r.id.toUpperCase() === id);
  if (!o || o.telefon.slice(-4) !== last4) throw new Error('Rekod tidak dijumpai. Semak semula ID dan nombor.');
  const e = eff(o);
  return {
    id: o.id, nama: o.nama, tujuan: o.tujuan, status: o.status,
    tarikhLabel: labelDate(e.date), masa: e.time,
    berubah: !!(o.tarikhSah && (o.tarikhSah !== o.tarikhMinta || o.masaSah !== o.masaMinta)),
    catatan: o.catatan
  };
}

/* ------------------------------------------------------------------ */
/* API ketua                                                           */
/* ------------------------------------------------------------------ */

function ketuaLogin(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pin_fail') || 0);
  if (fails >= 5) throw new Error('Terlalu banyak cubaan salah. Cuba lagi dalam 10 minit.');
  if (String(pin || '').trim() !== String(cfg().PIN_KETUA)) {
    cache.put('pin_fail', String(fails + 1), 600);
    throw new Error('PIN salah.');
  }
  cache.remove('pin_fail');
  const token = Utilities.getUuid();
  cache.put('k_' + token, '1', 21600);
  return token;
}

function requireKetua(token) {
  if (!token || !CacheService.getScriptCache().get('k_' + token)) throw new Error('SESI_TAMAT');
}

function getDashboard(token) {
  requireKetua(token);
  const c = cfg();
  const rows = readAll().reverse().slice(0, 1500).map(o => {
    const e = eff(o);
    delete o._row;
    o.effDate = e.date;
    o.effTime = e.time;
    return o;
  });
  const days = {};
  for (let i = -7; i <= 60; i++) {
    const iso = addDays(now().date, i);
    days[iso] = slotsFor(iso);
  }
  return {
    rows: rows,
    unit: c.NAMA_UNIT,
    ketua: c.NAMA_KETUA,
    today: now().date,
    nowTime: now().time,
    cap: Math.max(1, Number(c.HAD_SETIAP_SLOT) || 1),
    workdays: workdays(),
    cuti: cutiList(),
    slotsByDay: days,
    waAuto: !!c.FONNTE_TOKEN,
    ntfy: String(c.NTFY_TOPIK || '').trim(),
    staff: readStaff(),
    statusHdr: STATUS_HDR,
    visitors: readVisitors(400),
    url: appUrl()
  };
}

/**
 * p = { id, action: 'sahkan' | 'tolak' | 'selesai', tarikh, masa, catatan }
 */
function decide(token, p) {
  requireKetua(token);
  p = p || {};
  const c = cfg();
  const action = String(p.action);
  if (['sahkan', 'tolak', 'selesai'].indexOf(action) < 0) throw new Error('Tindakan tidak sah.');
  const catatan = clean(p.catatan, 400);

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let o, status, tarikh, masa;
  try {
    const rows = readAll();
    o = rows.find(r => r.id === p.id);
    if (!o) throw new Error('Rekod tidak dijumpai.');
    tarikh = o.tarikhSah || o.tarikhMinta;
    masa = o.masaSah || o.masaMinta;

    if (action === 'sahkan') {
      tarikh = clean(p.tarikh || o.tarikhMinta, 10);
      masa = clean(p.masa || o.masaMinta, 5);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh) || isNaN(toMin(masa))) throw new Error('Tarikh atau masa tidak sah.');
      const confirmed = {};
      rows.forEach(r => {
        if (r.id !== o.id && r.status === ST.OK && eff(r).date === tarikh) confirmed[eff(r).time] = (confirmed[eff(r).time] || 0) + 1;
      });
      if ((confirmed[masa] || 0) >= Math.max(1, Number(c.HAD_SETIAP_SLOT) || 1)) {
        throw new Error('Slot ' + masa + ' pada ' + labelDate(tarikh) + ' sudah penuh dengan temujanji yang disahkan.');
      }
      status = ST.OK;
    } else if (action === 'tolak') {
      status = ST.NO;
    } else {
      status = ST.DONE;
    }

    const sh = sheetReq();
    const n = now();
    sh.getRange(o._row, COL.status).setValue(status);
    if (action === 'sahkan') {
      sh.getRange(o._row, COL.tarikhSah).setValue(tarikh);
      sh.getRange(o._row, COL.masaSah).setValue(masa);
    }
    if (catatan || action !== 'selesai') sh.getRange(o._row, COL.catatan).setValue(catatan);
    sh.getRange(o._row, COL.dikemaskini).setValue(n.stamp);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  const res = { ok: true, status: status, emel: false, waAuto: false, waLink: '' };
  if (action === 'selesai') return res;

  // Noti kepada staf
  const changed = action === 'sahkan' && (tarikh !== o.tarikhMinta || masa !== o.masaMinta);
  let subject, intro, msg;
  const lines = [['ID', o.id], ['Tujuan', o.tujuan]];
  if (action === 'sahkan') {
    subject = 'Temujanji DISAHKAN · ' + labelDate(tarikh) + ' ' + masa;
    intro = changed
      ? 'Temujanji anda disahkan dengan <b>masa baharu</b> yang ditetapkan oleh ' + esc(c.NAMA_KETUA) + '.'
      : 'Temujanji anda telah disahkan oleh ' + esc(c.NAMA_KETUA) + '.';
    lines.push(['Tarikh', labelDate(tarikh)], ['Masa', masa]);
    msg = 'Salam ' + o.nama + ',\n\n✅ *Temujanji anda DISAHKAN*' + (changed ? ' (masa dipinda)' : '') +
      '\nID: ' + o.id + '\nTujuan: ' + o.tujuan + '\nTarikh: ' + labelDate(tarikh) + '\nMasa: ' + masa +
      (catatan ? '\nCatatan: ' + catatan : '') + '\n\n— ' + c.NAMA_KETUA + ', ' + c.NAMA_UNIT;
  } else {
    subject = 'Temujanji tidak dapat diteruskan · ' + o.id;
    intro = 'Harap maaf, permohonan temujanji anda tidak dapat diteruskan buat masa ini.';
    lines.push(['Tarikh dipohon', labelDate(o.tarikhMinta) + ', ' + o.masaMinta]);
    msg = 'Salam ' + o.nama + ',\n\n❌ Permohonan temujanji anda (' + o.id + ') *tidak dapat diteruskan*.' +
      (catatan ? '\nSebab/catatan: ' + catatan : '') + '\n\nSila mohon semula pada tarikh lain jika perlu.\n— ' + c.NAMA_KETUA + ', ' + c.NAMA_UNIT;
  }
  if (catatan) lines.push(['Catatan ketua', catatan]);

  if (o.emel) res.emel = sendEmail(o.emel, subject, emailShell(action === 'sahkan' ? 'Temujanji disahkan' : 'Temujanji tidak diteruskan', intro, lines, null));
  if (o.telefon) {
    res.waAuto = sendWA(o.telefon, msg);
    if (!res.waAuto) res.waLink = 'https://wa.me/' + o.telefon + '?text=' + encodeURIComponent(msg);
  }

  if (action === 'sahkan' && String(c.TAMBAH_KALENDAR).toUpperCase() === 'YA') {
    try {
      const st = new Date(tarikh + 'T' + masa + ':00' + tzOffset(tarikh));
      const en = new Date(st.getTime() + (Number(c.TEMPOH_SLOT_MINIT) || 30) * 60000);
      CalendarApp.getDefaultCalendar().createEvent('Temujanji: ' + o.nama + ' (' + o.tujuan + ')', st, en,
        { description: o.id + '\n' + (o.unit || '') + '\nTel: +' + o.telefon + '\n' + (o.butiran || '') });
    } catch (e) { console.error('Kalendar: ' + e); }
  }

  const noti = [res.emel ? 'Emel ✓' : (o.emel ? 'Emel ✗' : ''), res.waAuto ? 'WA auto ✓' : (res.waLink ? 'WA pautan' : '')]
    .filter(Boolean).join(' · ');
  try {
    const sh = sheetReq();
    const r = readAll().find(x => x.id === o.id);
    if (r) sh.getRange(r._row, COL.notiStaf).setValue(noti + ' (' + now().stamp + ')');
  } catch (e) { /* abaikan */ }

  return res;
}

function tzOffset(iso) {
  const z = Utilities.formatDate(new Date(iso + 'T04:00:00Z'), tz(), 'XXX');
  return z === 'Z' ? '+00:00' : z;
}

/* ------------------------------------------------------------------ */
/* Kehadiran & paparan TV                                              */
/* ------------------------------------------------------------------ */

function readStaff() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_HDR);
  if (!sh || sh.getLastRow() < 2) return [];
  const t = now().date;
  return sh.getRange(2, 1, sh.getLastRow() - 1, HDR_HEADERS.length).getDisplayValues()
    .map((r, i) => {
      const hingga = /^\d{4}-\d{2}-\d{2}$/.test(r[4]) ? r[4] : '';
      let status = STATUS_HDR.indexOf(r[2]) >= 0 ? r[2] : 'Hadir';
      if (status !== 'Hadir' && hingga && hingga < t) status = 'Hadir'; // tamat tempoh → kembali hadir
      return { row: i + 2, nama: r[0], jawatan: r[1], status: status, catatan: status === 'Hadir' ? '' : r[3], hingga: status === 'Hadir' ? '' : hingga, susunan: Number(r[5]) || 999 };
    })
    .filter(o => o.nama)
    .sort((a, b) => a.susunan - b.susunan);
}

function setKehadiran(token, p) {
  requireKetua(token);
  p = p || {};
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_HDR);
  const row = Number(p.row);
  if (!sh || !(row >= 2 && row <= sh.getLastRow())) throw new Error('Rekod staf tidak dijumpai.');
  if (STATUS_HDR.indexOf(p.status) < 0) throw new Error('Status tidak sah.');
  const hingga = /^\d{4}-\d{2}-\d{2}$/.test(String(p.hingga || '')) ? p.hingga : '';
  sh.getRange(row, 3, 1, 3).setNumberFormat('@').setValues([[p.status, p.status === 'Hadir' ? '' : clean(p.catatan, 80), p.status === 'Hadir' ? '' : hingga]]);
  return readStaff();
}

function parseVideos(str) {
  return String(str || '').split(',').map(s => s.trim()).filter(Boolean).map(s => {
    let m = s.match(/[?&]list=([\w-]+)/) || s.match(/^(PL[\w-]{10,})$/);
    if (m) return { type: 'list', id: m[1] };
    m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/);
    return m ? { type: 'video', id: m[1] } : null;
  }).filter(Boolean);
}

/** Data awam untuk paparan TV (tiada nama pemohon temujanji dipaparkan). */
function getTvData() {
  const c = cfg();
  const n = now();
  const rows = readAll();
  const todayOk = rows.filter(o => o.status === ST.OK && eff(o).date === n.date).length;
  let freeToday = 0;
  if (isBookable(n.date)) {
    const L = getSlotLoad(n.date);
    freeToday = L.slots.filter(s => (L.taken[s] || 0) < L.cap && L.closed.indexOf(s) < 0).length;
  }
  const dates = bookableDates();
  return {
    unit: c.NAMA_UNIT,
    tajuk: c.TAJUK_TV,
    videos: parseVideos(c.VIDEO_TV),
    pengumuman: String(c.PENGUMUMAN_TV || '').split(',').map(s => s.trim()).filter(Boolean),
    staff: readStaff().map(o => ({ nama: o.nama, jawatan: o.jawatan, status: o.status, catatan: o.catatan, hingga: o.hingga ? labelDate(o.hingga).replace(/^\w+, /, '') : '' })),
    todayOk: todayOk,
    freeToday: freeToday,
    visitorsToday: visitorsOn(n.date),
    nextDate: dates.length ? labelDate(dates[0]) : '',
    url: appUrl()
  };
}

/* ------------------------------------------------------------------ */
/* Noti                                                                */
/* ------------------------------------------------------------------ */

function sendEmail(to, subject, html) {
  if (!to) return false;
  try {
    MailApp.sendEmail({ to: to, subject: subject, htmlBody: html, name: 'SMAR7Temu · ' + cfg().NAMA_UNIT });
    return true;
  } catch (e) {
    console.error('Emel gagal: ' + e);
    return false;
  }
}

function yes(v) { return /^(ya|yes|y|1|true)$/i.test(String(v || '').trim()); }

/**
 * Noti telefon untuk staf pejabat: app ntfy (percuma), kumpulan Telegram,
 * dan WhatsApp (Fonnte) ke TELEFON_PEJABAT. Gagal satu saluran tidak menjejaskan yang lain.
 * waToo = juga hantar WhatsApp ke TELEFON_PEJABAT.
 */
function notifyOffice(title, msg, url, tag, priority, waToo) {
  const c = cfg(), out = { ntfy: false, telegram: false, wa: 0 };
  if (c.NTFY_TOPIK) {
    try {
      const r = UrlFetchApp.fetch('https://ntfy.sh', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ topic: String(c.NTFY_TOPIK).trim(), title: title, message: msg, tags: [tag || 'bell'], priority: priority === 'high' ? 4 : 3, click: url || undefined })
      });
      out.ntfy = r.getResponseCode() < 300;
    } catch (e) { console.error('ntfy gagal: ' + e); }
  }
  if (c.TELEGRAM_BOT_TOKEN && c.TELEGRAM_CHAT_ID) {
    try {
      const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + String(c.TELEGRAM_BOT_TOKEN).trim() + '/sendMessage', {
        method: 'post', muteHttpExceptions: true,
        payload: { chat_id: String(c.TELEGRAM_CHAT_ID).trim(), text: '🔔 ' + title + '\n' + msg + (url ? '\n\n' + url : ''), disable_web_page_preview: 'true' }
      });
      out.telegram = r.getResponseCode() < 300;
    } catch (e) { console.error('Telegram gagal: ' + e); }
  }
  if (waToo && c.FONNTE_TOKEN && c.TELEFON_PEJABAT) {
    String(c.TELEFON_PEJABAT).split(',').map(normPhone).filter(String).forEach(p => {
      if (sendWA(p, '*' + title + '*\n' + msg + (url ? '\n\n' + url : ''))) out.wa++;
    });
  }
  return out;
}

/** Jalankan dari editor untuk uji noti telefon pejabat. */
function ujiNotiPejabat() {
  const r = notifyOffice('Ujian SMAR7Temu', 'Noti telefon pejabat berfungsi.', appUrl(), 'white_check_mark', 'default', true);
  console.log(JSON.stringify(r));
  return r;
}

/** WhatsApp automatik melalui Fonnte (jika FONNTE_TOKEN diisi). */
function sendWA(phone, msg) {
  const tok = cfg().FONNTE_TOKEN;
  if (!tok || !phone) return false;
  try {
    const r = UrlFetchApp.fetch('https://api.fonnte.com/send', {
      method: 'post',
      headers: { Authorization: tok },
      payload: { target: phone, message: msg },
      muteHttpExceptions: true
    });
    const j = JSON.parse(r.getContentText() || '{}');
    return j.status === true;
  } catch (e) {
    console.error('WA gagal: ' + e);
    return false;
  }
}

function emailShell(title, intro, lines, btn) {
  const c = cfg();
  const rows = lines.map(l =>
    '<tr><td style="padding:8px 12px;color:#5C5650;font-size:13px;width:140px;vertical-align:top">' + esc(l[0]) +
    '</td><td style="padding:8px 12px;color:#111114;font-size:14px;font-weight:600">' + esc(l[1]) + '</td></tr>').join('');
  const b = btn ? '<p style="margin:24px 0 4px"><a href="' + btn.url + '" style="background:#F97316;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700;font-size:14px;display:inline-block">' + esc(btn.text) + '</a></p>' : '';
  return '<div style="background:#F5F3F0;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E7E2DC">' +
    '<div style="background:#111114;color:#F5F3F0;padding:18px 22px"><div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:.75">SMAR7Temu · ' + esc(c.NAMA_UNIT) + '</div>' +
    '<div style="font-size:20px;font-weight:700;margin-top:4px">' + esc(title) + '</div></div>' +
    '<div style="padding:20px 22px"><p style="color:#111114;font-size:14px;line-height:1.5;margin:0 0 14px">' + intro + '</p>' +
    (rows ? '<table style="border-collapse:collapse;width:100%;background:#FFF7ED;border-radius:10px">' + rows + '</table>' : '') + b +
    '</div></div><p style="text-align:center;color:#8E8780;font-size:11px;margin-top:14px">Emel automatik. Jangan balas emel ini.</p></div>';
}
