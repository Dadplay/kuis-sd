/* ===== BANK SOAL & BANK GAMBAR (modul terpisah) ===== */
(function () {
  'use strict';

  var K_SOAL = 'gq_bank_soal_v1';
  var K_IMG = 'gq_bank_gambar_v1';
  var K_DEK_SOAL = 'gq_bank_soal_dek_v1';
  var K_DRAFT_SOAL = 'gq_bank_soal_draft_v1';
  var K_DRAFT_DOK = 'gq_bank_dok_draft_v1';

  var TIPE = [
    { key: 'pg', label: 'PG', judul: 'Pilihan Ganda', ta: 'ed-bank', min: 5, ket: 'Soal | Jawaban benar | Salah 1 | Salah 2 | Salah 3 | tingkat', contoh: 'Ibu kota Sumatera Barat adalah | Padang | Bukittinggi | Pariaman | Payakumbuh | mudah' },
    { key: 'pgk', label: 'PGK', judul: 'PG Kompleks', ta: 'ed-kompleks', min: 5, ket: 'Soal | Benar 1 | Benar 2 | Salah 1 | Salah 2 | tingkat', contoh: 'Dua contoh hewan herbivora adalah | Sapi | Kambing | Harimau | Elang | mudah' },
    { key: 'bs', label: 'B/S', judul: 'Benar atau Salah', ta: 'ed-bs', min: 2, ket: 'Pernyataan | B atau S | tingkat', contoh: 'Matahari adalah sumber energi utama di bumi | B | mudah' },
    { key: 'kalimat', label: 'Kalimat', judul: 'Menyusun Kalimat', ta: 'ed-game-kalimat', min: 2, ket: 'Kalimat benar | pengecoh1, pengecoh2 | tingkat', contoh: 'Ibu pergi ke pasar | tidur, bola | mudah' },
    { key: 'jodoh', label: 'Jodoh', judul: 'Menjodohkan', ta: 'ed-game-jodoh', min: 1, harus: '=', ket: 'Kiri1=Kanan1 ; Kiri2=Kanan2 ; Kiri3=Kanan3 | tingkat', contoh: 'Sapi=Herbivora ; Harimau=Karnivora ; Ayam=Omnivora | mudah' },
    { key: 'memory', label: 'Memory', judul: 'Game Memory', ta: 'ed-game-memory', min: 1, harus: '=', ket: 'KartuA1=KartuB1 ; KartuA2=KartuB2 ; ... | tingkat', contoh: '2x5=10 ; 3x4=12 ; 6x3=18 ; 4x5=20 | mudah' },
    { key: 'urut', label: 'Urut', judul: 'Mengurutkan', ta: 'ed-game-urut', min: 4, ket: 'Perintah | Langkah 1 | Langkah 2 | Langkah 3 | tingkat', contoh: 'Urutkan siklus kupu-kupu | Telur | Ulat | Kepompong | Kupu-kupu | mudah' }
  ];

  var soal = [];
  var gambar = [];
  var bankDek = [];
  var ui = { tipe: 'semua', cari: '', tampil: 40, cariGbr: '', folderSoal: null, folderGbr: null, folderBankId: null, grupBuka: {}, pilih: false };
  var MANUAL = '__manual__';
  var daftarFolderSoal = [], daftarFolderGbr = [], daftarGrup = [];
  var LAYAR_LATIHAN = ['gq-latihan-pilih', 'gq-fc-dek', 'gq-fc-detail', 'gq-statistik-semua-siswa', 'gq-games', 'gq-rapor-screen', 'gq-anggota-kelas-screen'];

  /* ---------- util ---------- */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function tipeDari(k) { for (var i = 0; i < TIPE.length; i++) if (TIPE[i].key === k) return TIPE[i]; return null; }
  function namaNormal(n) { return String(n || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, ''); }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'gambar'; }
  function namaTerpakai(n, kecuali) { return gambar.some(function (g) { return g.nama === n && g.nama !== kecuali; }); }
  function idBaru() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function bacaDraft(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function simpanDraft(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { alert('Draft tidak dapat disimpan. Penyimpanan perangkat mungkin penuh.'); } }
  function hapusDraft(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---------- dek asal, folder, dan kunci ---------- */
  function paketList() { try { return Array.isArray(window.daftarPaket) ? window.daftarPaket : []; } catch (e) { return []; } }
  function namaDekPaket(p) { return String((p && p.mapel) || 'Umum').trim() || 'Umum'; }
  function cariPaket(judul, dek) {
    var l = paketList(), cadangan = null;
    for (var i = 0; i < l.length; i++) {
      if (l[i] && l[i].judul === judul) {
        if (dek && namaDekPaket(l[i]) === dek) return l[i];
        if (!cadangan) cadangan = l[i];
      }
    }
    return cadangan;
  }
  /* folder = Dek Utama asal kuis; soal/gambar buatan sendiri masuk folder khusus */
  function folderDari(rec) {
    if (rec.sumber === 'manual' || rec.manual) return MANUAL;
    var p = rec.judul ? cariPaket(rec.judul, rec.dek) : null;
    if (p) return namaDekPaket(p);
    return rec.dek || 'Lainnya';
  }
  /* terkunci = dek utamanya dikunci PIN, atau kuis hasil impor dek terkunci */
  function terkunciRec(rec) {
    var f = folderDari(rec);
    if (f === MANUAL) return false;
    try { if (typeof cekDekTerkunci === 'function' && cekDekTerkunci(f)) return true; } catch (e) {}
    var p = rec.judul ? cariPaket(rec.judul, rec.dek) : null;
    return !!(p && (p.terkunci === true || p.pinKunci));
  }
  /* soal terkunci hanya boleh dipilih untuk dokumen setelah PIN dek benar (berlaku sampai keluar mode pilih) */
  var pinOk = {};
  function bolehPilih(rec) { return !terkunciRec(rec) || !!pinOk[folderDari(rec)]; }
  function mintaPin(dek, cb) {
    var m = null; try { m = window.metaDekUtama && window.metaDekUtama[dek]; } catch (e) {}
    if (!m || !m.pin) { alert('Soal ini tidak bisa dipilih: dek terkunci ini tidak punya PIN yang bisa dicek.'); return cb(false); }
    var ov = document.createElement('div'); ov.className = 'gq-tampil-selalu';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:340px;border-radius:20px;padding:18px;text-align:center;">' +
      '<div style="font-weight:900;font-size:15px;margin-bottom:6px;">🔒 PIN Dek</div>' +
      '<div style="font-size:12px;margin-bottom:10px;">Masukkan PIN dek <b>' + esc(dek) + '</b> untuk memakai soalnya di dokumen.</div>' +
      '<input type="password" inputmode="numeric" maxlength="6" style="width:100%;padding:12px;border:2px solid #c7d2fe;border-radius:12px;font-size:18px;text-align:center;letter-spacing:4px;box-sizing:border-box;">' +
      '<div class="pe" style="color:#dc2626;font-size:12px;min-height:18px;margin:6px 0;"></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="b" style="flex:1;min-height:44px;border:none;border-radius:10px;background:#e2e8f0;font-weight:800;">Batal</button>' +
      '<button type="button" class="o" style="flex:1;min-height:44px;border:none;border-radius:10px;background:#4f46e5;color:#fff;font-weight:800;">OK</button></div></div>';
    document.body.appendChild(ov);
    var i = ov.querySelector('input'); i.focus();
    ov.querySelector('.b').onclick = function () { ov.remove(); cb(false); };
    ov.querySelector('.o').onclick = function () {
      if (i.value.trim() === m.pin) { pinOk[dek] = true; ov.remove(); cb(true); }
      else ov.querySelector('.pe').textContent = '❌ PIN salah, coba lagi.';
    };
  }
  function kolDari(s) { return String(s.teks || '').split('|').map(function (x) { return x.trim(); }); }
  /* jenis soal yang kolom pertamanya sudah berisi jawaban */
  function sembunyiJawab(s) { return s.tipe === 'kalimat' || s.tipe === 'jodoh' || s.tipe === 'memory'; }
  function teksCari(s) {
    if (terkunciRec(s)) return sembunyiJawab(s) ? '' : kolDari(s)[0];
    return s.teks;
  }
  function ringkasTipe(items) {
    var c = {};
    items.forEach(function (s) { c[s.tipe] = (c[s.tipe] || 0) + 1; });
    return TIPE.filter(function (t) { return c[t.key]; }).map(function (t) { return t.label + ' ' + c[t.key]; }).join(' • ');
  }
  function hitungFolder(daftar, isSoal) {
    var peta = {}, urut = [];
    daftar.forEach(function (rec) {
      var k = folderDari(rec);
      if (!peta[k]) {
        peta[k] = { key: k, manual: k === MANUAL, nama: k === MANUAL ? (isSoal ? 'Soal Manual' : 'Gambar Manual') : k, items: [], kunci: false };
        urut.push(k);
      }
      peta[k].items.push(rec);
      if (isSoal && terkunciRec(rec)) peta[k].kunci = true;
    });
    return urut.map(function (k) { return peta[k]; }).sort(function (a, b) {
      if (a.manual !== b.manual) return a.manual ? 1 : -1;
      return a.nama.localeCompare(b.nama);
    });
  }

  /* ---------- penyimpanan ---------- */
  function simpanSoal() { try { localStorage.setItem(K_SOAL, JSON.stringify(soal)); } catch (e) {} }
  function simpanBankDek() { try { localStorage.setItem(K_DEK_SOAL, JSON.stringify(bankDek)); } catch (e) { alert('Folder Bank Soal tidak dapat disimpan.'); } }
  function dekBankById(id) { return bankDek.filter(function (d) { return d.id === id; })[0] || null; }
  function anakBankDek(parentId) { return bankDek.filter(function (d) { return (d.parentId || '') === (parentId || ''); }).sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id', { numeric: true }); }); }
  function turunanBankDekIds(id) {
    var hasil = [id], antre = [id];
    while (antre.length) { var induk = antre.shift(); anakBankDek(induk).forEach(function (d) { if (hasil.indexOf(d.id) < 0) { hasil.push(d.id); antre.push(d.id); } }); }
    return hasil;
  }
  function jumlahSoalDekBank(id, termasukAnak) {
    var ids = termasukAnak ? turunanBankDekIds(id) : [id];
    return soal.filter(function (x) { return ids.indexOf(x.bankDekId) >= 0; }).length;
  }
  function labelJalurDekBank(id) {
    var d = dekBankById(id), bagian = [], aman = 0;
    while (d && aman++ < 30) { bagian.unshift(d.nama); d = d.parentId ? dekBankById(d.parentId) : null; }
    return bagian.join(' › ');
  }
  function opsiDekBank(pilih) {
    var out = '<option value="">— Tanpa folder (Bank Soal umum) —</option>';
    function jalan(parent, level) {
      anakBankDek(parent).forEach(function (d) {
        var val = esc(d.id), pad = Array(level + 1).join('　');
        out += '<option value="' + val + '" ' + (pilih === d.id ? 'selected' : '') + '>' + pad + esc(d.nama) + '</option>';
        jalan(d.id, level + 1);
      });
    }
    jalan('', 0); return out;
  }
  function simpanGambar() {
    if (typeof tulisSimpanan === 'function') tulisSimpanan(K_IMG, gambar);
    else { try { localStorage.setItem(K_IMG, JSON.stringify(gambar)); } catch (e) {} }
  }
  function muat() {
    try { soal = JSON.parse(localStorage.getItem(K_SOAL) || '[]'); } catch (e) { soal = []; }
    try { gambar = JSON.parse(localStorage.getItem(K_IMG) || '[]'); } catch (e) { gambar = []; }
    try { bankDek = JSON.parse(localStorage.getItem(K_DEK_SOAL) || '[]'); } catch (e) { bankDek = []; }
    if (!Array.isArray(soal)) soal = [];
    if (!Array.isArray(gambar)) gambar = [];
    if (!Array.isArray(bankDek)) bankDek = [];
    bankDek = bankDek.filter(function (d) { return d && d.id && d.nama; });
    soal.forEach(function (x) { if (x && x.bankDekId && !dekBankById(x.bankDekId)) x.bankDekId = ''; });
    migrasi(); urutkanLama();
    try {
      if (!window.indexedDB) return;
      var req = indexedDB.open('BankKuisSD_DB', 1);
      req.onupgradeneeded = function (e) { var db = e.target.result; if (!db.objectStoreNames.contains('penyimpanan')) db.createObjectStore('penyimpanan'); };
      req.onsuccess = function (e) {
        try {
          var g = e.target.result.transaction('penyimpanan', 'readonly').objectStore('penyimpanan').get(K_IMG);
          g.onsuccess = function () {
            if (Array.isArray(g.result)) { gambar = g.result; migrasi(); segarkan(); }
          };
        } catch (x) {}
      };
    } catch (e) {}
  }

  /* data lama (sebelum ada folder) dilengkapi dek asalnya sekali saja */
  /* sekali jalan: soal lama yang masuk berdekatan dijadikan satu kelompok, urutan array = urutan tempel asli */
  function urutkanLama() {
    if (localStorage.getItem('gq_soal_urut_v1')) return;
    var awal = null, n = 0, prev = null;
    soal.forEach(function (s) {
      var t = s.tgl || 0, dekat = prev !== null && t - prev >= 0 && t - prev < 3000;
      prev = t;
      if (s.no !== undefined) { awal = null; return; }
      if (!dekat || awal === null) { awal = t; n = 0; }
      s.tgl = awal; s.no = n++;
    });
    simpanSoal();
    try { localStorage.setItem('gq_soal_urut_v1', '1'); } catch (e) {}
  }
  function migrasi() {
    var ubahS = false, ubahG = false, petaBab = null;
    function bab() {
      if (petaBab) return petaBab;
      petaBab = {};
      try {
        JSON.parse(localStorage.getItem('gq_ruang_materi_v1') || '[]').forEach(function (m) {
          (m.bab || []).forEach(function (b) { if (b && b.judul && !petaBab[b.judul]) petaBab[b.judul] = m.nama || 'Umum'; });
        });
      } catch (e) {}
      return petaBab;
    }
    soal.forEach(function (s) {
      if (!s || s.sumber === 'manual') return;
      if (s.judul === undefined) { s.judul = s.asal || ''; ubahS = true; }
      if (s.dek === undefined) { var p = s.judul ? cariPaket(s.judul) : null; s.dek = p ? namaDekPaket(p) : ''; ubahS = true; }
    });
    gambar.forEach(function (g) {
      if (!g || g.manual !== undefined) return;
      var a = String(g.asal || ''), m;
      g.manual = false; g.judul = ''; g.dek = '';
      if (a === 'Ditambah manual') { g.manual = true; }
      else if ((m = /^(?:Kuis|Materi kuis): (.*)$/.exec(a))) { g.judul = m[1]; var p2 = cariPaket(m[1]); g.dek = p2 ? namaDekPaket(p2) : ''; }
      else if ((m = /^Materi: (.*)$/.exec(a))) { g.dek = 'Materi: ' + (bab()[m[1]] || 'Umum'); }
      ubahG = true;
    });
    if (ubahS) simpanSoal();
    if (ubahG) simpanGambar();
  }

  /* ---------- data: soal ---------- */
  function barisDari(teks) {
    return String(teks || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s.charAt(0) !== '#'; });
  }
  var batch = null;   /* satu kali tempel/masuk = satu cap waktu + nomor urut, supaya urutannya tidak terpecah */
  function mulaiBatch() { batch = { t: Date.now(), n: 0 }; }
  function urutSoal(a, b) { return (b.tgl || 0) - (a.tgl || 0) || (a.no || 0) - (b.no || 0); }   /* batch terbaru di atas, isi batch sesuai urutan masuk */
  function tambahSoal(tipe, teks, sumber, asal, dek, bankDekId) {
    var kunci = tipe + '|' + norm(teks);
    for (var i = 0; i < soal.length; i++) if (soal[i].tipe + '|' + norm(soal[i].teks) === kunci) return false;
    soal.push({ id: idBaru(), tipe: tipe, teks: teks, sumber: sumber || 'manual', asal: asal || '', judul: (sumber === 'manual') ? '' : (asal || ''), dek: dek || '', bankDekId: bankDekId || '', tgl: batch ? batch.t : Date.now(), no: batch ? batch.n++ : 0 });
    return true;
  }
  function validasi(key, line) {
    var t = tipeDari(key);
    var kol = line.split('|').map(function (s) { return s.trim(); });
    if (t.harus && line.indexOf(t.harus) < 0) return 'harus memakai tanda "' + t.harus + '"';
    if (kol.length < t.min) return 'kolom kurang (minimal ' + t.min + ' kolom dipisah tanda |)';
    if (!kol[0]) return 'kolom pertama kosong';
    if (key === 'bs' && !/^(b|s|benar|salah|true|false|t|f)$/i.test(kol[1] || '') && !/^\[.+\]$/.test(kol[1] || '')) return 'kolom ke-2 harus B atau S';
    return '';
  }

  /* ---------- data: gambar ---------- */
  function simpanGambarOtomatis(nama, data, asal, dek, judul) {
    if (!data || typeof data !== 'string' || data.indexOf('data:image') !== 0) return null;
    for (var i = 0; i < gambar.length; i++) if (gambar[i].data === data) return gambar[i].nama;
    var dasar = namaNormal(nama) || 'gambar', n = dasar, k = 2;
    while (namaTerpakai(n)) { n = dasar + '_' + k; k++; }
    gambar.push({ nama: n, data: data, asal: asal || '', dek: dek || '', judul: judul || '', manual: false, tgl: Date.now() });
    simpanGambar();
    segarkan();
    return n;
  }
  function gambarPeta() {
    var m = {};
    gambar.forEach(function (g) { m[g.nama] = g.data; });
    return m;
  }

  function ambilDariPaket(p) {
    var hasil = { soal: 0, gambar: 0 };
    if (!p) return hasil;
    TIPE.forEach(function (t) {
      var field = t.key === 'pg' ? 'bank' : (t.key === 'pgk' ? 'kompleks' : t.key);
      mulaiBatch();
      barisDari(p[field]).forEach(function (b) { if (tambahSoal(t.key, b, 'otomatis', p.judul || '', namaDekPaket(p))) hasil.soal++; });
      batch = null;
    });
    if (hasil.soal) simpanSoal();
    var banyakAwal = gambar.length;
    if (p.gambar) Object.keys(p.gambar).forEach(function (n) { simpanGambarOtomatis(n, p.gambar[n], 'Kuis: ' + (p.judul || ''), namaDekPaket(p), p.judul || ''); });
    (p.materi || []).forEach(function (b) {
      if (b.gambar) simpanGambarOtomatis('materi_' + slug(b.judul), b.gambar, 'Materi kuis: ' + (p.judul || ''), namaDekPaket(p), p.judul || '');
      (b.sub || []).forEach(function (s) { if (s.gambar) simpanGambarOtomatis('materi_' + slug(s.judul || b.judul), s.gambar, 'Materi kuis: ' + (p.judul || ''), namaDekPaket(p), p.judul || ''); });
    });
    hasil.gambar = gambar.length - banyakAwal;
    segarkan();
    return hasil;
  }

  function sinkronSemua() {
    var s = 0, g = 0;
    try { (window.daftarPaket || []).forEach(function (p) { var h = ambilDariPaket(p); s += h.soal; g += h.gambar; }); } catch (e) {}
    try {
      var materi = JSON.parse(localStorage.getItem('gq_ruang_materi_v1') || '[]');
      var awal = gambar.length;
      materi.forEach(function (m) { (m.bab || []).forEach(function (b) {
        Object.keys(b.gambar || {}).forEach(function (n) { simpanGambarOtomatis(n, b.gambar[n], 'Materi: ' + b.judul, 'Materi: ' + (m.nama || 'Umum'), ''); });
      }); });
      g += gambar.length - awal;
    } catch (e) {}
    segarkan();
    alert('Selesai! Ditambahkan ' + s + ' soal dan ' + g + ' gambar baru ke bank.');
  }

  /* ---------- CSS ---------- */
  function pasangCss() {
    if (document.getElementById('bank-css')) return;
    var st = document.createElement('style');
    st.id = 'bank-css';
    st.textContent =
      '.bk-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;margin-bottom:6px;-webkit-overflow-scrolling:touch;}' +
      '.bk-chip{flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:999px;border:none;background:rgba(255,255,255,0.16);color:#fff;font-weight:800;font-size:13px;white-space:nowrap;}' +
      '.bk-chip.on{background:#fbbf24;color:#451a03;}' +
      '.bk-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,0.15);}' +
      '.bk-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;}' +
      '.bk-big{width:100%;min-height:52px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;}' +
      '.bk-ov{position:fixed;inset:0;background:rgba(15,23,42,0.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;}' +
      '.bk-sheet{background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 20px;box-sizing:border-box;}' +
      '.bk-sheet-p{padding-bottom:0 !important;}' +
      '.bk-foot{position:sticky;bottom:0;background:#fff;padding:10px 0 18px;margin-top:6px;display:flex;gap:8px;}' +
      '.bk-top{position:sticky;top:0;background:#fff;padding-bottom:8px;z-index:1;}' +
      '.bk-in{width:100%;box-sizing:border-box;padding:12px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.bk-bc{display:flex;align-items:center;gap:6px;margin:0 0 10px;}' +
      '.bk-bc-up{flex:0 0 auto;width:44px;min-height:44px;border:none;border-radius:14px;background:rgba(255,255,255,0.18);color:#fff;font-size:20px;font-weight:900;}' +
      '.bk-bc-path{flex:1;min-width:0;display:flex;align-items:center;gap:2px;overflow-x:auto;white-space:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none;}' +
      '.bk-bc-path::-webkit-scrollbar{display:none;}' +
      '.bk-bc-seg{flex:0 0 auto;min-height:44px;padding:0 8px;border:none;background:transparent;color:#c7d2fe;font-weight:800;font-size:13px;font-family:inherit;}' +
      '.bk-bc-sep{flex:0 0 auto;color:#a5b4fc;font-size:13px;}' +
      '.bk-bc-now{flex:0 0 auto;padding:0 8px;color:#fff;font-weight:900;font-size:14px;}' +
      '#gq-fab-bank{position:fixed;right:16px;bottom:calc(var(--gq-nav-h,72px) + 14px);z-index:9999;display:none;flex-direction:column;align-items:flex-end;gap:10px;}' +
      '.bk-fab-menu{display:none;flex-direction:column;align-items:flex-end;gap:8px;}' +
      '.bk-fab-item{min-height:48px;padding:0 18px;border:none;border-radius:24px;background:#fff;color:#312e81;font-weight:800;font-size:14px;font-family:inherit;box-shadow:0 6px 18px rgba(0,0,0,0.35);display:flex;align-items:center;gap:8px;}' +
      '.bk-fab-item.bahaya{color:#b91c1c;}' +
      '.bk-fab-btn{width:58px;height:58px;border-radius:50%;border:none;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;font-size:32px;font-weight:800;line-height:1;box-shadow:0 6px 18px rgba(234,88,12,0.5);transition:transform 0.2s;}' +
      'html[data-theme="dark"] .bk-fab-item{background:#172338;color:#e5eaf4;}' +
      'html[data-theme="dark"] .bk-fab-item.bahaya{color:#fecdd3;}' +
      '.bk-toast{position:fixed;left:12px;right:12px;bottom:calc(var(--gq-nav-h,72px) + 12px);max-width:440px;margin:0 auto;padding:12px 14px;border-radius:14px;background:#14532d;color:#fff;font-size:13px;font-weight:700;line-height:1.4;z-index:100000;box-shadow:0 8px 20px rgba(0,0,0,0.4);display:flex;align-items:center;gap:10px;}' +
      '.bk-toast-t{flex:1;min-width:0;}' +
      '.bk-toast-b{flex:0 0 auto;min-height:40px;padding:0 14px;border:none;border-radius:10px;background:#fff;color:#14532d;font-weight:900;font-size:12px;font-family:inherit;}' +
      'body:has(input:not([type=file]):focus) #gq-fab-bank, body:has(textarea:focus) #gq-fab-bank{display:none !important;}' +
      'body:has(input:not([type=file]):focus) #gq-nav-global, body:has(textarea:focus) #gq-nav-global, body:has(input:not([type=file]):focus) #gq-fab-latihan, body:has(textarea:focus) #gq-fab-latihan{display:none !important;}' +
      'body:has(#gq-nav-global[data-on="1"]) .gq-dock-asli{display:none !important;}' +
      'body:has(#gq-nav-global[data-on="1"]) #gq-home{padding-bottom:160px !important;}' +
      'body:has(#gq-nav-global[data-on="1"]) #gq-gateway, body:has(#gq-nav-global[data-on="1"]) #gq-materi-hub, body:has(#gq-nav-global[data-on="1"]) #gq-bank-soal, body:has(#gq-nav-global[data-on="1"]) #gq-bank-gambar{padding-bottom:120px !important;}';
    document.head.appendChild(st);
  }

  /* ---------- kerangka layar + bar bawah ---------- */
  function buatKerangka() {
    var app = document.getElementById('gq-app');
    if (!app) return;
    ['gq-bank-soal', 'gq-bank-gambar'].forEach(function (id) {
      if (document.getElementById(id)) return;
      var s = document.createElement('section');
      s.id = id; s.className = 'gq-screen';
      s.style.cssText = 'padding:12px 8px 110px;box-sizing:border-box;max-width:100%;';
      app.appendChild(s);
    });
    if (!document.getElementById('gq-nav-global')) {
      var nav = document.createElement('div');
      nav.id = 'gq-nav-global';
      nav.style.cssText = 'position:fixed;left:0;right:0;bottom:0;display:none;gap:2px;background:rgba(24,21,66,0.98);border-radius:22px 22px 0 0;padding:6px 6px calc(6px + env(safe-area-inset-bottom));z-index:9998;box-shadow:0 -6px 25px rgba(0,0,0,0.35);box-sizing:border-box;';
      app.appendChild(nav);
      var terjadwal = false;
      var jadwal = function () {
        if (terjadwal) return;
        terjadwal = true;
        requestAnimationFrame(function () { terjadwal = false; aturNav(); });
        setTimeout(aturNav, 300);
      };
      new MutationObserver(jadwal).observe(app, { attributes: true, attributeFilter: ['class'], subtree: true });
    }
  }

  /* tombol + melayang di tab Latihan: menggantikan dock lama (Kuis Baru, Subdek, Impor) */
  function tombolDock(jenis) {
    var byId = document.getElementById(jenis === 'plus' ? 'bnav-dek' : (jenis === 'subdek' ? 'bnav-subdek' : 'bnav-impor'));
    if (byId) return byId;
    var d = document.querySelector('.gq-dock-asli'); if (!d) return null;
    var plus = d.querySelector('.btn-plus-asli');
    var lain = Array.prototype.filter.call(d.querySelectorAll('button'), function (b) { return b !== plus && b.id !== 'btn-asli-utama' && b.id !== 'btn-asli-materi'; });
    if (jenis === 'plus') return plus;
    return jenis === 'subdek' ? lain[0] : lain[lain.length - 1];
  }
  function tutupFab() {
    var w = document.getElementById('gq-fab-latihan'); if (!w) return;
    w.querySelector('[data-m=menu]').style.display = 'none';
    w.querySelector('[data-m=fab]').style.transform = 'rotate(0deg)';
  }
  function buatFab() {
    var app = document.getElementById('gq-app');
    if (!app || document.getElementById('gq-fab-latihan')) return;
    var w = document.createElement('div');
    w.id = 'gq-fab-latihan';
    w.style.cssText = 'position:fixed;right:16px;bottom:calc(var(--gq-nav-h,72px) + 14px);z-index:9999;display:none;flex-direction:column;align-items:flex-end;gap:10px;';
    var item = function (jenis, ikon, teks) {
      return '<button type="button" data-j="' + jenis + '" style="min-height:48px;padding:0 18px;border:none;border-radius:24px;background:#fff;color:#312e81;font-weight:800;font-size:14px;box-shadow:0 6px 18px rgba(0,0,0,0.35);display:flex;align-items:center;gap:8px;">' + ikon + ' ' + teks + '</button>';
    };
    w.innerHTML =
      '<div data-m="menu" style="display:none;flex-direction:column;align-items:flex-end;gap:8px;">' +
        item('plus', '📚', 'Dek Baru') + item('subdek', '📁', 'Folder / Sub-dek') + item('impor', '📥', 'Impor') +
      '</div>' +
      '<button type="button" data-m="fab" style="width:58px;height:58px;border-radius:50%;border:none;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;font-size:32px;font-weight:800;line-height:1;box-shadow:0 6px 18px rgba(234,88,12,0.5);transition:transform 0.2s;">+</button>';
    app.appendChild(w);
    var menu = w.querySelector('[data-m=menu]'), fab = w.querySelector('[data-m=fab]');
    fab.onclick = function () {
      var buka = menu.style.display === 'none';
      menu.style.display = buka ? 'flex' : 'none';
      fab.style.transform = buka ? 'rotate(45deg)' : 'rotate(0deg)';
    };
    w.querySelectorAll('[data-j]').forEach(function (b) {
      b.onclick = function () {
        tutupFab();
        var asli = tombolDock(b.getAttribute('data-j'));
        if (asli) asli.click();
      };
    });
    document.addEventListener('click', function (e) { if (!w.contains(e.target)) tutupFab(); });
  }

  var navAktif = null;
  var memGulir = {};

  function tabAktif() {
    function aktif(id) { var e = document.getElementById(id); return !!(e && e.classList.contains('gq-active')); }
    if (aktif('gq-gateway')) return 'menu';
    if (aktif('gq-discover')) return 'discover';
    for (var li = 0; li < LAYAR_LATIHAN.length; li++) if (aktif(LAYAR_LATIHAN[li])) return 'latihan';
    if (aktif('gq-bank-soal')) return 'soal';
    if (aktif('gq-bank-gambar')) return 'gambar';
    if (aktif('gq-materi-hub')) return 'materi';
    var kunci = document.getElementById('kunci-awal-home');
    if ((!kunci || !kunci.textContent) && aktif('gq-home')) return 'latihan';
    return '';
  }

  function aktifEl(id) { var e = document.getElementById(id); return !!(e && e.classList.contains('gq-active')); }
  function homeKuisAktif() {
    var kunci = document.getElementById('kunci-awal-home');
    return (!kunci || !kunci.textContent) && aktifEl('gq-home');
  }

  function pindahTab(tujuan) {
    var kini = tabAktif();
    if (kini === tujuan) {
      /* di tab Latihan: ketuk lagi dari daftar kuis / flashcard = kembali ke pilihan Latihan */
      if (tujuan === 'latihan' && !aktifEl('gq-latihan-pilih') && typeof window.bukaPilihanLatihan === 'function') { window.bukaPilihanLatihan(); return; }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (kini) memGulir[kini] = window.scrollY;
    if (tujuan === 'menu') window.kembaliKeGerbang();
    else if (tujuan === 'discover') { if (typeof window.bukaDiscover === 'function') window.bukaDiscover(); }
    else if (tujuan === 'materi') { if (typeof window.tabMateri === 'function') window.tabMateri(); else window.bukaRuangMateri(); }
    else if (tujuan === 'latihan') { if (typeof window.bukaPilihanLatihan === 'function') window.bukaPilihanLatihan(); else window.masukModeKuis(); }
    else if (tujuan === 'soal') window.bukaBankSoal();
    else if (tujuan === 'gambar') window.bukaBankGambar();
    setTimeout(function () { window.scrollTo(0, memGulir[tujuan] || 0); }, 80);
  }

  function aturNav() {
    var nav = document.getElementById('gq-nav-global'); if (!nav) return;
    var aktif = tabAktif();
    nav.style.display = aktif ? 'flex' : 'none';
    nav.setAttribute('data-on', aktif ? '1' : '0');
    /* tombol + hanya untuk daftar kuis, bukan untuk layar flashcard */
    var denganFab = aktif === 'latihan' && homeKuisAktif();
    if (denganFab) buatFab();
    var fabEl = document.getElementById('gq-fab-latihan');
    if (fabEl) { fabEl.style.display = denganFab ? 'flex' : 'none'; if (!denganFab) tutupFab(); }
    aturFabBank(aktif);
    if (aktif === navAktif) return;
    navAktif = aktif;
    if (!aktif) return;
    var tab = [
      ['🏠', 'Beranda', 'menu'],
      ['🧭', 'Discover', 'discover'],
      ['📖', 'Materi', 'materi'],
      ['🎮', 'Latihan', 'latihan'],
      ['🗂️', 'Soal', 'soal'],
      ['🖼️', 'Gambar', 'gambar']
    ].filter(function (t) { return !window.GQ_TAB || window.GQ_TAB.indexOf(t[2]) > -1; });
    nav.innerHTML = tab.map(function (t) {
      var on = t[2] === aktif;
      return '<button type="button" data-tab="' + t[2] + '" style="flex:1;min-height:56px;border:none;border-radius:14px;background:' + (on ? '#fbbf24' : 'transparent') + ';color:' + (on ? '#451a03' : '#e0e7ff') + ';font-weight:800;font-size:11px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;"><span style="font-size:20px;">' + t[0] + '</span>' + t[1] + '</button>';
    }).join('');
    nav.querySelectorAll('[data-tab]').forEach(function (bt) { bt.onclick = function () { pindahTab(bt.getAttribute('data-tab')); }; });
    document.documentElement.style.setProperty('--gq-nav-h', Math.ceil(nav.getBoundingClientRect().height || 72) + 'px');
  }

  function buka(id) {
    if (typeof window.sembunyikanSemuaLayar === 'function') window.sembunyikanSemuaLayar();
    window.asalDariKuis = false;
    var el = document.getElementById(id);
    if (el) el.classList.add('gq-active');
    window.scrollTo(0, 0);
  }

  /* ---------- layar: BANK SOAL ---------- */
  function kepala(ikon, judul, ket) {
    return '<div style="display:flex;align-items:center;gap:10px;margin:2px 4px 8px;color:#fff;">' +
      '<div style="font-size:26px;background:rgba(255,255,255,0.18);width:42px;height:42px;border-radius:13px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + ikon + '</div>' +
      '<div style="min-width:0;"><div style="font-size:18px;font-weight:900;line-height:1.1;">' + judul + '</div>' +
      '<div style="font-size:11.5px;opacity:0.88;margin-top:2px;line-height:1.3;">' + ket + '</div></div></div>';
  }

  /* ---------- navigasi dek: jejak (breadcrumb), posisi gulir, tombol + , toast ---------- */
  var memGulirBank = {};
  function bcHtml(seg, jsNaik) {
    var h = '<div class="bk-bc"><button type="button" class="bk-bc-up" aria-label="Kembali satu tingkat" onclick="' + jsNaik + '">←</button><div class="bk-bc-path">';
    seg.forEach(function (s, i) {
      if (i) h += '<span class="bk-bc-sep">›</span>';
      h += s.js ? '<button type="button" class="bk-bc-seg" onclick="' + s.js + '">' + esc(s.t) + '</button>' : '<span class="bk-bc-now">' + esc(s.t) + '</span>';
    });
    return h + '</div></div>';
  }
  function rantaiDek(id) {
    var out = [], d = dekBankById(id), aman = 0;
    while (d && aman++ < 30) { out.unshift(d); d = d.parentId ? dekBankById(d.parentId) : null; }
    return out;
  }
  function kunciLokasi() { return ui.folderBankId ? 'd:' + ui.folderBankId : (ui.folderSoal !== null ? 'f:' + ui.folderSoal : 'root'); }
  /* pindah tingkat dek: ingat posisi gulir tingkat lama; saat naik, posisi tingkat tujuan dipulihkan */
  function pindahLokasi(ubah, pulihkan) {
    memGulirBank[kunciLokasi()] = window.scrollY || 0;
    ubah();
    ui.cari = ''; ui.tampil = 40;
    var si = document.querySelector('#gq-bank-soal input[type=search]'); if (si) si.value = '';
    isiDaftarSoal(); isiBarPilih();
    var y = pulihkan ? (memGulirBank[kunciLokasi()] || 0) : 0;
    window.scrollTo(0, y);
    setTimeout(function () { window.scrollTo(0, y); }, 60);
  }
  function toastBank(pesan, label, fn) {
    var lama = document.getElementById('bk-toast'); if (lama) lama.remove();
    var t = document.createElement('div');
    t.id = 'bk-toast'; t.className = 'bk-toast gq-tampil-selalu';
    t.innerHTML = '<span class="bk-toast-t"></span>' + (label ? '<button type="button" class="bk-toast-b"></button>' : '');
    t.querySelector('.bk-toast-t').textContent = pesan;
    if (label) { var b = t.querySelector('.bk-toast-b'); b.textContent = label; b.onclick = function (e) { e.stopPropagation(); t.remove(); fn(); }; }
    t.onclick = function () { t.remove(); };
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, label ? 6500 : 3500);
  }
  /* setelah menambah / memindah soal: tetap di Bank Soal, di tingkat dek yang sama (tanpa alert yang memblokir layar) */
  function pastikanDiBank(y) {
    var el = document.getElementById('gq-bank-soal'); if (!el) return;
    if (!el.classList.contains('gq-active')) buka('gq-bank-soal');
    segarkan();
    window.scrollTo(0, y || 0);
  }
  function kembaliKeBankSoal() {
    var y = window.scrollY || 0;
    pastikanDiBank(y);
    [150, 450].forEach(function (ms) {
      setTimeout(function () { if (!aktifEl('gq-bank-soal') && aktifEl('gq-gateway')) pastikanDiBank(y); }, ms);
    });
  }
  function lihatTujuan(dekId, keAkar) {
    pastikanDiBank(0);
    ui.tipe = 'semua';
    pindahLokasi(function () {
      if (keAkar) { ui.folderBankId = null; ui.folderSoal = null; }
      else { ui.folderBankId = dekId || null; ui.folderSoal = dekId ? null : MANUAL; }
    }, false);
    renderSoal();
  }
  function selesaiTambah(baru, total, dekId, rusak) {
    var tujuan = dekId ? labelJalurDekBank(dekId) : 'Soal Manual';
    var lewat = total - baru - (rusak || 0);
    var pesan = baru ? (baru + ' soal masuk ke ' + tujuan) : 'Tidak ada soal baru';
    if (lewat > 0) pesan += ' (' + lewat + ' dilewati karena sudah ada)';
    if (rusak) pesan += ', ' + rusak + ' dilewati karena formatnya tidak valid';
    kembaliKeBankSoal();
    var sudahDiSana = dekId ? ui.folderBankId === dekId : (ui.folderSoal === MANUAL && !ui.folderBankId);
    toastBank(pesan, (baru && !sudahDiSana) ? 'Lihat' : '', function () { lihatTujuan(dekId); });
  }

  /* ---------- tombol + (satu tempat untuk semua aksi Bank Soal) ---------- */
  function tutupFabBank() {
    var w = document.getElementById('gq-fab-bank'); if (!w) return;
    w.querySelector('[data-m=menu]').style.display = 'none';
    w.querySelector('[data-m=fab]').style.transform = 'rotate(0deg)';
  }
  function isiMenuFab(menu) {
    var inDek = !!ui.folderBankId;
    var f = null; daftarFolderSoal.forEach(function (x) { if (x.key === ui.folderSoal) f = x; });
    var adaHapus = !inDek && ui.folderSoal !== null && f && f.items.length && !norm(ui.cari);
    var item = [];
    if (adaHapus) item.push(['hapus', '🗑️', 'Hapus Semua Soal di Folder Ini', true]);
    item.push(['sinkron', '🔄', 'Sinkron dari Kuis']);
    item.push(['pindah', '📦', 'Pindah Dek']);
    item.push(['dokumen', '📄', 'Buat Dokumen Ujian / PH']);
    item.push(['dek', '📁', inDek ? 'Subdek Baru' : 'Dek Baru']);
    item.push(['tambah', '➕', 'Tambah Soal']);
    menu.innerHTML = item.map(function (x) {
      return '<button type="button" class="bk-fab-item' + (x[3] ? ' bahaya' : '') + '" data-j="' + x[0] + '">' + x[1] + ' ' + x[2] + '</button>';
    }).join('');
    menu.querySelectorAll('[data-j]').forEach(function (b) {
      b.onclick = function () {
        tutupFabBank();
        var j = b.getAttribute('data-j');
        if (j === 'tambah') window.Bank.tambahSoal();
        else if (j === 'dek') window.Bank.tambahDekSoal(ui.folderBankId || undefined);
        else if (j === 'dokumen') window.Bank.modePilih();
        else if (j === 'pindah') window.Bank.pindahDek();
        else if (j === 'sinkron') window.Bank.sinkron();
        else if (j === 'hapus') window.Bank.hapusFolderSoal();
      };
    });
  }
  function buatFabBank() {
    var app = document.getElementById('gq-app');
    if (!app || document.getElementById('gq-fab-bank')) return;
    var w = document.createElement('div');
    w.id = 'gq-fab-bank';
    w.innerHTML = '<div class="bk-fab-menu" data-m="menu"></div><button type="button" class="bk-fab-btn" data-m="fab" aria-label="Menu aksi Bank Soal">+</button>';
    app.appendChild(w);
    var menu = w.querySelector('[data-m=menu]'), fab = w.querySelector('[data-m=fab]');
    fab.onclick = function () {
      if (menu.style.display === 'flex') { tutupFabBank(); return; }
      isiMenuFab(menu);
      menu.style.display = 'flex';
      fab.style.transform = 'rotate(45deg)';
    };
    document.addEventListener('click', function (e) { if (!w.contains(e.target)) tutupFabBank(); });
  }
  function aturFabBank(aktif) {
    if (aktif === undefined) aktif = tabAktif();
    var tampil = aktif === 'soal' && !ui.pilih;
    if (tampil) buatFabBank();
    var w = document.getElementById('gq-fab-bank'); if (!w) return;
    w.style.display = tampil ? 'flex' : 'none';
    if (!tampil) tutupFabBank();
  }

  function soalTersaring() {
    var q = norm(ui.cari);
    return soal.filter(function (s) {
      return (ui.tipe === 'semua' || s.tipe === ui.tipe) && (!q || norm(teksCari(s)).indexOf(q) >= 0);
    }).sort(urutSoal);
  }
  function kartuSoal(s, denganDek) {
    var t = tipeDari(s.tipe) || { label: s.tipe };
    var kol = kolDari(s);
    var kunci = terkunciRec(s);
    var judul, sisa;
    if (kunci) {
      judul = sembunyiJawab(s) ? '🔒 Isi soal disembunyikan' : kol[0];
      sisa = [];
    } else {
      judul = (s.tipe === 'jodoh' || s.tipe === 'memory') ? kol[0].split(';').join('  •  ') : kol[0];
      sisa = kol.slice(1);
    }
    var tmbHapus = '<button type="button" class="bk-ib" style="background:#fee2e2;color:#b91c1c;" onclick="Bank.hapusSoal(\'' + s.id + '\')">🗑️</button>';
    var aksi = kunci
      ? '<span style="background:#fef3c7;color:#92400e;border-radius:10px;padding:8px 10px;font-size:11px;font-weight:900;">🔒 Terkunci</span>' + tmbHapus
      : '<button type="button" class="bk-ib" style="background:#f1f5f9;color:#475569;" onclick="Bank.ubahSoal(\'' + s.id + '\')">✏️</button>' + tmbHapus;
    var cek = '';
    if (ui.pilih) cek = !bolehPilih(s)
      ? '<button type="button" onclick="Bank.pilihTerkunci(\'' + s.id + '\')" style="min-height:44px;border:none;border-radius:10px;padding:0 10px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:900;">🔒 Pilih (PIN)</button>'
      : '<label style="display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin:-10px 0 -10px -10px;"><input type="checkbox" style="width:24px;height:24px;accent-color:#4f46e5;" ' + (pilihUrut.indexOf(s.id) >= 0 ? 'checked ' : '') + 'onchange="Bank.centang(\'' + s.id + '\',this.checked)"></label>';
    var asal = denganDek ? (folderDari(s) === MANUAL ? 'Soal Manual' : folderDari(s) + (s.asal ? ' › ' + s.asal : '')) : '';
    return '<div class="bk-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<span style="display:flex;align-items:center;gap:6px;">' + cek + '<span style="background:#e0e7ff;color:#3730a3;border-radius:8px;padding:4px 10px;font-size:11px;font-weight:900;">' + esc(t.label) + '</span></span>' +
        '<div style="display:flex;gap:6px;align-items:center;">' + aksi + '</div></div>' +
      '<div style="font-weight:800;font-size:14px;margin:8px 0 4px;line-height:1.4;">' + esc(judul) + '</div>' +
      (sisa.length ? '<div style="font-size:12px;color:#64748b;line-height:1.5;">' + sisa.map(esc).join(' · ') + '</div>' : '') +
      (asal ? '<div style="font-size:10.5px;color:#94a3b8;margin-top:6px;">📁 ' + esc(asal) + '</div>' : '') +
      (kunci ? '<div style="font-size:10.5px;color:#b45309;margin-top:6px;">🔒 Dari dek terkunci: isi tidak bisa dilihat atau diedit, tetapi bisa dihapus.</div>' : '') +
      '</div>';
  }
  function kartuFolder(f, idx, jenis) {
    var n = f.items.length;
    var ket = jenis === 'soal' ? (n + ' soal' + (ringkasTipe(f.items) ? ' • ' + ringkasTipe(f.items) : '')) : (n + ' gambar');
    return '<div class="bk-card" onclick="Bank.bukaFolder(\'' + jenis + '\',' + idx + ')" style="display:flex;align-items:center;gap:12px;cursor:pointer;">' +
      '<div style="font-size:30px;flex:0 0 auto;">' + (f.manual ? '✍️' : '📁') + '</div>' +
      '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;line-height:1.25;word-break:break-word;">' + esc(f.nama) + (f.kunci ? ' 🔒' : '') + '</div>' +
      '<div style="font-size:11.5px;color:#64748b;margin-top:3px;line-height:1.4;">' + esc(ket) + '</div>' +
      (f.kunci ? '<div style="font-size:10.5px;color:#b45309;margin-top:2px;">Terkunci • tidak bisa diedit, tetapi bisa dihapus</div>' : '') + '</div>' +
      '<div style="font-size:22px;color:#94a3b8;flex:0 0 auto;">›</div></div>';
  }
  function tombolKembaliFolder(jenis, nama, jumlah, kunci) {
    var js = "Bank.tutupFolder('" + jenis + "')";
    return bcHtml([{ t: jenis === 'soal' ? 'Bank Soal' : 'Bank Gambar', js: js }, { t: nama + ' (' + jumlah + ')' }], js) +
      (kunci ? '<div style="background:rgba(251,191,36,0.2);color:#fef3c7;border-radius:12px;padding:8px 12px;font-size:12px;margin:0 4px 10px;line-height:1.4;">🔒 Soal dari dek terkunci tidak bisa dilihat isinya atau diedit, tetapi boleh dihapus tanpa PIN untuk melegakan memori.</div>' : '');
  }

  function kartuDekBank(d) {
    var n = jumlahSoalDekBank(d.id, true), anak = anakBankDek(d.id).length;
    var idsPilih = turunanBankDekIds(d.id);
    var soalBisaDipilih = soal.filter(function (x) { return idsPilih.indexOf(x.bankDekId) >= 0 && bolehPilih(x); });
    var semuaPilih = soalBisaDipilih.length > 0 && soalBisaDipilih.every(function (x) { return pilihUrut.indexOf(x.id) >= 0; });
    var cek = ui.pilih ? '<label onclick="event.stopPropagation()" style="display:flex;align-items:center;min-width:34px;min-height:44px;"><input type="checkbox" ' + (semuaPilih ? 'checked ' : '') + 'aria-label="Pilih semua soal dek ' + esc(d.nama) + '" style="width:23px;height:23px;accent-color:#4f46e5;" onchange="Bank.pilihDekSoal(&quot;' + d.id + '&quot;,this.checked)"></label>' : '';
    return '<div class="bk-card" style="display:flex;align-items:center;gap:10px;cursor:pointer;" onclick="Bank.bukaDekSoal(&quot;' + d.id + '&quot;)">' + cek +
      '<div style="font-size:28px;flex:0 0 auto;">' + (anak ? '🗂️' : '📁') + '</div>' +
      '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(d.nama) + '</div>' +
      '<div style="font-size:11.5px;color:#64748b;margin-top:3px;">' + n + ' soal dalam dek ini' + (anak ? ' • ' + anak + ' subdek' : '') + '</div></div>' +
      '<div style="font-size:22px;color:#94a3b8;">›</div></div>';
  }
  function isiDekSoalKustom(daftar, q) {
    var d = dekBankById(ui.folderBankId);
    if (!d) { ui.folderBankId = null; return null; }
    var ids = turunanBankDekIds(d.id);
    var jumlah = soal.filter(function (s) { return ids.indexOf(s.bankDekId) >= 0; }).length;
    var seg = [{ t: 'Bank Soal', js: 'Bank.keDekSoal(&quot;&quot;)' }];
    rantaiDek(d.id).forEach(function (x, i, arr) {
      seg.push(i === arr.length - 1 ? { t: x.nama } : { t: x.nama, js: 'Bank.keDekSoal(&quot;' + x.id + '&quot;)' });
    });
    var html = bcHtml(seg, 'Bank.tutupDekSoal()') +
      '<div style="color:#e0e7ff;font-size:11px;margin:0 4px 10px;">' + jumlah + ' soal dalam dek dan seluruh subdeknya. ' + (ui.pilih ? 'Centang dek untuk memilih semua soal di dalamnya.' : 'Tekan + di kanan bawah untuk menambah soal atau subdek.') + '</div>';
    var anak = anakBankDek(d.id);
    if (anak.length) html += '<div style="font-size:12px;font-weight:900;color:#e0e7ff;margin:8px 4px 6px;">SUBDEK</div>' + anak.map(kartuDekBank).join('');
    var milik = (q ? daftar.filter(function (s) { return ids.indexOf(s.bankDekId) >= 0; }) : daftar.filter(function (s) { return s.bankDekId === d.id; }));
    html += '<div style="font-size:12px;font-weight:900;color:#e0e7ff;margin:12px 4px 6px;">SOAL ' + (q ? 'DALAM DEK INI' : 'DI FOLDER INI') + ' (' + milik.length + ')</div>';
    if (milik.length) html += milik.slice(0, ui.tampil).map(function (s) { return kartuSoal(s, false); }).join('');
    else html += '<div style="background:rgba(255,255,255,.1);border-radius:14px;padding:18px;color:#e0e7ff;text-align:center;font-size:12px;">Belum ada soal langsung di folder ini. Tambahkan soal atau buka subdek.</div>';
    if (milik.length > ui.tampil) html += '<button type="button" class="bk-big" style="background:rgba(255,255,255,.18);color:#fff;" onclick="Bank.lebih()">Tampilkan lebih banyak (' + (milik.length - ui.tampil) + ' lagi)</button>';
    return html;
  }
  function isiDaftarSoal() {
    var box = document.getElementById('bk-daftar-soal'); if (!box) return;
    var daftar = soalTersaring(), q = norm(ui.cari), html = '', info = '';
    var kosong = function (t) { return '<div style="background:rgba(255,255,255,0.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;">' + t + '</div>'; };
    var lebihBtn = function (sisa) { return sisa > 0 ? '<button type="button" class="bk-big" style="background:rgba(255,255,255,0.18);color:#fff;" onclick="Bank.lebih()">Tampilkan lebih banyak (' + sisa + ' lagi)</button>' : ''; };
    if (ui.folderBankId) {
      html = isiDekSoalKustom(daftar, q);
      if (html === null) { isiDaftarSoal(); return; }
      var aktifDek = dekBankById(ui.folderBankId);
      info = aktifDek ? jumlahSoalDekBank(aktifDek.id, true) + ' soal dalam dek dan subdek' : '0 soal';
    } else if (daftar.length === 0) {
      var folderKosong = bankDek.filter(function (d) { return !d.parentId; });
      html = folderKosong.map(kartuDekBank).join('') + kosong(soal.length ? 'Tidak ada soal yang cocok.' : 'Bank soal masih kosong. Soal dari kuis yang kamu simpan akan masuk ke sini otomatis, atau tekan tombol <b>+</b> di kanan bawah lalu pilih <b>Tambah Soal</b>.');
      ui.folderSoal = null; info = '0 soal ditampilkan';
    } else if (q) {
      html = daftar.slice(0, ui.tampil).map(function (s) { return kartuSoal(s, true); }).join('') + lebihBtn(daftar.length - ui.tampil);
      info = daftar.length + ' soal ditemukan';
    } else {
      daftarFolderSoal = hitungFolder(daftar.filter(function (s) { return !s.bankDekId; }), true);
      var customRoots = bankDek.filter(function (d) { return !d.parentId; }).map(kartuDekBank).join('');
      var f = null;
      if (ui.folderSoal !== null) daftarFolderSoal.forEach(function (x) { if (x.key === ui.folderSoal) f = x; });
      if (!f) ui.folderSoal = null;
      if (!f) {
        html = (customRoots ? '<div style="font-size:12px;font-weight:900;color:#e0e7ff;margin:6px 4px;">DEK BUATAN SENDIRI</div>' + customRoots : '') +
          (daftarFolderSoal.length ? '<div style="font-size:12px;font-weight:900;color:#e0e7ff;margin:12px 4px 6px;">DEK ASAL KUIS</div>' + daftarFolderSoal.map(function (x, i) { return kartuFolder(x, i, 'soal'); }).join('') : '');
        info = bankDek.length + ' dek buatan • ' + daftar.length + ' soal';
      } else {
        html = tombolKembaliFolder('soal', f.nama, f.items.length, f.kunci);
        var grup = {}, urut = [];
        f.items.forEach(function (s) {
          var g = f.manual ? '' : (s.asal || s.judul || 'Lainnya');
          if (!grup[g]) { grup[g] = []; urut.push(g); }
          grup[g].push(s);
        });
        var terpotong = 0;
        if (f.manual || urut.length === 1) {
          html += f.items.slice(0, ui.tampil).map(function (s) { return kartuSoal(s, false); }).join('');
          terpotong = f.items.length - ui.tampil;
        } else {
          urut.sort(function (a, b) { return a.localeCompare(b); });
          daftarGrup = urut.map(function (g) { return { key: f.key + '|' + g }; });
          urut.forEach(function (g, i) {
            var buka = !!ui.grupBuka[f.key + '|' + g];
            html += '<div onclick="Bank.toggleGrup(' + i + ')" style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,0.16);color:#fff;border-radius:14px;padding:12px 14px;margin-bottom:8px;min-height:44px;cursor:pointer;box-sizing:border-box;">' +
              '<span style="font-size:18px;">' + (buka ? '📂' : '📁') + '</span>' +
              '<span style="flex:1;min-width:0;font-weight:800;font-size:13.5px;word-break:break-word;">' + esc(g) + '</span>' +
              '<span style="font-size:12px;opacity:.85;">' + grup[g].length + '</span>' +
              '<span style="font-size:14px;">' + (buka ? '▾' : '▸') + '</span></div>';
            if (buka) {
              html += grup[g].slice(0, ui.tampil).map(function (s) { return kartuSoal(s, false); }).join('');
              if (grup[g].length > ui.tampil) terpotong += grup[g].length - ui.tampil;
            }
          });
        }
        html += lebihBtn(terpotong);
        info = f.items.length + ' soal di folder ini';
      }
    }
    box.innerHTML = html;
    var dalam = !!(ui.folderBankId || ui.folderSoal !== null);
    var kp = document.getElementById('bk-kepala'); if (kp) kp.style.display = dalam ? 'none' : '';
    var el = document.getElementById('bk-info-soal');
    if (el) { el.textContent = info; el.style.display = dalam ? 'none' : ''; }
    var bp = box.querySelector('.bk-bc-path'); if (bp) bp.scrollLeft = bp.scrollWidth;
  }
  function renderSoal() {
    var el = document.getElementById('gq-bank-soal'); if (!el) return;
    var chips = [{ key: 'semua', label: 'Semua', n: soal.length }].concat(TIPE.map(function (t) { return { key: t.key, label: t.label, n: soal.filter(function (s) { return s.tipe === t.key; }).length }; }));
    el.innerHTML =
      '<div id="bk-kepala">' + kepala('🗂️', 'Bank Soal', 'Soal dari semua kuis, dikelompokkan per dek') + '</div>' +
      '<div class="bk-chips">' + chips.map(function (c) { return '<button type="button" class="bk-chip' + (ui.tipe === c.key ? ' on' : '') + '" onclick="Bank.filterTipe(\'' + c.key + '\')">' + esc(c.label) + ' (' + c.n + ')</button>'; }).join('') + '</div>' +
      '<input type="search" class="bk-in" style="margin-bottom:10px;" placeholder="🔍 Cari isi soal..." value="' + esc(ui.cari) + '" oninput="Bank.cariSoal(this.value)">' +
      '<div id="bk-info-soal" style="color:#e0e7ff;font-size:12px;margin:0 4px 8px;"></div>' +
      '<div id="bk-bar-pilih"></div>' +
      '<div id="bk-daftar-soal"></div>';
    isiDaftarSoal(); isiBarPilih(); aturFabBank();
  }

  /* ---------- dialog soal (tambah / ubah) ---------- */
  function tutupDlg() { var d = document.getElementById('gq-bank-dlg'); if (d) d.remove(); }
  function dlg(html, kelas) {
    tutupDlg();
    var ov = document.createElement('div');
    ov.id = 'gq-bank-dlg'; ov.className = 'bk-ov gq-tampil-selalu';
    ov.innerHTML = '<div class="bk-sheet ' + (kelas || '') + '">' + html + '</div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) tutupDlg(); });
    document.body.appendChild(ov);
    return ov;
  }
  function dialogSoal(idUbah) {
    var lama = null;
    for (var i = 0; i < soal.length; i++) if (soal[i].id === idUbah) lama = soal[i];
    if (lama && terkunciRec(lama)) { alert('Soal dari dek terkunci tidak bisa diedit.'); return; }
    var tipe = lama ? lama.tipe : (ui.tipe !== 'semua' ? ui.tipe : 'pg');
    var ov = dlg(
      '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:10px;text-align:center;">' + (lama ? '✏️ Ubah Soal' : '➕ Tambah ke Bank Soal') + '</div>' +
      (lama ? '' : '<div class="bk-chips" id="bk-tipe-pilih" style="margin-bottom:8px;"></div>') +
      '<div id="bk-format" style="background:#eef2ff;border-radius:12px;padding:10px;font-size:12px;color:#3730a3;line-height:1.5;margin-bottom:10px;"></div>' +
      '<label style="display:block;font-size:12px;font-weight:800;color:#475569;margin:8px 0 4px;">Simpan di dek / folder</label>' +
      '<select id="bk-dek-pilih" class="bk-in" style="margin-bottom:8px;">' + opsiDekBank(lama ? (lama.bankDekId || '') : (ui.folderBankId || '')) + '</select>' +
      '<div id="bk-draft-info" style="display:none;background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:10px;padding:8px 10px;font-size:11px;margin-bottom:8px;">Ada draft sebelumnya untuk soal ini. Pilih Pulihkan untuk memakainya.</div>' +
      '<textarea id="bk-ta" class="bk-in" rows="' + (lama ? 3 : 5) + '" placeholder="Tulis soal di sini (satu baris = satu soal)"></textarea>' +
      (lama ? '' : '<button type="button" data-k="pisah" style="width:100%;min-height:48px;margin-top:10px;border:none;border-radius:12px;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;font-weight:800;font-size:13px;">🪄 Pisahkan Soal Otomatis dari AI</button>') +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">' +
        '<button type="button" class="bk-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="bk-big" style="flex:1;background:#fef3c7;color:#92400e;margin:0;" data-k="draft">💾 Draft</button>' +
        '<button type="button" class="bk-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Simpan</button>' +
      '</div>');
    var ta = ov.querySelector('#bk-ta'), dekPilih = ov.querySelector('#bk-dek-pilih');
    var draftAwal = bacaDraft(K_DRAFT_SOAL);
    if (lama) ta.value = lama.teks;
    if (draftAwal && ((idUbah && draftAwal.id === idUbah) || (!idUbah && !draftAwal.id))) {
      ov.querySelector('#bk-draft-info').style.display = 'block';
      ov.querySelector('#bk-draft-info').innerHTML = 'Draft tersimpan ' + new Date(draftAwal.updatedAt || Date.now()).toLocaleString('id-ID') + ' • <button type="button" id="bk-pulihkan-draft" style="border:0;background:#92400e;color:#fff;border-radius:7px;padding:4px 8px;font-weight:800;">Pulihkan</button>';
      ov.querySelector('#bk-pulihkan-draft').onclick = function () { ta.value = draftAwal.teks || ''; if (dekPilih) dekPilih.value = draftAwal.bankDekId || ''; if (!lama && draftAwal.tipe) { tipe = draftAwal.tipe; gambarFormat(); } };
    }
    function simpanDraftSoal() { simpanDraft(K_DRAFT_SOAL, { id: idUbah || null, tipe: tipe, teks: ta.value, bankDekId: dekPilih ? dekPilih.value : '', updatedAt: Date.now() }); }
    ta.addEventListener('input', simpanDraftSoal);
    dekPilih.addEventListener('change', simpanDraftSoal);
    function gambarFormat() {
      var t = tipeDari(tipe);
      ov.querySelector('#bk-format').innerHTML = '<b>' + esc(t.judul) + '</b><br>Format: ' + esc(t.ket) + '<br><i style="color:#64748b;">Contoh: ' + esc(t.contoh) + '</i>';
      var pil = ov.querySelector('#bk-tipe-pilih');
      if (pil) pil.innerHTML = TIPE.map(function (x) { return '<button type="button" class="bk-chip" data-t="' + x.key + '" style="' + (x.key === tipe ? 'background:#fbbf24;color:#451a03;' : 'background:#e0e7ff;color:#3730a3;') + '">' + esc(x.label) + '</button>'; }).join('');
      if (pil) pil.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { tipe = b.getAttribute('data-t'); gambarFormat(); simpanDraftSoal(); }; });
    }
    gambarFormat();
    var bPisah = ov.querySelector('[data-k=pisah]');
    if (bPisah) bPisah.onclick = function () { bukaPemisah(tipe, dekPilih.value || ''); };
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=draft]').onclick = function () { simpanDraftSoal(); alert('Draft soal tersimpan di perangkat ini.'); };
    ov.querySelector('[data-k=ok]').onclick = function () {
      var baris = barisDari(ta.value);
      if (!baris.length) { alert('Tulis dulu soalnya.'); return; }
      if (lama) baris = baris.slice(0, 1);
      var salah = [];
      baris.forEach(function (b, n) { var m = validasi(tipe, b); if (m) salah.push('Baris ' + (n + 1) + ': ' + m); });
      if (salah.length) { alert('Format belum sesuai:\n' + salah.slice(0, 4).join('\n') + '\n\nFormat ' + tipeDari(tipe).judul + ':\n' + tipeDari(tipe).ket); return; }
      if (lama) {
        var kunci = tipe + '|' + norm(baris[0]);
        var dobel = soal.some(function (s) { return s.id !== lama.id && s.tipe + '|' + norm(s.teks) === kunci; });
        if (dobel) { alert('Soal yang sama sudah ada di bank.'); return; }
        lama.teks = baris[0];
        lama.bankDekId = dekPilih.value || '';
        hapusDraft(K_DRAFT_SOAL);
        simpanSoal(); tutupDlg(); segarkan();
        return;
      }
      var baru = 0;
      mulaiBatch();
      baris.forEach(function (b) { if (tambahSoal(tipe, b, 'manual', 'Ditambah manual', '', dekPilih.value || '')) baru++; });
      batch = null;
      hapusDraft(K_DRAFT_SOAL);
      simpanSoal(); tutupDlg();
      selesaiTambah(baru, baris.length, dekPilih.value || '', 0);
    };
  }

  /* ---------- pindah soal ke dek: pilih sumber, centang soal, pilih dek tujuan ---------- */
  function dialogPindahDek() {
    if (!soal.length) { alert('Bank soal masih kosong.'); return; }
    var sumber = [], cur = 0, pilih = {};
    hitungFolder(soal.filter(function (s) { return !s.bankDekId; }), true).forEach(function (f) { sumber.push({ k: 'f', nama: f.nama, items: f.items }); });
    bankDek.forEach(function (d) { var it = soal.filter(function (s) { return s.bankDekId === d.id; }); if (it.length) sumber.push({ k: 'd', nama: labelJalurDekBank(d.id), items: it }); });
    var lbl = 'display:block;font-size:12px;font-weight:800;color:#475569;margin:8px 0 4px;';
    var ov = dlg(
      '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:6px;text-align:center;">📦 Pindah Soal ke Dek</div>' +
      '<label style="' + lbl + '">1. Pindahkan dari</label><select id="pd-dari" class="bk-in">' + sumber.map(function (s, i) { return '<option value="' + i + '">' + esc(s.nama) + ' (' + s.items.length + ')</option>'; }).join('') + '</select>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;"><span id="pd-info" style="font-size:11.5px;color:#64748b;"></span><button type="button" id="pd-semua" style="min-height:36px;border:none;border-radius:8px;background:#e0e7ff;color:#312e81;font-size:11px;font-weight:800;padding:0 10px;">☑️ Pilih / Batal Semua</button></div>' +
      '<div id="pd-list" style="max-height:34vh;overflow-y:auto;margin-top:6px;"></div>' +
      '<label style="' + lbl + '">2. Pindahkan ke</label><select id="pd-ke" class="bk-in">' + opsiDekBank('') + '</select>' +
      '<div style="display:flex;gap:8px;margin-top:12px;"><button type="button" class="bk-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button><button type="button" class="bk-big" style="flex:1.3;background:linear-gradient(135deg,#059669,#10b981);color:#fff;margin:0;" data-k="ok">Pindahkan</button></div>');
    function bisa() { return sumber[cur].items.filter(function (x) { return !terkunciRec(x); }); }
    function info() {
      var n = bisa().filter(function (x) { return pilih[x.id]; }).length, kunci = sumber[cur].items.length - bisa().length;
      ov.querySelector('#pd-info').textContent = n + ' dipilih' + (kunci ? ' • ' + kunci + ' soal terkunci dilewati' : '');
    }
    function daftar() {
      var box = ov.querySelector('#pd-list');
      box.innerHTML = bisa().map(function (x) {
        var t = tipeDari(x.tipe) || { label: x.tipe }, k = kolDari(x)[0] || '', teks = (x.tipe === 'jodoh' || x.tipe === 'memory') ? k.split(';').join(' • ') : k;
        return '<label style="display:flex;align-items:flex-start;gap:8px;padding:8px;border:1.5px solid #e2e8f0;border-radius:10px;margin-bottom:6px;font-size:12px;"><input type="checkbox" data-id="' + esc(x.id) + '"' + (pilih[x.id] ? ' checked' : '') + ' style="width:20px;height:20px;flex:0 0 auto;accent-color:#4f46e5;"><span style="min-width:0;word-break:break-word;"><b style="color:#3730a3;">' + esc(t.label) + '</b> ' + esc(teks.length > 110 ? teks.slice(0, 110) + '…' : teks) + '</span></label>';
      }).join('') || '<div style="color:#64748b;font-size:12px;padding:8px;">Tidak ada soal yang bisa dipindah dari sini.</div>';
      box.querySelectorAll('[data-id]').forEach(function (c) { c.onchange = function () { pilih[c.getAttribute('data-id')] = c.checked; info(); }; });
      info();
    }
    ov.querySelector('#pd-dari').onchange = function () { cur = +this.value; pilih = {}; daftar(); };
    ov.querySelector('#pd-semua').onclick = function () { var b = bisa(), semua = b.every(function (x) { return pilih[x.id]; }); b.forEach(function (x) { pilih[x.id] = !semua; }); daftar(); };
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      var ke = ov.querySelector('#pd-ke').value, n = 0;
      if (!bisa().some(function (x) { return pilih[x.id]; })) { alert('Centang dulu soal yang mau dipindah.'); return; }
      if (!ke && sumber[cur].k !== 'd') { alert('Pilih dek tujuan dulu.'); return; }
      bisa().forEach(function (x) { if (pilih[x.id]) { x.bankDekId = ke; n++; } });
      simpanSoal(); tutupDlg();
      kembaliKeBankSoal();
      toastBank(n + ' soal dipindahkan ke ' + (ke ? labelJalurDekBank(ke) : 'Bank Soal umum'), 'Lihat', function () { lihatTujuan(ke, !ke); });
    };
    daftar();
  }

  /* =====================================================================
     PEMISAH SOAL OTOMATIS (tempel teks dari AI, pilih soal, masukkan ke bank)
     Berlaku untuk semua jenis: PG, PGK, B/S, Kalimat, Jodoh, Memory, Urut
     ===================================================================== */
  var TINGKAT = ['mudah', 'sedang', 'sulit'];
  var hasilPisah = [];

  function hapusNomor(t) { return String(t == null ? '' : t).replace(/^\s*(?:soal\s*)?\d+\s*[\.\)\:]\s*/i, '').trim(); }
  function nomorDari(t) { var m = String(t || '').match(/^\s*(?:soal\s*)?(\d+)\s*[\.\)\:]/i); return m ? m[1] + '.' : '•'; }
  function bersih(t) { return String(t == null ? '' : t).replace(/\*+/g, '').replace(/\s+/g, ' ').trim(); }
  function aman(t) { return bersih(t).replace(/\|/g, '/'); }
  function awalLangkah(t) {
    return String(t).replace(/^\s*(?:langkah\s*\d+\s*[:\.\)\-]?|tahap\s*\d+\s*[:\.\)\-]?|\d+\s*[\.\)]|[-•*]|[a-zA-Z]\s*[\.\)])\s*/i, '').trim();
  }
  var RE_KUNCI = /^(?:jawaban|kunci(?:\s*jawaban)?|answer|ans)\s*[:\-]\s*(.+)$/i;

  /* satu teks panjang dibagi menjadi blok-blok soal */
  function bagiBlok(teks, tipe) {
    teks = String(teks || '').replace(/\r/g, '').trim();
    if (tipe === 'pg' || tipe === 'pgk' || tipe === 'bs') {
      var p1 = teks.split(/\n(?=\s*(?:soal\s*)?\d+\s*[\.\)]\s+)/i);
      if (p1.length > 1) return p1;
      return teks.split(/\n\s*\n+/);
    }
    var b = teks.split(/\n\s*\n+/);
    if (b.length === 1 && tipe === 'urut') {
      var p2 = teks.split(/\n(?=\s*(?:soal\s*\d+\s*[:\.\)]?|\d+\s*[\.\)]\s*(?:urutkan|susun|urutan)))/i);
      if (p2.length > 1) return p2;
    }
    return b;
  }

  /* soal yang sudah berbentuk "kolom | kolom | ..." dipakai apa adanya */
  function uraiPipa(tipe, baris) {
    var no = nomorDari(baris), isi = hapusNomor(baris);
    var kol = isi.split('|').map(function (x) { return x.trim(); });
    var ti = -1;
    for (var i = 1; i < kol.length; i++) if (TINGKAT.indexOf(kol[i].toLowerCase()) >= 0) { ti = i; break; }
    var dasar = ti < 0 ? kol : kol.slice(0, ti);
    var m = validasi(tipe, dasar.join(' | '));
    if (m) return { err: m };
    var tampil = (tipe === 'jodoh' || tipe === 'memory') ? dasar[0].split(';').map(function (x) { return x.trim(); }).join('  •  ') : dasar[0];
    return { item: {
      no: no, tanya: tampil, kunci: (tipe === 'pg' || tipe === 'bs') ? (dasar[1] || '') : (tipe === 'pgk' ? [dasar[1], dasar[2]].filter(Boolean).join(', ') : dasar.slice(1).join(' · ')),
      dasar: dasar.join(' | '), own: ti < 0 ? '' : kol[ti].toLowerCase(), ekstra: ti < 0 ? '' : kol.slice(ti + 1).join(' | '), adaEkstra: ti >= 0 && kol.length > ti + 1
    } };
  }

  function uraiPilihan(tipe, baris) {
    var no = nomorDari(baris[0]), tanya = [], opsi = [], kunci = '', kunciTeks = '', bintang = [];
    baris.forEach(function (b, idx) {
      var mk = b.match(RE_KUNCI);
      if (mk) { kunciTeks = mk[1].trim(); return; }
      var mo = b.match(/^(\*?)\s*\(?([A-Da-d])[\.\)]\s*(.+)$/);
      if (mo) {
        var tek = bersih(mo[3]);
        opsi.push({ h: mo[2].toUpperCase(), t: tek });
        if (mo[1] === '*' || /\*\s*$/.test(mo[3])) bintang.push(mo[2].toUpperCase());
        return;
      }
      if (!opsi.length) tanya.push(idx === 0 ? hapusNomor(b) : b);
    });
    var soalTeks = aman(tanya.join(' '));
    if (!soalTeks) return { err: 'teks pertanyaan tidak ditemukan' };
    if (tipe === 'pg') {
      var mh = kunciTeks.match(/^\(?([A-Da-d])(?![A-Za-z])/);
      var kh = mh ? mh[1].toUpperCase() : (bintang.length === 1 ? bintang[0] : '');
      if (opsi.length < 2) return { err: 'pilihan A-D kurang dari 2' };
      if (!kh) return { err: 'kunci jawaban tidak ditemukan (tulis "Jawaban: B")' };
      var benar = null, salah = [];
      opsi.forEach(function (o) { if (o.h === kh && !benar) benar = o; else salah.push(o.t); });
      if (!benar) return { err: 'kunci ' + kh + ' tidak cocok dengan pilihan' };
      salah = salah.slice(0, 3).map(aman);
      while (salah.length < 3) salah.push('-');
      return { item: { no: no, tanya: soalTeks, kunci: kh + '. ' + aman(benar.t), dasar: [soalTeks, aman(benar.t)].concat(salah).join(' | '), own: '', ekstra: '' } };
    }
    /* PG Kompleks */
    var set = {};
    bintang.forEach(function (h) { set[h] = 1; });
    if (kunciTeks) {
      var v = kunciTeks.toUpperCase().replace(/\bDAN\b/g, ',');
      var rapat = v.replace(/[\s,;&\/]/g, '');
      var huruf = /^[A-D]{2,4}$/.test(rapat) ? rapat.split('') : v.split(/[\s,;&\/]+/).filter(function (x) { return /^[A-D]$/.test(x); });
      huruf.forEach(function (h) { set[h] = 1; });
    }
    var daftarKunci = Object.keys(set).sort();
    if (opsi.length < 4) return { err: 'PG Kompleks butuh 4 pilihan A-D' };
    if (daftarKunci.length !== 2) return { err: 'PG Kompleks harus punya tepat 2 jawaban benar (tulis "Jawaban: A, C")' };
    var bn = opsi.filter(function (o) { return set[o.h]; }).map(function (o) { return aman(o.t); });
    var sl = opsi.filter(function (o) { return !set[o.h]; }).map(function (o) { return aman(o.t); });
    if (bn.length < 2 || sl.length < 2) return { err: 'pilihan benar/salah tidak lengkap' };
    return { item: { no: no, tanya: soalTeks, kunci: daftarKunci.join(', '), dasar: [soalTeks, bn[0], bn[1], sl[0], sl[1]].join(' | '), own: '', ekstra: '' } };
  }

  function uraiBS(baris) {
    var no = nomorDari(baris[0]), tanya = [], jawab = '';
    baris.forEach(function (b, idx) {
      var mk = b.match(RE_KUNCI);
      if (mk) { var mv = mk[1].trim().match(/^(benar|betul|salah|true|false|b|s)(?![A-Za-z])/i); if (mv) jawab = /^(b|t)/i.test(mv[1]) ? 'B' : 'S'; return; }
      if (!jawab) tanya.push(idx === 0 ? hapusNomor(b) : b);
    });
    var t = aman(tanya.join(' '));
    if (!t) return { err: 'pernyataan tidak ditemukan' };
    if (!jawab) return { err: 'kunci tidak ditemukan (tulis "Jawaban: Benar" atau "Jawaban: Salah")' };
    return { item: { no: no, tanya: t, kunci: jawab === 'B' ? 'Benar' : 'Salah', dasar: t + ' | ' + jawab, own: '', ekstra: '' } };
  }

  function uraiKalimat(baris) {
    var no = nomorDari(baris[0]), kalimat = aman(hapusNomor(baris[0])), peng = '';
    for (var i = 1; i < baris.length; i++) {
      var m = baris[i].match(/^(?:kata\s+)?(?:pengecoh|distraktor|distractor|salah)\s*[:\-]\s*(.+)$/i);
      if (m) peng = m[1];
    }
    var daftar = peng.split(/[,;]/).map(aman).filter(Boolean);
    if (!kalimat) return { err: 'kalimat tidak ditemukan' };
    if (!daftar.length) return { err: 'kata pengecoh tidak ditemukan (tulis "Pengecoh: kata1, kata2")' };
    return { item: { no: no, tanya: kalimat, kunci: 'Pengecoh: ' + daftar.join(', '), dasar: kalimat + ' | ' + daftar.join(', '), own: '', ekstra: '' } };
  }

  var PEMISAH_PASANG = [/^(.+?)\s*(?:=>|->|→|=)\s*(.+)$/, /^(.+?)\s+[–—-]\s+(.+)$/, /^(.+?)\s*[:：]\s+(.+)$/];
  function uraiPasangan(baris) {
    var no = nomorDari(baris[0]), judul = '', pasang = [], rusak = false;
    baris.forEach(function (b, idx) {
      var t = idx === 0 ? hapusNomor(b) : b;
      t = t.replace(/^\s*(?:[-•*]|\d+\s*[\.\)]|[a-zA-Z]\s*[\.\)])\s+/, '');
      var m = null;
      for (var pi = 0; pi < PEMISAH_PASANG.length && !m; pi++) m = t.match(PEMISAH_PASANG[pi]);
      if (m && bersih(m[1]) && bersih(m[2])) {
        var kiri = bersih(m[1]), kanan = bersih(m[2]);
        if (/[=;|]/.test(kiri + kanan)) { rusak = true; return; }
        pasang.push([kiri, kanan]);
      } else if (!pasang.length && !judul) {
        judul = bersih(t.replace(/[:：]\s*$/, ''));
      }
    });
    if (rusak) return { err: 'pasangan memakai tanda = ; atau | di dalam teks' };
    if (pasang.length < 2) return { err: 'butuh minimal 2 pasangan (tulis "Kiri = Kanan" per baris)' };
    var dasar = pasang.map(function (p) { return p[0] + '=' + p[1]; }).join(' ; ');
    return { item: { no: no, tanya: judul || (pasang.length + ' pasangan'), kunci: pasang.map(function (p) { return p[0] + ' ↔ ' + p[1]; }).join(' • '), dasar: dasar, own: '', ekstra: '' } };
  }

  function uraiUrut(baris) {
    var no = nomorDari(baris[0]), perintah = aman(hapusNomor(baris[0]));
    var langkah = baris.slice(1).map(awalLangkah).map(aman).filter(Boolean);
    if (!perintah) return { err: 'perintah soal tidak ditemukan' };
    if (langkah.length < 3) return { err: 'butuh minimal 3 langkah di bawah perintah' };
    return { item: { no: no, tanya: perintah, kunci: langkah.join(' → '), dasar: [perintah].concat(langkah).join(' | '), own: '', ekstra: '' } };
  }

  function uraiBlok(tipe, baris) {
    if (baris.length === 1 && baris[0].indexOf('|') >= 0) return uraiPipa(tipe, baris[0]);
    if (tipe === 'pg' || tipe === 'pgk') return uraiPilihan(tipe, baris);
    if (tipe === 'bs') return uraiBS(baris);
    if (tipe === 'kalimat') return uraiKalimat(baris);
    if (tipe === 'jodoh' || tipe === 'memory') return uraiPasangan(baris);
    if (tipe === 'urut') return uraiUrut(baris);
    return { err: 'jenis soal tidak dikenal' };
  }

  function pisahkanTeks(teks, tipe) {
    var hasil = [], gagal = [];
    bagiBlok(teks, tipe).forEach(function (b) {
      var baris = b.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!baris.length) return;
      var unit = (baris.length > 1 && baris.every(function (x) { return x.indexOf('|') >= 0; })) ? baris.map(function (x) { return [x]; }) : [baris];
      unit.forEach(function (u) {
        var r = uraiBlok(tipe, u);
        if (r.item) hasil.push(r.item); else gagal.push({ teks: ringkasTeks(u[0], 60), alasan: r.err });
      });
    });
    hasil.forEach(function (x) { x.dipilih = true; });
    return { hasil: hasil, gagal: gagal };
  }
  function ringkasTeks(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; }

  function susunBaris(it, tingkat, grup, tipe) {
    var baris = it.dasar + ' | ' + (it.own || tingkat);
    if (it.adaEkstra) baris += ' | ' + it.ekstra;
    else if (grup && (tipe === 'pg' || tipe === 'pgk')) baris += ' | ' + grup;
    return baris;
  }

  var CONTOH_PISAH = {
    pg: '1. Hewan pemakan daging disebut...\nA. Herbivora\nB. Karnivora\nC. Omnivora\nD. Insektivora\nJawaban: B',
    pgk: '1. Pilih dua hewan herbivora!\nA. Sapi\nB. Harimau\nC. Kambing\nD. Elang\nJawaban: A, C',
    bs: '1. Matahari terbit dari arah timur.\nJawaban: Benar',
    kalimat: '1. Ibu pergi ke pasar pagi ini\nPengecoh: tidur, bola',
    jodoh: '1. Jodohkan hewan dengan makanannya\nSapi = Herbivora\nHarimau = Karnivora\nAyam = Omnivora',
    memory: 'Paket 1\n2x5 = 10\n3x4 = 12\n6x3 = 18\n4x5 = 20',
    urut: '1. Urutkan siklus hidup kupu-kupu\nTelur\nUlat\nKepompong\nKupu-kupu'
  };
  function promptAi(tipe, topik) {
    topik = topik || '[TOPIK]';
    var aturanUmum = 'JANGAN gunakan tanda bintang (**), huruf tebal, atau penjelasan tambahan.';
    var contoh = CONTOH_PISAH[tipe] || '';
    var kepala = {
      pg: 'Buatkan 10 soal Pilihan Ganda SD tentang "' + topik + '".\nATURAN WAJIB:\n1. Beri nomor 1. 2. 3. dst.\n2. Pilihan wajib A. B. C. D. (masing-masing di baris baru).\n3. Tulis kunci di baris terakhir tiap soal: Jawaban: B\n4. ',
      pgk: 'Buatkan 10 soal Pilihan Ganda Kompleks SD tentang "' + topik + '" (setiap soal TEPAT 2 jawaban benar dan 2 jawaban salah).\nATURAN WAJIB:\n1. Beri nomor 1. 2. 3. dst.\n2. Pilihan wajib A. B. C. D. (masing-masing di baris baru).\n3. Tulis 2 kunci di baris terakhir: Jawaban: A, C\n4. ',
      bs: 'Buatkan 10 soal Benar atau Salah SD tentang "' + topik + '".\nATURAN WAJIB:\n1. Beri nomor 1. 2. 3. dst.\n2. Tulis pernyataan singkat yang jelas benar atau salahnya.\n3. Tulis kunci di baris berikutnya: Jawaban: Benar atau Jawaban: Salah\n4. ',
      kalimat: 'Buatkan 10 soal menyusun kalimat SD tentang "' + topik + '".\nATURAN WAJIB:\n1. Beri nomor 1. 2. 3. dst.\n2. Baris pertama tiap soal: kalimat yang benar dan lengkap.\n3. Baris kedua: Pengecoh: kata1, kata2 (kata yang tidak ada di kalimat).\n4. Beri 1 baris kosong antar soal.\n5. ',
      jodoh: 'Buatkan 5 paket soal menjodohkan SD tentang "' + topik + '", masing-masing 4 pasangan.\nATURAN WAJIB:\n1. Baris pertama tiap paket: nomor dan judul singkat.\n2. Lalu 4 baris pasangan dengan format: Kiri = Kanan\n3. Beri 1 baris kosong antar paket.\n4. ',
      memory: 'Buatkan 5 paket game memory (mencocokkan kartu) SD tentang "' + topik + '", masing-masing 4 pasang.\nATURAN WAJIB:\n1. Baris pertama tiap paket: Paket 1, Paket 2, dst.\n2. Lalu 4 baris pasangan dengan format: KartuA = KartuB\n3. Beri 1 baris kosong antar paket.\n4. ',
      urut: 'Buatkan 8 soal mengurutkan langkah/kejadian SD tentang "' + topik + '".\nATURAN WAJIB:\n1. Baris pertama tiap soal: nomor dan perintah (contoh: 1. Urutkan siklus hidup kupu-kupu).\n2. Lalu tulis 4 langkah dengan urutan yang BENAR, satu langkah per baris, tanpa nomor.\n3. Beri 1 baris kosong antar soal.\n4. '
    }[tipe] || '';
    return kepala + aturanUmum + '\n\nContoh format wajib:\n' + contoh;
  }
  function salinKeClipboard(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); }
    catch (e) { prompt('Salin teks ini:', teks); }
  }

  function bukaPemisah(tipe, dekAwal) {
    var t = tipeDari(tipe); if (!t) return;
    var lama = document.getElementById('gq-bank-pemisah'); if (lama) lama.remove();
    hasilPisah = [];
    var tingkat = tipe === 'pgk' ? 'sedang' : 'mudah';
    var pakaiGrup = tipe === 'pg' || tipe === 'pgk';
    var page = document.createElement('div');
    page.id = 'gq-bank-pemisah'; page.className = 'gq-tampil-selalu';
    page.style.cssText = 'position:fixed;inset:0;background:#f8fafc;z-index:99997;display:flex;flex-direction:column;overflow:hidden;color:#1e1b4b;';
    page.innerHTML =
      '<div style="padding:14px 16px;padding-top:calc(14px + env(safe-area-inset-top));background:linear-gradient(135deg,#312e81,#4338ca);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
        '<div style="min-width:0;"><div style="font-size:11px;opacity:.85;font-weight:700;">🪄 PEMISAH SOAL OTOMATIS</div><div style="font-size:15px;font-weight:900;">' + esc(t.judul) + '</div></div>' +
        '<button type="button" data-k="kembali" style="flex:0 0 auto;min-height:44px;background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:800;">← Kembali</button></div>' +
      '<div style="padding:14px;overflow-y:auto;flex:1;-webkit-overflow-scrolling:touch;">' +
        '<div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:16px;padding:12px;margin-bottom:12px;">' +
          '<div style="font-size:12px;font-weight:800;margin-bottom:6px;">1. Tempel hasil soal dari AI</div>' +
          '<div style="display:flex;gap:8px;margin-bottom:8px;">' +
            '<input id="bp-topik" class="bk-in" style="flex:1;min-width:0;padding:10px;font-size:13px;" placeholder="Topik (opsional, untuk prompt)">' +
            '<button type="button" data-k="prompt" style="flex:0 0 auto;min-height:44px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:10px;padding:0 12px;font-size:12px;font-weight:800;">📋 Salin Prompt</button></div>' +
          '<textarea id="bp-teks" class="bk-in" rows="7" placeholder="' + esc(CONTOH_PISAH[tipe] || '') + '"></textarea>' +
          '<div style="font-size:11px;color:#64748b;margin-top:6px;line-height:1.45;">Soal yang sudah berformat <b>kolom | kolom</b> juga bisa ditempel. Pisahkan antar soal dengan nomor atau baris kosong.</div>' +
          '<button type="button" data-k="pisah" class="bk-big" style="margin:10px 0 0;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;">⚡ Pisahkan Soal</button></div>' +
        '<div id="bp-hasil" style="display:none;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
            '<span id="bp-info" style="font-size:13px;font-weight:900;"></span>' +
            '<button type="button" data-k="semua" style="min-height:40px;background:#e0e7ff;color:#312e81;border:none;border-radius:8px;padding:0 10px;font-size:11px;font-weight:800;">☑️ Pilih / Batal Semua</button></div>' +
          '<div style="font-size:11.5px;font-weight:800;color:#312e81;margin:0 2px 4px;">Tingkat kesulitan</div>' +
          '<div id="bp-tingkat" style="display:flex;gap:8px;margin-bottom:10px;"></div>' +
          '<div id="bp-list"></div>' +
          '<div id="bp-gagal" style="display:none;background:#fef2f2;border:1.5px solid #fecaca;border-radius:12px;padding:10px;margin-bottom:8px;font-size:11.5px;color:#991b1b;line-height:1.5;"></div>' +
          (pakaiGrup ? '<div style="background:#eef2ff;border:1.5px solid #c7d2fe;border-radius:12px;padding:10px;margin-top:8px;"><div style="font-size:11.5px;font-weight:800;color:#312e81;margin-bottom:4px;">🏷️ Nama Grup Variasi Soal (opsional)</div><input id="bp-grup" class="bk-in" style="font-size:12px;padding:8px 10px;" placeholder="Kosongkan jika bukan soal variasi"></div>' : '') +
        '</div>' +
      '</div>' +
      '<div id="bp-foot" style="display:none;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #e2e8f0;">' +
        '<label style="display:block;font-size:12px;font-weight:800;color:#475569;margin:0 0 4px;">Simpan di dek / folder</label><select id="bp-dek" class="bk-in" style="margin-bottom:8px;">' + opsiDekBank(dekAwal || '') + '</select>' +
        '<button type="button" data-k="masuk" class="bk-big" style="margin:0;background:linear-gradient(135deg,#059669,#10b981);color:#fff;">✅ Masukkan Soal Terpilih ke Bank</button></div>';
    document.body.appendChild(page);

    var q = function (s) { return page.querySelector(s); };
    function gambarTingkat() {
      q('#bp-tingkat').innerHTML = TINGKAT.map(function (x) {
        var on = x === tingkat;
        return '<button type="button" data-tk="' + x + '" style="flex:1;min-height:44px;border:none;border-radius:12px;font-weight:800;font-size:13px;background:' + (on ? '#fbbf24' : '#e0e7ff') + ';color:' + (on ? '#451a03' : '#3730a3') + ';">' + x.charAt(0).toUpperCase() + x.slice(1) + '</button>';
      }).join('');
      q('#bp-tingkat').querySelectorAll('[data-tk]').forEach(function (b) { b.onclick = function () { tingkat = b.getAttribute('data-tk'); gambarTingkat(); }; });
    }
    function gambarHasil() {
      var n = hasilPisah.filter(function (x) { return x.dipilih; }).length;
      q('#bp-info').textContent = 'Ditemukan ' + hasilPisah.length + ' soal (' + n + ' dipilih)';
      q('#bp-list').innerHTML = hasilPisah.map(function (it, i) {
        return '<label style="display:flex;align-items:flex-start;gap:10px;background:' + (it.dipilih ? '#eef2ff' : '#fff') + ';border:2px solid ' + (it.dipilih ? '#6366f1' : '#cbd5e1') + ';border-radius:14px;padding:11px;margin-bottom:8px;">' +
          '<input type="checkbox" data-i="' + i + '"' + (it.dipilih ? ' checked' : '') + ' style="width:22px;height:22px;margin-top:1px;accent-color:#4f46e5;flex:0 0 auto;">' +
          '<div style="flex:1;min-width:0;font-size:12.5px;color:#1e293b;word-break:break-word;"><div style="font-weight:800;margin-bottom:3px;">' + esc(it.no) + ' ' + esc(it.tanya) + '</div>' +
          (it.kunci ? '<div style="font-size:11px;font-weight:700;color:#059669;">' + (tipe === 'bs' || tipe === 'pg' || tipe === 'pgk' ? 'Kunci: ' : '') + esc(it.kunci) + '</div>' : '') + '</div></label>';
      }).join('');
      q('#bp-list').querySelectorAll('[data-i]').forEach(function (c) {
        c.onchange = function () { hasilPisah[parseInt(c.getAttribute('data-i'), 10)].dipilih = c.checked; gambarHasil(); };
      });
      q('[data-k=masuk]').textContent = '✅ Masukkan ' + n + ' Soal Terpilih ke Bank';
    }
    q('[data-k=kembali]').onclick = function () { page.remove(); };
    q('[data-k=prompt]').onclick = function () {
      salinKeClipboard(promptAi(tipe, q('#bp-topik').value.trim()), '✅ Prompt AI disalin! Tempel ke ChatGPT / Gemini, lalu tempel hasilnya di sini.');
    };
    q('[data-k=pisah]').onclick = function () {
      var teks = q('#bp-teks').value;
      if (!teks.trim()) { alert('Tempelkan dulu soal dari AI di kotak atas.'); return; }
      var r = pisahkanTeks(teks, tipe);
      hasilPisah = r.hasil;
      var g = q('#bp-gagal');
      if (r.gagal.length) {
        g.style.display = 'block';
        g.innerHTML = '<b>' + r.gagal.length + ' bagian tidak terbaca:</b><br>' + r.gagal.slice(0, 5).map(function (x) { return '• ' + esc(x.teks) + ' — ' + esc(x.alasan); }).join('<br>') + (r.gagal.length > 5 ? '<br>… dan ' + (r.gagal.length - 5) + ' lainnya' : '');
      } else { g.style.display = 'none'; g.innerHTML = ''; }
      if (!hasilPisah.length) {
        q('#bp-hasil').style.display = g.style.display === 'block' ? 'block' : 'none';
        q('#bp-foot').style.display = 'none';
        q('#bp-info').textContent = 'Tidak ada soal yang terbaca';
        q('#bp-list').innerHTML = ''; q('#bp-tingkat').innerHTML = '';
        if (g.style.display !== 'block') alert('Soal tidak terbaca. Coba salin Prompt AI lalu minta AI memakai format itu.');
        return;
      }
      q('#bp-hasil').style.display = 'block'; q('#bp-foot').style.display = 'block';
      gambarTingkat(); gambarHasil();
    };
    q('[data-k=semua]').onclick = function () {
      var semua = hasilPisah.every(function (x) { return x.dipilih; });
      hasilPisah.forEach(function (x) { x.dipilih = !semua; });
      gambarHasil();
    };
    q('[data-k=masuk]').onclick = function () {
      var pilih = hasilPisah.filter(function (x) { return x.dipilih; });
      if (!pilih.length) { alert('Centang minimal 1 soal dulu.'); return; }
      var gEl = q('#bp-grup'), grup = gEl ? gEl.value.trim().replace(/\|/g, '') : '';
      var baru = 0, rusak = 0, dekId = q('#bp-dek') ? q('#bp-dek').value : '';
      mulaiBatch();
      pilih.forEach(function (it) {
        var baris = susunBaris(it, tingkat, grup, tipe);
        if (validasi(tipe, baris.split(' | ').slice(0, Math.max(t.min, 1)).join(' | '))) { rusak++; return; }
        if (tambahSoal(tipe, baris, 'manual', 'Ditambah manual', '', dekId)) baru++;
      });
      batch = null;
      simpanSoal(); page.remove(); tutupDlg();
      selesaiTambah(baru, pilih.length, dekId, rusak);
    };
  }

  /* =====================================================================
     DOKUMEN UJIAN / PH: pilih soal (kotak centang) -> halaman dokumen
     -> unduh Word (.doc) atau salin untuk ditempel ke Google Docs
     ===================================================================== */
  var KUNCI_DOK = 'gq_bank_dok_v1';
  var pilihUrut = [];           /* id soal terpilih, sesuai urutan dipilih */
  var dok = null;               /* keadaan halaman dokumen */

  function dkAcak(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function dkAcakBeda(arr) {       /* acak, tetapi usahakan berbeda dari urutan asli */
    var a = arr.slice();
    if (arr.length < 2) return a;
    for (var k = 0; k < 12; k++) { a = dkAcak(arr); if (a.join('\u0001') !== arr.join('\u0001')) break; }
    return a;
  }

  /* ---- variabel soal ([a], [a*b], a=3..9) agar tidak muncul mentah di dokumen ---- */
  function dkEv(expr, vars) {
    var e = expr.replace(/[a-z]/g, function (m) { if (!vars.hasOwnProperty(m)) throw new Error('var'); return '(' + vars[m] + ')'; });
    if (!/^[0-9+\-*\/().%<>=!\s]*$/.test(e)) throw new Error('char');
    return Function('return (' + e + ');')();
  }
  function dkFmt(v) {
    if (typeof v !== 'number' || !isFinite(v)) throw new Error('num');
    return String(Math.round(v * 100) / 100).replace('.', ',');
  }
  function dkParseVars(s) {
    var def = { names: [], v: {}, c: [] };
    String(s || '').split(';').forEach(function (part) {
      part = part.trim(); if (!part) return;
      var m = part.match(/^([a-z])\s*=\s*(-?\d+)\s*\.\.\s*(-?\d+)$/);
      if (m) { var lo = parseInt(m[2], 10), hi = parseInt(m[3], 10); if (hi < lo) { var t = lo; lo = hi; hi = t; } def.names.push(m[1]); def.v[m[1]] = { lo: lo, hi: hi }; return; }
      m = part.match(/^([a-z])\s*=\s*(-?\d+(?:\s*,\s*-?\d+)*)$/);
      if (m) { def.names.push(m[1]); def.v[m[1]] = { list: m[2].split(',').map(function (x) { return parseInt(x, 10); }) }; return; }
      def.c.push(part);
    });
    return def.names.length ? def : null;
  }
  function dkKolom(s) {
    var kol = kolDari(s);
    if (s.tipe !== 'pg' && s.tipe !== 'pgk' && s.tipe !== 'bs') return kol;
    var vi = -1;
    for (var i = 2; i < kol.length; i++) if (/^[a-z]\s*=\s*-?\d/.test(kol[i])) { vi = i; break; }
    if (vi < 0) return kol;
    var def = dkParseVars(kol[vi]); if (!def) return kol;
    for (var tr = 0; tr < 60; tr++) {
      var vars = {};
      def.names.forEach(function (n) { var d = def.v[n]; vars[n] = d.list ? d.list[Math.floor(Math.random() * d.list.length)] : d.lo + Math.floor(Math.random() * (d.hi - d.lo + 1)); });
      try {
        var ok = true;
        def.c.forEach(function (c) { if (!dkEv(c, vars)) ok = false; });
        if (!ok) continue;
        var out = kol.map(function (x, i) {
          if (i === vi) return x;
          if (s.tipe === 'bs' && i === 1 && /^\[.+\]$/.test(x)) return dkEv(x.slice(1, -1), vars) ? 'B' : 'S';
          return x.replace(/\[([^\]]+)\]/g, function (m, e) { return dkFmt(dkEv(e, vars)); });
        });
        if (s.tipe !== 'bs') {
          var opsi = out.slice(1, 5).map(norm), uniq = {};
          if (opsi.some(function (o) { if (uniq[o]) return true; uniq[o] = 1; return false; })) continue;
        }
        return out;
      } catch (e) { /* coba nilai lain */ }
    }
    return kol;
  }

  /* ---- siapkan data per soal (acak pilihan dilakukan di sini, sekali per pratinjau) ---- */
  function dkSiapkan(s, acak) {
    var kol = dkKolom(s), d = { tipe: s.tipe === 'memory' ? 'jodoh' : s.tipe, q: kol[0] };
    var sh = acak ? dkAcak : function (a) { return a.slice(); };
    if (s.tipe === 'pg') {
      var op = [{ t: kol[1], b: true }];
      kol.slice(2, 5).forEach(function (x) { if (x && x !== '-') op.push({ t: x, b: false }); });
      d.opsi = sh(op);
    } else if (s.tipe === 'pgk') {
      var o2 = [{ t: kol[1], b: true }, { t: kol[2], b: true }];
      kol.slice(3, 5).forEach(function (x) { if (x && x !== '-') o2.push({ t: x, b: false }); });
      d.opsi = sh(o2);
    } else if (s.tipe === 'bs') {
      d.benar = /^(b|benar|betul|true)/i.test(kol[1] || '');
    } else if (s.tipe === 'kalimat') {
      var kata = kol[0].split(/\s+/).filter(Boolean), peng = String(kol[1] || '').split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean);
      d.kalimat = kol[0]; d.kata = dkAcakBeda(kata.concat(peng));
      if (!acak) d.kata = kata.concat(peng);
    } else if (s.tipe === 'jodoh' || s.tipe === 'memory') {
      var pas = kol[0].split(';').map(function (p) { var i = p.indexOf('='); return i < 0 ? null : [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }).filter(Boolean);
      var idx = pas.map(function (_, i) { return i; });
      d.pas = pas; d.urutKanan = acak ? dkAcakBeda(idx) : idx;
    } else if (s.tipe === 'urut') {
      var lg = [];
      for (var i = 1; i < kol.length; i++) { if (TINGKAT.indexOf(kol[i].toLowerCase()) >= 0) break; if (kol[i]) lg.push(kol[i]); }
      var ix = lg.map(function (_, i) { return i; });
      d.lg = lg; d.urutTampil = acak ? dkAcakBeda(ix) : ix;
    }
    return d;
  }

  function dkTeks(t) {
    var peta = gambarPeta();
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) { return peta[n] ? '<img src="' + peta[n] + '" width="170" style="vertical-align:middle;">' : m; });
  }
  var HURUF = 'ABCDEFGH';
  function dkRender(d, no, o, tampilInstruksi) {
    var pad = 'margin:0 0 0 24pt;';
    var h = '', kunci = '';
    var ins = function (t) { return tampilInstruksi ? '<p style="margin:6pt 0 2pt;font-style:italic;font-size:10.5pt;">' + t + '</p>' : ''; };
    if (d.tipe === 'pg') {
      h = ins('Pilihlah satu jawaban yang paling benar!') + '<p style="margin:6pt 0 2pt;">' + no + '.&nbsp; ' + dkTeks(d.q) + '</p>' +
        d.opsi.map(function (x, i) { return '<p style="' + pad + '">' + HURUF[i] + '.&nbsp; ' + dkTeks(x.t) + '</p>'; }).join('');
      d.opsi.forEach(function (x, i) { if (x.b) kunci = HURUF[i] + '. ' + x.t; });
    } else if (d.tipe === 'pgk') {
      h = ins('Pilihlah DUA jawaban yang benar!') + '<p style="margin:6pt 0 2pt;">' + no + '.&nbsp; ' + dkTeks(d.q) + '</p>' +
        d.opsi.map(function (x, i) { return '<p style="' + pad + '">(&nbsp;&nbsp;&nbsp;) ' + HURUF[i] + '.&nbsp; ' + dkTeks(x.t) + '</p>'; }).join('');
      kunci = d.opsi.map(function (x, i) { return x.b ? HURUF[i] : ''; }).filter(Boolean).join(', ');
    } else if (d.tipe === 'bs') {
      h = ins('Tentukan Benar atau Salah!') + '<p style="margin:6pt 0 2pt;">' + no + '.&nbsp; ' + dkTeks(d.q) + '</p><p style="' + pad + '">(&nbsp;&nbsp;&nbsp;) Benar&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(&nbsp;&nbsp;&nbsp;) Salah</p>';
      kunci = d.benar ? 'Benar' : 'Salah';
    } else if (d.tipe === 'kalimat') {
      h = ins('Susunlah kata-kata berikut menjadi kalimat yang benar!') + '<p style="margin:6pt 0 2pt;">' + no + '.&nbsp; ' + d.kata.map(function (k) { return '<b>' + dkTeks(k) + '</b>'; }).join(' &nbsp;/&nbsp; ') + '</p>' +
        '<p style="' + pad + '">Jawab: ______________________________________________</p>';
      kunci = d.kalimat;
    } else if (d.tipe === 'jodoh') {
      var inv = {}; d.urutKanan.forEach(function (orig, pos) { inv[orig] = pos; });
      h = ins('Jodohkan dengan menuliskan huruf pada tanda kurung!') + '<p style="margin:6pt 0 2pt;">' + no + '.&nbsp; ' + (d.q.indexOf('=') >= 0 ? 'Jodohkanlah pasangan berikut!' : dkTeks(d.q)) + '</p>' +
        '<table style="margin-left:24pt;border-collapse:collapse;" cellpadding="3"><tr><td valign="top">' +
        d.pas.map(function (p, i) { return '<p style="margin:0;">' + (i + 1) + '.&nbsp; ' + dkTeks(p[0]) + ' (&nbsp;&nbsp;&nbsp;)</p>'; }).join('') +
        '</td><td width="30"></td><td valign="top">' +
        d.urutKanan.map(function (orig, pos) { return '<p style="margin:0;">' + 'abcdefgh'[pos] + '.&nbsp; ' + dkTeks(d.pas[orig][1]) + '</p>'; }).join('') + '</td></tr></table>';
      kunci = d.pas.map(function (p, i) { return (i + 1) + '-' + 'abcdefgh'[inv[i]]; }).join(', ');
    } else if (d.tipe === 'urut') {
      var nomorDari = {}; d.lg.forEach(function (t, i) { nomorDari[i] = i + 1; });
      h = ins('Urutkan dengan menuliskan nomor pada kotak!') + '<p style="margin:6pt 0 2pt;">' + no + '.&nbsp; ' + dkTeks(d.q) + '</p>' +
        d.urutTampil.map(function (orig) { return '<p style="' + pad + '">(&nbsp;&nbsp;&nbsp;) ' + dkTeks(d.lg[orig]) + '</p>'; }).join('');
      kunci = d.lg.join(' → ') + '   (isi kotak dari atas: ' + d.urutTampil.map(function (orig) { return nomorDari[orig]; }).join(', ') + ')';
    }
    var kunciHtml = esc(kunci);
    if (o.mode === 'bawah') h += '<p style="margin:2pt 0 6pt 24pt;color:#0a7a3d;font-size:10.5pt;"><b>Kunci:</b> ' + kunciHtml + '</p>';
    return { html: h, kunci: kunciHtml };
  }

  var BAGIAN = [
    { k: 'pg', judul: 'PILIHAN GANDA', petunjuk: 'Pilihlah satu jawaban yang paling benar!' },
    { k: 'pgk', judul: 'PILIHAN GANDA KOMPLEKS', petunjuk: 'Pilihlah DUA jawaban yang benar!' },
    { k: 'bs', judul: 'BENAR ATAU SALAH', petunjuk: 'Tentukan apakah pernyataan berikut Benar atau Salah!' },
    { k: 'kalimat', judul: 'MENYUSUN KALIMAT', petunjuk: 'Susunlah kata-kata berikut menjadi kalimat yang benar!' },
    { k: 'jodoh', judul: 'MENJODOHKAN', petunjuk: 'Jodohkan pernyataan di kiri dengan pasangannya di kanan dengan menuliskan huruf pada tanda kurung!' },
    { k: 'urut', judul: 'MENGURUTKAN', petunjuk: 'Urutkan dengan menuliskan nomor 1, 2, 3, dst. pada kotak yang tersedia!' }
  ];
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI'];

  function dkBangun(o, data) {
    var h = '', kun = [], no = 0;
    var baris = function (t, v) { return v ? '<td style="padding:1pt 12pt 1pt 0;">' + t + ' : ' + esc(v) + '</td>' : ''; };
    if (o.sekolah) h += '<p style="text-align:center;margin:0;"><b>' + esc(o.sekolah.toUpperCase()) + '</b></p>';
    h += '<p style="text-align:center;font-size:14pt;margin:0 0 6pt;"><b>' + esc(o.judul || 'Penilaian Harian') + '</b></p>';
    var r1 = baris('Mata Pelajaran', o.mapel) + baris('Hari/Tanggal', o.tanggal), r2 = baris('Kelas', o.kelas) + baris('Waktu', o.waktu);
    if (r1 || r2) h += '<table style="font-size:11pt;border-collapse:collapse;">' + (r1 ? '<tr>' + r1 + '</tr>' : '') + (r2 ? '<tr>' + r2 + '</tr>' : '') + '</table>';
    if (o.namaSiswa) h += '<p style="margin:8pt 0 0;">Nama : ____________________________&nbsp;&nbsp;&nbsp; No. Absen : ______</p>';
    h += '<hr style="margin:6pt 0 8pt;">';
    var catat = function (d, tampilIns) { no++; var r = dkRender(d, no, o, tampilIns); kun.push({ no: no, kunci: r.kunci }); return r.html; };
    if (o.kelompok) {
      var bagianAda = 0;
      BAGIAN.forEach(function (b) {
        var list = data.filter(function (d) { return d.tipe === b.k; });
        if (!list.length) return;
        h += '<p style="margin:10pt 0 2pt;"><b>' + ROMAWI[bagianAda++] + '.&nbsp; ' + b.judul + '</b></p><p style="margin:0 0 4pt;font-style:italic;font-size:10.5pt;">' + b.petunjuk + '</p>';
        list.forEach(function (d) { h += catat(d, false); });
      });
    } else {
      data.forEach(function (d) { h += catat(d, true); });
    }
    if (o.mode === 'akhir' && kun.length) {
      h += '<br style="page-break-before:always;clear:both;"><p style="text-align:center;font-size:13pt;margin:0 0 8pt;"><b>KUNCI JAWABAN</b></p>' +
        kun.map(function (k) { return '<p style="margin:0 0 3pt;">' + k.no + '.&nbsp; ' + k.kunci + '</p>'; }).join('');
    }
    return h;
  }
  /* ---- konversi ke RTF: berkas teks murni (ASCII), aman disimpan lewat jembatan aplikasi dan dibuka Word, WPS, Google Docs ---- */
  function dkUkuranGambar(uri) {
    try {
      var m = uri.match(/^data:image\/(png|jpe?g);base64,(.+)$/i); if (!m) return null;
      var bin = atob(m[2].slice(0, 120000)), tipe = /png/i.test(m[1]) ? 'png' : 'jpeg', w = 0, h = 0, i;
      var b = function (k) { return bin.charCodeAt(k); };
      if (tipe === 'png') { w = (b(16) << 24) + (b(17) << 16) + (b(18) << 8) + b(19); h = (b(20) << 24) + (b(21) << 16) + (b(22) << 8) + b(23); }
      else {
        i = 2;
        while (i < bin.length - 9) {
          if (b(i) !== 0xFF) { i++; continue; }
          var mk = b(i + 1);
          if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) { h = (b(i + 5) << 8) + b(i + 6); w = (b(i + 7) << 8) + b(i + 8); break; }
          i += 2 + (b(i + 2) << 8) + b(i + 3);
        }
      }
      return w > 0 && h > 0 ? { tipe: tipe, w: w, h: h } : null;
    } catch (e) { return null; }
  }
  function dkToast(pesan, galat) {
    var lama = document.getElementById('dk-toast'); if (lama) lama.remove();
    var t = document.createElement('div');
    t.id = 'dk-toast'; t.className = 'gq-tampil-selalu';
    t.style.cssText = 'position:fixed;left:12px;right:12px;bottom:96px;max-width:440px;margin:0 auto;padding:12px 14px;border-radius:14px;color:#fff;font-size:13px;font-weight:700;line-height:1.4;z-index:100000;box-shadow:0 8px 20px rgba(0,0,0,.4);background:' + (galat ? '#991b1b' : '#14532d') + ';';
    t.textContent = pesan; t.onclick = function () { t.remove(); };
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 8000);
  }
  function dkPastikanGambar(html, cb) {
    var u = {}, d, i = 0;
    html.replace(/src="(data:image[^"]+)"/g, function (m, x) { if (!dkUkuranGambar(x)) u[x] = 1; return m; });
    d = Object.keys(u);
    (function next() {
      if (i >= d.length) return cb(html);
      var uri = d[i++], im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement('canvas'), x;
          c.width = im.naturalWidth; c.height = im.naturalHeight; x = c.getContext('2d');
          x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
          html = html.split(uri).join(c.toDataURL('image/jpeg', 0.9));
        } catch (e) { /* biarkan */ }
        next();
      };
      im.onerror = next; im.src = uri;
    })();
  }
  function dkKeRtf(htmlBody) {
    var doc = new DOMParser().parseFromString('<body>' + htmlBody + '</body>', 'text/html'), pageBefore = false;
    function esk(t) {
      var o = '';
      for (var i = 0; i < t.length; i++) {
        var c = t.charCodeAt(i), ch = t.charAt(i);
        if (ch === '\\' || ch === '{' || ch === '}') o += '\\' + ch;
        else if (c === 160) o += '\\~';
        else if (c === 10 || c === 13) o += ' ';
        else if (c > 126) o += '\\u' + (c > 32767 ? c - 65536 : c) + '?';
        else o += ch;
      }
      return o;
    }
    function tw(v) { var n = parseFloat(v); if (isNaN(n)) return 0; return Math.round(/px/.test(v) ? n * 15 : n * 20); }
    function gambar(el) {
      var uri = el.getAttribute('src') || '', info = dkUkuranGambar(uri);
      if (!info) return '[gambar]';
      var lebar = Math.min(parseInt(el.getAttribute('width'), 10) || 170, 300), tinggi = Math.round(lebar * info.h / info.w);
      var bin = atob(uri.split(',')[1]), hex = '';
      for (var i = 0; i < bin.length; i++) { var x = bin.charCodeAt(i).toString(16); hex += x.length < 2 ? '0' + x : x; }
      return '{\\pict\\' + info.tipe + 'blip\\picw' + info.w + '\\pich' + info.h + '\\picwgoal' + lebar * 15 + '\\pichgoal' + tinggi * 15 + '\n' + hex + '}';
    }
    function inline(node) {
      var o = '';
      node.childNodes.forEach(function (n) {
        if (n.nodeType === 3) { o += esk(n.nodeValue); return; }
        if (n.nodeType !== 1) return;
        var tg = n.tagName;
        if (tg === 'B' || tg === 'STRONG') o += '{\\b ' + inline(n) + '}';
        else if (tg === 'I' || tg === 'EM') o += '{\\i ' + inline(n) + '}';
        else if (tg === 'IMG') o += gambar(n);
        else if (tg === 'BR') o += '\\line ';
        else o += inline(n);
      });
      return o;
    }
    function para(p, dalamTabel) {
      var st = p.style, o = dalamTabel ? '\\pard\\intbl' : '\\pard';
      if (pageBefore && !dalamTabel) { o += '\\pagebb'; pageBefore = false; }
      if (st.textAlign === 'center') o += '\\qc';
      var li = tw(st.marginLeft); if (li) o += '\\li' + li;
      var sb = tw(st.marginTop), sa = tw(st.marginBottom || '3pt');
      o += '\\sb' + sb + '\\sa' + sa + ' ';
      var fs = parseFloat(st.fontSize), run = '';
      if (fs) run += '\\fs' + Math.round(fs * 2);
      if (st.fontStyle === 'italic') run += '\\i';
      if (/10a7a3d|rgb\(10, 122, 61\)/i.test(st.color || '')) run += '\\cf1';
      return o + '{' + run + ' ' + inline(p) + '}';
    }
    function tabel(t) {
      var o = '', li = tw(t.style.marginLeft), baris = t.querySelectorAll('tr');
      baris.forEach(function (tr) {
        var sel = [].slice.call(tr.children), tetap = sel.filter(function (c) { return c.getAttribute('width'); }).length, sisa = 9300 - li - tetap * 500, per = Math.floor(sisa / Math.max(1, sel.length - tetap)), x = li;
        o += '\\trowd\\trgaph80\\trleft' + li;
        sel.forEach(function (c) { x += c.getAttribute('width') ? 500 : per; o += '\\cellx' + x; });
        sel.forEach(function (c) {
          var ps = c.querySelectorAll('p'), isiSel;
          if (ps.length) isiSel = [].slice.call(ps).map(function (p) { return para(p, true); }).join('\\par');
          else isiSel = '\\pard\\intbl {\\fs22 ' + inline(c) + '}';
          o += isiSel + '\\cell';
        });
        o += '\\row\n';
      });
      return o;
    }
    var out = '';
    doc.body.childNodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      var tg = n.tagName;
      if (tg === 'P') out += para(n, false) + '\\par\n';
      else if (tg === 'HR') out += '\\pard\\brdrb\\brdrs\\brdrw10\\brsp20\\sa100\\par\n';
      else if (tg === 'TABLE') out += tabel(n) + '\\pard\\par\n';
      else if (tg === 'BR') pageBefore = true;
    });
    return '{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\froman\\fcharset0 Times New Roman;}}{\\colortbl;\\red10\\green122\\blue61;}' +
      '\\paperw11906\\paperh16838\\margl1134\\margr1134\\margt1134\\margb1134\\f0\\fs24\n' + out + '}';
  }

  /* ---- mode pilih di daftar Bank Soal ---- */
  function bersihPilihan() {
    var ada = {}; soal.forEach(function (s) { ada[s.id] = s; });
    pilihUrut = pilihUrut.filter(function (id) { return ada[id] && bolehPilih(ada[id]); });
  }
  function itemTampil() {
    var daftar = soalTersaring();
    if (ui.folderBankId) {
      var ids = turunanBankDekIds(ui.folderBankId);
      return daftar.filter(function (s) { return ids.indexOf(s.bankDekId) >= 0; });
    }
    if (norm(ui.cari)) return daftar;
    var f = null; daftarFolderSoal.forEach(function (x) { if (x.key === ui.folderSoal) f = x; });
    return f ? f.items : [];
  }
  function isiBarPilih() {
    var el = document.getElementById('bk-bar-pilih'); if (!el) return;
    if (!ui.pilih) { el.innerHTML = ''; return; }
    bersihPilihan();
    var tb = function (aksi, teks, gaya) { return '<button type="button" onclick="Bank.' + aksi + '()" style="min-height:44px;border:none;border-radius:10px;padding:0 12px;font-size:12px;font-weight:800;font-family:inherit;' + gaya + '">' + teks + '</button>'; };
    el.innerHTML = '<div style="position:sticky;top:0;z-index:20;background:#312e81;border-radius:14px;padding:10px;margin:0 0 10px;box-shadow:0 6px 18px rgba(0,0,0,.3);">' +
      '<div style="color:#fff;font-weight:900;font-size:13px;margin-bottom:8px;">☑️ <span id="bk-n-pilih">' + pilihUrut.length + '</span> soal dipilih <span style="font-weight:600;opacity:.8;font-size:11px;">(centang dek untuk memilih semua isi dan subdeknya)</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        tb('pilihSemua', 'Pilih semua di sini', 'background:#e0e7ff;color:#312e81;') +
        tb('kosongkanPilih', 'Kosongkan', 'background:#e0e7ff;color:#312e81;') +
        tb('bukaDokumen', '📄 Buat Dokumen', 'background:linear-gradient(135deg,#059669,#10b981);color:#fff;') +
        '<button type="button" id="up-bk-hapus-massal" onclick="Bank.hapusTerpilih()" style="min-height:44px;border:none;border-radius:10px;padding:0 12px;font-size:12px;font-weight:800;font-family:inherit;background:#dc2626;color:#fff;">🗑️ Hapus Terpilih</button>' +
        tb('batalPilih', '✕', 'background:rgba(255,255,255,0.2);color:#fff;') + '</div></div>';
  }
  function perbaruiHitung() { var n = document.getElementById('bk-n-pilih'); if (n) n.textContent = pilihUrut.length; }

  /* ---- halaman dokumen ---- */
  function bukaDokumen() {
    bersihPilihan();
    var draftDok = bacaDraft(K_DRAFT_DOK);
    var idsDraftValid = draftDok && Array.isArray(draftDok.ids) ? draftDok.ids.filter(function (id) { return soal.some(function (x) { return x.id === id; }); }) : [];
    if (!pilihUrut.length && idsDraftValid.length) {
      if (confirm('Ada draft dokumen ujian yang tersimpan. Pulihkan pilihan soal dan pengaturannya?')) pilihUrut = idsDraftValid.slice();
    } else if (draftDok && idsDraftValid.some(function (id) { return pilihUrut.indexOf(id) >= 0; })) {
      if (confirm('Ditemukan draft dokumen ujian yang pernah dibuat. Pulihkan pengaturan dan pilihan soal sebelumnya?')) pilihUrut = idsDraftValid.slice();
    }
    if (!pilihUrut.length) { alert('Centang minimal 1 soal dulu atau pulihkan draft dokumen yang tersimpan.'); return; }
    var lama = document.getElementById('gq-bank-dok'); if (lama) lama.remove();
    var simpan = {}; try { simpan = JSON.parse(localStorage.getItem(KUNCI_DOK) || '{}') || {}; } catch (e) { simpan = {}; }
    var tgl = ''; try { tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { tgl = ''; }
    var dO = draftDok && draftDok.o ? draftDok.o : {};
    dok = { ids: (draftDok && Array.isArray(draftDok.ids) && pilihUrut.length ? pilihUrut.slice() : pilihUrut.slice()), data: {}, o: { sekolah: dO.sekolah != null ? dO.sekolah : (simpan.sekolah || ''), judul: dO.judul || simpan.judul || 'Penilaian Harian', mapel: dO.mapel != null ? dO.mapel : (simpan.mapel || ''), kelas: dO.kelas != null ? dO.kelas : (simpan.kelas || ''), tanggal: dO.tanggal || tgl, waktu: dO.waktu != null ? dO.waktu : (simpan.waktu || ''), mode: dO.mode || 'bawah', kelompok: dO.kelompok !== false, acak: dO.acak !== false, namaSiswa: dO.namaSiswa !== false } };
    var page = document.createElement('div');
    page.id = 'gq-bank-dok'; page.className = 'gq-tampil-selalu';
    page.style.cssText = 'position:fixed;inset:0;background:#f8fafc;z-index:99997;display:flex;flex-direction:column;overflow:hidden;color:#1e1b4b;';
    var inp = function (id, label, ph) { return '<div style="flex:1 1 140px;min-width:0;"><div style="font-size:11px;font-weight:800;margin:6px 0 3px;">' + label + '</div><input id="' + id + '" class="bk-in" style="padding:10px;font-size:13px;" placeholder="' + ph + '"></div>'; };
    var kartu = function (isi) { return '<div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:16px;padding:12px;margin-bottom:12px;">' + isi + '</div>'; };
    var radio = function (v, teks, ket) { return '<label style="display:flex;gap:10px;align-items:flex-start;min-height:44px;padding:6px 0;"><input type="radio" name="dk-mode" value="' + v + '" style="width:20px;height:20px;margin-top:2px;accent-color:#4f46e5;flex:0 0 auto;"><span style="font-size:13px;font-weight:700;line-height:1.35;">' + teks + '<span style="display:block;font-weight:500;font-size:11px;color:#64748b;">' + ket + '</span></span></label>'; };
    var cek = function (id, teks) { return '<label style="display:flex;gap:10px;align-items:center;min-height:44px;font-size:13px;font-weight:700;"><input type="checkbox" id="' + id + '" style="width:20px;height:20px;accent-color:#4f46e5;flex:0 0 auto;">' + teks + '</label>'; };
    page.innerHTML =
      '<div style="padding:14px 16px;padding-top:calc(14px + env(safe-area-inset-top));background:linear-gradient(135deg,#064e3b,#059669);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
        '<div style="min-width:0;"><div style="font-size:11px;opacity:.85;font-weight:700;">📄 DOKUMEN UJIAN / PH</div><div style="font-size:15px;font-weight:900;" id="dk-judul-atas"></div></div>' +
        '<button type="button" data-k="kembali" style="flex:0 0 auto;min-height:44px;background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:800;">← Kembali</button></div>' +
      '<div style="padding:14px;overflow-y:auto;flex:1;-webkit-overflow-scrolling:touch;">' +
        '<div style="background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:12px;padding:9px 11px;font-size:11px;margin-bottom:10px;">💾 Draft dokumen tersimpan otomatis di perangkat ini. Bisa dilanjutkan setelah halaman ditutup.</div>' +
        '<button type="button" id="dk-hapus-draft" style="min-height:40px;width:100%;border:1px solid #fecaca;border-radius:10px;background:#fff1f2;color:#be123c;font-weight:800;margin-bottom:10px;">🗑️ Hapus Draft Dokumen</button>' +
        kartu('<div style="font-size:12.5px;font-weight:900;">1. Identitas dokumen</div><div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          inp('dk-sekolah', 'Nama sekolah (opsional)', 'SD Negeri ...') + inp('dk-judul', 'Judul', 'Penilaian Harian') + inp('dk-mapel', 'Mata pelajaran', 'IPAS') + inp('dk-kelas', 'Kelas', 'V (Lima)') + inp('dk-tanggal', 'Hari/Tanggal', '') + inp('dk-waktu', 'Waktu', '60 menit') + '</div>' + cek('dk-nama', 'Tambah kolom Nama dan No. Absen')) +
        kartu('<div style="font-size:12.5px;font-weight:900;margin-bottom:2px;">2. Isi dokumen</div>' +
          radio('soal', 'Soal saja', 'Tanpa kunci jawaban (untuk dibagikan ke siswa)') +
          radio('bawah', 'Soal + kunci di bawah tiap soal', 'Praktis untuk guru, kunci berwarna hijau mudah dihapus') +
          radio('akhir', 'Soal, lalu kunci di halaman terpisah', 'Halaman kunci jawaban ditaruh di akhir dokumen') +
          '<div style="border-top:1px solid #e2e8f0;margin-top:6px;"></div>' + cek('dk-kelompok', 'Kelompokkan per jenis soal (I, II, III ...)') + cek('dk-acak', 'Acak urutan pilihan jawaban') +
          '<button type="button" data-k="acakulang" style="min-height:44px;width:100%;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:10px;font-size:12px;font-weight:800;">🔀 Acak Ulang Pilihan</button>') +
        kartu('<div style="font-size:12.5px;font-weight:900;margin-bottom:6px;">3. Soal terpilih (<span id="dk-n"></span>)</div><div id="dk-list"></div>') +
        '<div style="font-size:12.5px;font-weight:900;margin:0 2px 6px;">4. Pratinjau</div>' +
        '<div id="dk-pratinjau" style="background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:16px;font-family:\'Times New Roman\',serif;font-size:13px;line-height:1.35;overflow-x:auto;color:#000;"></div>' +
      '</div>' +
      '<div style="padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:8px;">' +
        '<button type="button" data-k="unduh" class="bk-big" style="flex:1;margin:0;font-size:13px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;">💾 Unduh (Word/Docs)</button>' +
        '<button type="button" data-k="salin" class="bk-big" style="flex:1;margin:0;font-size:13px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;">📋 Salin ke Docs</button></div>';
    document.body.appendChild(page);
    var q = function (s) { return page.querySelector(s); };
    q('#dk-sekolah').value = dok.o.sekolah; q('#dk-judul').value = dok.o.judul; q('#dk-mapel').value = dok.o.mapel; q('#dk-kelas').value = dok.o.kelas; q('#dk-tanggal').value = dok.o.tanggal; q('#dk-waktu').value = dok.o.waktu;
    q('#dk-nama').checked = dok.o.namaSiswa !== false; q('#dk-kelompok').checked = dok.o.kelompok !== false; q('#dk-acak').checked = dok.o.acak !== false;
    page.querySelector('input[name=dk-mode][value="' + dok.o.mode + '"]').checked = true;

    function simpanDraftDokumen() { simpanDraft(K_DRAFT_DOK, { ids: dok.ids.slice(), o: dok.o, updatedAt: Date.now() }); }
    function baca() {
      var o = dok.o;
      o.sekolah = q('#dk-sekolah').value.trim(); o.judul = q('#dk-judul').value.trim(); o.mapel = q('#dk-mapel').value.trim(); o.kelas = q('#dk-kelas').value.trim();
      o.tanggal = q('#dk-tanggal').value.trim(); o.waktu = q('#dk-waktu').value.trim(); o.namaSiswa = q('#dk-nama').checked; o.kelompok = q('#dk-kelompok').checked; o.acak = q('#dk-acak').checked;
      var modeDipilih = page.querySelector('input[name=dk-mode]:checked'); o.mode = modeDipilih ? modeDipilih.value : 'bawah';
      simpanDraftDokumen();
    }
    function siapkanSemua() {
      var peta = {}; soal.forEach(function (s) { peta[s.id] = s; });
      dok.data = {};
      dok.ids = dok.ids.filter(function (id) { return peta[id]; });
      dok.ids.forEach(function (id) { dok.data[id] = dkSiapkan(peta[id], dok.o.acak); });
    }
    function gambarDaftar() {
      var peta = {}; soal.forEach(function (s) { peta[s.id] = s; });
      q('#dk-n').textContent = dok.ids.length;
      q('#dk-list').innerHTML = dok.ids.map(function (id, i) {
        var s = peta[id], t = tipeDari(s.tipe) || { label: s.tipe };
        var btn = function (a, teks, off) { return '<button type="button" data-a="' + a + '" data-i="' + i + '"' + (off ? ' disabled' : '') + ' style="width:40px;min-height:44px;border:none;border-radius:8px;background:#f1f5f9;color:#334155;font-size:14px;font-weight:900;' + (off ? 'opacity:.35;' : '') + '">' + teks + '</button>'; };
        return '<div style="display:flex;align-items:center;gap:6px;border-bottom:1px solid #f1f5f9;padding:4px 0;">' +
          '<div style="flex:1;min-width:0;font-size:12px;"><span style="background:#e0e7ff;color:#3730a3;border-radius:6px;padding:2px 7px;font-size:10px;font-weight:900;margin-right:6px;">' + esc(t.label) + '</span>' + esc(ringkasTeks(dkKolom(s)[0].split(';')[0], 70)) + '</div>' +
          btn('naik', '▲', i === 0) + btn('turun', '▼', i === dok.ids.length - 1) + btn('hapus', '✕', false) + '</div>';
      }).join('');
      q('#dk-list').querySelectorAll('[data-a]').forEach(function (b) {
        b.onclick = function () {
          var i = parseInt(b.getAttribute('data-i'), 10), a = b.getAttribute('data-a');
          if (a === 'hapus') { var id = dok.ids.splice(i, 1)[0]; pilihUrut = pilihUrut.filter(function (x) { return x !== id; }); }
          else { var j = a === 'naik' ? i - 1 : i + 1, t = dok.ids[i]; dok.ids[i] = dok.ids[j]; dok.ids[j] = t; }
          if (!dok.ids.length) { hapusDraft(K_DRAFT_DOK); page.remove(); ui.pilih = true; segarkan(); return; }
          pilihUrut = dok.ids.slice(); gambarDaftar(); simpanDraftDokumen(); gambarPratinjau();
        };
      });
    }
    function bodyHtml() { baca(); return dkBangun(dok.o, dok.ids.map(function (id) { return dok.data[id]; })); }
    function gambarPratinjau() { q('#dk-pratinjau').innerHTML = bodyHtml(); q('#dk-judul-atas').textContent = dok.o.judul || 'Penilaian Harian'; }
    function simpanMeta() {
      try { localStorage.setItem(KUNCI_DOK, JSON.stringify({ sekolah: dok.o.sekolah, judul: dok.o.judul, mapel: dok.o.mapel, kelas: dok.o.kelas, waktu: dok.o.waktu })); } catch (e) { /* abaikan */ }
    }
    page.querySelectorAll('input').forEach(function (el) {
      el.addEventListener(el.type === 'text' || el.tagName === 'INPUT' && !el.type ? 'input' : 'change', function () {
        if (el.id === 'dk-acak') { baca(); siapkanSemua(); }
        else baca();
        gambarPratinjau();
      });
    });
    q('#dk-hapus-draft').onclick = function () { if (confirm('Hapus draft dokumen ini?')) { hapusDraft(K_DRAFT_DOK); alert('Draft dokumen dihapus.'); } };
    q('[data-k=kembali]').onclick = function () { baca(); simpanMeta(); page.remove(); ui.pilih = true; segarkan(); };
    q('[data-k=acakulang]').onclick = function () { baca(); siapkanSemua(); simpanDraftDokumen(); gambarPratinjau(); };
    q('[data-k=unduh]').onclick = function () {
      var nama = 'Soal_' + ((dok.o.judul || 'Dokumen').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'Dokumen') + '.rtf';
      simpanMeta();
      dkPastikanGambar(bodyHtml(), function (h) {
        var isi, info = '\n\nJika file tidak ditemukan, tekan tombol "Salin ke Docs" lalu tempel di Google Docs atau Word.';
        try { isi = dkKeRtf(h); } catch (e) { dkToast('Gagal membuat file: ' + e.message + info, true); return; }
        try { if (typeof simpanFileHP === 'function' && simpanFileHP(nama, isi)) { dkToast('✅ ' + nama + ' tersimpan. Cek folder Unduhan (Download) di HP.'); return; } } catch (e) { /* lanjut ke cara lain */ }
        try {
          var berkas = new File([isi], nama, { type: 'application/rtf' });
          if (navigator.canShare && navigator.canShare({ files: [berkas] })) { navigator.share({ files: [berkas], title: nama }).catch(function () { }); return; }
        } catch (e) { /* lanjut ke cara lain */ }
        try {
          var blob = new Blob([isi], { type: 'application/rtf' }), a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
          dkToast('⬇️ Mengunduh ' + nama + '. Cek folder Unduhan (Download) di HP.');
        } catch (e) { dkToast('File tidak bisa disimpan di aplikasi ini.' + info, true); }
      });
    };
    q('[data-k=salin]').onclick = function () {
      simpanMeta();
      var html = bodyHtml(), pesan = '✅ Dokumen disalin. Buka Google Docs atau Word, lalu Tempel.';
      var cadangan = function () {
        try {
          var el = q('#dk-pratinjau'), r = document.createRange(); r.selectNodeContents(el);
          var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          var ok = document.execCommand('copy'); sel.removeAllRanges();
          alert(ok ? pesan : 'Tidak bisa menyalin otomatis. Pakai "Unduh Word" lalu buka file-nya.');
        } catch (e) { alert('Tidak bisa menyalin otomatis. Pakai "Unduh Word" lalu buka file-nya.'); }
      };
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([q('#dk-pratinjau').innerText], { type: 'text/plain' }) })]).then(function () { alert(pesan); }, cadangan);
        } else cadangan();
      } catch (e) { cadangan(); }
    };
    siapkanSemua(); gambarDaftar(); gambarPratinjau(); simpanDraftDokumen();
  }

  /* ---------- layar: BANK GAMBAR ---------- */
  function gambarTersaring() {
    var q = norm(ui.cariGbr);
    return gambar.filter(function (g) { return !q || g.nama.indexOf(q) >= 0; }).slice().sort(function (a, b) { return b.tgl - a.tgl; });
  }
  function renderGambar() {
    var el = document.getElementById('gq-bank-gambar'); if (!el) return;
    el.innerHTML =
      kepala('🖼️', 'Bank Gambar', gambar.length + ' gambar • panggil di mana saja dengan @nama') +
      '<input type="search" class="bk-in" style="margin-bottom:10px;" placeholder="🔍 Cari nama gambar..." value="' + esc(ui.cariGbr) + '" oninput="Bank.cariGambar(this.value)">' +
      '<div style="display:flex;gap:8px;margin-bottom:10px;">' +
        '<button type="button" class="bk-big" style="flex:2;background:linear-gradient(135deg,#db2777,#9d174d);color:#fff;margin:0;" onclick="Bank.tambahGambar()">➕ Tambah Gambar</button>' +
        '<button type="button" class="bk-big" style="flex:1;background:rgba(255,255,255,0.18);color:#fff;font-size:13px;margin:0;" onclick="Bank.sinkron()">🔄 Ambil dari Kuis</button>' +
      '</div>' +
      '<div id="bk-daftar-gambar"></div>';
    isiDaftarGambar();
  }
  function gridGambar(daftar) {
    return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' + daftar.map(function (g) {
      return '<div onclick="Bank.detailGambar(\'' + g.nama + '\')" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.15);cursor:pointer;">' +
        '<img loading="lazy" decoding="async" src="' + g.data + '" style="width:100%;height:110px;object-fit:cover;display:block;">' +
        '<div style="padding:8px 10px;font-weight:800;font-size:12px;color:#312e81;word-break:break-all;">@' + esc(g.nama) + '</div></div>';
    }).join('') + '</div>';
  }
  function isiDaftarGambar() {
    var box = document.getElementById('bk-daftar-gambar'); if (!box) return;
    var daftar = gambarTersaring(), q = norm(ui.cariGbr), html;
    if (daftar.length === 0) {
      ui.folderGbr = null;
      html = '<div style="background:rgba(255,255,255,0.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;">' + (gambar.length ? 'Tidak ada gambar yang cocok.' : 'Bank gambar masih kosong. Gambar yang kamu masukkan ke kuis atau materi akan masuk ke sini otomatis, atau tekan <b>➕ Tambah Gambar</b>.') + '</div>';
    } else if (q) {
      html = gridGambar(daftar);
    } else {
      daftarFolderGbr = hitungFolder(daftar, false);
      var f = null;
      if (ui.folderGbr !== null) daftarFolderGbr.forEach(function (x) { if (x.key === ui.folderGbr) f = x; });
      if (!f) ui.folderGbr = null;
      html = f
        ? tombolKembaliFolder('gambar', f.nama, f.items.length, false) + gridGambar(f.items)
        : daftarFolderGbr.map(function (x, i) { return kartuFolder(x, i, 'gambar'); }).join('');
    }
    box.innerHTML = html;
  }
  function cariGambarNama(n) { for (var i = 0; i < gambar.length; i++) if (gambar[i].nama === n) return gambar[i]; return null; }

  function kompres(file, cb) {
    var r = new FileReader();
    r.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'), mw = 1000, sk = img.width > mw ? mw / img.width : 1;
        c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/webp', 0.88));
      };
      img.src = e.target.result;
    };
    r.readAsDataURL(file);
  }

  function dialogTambahGambar() {
    var data = '';
    var ov = dlg(
      '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:10px;text-align:center;">➕ Tambah ke Bank Gambar</div>' +
      '<label style="font-size:12px;font-weight:800;color:#475569;">Nama gambar (wajib, tidak boleh sama)</label>' +
      '<input id="bk-nama" class="bk-in" type="text" maxlength="30" autocomplete="off" placeholder="mis: kucing" style="margin:4px 0 4px;">' +
      '<div id="bk-nama-info" style="font-size:12px;min-height:18px;margin-bottom:8px;color:#64748b;">Huruf kecil, angka, dan garis bawah saja.</div>' +
      '<label style="display:block;text-align:center;background:#4f46e5;color:#fff;border-radius:14px;padding:14px;font-weight:800;font-size:14px;cursor:pointer;margin-bottom:10px;">📁 Pilih Foto<input id="bk-file" type="file" accept="image/*" style="display:none;"></label>' +
      '<img id="bk-prev" style="display:none;width:100%;max-height:200px;object-fit:contain;border-radius:12px;background:#f1f5f9;margin-bottom:10px;">' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="bk-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="bk-big" style="flex:1;background:linear-gradient(135deg,#db2777,#9d174d);color:#fff;margin:0;" data-k="ok">Simpan</button>' +
      '</div>');
    var inNama = ov.querySelector('#bk-nama'), info = ov.querySelector('#bk-nama-info');
    function cek() {
      var n = namaNormal(inNama.value);
      if (!inNama.value.trim()) { info.style.color = '#64748b'; info.textContent = 'Huruf kecil, angka, dan garis bawah saja.'; return false; }
      if (!n) { info.style.color = '#b91c1c'; info.textContent = '❌ Nama harus berisi huruf atau angka.'; return false; }
      if (namaTerpakai(n)) { info.style.color = '#b91c1c'; info.textContent = '❌ Nama "' + n + '" sudah dipakai gambar lain.'; return false; }
      info.style.color = '#15803d'; info.textContent = '✅ Dipanggil dengan @' + n;
      return true;
    }
    inNama.oninput = cek;
    ov.querySelector('#bk-file').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      kompres(f, function (d) { data = d; var p = ov.querySelector('#bk-prev'); p.src = d; p.style.display = 'block'; });
    };
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      if (!cek()) { alert('Isi nama gambar yang valid dan belum dipakai.'); return; }
      if (!data) { alert('Pilih fotonya dulu.'); return; }
      gambar.push({ nama: namaNormal(inNama.value), data: data, asal: 'Ditambah manual', dek: '', judul: '', manual: true, tgl: Date.now() });
      simpanGambar(); tutupDlg(); ui.cariGbr = ''; ui.folderGbr = MANUAL; segarkan();
    };
  }

  function dialogDetailGambar(nama) {
    var g = cariGambarNama(nama); if (!g) return;
    var ov = dlg(
      '<img src="' + g.data + '" style="width:100%;max-height:48vh;object-fit:contain;border-radius:12px;background:#f1f5f9;">' +
      '<div style="font-size:18px;font-weight:900;color:#312e81;margin:10px 0 2px;word-break:break-all;">@' + esc(g.nama) + '</div>' +
      '<div style="font-size:11.5px;color:#94a3b8;margin-bottom:12px;">' + esc(g.asal || '') + (g.tgl ? ' • ' + new Date(g.tgl).toLocaleDateString('id-ID') : '') + '</div>' +
      '<button type="button" class="bk-big" style="background:#eef2ff;color:#3730a3;" data-k="salin">📋 Salin tulisan @' + esc(g.nama) + '</button>' +
      '<button type="button" class="bk-big" style="background:#f1f5f9;color:#475569;" data-k="nama">✏️ Ganti Nama</button>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="bk-big" style="flex:1;background:#fee2e2;color:#b91c1c;margin:0;" data-k="hapus">🗑️ Hapus</button>' +
      '<button type="button" class="bk-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="tutup">Tutup</button></div>');
    ov.querySelector('[data-k=tutup]').onclick = tutupDlg;
    ov.querySelector('[data-k=salin]').onclick = function () {
      var t = '@' + g.nama;
      if (typeof salinTeksHP === 'function' && salinTeksHP(t)) { alert('Disalin: ' + t); return; }
      try { navigator.clipboard.writeText(t).then(function () { alert('Disalin: ' + t); }); } catch (e) { prompt('Salin teks ini:', t); }
    };
    ov.querySelector('[data-k=nama]').onclick = function () {
      var baru = prompt('Nama baru untuk gambar ini:', g.nama);
      if (baru === null) return;
      var n = namaNormal(baru);
      if (!n) { alert('Nama tidak valid.'); return; }
      if (namaTerpakai(n, g.nama)) { alert('Nama "' + n + '" sudah dipakai gambar lain.'); return; }
      g.nama = n; simpanGambar(); tutupDlg(); segarkan();
    };
    ov.querySelector('[data-k=hapus]').onclick = function () {
      tutupDlg();
      var snap = JSON.stringify(gambar);
      gqHapusAman({
        judul: 'Hapus dari Bank?', pesan: 'Gambar <b>@' + esc(g.nama) + '</b> dihapus dari bank. Gambar yang sudah dipakai di kuis atau materi tetap aman.', sukses: 'Gambar dihapus dari bank.',
        aksi: function () { gambar = gambar.filter(function (x) { return x.nama !== g.nama; }); simpanGambar(); segarkan(); },
        pulihkan: function () { gambar = JSON.parse(snap); simpanGambar(); segarkan(); }
      });
    };
  }

  /* ---------- pemilih (dipakai dari editor kuis / materi) ---------- */
  function pilihSoal(tipeKey, callback, sudahAda) {
    var t = tipeDari(tipeKey); if (!t) return;
    var ada = {}; (sudahAda || []).forEach(function (b) { ada[norm(b)] = true; });
    var pilih = {};
    var cari = '';
    var ov = dlg(
      '<div class="bk-top"><div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:8px;text-align:center;">📚 Bank Soal • ' + esc(t.judul) + '</div>' +
      '<input id="bk-pcari" type="search" class="bk-in" placeholder="🔍 Cari soal..."></div>' +
      '<div id="bk-plist"></div>' +
      '<div class="bk-foot">' +
        '<button type="button" class="bk-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="bk-big" style="flex:2;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">✅ Tambahkan</button>' +
      '</div>', 'bk-sheet-p');
    function gambarDaftar() {
      var q = norm(cari);
      var daftar = soal.filter(function (s) { return s.tipe === tipeKey && !terkunciRec(s) && (!q || norm(s.teks).indexOf(q) >= 0); }).sort(urutSoal).slice(0, 80);
      ov.querySelector('#bk-plist').innerHTML = daftar.length === 0
        ? '<div style="text-align:center;color:#64748b;font-size:13px;padding:18px;">Belum ada soal ' + esc(t.label) + ' di bank.</div>'
        : daftar.map(function (s) {
            var sudah = !!ada[norm(s.teks)], on = !!pilih[s.id];
            var kol = s.teks.split('|');
            return '<div data-id="' + s.id + '" style="display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:12px;margin-bottom:6px;background:' + (sudah ? '#f1f5f9' : (on ? '#fef3c7' : '#f8fafc')) + ';border:2px solid ' + (on ? '#f59e0b' : 'transparent') + ';opacity:' + (sudah ? '0.55' : '1') + ';min-height:44px;">' +
              '<span style="font-size:20px;">' + (sudah ? '✔️' : (on ? '☑️' : '⬜')) + '</span>' +
              '<div style="flex:1;font-size:13px;line-height:1.4;"><b>' + esc(kol[0].trim()) + '</b>' + (kol.length > 1 ? '<div style="color:#64748b;font-size:11.5px;">' + esc(kol.slice(1).map(function (x) { return x.trim(); }).join(' · ')) + '</div>' : '') + (sudah ? '<div style="color:#15803d;font-size:11px;">sudah ada di kuis ini</div>' : '') + '</div></div>';
          }).join('');
      var nk = soal.filter(function (s) { return s.tipe === tipeKey && terkunciRec(s); }).length;
      if (nk) ov.querySelector('#bk-plist').insertAdjacentHTML('beforeend', '<div style="text-align:center;color:#b45309;font-size:11.5px;padding:10px 6px;line-height:1.4;">🔒 ' + nk + ' soal dari dek terkunci tidak ditampilkan.</div>');
      ov.querySelectorAll('[data-id]').forEach(function (row) {
        row.onclick = function () {
          var id = row.getAttribute('data-id'), s = soal.filter(function (x) { return x.id === id; })[0];
          if (!s || ada[norm(s.teks)]) return;
          if (pilih[id]) delete pilih[id]; else pilih[id] = s.teks;
          gambarDaftar(); hitung();
        };
      });
    }
    function hitung() { var n = Object.keys(pilih).length; ov.querySelector('[data-k=ok]').textContent = '✅ Tambahkan' + (n ? ' (' + n + ')' : ''); }
    ov.querySelector('#bk-pcari').oninput = function () { cari = this.value; gambarDaftar(); };
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      var baris = Object.keys(pilih).map(function (k) { return pilih[k]; });
      if (!baris.length) { alert('Ketuk soal yang ingin diambil dulu.'); return; }
      tutupDlg(); callback(baris);
    };
    gambarDaftar(); hitung();
  }

  function pilihGambar(callback) {
    var cari = '';
    var ov = dlg(
      '<div class="bk-top"><div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:8px;text-align:center;">🖼️ Pilih dari Bank Gambar</div>' +
      '<input id="bk-gcari" type="search" class="bk-in" placeholder="🔍 Cari nama gambar..."></div>' +
      '<div id="bk-glist"></div>' +
      '<div class="bk-foot"><button type="button" class="bk-big" style="background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button></div>', 'bk-sheet-p');
    function gambarDaftar() {
      var q = norm(cari);
      var daftar = gambar.filter(function (g) { return !q || g.nama.indexOf(q) >= 0; }).slice(0, 60);
      ov.querySelector('#bk-glist').innerHTML = daftar.length === 0
        ? '<div style="text-align:center;color:#64748b;font-size:13px;padding:18px;">' + (gambar.length ? 'Tidak ada yang cocok.' : 'Bank gambar masih kosong. Tambahkan dulu lewat menu Bank Gambar.') + '</div>'
        : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' + daftar.map(function (g) {
            return '<div data-n="' + g.nama + '" style="background:#f8fafc;border:2px solid #e2e8f0;border-radius:14px;overflow:hidden;cursor:pointer;">' +
              '<img loading="lazy" src="' + g.data + '" style="width:100%;height:96px;object-fit:cover;display:block;">' +
              '<div style="padding:7px 8px;font-weight:800;font-size:12px;color:#312e81;word-break:break-all;">@' + esc(g.nama) + '</div></div>';
          }).join('') + '</div>';
      ov.querySelectorAll('[data-n]').forEach(function (c) {
        c.onclick = function () { var g = cariGambarNama(c.getAttribute('data-n')); tutupDlg(); if (g) callback({ nama: g.nama, data: g.data }); };
      });
    }
    ov.querySelector('#bk-gcari').oninput = function () { cari = this.value; gambarDaftar(); };
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    gambarDaftar();
  }

  /* ---------- tombol di editor kuis ---------- */
  function pasangTombolEditor() {
    TIPE.forEach(function (t) {
      var ta = document.getElementById(t.ta);
      if (!ta || ta.getAttribute('data-bank')) return;
      ta.setAttribute('data-bank', '1');
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = '📚 Ambil dari Bank Soal (' + t.label + ')';
      b.style.cssText = 'width:100%;min-height:44px;margin-bottom:8px;border:none;border-radius:12px;background:#fef3c7;color:#92400e;font-weight:800;font-size:13px;';
      b.onclick = function () {
        pilihSoal(t.key, function (baris) {
          var lama = barisDari(ta.value);
          var tambah = baris.filter(function (x) { return lama.map(norm).indexOf(norm(x)) < 0; });
          ta.value = (ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' : '') + tambah.join('\n');
        }, barisDari(ta.value));
      };
      ta.parentNode.insertBefore(b, ta);
    });
    var inp = document.getElementById('ed-img-name');
    if (inp && !inp.getAttribute('data-bank')) {
      inp.setAttribute('data-bank', '1');
      var row = inp.parentNode;
      var bt = document.createElement('button');
      bt.type = 'button';
      bt.textContent = '🖼️ Ambil dari Bank Gambar';
      bt.style.cssText = 'width:100%;min-height:44px;margin-bottom:8px;border:none;border-radius:12px;background:#fce7f3;color:#9d174d;font-weight:800;font-size:13px;';
      bt.onclick = function () {
        pilihGambar(function (g) {
          if (typeof sementaraGambar !== 'undefined') { sementaraGambar[g.nama] = g.data; if (typeof renderDaftarGambarEditor === 'function') renderDaftarGambarEditor(); }
        });
      };
      row.parentNode.insertBefore(bt, row.nextSibling);
    }
  }

  /* ---------- penyegaran ---------- */
  function segarkan() {
    var a = document.getElementById('gq-bank-soal'), b = document.getElementById('gq-bank-gambar');
    if (a && a.classList.contains('gq-active')) renderSoal();
    if (b && b.classList.contains('gq-active')) renderGambar();
    if (typeof window.updateStatistikGerbang === 'function') { try { window.updateStatistikGerbang(); } catch (e) {} }
  }

  /* ---------- API ---------- */
  window.Bank = {
    hitung: function () { return { soal: soal.length, gambar: gambar.length }; },
    terbaruGambar: function (n) { return gambar.slice().sort(function (a, c) { return c.tgl - a.tgl; }).slice(0, n); },
    terbaruSoal: function (n) {
      return soal.slice().sort(urutSoal).slice(0, n).map(function (s) {
        var t = tipeDari(s.tipe), kol = s.teks.split('|')[0];
        var judul = (s.tipe === 'jodoh' || s.tipe === 'memory') ? kol.split(';').join(' • ') : kol.trim();
        if (terkunciRec(s) && sembunyiJawab(s)) judul = '🔒 Soal dari dek terkunci';
        return { label: t ? t.label : s.tipe, judul: judul };
      });
    },
    gambarPeta: gambarPeta,
    simpanGambarOtomatis: simpanGambarOtomatis,
    ambilDariPaket: function (p) { var h = ambilDariPaket(p); if (h.soal) simpanSoal(); return h; },
    pilihSoal: pilihSoal,
    pilihGambar: pilihGambar,
    pasangTombolEditor: pasangTombolEditor,
    sinkron: sinkronSemua,
    pindahDek: dialogPindahDek,
    filterTipe: function (k) { ui.tipe = k; ui.tampil = 40; renderSoal(); },
    bukaFolder: function (jenis, i) {
      if (jenis === 'soal') { var f = daftarFolderSoal[i]; if (f) pindahLokasi(function () { ui.folderSoal = f.key; }, false); }
      else { var g = daftarFolderGbr[i]; if (g) { ui.folderGbr = g.key; isiDaftarGambar(); } window.scrollTo(0, 0); }
    },
    tutupFolder: function (jenis) {
      if (jenis === 'soal') pindahLokasi(function () { ui.folderSoal = null; ui.folderBankId = null; }, true);
      else { ui.folderGbr = null; isiDaftarGambar(); window.scrollTo(0, 0); }
    },
    /* naik SATU tingkat: dari subdek ke dek induknya (bukan langsung ke daftar utama) */
    tutupDekSoal: function () {
      var d = dekBankById(ui.folderBankId);
      var induk = d && d.parentId && dekBankById(d.parentId) ? d.parentId : null;
      pindahLokasi(function () { ui.folderBankId = induk; ui.folderSoal = null; }, true);
    },
    /* loncat ke dek mana pun di jejak; id kosong = daftar utama Bank Soal */
    keDekSoal: function (id) { pindahLokasi(function () { ui.folderBankId = id || null; ui.folderSoal = null; }, true); },
    bukaDekSoal: function (id) { pindahLokasi(function () { ui.folderBankId = id; ui.folderSoal = null; }, false); },
    tambahDekSoal: function (parentId) {
      var nama = prompt(parentId ? 'Nama subdek baru:' : 'Nama dek baru:');
      if (nama === null) return;
      nama = String(nama).replace(/\s+/g, ' ').trim();
      if (!nama) { alert('Nama dek tidak boleh kosong.'); return; }
      var induk = parentId ? dekBankById(parentId) : null;
      if (parentId && !induk) { alert('Dek induk tidak ditemukan.'); return; }
      if (bankDek.some(function (d) { return (d.parentId || '') === (parentId || '') && norm(d.nama) === norm(nama); })) { alert('Nama dek dengan induk yang sama sudah digunakan.'); return; }
      var baru = { id: idBaru(), nama: nama, parentId: parentId || '', tgl: Date.now() };
      bankDek.push(baru); simpanBankDek();
      kembaliKeBankSoal();
      toastBank((parentId ? 'Subdek ' : 'Dek ') + nama + ' dibuat', 'Buka', function () { window.Bank.bukaDekSoal(baru.id); });
    },
    pilihDekSoal: function (id, on) {
      var ids = turunanBankDekIds(id), items = soal.filter(function (x) { return ids.indexOf(x.bankDekId) >= 0; });
      if (on) {
        var tambah = items.filter(function (x) { return bolehPilih(x); });
        tambah.forEach(function (x) { if (pilihUrut.indexOf(x.id) < 0) pilihUrut.push(x.id); });
        var terkunci = items.length - tambah.length;
        if (terkunci) alert(terkunci + ' soal terkunci dilewati karena PIN belum dibuka.');
      } else {
        var buang = {}; items.forEach(function (x) { buang[x.id] = 1; });
        pilihUrut = pilihUrut.filter(function (x) { return !buang[x]; });
      }
      isiDaftarSoal(); isiBarPilih();
    },
    toggleGrup: function (i) { var g = daftarGrup[i]; if (!g) return; ui.grupBuka[g.key] = !ui.grupBuka[g.key]; isiDaftarSoal(); },
    cariSoal: function (v) { ui.cari = v; ui.tampil = 40; isiDaftarSoal(); },
    cariGambar: function (v) { ui.cariGbr = v; isiDaftarGambar(); },
    lebih: function () { ui.tampil += 40; isiDaftarSoal(); },
    tambahSoal: function () { dialogSoal(null); },
    ubahSoal: function (id) { dialogSoal(id); },
    hapusSoal: function (id) {
      var s = soal.filter(function (x) { return x.id === id; })[0]; if (!s) return;
      var snap = JSON.stringify(soal);
      gqHapusAman({
        judul: 'Hapus dari Bank Soal?', pesan: 'Soal ini dihapus dari bank. Kuis yang sudah memakainya tidak terpengaruh.', sukses: 'Soal dihapus dari bank.',
        aksi: function () { soal = soal.filter(function (x) { return x.id !== id; }); simpanSoal(); segarkan(); },
        pulihkan: function () { soal = JSON.parse(snap); simpanSoal(); segarkan(); }
      });
    },
    modePilih: function () { ui.pilih = true; segarkan(); },
    batalPilih: function () { ui.pilih = false; pinOk = {}; segarkan(); },
    centang: function (id, on) {
      var i = pilihUrut.indexOf(id);
      if (on && i < 0) pilihUrut.push(id); else if (!on && i >= 0) pilihUrut.splice(i, 1);
      perbaruiHitung();
    },
    pilihTerkunci: function (id) {
      var s = soal.filter(function (x) { return x.id === id; })[0]; if (!s) return;
      mintaPin(folderDari(s), function (ok) {
        if (ok && pilihUrut.indexOf(id) < 0) pilihUrut.push(id);
        isiDaftarSoal(); isiBarPilih();
      });
    },
    pilihSemua: function (lewati) {
      var daftar = itemTampil();
      if (!daftar.length) { alert('Buka sebuah dek/folder atau pilih soal yang tersedia, lalu tekan Pilih semua.'); return; }
      var k = lewati ? null : daftar.filter(function (x) { return !bolehPilih(x); })[0];
      if (k) return mintaPin(folderDari(k), function (ok) { window.Bank.pilihSemua(!ok); });
      daftar = daftar.filter(bolehPilih);
      daftar.forEach(function (x) { if (pilihUrut.indexOf(x.id) < 0) pilihUrut.push(x.id); });
      isiDaftarSoal(); isiBarPilih();
    },
    /* hapus semua soal yang dicentang, tanpa memuat ulang halaman (tetap di dek yang sama) + bisa dibatalkan */
    hapusTerpilih: function () {
      bersihPilihan();
      var ids = {}, n = 0;
      pilihUrut.forEach(function (id) { ids[id] = 1; n++; });
      if (!n) { alert('Centang soal yang ingin dihapus dulu.'); return; }
      var snap = JSON.stringify(soal);
      gqHapusAman({
        judul: 'Hapus Soal Terpilih?', pesan: n + ' soal terpilih dihapus dari bank. Kuis yang sudah memakainya tidak terpengaruh.', sukses: n + ' soal dihapus dari bank.',
        aksi: function () { soal = soal.filter(function (x) { return !ids[x.id]; }); pilihUrut = []; simpanSoal(); segarkan(); },
        pulihkan: function () { soal = JSON.parse(snap); simpanSoal(); segarkan(); }
      });
    },
    /* dipakai tombol Back HP: naik satu tingkat dek; true kalau berhasil naik, false kalau sudah di daftar utama */
    naikSatu: function () {
      if (!aktifEl('gq-bank-soal')) return false;
      if (ui.folderBankId) { window.Bank.tutupDekSoal(); return true; }
      if (ui.folderSoal !== null) { window.Bank.tutupFolder('soal'); return true; }
      return false;
    },
    kosongkanPilih: function () { pilihUrut = []; isiDaftarSoal(); isiBarPilih(); },
    bukaDokumen: bukaDokumen,
    /* dipakai Ruang Materi untuk membuat dokumen Word/Docs dengan mesin yang sama */
    dokKeRtf: dkKeRtf,
    dokPastikanGambar: dkPastikanGambar,
    dokToast: dkToast,
    hapusFolderSoal: function () {
      var f = null; daftarFolderSoal.forEach(function (x) { if (x.key === ui.folderSoal) f = x; });
      if (!f || !f.items.length) return;
      var ids = {}; f.items.forEach(function (s) { ids[s.id] = 1; });
      var snap = JSON.stringify(soal), n = f.items.length;
      gqHapusAman({
        judul: 'Hapus Semua Soal di Folder?', pesan: n + ' soal di folder <b>' + esc(f.nama) + '</b> dihapus dari bank. Kuis yang sudah memakainya tidak terpengaruh.', sukses: n + ' soal dihapus dari bank.',
        aksi: function () { soal = soal.filter(function (x) { return !ids[x.id]; }); simpanSoal(); ui.folderSoal = null; segarkan(); },
        pulihkan: function () { soal = JSON.parse(snap); simpanSoal(); segarkan(); }
      });
    },
    /* dipakai saat dek/kuis terkunci dihapus: salinan soalnya di bank ikut dibuang agar kunci jawaban tidak terbuka */
    cabutSoalTerkunci: function (daftar) {
      var diambil = [];
      daftar = daftar || [];
      soal = soal.filter(function (s) {
        if (!s || s.sumber === 'manual' || !s.judul) return true;
        var cocok = daftar.some(function (p) { return p && p.judul === s.judul && (!s.dek || s.dek === namaDekPaket(p)); });
        if (cocok && terkunciRec(s)) { diambil.push(s); return false; }
        return true;
      });
      if (diambil.length) { simpanSoal(); segarkan(); }
      return diambil;
    },
    pulihkanSoal: function (arr) {
      if (!Array.isArray(arr) || !arr.length) return;
      var ada = {}; soal.forEach(function (s) { ada[s.id] = 1; });
      arr.forEach(function (s) { if (s && !ada[s.id]) soal.push(s); });
      simpanSoal(); segarkan();
    },
    tambahGambar: dialogTambahGambar,
    detailGambar: dialogDetailGambar
  };

  window.bukaBankSoal = function () { buka('gq-bank-soal'); renderSoal(); };
  window.bukaBankGambar = function () { buka('gq-bank-gambar'); renderGambar(); };

  /* ---------- kait ke fungsi lama ---------- */
  function pasangKait() {
    var be = window.bukaEditor;
    if (typeof be === 'function') {
      window.bukaEditor = function () { var r = be.apply(this, arguments); try { pasangTombolEditor(); } catch (e) {} return r; };
    }
    var se = window.simpanSemuaEdit;
    if (typeof se === 'function') {
      window.simpanSemuaEdit = function () {
        var r = se.apply(this, arguments);
        try {
          var i = window.sedangEditIndex >= 0 ? window.sedangEditIndex : ((window.daftarPaket || []).length - 1);
          var p = (window.daftarPaket || [])[i];
          if (p) window.Bank.ambilDariPaket(p);
        } catch (e) {}
        return r;
      };
    }
  }

  function mulai() {
    muat();
    pasangCss();
    buatKerangka();
    pasangKait();
    aturNav();
    segarkan();
  }
  mulai();
})();
