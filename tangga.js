/* ULAR TANGGA KUIS: game papan 2-4 pemain. Muat SETELAH games.js. */
(function () {
  'use strict';
  var K = 'gq_ut_games_v1', K2 = 'gq_ut_dek_v1', ID = 'gq-tangga', TIPE = 'TANGGA_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, fokus: 'ut-pg', mode: 'dadu' }, P = null;
  var WARNA = ['#dc2626', '#d97706', '#059669', '#2563eb', '#7c3aed', '#db2777', '#0d9488', '#ea580c'];
  var PROMPTS = {
    pg: 'Buatkan 10 soal pilihan ganda SD tentang [TOPIK]. Format wajib, satu soal per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam teks:\nPertanyaan | Jawaban benar | Salah 1 | Salah 2 | Salah 3',
    pgk: 'Buatkan 5 soal pilihan ganda kompleks SD tentang [TOPIK]. Setiap soal punya TEPAT 2 jawaban benar dan 2 jawaban salah. Format wajib, satu soal per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam teks:\nPertanyaan | Jawaban benar 1 | Jawaban benar 2 | Salah 1 | Salah 2',
    bs: 'Buatkan 10 soal benar atau salah SD tentang [TOPIK]. Campur pernyataan yang benar dan yang salah. Format wajib, satu soal per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam teks. Kunci hanya huruf B (benar) atau S (salah):\nPernyataan | B'
  };

  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function acak(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function baca(k) { try { var o = JSON.parse(localStorage.getItem(k)); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
  function muat() { games = baca(K); deks = baca(K2); }
  function simpan() { try { localStorage.setItem(K, JSON.stringify(games)); localStorage.setItem(K2, JSON.stringify(deks)); } catch (e) { alert('Penyimpanan HP penuh, game terakhir mungkin belum tersimpan.'); } }
  function cari(id) { for (var i = 0; i < games.length; i++) if (games[i].id === id) return games[i]; return null; }
  function idBaru(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function salinObj(o) { var r = {}; if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; }

  /* ---------- dek & subdek (nama berjenjang "A::B") ---------- */
  function dekById(id) { for (var i = 0; i < deks.length; i++) if (deks[i].id === id) return deks[i]; return null; }
  function pendek(d) { return d.nama.split('::').pop(); }
  function indukDari(d) { var s = d.nama.split('::'); s.pop(); var n = s.join('::'); return n ? deks.filter(function (x) { return x.nama === n; })[0] || null : null; }
  function pohon(d) { return deks.filter(function (x) { return x.nama === d.nama || x.nama.indexOf(d.nama + '::') === 0; }); }
  function anak(d) { var pre = d ? d.nama + '::' : ''; return deks.filter(function (x) { return x.nama.indexOf(pre) === 0 && x.nama.slice(pre.length).indexOf('::') < 0; }).sort(function (a, b) { return a.nama.localeCompare(b.nama); }); }
  function gameDi(id) { return games.filter(function (g) { return (g.dek || '') === (id || ''); }); }
  function gameDalam(d) { var ids = pohon(d).map(function (x) { return x.id; }); return games.filter(function (g) { return ids.indexOf(g.dek) >= 0; }); }
  function bersihNama(n) { return String(n == null ? '' : n).replace(/::/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
  function bersihPath(p) { return String(p || '').split('::').map(bersihNama).filter(Boolean).join('::'); }
  function pastikanDek(nama) {
    var path = '', d = null;
    nama.split('::').forEach(function (s) {
      path = path ? path + '::' + s : s;
      d = deks.filter(function (x) { return x.nama === path; })[0];
      if (!d) { d = { id: idBaru('sd'), nama: path }; deks.push(d); }
    });
    return d;
  }
  function gantiAwalan(lama, baru) { deks.forEach(function (x) { if (x.nama === lama || x.nama.indexOf(lama + '::') === 0) x.nama = baru + x.nama.slice(lama.length); }); }
  function opsiDek(tanpa, pilih) {
    var skip = tanpa ? pohon(tanpa).map(function (x) { return x.id; }) : [];
    return '<option value="">📚 Utama (tanpa dek)</option>' + deks.slice().sort(function (a, b) { return a.nama.localeCompare(b.nama); }).filter(function (x) { return skip.indexOf(x.id) < 0; }).map(function (x) {
      var pad = ''; for (var i = 0; i < x.nama.split('::').length - 1; i++) pad += '\u00A0\u00A0';
      return '<option value="' + x.id + '"' + (x.id === pilih ? ' selected' : '') + '>' + pad + esc(pendek(x)) + '</option>';
    }).join('');
  }

  /* ---------- gambar (dari Bank Gambar + gambar yang ikut tersimpan di game) ---------- */
  function bankPeta() {
    var r = {};
    try { var b = (window.Bank && window.Bank.gambarPeta) ? window.Bank.gambarPeta() : {}; Object.keys(b || {}).forEach(function (k) { r[String(k).toLowerCase()] = b[k]; }); } catch (e) {}
    return r;
  }
  function petaGambar(g) { var p = bankPeta(), own = (g && g.gambar) || {}; Object.keys(own).forEach(function (k) { p[k] = own[k]; }); return p; }
  function namaGambar(teks) { var s = {}, m, re = /@([A-Za-z0-9_\-]+)/g; while ((m = re.exec(String(teks || '')))) s[m[1].toLowerCase()] = 1; return Object.keys(s); }
  function rich(t, peta) {
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) {
      var u = peta[n.toLowerCase()];
      return u ? '<div style="margin:8px 0;text-align:center;"><img src="' + u + '" style="max-width:100%;max-height:220px;border-radius:12px;"></div>' : m;
    });
  }

  /* ---------- soal: PG, PG kompleks, benar/salah (format sama dengan editor kuis) ---------- */
  function bagi(l) { return l.split('|').map(function (x) { return x.trim(); }); }
  function beda(a) { var s = {}; for (var i = 0; i < a.length; i++) { var k = a[i].toLowerCase(); if (s[k]) return false; s[k] = 1; } return true; }
  function parseTF(s) {
    var l = String(s || '').trim().toLowerCase();
    if (l === 'b' || l === 'benar' || l === 'true' || l === 't') return true;
    if (l === 's' || l === 'salah' || l === 'false' || l === 'f') return false;
    return null;
  }
  function parseJenis(teks, jenis) {
    var ok = [], rusak = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var p = bagi(l), it = null;
      if (jenis === 'bs') {
        if (p.length >= 2 && p[0] && p[1]) { var tf = parseTF(p[1]); if (tf !== null) it = { t: 'bs', q: p[0], ans: tf }; }
      } else if (p.length >= 5 && p.slice(0, 5).every(Boolean) && beda(p.slice(1, 5))) {
        it = jenis === 'pg' ? { t: 'pg', q: p[0], a: p[1], w: [p[2], p[3], p[4]] } : { t: 'pgk', q: p[0], c: [p[1], p[2]], w: [p[3], p[4]] };
      }
      if (it) ok.push(it); else rusak++;
    });
    return { ok: ok, rusak: rusak };
  }
  function semuaSoal(g) {
    var a = parseJenis(g.pg, 'pg'), b = parseJenis(g.pgk, 'pgk'), c = parseJenis(g.bs, 'bs'), list = a.ok.concat(b.ok, c.ok);
    list.forEach(function (s, i) { s.no = i + 1; });
    return { list: list, rusak: a.rusak + b.rusak + c.rusak, n: [a.ok.length, b.ok.length, c.ok.length] };
  }

  /* ---------- efek suara (dibuat dengan kode, tanpa file audio) ---------- */
  var ac = null, suaraOn = localStorage.getItem('gq_rc_suara') !== '0';
  function ctx() {
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; if (!ac) ac = new AC(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
  }
  function nada(f, t0, dur, tipe, vol, f2) {
    var c = ctx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = tipe; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function derau(t0, dur, vol, f1, f2) {
    var c = ctx(); if (!c) return;
    var n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), t = c.currentTime + t0;
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(c.destination); s.start(t);
  }
  var SFX = {
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    putar: function () { derau(0, 0.6, 0.14, 600, 3500); nada(260, 0, 0.5, 'triangle', 0.08, 700); },
    tik: function () { nada(1150, 0, 0.035, 'square', 0.06, 800); },
    buka: function () { nada(523, 0, 0.1, 'triangle', 0.16); nada(659, 0.09, 0.1, 'triangle', 0.16); nada(880, 0.18, 0.22, 'sine', 0.16); },
    benar: function () { nada(587, 0, 0.12, 'triangle', 0.18); nada(880, 0.09, 0.2, 'triangle', 0.18); },
    salah: function () { nada(190, 0, 0.16, 'sawtooth', 0.12); nada(150, 0.12, 0.22, 'sawtooth', 0.12); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); },
    dadu: function () { derau(0, 0.55, 0.12, 500, 2600); nada(300, 0, 0.5, 'triangle', 0.06, 650); },
    langkah: function () { nada(620, 0, 0.06, 'triangle', 0.13, 760); },
    naik: function () { [523, 659, 880].forEach(function (f, i) { nada(f, i * 0.08, 0.12, 'triangle', 0.17); }); },
    turun: function () { [440, 330, 220].forEach(function (f, i) { nada(f, i * 0.09, 0.14, 'sawtooth', 0.1); }); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-ut-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-ut-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-ut-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.ut-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.ut-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.ut-big[disabled]{cursor:default;}' +
      '.ut-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.ut-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.ut-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.ut-op{width:100%;text-align:left;min-height:52px;border:2px solid #c7d2fe;border-radius:14px;background:#fff;color:#1e1b4b;font-size:14px;font-weight:700;padding:10px 12px;margin-bottom:8px;cursor:pointer;font-family:inherit;}' +
      '.ut-op.on{border-color:#4f46e5;background:#eef2ff;}' +
      '.ut-op[disabled]{cursor:default;}' +
      '@keyframes ut-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@keyframes ut-muncul{0%{transform:scale(.94)}100%{transform:scale(1)}}' +
      '.ut-sel{position:relative;aspect-ratio:1/1;border-radius:6px;overflow:hidden;}' +
      '.ut-no{position:absolute;left:2px;top:1px;font-weight:800;color:#64748b;line-height:1;}' +
      '.ut-ik{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;}' +
      '.ut-bidak{position:absolute;inset:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;align-content:center;}' +
      '.ut-bd{width:38%;aspect-ratio:1/1;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.55);margin:1px;box-sizing:border-box;}' +
      '.ut-bd.s1{width:58%;}' +
      '.ut-bd.on{animation:ut-denyut .7s ease-in-out infinite;}' +
      '@keyframes ut-denyut{50%{transform:scale(1.3)}}' +
      '.ut-ctl{margin-top:10px;}' +
      '.ut-ctl-in{background:var(--k-acsoft,rgba(255,255,255,.14));color:var(--k-ac2,#fff);border:1px solid var(--k-line,transparent);border-radius:18px;padding:10px 12px;text-align:center;}' +
      '.ut-kt{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:8px auto 0;max-width:440px;}' +
      '.ut-k{aspect-ratio:1/1.1;border:none;border-radius:14px;font-size:26px;font-weight:900;cursor:pointer;font-family:inherit;box-shadow:0 4px 0 rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;padding:0;}' +
      '.ut-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.28);}' +
      '.ut-k[disabled]{cursor:default;}' +
      '.ut-k.buka{background:#fff !important;color:#1e1b4b !important;animation:ut-balik .45s ease;}' +
      '.ut-k.pilih{background:#fde68a !important;color:#78350f !important;box-shadow:0 0 0 3px #f59e0b,0 4px 0 rgba(0,0,0,.28);}' +
      '.ut-k.redup{opacity:.5;}' +
      '@keyframes ut-balik{0%{transform:rotateY(90deg) scale(.8)}100%{transform:rotateY(0) scale(1)}}' +
      '@media not all and (min-width:720px) and (orientation:landscape){.ut-ctl{position:fixed;left:0;right:0;bottom:0;margin:0 auto;max-width:520px;z-index:40;box-sizing:border-box;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));background:var(--k-s1,rgba(30,27,75,.95));border-top:1px solid var(--k-line,transparent);border-radius:22px 22px 0 0;box-shadow:0 -8px 24px rgba(0,0,0,.25);}.ut-ctl-in{background:transparent;border:none;padding:0;}#gq-tangga.ut-main{padding-bottom:230px !important;}}' +
      '@media (min-width:720px) and (orientation:landscape){' +
      'html:root body section#gq-tangga.gq-screen.gq-active:has(> #ut-papan){grid-template-columns:minmax(0,calc((100dvh - 64px) / var(--zs,1))) minmax(230px,340px) !important;justify-content:center !important;column-gap:24px;}' +
      '#gq-tangga.ut-main{padding-bottom:12px !important;}' +
      'html:root body #gq-tangga .top-nav-home{width:auto !important;min-height:34px !important;padding:6px 16px !important;font-size:13px !important;justify-self:start;}' +
      '#gq-tangga #ut-chip > div{max-width:100%;}' +
      'html:root body #gq-tangga .ut-ctl{max-width:100%;grid-row:10 !important;align-self:end;margin:0 0 24px;}' +
      'html:root body section#gq-tangga.gq-screen.gq-active:has(> #ut-papan){align-content:center;min-height:calc(100dvh / var(--zs,1) - 8px);}' +
      '#gq-tangga .ut-kt{grid-template-columns:repeat(3,1fr);max-width:none;margin-top:10px;}' +
      '#gq-tangga .ut-ctl-in{padding:16px 14px;}#gq-tangga .ut-k{min-height:56px;}' +
      '#gq-tangga #ut-dadu{width:64px !important;height:64px !important;font-size:46px !important;border-radius:12px !important;}' +
      '#gq-tangga #gq-opt-ut-lempar{min-height:56px !important;font-size:16px !important;}' +
      '#gq-tangga .ut-k{font-size:22px;border-radius:12px;aspect-ratio:1/.9;}}' +
      'html:root body #gq-ut-q > div{padding:22px !important;border-radius:26px !important;}' +
      '#gq-ut-q .ut-qa{width:60px !important;height:60px !important;}' +
      '#gq-ut-q .ut-qn{font-size:19px !important;}' +
      '#gq-ut-q .ut-qj{font-size:15px !important;}' +
      '#gq-ut-q .ut-qt{font-size:23px !important;line-height:1.45 !important;margin-bottom:18px !important;}' +
      '#gq-ut-q img{max-height:300px !important;}' +
      '#gq-ut-q .ut-op{font-size:18px;min-height:66px;padding:14px 16px;border-radius:16px;margin-bottom:10px;}' +
      '#gq-ut-q .ut-op[id^="gq-opt-ut-b"]{font-size:23px !important;min-height:84px !important;}' +
      '#gq-ut-q .ut-big{min-height:60px;font-size:19px;}' +
      '#gq-ut-q #ut-umpan > div:first-child{font-size:18px !important;padding:16px !important;}' +
      '#gq-ut-q #ut-tt{font-size:20px;}' +
      '@media not all and (min-width:720px) and (orientation:landscape){html:root body #gq-ut-q > div{max-width:680px !important;}}' +
      '@media (min-width:720px) and (orientation:landscape) and (max-height:560px){html:root body #gq-ut-q > div{padding:14px 18px !important;}#gq-ut-q .ut-qt{font-size:21px !important;margin-bottom:10px !important;}#gq-ut-q .ut-op{min-height:56px;font-size:17px;margin:0 !important;}#gq-ut-q .ut-op[id^="gq-opt-ut-b"]{min-height:64px !important;}}' +
      '@media (prefers-reduced-motion:reduce){.ut-bd.on,.ut-k.buka{animation:none}}';
    document.head.appendChild(st);
  }
  function buatLayar() {
    var app = $('gq-app'); if (!app || $(ID)) return;
    var s = document.createElement('section'); s.id = ID; s.className = 'gq-screen';
    s.style.cssText = 'padding:12px 8px 130px;box-sizing:border-box;max-width:100%;';
    s.addEventListener('click', klik);
    app.appendChild(s);
  }
  function tampil() {
    if (typeof window.sembunyikanSemuaLayar === 'function') window.sembunyikanSemuaLayar();
    else document.querySelectorAll('.gq-screen').forEach(function (e) { e.classList.remove('gq-active'); e.style.display = ''; });
    window.asalDariKuis = false;
    $(ID).classList.add('gq-active'); window.scrollTo(0, 0);
  }
  function kepala(ikon, judul, ket) {
    return '<div style="display:flex;align-items:center;gap:12px;margin:2px 4px 14px;color:#fff;padding-right:48px;"><div style="font-size:34px;background:rgba(255,255,255,.18);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + ikon + '</div><div style="min-width:0;"><div style="font-size:22px;font-weight:900;line-height:1.1;word-break:break-word;">' + judul + '</div><div style="font-size:12px;opacity:.88;margin-top:3px;">' + ket + '</div></div></div>';
  }
  function back(fn, teks) { return '<button type="button" class="top-nav-home" onclick="' + fn + '">' + teks + '</button>'; }
  function render() {
    var el = $(ID); if (!el) return;
    el.classList.toggle('ut-main', V.v === 'main');
    el.innerHTML = ({ daftar: rDaftar, edit: rEdit, main: rMain, hasil: rHasil }[V.v])();
    tombolSuara();
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-ut' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null, ds = anak(cur), gl = gameDi(cur ? cur.id : ''), soal = 0;
    var gm = gl.map(function (g) {
      var S = semuaSoal(g); soal += S.list.length;
      return { id: g.id, judul: g.judul, pin: g.pin, rek: g.best || 0, badge: '', meta: S.list.length + ' soal (PG ' + S.n[0] + ' • Kompleks ' + S.n[1] + ' • B/S ' + S.n[2] + ')' + (g.waktu ? ' • ' + g.waktu + ' dtk' : '') + ' • papan ' + (g.kol || 8) + '×' + (g.bar || 8) };
    });
    return GameShell.daftar({
      ns: 'Tangga', kode: 'ut', ikon: '🪜', c: ['#22c55e', '#ca8a04'], rekor: false, inDek: !!cur, play: 'main',
      judul: cur ? pendek(cur) : 'Ular Tangga', sub: cur ? cur.nama.replace(/::/g, ' › ') : '2-4 pemain, jawab soal agar tidak turun',
      crumb: 'Games › Ular Tangga' + (cur ? ' › ' + cur.nama.replace(/::/g, ' › ') : ''),
      back: cur ? "Tangga.bukaDek('" + (ind ? ind.id : '') + "')" : 'bukaGames()',
      stat: [[gl.length, 'Game'], [ds.length, 'Subdek'], [soal, 'Soal']],
      dek: ds.map(function (d) { return { id: d.id, nama: pendek(d), info: (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game' }; }),
      games: gm
    });
  }

  /* kartu input soal per jenis (PG, PG kompleks, Benar/Salah) di editor */
  function kartuJenis(id, judul, ket, kunci, contoh, nilai) {
    return '<div class="ut-card"><b style="font-size:13px;">' + judul + '</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">' + ket + '</div>' +
      '<textarea id="' + id + '" class="ut-in" rows="5" style="resize:vertical;line-height:1.45;" placeholder="' + esc(contoh) + '" onfocus="Tangga.fokus(\'' + id + '\')" oninput="Tangga.info()">' + esc(nilai || '') + '</textarea>' +
      '<button type="button" class="ut-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Tangga.prompt(\'' + kunci + '\')">📋 Salin Prompt AI</button></div>';
  }

  function rEdit() {
    var g = V.g;
    return back('Tangga.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Ular Tangga' : 'Ular Tangga Baru', 'Soal disebar acak oleh sistem di papan') +
      '<div class="ut-card"><label class="ut-lbl" style="margin-top:0;">Judul Game</label><input id="ut-judul" class="ut-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Roda Soal IPAS">' +
      '<label style="display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;"><input type="checkbox" id="ut-kunci" style="width:22px;height:22px;flex:0 0 auto;"' + (g.kunci ? ' checked' : '') + '><span>Tampilkan jawaban benar saat pemain salah</span></label>' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Kalau tidak dicentang, soal yang salah tetap di roda tanpa membocorkan kuncinya.</div>' +
      '<div style="display:flex;gap:8px;"><div style="flex:1;"><label class="ut-lbl">Kolom (4 - 10)</label><input id="ut-kol" type="number" inputmode="numeric" min="4" max="10" class="ut-in" value="' + g.kol + '" oninput="Tangga.info()"></div>' +
      '<div style="flex:1;"><label class="ut-lbl">Baris (4 - 10)</label><input id="ut-bar" type="number" inputmode="numeric" min="4" max="10" class="ut-in" value="' + g.bar + '" oninput="Tangga.info()"></div></div>' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Papan maksimal 10 × 10 = 100 kotak agar muat di layar untuk 2 sampai 4 pemain. Pemain mulai dari kotak paling bawah dan berlomba ke kotak 🏁 paling atas.</div>' +
      '<label class="ut-lbl">Waktu per soal (detik)</label><input id="ut-waktu" type="number" min="0" max="300" class="ut-in" value="' + (g.waktu || 0) + '" placeholder="0">' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Isi 0 untuk tanpa batas waktu. Kalau waktu habis, jawaban dianggap salah.</div>' +
      '<label style="display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;"><input type="checkbox" id="ut-ulang" style="width:22px;height:22px;flex:0 0 auto;"' + (g.ulang ? ' checked' : '') + '><span>Kotak soal tetap aktif (soalnya diganti tiap kali dipijak)</span></label>' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Kalau tidak dicentang, kotak soal hanya berlaku sekali lalu menjadi kotak biasa (✔).</div></div>' +
      '<div class="ut-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam soal atau pilihan jawaban agar gambarnya muncul.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="ut-img-nama" class="ut-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="ut-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Tangga.unggahGambar(this)"></label></div>' +
      '<button type="button" class="ut-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Tangga.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="ut-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      kartuJenis('ut-pg', '1️⃣ Pilihan Ganda', 'Format: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 (satu soal per baris).', 'pg', 'Ibu kota Indonesia adalah | Jakarta | Bandung | Medan | Surabaya', g.pg) +
      kartuJenis('ut-pgk', '2️⃣ Pilihan Ganda Kompleks (2 jawaban)', 'Format: Pertanyaan | Benar 1 | Benar 2 | Salah 1 | Salah 2. Pemain harus memilih kedua jawaban yang benar.', 'pgk', 'Dua contoh hewan herbivora adalah | Sapi | Kambing | Harimau | Elang', g.pgk) +
      kartuJenis('ut-bs', '3️⃣ Benar atau Salah', 'Format: Pernyataan | B atau S (satu soal per baris).', 'bs', 'Matahari adalah sumber energi utama di bumi | B', g.bs) +
      '<div class="ut-card"><div id="ut-info" style="font-size:12px;font-weight:800;"></div><div style="font-size:11px;color:#64748b;margin-top:6px;">Tiap soal ditaruh acak di satu kotak papan (bukan kotak awal dan akhir), jadi jumlah soal maksimal = jumlah kotak dikurangi 2. Baris yang diawali # diabaikan.</div></div>' +
      '<button type="button" class="ut-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="Tangga.simpan()">💾 SIMPAN GAME</button>';
  }

  /* ---------- papan & permainan ---------- */
  var PAWN = [{ n: 'Merah', c: '#dc2626', t: '#fff' }, { n: 'Biru', c: '#2563eb', t: '#fff' }, { n: 'Hijau', c: '#16a34a', t: '#fff' }, { n: 'Kuning', c: '#eab308', t: '#422006' }];
  var DADU = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  /* kotak 1..N berjalan zig-zag dari kiri bawah. kr: nomor -> baris/kolom, ik: baris/kolom -> nomor */
  function kr(i, kol) { var a = i - 1, r = Math.floor(a / kol), c = a % kol; return { r: r, c: r % 2 === 0 ? c : kol - 1 - c }; }
  function ik(r, c, kol) { return r * kol + (r % 2 === 0 ? c : kol - 1 - c) + 1; }
  function naik(pos) { var g = P.g, p = kr(pos, g.kol); return p.r + 1 >= g.bar ? P.N : ik(p.r + 1, p.c, g.kol); }
  function turun(pos) { var g = P.g, p = kr(pos, g.kol); return ik(Math.max(0, p.r - 2), p.c, g.kol); }
  function stop() {
    if (!P) return;
    if (P.raf) { cancelAnimationFrame(P.raf); P.raf = 0; }
    if (P.timer) { clearTimeout(P.timer); P.timer = 0; }
    if (P.iv) { clearInterval(P.iv); P.iv = 0; }
  }
  function tutupSoal() { var o = $('gq-ut-q'); if (o) o.remove(); }

  function papanHtml() {
    var g = P.g, kol = g.kol, bar = g.bar, N = P.N, fs = Math.max(7, Math.min(11, Math.round(100 / kol))), fi = Math.max(12, Math.min(22, Math.round(190 / kol))), h = '', diStart = '';
    for (var r = bar - 1; r >= 0; r--) for (var c = 0; c < kol; c++) {
      var i = ik(r, c, kol), k = P.kotak[i], ps = [];
      P.pemain.forEach(function (p, n) { if (p.pos === i) ps.push(n); });
      var isi = i === N ? '🏁' : k ? (k.used ? '✔' : '❓') : '', bg = (r + c) % 2 ? '#eef2ff' : '#dbe4ff';
      if (i === N) bg = '#fde68a'; else if (k && !k.used) bg = (r + c) % 2 ? '#fef9c3' : '#fef08a';
      h += '<div class="ut-sel" style="background:' + bg + ';"><span class="ut-no" style="font-size:' + fs + 'px;">' + i + '</span>' +
        (isi ? '<span class="ut-ik" style="font-size:' + fi + 'px;' + (k && k.used ? 'opacity:.4;' : '') + '">' + isi + '</span>' : '') +
        '<div class="ut-bidak">' + ps.map(function (n) { return '<span class="ut-bd' + (ps.length === 1 ? ' s1' : '') + (n === P.giliran ? ' on' : '') + '" style="background:' + P.pemain[n].c + ';"></span>'; }).join('') + '</div></div>';
    }
    P.pemain.forEach(function (p) { if (!p.pos) diStart += '<span style="width:18px;height:18px;border-radius:50%;background:' + p.c + ';border:2px solid #fff;display:inline-block;"></span>'; });
    return '<div style="display:grid;grid-template-columns:repeat(' + kol + ',1fr);gap:2px;background:#4338ca;padding:4px;border-radius:14px;box-shadow:0 8px 20px rgba(0,0,0,.35);">' + h + '</div>' +
      '<div style="display:flex;align-items:center;gap:6px;margin-top:6px;color:#fff;font-size:12px;font-weight:800;min-height:20px;">🚩 START ' + diStart + '</div>';
  }
  function chipHtml() {
    return '<div style="display:flex;gap:6px;margin:4px 0 8px;">' + P.pemain.map(function (p, n) {
      var on = n === P.giliran;
      return '<div style="flex:1;min-width:0;border-radius:12px;padding:6px;text-align:center;color:#fff;background:' + (on ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.12)') + ';border:2px solid ' + (on ? p.c : 'transparent') + ';">' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:5px;"><span style="width:12px;height:12px;border-radius:50%;background:' + p.c + ';border:2px solid #fff;flex:0 0 auto;"></span><b style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(p.n) + '</b></div>' +
        '<div style="font-size:11px;opacity:.9;">' + (p.pos ? 'Kotak ' + p.pos : 'Start') + '</div></div>';
    }).join('') + '</div>';
  }
  function perbaruiPapan() {
    var a = $('ut-papan'), c = $('ut-chip'); if (!a || !P) return;
    a.innerHTML = papanHtml(); if (c) c.innerHTML = chipHtml();
  }
  function setPesan(h) { if (P) P.pesan = h; var e = $('ut-pesan'); if (e) e.innerHTML = h; }
  function pesanGiliran() { var p = P.pemain[P.giliran]; return 'Giliran <b>' + esc(p.n) + '</b>. ' + (P.mode === 'kotak' ? 'Pilih satu kotak, angkanya rahasia!' : 'Lempar dadunya!'); }

  function kotakTebakHtml(s) {
    var buka = s.fase !== 'siap' && s.ktPilih >= 0, pw = PAWN[s.giliran], h = '', i;
    for (i = 0; i < 6; i++) {
      var cls = 'ut-k' + (buka ? ' buka' + (i === s.ktPilih ? ' pilih' : ' redup') : '');
      h += '<button type="button" id="gq-opt-ut-kt' + i + '" data-hening="1" class="' + cls + '" style="background:' + s.pemain[s.giliran].c + ';color:' + pw.t + ';"' + (s.fase === 'siap' ? '' : ' disabled') + ' onclick="Tangga.tebak(' + i + ')">' + (buka ? s.kt[i] : '❓') + '</button>';
    }
    return '<div class="ut-kt">' + h + '</div>';
  }
  function rMain() {
    var s = P, p = s.pemain[s.giliran], pesan = '<div id="ut-pesan" style="font-size:13px;font-weight:800;line-height:1.35;word-break:break-word;">' + (s.pesan || pesanGiliran()) + '</div>', ctl;
    if (s.mode === 'kotak') {
      ctl = '<div class="ut-ctl"><div class="ut-ctl-in">' + pesan + kotakTebakHtml(s) + '</div></div>';
    } else {
      ctl = '<div class="ut-ctl"><div class="ut-ctl-in">' + pesan +
        '<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-top:8px;">' +
        '<div id="ut-dadu" style="font-size:46px;line-height:1;background:#fff;color:#1e1b4b;border-radius:16px;width:64px;height:64px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + (s.dadu ? DADU[s.dadu - 1] : '🎲') + '</div>' +
        '<button type="button" id="gq-opt-ut-lempar" data-hening="1" class="ut-big" style="flex:1;max-width:240px;background:' + p.c + ';color:' + PAWN[s.giliran].t + ';margin:0;min-height:56px;' + (s.fase === 'siap' ? '' : 'opacity:.55;') + '"' + (s.fase === 'siap' ? '' : ' disabled') + ' onclick="Tangga.lempar()">🎲 LEMPAR DADU</button></div></div></div>';
    }
    return back('Tangga.keluar()', '← Keluar Game') +
      '<div style="font-size:13px;font-weight:900;color:#fff;margin:0 4px 2px;word-break:break-word;">🪜 ' + esc(s.g.judul) + '</div>' +
      '<div id="ut-chip">' + chipHtml() + '</div><div id="ut-papan">' + papanHtml() + '</div>' +
      '<div style="text-align:center;color:#e2e8f0;font-size:12px;line-height:1.5;margin-top:10px;">❓ = kotak soal • Jawab benar: tetap di kotak ✅ • Salah: turun 2 baris ⬇️ • Mendarat di bidak lain: lawan turun 1 baris 💥</div>' + ctl;
  }
  function tebak(i) {
    var s = P; if (!s || V.v !== 'main' || s.fase !== 'siap' || s.mode !== 'kotak' || !(i >= 0 && i < 6)) return;
    s.fase = 'dadu'; s.ktPilih = i; s.dadu = s.kt[i]; bunyi('dadu');
    var r = s.kt[i], n, b;
    for (n = 0; n < 6; n++) { b = $('gq-opt-ut-kt' + n); if (b) b.disabled = true; }
    b = $('gq-opt-ut-kt' + i); if (b) { b.className = 'ut-k buka pilih'; b.textContent = r; }
    setPesan('<b>' + esc(s.pemain[s.giliran].n) + '</b> membuka kotak... dapat <b>' + r + '</b>!');
    s.timer = setTimeout(function () {
      s.timer = 0; if (P !== s) return;
      for (var m = 0; m < 6; m++) { if (m === i) continue; var c = $('gq-opt-ut-kt' + m); if (c) { c.className = 'ut-k buka redup'; c.textContent = s.kt[m]; } }
      s.timer = setTimeout(function () { s.timer = 0; if (P === s) jalan(s, r); }, 1000);
    }, 700);
  }
  function rHasil() {
    var s = P, urut = s.pemain.map(function (p, n) { return { p: p, n: n }; }).sort(function (a, b) { return b.p.pos - a.p.pos || a.n - b.n; }), w = urut[0].p;
    return back('Tangga.ke(\'daftar\')', '← Daftar Game') +
      '<div style="text-align:center;color:#fff;margin:6px 0 14px;"><div style="font-size:64px;">🏆</div><div style="font-size:24px;font-weight:900;word-break:break-word;">' + esc(w.n) + ' Menang!</div><div style="font-size:13px;opacity:.9;margin-top:4px;">Pertama sampai di kotak 🏁</div></div>' +
      urut.map(function (o, i) {
        return '<div class="ut-card" style="display:flex;align-items:center;gap:10px;"><div style="font-size:22px;font-weight:900;width:30px;text-align:center;">' + (i + 1) + '</div>' +
          '<span style="width:22px;height:22px;border-radius:50%;background:' + o.p.c + ';border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;flex:0 0 auto;"></span>' +
          '<div style="flex:1;min-width:0;"><div style="font-weight:900;word-break:break-word;">' + esc(o.p.n) + '</div><div style="font-size:11.5px;color:#64748b;">' + (o.p.pos >= s.N ? 'Sampai di 🏁' : 'Kotak ' + o.p.pos) + ' • ✅ ' + o.p.benar + ' benar • ❌ ' + o.p.salah + ' salah</div></div></div>';
      }).join('') +
      '<button type="button" class="ut-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" onclick="Tangga.ulangi()">🔄 MAIN LAGI</button>';
  }

  /* ---------- mulai: pilih pemain, sebar soal ---------- */
  function dialogMain(id) {
    var g = cari(id); if (!g) return;
    var S = semuaSoal(g), N = (g.kol || 8) * (g.bar || 8);
    if (!S.list.length || S.list.length > N - 2) { alert('Soal game ini belum valid atau terlalu banyak untuk papannya (maks. ' + (N - 2) + '). Buka tombol Edit.'); return; }
    var j = V.jp || 2, nm = V.np || ['', '', '', ''];
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">👥 Pemain</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Pilih jumlah pemain. Nama boleh dikosongkan.</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px;">' + [2, 3, 4].map(function (n) { return '<button type="button" class="ut-ib" data-j="' + n + '" style="flex:1;min-height:48px;font-size:15px;">' + n + ' pemain</button>'; }).join('') + '</div>' +
      '<div style="font-size:12px;font-weight:800;color:#475569;margin:2px 0 6px;">Cara dapat angka</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:12px;">' + [['dadu', '🎲 Dadu'], ['kotak', '🎁 Kotak Tebak']].map(function (m) { return '<button type="button" class="ut-ib" data-m="' + m[0] + '" style="flex:1;min-height:48px;font-size:14px;">' + m[1] + '</button>'; }).join('') + '</div>' +
      [0, 1, 2, 3].map(function (i) {
        return '<div data-r="' + i + '" style="display:flex;align-items:center;gap:8px;margin-bottom:8px;"><span style="width:26px;height:26px;border-radius:50%;background:' + PAWN[i].c + ';border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;flex:0 0 auto;"></span>' +
          '<input class="ut-in" data-n="' + i + '" maxlength="14" value="' + esc(nm[i]) + '" placeholder="Pemain ' + (i + 1) + '"></div>';
      }).join('') +
      '<button type="button" class="ut-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;margin-top:6px;" data-k="ok">▶ MULAI</button>');
    function atur(n) {
      j = n;
      o.querySelectorAll('[data-j]').forEach(function (b) { var on = +b.getAttribute('data-j') === n; b.style.background = on ? '#4f46e5' : '#e0e7ff'; b.style.color = on ? '#fff' : '#3730a3'; });
      o.querySelectorAll('[data-r]').forEach(function (r) { r.style.display = +r.getAttribute('data-r') < n ? 'flex' : 'none'; });
    }
    o.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { atur(+b.getAttribute('data-j')); }; });
    var md = V.mode === 'kotak' ? 'kotak' : 'dadu';
    function aturMode(m) { md = m; o.querySelectorAll('[data-m]').forEach(function (b) { var on = b.getAttribute('data-m') === m; b.style.background = on ? '#4f46e5' : '#e0e7ff'; b.style.color = on ? '#fff' : '#3730a3'; }); }
    o.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { aturMode(b.getAttribute('data-m')); }; });
    aturMode(md);
    atur(j);
    o.querySelector('[data-k=ok]').onclick = function () {
      var arr = [0, 1, 2, 3].map(function (i) { return o.querySelector('[data-n="' + i + '"]').value.trim(); });
      V.jp = j; V.np = arr; V.mode = md; o.remove();
      mulaiMain(g, arr.slice(0, j).map(function (x, i) { return x || 'Pemain ' + (i + 1); }));
    };
  }
  function mulaiMain(g, nama) {
    var S = semuaSoal(g), N = g.kol * g.bar, slot = [], kotak = {}, i;
    for (i = 2; i < N; i++) slot.push(i);
    slot = acak(slot);
    acak(S.list).forEach(function (q, n) { if (slot[n]) kotak[slot[n]] = { q: q, used: false }; });
    stop(); tutupSoal();
    P = { g: g, N: N, nama: nama, semua: S.list, deck: [], kotak: kotak, giliran: 0, fase: 'siap', dadu: 0, mode: V.mode === 'kotak' ? 'kotak' : 'dadu', kt: acak([1, 2, 3, 4, 5, 6]), ktPilih: -1, pesan: '', q: null, sq: 0, opts: [], pilih: [], terjawab: false, benarJwb: false, raf: 0, timer: 0, iv: 0, peta: petaGambar(g),
      pemain: nama.map(function (n, k) { return { n: n, c: PAWN[k].c, pos: 0, benar: 0, salah: 0 }; }) };
    V.v = 'main'; bunyi('mulai'); tampil(); render();
  }
  function ulangi() { if (P) mulaiMain(P.g, P.nama); }

  /* ---------- giliran: dadu, jalan, soal ---------- */
  function lempar() {
    var s = P; if (!s || V.v !== 'main' || s.fase !== 'siap') return;
    s.fase = 'dadu'; bunyi('dadu');
    var b = $('gq-opt-ut-lempar'); if (b) { b.disabled = true; b.style.opacity = '.55'; }
    var r = 1 + Math.floor(Math.random() * 6), n = 0;
    s.iv = setInterval(function () {
      if (P !== s) { clearInterval(s.iv); s.iv = 0; return; }
      var el = $('ut-dadu'); n++;
      if (n < 9) { if (el) el.textContent = DADU[Math.floor(Math.random() * 6)]; return; }
      clearInterval(s.iv); s.iv = 0; s.dadu = r;
      if (el) el.textContent = DADU[r - 1];
      setPesan('<b>' + esc(s.pemain[s.giliran].n) + '</b> mendapat <b>' + r + '</b>');
      s.timer = setTimeout(function () { s.timer = 0; if (P === s) jalan(s, r); }, 450);
    }, 70);
  }
  function jalan(s, r) {
    s.fase = 'gerak';
    var p = s.pemain[s.giliran], sisa = r;
    (function langkah() {
      if (P !== s) return;
      if (sisa <= 0 || p.pos >= s.N) { tiba(s); return; }
      p.pos++; sisa--; bunyi('langkah'); perbaruiPapan();
      s.timer = setTimeout(langkah, 220);
    })();
  }
  function tiba(s) {
    var p = s.pemain[s.giliran], k = s.kotak[p.pos];
    if (p.pos >= s.N) { menang(s); return; }
    var tb = tabrak(s, p);
    if (tb.length) {
      bunyi('turun'); perbaruiPapan(); setPesan(tb.join('<br>'));
      s.timer = setTimeout(function () { s.timer = 0; if (P === s) tiba2(s, p, k); }, 1100);
      return;
    }
    tiba2(s, p, k);
  }
  function tiba2(s, p, k) {
    if (k && !k.used) {
      setPesan('❓ <b>' + esc(p.n) + '</b> mendarat di kotak soal!'); bunyi('buka');
      s.timer = setTimeout(function () { s.timer = 0; if (P === s && V.v === 'main') bukaSoal(s, k, p.pos); }, 700);
    } else s.timer = setTimeout(function () { s.timer = 0; if (P === s) giliranBerikut(s); }, 450);
  }
  /* bidak yang baru mendarat menendang bidak lain di kotak sama: turun 1 baris, kalau sudah di baris 1 kembali ke start. Berantai kalau mendarat lagi di bidak lain. */
  function tabrak(s, p) {
    var pesan = [], antre = [p], kol = s.g.kol;
    while (antre.length) {
      var x = antre.shift();
      if (x.pos <= 0 || x.pos >= s.N) continue;
      s.pemain.forEach(function (y) {
        if (y === x || y.pos !== x.pos) return;
        var q = kr(y.pos, kol);
        y.pos = q.r <= 0 ? 0 : ik(q.r - 1, q.c, kol);
        pesan.push('💥 <b>' + esc(y.n) + '</b> ditabrak ' + esc(x.n) + ' dan ' + (y.pos ? 'turun 1 baris ke kotak ' + y.pos : 'kembali ke Start'));
        antre.push(y);
      });
    }
    return pesan;
  }
  function giliranBerikut(s) {
    s.giliran = (s.giliran + 1) % s.pemain.length; s.fase = 'siap'; s.pesan = ''; s.q = null; s.ktPilih = -1; s.kt = acak([1, 2, 3, 4, 5, 6]);
    render();
  }
  function menang(s) {
    s.fase = 'selesai'; stop(); tutupSoal(); bunyi('menang');
    V.v = 'hasil'; render(); window.scrollTo(0, 0);
  }

  /* ---------- jendela soal ---------- */
  function opsiHtml(s) {
    var q = s.q, peta = s.peta;
    if (q.t === 'bs') {
      return '<div style="display:flex;gap:10px;">' +
        '<button type="button" id="gq-opt-ut-b1" class="ut-op" style="text-align:center;font-size:16px;font-weight:900;min-height:60px;" onclick="Tangga.pilihBS(true)">✅ Benar</button>' +
        '<button type="button" id="gq-opt-ut-b0" class="ut-op" style="text-align:center;font-size:16px;font-weight:900;min-height:60px;" onclick="Tangga.pilihBS(false)">❌ Salah</button></div>';
    }
    var kmp = q.t === 'pgk';
    return s.opts.map(function (o, i) {
      return '<button type="button" id="gq-opt-ut-o' + i + '" class="ut-op" onclick="Tangga.' + (kmp ? 'centang' : 'pilih') + '(' + i + ')">' +
        (kmp ? '<span class="ut-cb" style="margin-right:6px;">☐</span>' : '<b>' + 'ABCD'[i] + '.</b> ') + rich(o.t, peta) + '</button>';
    }).join('') + (kmp ? '<button type="button" id="gq-opt-ut-jwb" class="ut-big" disabled style="background:#4f46e5;color:#fff;opacity:.5;margin:2px 0 0;" onclick="Tangga.jawabPGK()">✅ JAWAB</button>' : '');
  }
  function bukaSoal(s, k, idx) {
    tutupSoal();
    var q = k.q, pm = s.pemain[s.giliran];
    s.q = q; s.sq = idx; s.fase = 'soal'; s.terjawab = false; s.pilih = []; s.benarJwb = false;
    if (q.t === 'pg') s.opts = acak([{ t: q.a, ok: true }].concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    else if (q.t === 'pgk') s.opts = acak(q.c.map(function (x) { return { t: x, ok: true }; }).concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    else s.opts = [];
    var jenis = q.t === 'pg' ? 'Pilihan Ganda' : q.t === 'pgk' ? 'Pilihan Ganda Kompleks • pilih 2 jawaban' : 'Benar atau Salah';
    var o = document.createElement('div'); o.id = 'gq-ut-q'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.88);z-index:99980;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:94vh;overflow-y:auto;border-radius:22px;padding:16px;box-sizing:border-box;animation:ut-pop .28s ease;">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;"><div class="ut-qa" style="flex:0 0 auto;width:48px;height:48px;border-radius:50%;background:' + pm.c + ';border:4px solid #fff;box-shadow:0 0 0 2px ' + pm.c + ';"></div>' +
      '<div style="min-width:0;"><div class="ut-qn" style="font-size:15px;font-weight:900;word-break:break-word;">' + esc(pm.n) + '</div><div class="ut-qj" style="font-size:13px;font-weight:900;color:#4338ca;">' + jenis + '</div></div></div>' +
      (s.g.waktu > 0 ? '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;"><div style="font-size:18px;">⏱</div><div style="flex:1;height:12px;background:#e2e8f0;border-radius:99px;overflow:hidden;"><div id="ut-fill" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;"></div></div><b id="ut-tt" style="min-width:28px;text-align:right;">' + s.g.waktu + '</b></div>' : '') +
      '<div class="ut-qt" style="font-size:16px;font-weight:800;line-height:1.5;margin-bottom:14px;word-break:break-word;">' + rich(q.q, s.peta) + '</div>' +
      '<div id="ut-opsi">' + opsiHtml(s) + '</div><div id="ut-umpan"></div></div>';
    document.body.appendChild(o);
    mulaiWaktu(s);
  }
  function mulaiWaktu(s) {
    var w = s.g.waktu; if (!(w > 0)) return;
    var t0 = performance.now(), tt = -1, wr = '';
    (function lp() {
      var f = $('ut-fill'), t = $('ut-tt');
      if (P !== s || s.terjawab || !f) return;
      var sisa = w - (performance.now() - t0) / 1000;
      if (sisa <= 0) { tandai(s, false, true); return; }
      var c = sisa <= 3 ? '#f43f5e' : sisa <= w / 2 ? '#fb923c' : '#34d399';
      f.style.transform = 'scaleX(' + (sisa / w) + ')'; if (wr !== c) { wr = c; f.style.background = c; }
      var n = Math.ceil(sisa); if (tt !== n) { tt = n; if (t) t.textContent = n; if (n <= 3) bunyi('tik'); }
      s.raf = requestAnimationFrame(lp);
    })();
  }
  function pilih(i) {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pg' || !s.opts[i]) return;
    s.pilih = [i]; tandai(s, s.opts[i].ok);
  }
  function pilihBS(v) {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'bs') return;
    s.pilih = [v ? 1 : 0]; tandai(s, !!v === s.q.ans);
  }
  function centang(i) {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pgk' || !s.opts[i]) return;
    var k = s.pilih.indexOf(i);
    if (k >= 0) s.pilih.splice(k, 1); else { s.pilih.push(i); if (s.pilih.length > 2) s.pilih.shift(); }
    bunyi('klik');
    s.opts.forEach(function (o, n) {
      var b = $('gq-opt-ut-o' + n); if (!b) return;
      var on = s.pilih.indexOf(n) >= 0; b.className = 'ut-op' + (on ? ' on' : '');
      var m = b.querySelector('.ut-cb'); if (m) m.textContent = on ? '☑' : '☐';
    });
    var j = $('gq-opt-ut-jwb'); if (j) { var ok = s.pilih.length === 2; j.disabled = !ok; j.style.opacity = ok ? '1' : '.5'; }
  }
  function jawabPGK() {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pgk' || s.pilih.length !== 2) return;
    tandai(s, s.pilih.every(function (i) { return s.opts[i].ok; }));
  }
  function tandai(s, benar, habis) {
    if (s.terjawab) return;
    if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    s.terjawab = true; s.benarJwb = benar; bunyi(benar ? 'benar' : 'salah');
    var q = s.q, kunci = !!s.g.kunci;
    var hijau = function (b) { b.style.background = '#bbf7d0'; b.style.borderColor = '#16a34a'; };
    var merah = function (b) { b.style.background = '#fecaca'; b.style.borderColor = '#dc2626'; };
    if (q.t === 'bs') {
      [1, 0].forEach(function (v) {
        var b = $('gq-opt-ut-b' + v); if (!b) return; b.disabled = true;
        if (s.pilih[0] === v) { if (benar) hijau(b); else merah(b); }
        else if (!benar && kunci && ((v === 1) === q.ans)) hijau(b);
        else b.style.opacity = '.55';
      });
    } else {
      s.opts.forEach(function (o, n) {
        var b = $('gq-opt-ut-o' + n); if (!b) return; b.disabled = true;
        if (s.pilih.indexOf(n) >= 0) { if (o.ok) hijau(b); else merah(b); }
        else if (o.ok && !benar && kunci) hijau(b);
        else b.style.opacity = '.6';
      });
      var j = $('gq-opt-ut-jwb'); if (j) j.remove();
    }
    var kunciTeks = !benar && kunci ? '<div style="margin-top:6px;font-size:13px;font-weight:700;">Jawaban benar: ' + esc(q.t === 'pg' ? q.a : q.t === 'pgk' ? q.c.join(' dan ') : (q.ans ? 'Benar' : 'Salah')) + '</div>' : '';
    var u = $('ut-umpan'); if (!u) return;
    u.innerHTML = '<div style="margin:6px 0 10px;padding:12px;border-radius:14px;text-align:center;font-weight:900;font-size:15px;line-height:1.4;' + (benar ? 'background:#dcfce7;color:#166534;' : 'background:#fee2e2;color:#991b1b;') + '">' +
      (benar ? '✅ Benar! ' + esc(s.pemain[s.giliran].n) + ' tetap di kotak ini' : (habis ? '⏰ Waktu habis. ' : '❌ Belum tepat. ') + esc(s.pemain[s.giliran].n) + ' turun 2 baris ⬇️') + kunciTeks + '</div>' +
      '<button type="button" id="gq-opt-ut-lanjut" class="ut-big" style="background:linear-gradient(135deg,#4f46e5,#4338ca);color:#fff;margin:0;" onclick="Tangga.lanjut()">' + 'Lanjut ▶' + '</button>';
    try { u.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function lanjut() {
    var s = P; if (!s || !s.terjawab || !s.q || s.fase !== 'soal') return;
    var p = s.pemain[s.giliran], k = s.kotak[s.sq], ok = s.benarJwb;
    tutupSoal(); s.q = null; s.terjawab = false; s.fase = 'gerak';
    if (k) { if (s.g.ulang) { if (!s.deck.length) s.deck = acak(s.semua); k.q = s.deck.pop(); } else k.used = true; }
    var tb = [];
    if (!ok) { p.pos = turun(p.pos); tb = tabrak(s, p); }
    if (ok) p.benar++; else p.salah++;
    bunyi(ok ? 'benar' : 'turun');
    s.pesan = (ok ? '✅ <b>' + esc(p.n) + '</b> tetap di kotak ' + p.pos : '⬇️ <b>' + esc(p.n) + '</b> turun ke kotak ' + p.pos) + (tb.length ? '<br>' + tb.join('<br>') : '');
    render();
    s.timer = setTimeout(function () { s.timer = 0; if (P !== s) return; if (p.pos >= s.N) menang(s); else giliranBerikut(s); }, tb.length ? 1600 : 1000);
  }

  /* ---------- editor ---------- */
  function teksSemua() { return ['ut-pg', 'ut-pgk', 'ut-bs'].map(function (i) { var e = $(i); return e ? e.value : ''; }).join('\n'); }
  function ukur() {
    var kol = parseInt(($('ut-kol') || {}).value, 10), bar = parseInt(($('ut-bar') || {}).value, 10);
    return { kol: Math.max(4, Math.min(10, kol || 8)), bar: Math.max(4, Math.min(10, bar || 8)) };
  }
  function info() {
    var e = $('ut-info'); if (!e) return;
    var S = semuaSoal({ pg: $('ut-pg').value, pgk: $('ut-pgk').value, bs: $('ut-bs').value }), n = S.list.length, peta = petaGambar(V.g), u = ukur(), N = u.kol * u.bar, maks = N - 2;
    var hilang = namaGambar(teksSemua()).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n && n <= maks ? '#059669' : '#dc2626') + ';">Soal valid: PG ' + S.n[0] + ' • Kompleks ' + S.n[1] + ' • B/S ' + S.n[2] + ' = ' + n + (n > maks ? ' (maks. ' + maks + ' untuk papan ini)' : n ? ' ✅' : '') + '</div>' +
      '<div style="margin-top:3px;color:#475569;">Papan ' + u.kol + ' × ' + u.bar + ' = ' + N + ' kotak (maks. ' + maks + ' soal)</div>';
    if (S.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + S.rusak + ' baris belum valid dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('ut-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar(teksSemua()).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Tangga.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Tangga'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('ut-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
    if (!nama) { alert('Tulis dulu nama singkat gambarnya (contoh: kucing) sebelum memilih foto!'); input.value = ''; return; }
    var f = input.files && input.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function (e) {
      var im = new Image();
      im.onload = function () {
        var cv = document.createElement('canvas'), mw = 1000, sk = im.width > mw ? mw / im.width : 1;
        cv.width = Math.max(1, Math.round(im.width * sk)); cv.height = Math.max(1, Math.round(im.height * sk));
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        catatGambar(nama, cv.toDataURL('image/webp', 0.85));
        if (ni) ni.value = ''; input.value = ''; daftarGambar(); info(); bunyi('benar');
      };
      im.onerror = function () { alert('File ini tidak bisa dibaca sebagai gambar.'); input.value = ''; };
      im.src = e.target.result;
    };
    r.readAsDataURL(f);
  }
  function dariBank() {
    if (!window.Bank || !window.Bank.pilihGambar) { alert('Bank Gambar belum tersedia.'); return; }
    window.Bank.pilihGambar(function (g) {
      if (!g || !g.data) return;
      var peta = bankPeta(), nama = '';
      Object.keys(peta).forEach(function (k) { if (!nama && peta[k] === g.data) nama = k; });
      if (!nama) nama = String(g.nama || g.name || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (!nama) nama = 'gbr_' + Date.now().toString(36).slice(-5);
      if (peta[nama] !== g.data) catatGambar(nama, g.data); else V.baru[nama] = true;
      sisip(nama); daftarGambar(); info();
    });
  }
  function sisip(nama) {
    var e = $(V.fokus) || $('ut-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('ut-pg').value, pgk = $('ut-pgk').value, bs = $('ut-bs').value, u = ukur(), N = u.kol * u.bar;
    var S = semuaSoal({ pg: pg, pgk: pgk, bs: bs }), n = S.list.length;
    if (!n) { alert('Belum ada soal yang valid. Isi minimal satu soal pada salah satu jenis.'); return; }
    if (n > N - 2) { alert('Papan ' + u.kol + '×' + u.bar + ' hanya muat ' + (N - 2) + ' soal. Kurangi ' + (n - (N - 2)) + ' soal atau perbesar papan (maks. 10×10).'); return; }
    if (S.rusak && !confirm(S.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('ut'), best: 0, dek: V.dek || '' }; games.push(g); }
    g.judul = $('ut-judul').value.trim().slice(0, 60) || 'Ular Tangga ' + games.length;
    g.pg = pg; g.pgk = pgk; g.bs = bs; g.kunci = !!$('ut-kunci').checked; g.ulang = !!$('ut-ulang').checked; g.kol = u.kol; g.bar = u.bar;
    var w = parseInt($('ut-waktu').value, 10); g.waktu = isNaN(w) ? 0 : Math.max(0, Math.min(300, w));
    var own = {}; namaGambar([pg, pgk, bs].join('\n')).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }

  /* ---------- dialog, ekspor, impor ---------- */
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-ut-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-ut-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="ut-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar([g.pg, g.pgk, g.bs].join('\n')).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    return { judul: g.judul, pg: g.pg || '', pgk: g.pgk || '', bs: g.bs || '', kunci: !!g.kunci, ulang: !!g.ulang, waktu: g.waktu || 0, kol: g.kol || 8, bar: g.bar || 8, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="ut-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="ut-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (UTG-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'TANGGA_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('UTG-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
  }
  function ekspor(id) {
    if (!id) { dialogEkspor('Semua game dan dek', 'SEMUA', paket(deks, games, '')); return; }
    var g = cari(id); if (g) dialogEkspor(g.judul, g.judul, { tipe: TIPE, dek: [], games: [satu(g, '')] });
  }
  function eksporDek(id) {
    var d = dekById(id); if (!d) return;
    var s = d.nama.split('::'); s.pop();
    dialogEkspor(pendek(d), pendek(d), paket(pohon(d), gameDalam(d), s.length ? s.join('::') + '::' : ''));
  }
  function bersih(x) {
    if (!x || typeof x.judul !== 'string') return null;
    var f = function (v) { return typeof v === 'string' ? v.slice(0, 60000) : ''; };
    var g = { id: idBaru('ut'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Ular Tangga', pg: f(x.pg), pgk: f(x.pgk), bs: f(x.bs), kunci: !!x.kunci, ulang: !!x.ulang, waktu: Math.max(0, Math.min(300, parseInt(x.waktu, 10) || 0)), kol: Math.max(4, Math.min(10, parseInt(x.kol, 10) || 8)), bar: Math.max(4, Math.min(10, parseInt(x.bar, 10) || 8)), best: 0, gambar: {} };
    if (!semuaSoal(g).list.length) return null;
    var bank = bankPeta();
    if (x.gambar && typeof x.gambar === 'object') Object.keys(x.gambar).forEach(function (k) {
      var nm = String(k).toLowerCase(), u = x.gambar[k];
      if (/^[a-z0-9_\-]{1,40}$/.test(nm) && typeof u === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u) && bank[nm] !== u) g.gambar[nm] = u;
    });
    return g;
  }
  function proses(teks) {
    try {
      teks = String(teks || '').trim();
      if (teks.indexOf('UTG-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-ut-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Ular Tangga.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="ut-kode" class="ut-in" rows="3" placeholder="Tempel kode UTG-... di sini"></textarea>' +
      '<button type="button" class="ut-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="ut-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('ut-kode').value); };
    o.querySelector('[data-k=p]').onchange = function () { var f = this.files && this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { proses(r.result); }; r.readAsText(f); };
  }
  function hapus(id) {
    var g = cari(id), i = games.indexOf(g); if (!g) return;
    var aksi = function () { games.splice(i, 1); simpan(); bunyi('hapus'); render(); };
    if (typeof gqHapusAman === 'function') gqHapusAman({ judul: 'Hapus game?', pesan: '"' + g.judul + '" akan dihapus.', aksi: aksi, sukses: 'Game dihapus.', pulihkan: function () { games.splice(i, 0, g); simpan(); render(); } });
    else if (confirm('Hapus game "' + g.judul + '"?')) aksi();
  }

  /* ---------- kelola dek: baru, ubah nama, pindah, hapus ---------- */
  function dialogNama(judul, awal, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<input id="ut-nama" class="ut-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="ut-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('ut-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="ut-tujuan" class="ut-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="ut-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('ut-tujuan').value; o.remove(); ok(v); };
  }
  function dekBaru() {
    var cur = V.dek ? dekById(V.dek) : null;
    dialogNama('📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru', '', function (n) {
      var full = (cur ? cur.nama + '::' : '') + n;
      if (deks.some(function (x) { return x.nama === full; })) { alert('Nama itu sudah dipakai di sini.'); return; }
      deks.push({ id: idBaru('sd'), nama: full }); simpan(); render();
    });
  }
  function menuDek(id) {
    var d = dekById(id); if (!d) return;
    var tb = function (k, t, gaya) { return '<button type="button" class="ut-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;word-break:break-word;">📂 ' + esc(pendek(d)) + '</div>' +
      tb('n', '✏️ Ubah Nama') + tb('p', '📂 Pindahkan') + tb('e', '📤 Ekspor Dek Ini') + tb('h', '🗑️ Hapus Dek', 'background:#fee2e2;color:#b91c1c;'));
    o.querySelector('[data-k=n]').onclick = function () { o.remove(); ubahNama(id); };
    o.querySelector('[data-k=p]').onclick = function () { o.remove(); pindahDek(id); };
    o.querySelector('[data-k=e]').onclick = function () { o.remove(); eksporDek(id); };
    o.querySelector('[data-k=h]').onclick = function () { o.remove(); hapusDek(id); };
  }
  function ubahNama(id) {
    var d = dekById(id); if (!d) return;
    dialogNama('✏️ Ubah Nama', pendek(d), function (n) {
      var s = d.nama.split('::'); s[s.length - 1] = n; var baru = s.join('::');
      if (baru === d.nama) return;
      if (deks.some(function (x) { return x.nama === baru; })) { alert('Nama itu sudah dipakai di sini.'); return; }
      gantiAwalan(d.nama, baru); simpan(); render();
    });
  }
  function pindahDek(id) {
    var d = dekById(id); if (!d) return;
    var ind = indukDari(d);
    dialogPilihDek('📂 Pindahkan "' + esc(pendek(d)) + '" ke...', d, ind ? ind.id : '', function (v) {
      var t = v ? dekById(v) : null, baru = (t ? t.nama + '::' : '') + pendek(d);
      if (baru === d.nama) return;
      if (deks.some(function (x) { return x.nama === baru; })) { alert('Di tujuan sudah ada dek bernama sama.'); return; }
      gantiAwalan(d.nama, baru); simpan(); render();
    });
  }
  function pindahGame(id) {
    var g = cari(id); if (!g) return;
    dialogPilihDek('📂 Pindahkan game ke...', null, g.dek || '', function (v) { g.dek = v; simpan(); render(); });
  }
  function hapusDek(id) {
    var d = dekById(id); if (!d) return;
    var ids = pohon(d).map(function (x) { return x.id; }), jg = gameDalam(d).length, jd = ids.length - 1, ind = indukDari(d);
    var dekLama = deks.slice(), gameLama = games.slice();
    var aksi = function () {
      deks = deks.filter(function (x) { return ids.indexOf(x.id) < 0; });
      games = games.filter(function (g) { return ids.indexOf(g.dek) < 0; });
      if (ids.indexOf(V.dek) >= 0) V.dek = ind ? ind.id : null;
      simpan(); bunyi('hapus'); render();
    };
    var pesan = 'Dek "' + pendek(d) + '" beserta ' + jd + ' subdek dan ' + jg + ' game di dalamnya akan dihapus.';
    if (typeof gqHapusAman === 'function') gqHapusAman({ judul: 'Hapus dek?', pesan: pesan, aksi: aksi, sukses: 'Dek dihapus.', pulihkan: function () { deks = dekLama; games = gameLama; simpan(); render(); } });
    else if (confirm(pesan)) aksi();
  }

  /* ---------- API & kaitan ke menu Games ---------- */
  window.Tangga = { gqTerima: function (t) { V.dek = null; proses(t); }, gqPaket: function (id) { var g = cari(id); return g ? { tipe: TIPE, dek: [], games: [satu(g, '')] } : null; }, gqDaftar: function () { return games.map(function (g) { return { id: g.id, judul: g.judul }; }); }, gqHapus: function (id) { games = games.filter(function (g) { return g.id !== id; }); simpan(); }, 
    buka: function () { stop(); tutupSoal(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { stop(); tutupSoal(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { stop(); tutupSoal(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      stop(); tutupSoal();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', pgk: g.pgk || '', bs: g.bs || '', kunci: !!g.kunci, ulang: !!g.ulang, waktu: g.waktu || 0, kol: g.kol || 8, bar: g.bar || 8, gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', pgk: '', bs: '', kunci: false, ulang: false, waktu: 20, kol: 8, bar: 8, gambar: {} };
      V.baru = {}; V.fokus = 'ut-pg'; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    segar: function () { render(); }, simpan: simpanEdit, info: info, fokus: function (id) { V.fokus = id; },
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    main: dialogMain, lempar: lempar, tebak: tebak, ulangi: ulangi, pilih: pilih, pilihBS: pilihBS, centang: centang, jawabPGK: jawabPGK, lanjut: lanjut,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function (k) { salin(PROMPTS[k] || PROMPTS.pg, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); },
    keluar: function () { stop(); tutupSoal(); V.v = 'daftar'; render(); window.scrollTo(0, 0); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { stop(); tutupSoal(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { stop(); tutupSoal(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  /* kartu di menu Games (tanpa mengubah games.js) */
  function kartuHub() {
    var el = $('gq-games'); if (!el || $('ut-kartu-hub')) return;
    var susun = el.querySelector('[onclick*="Susun.buka"]'); if (!susun) return;
    var d = document.createElement('div'); d.id = 'ut-kartu-hub'; d.setAttribute('onclick', 'window.Tangga&&Tangga.buka()');
    d.style.cssText = 'cursor:pointer;background:linear-gradient(135deg,#059669,#0f766e);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;';
    d.innerHTML = '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;">🪜</div><div style="font-size:30px;">🪜</div>' +
      '<div style="font-size:20px;font-weight:900;margin:4px 0;">Ular Tangga Kuis</div>' +
      '<div style="font-size:13px;opacity:.92;line-height:1.45;">Lempar dadu bergantian (2 sampai 4 pemain). Kotak ❓ berisi soal: benar tetap di kotak, salah turun 2 baris. Kalau mendarat di kotak lawan, lawan turun 1 baris (dari baris 1 kembali ke Start). Siapa cepat sampai 🏁 menang.</div>' +
      '<div style="display:inline-block;background:#fff;color:#0f766e;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Buka ▶</div>';
    susun.parentNode.insertBefore(d, susun.nextSibling);
  }
  var gm = $('gq-games'); if (gm) new MutationObserver(kartuHub).observe(gm, { childList: true });


  /* tema terang/gelap: latar per-game (sama seperti game lain) */
  (function () {
    var a = '#059669', b = '#0f766e', q = 'body:has(#gq-tangga.gq-active)::before', L = 'html:not([data-theme="dark"]) ';
    function r(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(','); }
    var st = document.createElement('style');
    st.textContent = 'html[data-theme="dark"] ' + q + '{background:radial-gradient(110% 60% at 50% -8%,rgba(' + r(a) + ',.42) 0,transparent 62%),radial-gradient(80% 50% at 100% 100%,rgba(' + r(b) + ',.5) 0,transparent 60%),#090c18 !important;}' +
      q + '{background:linear-gradient(160deg,' + b + ' 0%,' + a + ' 70%,' + a + ' 130%);}';
    document.head.appendChild(st);
  })();
  muat(); pasangCss(); buatLayar(); kartuHub();
})();
