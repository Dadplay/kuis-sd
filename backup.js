/* =====================================================================
   CADANGAN & PULIHKAN DATA (taruh SETELAH script.js di index.html)
   Satu file .gqbackup berisi semua data berawalan "gq" di localStorage
   + gudang IndexedDB 'BankKuisSD_DB'. Tombol ada di laci ⚙️ Pengaturan.
   ===================================================================== */
(function () {
  var TANDA = 'GQBACKUP', VERSI = 1, KT = 'gq_backup_terakhir', KI = 'gq_backup_ingat';
  var $ = function (i) { return document.getElementById(i); };
  var OK = function (k) { return /^gq/.test(k) && k.indexOf('gq_backup_') !== 0; };
  var MB = function (n) { return (n / 1048576).toFixed(1) + ' MB'; };
  var hari = function (t) { return Math.floor((Date.now() - t) / 864e5); };
  var ambil = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };

  /* ---------- baca semua data ---------- */
  function idbSemua(cb) {
    var db = window.dbKuis;
    if (!db) return cb({});
    try {
      var r = {}, c = db.transaction('penyimpanan', 'readonly').objectStore('penyimpanan').openCursor();
      c.onsuccess = function (e) { var k = e.target.result; if (k) { r[k.key] = k.value; k.continue(); } else cb(r); };
      c.onerror = function () { cb({}); };
    } catch (e) { cb({}); }
  }
  function kumpul(cb) {
    var ls = {}, i, k;
    for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (OK(k)) ls[k] = localStorage.getItem(k); }
    idbSemua(function (idb) { cb({ ls: ls, idb: idb }); });
  }
  function paket(c) { /* salinan kembar di localStorage dibuang supaya file tidak membengkak 2x */
    var ls = {};
    Object.keys(c.ls).forEach(function (k) { if (!(k in c.idb && JSON.stringify(c.idb[k]) === c.ls[k])) ls[k] = c.ls[k]; });
    return JSON.stringify({ tanda: TANDA, v: VERSI, tgl: Date.now(), ls: ls, idb: c.idb });
  }

  /* ---------- cadangkan ---------- */
  function simpanBerkas(nama, isi) {
    if (typeof simpanFileHP === 'function' && simpanFileHP(nama, isi)) return true;
    try {
      var u = URL.createObjectURL(new Blob([isi], { type: 'application/json' })), a = document.createElement('a');
      a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      return true;
    } catch (e) { return false; }
  }
  function cadangkan(awalan, cb) {
    kumpul(function (c) {
      var isi = paket(c), nama = awalan + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.gqbackup', ok = simpanBerkas(nama, isi);
      if (ok) { try { localStorage.setItem(KT, Date.now()); } catch (e) {} }
      cb(ok, nama, isi.length, c);
    });
  }

  /* ---------- pulihkan ---------- */
  function pulihkan(teks) {
    var o; try { o = JSON.parse(teks); } catch (e) {}
    if (!o || o.tanda !== TANDA || typeof o.ls !== 'object' || typeof o.idb !== 'object') return alert('❌ Ini bukan file cadangan Portal Belajar SD, atau filenya rusak.');
    if (o.v > VERSI) return alert('❌ Cadangan ini dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi dulu.');
    var n = Object.keys(o.ls).concat(Object.keys(o.idb)).filter(OK).length;
    if (!n) return alert('Cadangan ini kosong.');
    if (!confirm('Pulihkan cadangan tanggal ' + new Date(o.tgl).toLocaleString('id-ID') + ' (' + n + ' kumpulan data)?\n\nOK = lanjut, Batal = berhenti.')) return;
    var timpa = confirm('Pilih cara memulihkan:\n\n• OK = TIMPA (data di HP diganti isi cadangan)\n• Batal = ISI YANG KOSONG SAJA (data yang sudah ada tidak diubah)\n\nData sekarang otomatis disimpan ke file dulu sebagai pengaman.');
    cadangkan('Sebelum_Pulihkan_', function (ok, nama, uk, cur) {
      if (!ok && !confirm('Gagal menyimpan cadangan pengaman. Tetap lanjut memulihkan?')) return;
      var tulis = [], gagal = false, ada = function (k) { return k in cur.ls || k in cur.idb; };
      Object.keys(o.ls).filter(OK).forEach(function (k) {
        if (gagal || (!timpa && ada(k))) return;
        try {
          if (k in cur.idb && window.tulisSimpanan) tulisSimpanan(k, JSON.parse(o.ls[k])); else localStorage.setItem(k, o.ls[k]);
          tulis.push(k);
        } catch (e) { gagal = true; }
      });
      if (gagal) { /* penyimpanan penuh: kembalikan semuanya seperti semula */
        tulis.forEach(function (k) {
          if (k in cur.idb && window.tulisSimpanan) tulisSimpanan(k, cur.idb[k]);
          try { if (k in cur.ls) localStorage.setItem(k, cur.ls[k]); else localStorage.removeItem(k); } catch (e) {}
        });
        return alert('❌ Penyimpanan HP penuh, pemulihan dibatalkan. Data lama dikembalikan seperti semula.');
      }
      Object.keys(o.idb).filter(OK).forEach(function (k) { if (window.tulisSimpanan && (timpa || !ada(k))) tulisSimpanan(k, o.idb[k]); });
      alert('✅ Data dipulihkan. Aplikasi dimuat ulang.');
      setTimeout(function () { location.reload(); }, 800);
    });
  }

  /* ---------- tombol di laci Pengaturan ---------- */
  function info() {
    var t = +ambil(KT), e = $('bk-info'); if (!e) return;
    e.textContent = t ? 'Terakhir dicadangkan: ' + (hari(t) ? hari(t) + ' hari lalu' : 'hari ini') : '⚠️ Belum pernah dicadangkan';
    e.style.color = !t || hari(t) >= 7 ? '#dc2626' : '';
  }
  var coba = 0, pasang = setInterval(function () {
    var laci = document.querySelector('#gq-setelan .st-laci');
    if (++coba > 200) clearInterval(pasang);
    if (!laci || $('gq-backup-settings')) return;
    clearInterval(pasang);
    var s = document.createElement('section');
    s.id = 'gq-backup-settings'; s.className = 'st-tema';
    s.innerHTML = '<div class="st-label">💾 Cadangan data</div>' +
      '<div class="st-tema-pilihan"><button type="button" class="st-tema-btn" id="bk-simpan">📤 Cadangkan</button><button type="button" class="st-tema-btn" id="bk-pulih">📥 Pulihkan</button></div>' +
      '<div class="st-hint" id="bk-info"></div><div class="st-hint">File berisi nama murid dan nilai. Simpan di tempat aman.</div>' +
      '<input type="file" id="bk-file" accept=".gqbackup,.json,application/json,text/plain" style="display:none">';
    laci.appendChild(s);
    $('bk-simpan').onclick = function () {
      cadangkan('Cadangan_PortalBelajar_', function (ok, nama, n) {
        info();
        alert(ok ? '✅ Cadangan tersimpan: ' + nama + ' (' + MB(n) + ').\n\nSimpan juga salinannya di tempat lain (Drive/PC).' : '❌ Gagal menyimpan file cadangan.');
      });
    };
    $('bk-pulih').onclick = function () { $('bk-file').click(); };
    $('bk-file').onchange = function () {
      var f = this.files[0], r = new FileReader(), inp = this;
      if (!f) return;
      r.onload = function () { inp.value = ''; pulihkan(String(r.result)); };
      r.readAsText(f);
    };
    info();
  }, 300);

  /* ---------- pengingat: maksimal sekali sehari, bila lebih dari 7 hari belum dicadangkan ---------- */
  setTimeout(function () {
    var t = +ambil(KT), h = new Date().toDateString(), el = $('gq-toast');
    if ((t && hari(t) < 7) || ambil(KI) === h || !el || !(ambil('gq_paket_soal') || ambil('gq_ruang_materi_v1'))) return;
    try { localStorage.setItem(KI, h); } catch (e) {}
    el.textContent = '💾 Sudah lama belum dicadangkan. Buka ⚙️ Pengaturan > Cadangan data.';
    el.classList.add('gq-toast-on');
    setTimeout(function () { el.classList.remove('gq-toast-on'); }, 5000);
  }, 6000);
})();
