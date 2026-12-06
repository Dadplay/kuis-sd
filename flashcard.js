/* ===== LATIHAN: PILIHAN (KUIS / FLASHCARD) + FLASHCARD SPACED REPETITION (mirip Anki) ===== */
(function () {
  'use strict';

  var K_DEK = 'gq_fc_dek_v1', K_CAT = 'gq_fc_catatan_v1', K_KARTU = 'gq_fc_kartu_v1', K_HARI = 'gq_fc_harian_v1', K_LOG = 'gq_fc_log_v1', K_DRAFT_BANYAK = 'gq_fc_banyak_draft_v1';
  var ID_PILIH = 'gq-latihan-pilih', ID_DEK = 'gq-fc-dek', ID_DETAIL = 'gq-fc-detail', ID_BELAJAR = 'gq-fc-belajar';

  /* Pengaturan penjadwalan (mengikuti bawaan Anki) */
  var LANGKAH = [1, 10];        /* menit untuk kartu baru */
  var LANGKAH_ULANG = [10];     /* menit setelah salah (Lagi) pada kartu ulangan */
  var IVL_LULUS = 1;            /* hari, saat lulus dengan "Baik" */
  var IVL_MUDAH = 4;            /* hari, saat lulus dengan "Mudah" */
  var EASE_AWAL = 2500, EASE_MIN = 1300;
  var BONUS_MUDAH = 1.3, IVL_SULIT = 1.2, IVL_MAKS = 36500;
  var LEARN_AHEAD = 20 * 60000; /* kartu belajar yang jatuh tempo <= 20 menit lagi boleh muncul lebih awal */
  var GESER_HARI = 4 * 3600000; /* hari baru dimulai pukul 04.00 */

  var dek = [], cat = [], kartu = [], log = [], harian = { hari: -1, baru: {}, ulang: {} };
  var ui = { dekId: null, cari: '', tampil: 40, dekAktif: null, sub: false, buka: {} };
  var S = null;       /* sesi belajar */
  var undo = null;    /* satu langkah terakhir yang bisa diurungkan */
  var sudahPeringatPenuh = false;

  /* ---------- util ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function idBaru(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function baca(k, b) { try { var v = localStorage.getItem(k); if (!v) return b; var o = JSON.parse(v); return o == null ? b : o; } catch (e) { return b; } }
  function tulis(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); }
    catch (e) { if (!sudahPeringatPenuh) { sudahPeringatPenuh = true; alert('Penyimpanan HP penuh, kartu terakhir mungkin belum tersimpan. Hapus gambar atau data yang tidak dipakai.'); } }
  }
  function simpanDek() { tulis(K_DEK, dek); }
  function simpanCat() { tulis(K_CAT, cat); }
  function simpanKartu() { tulis(K_KARTU, kartu); }
  function simpanHarian() { tulis(K_HARI, harian); }
  function simpanLog() { tulis(K_LOG, log); }

  function hariDari(ts) { return Math.floor((ts - new Date(ts).getTimezoneOffset() * 60000 - GESER_HARI) / 86400000); }
  function hariIni() { return hariDari(Date.now()); }
  function cekHari() {
    if (!harian || harian.hari !== hariIni()) { harian = { hari: hariIni(), baru: {}, ulang: {} }; simpanHarian(); }
    if (!harian.baru) harian.baru = {};
    if (!harian.ulang) harian.ulang = {};
  }

  function muat() {
    dek = baca(K_DEK, []); cat = baca(K_CAT, []); kartu = baca(K_KARTU, []); log = baca(K_LOG, []); harian = baca(K_HARI, null);
    if (!Array.isArray(dek)) dek = [];
    if (!Array.isArray(cat)) cat = [];
    if (!Array.isArray(kartu)) kartu = [];
    if (!Array.isArray(log)) log = [];
    cekHari();
    rapikanLog();
  }
  /* riwayat jawaban hanya disimpan 14 hari terakhir (maks. 4000 catatan) agar penyimpanan tidak penuh */
  function rapikanLog() {
    var batasHari = hariIni() - 14, n0 = log.length;
    log = log.filter(function (e) { return e && typeof e.t === 'number' && hariDari(e.t) >= batasHari; });
    if (log.length > 4000) log = log.slice(log.length - 4000);
    if (log.length !== n0) simpanLog();
  }

  /* ---------- akses data ---------- */
  function dekById(id) { for (var i = 0; i < dek.length; i++) if (dek[i].id === id) return dek[i]; return null; }
  function catById(id) { for (var i = 0; i < cat.length; i++) if (cat[i].id === id) return cat[i]; return null; }
  function idxKartu(id) { for (var i = 0; i < kartu.length; i++) if (kartu[i].id === id) return i; return -1; }
  function petaCat() { var m = {}; cat.forEach(function (c) { m[c.id] = c; }); return m; }
  function subpohon(d) { var pre = d.nama + '::'; return dek.filter(function (x) { return x.id === d.id || x.nama.indexOf(pre) === 0; }); }
  function namaPendek(d) { var p = d.nama.split('::'); return p[p.length - 1]; }
  function kedalaman(d) { return d.nama.split('::').length - 1; }
  function dekUrut() { return dek.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); }); }
  function batas(d, k, bawaan) { return d[k] == null || isNaN(d[k]) ? bawaan : d[k]; }
  function ordBaru() { return Date.now() + Math.random(); }

  function buatKartu(nid, ord) {
    return { id: idBaru('k'), nid: nid, ord: ord, s: 0, st: 0, due: ordBaru(), ivl: 0, ease: EASE_AWAL, reps: 0, lapses: 0 };
  }

  /* ---------- penjadwalan (spaced repetition ala Anki) ---------- */
  /* s: 0 = baru, 1 = belajar, 2 = ulangan, 3 = belajar ulang.
     due: menit-epoch (ms) untuk s=1/3, nomor hari untuk s=2, urutan untuk s=0. */
  function ivlUlangan(k) {
    var telat = Math.max(0, hariIni() - k.due), ivl = Math.max(1, k.ivl || 1), f = (k.ease || EASE_AWAL) / 1000;
    var h = Math.max(Math.round((ivl + telat / 4) * IVL_SULIT), ivl + 1);
    var b = Math.max(Math.round((ivl + telat / 2) * f), h + 1);
    var e = Math.max(Math.round((ivl + telat) * f * BONUS_MUDAH), b + 1);
    return [Math.min(h, IVL_MAKS), Math.min(b, IVL_MAKS), Math.min(e, IVL_MAKS)];
  }
  function lulus(n, k, mudah) {
    n.s = 2; n.st = 0;
    var iv;
    if (k.s === 3) iv = mudah ? Math.max(1, (k.ivl || 1) + 1) : Math.max(1, k.ivl || 1);
    else iv = mudah ? IVL_MUDAH : IVL_LULUS;
    n.ivl = iv; n.due = hariIni() + iv;
    return n;
  }
  /* r: 1 = Lagi, 2 = Sulit, 3 = Baik, 4 = Mudah */
  function jadwal(k, r, now) {
    var n = salin(k);
    n.reps = (k.reps || 0) + 1;
    if (k.s !== 2) {
      var ulang = k.s === 3, langkah = ulang ? LANGKAH_ULANG : LANGKAH, idx = k.s === 0 ? 0 : (k.st || 0);
      var jenis = ulang ? 3 : 1;
      if (idx >= langkah.length) idx = langkah.length - 1;
      if (r === 1) { n.s = jenis; n.st = 0; n.due = now + langkah[0] * 60000; return n; }
      if (r === 2) {
        var tunda = (idx === 0 && langkah.length > 1) ? (langkah[0] + langkah[1]) / 2 : (idx === 0 ? langkah[0] * 1.5 : langkah[idx]);
        n.s = jenis; n.st = idx; n.due = now + tunda * 60000; return n;
      }
      if (r === 3) {
        if (idx + 1 < langkah.length) { n.s = jenis; n.st = idx + 1; n.due = now + langkah[idx + 1] * 60000; return n; }
        return lulus(n, k, false);
      }
      return lulus(n, k, true);
    }
    var iv = ivlUlangan(k), ease = k.ease || EASE_AWAL;
    if (r === 1) {
      n.lapses = (k.lapses || 0) + 1;
      n.ease = Math.max(EASE_MIN, ease - 200);
      n.ivl = 1;
      n.s = 3; n.st = 0; n.due = now + LANGKAH_ULANG[0] * 60000;
      return n;
    }
    if (r === 2) { n.ease = Math.max(EASE_MIN, ease - 150); n.ivl = iv[0]; }
    else if (r === 3) { n.ivl = iv[1]; }
    else { n.ease = ease + 150; n.ivl = iv[2]; }
    n.s = 2; n.st = 0; n.due = hariIni() + n.ivl;
    return n;
  }

  function fmtHari(d) {
    if (d < 30) return d + ' hr';
    if (d < 365) return (Math.round(d / 30 * 10) / 10).toString().replace('.', ',') + ' bln';
    return (Math.round(d / 365 * 10) / 10).toString().replace('.', ',') + ' th';
  }
  function fmtMenit(m) {
    m = Math.max(1, Math.round(m));
    if (m < 60) return m + ' mnt';
    if (m < 1440) return Math.round(m / 60) + ' jam';
    return fmtHari(Math.round(m / 1440));
  }
  function labelTombol(k, r) {
    var now = Date.now(), n = jadwal(k, r, now);
    return n.s === 2 ? fmtHari(n.ivl) : fmtMenit((n.due - now) / 60000);
  }

  /* ---------- hitungan & antrean belajar ---------- */
  function himpunan(d) { var set = {}; subpohon(d).forEach(function (x) { set[x.id] = 1; }); return set; }

  function hitung(d) {
    cekHari();
    var now = Date.now(), hi = hariIni(), ids = subpohon(d), set = himpunan(d), m = petaCat();
    var avBaru = {}, avUlang = {}, belajar = 0;
    kartu.forEach(function (k) {
      var n = m[k.nid]; if (!n || !set[n.dek]) return;
      if (k.s === 0) avBaru[n.dek] = (avBaru[n.dek] || 0) + 1;
      else if (k.s === 2) { if (k.due <= hi) avUlang[n.dek] = (avUlang[n.dek] || 0) + 1; }
      else if (k.due <= now + LEARN_AHEAD) belajar++;
    });
    var tb = 0, tu = 0, sb = 0, su = 0;
    ids.forEach(function (x) {
      var rb = Math.max(0, batas(x, 'baru', 20) - (harian.baru[x.id] || 0));
      var ru = Math.max(0, batas(x, 'ulang', 200) - (harian.ulang[x.id] || 0));
      tb += Math.min(avBaru[x.id] || 0, rb); tu += Math.min(avUlang[x.id] || 0, ru);
      sb += harian.baru[x.id] || 0; su += harian.ulang[x.id] || 0;
    });
    tb = Math.min(tb, Math.max(0, batas(d, 'baru', 20) - sb));
    tu = Math.min(tu, Math.max(0, batas(d, 'ulang', 200) - su));
    return { baru: tb, belajar: belajar, ulang: tu };
  }

  function jumlahKartu(d) {
    var set = himpunan(d), m = petaCat(), n = 0;
    kartu.forEach(function (k) { var c = m[k.nid]; if (c && set[c.dek]) n++; });
    return n;
  }

  function pilihBerikut(d, hindariNid) {
    cekHari();
    var now = Date.now(), hi = hariIni(), ids = subpohon(d), set = himpunan(d), m = petaCat();
    var sisaB = {}, sisaU = {}, pakaiB = 0, pakaiU = 0;
    ids.forEach(function (x) {
      sisaB[x.id] = Math.max(0, batas(x, 'baru', 20) - (harian.baru[x.id] || 0));
      sisaU[x.id] = Math.max(0, batas(x, 'ulang', 200) - (harian.ulang[x.id] || 0));
      pakaiB += harian.baru[x.id] || 0; pakaiU += harian.ulang[x.id] || 0;
    });
    var kapB = Math.max(0, batas(d, 'baru', 20) - pakaiB), kapU = Math.max(0, batas(d, 'ulang', 200) - pakaiU);
    var belajarJt = [], belajarAwal = [], ulang = [], baru = [];
    kartu.forEach(function (k) {
      var n = m[k.nid]; if (!n || !set[n.dek]) return;
      if (k.s === 1 || k.s === 3) { if (k.due <= now) belajarJt.push(k); else if (k.due <= now + LEARN_AHEAD) belajarAwal.push(k); }
      else if (k.s === 2) { if (k.due <= hi) ulang.push(k); }
      else baru.push(k);
    });
    function urut(l) { return l.sort(function (a, b) { return a.due - b.due; }); }
    function ambil(l, sisa, kap) {
      var pakai = {}, calon = [];
      l.forEach(function (k) {
        var did = m[k.nid].dek;
        if ((pakai[did] || 0) < (sisa[did] || 0)) { pakai[did] = (pakai[did] || 0) + 1; calon.push(k); }
      });
      return calon.slice(0, kap);
    }
    function pilih(l) {
      if (!l.length) return null;
      if (hindariNid) for (var i = 0; i < l.length; i++) if (l[i].nid !== hindariNid) return l[i];
      return l[0];
    }
    ulang.sort(function (a, b) { return (a.due - b.due) || (Math.random() - 0.5); });
    return pilih(urut(belajarJt)) || pilih(ambil(ulang, sisaU, kapU)) || pilih(ambil(urut(baru), sisaB, kapB)) || pilih(urut(belajarAwal)) || null;
  }

  function dueBelajarTerdekat(d) {
    var set = himpunan(d), m = petaCat(), t = null;
    kartu.forEach(function (k) { var c = m[k.nid]; if (c && set[c.dek] && (k.s === 1 || k.s === 3) && (t === null || k.due < t)) t = k.due; });
    return t;
  }

  /* ---------- tampilan: dasar ---------- */
  function pasangCss() {
    if ($('fc-css')) return;
    var st = document.createElement('style');
    st.id = 'fc-css';
    st.textContent =
      '.fc-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,0.15);}' +
      '.fc-big{width:100%;min-height:52px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.fc-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.fc-in{width:100%;box-sizing:border-box;padding:12px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.fc-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.fc-chip{flex:1 1 0;min-height:44px;padding:6px 8px;border-radius:12px;border:none;font-weight:800;font-size:12.5px;line-height:1.25;cursor:pointer;}' +
      '.fc-ov{position:fixed;inset:0;background:rgba(15,23,42,0.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;}' +
      '.fc-sheet{background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;}' +
      'body:has(#gq-nav-global[data-on="1"]) #gq-latihan-pilih, body:has(#gq-nav-global[data-on="1"]) #gq-fc-dek, body:has(#gq-nav-global[data-on="1"]) #gq-fc-detail{padding-bottom:130px !important;}';
    document.head.appendChild(st);
    var st2 = document.createElement('style');
    st2.id = 'fc-css2';
    st2.textContent = [
      '#gq-latihan-pilih,#gq-fc-dek,#gq-fc-detail,#gq-fc-belajar{width:100%;max-width:1100px;margin-left:auto;margin-right:auto;box-sizing:border-box;}',
      '.fcx-kepala{background:linear-gradient(120deg,#0f766e 0%,#4f46e5 62%,#db2777 135%);border-radius:22px;padding:14px 18px !important;margin:0 0 12px !important;box-shadow:0 14px 30px rgba(79,70,229,.28);position:relative;overflow:hidden;}',
      '.fcx-kepala::after{content:"";position:absolute;right:-30px;top:-60px;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.13);pointer-events:none;}',
      '.fcx-pill{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:0 16px;border:none;border-radius:999px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;transition:transform .12s;white-space:nowrap;}',
      '.fcx-pill:active{transform:scale(.96);}',
      '.fc-big.fcx-pill{width:auto;min-height:40px;margin:0;font-size:13px;flex:0 0 auto;}',
      '.fcx-p1{background:linear-gradient(120deg,#f59e0b,#ea580c);color:#fff;box-shadow:0 8px 18px rgba(234,88,12,.35);}',
      '.fcx-p2{background:linear-gradient(120deg,#059669,#10b981 60%,#14b8a6);color:#fff;box-shadow:0 8px 18px rgba(5,150,105,.38);}',
      '.fcx-p3{background:rgba(148,163,184,.16);color:var(--k-tx,#e2e8f0);border:1px solid var(--k-line,rgba(148,163,184,.3));}',
      '.fcx-baris{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px;}',
      '.fcx-dua{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start;}',
      '.fcx-dua.lebar{grid-template-columns:minmax(280px,390px) minmax(0,1fr);gap:18px;}',
      '.fcx-judul{font-size:11px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:var(--k-mut,#94a3b8);margin:2px 4px 8px;display:flex;align-items:center;gap:8px;}',
      '.fcx-judul::before{content:"";width:4px;height:13px;border-radius:4px;background:linear-gradient(#6366f1,#db2777);}',
      '.fcx-dek{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;margin-bottom:8px;border-radius:18px;background:var(--k-s1,#1e293b);color:var(--k-tx,#e2e8f0);border:1.5px solid var(--k-line,rgba(148,163,184,.25));cursor:pointer;transition:transform .12s,border-color .15s,background .15s;}',
      '.fcx-dek:active{transform:scale(.985);}',
      '.fcx-dek.on{border-color:var(--g1,#6366f1);background:linear-gradient(120deg,color-mix(in srgb,var(--g1,#6366f1) 16%,transparent),transparent);box-shadow:0 10px 22px rgba(0,0,0,.22);}',
      '.fcx-ikon{flex:none;width:46px;height:46px;border-radius:15px;display:grid;place-items:center;font-size:23px;background:linear-gradient(135deg,var(--g1,#6366f1),var(--g2,#8b5cf6));box-shadow:0 6px 14px rgba(0,0,0,.25);}',
      '.fcx-nama{font-weight:900;font-size:15px;line-height:1.25;word-break:break-word;color:var(--k-strong,#fff);}',
      '.fcx-ket{font-size:11.5px;color:var(--k-mut,#94a3b8);margin-top:2px;}',
      '.fcx-angka{display:flex;gap:4px;flex:none;}',
      '.fcx-angka span{min-width:26px;height:26px;padding:0 4px;border-radius:9px;display:grid;place-items:center;font-size:12.5px;font-weight:900;box-sizing:border-box;}',
      '.fcx-menu{flex:none;width:36px;height:36px;border:none;border-radius:50%;background:rgba(148,163,184,.16);color:var(--k-tx,#e2e8f0);font-size:20px;line-height:1;cursor:pointer;}',
      '.fcx-panel{background:var(--k-s1,#1e293b);color:var(--k-tx,#e2e8f0);border:1px solid var(--k-line,rgba(148,163,184,.25));border-radius:24px;padding:16px;box-shadow:0 14px 30px rgba(0,0,0,.25);position:relative;overflow:hidden;}',
      '.fcx-panel::before{content:"";position:absolute;inset:0 0 auto 0;height:6px;background:linear-gradient(90deg,var(--g1,#6366f1),var(--g2,#8b5cf6));}',
      '.fcx-pjudul{display:flex;align-items:center;gap:10px;margin:6px 0 12px;}',
      '.fcx-pjudul .t{flex:1;min-width:0;font-size:21px;font-weight:900;line-height:1.2;word-break:break-word;color:var(--k-strong,#fff);}',
      '.fcx-stat{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;}',
      '.fcx-stat div{border-radius:16px;padding:10px 6px;text-align:center;background:var(--k-s2,rgba(148,163,184,.12));border-top:4px solid var(--tc);}',
      '.fcx-stat b{display:block;font-size:26px;line-height:1.1;color:var(--tc);}',
      '.fcx-stat span{font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--k-mut,#94a3b8);}',
      '.fcx-subgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;}',
      '.fcx-sub{position:relative;overflow:hidden;border-radius:18px;padding:16px 12px 12px;background:var(--k-s2,rgba(148,163,184,.12));border:1px solid var(--k-line,rgba(148,163,184,.25));cursor:pointer;transition:transform .12s;}',
      '.fcx-sub:active{transform:scale(.97);}',
      '.fcx-sub::before{content:"";position:absolute;inset:0 0 auto 0;height:5px;background:linear-gradient(90deg,var(--g1),var(--g2));}',
      '.fcx-sub .i{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:19px;background:linear-gradient(135deg,var(--g1),var(--g2));margin-bottom:8px;}',
      '.fcx-sub .n{font-weight:900;font-size:14px;line-height:1.25;word-break:break-word;color:var(--k-strong,#fff);}',
      '.fcx-sub .f{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:10px;}',
      '.fcx-main{width:34px;height:34px;border:none;border-radius:50%;background:rgba(16,185,129,.2);color:#10b981;font-size:13px;cursor:pointer;}',
      '.fcx-kosong{border:2px dashed var(--k-line,rgba(148,163,184,.35));border-radius:18px;padding:22px 14px;text-align:center;font-size:13px;line-height:1.5;color:var(--k-mut,#94a3b8);}',
      '.fcx-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;}',
      '.fcx-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--k-line,rgba(148,163,184,.3));background:var(--k-s2,rgba(148,163,184,.14));color:var(--k-tx,#e2e8f0);font-size:12.5px;font-weight:800;cursor:pointer;}',
      '.fcx-detail.lebar{display:grid;grid-template-columns:minmax(300px,390px) minmax(0,1fr);gap:18px;align-items:start;}',
      '.fcx-detail.lebar .fcx-kiri{position:sticky;top:8px;}',
      '#fc-daftar{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px;}',
      '#fc-daftar>.fc-card{margin:0;border-radius:18px;}',
      '#fc-daftar>:not(.fc-card){grid-column:1/-1;}',
      '.fcx-cari{width:100%;box-sizing:border-box;min-height:46px;border-radius:999px;padding:0 18px;font-size:14px;margin-bottom:8px;}',
      /* ----- layar belajar ----- */
      '.fcx-bel{min-height:calc(100vh - 24px);display:flex;flex-direction:column;width:100%;max-width:780px;margin:0 auto;box-sizing:border-box;}',
      '.fcx-atas{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;margin:2px 0 8px;color:var(--k-tx,#fff);}',
      '.fcx-atas .tengah{text-align:center;min-width:0;}',
      '.fcx-atas .nm{font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.fcx-ibtn{width:42px;height:42px;border:none;border-radius:50%;background:rgba(148,163,184,.18);color:var(--k-tx,#fff);font-size:17px;font-weight:900;cursor:pointer;display:inline-grid;place-items:center;}',
      '.fcx-hitung{display:flex;gap:6px;justify-content:center;margin-top:5px;}',
      '.fcx-hitung span{min-width:34px;padding:2px 8px;border-radius:999px;font-size:12.5px;font-weight:900;opacity:.75;}',
      '.fcx-hitung span.aktif{opacity:1;box-shadow:0 0 0 2px currentColor;}',
      '.fcx-prog{height:6px;border-radius:99px;background:rgba(148,163,184,.22);overflow:hidden;margin:0 2px 6px;}',
      '.fcx-prog i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#10b981,#6366f1,#ec4899);transition:width .4s;}',
      '.fcx-tengah{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px;padding:6px 0;}',
      '.fcx-arah{font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:var(--k-mut,#cbd5e1);}',
      '.fcx-kartu{position:relative;width:100%;box-sizing:border-box;border-radius:28px;padding:34px 24px 28px;min-height:clamp(220px,36vh,380px);display:flex;flex-direction:column;justify-content:center;text-align:center;word-break:break-word;background:linear-gradient(165deg,#ffffff 0%,#eef2ff 100%);color:#1e1b4b;box-shadow:0 22px 50px rgba(0,0,0,.38);overflow:hidden;animation:fcx-masuk .35s cubic-bezier(.2,.9,.3,1.2);}',
      '.fcx-kartu::before{content:"";position:absolute;inset:0 0 auto 0;height:8px;background:var(--pita,#6366f1);}',
      '.fcx-kartu::after{content:attr(data-wm);position:absolute;right:14px;bottom:-26px;font-size:130px;font-weight:900;color:var(--pita,#6366f1);opacity:.07;pointer-events:none;line-height:1;}',
      '.fcx-label{position:absolute;left:18px;top:20px;padding:3px 12px;border-radius:999px;font-size:10.5px;font-weight:900;letter-spacing:.1em;color:#fff;background:var(--pita,#6366f1);}',
      '.fcx-depan{font-size:clamp(22px,3.6vw,32px);font-weight:800;line-height:1.5;}',
      '.fcx-sekat{display:flex;align-items:center;gap:10px;margin:22px 0 14px;color:#059669;font-size:10.5px;font-weight:900;letter-spacing:.14em;}',
      '.fcx-sekat::before,.fcx-sekat::after{content:"";flex:1;border-top:2px dashed #a7f3d0;}',
      '.fcx-belakang{font-size:clamp(20px,3.2vw,28px);font-weight:800;line-height:1.5;color:#047857;animation:fcx-turun .3s ease-out;}',
      '.fcx-bawah{position:sticky;bottom:0;margin-top:10px;padding:10px 4px calc(12px + env(safe-area-inset-bottom));}',
      '.fcx-tampil{background:linear-gradient(120deg,#f59e0b,#ea580c) !important;color:#fff !important;display:flex;margin:0 auto;width:100%;max-width:440px;min-height:58px;border:none;border-radius:999px;background:linear-gradient(120deg,#f59e0b,#ea580c);color:#fff;font-weight:900;font-size:16px;align-items:center;justify-content:center;gap:8px;cursor:pointer;box-shadow:0 14px 28px rgba(234,88,12,.4);font-family:inherit;}',
      '.fcx-tips{display:none;text-align:center;font-size:11px;color:var(--k-mut,#94a3b8);margin-top:8px;}',
      '@media (hover:hover){.fcx-tips{display:block;}}',
      '.fcx-nilai{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;}',
      '.fcx-nilai button{min-height:74px;border:none;border-radius:20px;color:#fff;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:6px 2px;cursor:pointer;font-family:inherit;box-shadow:0 10px 20px rgba(0,0,0,.28);transition:transform .12s;}',
      '.fcx-nilai button:active{transform:scale(.94);}',
      '.fcx-nilai .r1{background:linear-gradient(160deg,#ef4444,#b91c1c) !important;}',
      '.fcx-nilai .r2{background:linear-gradient(160deg,#f59e0b,#b45309) !important;}',
      '.fcx-nilai .r3{background:linear-gradient(160deg,#22c55e,#15803d) !important;}',
      '.fcx-nilai .r4{background:linear-gradient(160deg,#3b82f6,#1d4ed8) !important;}',
      '.fcx-nilai button{color:#fff !important;}',
      '.fcx-nilai .e{font-size:20px;line-height:1.1;}',
      '.fcx-nilai .n{font-size:13.5px;}',
      '.fcx-nilai .w{font-size:10.5px;opacity:.9;font-weight:700;}',
      '.fcx-selesai{width:100%;box-sizing:border-box;text-align:center;border-radius:28px;padding:34px 22px;background:linear-gradient(165deg,#ffffff,#ecfdf5);color:#1e1b4b;box-shadow:0 22px 50px rgba(0,0,0,.38);animation:fcx-masuk .4s cubic-bezier(.2,.9,.3,1.3);}',
      '@keyframes fcx-masuk{from{opacity:0;transform:translateY(14px) scale(.97);}to{opacity:1;transform:none;}}',
      '@keyframes fcx-turun{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:none;}}',
      '@media (max-width:480px){.fcx-kartu{padding:34px 16px 24px;border-radius:24px;}.fcx-nilai{gap:6px;}}',
      '@media (prefers-reduced-motion:reduce){.fcx-kartu,.fcx-belakang,.fcx-selesai{animation:none !important;}}'
    ].join('');
    document.head.appendChild(st2);
    var st3 = document.createElement('style');
    st3.id = 'fc-css3';
    var S1 = 'var(--k-s1,#121a33)', S2 = 'var(--k-s2,#18223f)', LN = 'var(--k-line,rgba(148,163,184,.2))', TX = 'var(--k-tx,#e8ecf8)', STR = 'var(--k-strong,#fff)', MUT = 'var(--k-mut,#97a3c4)', AC = 'var(--k-ac,#6366f1)';
    st3.textContent = [
      /* kepala & tombol */
      '.fcm-top{display:flex;align-items:center;gap:10px;margin:4px 2px 16px;flex-wrap:wrap;}',
      '.fcm-top .sp{flex:1;min-width:140px;}',
      '.fcm-top h2{margin:0;font-size:21px;font-weight:900;color:' + STR + ';line-height:1.15;}',
      '.fcm-top p{margin:2px 0 0;font-size:12px;color:' + MUT + ';}.fcm-top p b{color:' + AC + ';}',
      '.fcm-logo{flex:none;width:48px;height:48px;border-radius:15px;display:grid;place-items:center;font-size:24px;background:linear-gradient(135deg,#6366f1,#a855f7 55%,#ec4899);box-shadow:0 8px 22px rgba(99,102,241,.38);transform:rotate(-6deg);}',
      '.fcm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 14px;border-radius:11px;border:1px solid ' + LN + ';background:' + S1 + ';color:' + TX + ';font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;transition:transform .12s,border-color .15s,filter .15s;}',
      '.fcm-btn:hover{border-color:' + AC + ';}.fcm-btn:active{transform:scale(.95);}',
      '.fcm-btn.sm{height:30px;padding:0 11px;font-size:12px;border-radius:9px;}',
      '.fcm-btn.pri{background:' + AC + ';border-color:transparent;color:#fff;}',
      '.fcm-btn.go{background:linear-gradient(120deg,#059669,#10b981);border-color:transparent;color:#fff;box-shadow:0 6px 16px rgba(16,185,129,.32);}',
      '.fcm-btn.pri:hover,.fcm-btn.go:hover{filter:brightness(1.08);}',
      '.fcm-ic{flex:none;width:30px;height:30px;border:none;border-radius:9px;background:transparent;color:' + MUT + ';font-size:17px;font-weight:900;cursor:pointer;display:grid;place-items:center;transition:background .15s,transform .25s;}',
      '.fcm-ic:hover{background:' + S2 + ';color:' + TX + ';}',
      '.fcm-kt{font-size:11.5px;color:' + MUT + ';margin-top:1px;}',
      '.fcm-info{flex:1;min-width:0;}',
      '.fcm-num{display:flex;gap:3px;flex:none;}',
      '.fcm-num span{min-width:22px;height:22px;padding:0 5px;border-radius:7px;display:grid;place-items:center;font-size:11px;font-weight:900;box-sizing:border-box;color:var(--nc);background:color-mix(in srgb,var(--nc) 15%,transparent);}',
      '.fcm-num span.nol{color:' + MUT + ';background:' + S2 + ';opacity:.7;}',
      '.fcm-ico{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:21px;background:linear-gradient(135deg,var(--g1),var(--g2));box-shadow:0 6px 14px color-mix(in srgb,var(--g1) 38%,transparent);}',
      /* grid dek 2 kolom + dropdown sub-dek */
      '.fcm-grid{display:flex;flex-direction:column;gap:12px;}.fcm-kol{display:contents;}',
      '@media (min-width:640px){.fcm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;}.fcm-kol{display:flex;flex-direction:column;gap:12px;min-width:0;}}',
      '.fcm-dek{position:relative;background:' + S1 + ';border:1px solid ' + LN + ';border-radius:18px;overflow:hidden;box-shadow:var(--k-shadow,0 6px 18px rgba(0,0,0,.2));transition:border-color .2s,box-shadow .2s,transform .2s;animation:fcm-in .35s ease both;}',
      '.fcm-dek::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(var(--g1),var(--g2));}',
      '.fcm-dek:hover{transform:translateY(-2px);}',
      '.fcm-dek.buka{border-color:color-mix(in srgb,var(--g1) 55%,transparent);box-shadow:0 12px 28px color-mix(in srgb,var(--g1) 22%,transparent);}',
      '.fcm-row{display:flex;align-items:center;gap:10px;padding:12px 8px 12px 16px;cursor:pointer;}',
      '.fcm-nm{font-weight:900;font-size:14.5px;color:' + STR + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.fcm-dek.buka .fcm-chev{transform:rotate(180deg);color:var(--g1);background:color-mix(in srgb,var(--g1) 14%,transparent);}',
      '.fcm-drop{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease;}',
      '.fcm-dek.buka .fcm-drop{grid-template-rows:1fr;}',
      '.fcm-drop>div{min-height:0;overflow:hidden;}',
      '.fcm-subs{margin:0 10px 10px 16px;padding-top:8px;border-top:1px dashed ' + LN + ';display:flex;flex-direction:column;gap:2px;}',
      '.fcm-sub{display:flex;align-items:center;gap:10px;padding:7px 6px 7px 8px;border-radius:11px;cursor:pointer;transition:background .15s;}',
      '.fcm-sub:hover{background:' + S2 + ';}',
      '.fcm-sub .dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--g1);box-shadow:0 0 0 3px color-mix(in srgb,var(--g1) 22%,transparent);}',
      '.fcm-sub .nm{flex:1;min-width:0;font-size:13px;font-weight:800;color:' + TX + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.fcm-sub .nm small{font-weight:600;color:' + MUT + ';font-size:11px;margin-left:6px;}',
      '.fcm-play{flex:none;width:26px;height:26px;border:none;border-radius:50%;background:rgba(16,185,129,.16);color:#10b981;font-size:10px;cursor:pointer;display:grid;place-items:center;}',
      '.fcm-play.kosong{background:none;}',
      '.fcm-subnol{padding:4px 8px 6px;}',
      '.fcm-dfoot{display:flex;gap:6px;justify-content:flex-end;padding-top:6px;}',
      '.fcm-legend{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:12px 4px;font-size:11px;color:' + MUT + ';}',
      '.fcm-legend i{width:8px;height:8px;border-radius:3px;background:var(--nc);margin-left:6px;}',
      /* detail dek */
      '.fcm-hero{position:relative;background:' + S1 + ';border:1px solid ' + LN + ';border-radius:20px;padding:14px 16px;margin-bottom:12px;overflow:hidden;box-shadow:var(--k-shadow,0 6px 18px rgba(0,0,0,.2));}',
      '.fcm-hero::after{content:"";position:absolute;right:-60px;top:-90px;width:240px;height:240px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--g1) 28%,transparent),transparent);pointer-events:none;}',
      '.fcm-hero>*{position:relative;z-index:1;}',
      '.fcm-hrow{display:flex;align-items:center;gap:12px;flex-wrap:wrap;}',
      '.fcm-crumb{font-size:11px;font-weight:700;color:var(--g1);}',
      '.fcm-ttl{font-size:19px;font-weight:900;color:' + STR + ';line-height:1.2;word-break:break-word;}',
      '.fcm-hside{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.fcm-stat{display:flex;gap:5px;}',
      '.fcm-st{display:flex;align-items:baseline;gap:4px;padding:5px 9px;border-radius:10px;background:' + S2 + ';font-size:11px;font-weight:800;color:' + MUT + ';}',
      '.fcm-st b{font-size:15px;color:var(--tc);}',
      '.fcm-done{font-size:12px;font-weight:800;color:' + MUT + ';padding:0 6px;}',
      '.fcm-prog{display:flex;align-items:center;gap:10px;margin:12px 0 0;font-size:11px;color:' + MUT + ';}',
      '.fcm-prog .bar{flex:1;height:6px;border-radius:9px;background:' + S2 + ';overflow:hidden;}',
      '.fcm-prog i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--g1),var(--g2));transition:width .6s;}',
      '.fcm-prog b{color:' + TX + ';}',
      '.fcm-acts{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:12px;}',
      '.fcm-acts .fcm-ic{margin-left:auto;}',
      '.fcm-chips{display:flex;gap:6px;overflow-x:auto;margin-top:10px;padding-bottom:2px;scrollbar-width:none;}',
      '.fcm-chip{flex:none;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px;border-radius:999px;border:1px solid ' + LN + ';background:' + S2 + ';color:' + TX + ';font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;}',
      '.fcm-chip:hover{border-color:var(--g1);}',
      '.fcm-chip b{font-size:10px;padding:1px 6px;border-radius:99px;background:var(--g1);color:#fff;}',
      '.fcm-cari{display:flex;align-items:center;gap:10px;margin-bottom:10px;}',
      'html body #gq-fc-detail .fcx-cari{flex:1;margin:0;min-height:0;height:38px;border-radius:12px !important;border:1px solid ' + LN + ' !important;background:' + S1 + ' !important;color:' + TX + ' !important;font-size:13px;padding:0 14px;}',
      '.fcm-cari .fcm-kt{flex:none;}',
      /* kartu: 3 kolom, ringkas */
      '#fc-daftar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}',
      '@media (min-width:860px){#fc-daftar{grid-template-columns:repeat(3,minmax(0,1fr));}}',
      '@media (max-width:359px){#fc-daftar{grid-template-columns:minmax(0,1fr);}}',
      '#fc-daftar>.fcm-k{position:relative;margin:0;padding:12px 11px 8px;border-radius:14px;background:' + S1 + ' !important;color:' + TX + ' !important;border:1px solid ' + LN + ';box-shadow:none !important;display:flex;flex-direction:column;gap:3px;min-height:96px;box-sizing:border-box;transition:transform .15s,border-color .15s;animation:fcm-in .3s ease both;}',
      '#fc-daftar>.fcm-k::before{content:"";position:absolute;left:12px;right:12px;top:0;height:3px;border-radius:0 0 3px 3px;background:var(--sc);}',
      '#fc-daftar>.fcm-k:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--sc) 60%,transparent);}',
      '.fcm-k .q{font-size:13px;font-weight:800;color:' + STR + ';line-height:1.35;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
      '.fcm-k .a{font-size:12px;color:' + MUT + ';line-height:1.35;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
      '.fcm-k .ft{display:flex;align-items:center;gap:6px;margin-top:auto;padding-top:6px;}',
      '.fcm-tag{flex:none;font-size:9.5px;font-weight:900;padding:2px 6px;border-radius:6px;background:var(--k-acsoft,rgba(99,102,241,.16));color:var(--k-ac2,#a5b4fc);}',
      '.fcm-k .st{flex:1;min-width:0;font-size:10.5px;color:' + MUT + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.fcm-k .ops{display:flex;gap:1px;flex:none;opacity:.55;transition:opacity .15s;}',
      '.fcm-k:hover .ops{opacity:1;}@media (hover:none){.fcm-k .ops{opacity:1;}}',
      '.fcm-k .ops button{width:26px;height:26px;border:none;border-radius:8px;background:transparent;font-size:12px;cursor:pointer;display:grid;place-items:center;padding:0;}',
      '.fcm-k .ops button:hover{background:' + S2 + ';}.fcm-k .ops .del:hover{background:rgba(239,68,68,.16);}',
      '#fc-daftar>.fcm-lebih{grid-column:1/-1;width:100%;}',
      '#gq-fc-belajar.gq-active{position:fixed;inset:0;z-index:9000;overflow-y:auto;padding:12px 16px !important;max-width:none !important;background:radial-gradient(900px 520px at 50% -12%,var(--k-glow,#1a2350),transparent 62%),var(--k-page,#0b1020);}',
      '#gq-fc-belajar.gq-active{animation:none !important;}',
      '#gq-fc-belajar .fcx-bel{min-height:calc(100vh - 24px);min-height:calc(100dvh - 24px);}',
      '#gq-fc-belajar *{animation:none !important;transition:none !important;}',
      '#gq-fc-belajar .fcx-prog i{transition:width .4s ease !important;}',
      '@keyframes fcm-in{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}',
      '@media (max-width:520px){.fcm-hside{width:100%;justify-content:space-between;}.fcm-top .sp{flex:1 1 calc(100% - 64px);}.fcm-top .fcm-btn{flex:1;}}',
      '@media (prefers-reduced-motion:reduce){.fcm-dek,.fcm-k{animation:none !important;}.fcm-drop{transition:none;}}'
    ].join('');
    document.head.appendChild(st3);
  }

  function buatKerangka() {
    var app = $('gq-app'); if (!app) return;
    [[ID_PILIH, '12px 8px 130px'], [ID_DEK, '12px 8px 130px'], [ID_DETAIL, '12px 8px 130px'], [ID_BELAJAR, '8px 4px 8px']].forEach(function (x) {
      if ($(x[0])) return;
      var s = document.createElement('section');
      s.id = x[0]; s.className = 'gq-screen';
      s.style.cssText = 'padding:' + x[1] + ';box-sizing:border-box;max-width:100%;';
      (x[0] === ID_BELAJAR ? document.body : app).appendChild(s); /* layar belajar di luar wadah agar selalu di tengah layar */
    });
  }

  function tampil(id) {
    var bl = $(ID_BELAJAR); if (bl && id !== ID_BELAJAR) bl.classList.remove('gq-active');
    if (typeof window.sembunyikanSemuaLayar === 'function') window.sembunyikanSemuaLayar();
    else document.querySelectorAll('.gq-screen').forEach(function (el) { el.classList.remove('gq-active'); el.style.display = ''; });
    window.asalDariKuis = false;
    var el = $(id); if (el) el.classList.add('gq-active');
    window.scrollTo(0, 0);
  }

  function kepala(ikon, judul, ket) {
    return '<div class=\"fcx-kepala\" style="display:flex;align-items:center;gap:12px;margin:2px 4px 14px;color:#fff;">' +
      '<div style="font-size:34px;background:rgba(255,255,255,0.18);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + ikon + '</div>' +
      '<div style="min-width:0;"><div style="font-size:22px;font-weight:900;line-height:1.1;">' + judul + '</div>' +
      '<div style="font-size:12px;opacity:0.88;margin-top:3px;line-height:1.3;">' + ket + '</div></div></div>';
  }

  /* teks kartu: baris baru + @nama gambar dari Bank Gambar */
  function rich(t) {
    var aman = esc(t || '').replace(/\n/g, '<br>');
    if (aman.indexOf('@') < 0) return aman;
    var peta = {};
    try { peta = (window.Bank && window.Bank.gambarPeta) ? window.Bank.gambarPeta() : {}; } catch (e) {}
    return aman.replace(/@([a-zA-Z0-9_]+)/g, function (mm, n) {
      var k = n.toLowerCase();
      return peta[k] ? '<div style="margin:8px 0;text-align:center;"><img src="' + peta[k] + '" style="max-width:100%;max-height:240px;border-radius:12px;"></div>' : mm;
    });
  }
  function ringkas(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; }

  /* ---------- dialog ---------- */
  function tutupDlg() { var d = $('gq-fc-dlg'); if (d) d.remove(); }
  function dlg(html, tutupLuar) {
    tutupDlg();
    var ov = document.createElement('div');
    ov.id = 'gq-fc-dlg'; ov.className = 'fc-ov gq-tampil-selalu';
    ov.innerHTML = '<div class="fc-sheet">' + html + '</div>';
    if (tutupLuar) ov.addEventListener('click', function (e) { if (e.target === ov) tutupDlg(); });
    document.body.appendChild(ov);
    return ov;
  }
  function judulDlg(t) { return '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:6px;text-align:center;">' + t + '</div>'; }
  function opsiDek(terpilih) {
    return dekUrut().map(function (d) {
      var pad = ''; for (var i = 0; i < kedalaman(d); i++) pad += '\u00A0\u00A0';
      return '<option value="' + d.id + '"' + (d.id === terpilih ? ' selected' : '') + '>' + pad + esc(namaPendek(d)) + '</option>';
    }).join('');
  }
  function chipJenis(tipe) {
    var gaya = function (on) { return on ? 'background:#fbbf24;color:#451a03;' : 'background:#e0e7ff;color:#3730a3;'; };
    return '<div style="display:flex;gap:8px;" id="fc-jenis">' +
      '<button type="button" class="fc-chip" data-t="basic" style="' + gaya(tipe === 'basic') + '">Basic<br><span style="font-weight:600;font-size:11px;">Depan → Belakang</span></button>' +
      '<button type="button" class="fc-chip" data-t="reverse" style="' + gaya(tipe === 'reverse') + '">Basic + Reverse<br><span style="font-weight:600;font-size:11px;">Depan ⇄ Belakang</span></button></div>';
  }
  function pasangChipJenis(ov, ambilTipe, setTipe) {
    var wadah = ov.querySelector('#fc-jenis'); if (!wadah) return;
    wadah.querySelectorAll('[data-t]').forEach(function (b) {
      b.onclick = function () {
        setTipe(b.getAttribute('data-t'));
        wadah.querySelectorAll('[data-t]').forEach(function (x) {
          var on = x.getAttribute('data-t') === ambilTipe();
          x.style.background = on ? '#fbbf24' : '#e0e7ff'; x.style.color = on ? '#451a03' : '#3730a3';
        });
      };
    });
  }

  /* ---------- layar: pilihan Latihan ---------- */

  /* ---------- util tampilan dua tingkat: dek utama dan sub-dek ---------- */
  var PALET = [['#6366f1', '#8b5cf6'], ['#0ea5e9', '#06b6d4'], ['#10b981', '#84cc16'], ['#f59e0b', '#f97316'], ['#ec4899', '#f43f5e'], ['#14b8a6', '#3b82f6']];
  var IKON = ['📘', '📗', '📙', '📕', '📒', '📓'];
  function gaya(i) { var p = PALET[i % PALET.length]; return '--g1:' + p[0] + ';--g2:' + p[1] + ';'; }
  function utama() { return dek.filter(function (d) { return d.nama.indexOf('::') < 0; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); }); }
  function anak(d) {
    var pre = d.nama + '::', n = d.nama.split('::').length + 1;
    return dek.filter(function (x) { return x.nama.indexOf(pre) === 0 && x.nama.split('::').length === n; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); });
  }
  function teratas(d) { var t = d.nama.split('::')[0]; for (var i = 0; i < dek.length; i++) if (dek[i].nama === t) return dek[i]; return d; }
  function indeksUtama(d) { var u = utama(); for (var i = 0; i < u.length; i++) if (u[i].id === d.id) return i; return 0; }
  function lebarLayar() { return window.innerWidth >= 760; }
  function angkaMini(c) {
    var k = function (n, w) { return '<span class="' + (n > 0 ? '' : 'nol') + '" style="--nc:' + w + ';">' + n + '</span>'; };
    return '<div class="fcm-num">' + k(c.baru, '#3b82f6') + k(c.belajar, '#ef4444') + k(c.ulang, '#22c55e') + '</div>';
  }
  function siapBelajar(c) { return c.baru + c.belajar + c.ulang > 0; }
  function penguasaan(d) {
    var set = himpunan(d), m = petaCat(), t = 0, ok = 0;
    kartu.forEach(function (k) { var c = m[k.nid]; if (c && set[c.dek]) { t++; if (k.s === 2) ok++; } });
    return t ? Math.round(ok * 100 / t) : 0;
  }
  var CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  function subBaris(d) {
    var c = hitung(d), n = anak(d).length;
    return '<div class="fcm-sub" onclick="Flashcard.bukaDetail(\'' + d.id + '\')"><i class="dot"></i>' +
      '<div class="nm">' + esc(namaPendek(d)) + '<small>' + jumlahKartu(d) + ' kartu' + (n ? ' • ' + n + ' sub' : '') + '</small></div>' +
      angkaMini(c) +
      (siapBelajar(c) ? '<button type="button" class="fcm-play" aria-label="Belajar" onclick="event.stopPropagation();Flashcard.belajar(\'' + d.id + '\')">▶</button>' : '<i class="fcm-play kosong"></i>') + '</div>';
  }

  function totalJatuhTempo() {
    var t = 0;
    dek.forEach(function (d) { if (d.nama.indexOf('::') < 0) { var c = hitung(d); t += c.baru + c.belajar + c.ulang; } });
    return t;
  }
  function renderPilih() {
    var el = $(ID_PILIH); if (!el) return;
    var n = totalJatuhTempo();
    var ket = !dek.length ? 'Belum ada dek. Buat dek pertamamu!' : (n > 0 ? '<b>' + n + ' kartu</b> menunggu untuk dipelajari' : 'Semua kartu hari ini sudah selesai 🎉');
    el.innerHTML =
      kepala('🎮', 'Latihan', 'Pilih cara belajarmu hari ini') +
      '<div onclick="bukaStatistikSemuaSiswa()" style="cursor:pointer;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;border-radius:16px;padding:13px 15px;margin-bottom:14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 18px rgba(15,23,42,0.22);">' +
        '<div style="font-size:26px;">📊</div><div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:900;">Statistik Siswa & Leaderboard</div><div style="font-size:11px;opacity:.9;line-height:1.35;">Lihat riwayat semua siswa yang pernah mengerjakan kuis di perangkat ini.</div></div><div style="font-size:20px;">›</div></div>' +
      '<div onclick="Flashcard.keKuis()" style="cursor:pointer;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;border-radius:22px;padding:18px;margin-bottom:14px;box-shadow:0 10px 24px rgba(15,23,42,0.35);position:relative;overflow:hidden;">' +
        '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:0.16;">🎯</div>' +
        '<div style="font-size:30px;">🎯</div>' +
        '<div style="font-size:20px;font-weight:900;margin:4px 0 4px;">Latihan Kuis</div>' +
        '<div style="font-size:13px;opacity:0.92;line-height:1.45;">Pilih paket soal, jawab sebelum waktu habis, kumpulkan skor dan penghargaan.</div>' +
        '<div style="display:inline-block;background:#fff;color:#4338ca;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Mulai Kuis ▶</div></div>' +
      '<div onclick="Flashcard.keFlashcard()" style="cursor:pointer;background:linear-gradient(135deg,#0d9488,#059669);color:#fff;border-radius:22px;padding:18px;margin-bottom:14px;box-shadow:0 10px 24px rgba(15,23,42,0.35);position:relative;overflow:hidden;">' +
        '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:0.16;">🃏</div>' +
        '<div style="font-size:30px;">🃏</div>' +
        '<div style="font-size:20px;font-weight:900;margin:4px 0 4px;">Flashcard</div>' +
        '<div style="font-size:13px;opacity:0.92;line-height:1.45;">Hafalkan materi dengan kartu depan–belakang. Kartu yang sulit akan muncul lebih sering (pengulangan berjarak seperti Anki).</div>' +
        '<div style="font-size:12.5px;font-weight:800;margin-top:10px;">' + ket + '</div>' +
        '<div style="display:inline-block;background:#fff;color:#047857;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:10px;">Buka Flashcard ▶</div></div>';
  }

  /* ---------- layar: daftar dek flashcard ---------- */
  function renderDek() {
    var el = $(ID_DEK); if (!el) return;
    var u = utama(), tot = totalJatuhTempo();
    var grid = u.map(function (d, i) {
      var c = hitung(d), subs = anak(d), buka = !!ui.buka[d.id], id = '\'' + d.id + '\'';
      return '<div class="fcm-dek' + (buka ? ' buka' : '') + '" data-dek="' + d.id + '" style="' + gaya(i) + 'order:' + i + ';">' +
        '<div class="fcm-row" onclick="Flashcard.bukaDetail(' + id + ')">' +
          '<div class="fcm-ico">' + IKON[i % IKON.length] + '</div>' +
          '<div class="fcm-info"><div class="fcm-nm">' + esc(d.nama) + '</div>' +
            '<div class="fcm-kt">' + jumlahKartu(d) + ' kartu' + (subs.length ? ' • ' + subs.length + ' sub-dek' : '') + '</div></div>' +
          angkaMini(c) +
          '<button type="button" class="fcm-ic" aria-label="Menu dek" onclick="event.stopPropagation();Flashcard.menu(' + id + ')">⋮</button>' +
          '<button type="button" class="fcm-ic fcm-chev" aria-label="Sub-dek" onclick="event.stopPropagation();Flashcard.pilihDek(' + id + ')">' + CHEV + '</button></div>' +
        '<div class="fcm-drop"><div><div class="fcm-subs">' +
          (subs.length ? subs.map(subBaris).join('') : '<div class="fcm-kt fcm-subnol">Belum ada sub-dek — pecah dek ini per bab.</div>') +
          '<div class="fcm-dfoot"><button type="button" class="fcm-btn sm" onclick="Flashcard.subdek(' + id + ')">➕ Sub-dek</button>' +
            (siapBelajar(c) ? '<button type="button" class="fcm-btn sm go" onclick="Flashcard.belajar(' + id + ')">▶ Belajar semua</button>' : '') + '</div>' +
        '</div></div></div></div>';
    });
    grid = '<div class="fcm-kol">' + grid.filter(function (x, i) { return i % 2 === 0; }).join('') + '</div>' +
      '<div class="fcm-kol">' + grid.filter(function (x, i) { return i % 2 === 1; }).join('') + '</div>';

    el.innerHTML =
      '<button type="button" class="top-nav-home" onclick="bukaPilihanLatihan()">← Pilihan Latihan</button>' +
      '<div class="fcm-top"><div class="fcm-logo">🃏</div>' +
        '<div class="sp"><h2>Flashcard</h2><p>' + (!u.length ? 'Buat dek pertamamu' : tot ? '<b>' + tot + ' kartu</b> menunggu hari ini' : 'Semua beres hari ini 🎉') + '</p></div>' +
        '<button type="button" class="fcm-btn" onclick="Flashcard.impor()">📥 Impor</button>' +
        '<button type="button" class="fcm-btn pri" onclick="Flashcard.dekBaru()">➕ Dek Baru</button></div>' +
      (u.length
        ? '<div class="fcm-grid">' + grid + '</div><div class="fcm-legend"><i style="--nc:#3b82f6"></i>baru <i style="--nc:#ef4444"></i>dipelajari <i style="--nc:#22c55e"></i>diulang</div>'
        : '<div class="fcx-kosong">Belum ada dek flashcard.<br>Tekan <b>➕ Dek Baru</b>, lalu tambahkan kartu depan–belakang.</div>');
  }

  /* ---------- layar: detail dek ---------- */
  function statusKartu(k) {
    if (k.s === 0) return 'Baru';
    if (k.s === 1) return 'Belajar';
    if (k.s === 3) return 'Belajar ulang';
    return 'Ulang • ' + fmtHari(k.ivl || 1);
  }
  function daftarHtml(d) {
    var set = himpunan(d), q = norm(ui.cari);
    var perCat = {};
    kartu.forEach(function (k) { (perCat[k.nid] = perCat[k.nid] || []).push(k); });
    var daftar = cat.filter(function (n) { return set[n.dek] && (!q || norm(n.d + ' ' + n.b).indexOf(q) >= 0); }).sort(function (a, b) { return b.tgl - a.tgl; });
    var item = daftar.slice(0, ui.tampil).map(function (n) {
      var ks = (perCat[n.id] || []).slice().sort(function (a, b) { return a.ord - b.ord; });
      var st = ks.map(function (k) { return (n.tipe === 'reverse' ? (k.ord === 0 ? '→ ' : '← ') : '') + statusKartu(k); }).join(' • ');
      var d2 = dekById(n.dek), s0 = ks.length ? ks[0].s : 0;
      return '<div class="fc-card fcm-k" style="--sc:' + (s0 === 0 ? '#3b82f6' : s0 === 2 ? '#22c55e' : '#ef4444') + ';">' +
        '<div class="q">' + esc(ringkas(n.d, 120)) + '</div>' +
        '<div class="a">' + esc(ringkas(n.b, 120)) + '</div>' +
        '<div class="ft"><span class="fcm-tag">' + (n.tipe === 'reverse' ? '⇄' : 'Basic') + '</span>' +
          '<span class="st">' + esc(st) + (d2 && d2.id !== d.id ? ' • ' + esc(namaPendek(d2)) : '') + '</span>' +
          '<span class="ops"><button type="button" aria-label="Edit" onclick="Flashcard.edit(\'' + n.id + '\')">✏️</button>' +
          '<button type="button" class="del" aria-label="Hapus" onclick="Flashcard.hapus(\'' + n.id + '\')">🗑️</button></span></div></div>';
    }).join('');
    var html = daftar.length
      ? item + (daftar.length > ui.tampil ? '<button type="button" class="fcm-btn fcm-lebih" onclick="Flashcard.lebih()">Tampilkan ' + (daftar.length - ui.tampil) + ' kartu lagi</button>' : '')
      : '<div class="fcx-kosong fcm-lebih">' + (q ? 'Tidak ada kartu yang cocok.' : 'Belum ada kartu. Tekan <b>➕ Kartu</b> untuk mulai.') + '</div>';
    return { html: html, info: daftar.length + ' kartu ditampilkan' };
  }
  function isiDaftarSaja() {
    var d = dekById(ui.dekId); if (!d) return;
    var box = $('fc-daftar'), info = $('fc-info-daftar'); if (!box) return;
    var h = daftarHtml(d);
    box.innerHTML = h.html;
    if (info) info.textContent = h.info;
  }
  function renderDetail() {
    var el = $(ID_DETAIL); if (!el) return;
    var d = dekById(ui.dekId);
    if (!d) { Flashcard.keFlashcard(); return; }
    var c = hitung(d), subs = anak(d), top = teratas(d), idx = indeksUtama(top), h = daftarHtml(d), p = penguasaan(d);
    var jalur = d.nama.split('::'); jalur.pop();
    var st = function (n, w, nm) { return '<span class="fcm-st" style="--tc:' + w + ';"><b>' + n + '</b>' + nm + '</span>'; };
    el.innerHTML =
      '<button type="button" class="top-nav-home" onclick="Flashcard.keDek()">← Semua Dek</button>' +
      '<div class="fcm-hero" style="' + gaya(idx) + '">' +
        '<div class="fcm-hrow"><div class="fcm-ico">' + IKON[idx % IKON.length] + '</div>' +
          '<div class="fcm-info">' + (jalur.length ? '<div class="fcm-crumb">' + esc(jalur.join(' › ')) + ' ›</div>' : '') +
            '<div class="fcm-ttl">' + esc(namaPendek(d)) + '</div>' +
            '<div class="fcm-kt">' + jumlahKartu(d) + ' kartu' + (subs.length ? ' • ' + subs.length + ' sub-dek' : '') + '</div></div>' +
          '<div class="fcm-hside"><div class="fcm-stat">' + st(c.baru, '#3b82f6', 'baru') + st(c.belajar, '#ef4444', 'belajar') + st(c.ulang, '#22c55e', 'ulang') + '</div>' +
            (siapBelajar(c) ? '<button type="button" class="fcm-btn go" onclick="Flashcard.belajar(\'' + d.id + '\')">▶ Belajar</button>'
              : '<span class="fcm-done">' + (jumlahKartu(d) ? '🎉 Beres' : 'Kosong') + '</span>') + '</div></div>' +
        '<div class="fcm-prog"><div class="bar"><i style="width:' + p + '%"></i></div><span>Dikuasai <b>' + p + '%</b></span></div>' +
        '<div class="fcm-acts">' +
          '<button type="button" class="fcm-btn sm pri" onclick="Flashcard.kartuBaru()">➕ Kartu</button>' +
          '<button type="button" class="fcm-btn sm" onclick="Flashcard.banyak()">📝 Banyak</button>' +
          '<button type="button" class="fcm-btn sm" onclick="Flashcard.subdek(\'' + d.id + '\')">📂 Sub-dek</button>' +
          '<button type="button" class="fcm-btn sm" onclick="Flashcard.opsi()">⚙️ Opsi</button>' +
          '<button type="button" class="fcm-ic" aria-label="Menu dek" onclick="Flashcard.menu(\'' + d.id + '\')">⋮</button></div>' +
        (subs.length ? '<div class="fcm-chips">' + subs.map(function (x) {
          var cx = hitung(x), n = cx.baru + cx.belajar + cx.ulang;
          return '<button type="button" class="fcm-chip" onclick="Flashcard.bukaDetail(\'' + x.id + '\')">📂 ' + esc(namaPendek(x)) + (n ? '<b>' + n + '</b>' : '') + '</button>';
        }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="fcm-cari"><input type="search" class="fc-in fcx-cari" placeholder="🔍 Cari kartu..." value="' + esc(ui.cari) + '" oninput="Flashcard.cari(this.value)">' +
        '<span id="fc-info-daftar" class="fcm-kt">' + h.info + '</span></div>' +
      '<div id="fc-daftar">' + h.html + '</div>';
  }

  /* ---------- dialog: dek ---------- */
  function namaDekValid(nama, kecualiId) {
    nama = String(nama || '').replace(/\s*::\s*/g, '::').replace(/\s+/g, ' ').trim();
    if (!nama) return { err: 'Nama dek tidak boleh kosong.' };
    if (nama.charAt(0) === ':' || nama.charAt(nama.length - 1) === ':' || nama.indexOf(':::') >= 0 || nama.indexOf('::::') >= 0) return { err: 'Tanda :: hanya untuk memisahkan dek dan sub-dek (contoh: IPAS::Bab 1).' };
    var bagian = nama.split('::');
    for (var i = 0; i < bagian.length; i++) if (!bagian[i].trim()) return { err: 'Nama sub-dek tidak boleh kosong.' };
    for (var j = 0; j < dek.length; j++) if (dek[j].id !== kecualiId && dek[j].nama.toLowerCase() === nama.toLowerCase()) return { err: 'Dek dengan nama itu sudah ada.' };
    return { nama: nama };
  }
  function dialogDekBaru() {
    var ov = dlg(
      judulDlg('➕ Dek Baru') +
      '<label class="fc-lbl">Nama dek</label>' +
      '<input id="fc-nama" class="fc-in" type="text" maxlength="60" autocomplete="off" placeholder="Contoh: IPAS Kelas 5">' +
      '<div style="font-size:11.5px;color:#64748b;margin:6px 2px 0;line-height:1.5;">Mau membuat sub-dek? Pisahkan dengan <b>::</b><br>Contoh: <i>IPAS Kelas 5::Ekosistem</i></div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Buat Dek</button></div>', true);
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      var v = namaDekValid(ov.querySelector('#fc-nama').value, null);
      if (v.err) { alert(v.err); return; }
      pastikanDek(v.nama);
      simpanDek(); tutupDlg(); renderDek();
    };
  }

  function dialogOpsi(idDek) {
    var d = dekById(typeof idDek === 'string' ? idDek : ui.dekId); if (!d) return;
    var ov = dlg(
      judulDlg('⚙️ Opsi Dek') +
      '<label class="fc-lbl">Nama dek</label>' +
      '<input id="fc-nama" class="fc-in" type="text" maxlength="60" autocomplete="off" value="' + esc(d.nama) + '">' +
      '<div style="font-size:11px;color:#64748b;margin:4px 2px 0;">Pakai :: untuk sub-dek. Mengganti nama dek ikut mengganti nama sub-dek di dalamnya.</div>' +
      '<div style="display:flex;gap:8px;">' +
        '<div style="flex:1;"><label class="fc-lbl">Kartu baru / hari</label><input id="fc-baru" class="fc-in" type="number" inputmode="numeric" min="0" max="999" value="' + batas(d, 'baru', 20) + '"></div>' +
        '<div style="flex:1;"><label class="fc-lbl">Ulangan / hari</label><input id="fc-ulang" class="fc-in" type="number" inputmode="numeric" min="0" max="9999" value="' + batas(d, 'ulang', 200) + '"></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Simpan</button></div>' +
      '<button type="button" class="fc-big" style="background:#fef3c7;color:#92400e;margin:12px 0 8px;" data-k="reset">♻️ Setel Ulang Kemajuan</button>' +
      '<button type="button" class="fc-big" style="background:#fee2e2;color:#b91c1c;margin:0;" data-k="hapus">🗑️ Hapus Dek</button>', true);
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      var v = namaDekValid(ov.querySelector('#fc-nama').value, d.id);
      if (v.err) { alert(v.err); return; }
      var lama = d.nama, baruNama = v.nama;
      if (baruNama.toLowerCase().indexOf((lama + '::').toLowerCase()) === 0) { alert('Dek tidak bisa dipindahkan ke dalam sub-dek miliknya sendiri.'); return; }
      if (baruNama !== lama) {
        var pre = lama + '::';
        dek.forEach(function (x) { if (x.id === d.id) x.nama = baruNama; else if (x.nama.indexOf(pre) === 0) x.nama = baruNama + '::' + x.nama.slice(pre.length); });
      }
      var b = parseInt(ov.querySelector('#fc-baru').value, 10), u = parseInt(ov.querySelector('#fc-ulang').value, 10);
      d.baru = isNaN(b) || b < 0 ? 20 : Math.min(b, 999);
      d.ulang = isNaN(u) || u < 0 ? 200 : Math.min(u, 9999);
      simpanDek(); tutupDlg(); segarkanLayar();
    };
    ov.querySelector('[data-k=reset]').onclick = function () {
      tutupDlg();
      gqKonfirmasi('♻️', 'Setel Ulang Kemajuan?', 'Semua kartu di dek <b>' + esc(namaPendek(d)) + '</b> (termasuk sub-dek) kembali menjadi kartu baru. Isi kartu tidak berubah.', 'Setel Ulang', function () {
        var set = himpunan(d), m = petaCat();
        kartu.forEach(function (k) {
          var n = m[k.nid];
          if (n && set[n.dek]) { k.s = 0; k.st = 0; k.due = ordBaru(); k.ivl = 0; k.ease = EASE_AWAL; k.reps = 0; k.lapses = 0; }
        });
        Object.keys(set).forEach(function (id) { delete harian.baru[id]; delete harian.ulang[id]; });
        simpanKartu(); simpanHarian(); segarkanLayar();
      });
    };
    ov.querySelector('[data-k=hapus]').onclick = function () { tutupDlg(); hapusDek(d); };
  }

  function hapusDek(d) {
    var snap = { dek: JSON.stringify(dek), cat: JSON.stringify(cat), kartu: JSON.stringify(kartu), harian: JSON.stringify(harian) };
    gqHapusAman({
      judul: 'Hapus Dek?', pesan: 'Dek <b>' + esc(namaPendek(d)) + '</b>, sub-dek, dan semua kartu di dalamnya akan dihapus.', sukses: 'Dek dihapus.',
      aksi: function () {
        var set = himpunan(d);
        dek = dek.filter(function (x) { return !set[x.id]; });
        var hapusCat = {};
        cat = cat.filter(function (n) { if (set[n.dek]) { hapusCat[n.id] = 1; return false; } return true; });
        kartu = kartu.filter(function (k) { return !hapusCat[k.nid]; });
        Object.keys(set).forEach(function (id) { delete harian.baru[id]; delete harian.ulang[id]; });
        simpanDek(); simpanCat(); simpanKartu(); simpanHarian();
        ui.dekId = null; Flashcard.keFlashcard();
      },
      pulihkan: function () {
        dek = JSON.parse(snap.dek); cat = JSON.parse(snap.cat); kartu = JSON.parse(snap.kartu); harian = JSON.parse(snap.harian);
        simpanDek(); simpanCat(); simpanKartu(); simpanHarian();
        if ($(ID_DEK) && $(ID_DEK).classList.contains('gq-active')) renderDek();
      }
    });
  }

  /* ---------- dialog: kartu ---------- */
  function sisipGambar(ov) {
    if (!window.Bank || !window.Bank.pilihGambar) { alert('Bank Gambar belum tersedia.'); return; }
    var terakhir = ov._fokus || ov.querySelector('#fc-d');
    var mulaiPos = terakhir.selectionStart, akhirPos = terakhir.selectionEnd, nilai = terakhir.value;
    window.Bank.pilihGambar(function (g) {
      /* Bank menutup dialog bank saja; dialog flashcard tetap terbuka */
      var teks = '@' + g.nama;
      if (mulaiPos == null) { terakhir.value = nilai + (nilai && !/\s$/.test(nilai) ? ' ' : '') + teks; }
      else { terakhir.value = nilai.slice(0, mulaiPos) + teks + nilai.slice(akhirPos); }
    });
  }
  function dialogKartu(idCat, sesudah) {
    if (!dek.length) { alert('Buat dek dulu, baru tambah kartu.'); dialogDekBaru(); return; }
    var lama = idCat ? catById(idCat) : null;
    var tipe = lama ? lama.tipe : 'basic';
    var dekAwal = lama ? lama.dek : (ui.dekId && dekById(ui.dekId) ? ui.dekId : dekUrut()[0].id);
    var ov = dlg(
      judulDlg(lama ? '✏️ Ubah Kartu' : '➕ Tambah Kartu') +
      (lama
        ? '<div style="background:#eef2ff;border-radius:12px;padding:8px 12px;font-size:12px;color:#3730a3;margin-bottom:4px;">Jenis: <b>' + (lama.tipe === 'reverse' ? 'Basic + Reverse (dua arah)' : 'Basic (depan → belakang)') + '</b></div>'
        : '<label class="fc-lbl">Jenis kartu</label>' + chipJenis(tipe)) +
      '<label class="fc-lbl">Dek</label><select id="fc-dek" class="fc-in">' + opsiDek(dekAwal) + '</select>' +
      '<label class="fc-lbl">Depan (pertanyaan)</label><textarea id="fc-d" class="fc-in" rows="3" placeholder="Contoh: Hewan pemakan tumbuhan disebut..."></textarea>' +
      '<label class="fc-lbl">Belakang (jawaban)</label><textarea id="fc-b" class="fc-in" rows="3" placeholder="Contoh: Herbivora"></textarea>' +
      '<button type="button" data-k="gbr" style="width:100%;min-height:44px;margin-top:8px;border:none;border-radius:12px;background:#fce7f3;color:#9d174d;font-weight:800;font-size:13px;">🖼️ Sisipkan gambar dari Bank Gambar</button>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 2px 0;line-height:1.4;">Tulis <b>@nama</b> untuk memunculkan gambar di kartu.</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        (lama ? '' : '<button type="button" class="fc-big" style="flex:1;background:#fef3c7;color:#92400e;margin:0;font-size:13px;" data-k="lagi">Simpan & Lagi</button>') +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Simpan</button></div>', false);
    var d = ov.querySelector('#fc-d'), b = ov.querySelector('#fc-b');
    if (lama) { d.value = lama.d; b.value = lama.b; }
    ov._fokus = d;
    d.onfocus = function () { ov._fokus = d; }; b.onfocus = function () { ov._fokus = b; };
    pasangChipJenis(ov, function () { return tipe; }, function (t) { tipe = t; });
    ov.querySelector('[data-k=gbr]').onclick = function () { sisipGambar(ov); };
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    function simpan(lagi) {
      var depan = d.value.trim(), belakang = b.value.trim(), dekId = ov.querySelector('#fc-dek').value;
      if (!depan || !belakang) { alert('Isi sisi depan dan belakang kartu.'); return; }
      var kembar = cat.some(function (n) { return n.dek === dekId && (!lama || n.id !== lama.id) && norm(n.d) === norm(depan); });
      if (kembar) { alert('Kartu dengan sisi depan yang sama sudah ada di dek ini.'); return; }
      if (lama) { lama.d = depan; lama.b = belakang; lama.dek = dekId; simpanCat(); tutupDlg(); if (sesudah) sesudah(); return; }
      var n = { id: idBaru('n'), dek: dekId, tipe: tipe, d: depan, b: belakang, tgl: Date.now() };
      cat.push(n);
      kartu.push(buatKartu(n.id, 0));
      if (tipe === 'reverse') kartu.push(buatKartu(n.id, 1));
      simpanCat(); simpanKartu();
      if (lagi) { d.value = ''; b.value = ''; d.focus(); if (sesudah) sesudah(); return; }
      tutupDlg(); if (sesudah) sesudah();
    }
    ov.querySelector('[data-k=ok]').onclick = function () { simpan(false); };
    var lagiBtn = ov.querySelector('[data-k=lagi]'); if (lagiBtn) lagiBtn.onclick = function () { simpan(true); };
  }

  function dialogBanyak() {
    if (!dek.length) { alert('Buat dek dulu, baru tambah kartu.'); dialogDekBaru(); return; }
    var tipe = 'basic', dekAwal = ui.dekId && dekById(ui.dekId) ? ui.dekId : dekUrut()[0].id;
    var teksAwal = '', draftLama = null;
    try { draftLama = JSON.parse(localStorage.getItem(K_DRAFT_BANYAK) || 'null'); } catch (e) { draftLama = null; }
    if (draftLama && dekById(draftLama.dekId)) {
      if (confirm('Ada draft penambahan banyak flashcard yang tersimpan. Pulihkan?')) {
        dekAwal = draftLama.dekId;
        tipe = draftLama.tipe === 'reverse' ? 'reverse' : 'basic';
        teksAwal = String(draftLama.teks || '');
      }
    }
    var ov = dlg(
      judulDlg('📝 Tambah Banyak Kartu') +
      '<div id="fc-banyak-draft-status" style="background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:10px;padding:8px 10px;font-size:11px;margin-bottom:8px;">💾 Draft otomatis tersimpan di perangkat ini.</div>' +
      '<label class="fc-lbl">Jenis kartu</label>' + chipJenis(tipe) +
      '<label class="fc-lbl">Dek</label><select id="fc-dek" class="fc-in">' + opsiDek(dekAwal) + '</select>' +
      '<div style="background:#eef2ff;border-radius:12px;padding:10px;font-size:12px;color:#3730a3;line-height:1.5;margin-top:10px;">Satu baris = satu kartu.<br>Format: <b>Depan | Belakang</b><br><i style="color:#64748b;">Ibu kota Sumatera Barat | Padang</i></div>' +
      '<textarea id="fc-teks" class="fc-in" rows="8" style="margin-top:8px;" placeholder="Depan | Belakang">' + esc(teksAwal) + '</textarea>' +
      '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:#fef3c7;color:#92400e;margin:0;" data-k="draft">💾 Simpan Draft</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Tambahkan</button></div>', false);
    var ta = ov.querySelector('#fc-teks'), pilihDek = ov.querySelector('#fc-dek');
    function simpanDraftBanyak() {
      try {
        var d = { dekId: pilihDek.value, tipe: tipe, teks: ta.value, updatedAt: Date.now() };
        localStorage.setItem(K_DRAFT_BANYAK, JSON.stringify(d));
        var info = ov.querySelector('#fc-banyak-draft-status');
        if (info) info.textContent = '💾 Draft tersimpan otomatis • ' + new Date(d.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } catch (e) {
        var infoGagal = ov.querySelector('#fc-banyak-draft-status');
        if (infoGagal) infoGagal.textContent = '⚠️ Draft tidak dapat disimpan. Ruang penyimpanan mungkin penuh.';
      }
    }
    ta.addEventListener('input', simpanDraftBanyak);
    pilihDek.addEventListener('change', simpanDraftBanyak);
    pasangChipJenis(ov, function () { return tipe; }, function (t) { tipe = t; simpanDraftBanyak(); });
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=draft]').onclick = function () { simpanDraftBanyak(); alert('Draft penambahan flashcard tersimpan di perangkat ini.'); };
    ov.querySelector('[data-k=ok]').onclick = function () {
      var dekId = pilihDek.value;
      var baris = ta.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s && s.charAt(0) !== '#'; });
      if (!baris.length) { alert('Tulis dulu kartunya.'); return; }
      var salah = [], baru = 0, lewat = 0, sudah = {};
      cat.forEach(function (n) { if (n.dek === dekId) sudah[norm(n.d)] = 1; });
      baris.forEach(function (s, i) {
        var p = s.indexOf('|');
        var depan = p < 0 ? '' : s.slice(0, p).trim().replace(/\\n/g, '\n'), belakang = p < 0 ? '' : s.slice(p + 1).trim().replace(/\\n/g, '\n');
        if (!depan || !belakang) { salah.push('Baris ' + (i + 1)); return; }
        if (sudah[norm(depan)]) { lewat++; return; }
        sudah[norm(depan)] = 1;
        var n = { id: idBaru('n'), dek: dekId, tipe: tipe, d: depan, b: belakang, tgl: Date.now() + baru };
        cat.push(n); kartu.push(buatKartu(n.id, 0)); if (tipe === 'reverse') kartu.push(buatKartu(n.id, 1));
        baru++;
      });
      if (baru) { simpanCat(); simpanKartu(); }
      if (salah.length && !baru) { alert('Format belum sesuai. Pisahkan depan dan belakang dengan tanda |\n\nBaris bermasalah: ' + salah.slice(0, 6).join(', ')); simpanDraftBanyak(); return; }
      if (!salah.length) { try { localStorage.removeItem(K_DRAFT_BANYAK); } catch (e) {} }
      tutupDlg(); renderDetail();
      alert(baru + ' kartu ditambahkan' + (lewat ? ', ' + lewat + ' dilewati karena sudah ada' : '') + (salah.length ? ', ' + salah.length + ' baris dilewati karena formatnya salah (' + salah.slice(0, 5).join(', ') + ')' : '') + '.');
    };
    if (teksAwal) simpanDraftBanyak();
  }

  function hapusCatatan(id) {
    var n = catById(id); if (!n) return;
    var snapC = JSON.stringify(cat), snapK = JSON.stringify(kartu);
    gqHapusAman({
      judul: 'Hapus Kartu?', pesan: 'Kartu ini dan kemajuan belajarnya akan dihapus.', sukses: 'Kartu dihapus.',
      aksi: function () {
        cat = cat.filter(function (x) { return x.id !== id; });
        kartu = kartu.filter(function (k) { return k.nid !== id; });
        simpanCat(); simpanKartu(); renderDetail();
      },
      pulihkan: function () { cat = JSON.parse(snapC); kartu = JSON.parse(snapK); simpanCat(); simpanKartu(); if ($(ID_DETAIL).classList.contains('gq-active')) renderDetail(); }
    });
  }

  /* =====================================================================
     MENU TITIK TIGA PER DEK: statistik, sub-dek, pindah, ekspor, impor, hapus
     ===================================================================== */
  function segarkanLayar() {
    var a = $(ID_DETAIL), b = $(ID_DEK);
    if (a && a.classList.contains('gq-active')) renderDetail();
    else if (b && b.classList.contains('gq-active')) renderDek();
  }
  /* buat dek (dan semua induknya) bila belum ada; mengembalikan dek paling dalam */
  function pastikanDek(nama) {
    var bagian = nama.split('::'), jalur = '', akhir = null;
    bagian.forEach(function (b, i) {
      jalur = i === 0 ? b : jalur + '::' + b;
      var ada = null;
      for (var j = 0; j < dek.length; j++) if (dek[j].nama.toLowerCase() === jalur.toLowerCase()) { ada = dek[j]; break; }
      if (!ada) { ada = { id: idBaru('d'), nama: jalur, baru: 20, ulang: 200, tgl: Date.now() }; dek.push(ada); }
      akhir = ada;
    });
    return akhir;
  }
  function jalurDek(d) { return d.nama.split('::').join(' › '); }
  function fmtDurasi(ms) {
    var s = Math.round(ms / 1000);
    if (s < 60) return s + ' dtk';
    if (s < 3600) return Math.floor(s / 60) + ' mnt ' + (s % 60) + ' dtk';
    return Math.floor(s / 3600) + ' jam ' + Math.floor((s % 3600) / 60) + ' mnt';
  }
  function tombolSheet(k, ikon, teks, ket, gaya) {
    return '<button type="button" data-k="' + k + '" style="width:100%;min-height:54px;display:flex;align-items:center;gap:12px;text-align:left;border:none;border-radius:14px;padding:8px 14px;margin-bottom:8px;cursor:pointer;font-family:inherit;' + (gaya || 'background:#f1f5f9;color:#1e1b4b;') + '">' +
      '<span style="font-size:22px;flex:0 0 auto;">' + ikon + '</span>' +
      '<span style="flex:1;min-width:0;"><span style="display:block;font-weight:800;font-size:14px;">' + teks + '</span>' +
      (ket ? '<span style="display:block;font-weight:600;font-size:11.5px;opacity:.75;margin-top:1px;">' + ket + '</span>' : '') + '</span></button>';
  }

  function menuDek(id) {
    var d = dekById(id); if (!d) return;
    var ov = dlg(
      judulDlg('🗂️ ' + esc(namaPendek(d))) +
      '<div style="text-align:center;font-size:11.5px;color:#64748b;margin:-2px 0 12px;word-break:break-word;">' + esc(jalurDek(d)) + ' • ' + jumlahKartu(d) + ' kartu</div>' +
      tombolSheet('stat', '📊', 'Statistik', 'Kartu muda, dewasa, waktu belajar, dan lainnya') +
      tombolSheet('sub', '➕', 'Buat Sub-dek', 'Tidak perlu mengetik tanda ::') +
      tombolSheet('pindah', '📦', 'Pindahkan', 'Ke dalam dek lain atau jadikan dek utama') +
      tombolSheet('ekspor', '📤', 'Ekspor', 'Simpan dek ini beserta sub-dek dan kartunya') +
      tombolSheet('impor', '📥', 'Impor ke dek ini', 'Hasil impor masuk sebagai sub-dek') +
      tombolSheet('opsi', '⚙️', 'Opsi Dek', 'Ganti nama, batas harian, setel ulang kemajuan') +
      tombolSheet('hapus', '🗑️', 'Hapus Dek', 'Sub-dek dan kartunya ikut terhapus, bisa diurungkan', 'background:#fee2e2;color:#b91c1c;') +
      '<button type="button" class="fc-big" style="background:#f1f5f9;color:#475569;margin:4px 0 0;" data-k="tutup">Tutup</button>', true);
    var aksi = {
      stat: function () { dialogStatistik(id); },
      sub: function () { dialogSubdek(id); },
      pindah: function () { dialogPindah(id); },
      ekspor: function () { dialogEkspor(id); },
      impor: function () { dialogImpor(id); },
      opsi: function () { dialogOpsi(id); },
      hapus: function () { tutupDlg(); hapusDek(d); },
      tutup: tutupDlg
    };
    ov.querySelectorAll('[data-k]').forEach(function (b) {
      b.onclick = function () { var f = aksi[b.getAttribute('data-k')]; if (f) f(); };
    });
  }

  /* ---------- sub-dek tanpa mengetik :: ---------- */
  function dialogSubdek(id) {
    var d = dekById(id); if (!d) return;
    var ov = dlg(
      judulDlg('➕ Buat Sub-dek') +
      '<div style="background:#eef2ff;border-radius:12px;padding:8px 12px;font-size:12px;color:#3730a3;line-height:1.45;margin-bottom:4px;word-break:break-word;">Dibuat di dalam: <b>' + esc(jalurDek(d)) + '</b></div>' +
      '<label class="fc-lbl">Nama sub-dek</label>' +
      '<input id="fc-nama" class="fc-in" type="text" maxlength="60" autocomplete="off" placeholder="Contoh: Bab 1">' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Buat Sub-dek</button></div>', false);
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      var nama = ov.querySelector('#fc-nama').value.replace(/\s+/g, ' ').trim();
      if (nama.indexOf(':') >= 0) { alert('Cukup tulis nama sub-dek saja, tanpa tanda titik dua.'); return; }
      var v = namaDekValid(d.nama + '::' + nama, null);
      if (v.err) { alert(v.err); return; }
      pastikanDek(v.nama);
      simpanDek(); tutupDlg(); segarkanLayar();
    };
    setTimeout(function () { var i = ov.querySelector('#fc-nama'); if (i) i.focus(); }, 80);
  }

  /* ---------- pindahkan dek ---------- */
  function dialogPindah(id) {
    var d = dekById(id); if (!d) return;
    var set = himpunan(d);
    var induk = d.nama.indexOf('::') >= 0 ? d.nama.slice(0, d.nama.lastIndexOf('::')) : '';
    var opsi = '<option value="">⬆️ Jadikan dek utama (tingkat atas)</option>' +
      dekUrut().filter(function (x) { return !set[x.id]; }).map(function (x) {
        return '<option value="' + x.id + '"' + (x.nama === induk ? ' selected' : '') + '>' + esc(jalurDek(x)) + '</option>';
      }).join('');
    var ov = dlg(
      judulDlg('📦 Pindahkan Dek') +
      '<div style="background:#eef2ff;border-radius:12px;padding:8px 12px;font-size:12px;color:#3730a3;line-height:1.45;word-break:break-word;">Dek: <b>' + esc(jalurDek(d)) + '</b><br>Sub-dek dan kartunya ikut pindah.</div>' +
      '<label class="fc-lbl">Pindahkan ke dalam</label><select id="fc-tujuan" class="fc-in">' + opsi + '</select>' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Pindahkan</button></div>', false);
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('[data-k=ok]').onclick = function () {
      var tid = ov.querySelector('#fc-tujuan').value, tujuan = tid ? dekById(tid) : null;
      var namaBaru = (tujuan ? tujuan.nama + '::' : '') + namaPendek(d);
      if (namaBaru === d.nama) { tutupDlg(); return; }
      var pre = d.nama + '::', ganti = {};
      subpohon(d).forEach(function (x) { ganti[x.id] = x.id === d.id ? namaBaru : namaBaru + '::' + x.nama.slice(pre.length); });
      for (var i = 0; i < dek.length; i++) {
        if (ganti[dek[i].id]) continue;
        for (var kid in ganti) {
          if (dek[i].nama.toLowerCase() === ganti[kid].toLowerCase()) { alert('Sudah ada dek bernama "' + ganti[kid].split('::').join(' › ') + '" di tujuan itu. Ganti nama salah satunya dulu.'); return; }
        }
      }
      var snap = JSON.stringify(dek);
      dek.forEach(function (x) { if (ganti[x.id]) x.nama = ganti[x.id]; });
      simpanDek(); tutupDlg(); segarkanLayar();
      gqToastUndo('📦 Dek dipindahkan.', function () { dek = JSON.parse(snap); simpanDek(); segarkanLayar(); });
    };
  }

  /* ---------- ekspor ---------- */
  function bangunEkspor(d, kemajuan) {
    var set = himpunan(d), pre = d.nama + '::', akar = namaPendek(d), relById = {}, daftarDek = [];
    dek.forEach(function (x) {
      if (!set[x.id]) return;
      relById[x.id] = x.id === d.id ? akar : akar + '::' + x.nama.slice(pre.length);
      daftarDek.push({ nama: relById[x.id], baru: batas(x, 'baru', 20), ulang: batas(x, 'ulang', 200) });
    });
    var perCat = {};
    if (kemajuan) kartu.forEach(function (k) { (perCat[k.nid] = perCat[k.nid] || []).push(k); });
    var daftarKartu = cat.filter(function (n) { return set[n.dek]; }).sort(function (a, b) { return (a.tgl || 0) - (b.tgl || 0); }).map(function (n) {
      var o = { dek: relById[n.dek], tipe: n.tipe, d: n.d, b: n.b };
      if (kemajuan) o.k = (perCat[n.id] || []).map(function (k) { return { ord: k.ord, s: k.s, st: k.st, due: k.due, ivl: k.ivl, ease: k.ease, reps: k.reps, lapses: k.lapses }; });
      return o;
    });
    return { tipe: 'FLASHCARD_DEK_V1', dibuat: Date.now(), kemajuan: !!kemajuan, dek: daftarDek, kartu: daftarKartu };
  }
  function dialogEkspor(id) {
    var d = dekById(id); if (!d) return;
    var ov = dlg(
      judulDlg('📤 Ekspor Dek') +
      '<div style="background:#eef2ff;border-radius:12px;padding:10px 12px;font-size:12.5px;color:#3730a3;line-height:1.5;word-break:break-word;">Dek <b>' + esc(namaPendek(d)) + '</b><br>' + subpohon(d).length + ' dek (termasuk sub-dek) • ' + jumlahKartu(d) + ' kartu</div>' +
      '<label style="display:flex;align-items:center;gap:10px;min-height:46px;font-size:13px;font-weight:700;color:#334155;margin-top:6px;"><input type="checkbox" id="fc-kem" style="width:20px;height:20px;accent-color:#d97706;"> Sertakan kemajuan belajar</label>' +
      '<div style="font-size:11px;color:#64748b;margin:0 2px 12px;line-height:1.45;">Gambar dari Bank Gambar tidak ikut terekspor, hanya tulisan <b>@nama</b>-nya.</div>' +
      tombolSheet('file', '💾', 'Unduh File', 'Simpan sebagai file .json', 'background:linear-gradient(135deg,#d97706,#b45309);color:#fff;') +
      tombolSheet('kode', '📋', 'Salin Kode Teks', 'Kode FCD-... untuk dikirim lewat chat') +
      '<button type="button" class="fc-big" style="background:#f1f5f9;color:#475569;margin:4px 0 0;" data-k="tutup">Tutup</button>', true);
    function json() { return JSON.stringify(bangunEkspor(d, ov.querySelector('#fc-kem').checked)); }
    ov.querySelector('[data-k=tutup]').onclick = tutupDlg;
    ov.querySelector('[data-k=file]').onclick = function () {
      var isi = json(), nama = 'FLASHCARD_' + (namaPendek(d).replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'dek') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(nama, isi)) { tutupDlg(); return; }
      try {
        var blob = new Blob([isi], { type: 'application/json' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
        tutupDlg();
      } catch (e) { alert('File tidak bisa disimpan. Coba pakai "Salin Kode Teks".'); }
    };
    ov.querySelector('[data-k=kode]').onclick = function () {
      var kode = 'FCD-' + btoa(unescape(encodeURIComponent(json())));
      if (typeof salinTeksHP === 'function' && salinTeksHP(kode)) { alert('✅ Kode dek disalin. Tempel di chat untuk membagikan.'); tutupDlg(); return; }
      try { navigator.clipboard.writeText(kode).then(function () { alert('✅ Kode dek disalin. Tempel di chat untuk membagikan.'); tutupDlg(); }, function () { prompt('Salin kode ini:', kode); }); }
      catch (e) { prompt('Salin kode ini:', kode); }
    };
  }

  /* ---------- impor ---------- */
  function bacaDataImpor(teks) {
    teks = String(teks || '').trim();
    if (!teks) return { err: 'Belum ada data. Pilih file atau tempel kode dulu.' };
    try {
      if (teks.indexOf('FCD-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks);
      if (!o || o.tipe !== 'FLASHCARD_DEK_V1' || !Array.isArray(o.dek) || !Array.isArray(o.kartu)) return { err: 'Ini bukan data dek flashcard yang valid.' };
      return { data: o };
    } catch (e) { return { err: 'Data tidak bisa dibaca. Pastikan kode lengkap dan tidak terpotong.' }; }
  }
  function namaBersih(rel) {
    return String(rel == null ? '' : rel).split('::').map(function (b) { return b.replace(/\s+/g, ' ').trim().slice(0, 60); }).filter(Boolean).join('::');
  }
  function kartuDariImpor(nid, ord, o) {
    var k = buatKartu(nid, ord);
    if (!o) return k;
    var s = parseInt(o.s, 10), due = Number(o.due);
    if ((s === 1 || s === 2 || s === 3) && isFinite(due)) {
      k.s = s; k.st = Math.max(0, parseInt(o.st, 10) || 0); k.due = due;
      k.ivl = Math.max(0, Math.min(IVL_MAKS, parseInt(o.ivl, 10) || 0));
      k.ease = Math.max(EASE_MIN, Math.min(5000, parseInt(o.ease, 10) || EASE_AWAL));
      k.reps = Math.max(0, parseInt(o.reps, 10) || 0); k.lapses = Math.max(0, parseInt(o.lapses, 10) || 0);
    }
    return k;
  }
  function terapkanImpor(data, indukId) {
    var induk = indukId ? dekById(indukId) : null, pre = induk ? induk.nama + '::' : '';
    var hasil = { dek: 0, kartu: 0, lewat: 0 };
    function pastikan(nama, batasBaru, batasUlang) {
      var sebelum = dek.length, d = pastikanDek(nama);
      if (dek.length > sebelum) {
        hasil.dek += dek.length - sebelum;
        if (batasBaru != null && !isNaN(batasBaru)) d.baru = Math.max(0, Math.min(999, parseInt(batasBaru, 10) || 0));
        if (batasUlang != null && !isNaN(batasUlang)) d.ulang = Math.max(0, Math.min(9999, parseInt(batasUlang, 10) || 0));
      }
      return d;
    }
    data.dek.forEach(function (x) { var nm = namaBersih(x && x.nama); if (nm) pastikan(pre + nm, x.baru, x.ulang); });
    data.kartu.forEach(function (x, i) {
      if (!x || typeof x.d !== 'string' || typeof x.b !== 'string' || !x.d.trim() || !x.b.trim()) return;
      var nm = namaBersih(x.dek); if (!nm) return;
      var dk = pastikan(pre + nm), tipe = x.tipe === 'reverse' ? 'reverse' : 'basic';
      var depan = x.d.trim(), belakang = x.b.trim();
      if (cat.some(function (n) { return n.dek === dk.id && norm(n.d) === norm(depan); })) { hasil.lewat++; return; }
      var n = { id: idBaru('n'), dek: dk.id, tipe: tipe, d: depan, b: belakang, tgl: Date.now() + i };
      cat.push(n);
      var sched = data.kemajuan && Array.isArray(x.k) ? x.k : [];
      function cari(ord) { for (var j = 0; j < sched.length; j++) if (sched[j] && sched[j].ord === ord) return sched[j]; return null; }
      kartu.push(kartuDariImpor(n.id, 0, cari(0)));
      if (tipe === 'reverse') kartu.push(kartuDariImpor(n.id, 1, cari(1)));
      hasil.kartu++;
    });
    return hasil;
  }
  function dialogImpor(idInduk) {
    var isiFile = null;
    var opsiInduk = '<option value="">(Tingkat atas / dek utama)</option>' + dekUrut().map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === idInduk ? ' selected' : '') + '>' + esc(jalurDek(x)) + '</option>';
    }).join('');
    var ov = dlg(
      judulDlg('📥 Impor Dek') +
      '<label class="fc-lbl">Impor ke dalam</label><select id="fc-induk" class="fc-in">' + opsiInduk + '</select>' +
      '<label class="fc-lbl">Pilih file hasil ekspor</label>' +
      '<input id="fc-file" type="file" accept=".json,.txt,application/json,text/plain" class="fc-in" style="padding:10px;">' +
      '<div id="fc-file-info" style="font-size:11.5px;color:#15803d;margin:4px 2px;min-height:14px;word-break:break-word;"></div>' +
      '<label class="fc-lbl">Atau tempel kode (FCD-...)</label>' +
      '<textarea id="fc-kode" class="fc-in" rows="3" placeholder="FCD-..."></textarea>' +
      '<div style="font-size:11.5px;color:#64748b;margin:6px 2px 0;line-height:1.5;">Dek bernama sama digabung. Kartu yang sisi depannya sudah ada akan dilewati.</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" class="fc-big" style="flex:1;background:#f1f5f9;color:#475569;margin:0;" data-k="batal">Batal</button>' +
        '<button type="button" class="fc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin:0;" data-k="ok">Impor</button></div>', false);
    ov.querySelector('[data-k=batal]').onclick = tutupDlg;
    ov.querySelector('#fc-file').onchange = function () {
      var f = this.files && this.files[0], info = ov.querySelector('#fc-file-info');
      if (!f) { isiFile = null; info.textContent = ''; return; }
      var r = new FileReader();
      r.onload = function () { isiFile = String(r.result || ''); info.style.color = '#15803d'; info.textContent = '✔ ' + f.name + ' siap diimpor'; };
      r.onerror = function () { isiFile = null; info.style.color = '#b91c1c'; info.textContent = 'File tidak bisa dibaca.'; };
      r.readAsText(f);
    };
    ov.querySelector('[data-k=ok]').onclick = function () {
      var teks = isiFile || ov.querySelector('#fc-kode').value;
      var h = bacaDataImpor(teks);
      if (h.err) { alert(h.err); return; }
      var indukId = ov.querySelector('#fc-induk').value || null;
      var snap = { dek: JSON.stringify(dek), cat: JSON.stringify(cat), kartu: JSON.stringify(kartu) };
      var hasil = terapkanImpor(h.data, indukId);
      if (!hasil.kartu && !hasil.dek) {
        dek = JSON.parse(snap.dek); cat = JSON.parse(snap.cat); kartu = JSON.parse(snap.kartu);
        alert(hasil.lewat ? 'Semua kartu di file ini sudah ada, tidak ada yang ditambahkan.' : 'File ini tidak berisi kartu yang bisa diimpor.');
        return;
      }
      simpanDek(); simpanCat(); simpanKartu();
      tutupDlg(); segarkanLayar();
      gqToastUndo('📥 Impor selesai: ' + hasil.kartu + ' kartu baru' + (hasil.dek ? ', ' + hasil.dek + ' dek baru' : '') + (hasil.lewat ? ', ' + hasil.lewat + ' dilewati' : '') + '.', function () {
        dek = JSON.parse(snap.dek); cat = JSON.parse(snap.cat); kartu = JSON.parse(snap.kartu);
        simpanDek(); simpanCat(); simpanKartu(); segarkanLayar();
      });
    };
  }

  /* ---------- statistik (ringkas, terinspirasi Anki) ---------- */
  function hitungStatistik(d) {
    var set = himpunan(d), m = petaCat(), hi = hariIni();
    var st = { total: 0, baru: 0, belajar: 0, muda: 0, dewasa: 0, dipelajari: 0, besok: 0 };
    kartu.forEach(function (k) {
      var n = m[k.nid]; if (!n || !set[n.dek]) return;
      st.total++;
      if (k.s === 0) { st.baru++; return; }
      st.dipelajari++;
      if (k.s === 2) {
        if ((k.ivl || 0) >= 21) st.dewasa++; else st.muda++;
        if (k.due === hi + 1) st.besok++;
      } else {
        st.belajar++;
        if (hariDari(k.due) === hi + 1) st.besok++;
      }
    });
    var h = { jawab: 0, lupa: 0, dewasa: 0, ms: 0 };
    log.forEach(function (e) {
      if (!e || !set[e.d] || hariDari(e.t) !== hi) return;
      h.jawab++; h.ms += e.ms || 0;
      if (e.r === 1) h.lupa++;
      if (e.s1 === 2 && (e.i0 || 0) < 21 && (e.i1 || 0) >= 21) h.dewasa++;
    });
    return { st: st, hari: h };
  }
  function dialogStatistik(id) {
    var d = dekById(id); if (!d) return;
    var x = hitungStatistik(d), st = x.st, h = x.hari;
    var pct = function (n) { return st.total ? (Math.round(n / st.total * 1000) / 10).toString().replace('.', ',') + '%' : '0%'; };
    var tile = function (angka, label, warna) {
      return '<div style="background:#f8fafc;border-radius:14px;padding:10px 6px;text-align:center;">' +
        '<div style="font-size:22px;font-weight:900;color:' + warna + ';line-height:1.1;">' + angka + '</div>' +
        '<div style="font-size:11px;font-weight:700;color:#64748b;margin-top:3px;line-height:1.3;">' + label + '</div></div>';
    };
    var grid = function (isi) { return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' + isi + '</div>'; };
    var bagian = function (t) { return '<div style="font-size:12.5px;font-weight:900;color:#312e81;margin:14px 2px 6px;">' + t + '</div>'; };
    var jenis = [
      { n: st.baru, nama: 'Baru', warna: '#3b82f6' },
      { n: st.belajar, nama: 'Belajar', warna: '#ef4444' },
      { n: st.muda, nama: 'Muda', warna: '#4ade80' },
      { n: st.dewasa, nama: 'Dewasa', warna: '#15803d' }
    ];
    var bar = st.total
      ? '<div style="display:flex;height:16px;border-radius:8px;overflow:hidden;background:#e2e8f0;">' + jenis.map(function (j) { return j.n ? '<div style="width:' + (j.n / st.total * 100) + '%;background:' + j.warna + ';"></div>' : ''; }).join('') + '</div>' +
        '<div style="margin-top:8px;">' + jenis.map(function (j) {
          return '<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;padding:3px 2px;color:#334155;">' +
            '<span style="width:12px;height:12px;border-radius:4px;background:' + j.warna + ';flex:0 0 auto;"></span>' +
            '<span style="flex:1;font-weight:700;">' + j.nama + '</span><span style="font-weight:800;">' + j.n + '</span>' +
            '<span style="min-width:52px;text-align:right;color:#64748b;">' + pct(j.n) + '</span></div>';
        }).join('') + '</div>'
      : '<div style="font-size:12.5px;color:#64748b;text-align:center;padding:8px;">Dek ini belum memiliki kartu.</div>';
    var rata = h.jawab ? Math.round(h.ms / h.jawab / 100) / 10 : 0;
    var tepat = h.jawab ? Math.round((h.jawab - h.lupa) / h.jawab * 100) : 0;
    var ov = dlg(
      judulDlg('📊 Statistik') +
      '<div style="text-align:center;font-size:12px;color:#64748b;margin:-2px 0 4px;word-break:break-word;">' + esc(jalurDek(d)) + '<br>termasuk sub-dek</div>' +
      bagian('Kartu') +
      grid(
        tile(st.dipelajari, 'Kartu dipelajari<br>(dari ' + st.total + ' kartu)', '#4338ca') +
        tile(st.besok, 'Jatuh tempo besok', '#d97706') +
        tile(st.muda, 'Kartu muda<br>(jeda &lt; 21 hari)', '#16a34a') +
        tile(st.dewasa, 'Kartu dewasa<br>(jeda ≥ 21 hari)', '#15803d')) +
      bagian('Hari ini') +
      grid(
        tile(h.jawab, 'Kartu dipelajari hari ini', '#4338ca') +
        tile(h.lupa, 'Lupa hari ini<br>(menekan Lagi)', '#dc2626') +
        tile(h.dewasa, 'Masuk kartu dewasa hari ini', '#15803d') +
        tile(h.jawab ? fmtDurasi(h.ms) : '0 dtk', 'Waktu belajar hari ini', '#0d9488')) +
      (h.jawab ? '<div style="font-size:11.5px;color:#64748b;text-align:center;margin-top:8px;">Rata-rata ' + String(rata).replace('.', ',') + ' dtk per kartu • Jawaban tidak Lagi: ' + tepat + '%</div>' : '') +
      bagian('Komposisi jenis kartu') + bar +
      '<div style="font-size:10.5px;color:#94a3b8;margin:12px 2px 0;line-height:1.5;">Muda = kartu ulangan dengan jeda kurang dari 21 hari, dewasa = 21 hari atau lebih. Hari baru dimulai pukul 04.00. Waktu dihitung maksimal 60 detik per kartu.</div>' +
      '<button type="button" class="fc-big" style="background:#f1f5f9;color:#475569;margin:12px 0 0;" data-k="tutup">Tutup</button>', true);
    ov.querySelector('[data-k=tutup]').onclick = tutupDlg;
  }

  /* ---------- layar: belajar ---------- */
  function renderBelajar() {
    var el = $(ID_BELAJAR); if (!el || !S) return;
    var d = dekById(S.dekId);
    if (!d) { el.innerHTML = '<button type="button" class="top-nav-home" onclick="Flashcard.keFlashcard()">← Kembali</button><div class="fc-card">Dek tidak ditemukan.</div>'; return; }
    var c = hitung(d);
    var k = S.cur ? kartu[idxKartu(S.cur)] : null, n = k ? catById(k.nid) : null;
    if (k && !n) { selanjutnya(); return; }
    var aktif = k ? (k.s === 0 ? 'b' : (k.s === 2 ? 'u' : 'l')) : '';
    var hit = function (kode, jml, warna, bg) { return '<span class="' + (aktif === kode ? 'aktif' : '') + '" style="color:' + warna + ';background:' + bg + ';">' + jml + '</span>'; };
    var sisa = c.baru + c.belajar + c.ulang, selesai = S.jumlah || 0, persen = (selesai + sisa) ? Math.round(selesai * 100 / (selesai + sisa)) : 100;
    var tengah = '<div class="nm">' + esc(namaPendek(d)) + '</div>' +
      '<div class="fcx-hitung">' + hit('b', c.baru, '#60a5fa', 'rgba(59,130,246,.18)') + hit('l', c.belajar, '#f87171', 'rgba(239,68,68,.18)') + hit('u', c.ulang, '#4ade80', 'rgba(34,197,94,.18)') + '</div>';
    var isi, bawah;
    if (!k) {
      var t = dueBelajarTerdekat(d), mnt = t ? Math.max(1, Math.round((t - Date.now()) / 60000)) : null;
      isi = '<div class="fcx-tengah"><div class="fcx-selesai">' +
        '<div style="font-size:60px;line-height:1;">🎉</div><div style="font-size:22px;font-weight:900;color:#312e81;margin:8px 0 6px;">Hebat! Selesai untuk sekarang</div>' +
        '<div style="font-size:13.5px;color:#64748b;line-height:1.55;">' + (S.jumlah ? 'Kamu sudah menjawab <b>' + S.jumlah + '</b> kartu di sesi ini.<br>' : '') +
        (mnt ? 'Kartu berikutnya muncul sekitar ' + fmtMenit(mnt) + ' lagi.' : 'Tidak ada kartu lagi hari ini. Sampai jumpa besok!') + '</div></div></div>';
      bawah = '<button type="button" class="fcx-tampil" style="background:linear-gradient(120deg,#4f46e5,#7c3aed);box-shadow:0 14px 28px rgba(79,70,229,.4);" onclick="Flashcard.keluarBelajar()">Kembali ke Dek</button>';
    } else {
      var balik = n.tipe === 'reverse' && k.ord === 1;
      var depan = balik ? n.b : n.d, belakang = balik ? n.d : n.b;
      var pita = k.s === 0 ? '#3b82f6' : (k.s === 2 ? '#22c55e' : '#ef4444');
      var nama = k.s === 0 ? 'BARU' : (k.s === 2 ? 'ULANG' : 'BELAJAR');
      isi = '<div class="fcx-tengah">' +
        '<div class="fcx-arah">' + (n.tipe === 'reverse' ? (balik ? '← Belakang → Depan' : '→ Depan → Belakang') : 'Depan → Belakang') + '</div>' +
        '<div class="fcx-kartu" style="--pita:' + pita + ';" data-wm="' + (S.tampilJawab ? '✓' : '?') + '">' +
          '<span class="fcx-label">' + nama + '</span>' +
          '<div class="fcx-depan">' + rich(depan) + '</div>' +
          (S.tampilJawab ? '<div class="fcx-sekat">JAWABAN</div><div class="fcx-belakang">' + rich(belakang) + '</div>' : '') +
        '</div></div>';
      if (!S.tampilJawab) {
        bawah = '<button type="button" class="fcx-tampil" onclick="Flashcard.tampilJawab()">👀 Tampilkan Jawaban</button><div class="fcx-tips">Tekan Spasi atau Enter</div>';
      } else {
        var tmb = function (r, em, nm, warna) {
          return '<button type="button" class="r' + r + '" onclick="Flashcard.nilai(' + r + ')"><span class="w">' + labelTombol(k, r) + '</span><span class="e">' + em + '</span><span class="n">' + nm + '</span></button>';
        };
        bawah = '<div class="fcx-nilai">' + tmb(1, '🔁', 'Lagi', 'linear-gradient(160deg,#ef4444,#b91c1c)') + tmb(2, '😅', 'Sulit', 'linear-gradient(160deg,#f59e0b,#b45309)') + tmb(3, '🙂', 'Baik', 'linear-gradient(160deg,#22c55e,#15803d)') + tmb(4, '🚀', 'Mudah', 'linear-gradient(160deg,#3b82f6,#1d4ed8)') + '</div><div class="fcx-tips">Tombol keyboard 1 • 2 • 3 • 4</div>';
      }
    }
    /* perbarui hanya bagian yang berubah agar layar tidak berkedip */
    if (!el.querySelector('.fcx-bel')) el.innerHTML = '<div class="fcx-bel"><div class="fcx-atas">' +
      '<button type="button" class="fcx-ibtn" aria-label="Keluar" onclick="Flashcard.keluarBelajar()">←</button>' +
      '<div class="tengah" data-p="t"></div><div style="display:flex;gap:6px;">' +
      '<button type="button" class="fcx-ibtn" data-p="u" aria-label="Urungkan" onclick="Flashcard.urungkan()">↩</button>' +
      '<button type="button" class="fcx-ibtn" data-p="e" aria-label="Edit kartu" onclick="Flashcard.editSaatBelajar()">✏️</button></div></div>' +
      '<div class="fcx-prog"><i></i></div><div data-p="i" class="fcx-tengah"></div><div data-p="b" class="fcx-bawah"></div></div>';
    el.querySelector('[data-p="u"]').style.opacity = undo ? '' : '.35';
    el.querySelector('[data-p="e"]').style.visibility = k ? '' : 'hidden';
    el.querySelector('.fcx-prog i').style.width = persen + '%';
    [['t', tengah], ['i', isi.replace(/^<div class="fcx-tengah">|<\/div>$/g, '')], ['b', bawah]].forEach(function (x) {
      var box = el.querySelector('[data-p="' + x[0] + '"]');
      if (box._h !== x[1]) { box.innerHTML = x[1]; box._h = x[1]; }
    });
  }

  function selanjutnya() {
    var d = dekById(S.dekId);
    var k = d ? pilihBerikut(d, S.lastNid) : null;
    if (!S) return;
    S.cur = k ? k.id : null; S.tampilJawab = false; S.tMulai = Date.now(); S.sibuk = false;
    renderBelajar();
    var b = $(ID_BELAJAR); if (b) b.scrollTop = 0;
  }

  function mulaiBelajar(id) {
    var d = dekById(id); if (!d) return;
    S = { dekId: id, cur: null, tampilJawab: false, lastNid: null, jumlah: 0 };
    undo = null;
    tampil(ID_BELAJAR);
    selanjutnya();
  }

  function nilaiKartu(r) {
    if (!S || !S.cur || !S.tampilJawab || S.sibuk) return;
    var i = idxKartu(S.cur); if (i < 0) return;
    var k = kartu[i], n = catById(k.nid); if (!n) return;
    cekHari();
    undo = { kartu: salin(k), harian: JSON.stringify(harian), logN: log.length };
    if (k.s === 0) harian.baru[n.dek] = (harian.baru[n.dek] || 0) + 1;
    else if (k.s === 2) harian.ulang[n.dek] = (harian.ulang[n.dek] || 0) + 1;
    var sekarang = Date.now(), baruK = jadwal(k, r, sekarang);
    var ms = Math.max(0, Math.min(60000, sekarang - (S.tMulai || sekarang))); /* maks. 60 dtk per kartu seperti Anki */
    log.push({ t: sekarang, k: k.id, n: k.nid, d: n.dek, r: r, s0: k.s, s1: baruK.s, i0: k.s === 2 ? (k.ivl || 0) : 0, i1: baruK.s === 2 ? (baruK.ivl || 0) : 0, ms: ms });
    kartu[i] = baruK;
    simpanKartu(); simpanHarian(); simpanLog();
    S.lastNid = k.nid; S.jumlah++;
    selanjutnya();
  }

  function urungkanNilai() {
    if (!S || !undo) return;
    var i = idxKartu(undo.kartu.id); if (i < 0) { undo = null; renderBelajar(); return; }
    kartu[i] = undo.kartu;
    harian = JSON.parse(undo.harian);
    if (typeof undo.logN === 'number' && log.length > undo.logN) { log.length = undo.logN; simpanLog(); }
    simpanKartu(); simpanHarian();
    S.cur = undo.kartu.id; S.tampilJawab = false; S.lastNid = null; S.jumlah = Math.max(0, S.jumlah - 1);
    undo = null;
    renderBelajar();
  }

  /* ---------- API ---------- */
  var Flashcard = {
    keKuis: function () { if (typeof window.masukModeKuis === 'function') window.masukModeKuis(); pasangTombolKembali(); },
    keFlashcard: function () { ui.sub = false; tampil(ID_DEK); renderDek(); },
    keDaftar: function () { renderDek(); window.scrollTo(0, 0); },
    keDek: function () {
      var d = dekById(ui.dekId);
      if (d && kedalaman(d)) ui.buka[teratas(d).id] = true;
      tampil(ID_DEK); renderDek();
    },
    pilihDek: function (id) {
      ui.buka[id] = !ui.buka[id];
      var b = document.querySelector('.fcm-dek[data-dek="' + id + '"]');
      if (b) b.classList.toggle('buka', ui.buka[id]); else renderDek();
    },
    dekBaru: dialogDekBaru,
    bukaDetail: function (id) { ui.dekId = id; ui.cari = ''; ui.tampil = 40; tampil(ID_DETAIL); renderDetail(); },
    kartuBaru: function () { dialogKartu(null, renderDetail); },
    banyak: dialogBanyak,
    opsi: dialogOpsi,
    menu: menuDek,
    subdek: dialogSubdek,
    pindah: dialogPindah,
    ekspor: dialogEkspor,
    impor: function (id) { dialogImpor(typeof id === 'string' ? id : null); },
    statistik: dialogStatistik,
    edit: function (id) { dialogKartu(id, renderDetail); },
    hapus: hapusCatatan,
    cari: function (v) { ui.cari = v; ui.tampil = 40; isiDaftarSaja(); },
    lebih: function () { ui.tampil += 40; renderDetail(); },
    belajar: mulaiBelajar,
    tampilJawab: function () { if (!S || !S.cur) return; S.tampilJawab = true; renderBelajar(); },
    nilai: nilaiKartu,
    urungkan: urungkanNilai,
    editSaatBelajar: function () {
      if (!S || !S.cur) return;
      var k = kartu[idxKartu(S.cur)]; if (!k) return;
      dialogKartu(k.nid, renderBelajar);
    },
    keluarBelajar: function () {
      var id = S && S.dekId; S = null; undo = null;
      if (id && dekById(id)) Flashcard.bukaDetail(id); else Flashcard.keFlashcard();
    },
    ringkasan: function () { return { dek: dek.length, kartu: kartu.length, jatuhTempo: totalJatuhTempo() }; }
  };
  window.Flashcard = Flashcard;

  window.bukaPilihanLatihan = function () { pasangTombolKembali(); tampil(ID_PILIH); renderPilih(); };
  window.bukaFlashcard = Flashcard.keFlashcard;

  /* tombol kembali ke pilihan Latihan di atas daftar kuis */
  function pasangTombolKembali() {
    var h = $('gq-home'); if (!h || $('gq-btn-pil-latihan')) return;
    var b = document.createElement('button');
    b.id = 'gq-btn-pil-latihan'; b.type = 'button'; b.className = 'top-nav-home';
    b.style.cssText = 'width:100%;text-align:left;';
    b.textContent = '← Pilihan Latihan';
    b.onclick = function () { window.bukaPilihanLatihan(); };
    h.insertBefore(b, h.firstChild);
  }


  /* pintasan keyboard saat belajar + susun ulang saat lebar layar berubah */
  function pasangPintasan() {
    document.addEventListener('keydown', function (e) {
      var b = $(ID_BELAJAR);
      if (!b || !b.classList.contains('gq-active') || !S || !S.cur || $('gq-fc-dlg')) return;
      var tg = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tg)) return;
      if (!S.tampilJawab) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); Flashcard.tampilJawab(); } return; }
      if (e.key >= '1' && e.key <= '4') { e.preventDefault(); Flashcard.nilai(parseInt(e.key, 10)); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); Flashcard.nilai(3); }
    });
    var lebarLama = lebarLayar(), tunda = null;
    window.addEventListener('resize', function () {
      clearTimeout(tunda);
      tunda = setTimeout(function () {
        var sekarang = lebarLayar(); if (sekarang === lebarLama) return; lebarLama = sekarang;
        var a = $(ID_DEK), d = $(ID_DETAIL);
        if (a && a.classList.contains('gq-active')) renderDek(); else if (d && d.classList.contains('gq-active')) renderDetail();
      }, 200);
    });
  }

  function mulai() {
    muat();
    pasangPintasan();
    pasangCss();
    buatKerangka();
    pasangTombolKembali();
    window.addEventListener('DOMContentLoaded', pasangTombolKembali);
    setTimeout(pasangTombolKembali, 400);
  }
  mulai();
})();
