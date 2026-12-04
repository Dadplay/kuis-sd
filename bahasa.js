/* =====================================================================
   BAHASA.JS
   1) Tombol ⚙️ Pengaturan di Beranda -> laci geser dari kiri (70% layar)
   2) Pilihan bahasa: Bahasa Indonesia / English
   Kamus terjemahan ada di kamus-en.js (tambah baris baru di sana).
   Mode Indonesia = tidak ada yang diubah sama sekali pada aplikasi.
   ===================================================================== */
(function () {
  'use strict';

  var KUNCI = 'gq_bahasa';
  var bahasa = 'id';
  try { if (localStorage.getItem(KUNCI) === 'en') { bahasa = 'en'; } } catch (e) {}
  window.GQ_BAHASA = bahasa;
  try { document.documentElement.setAttribute('lang', bahasa); } catch (e) {}

  /* ================================================================
     BAGIAN 1 — MESIN TERJEMAH (hanya aktif kalau bahasa = English)
     ================================================================ */
  function mulaiTerjemah() {
    var persis = Object.create(null);   // teks utuh => terjemah
    var longgar = Object.create(null);  // teks tanpa emoji/tanda di tepi => terjemah
    var pola = [];                      // baris berawalan ~ (regex)
    var memo = Object.create(null), memoN = 0;
    var asliMap = new WeakMap();        // simpul teks => { a: teks asli, h: teks terjemah }
    var RE_AWAL, RE_AKHIR;
    try {
      RE_AWAL = new RegExp('^[^\\p{L}\\p{N}]*', 'u');
      RE_AKHIR = new RegExp('[^\\p{L}\\p{N}]*$', 'u');
    } catch (e) {
      RE_AWAL = /^[\s\W_]*/;
      RE_AKHIR = /[\s\W_]*$/;
    }

    function norm(s) { return s.replace(/\s+/g, ' ').trim().toLowerCase(); }

    /* pisahkan emoji/tanda baca di awal & akhir dari inti kalimat */
    function pecah(s) {
      var a = s.match(RE_AWAL)[0];
      var sisa = s.slice(a.length);
      var z = sisa.match(RE_AKHIR)[0];
      return { a: a, i: sisa.slice(0, sisa.length - z.length), z: z };
    }

    function muatKamus() {
      var t = window.KAMUS_EN;
      if (typeof t !== 'string') { return false; }
      var baris = t.split('\n');
      for (var i = 0; i < baris.length; i++) {
        var b = baris[i].trim();
        if (!b) { continue; }
        var p = b.indexOf(' => ');
        if (p < 1) { continue; }
        var k = b.slice(0, p).trim();
        var v = b.slice(p + 4).trim();
        if (k.charAt(0) === '~') {
          try { pola.push({ r: new RegExp(k.slice(1), 'i'), v: v }); } catch (e) {}
          continue;
        }
        persis[norm(k)] = v;
        var pk = pecah(k);
        if (pk.i) {
          var kk = norm(pk.i);
          if (!(kk in longgar)) { longgar[kk] = pecah(v).i || v; }
        }
      }
      return true;
    }

    /* kalau tulisan asli SEMUA HURUF BESAR, hasilnya ikut huruf besar */
    function samakan(inti, hasil) {
      if (inti.length > 1 && inti === inti.toUpperCase() && inti !== inti.toLowerCase()) {
        return hasil.toUpperCase();
      }
      return hasil;
    }

    function terjemahKata(g) {
      var v = persis[norm(g)];
      if (v === undefined) { return g; }
      var c = g.charAt(0);
      if (c === c.toLowerCase() && c !== c.toUpperCase()) { v = v.charAt(0).toLowerCase() + v.slice(1); }
      return v;
    }

    function cocokPola(t) {
      for (var i = 0; i < pola.length; i++) {
        var m = pola[i].r.exec(t);
        if (m) {
          return pola[i].v.replace(/\$(\d)/g, function (_, n) {
            var g = m[+n];
            return g === undefined ? '' : terjemahKata(g);
          });
        }
      }
      return null;
    }

    function hitung(s) {
      var awal = s.match(/^\s*/)[0];
      var akhir = s.match(/\s*$/)[0];
      var inti = s.slice(awal.length, s.length - akhir.length);
      if (!inti) { return s; }
      var v = persis[norm(inti)];
      if (v !== undefined) { return awal + samakan(inti, v) + akhir; }
      var r = cocokPola(inti);
      if (r !== null) { return awal + samakan(inti, r) + akhir; }
      var p = pecah(inti);
      if (p.i) {
        v = longgar[norm(p.i)];
        if (v !== undefined) { return awal + p.a + samakan(p.i, v) + p.z + akhir; }
        if (p.a || p.z) {
          r = cocokPola(p.i);
          if (r !== null) { return awal + p.a + samakan(p.i, r) + p.z + akhir; }
        }
      }
      return s;
    }

    function terjemah(s) {
      if (typeof s !== 'string' || s.length > 400 || !/[A-Za-z]/.test(s)) { return s; }
      var h = memo[s];
      if (h !== undefined) { return h; }
      h = hitung(s);
      if (memoN > 4000) { memo = Object.create(null); memoN = 0; }
      memo[s] = h; memoN++;
      return h;
    }

    if (!muatKamus()) { return; }
    window.GQ_TERJEMAH = terjemah;

    /* ---------- bagian yang TIDAK diterjemahkan ---------- */
    function elemenDilewati(el) {
      var t = el.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || t === 'NOSCRIPT' || t === 'CODE' || t === 'PRE') { return true; }
      if (el.id === 'gq-qtext') { return true; }                                   // teks soal
      if (el.classList && el.classList.contains('gq-otext')) { return true; }      // teks pilihan jawaban
      if (el.hasAttribute('data-tanpa-terjemah')) { return true; }
      var ce = el.getAttribute('contenteditable');
      if (ce !== null && ce !== 'false') { return true; }                          // kolom yang diketik pengguna
      return false;
    }
    function lewatiAtas(el) {
      for (; el && el.nodeType === 1; el = el.parentNode) {
        if (elemenDilewati(el)) { return true; }
      }
      return false;
    }

    /* tandai induk-induk dari teks yang sudah diterjemahkan (supaya pembacaan teks cepat) */
    function tandai(n) {
      for (var p = n.parentNode; p && !p.__gqT; p = p.parentNode) { p.__gqT = 1; }
    }

    function ubahTeks(n) {
      var s = n.nodeValue;
      if (!s) { return; }
      var e = asliMap.get(n);
      if (e && e.h === s) { return; }       // sudah diterjemahkan
      var h = terjemah(s);
      if (h !== s) {
        n.nodeValue = h;
        asliMap.set(n, { a: s, h: h });
        tandai(n);
      } else if (e) {
        asliMap.delete(n);
      }
    }

    var ATRIBUT = ['placeholder', 'title', 'aria-label', 'alt'];
    function ubahAtribut(el) {
      for (var i = 0; i < ATRIBUT.length; i++) {
        var v = el.getAttribute(ATRIBUT[i]);
        if (v) {
          var h = terjemah(v);
          if (h !== v) { el.setAttribute(ATRIBUT[i], h); }
        }
      }
    }

    function jalan(akar) {
      if (akar.nodeType === 3) {
        if (!lewatiAtas(akar.parentNode)) { ubahTeks(akar); }
        return;
      }
      if (akar.nodeType !== 1 || lewatiAtas(akar)) { return; }
      ubahAtribut(akar);
      var w = document.createTreeWalker(akar, 1 | 4, {
        acceptNode: function (x) { return (x.nodeType === 1 && elemenDilewati(x)) ? 2 : 1; }
      });
      var n;
      while ((n = w.nextNode())) {
        if (n.nodeType === 3) { ubahTeks(n); } else { ubahAtribut(n); }
      }
    }

    /* ---------- PENJAGA: kode aplikasi yang mencari tombol lewat tulisannya
       (mis. "Subdek", "Impor", "Terkunci") tetap membaca teks ASLI Indonesia ---------- */
    function teksAsli(node, ambil) {
      var t = node.nodeType;
      if (t === 3) {
        var e = asliMap.get(node);
        return (e && e.h === node.nodeValue) ? e.a : ambil.call(node);
      }
      if ((t !== 1 && t !== 11) || (t === 1 && !node.__gqT)) { return ambil.call(node); }
      var w = document.createTreeWalker(node, 4, null), n, hasil = '';
      while ((n = w.nextNode())) {
        var e2 = asliMap.get(n);
        hasil += (e2 && e2.h === n.nodeValue) ? e2.a : n.nodeValue;
      }
      return hasil;
    }
    function innerTextAsli(el, ambil) {
      if (!el.__gqT) { return ambil.call(el); }
      var daftar = [], w = document.createTreeWalker(el, 4, null), n, i;
      while ((n = w.nextNode())) {
        var e = asliMap.get(n);
        if (e && e.h === n.nodeValue) { daftar.push([n, e]); }
      }
      if (!daftar.length) { return ambil.call(el); }
      var hasil;
      try {
        for (i = 0; i < daftar.length; i++) { daftar[i][0].nodeValue = daftar[i][1].a; }
        hasil = ambil.call(el);
      } finally {
        for (i = 0; i < daftar.length; i++) { daftar[i][0].nodeValue = daftar[i][1].h; }
      }
      return hasil;
    }
    try {
      var dTC = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
      if (dTC && dTC.get && dTC.configurable) {
        Object.defineProperty(Node.prototype, 'textContent', {
          configurable: true, enumerable: dTC.enumerable,
          get: function () { return teksAsli(this, dTC.get); },
          set: dTC.set
        });
      }
      var dIT = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'innerText');
      if (dIT && dIT.get && dIT.configurable) {
        Object.defineProperty(HTMLElement.prototype, 'innerText', {
          configurable: true, enumerable: dIT.enumerable,
          get: function () { return innerTextAsli(this, dIT.get); },
          set: dIT.set
        });
      }
    } catch (e) {}

    /* ---------- pesan alert() dan confirm() ---------- */
    function terjemahPesan(m) {
      try {
        return String(m).split('\n').map(function (b) { return terjemah(b); }).join('\n');
      } catch (e) { return m; }
    }
    var _alert = window.alert, _confirm = window.confirm;
    window.alert = function (m) {
      if (!arguments.length) { return _alert.call(window); }
      return _alert.call(window, terjemahPesan(m));
    };
    window.confirm = function (m) {
      if (!arguments.length) { return _confirm.call(window); }
      return _confirm.call(window, terjemahPesan(m));
    };

    /* ---------- terjemahkan yang sudah ada + yang muncul belakangan ---------- */
    try { document.title = terjemah(document.title); } catch (e) {}
    jalan(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i], j;
        if (m.type === 'childList') {
          for (j = 0; j < m.addedNodes.length; j++) { jalan(m.addedNodes[j]); }
        } else if (m.type === 'characterData') {
          var n = m.target;
          if (n.parentNode && !lewatiAtas(n.parentNode)) { ubahTeks(n); }
        } else if (m.type === 'attributes') {
          if (!lewatiAtas(m.target)) { ubahAtribut(m.target); }
        }
      }
    }).observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATRIBUT
    });
  }

  if (bahasa === 'en') {
    try { mulaiTerjemah(); } catch (err) { if (window.console) { console.error('Bahasa:', err); } }
  }

  /* ================================================================
     BAGIAN 2 — TOMBOL ⚙️ & LACI PENGATURAN
     ================================================================ */
  var css = document.createElement('style');
  css.textContent =
    '#gq-btn-setelan{position:absolute;top:46px;left:10px;z-index:20;width:30px;height:30px;padding:0;border-radius:50%;' +
      'background:rgba(255,255,255,0.2);color:#fff;border:1.5px solid rgba(255,255,255,0.5);font-size:15px;line-height:1;' +
      'cursor:pointer;display:flex;align-items:center;justify-content:center;}' +
    '#gq-setelan{display:none;position:fixed;top:0;right:0;bottom:0;left:0;z-index:100010;}' +
    '#gq-setelan.st-buka{display:block;}' +
    '#gq-setelan .st-latar{position:absolute;top:0;right:0;bottom:0;left:0;background:rgba(15,23,42,0.55);opacity:0;' +
      'transition:opacity .28s ease;touch-action:none;}' +
    '#gq-setelan .st-laci{position:absolute;top:0;bottom:0;left:0;width:70%;min-width:240px;max-width:420px;box-sizing:border-box;' +
      'background:#fff;color:#1e1b4b;border-radius:0 22px 22px 0;box-shadow:6px 0 30px rgba(0,0,0,0.35);' +
      'transform:translateX(-102%);transition:transform .3s cubic-bezier(.2,.8,.2,1);overflow-y:auto;overscroll-behavior:contain;' +
      'padding:0 16px 24px;font-family:inherit;}' +
    '#gq-setelan.st-masuk .st-latar{opacity:1;}' +
    '#gq-setelan.st-masuk .st-laci{transform:none;}' +
    '#gq-setelan .st-kepala{display:flex;align-items:center;justify-content:space-between;gap:8px;' +
      'padding:calc(env(safe-area-inset-top, 0px) + 16px) 0 12px;border-bottom:2px solid #e2e8f0;margin-bottom:14px;}' +
    '#gq-setelan .st-judul{font-size:18px;font-weight:900;color:#312e81;}' +
    '#gq-setelan .st-x{width:34px;height:34px;border:none;border-radius:50%;background:#f1f5f9;color:#475569;font-size:15px;' +
      'font-weight:900;cursor:pointer;flex:none;}' +
    '#gq-setelan .st-label{font-size:12px;font-weight:800;color:#475569;margin:0 0 8px;}' +
    '#gq-setelan .st-pilih{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;' +
      'padding:13px 14px;margin-bottom:8px;border:2px solid #e2e8f0;border-radius:14px;background:#fff;color:#1e1b4b;' +
      'font-size:14px;font-weight:800;font-family:inherit;text-align:left;cursor:pointer;}' +
    '#gq-setelan .st-pilih .st-cek{visibility:hidden;color:#4f46e5;font-size:16px;}' +
    '#gq-setelan .st-pilih.st-on{border-color:#4f46e5;background:#eef2ff;}' +
    '#gq-setelan .st-pilih.st-on .st-cek{visibility:visible;}' +
    '#gq-setelan .st-hint{font-size:11px;color:#64748b;line-height:1.4;margin-top:4px;}';
  document.head.appendChild(css);

  var root = document.createElement('div');
  root.id = 'gq-setelan';
  root.className = 'gq-tampil-selalu';
  root.innerHTML =
    '<div class="st-latar" data-tutup="1"></div>' +
    '<aside class="st-laci" role="dialog" aria-modal="true" aria-label="Pengaturan">' +
      '<div class="st-kepala">' +
        '<div class="st-judul">⚙️ Pengaturan</div>' +
        '<button type="button" class="st-x" data-tutup="1" aria-label="Tutup">✕</button>' +
      '</div>' +
      '<div class="st-label">🌐 Pilih bahasa aplikasi</div>' +
      '<button type="button" class="st-pilih" data-b="id" data-tanpa-terjemah="1"><span>Bahasa Indonesia</span><b class="st-cek">✓</b></button>' +
      '<button type="button" class="st-pilih" data-b="en" data-tanpa-terjemah="1"><span>English</span><b class="st-cek">✓</b></button>' +
      '<div class="st-hint">Setelah bahasa diganti, aplikasi dimuat ulang otomatis.</div>' +
    '</aside>';
  document.body.appendChild(root);

  var tombolBahasa = root.querySelectorAll('.st-pilih');
  for (var i = 0; i < tombolBahasa.length; i++) {
    if (tombolBahasa[i].getAttribute('data-b') === bahasa) { tombolBahasa[i].classList.add('st-on'); }
  }

  var timerTutup = null;
  function bukaPengaturan() {
    clearTimeout(timerTutup);
    root.classList.add('st-buka');
    void root.offsetWidth;            // paksa browser menghitung posisi awal supaya geserannya terlihat
    root.classList.add('st-masuk');
  }
  function tutupPengaturan() {
    root.classList.remove('st-masuk');
    clearTimeout(timerTutup);
    timerTutup = setTimeout(function () { root.classList.remove('st-buka'); }, 320);
  }
  function pilihBahasa(kode) {
    if (kode !== 'id' && kode !== 'en') { return; }
    if (kode === bahasa) { tutupPengaturan(); return; }
    try { localStorage.setItem(KUNCI, kode); } catch (e) {}
    setTimeout(function () { location.reload(); }, 150);
  }

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) { return; }
    if (t.closest('[data-tutup]')) { tutupPengaturan(); return; }
    var b = t.closest('.st-pilih');
    if (b) { pilihBahasa(b.getAttribute('data-b')); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('st-buka')) { tutupPengaturan(); }
  });

  window.bukaPengaturan = bukaPengaturan;
  window.tutupPengaturan = tutupPengaturan;

  function pasangTombol() {
    var home = document.getElementById('gq-home');
    if (!home || document.getElementById('gq-btn-setelan')) { return; }
    if (window.getComputedStyle(home).position === 'static') { home.style.position = 'relative'; }
    var b = document.createElement('button');
    b.id = 'gq-btn-setelan';
    b.type = 'button';
    b.title = 'Pengaturan';
    b.setAttribute('aria-label', 'Pengaturan');
    b.textContent = '⚙️';
    b.addEventListener('click', bukaPengaturan);
    home.appendChild(b);
  }
  /* Tombol belum dipasang otomatis: menunggu lokasi halaman Beranda (portal). Panel tetap bisa dibuka lewat bukaPengaturan(). */
})();
