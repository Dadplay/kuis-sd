/* DUEL BOS: tim melawan bos dengan menjawab soal, kartu bantuan antar soal, jurus pamungkas. Muat SETELAH menara.js. */
(function () {
  'use strict';
  var K = 'gq_db_games_v1', K2 = 'gq_db_dek_v1', ID = 'gq-duel', TIPE = 'DUEL_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, fokus: 'db-pg' }, P = null;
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
    zonk: function () { derau(0, 0.5, 0.2, 2200, 150); nada(140, 0, 0.5, 'sawtooth', 0.14, 50); },
    pukul: function () { derau(0, 0.18, 0.2, 3000, 300); nada(220, 0, 0.18, 'square', 0.1, 90); nada(660, 0.05, 0.12, 'triangle', 0.14); },
    jurus: function () { derau(0, 0.5, 0.22, 4000, 200); [392, 523, 659, 784, 1046].forEach(function (f, i) { nada(f, i * 0.07, 0.18, 'triangle', 0.18); }); },
    turun: function () { [440, 330, 220].forEach(function (f, i) { nada(f, i * 0.09, 0.14, 'sawtooth', 0.1); }); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-db-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-db-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-db-dlg')) klik(e); });


  /* ---------- pengaturan game (nilai bawaan + batas) ---------- */
  function ang(v, lo, hi, def) { var n = parseInt(v, 10); if (isNaN(n)) n = def; return Math.max(lo, Math.min(hi, n)); }
  function atur(x) {
    x = x || {};
    return { bos: ang(x.bos, 1, 5, 3), pukul: ang(x.pukul, 3, 20, 6), nyawa: ang(x.nyawa, 1, 9, 5), waktu: ang(x.waktu, 0, 300, 20), kartu: String(x.kartu) === '0' ? 0 : 1, kunci: !!x.kunci };
  }
  var BOS = [['🐉', 'Naga Api'], ['👹', 'Raksasa Marah'], ['🤖', 'Robot Gila'], ['🦖', 'Dino Rakus'], ['🧟', 'Zombi Lapar'], ['👾', 'Alien Jahil'], ['🐙', 'Gurita Raksasa'], ['🦂', 'Kalajengking']];
  var PU = { ganda: ['⚔️', 'Serangan Ganda', 'Damage ×2 di soal ini'], perisai: ['🛡️', 'Perisai', 'Salah tidak mengurangi nyawa'], lima: ['🔍', '50:50', 'Jawaban salah dibuang'], pulih: ['❤️', 'Pulih', '+1 nyawa tim'], waktu: ['⏱️', 'Waktu +10', 'Tambah 10 detik'] };
  var WP = ['#dc2626', '#2563eb', '#16a34a', '#d97706'];
  /* HP kelas bawah: matikan animasi yang berulang terus */
  var lite = false;
  try { lite = (navigator.hardwareConcurrency || 8) <= 6 || (navigator.deviceMemory || 4) <= 3 || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches); } catch (e) {}

  function pasangCss() {
    var st = document.createElement('style');
    st.textContent = [
      '.db-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}',
      '.db-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;font-family:inherit;}',
      '.db-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}',
      '.db-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}',
      '.db-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}',
      '.db-op{width:100%;text-align:left;min-height:52px;border:2px solid var(--k-line,#c7d2fe);border-radius:14px;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);font-size:14px;font-weight:700;padding:10px 12px;margin-bottom:8px;cursor:pointer;font-family:inherit;}',
      '.db-op.on{border-color:#7c3aed;background:var(--k-acsoft,#f3e8ff);}',
      '.db-wrap{max-width:560px;margin:0 auto;color:var(--k-tx,#1e1b4b);}',
      '.db-jd{font-size:13px;font-weight:900;margin:4px 4px 8px;word-break:break-word;color:var(--k-strong,#1e1b4b);}',
      '.db-pl{display:flex;gap:6px;margin:0 0 8px;}',
      '.db-p{flex:1;min-width:0;border-radius:14px;padding:6px 4px;text-align:center;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border:2px solid var(--k-line,#e2e8f0);font-size:11px;line-height:1.35;}',
      '.db-p b{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.db-p.on{border-color:var(--pc);box-shadow:0 0 0 2px var(--pc);}.db-p.out{opacity:.45;}',
      '.db-wide{max-width:1180px !important;min-height:calc(100vh - 270px);display:flex;flex-direction:column;}.db-mid{flex:1;display:flex;flex-direction:column;justify-content:center;}',
      '.db-bar{display:flex;align-items:center;gap:10px;margin:0 0 8px;}.db-bar .top-nav-home{margin:0;min-height:40px;padding:0 14px;white-space:nowrap;flex:0 0 auto;}',
      '.db-bar .db-jd{flex:1;min-width:0;margin:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.db-hd{display:flex;align-items:center;gap:12px;flex:0 0 auto;background:linear-gradient(135deg,#7c3aed,#d97706);color:#fff;border-radius:14px;padding:5px 14px;}',
      '.db-hd small{display:block;font-size:9.5px;font-weight:800;opacity:.85;letter-spacing:.08em;}.db-hd b{font-size:20px;font-weight:900;line-height:1;}',
      '.db-hr{display:flex;gap:10px;align-items:center;font-size:13px;font-weight:900;white-space:nowrap;}',
      '.db-tw{display:flex;flex-direction:row;gap:6px;padding:6px;margin:0 0 8px;border-radius:16px;background:var(--k-s1,#fff);border:1px solid var(--k-line,#e2e8f0);}',
      '.db-fl{min-height:34px;flex:1;min-width:0;border-radius:9px;display:flex;align-items:center;justify-content:center;gap:1px;font-size:12px;font-weight:900;background:var(--k-s2,#eef2ff);color:var(--k-mut,#64748b);}',
      '.db-fl.aman{background:#dbeafe;color:#1d4ed8;}.db-fl.done{background:#bbf7d0;color:#166534;}.db-fl.top{background:#fde68a;color:#78350f;}',
      '.db-fl.now{background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;transform:scale(1.08);box-shadow:0 3px 8px rgba(234,88,12,.5);}',
      '.db-inf{font-size:12.5px;font-weight:800;line-height:1.3;text-align:center;margin:0 0 8px;color:var(--k-tx,#1e1b4b);}',
      '.db-inf.am{color:#1d4ed8;}',
      '.db-cs{display:grid;gap:12px;perspective:1000px;}',
      '.db-cs.kunci{pointer-events:none;}',
      '.db-c{position:relative;aspect-ratio:3/4;width:min(100%,calc((100vh - 290px) * .75));min-width:0;justify-self:center;padding:0;border:0;background:none;cursor:pointer;font-family:inherit;-webkit-tap-highlight-color:transparent;animation:db-masuk .35s ease both;animation-delay:var(--d,0s);}',
      '.db-ci{position:absolute;inset:0;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,1.25,.5,1);transition-delay:var(--td,0s);}',
      '.db-c.flip .db-ci{transform:rotateY(180deg);}',
      '.db-c:active:not(.flip) .db-ci{transform:scale(.95);}',
      '.db-f{position:absolute;inset:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:0 5px 0 rgba(0,0,0,.25);}',
      '.db-f i{font-style:normal;font-size:clamp(28px,min(6vw,9vh),64px);line-height:1;}.db-f small{font-size:11px;font-weight:900;letter-spacing:.06em;}',
      '.db-dep{overflow:hidden;color:#fcd34d;border:2px solid #f5c26b;background:radial-gradient(120% 70% at 50% 0%,rgba(139,92,246,.5),transparent 62%),repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 2px,transparent 2px 12px),linear-gradient(165deg,#1e1b4b,#0a0a1c 72%);box-shadow:inset 0 0 0 5px #0a0a1c,inset 0 0 0 6.5px rgba(245,194,107,.5),0 8px 22px rgba(0,0,0,.4),0 0 20px rgba(245,158,11,.16);}',
      '.db-dep b{position:relative;z-index:1;font-size:clamp(34px,min(7vw,11vh),84px);font-weight:900;line-height:1;text-shadow:0 0 18px rgba(251,191,36,.6),0 3px 0 rgba(0,0,0,.4);}',
      '.db-dep u{position:absolute;z-index:1;left:12%;top:8%;text-decoration:none;font-size:clamp(11px,2.2vh,16px);font-weight:900;color:#c4b5fd;opacity:.9;}',
      '.db-dep::before{content:"";position:absolute;width:52%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(245,194,107,.22),transparent 68%);}',
      '.db-dep::after{content:"";position:absolute;top:0;bottom:0;left:-70%;width:50%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.16),transparent);transform:translateX(0) skewX(-18deg);will-change:transform;animation:db-kilau 3.6s ease-in-out infinite;animation-delay:var(--d,0s);}',
      '@keyframes db-kilau{0%{transform:translateX(0) skewX(-18deg)}55%,100%{transform:translateX(420%) skewX(-18deg)}}',
      '@media (hover:hover){.db-c:hover:not(.flip) .db-ci{transform:translateY(-6px)}}',
      '.db-bel{transform:rotateY(180deg);-webkit-transform:rotateY(180deg);border:2px solid #fff;box-shadow:inset 0 0 0 5px rgba(0,0,0,.14),0 8px 22px rgba(0,0,0,.4);}',
      '.db-bel.z{background:linear-gradient(145deg,#ef4444,#7f1d1d);color:#fff;}',
      '.db-bel.q{background:linear-gradient(145deg,#fde68a,#f59e0b);color:#78350f;}.db-bel.q.ul{background:linear-gradient(145deg,#bfdbfe,#60a5fa);color:#1e3a8a;}',
      '.db-c.redup{opacity:.6;}.db-c.pilih .db-f{box-shadow:0 0 0 4px #fde047,0 5px 0 rgba(0,0,0,.25);}',
      '.db-ps{margin-top:10px;min-height:40px;padding:8px 12px;border-radius:14px;text-align:center;font-size:13px;font-weight:800;line-height:1.4;word-break:break-word;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border:1px solid var(--k-line,#e2e8f0);}',
      '.db-sh{animation:db-gtr .5s ease;}',
      '@keyframes db-masuk{from{opacity:0;transform:translateY(14px) scale(.92)}to{opacity:1;transform:none}}',
      '@keyframes db-gtr{20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}',
      '@keyframes db-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}',
      '@keyframes db-apung{50%{transform:translateY(-4px)}}',
      '.db-lite .db-c,.db-lite .db-sh{animation:none;}.db-lite .db-dep::after,.db-lite .db-dep::before{display:none;}.db-lite .db-dep{box-shadow:inset 0 0 0 5px #0a0a1c,inset 0 0 0 6.5px rgba(245,194,107,.5);}.db-lite .db-dep b{text-shadow:none;}.db-lite .db-bel{box-shadow:none;}.db-lite .db-f,.db-lite .db-fl.now{box-shadow:none;}.db-lite .db-ci{transition-duration:.35s;}',
      '.db-cf{position:relative;height:0;}.db-cf i{position:absolute;left:var(--x);top:0;width:9px;height:14px;border-radius:2px;background:var(--cl);animation:db-jtuh 1.8s ease-in forwards;animation-delay:var(--dl);opacity:0;}',
      '@keyframes db-jtuh{0%{opacity:1;transform:translateY(0) rotate(0)}100%{opacity:0;transform:translateY(260px) rotate(540deg)}}',
      '.db-hs{display:flex;align-items:center;gap:10px;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border:1px solid var(--k-line,#e2e8f0);border-radius:16px;padding:10px 12px;margin-bottom:8px;}',
      '@media (min-width:720px){.db-wrap{max-width:640px}.db-fl{font-size:14px;min-height:38px}}',
      '@media (max-width:560px){.db-bar{flex-wrap:wrap}.db-bar .db-jd{order:3;flex-basis:100%}.db-hd{margin-left:auto}.db-c{width:100%}}',
      '@media (prefers-reduced-motion:reduce){.db-c,.db-sh,.db-cf i,.db-dep::after{animation:none}.db-ci{transition:none}}',
      'html:root body #gq-db-q > div{padding:20px !important;border-radius:26px !important;}',
      '#gq-db-q .db-qt{font-size:20px !important;line-height:1.45 !important;}#gq-db-q .db-op{font-size:16px;min-height:58px;}',
      '#gq-db-q img{max-height:260px !important;}'
    ,
      '.db-wide{max-width:1180px !important;}@media (max-width:1000px){.db-bar{padding-right:50px}}.db-hd span{font-size:13px;font-weight:900;white-space:nowrap;}.db-hd{background:linear-gradient(135deg,#dc2626,#6d28d9);}',
      '.db-arena{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:14px;align-items:stretch;}@media (max-aspect-ratio:1/1),(max-width:760px){.db-arena{grid-template-columns:1fr}}',
      '.db-bosbox{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;border-radius:22px;overflow:hidden;background:radial-gradient(100% 80% at 50% 35%,rgba(239,68,68,.3),transparent 70%),var(--k-s1,#fff);border:1px solid var(--k-line,#e2e8f0);}',
      '.db-bn{font-size:15px;font-weight:900;color:var(--k-strong,#1e1b4b);}',
      '.db-hpbar{position:relative;width:100%;height:22px;border-radius:99px;background:rgba(127,127,127,.28);overflow:hidden;}.db-hpbar i{position:absolute;inset:0;transform-origin:left;background:#22c55e;transition:transform .5s,background .3s;will-change:transform;}.db-hpbar b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.7);}',
      '.db-bos{font-size:clamp(64px,min(18vw,26vh),190px);line-height:1;animation:db-napas 2.8s ease-in-out infinite;}.db-bos b{display:block;font-weight:400;transition:transform .3s,opacity .5s,filter .5s;}',
      '.db-bos b.kena{animation:db-kena .5s;}.db-bos b.serang{animation:db-serang .5s;}.db-bos b.mati{transform:scale(.4) rotate(25deg);opacity:0;filter:grayscale(1);}',
      '@keyframes db-napas{50%{transform:translateY(-8px) scale(1.03)}}',
      '@keyframes db-kena{0%,100%{transform:none;filter:none}15%{transform:translateX(-16px) rotate(-6deg);filter:brightness(2.2) saturate(2)}45%{transform:translateX(14px) rotate(5deg)}75%{transform:translateX(-6px)}}',
      '@keyframes db-kena2{15%{transform:translateX(-14px)}45%{transform:translateX(12px)}75%{transform:translateX(-5px)}}',
      '@keyframes db-serang{40%{transform:scale(1.35) translateY(14px)}}',
      '.db-fl{position:absolute;left:50%;top:38%;font-style:normal;font-size:clamp(26px,5vh,44px);font-weight:900;pointer-events:none;animation:db-naik 1s ease-out forwards;white-space:nowrap;}.db-fl.ok{color:#fde047;text-shadow:0 2px 0 #b45309,0 0 12px rgba(250,204,21,.8);}.db-fl.no{color:#f87171;}',
      '@keyframes db-naik{0%{transform:translate(-50%,10px) scale(.6);opacity:0}20%{opacity:1;transform:translate(-50%,0) scale(1.2)}100%{transform:translate(-50%,-70px) scale(1);opacity:0}}',
      '.db-jr{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:900;letter-spacing:.08em;color:var(--k-mut,#64748b);}.db-jr span{width:34px;height:10px;border-radius:99px;background:rgba(127,127,127,.3);}.db-jr span.on{background:linear-gradient(90deg,#fbbf24,#f97316);box-shadow:0 0 8px rgba(251,191,36,.7);}.db-jr.pen{color:#f59e0b;}',
      '.db-panel{border-radius:22px;padding:14px;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border:1px solid var(--k-line,#e2e8f0);}',
      '.db-qh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-size:13px;font-weight:900;margin-bottom:8px;}.db-qh span{color:#7c3aed;}.db-pu{margin-left:auto;font-style:normal;background:rgba(251,191,36,.22);color:#b45309;border-radius:99px;padding:3px 10px;}',
      '.db-qt{font-size:clamp(15px,2.8vh,23px);font-weight:800;line-height:1.45;margin:0 0 12px;word-break:break-word;}',
      '.db-ops{display:grid;grid-template-columns:1fr 1fr;gap:8px;}.db-ops .db-op{margin:0;min-height:clamp(48px,9vh,84px);font-size:clamp(13px,2.3vh,19px);}.db-ops .db-big{grid-column:1/-1;margin:2px 0 0;}@media (max-width:520px){.db-ops{grid-template-columns:1fr}}',
      '.db-cs{display:grid;gap:12px;perspective:1000px;}.db-c{width:min(100%,calc((100vh - 380px) * .75));}',
      '.db-bel.u{background:linear-gradient(160deg,#fde68a,#d97706);color:#451a03;flex-direction:column;gap:4px;}.db-bel.u small{text-align:center;line-height:1.1;padding:0 6px;font-size:clamp(9px,1.8vh,13px);}',
      '.db-db-p{display:none}',
      '.db-lite .db-bos{animation:none;}.db-lite .db-bos b.kena{animation:db-kena2 .4s;}',
    ].join('');
    document.head.appendChild(st);
  }
  function buatLayar() {
    var app = $('gq-app'); if (!app || $(ID)) return;
    var s = document.createElement('section'); s.id = ID; s.className = 'gq-screen';
    s.style.cssText = 'padding:12px 8px 60px;box-sizing:border-box;max-width:100%;';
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
    return '<div style="display:flex;align-items:center;gap:12px;margin:2px 4px 14px;color:#fff;padding-right:48px;"><div style="font-size:34px;background:rgba(255,255,255,.18);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + ikon + '</div><div style="min-width:0;"><div style="font-size:22px;font-weight:900;line-height:1.1;word-break:break-word;">' + esc(judul) + '</div><div style="font-size:12.5px;opacity:.85;margin-top:3px;">' + esc(ket) + '</div></div></div>';
  }
  function back(fn, teks) { return '<button type="button" class="top-nav-home" onclick="' + fn + '">' + teks + '</button>'; }
  function render() {
    var el = $(ID); if (!el) return;
    el.classList.toggle('db-lite', lite);
    el.innerHTML = ({ daftar: rDaftar, edit: rEdit, main: rMain, hasil: rHasil }[V.v])();
    if (V.v === 'main' && P) { hud(P); var pn = $('db-panel'); if (pn) pn.innerHTML = P.ph || ''; }
    tombolSuara();
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-db' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null, ds = anak(cur), gl = gameDi(cur ? cur.id : ''), soal = 0;
    var gm = gl.map(function (g) {
      var S = semuaSoal(g), o = atur(g); soal += S.list.length;
      return { id: g.id, judul: g.judul, pin: g.pin, rek: g.best || 0, badge: g.best ? '🏆 Rekor ' + g.best + ' bos' : '', meta: S.list.length + ' soal (PG ' + S.n[0] + ' • Kompleks ' + S.n[1] + ' • B/S ' + S.n[2] + ') • ' + o.bos + ' bos • ' + o.nyawa + ' nyawa' };
    });
    return GameShell.daftar({
      ns: 'Duel', kode: 'db', ikon: '🐉', c: ['#ef4444', '#6d28d9'], rekor: true, inDek: !!cur, play: 'main',
      judul: cur ? pendek(cur) : 'Duel Bos', sub: cur ? cur.nama.replace(/::/g, ' › ') : 'Kalahkan bos bersama dengan jawaban benar',
      crumb: 'Games › Duel Bos' + (cur ? ' › ' + cur.nama.replace(/::/g, ' › ') : ''),
      back: cur ? "Duel.bukaDek('" + (ind ? ind.id : '') + "')" : 'bukaGames()',
      stat: [[gl.length, 'Game'], [ds.length, 'Subdek'], [soal, 'Soal']],
      dek: ds.map(function (d) { return { id: d.id, nama: pendek(d), info: (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game' }; }),
      games: gm
    });
  }

  /* ---------- editor ---------- */
  function kartuJenis(id, judul, ket, kunci, contoh, nilai) {
    return '<div class="db-card"><b style="font-size:13px;">' + judul + '</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">' + ket + '</div>' +
      '<textarea id="' + id + '" class="db-in" rows="5" style="resize:vertical;line-height:1.45;" placeholder="' + esc(contoh) + '" onfocus="Duel.fokus(\'' + id + '\')" oninput="Duel.info()">' + esc(nilai || '') + '</textarea>' +
      '<button type="button" class="db-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Duel.prompt(\'' + kunci + '\')">📋 Salin Prompt AI</button></div>';
  }
  function ket(t) { return '<div style="font-size:11px;color:#64748b;margin-top:6px;">' + t + '</div>'; }
  function pilihan(id, nilai, daftar) {
    return '<select id="' + id + '" class="db-in" onchange="Duel.info()">' + daftar.map(function (d) { return '<option value="' + d[0] + '"' + (String(nilai) === String(d[0]) ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</select>';
  }
  function angka(id, nilai, lo, hi, ph) { return '<input id="' + id + '" type="number" inputmode="numeric" min="' + lo + '" max="' + hi + '" class="db-in" value="' + nilai + '"' + (ph ? ' placeholder="' + ph + '"' : '') + ' oninput="Duel.info()">'; }
  function rEdit() {
    var g = V.g;
    return back('Duel.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Duel Bos' : 'Duel Bos Baru', 'Jawab benar untuk menyerang bos') +
      '<div class="db-card"><label class="db-lbl" style="margin-top:0;">Judul Game</label><input id="db-judul" class="db-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Duel Bos IPAS Bab 1"></div>' +
      '<div class="db-card"><b style="font-size:13px;">🐉 Bos dan Serangan</b>' +
      '<label class="db-lbl">Jumlah bos</label>' + pilihan('db-bos', g.bos, [[1, '1 bos'], [2, '2 bos'], [3, '3 bos'], [4, '4 bos'], [5, '5 bos']]) +
      ket('Bos muncul satu per satu, dan makin kuat. Tim yang menang harus mengalahkan semuanya.') +
      '<label class="db-lbl">Serangan benar untuk mengalahkan bos pertama</label>' + angka('db-pukul', g.pukul, 3, 20) +
      ket('Bos berikutnya butuh 1 serangan lebih banyak. Serangan Ganda ×2 dan Jurus Pamungkas ×3 mempercepat.') +
      '<label class="db-lbl">Kartu bantuan antar soal</label>' + pilihan('db-kartu', g.kartu, [[1, '🃏 Aktif: pilih 1 dari 3 kartu sebelum soal'], [0, '⛔ Mati: langsung soal']]) +
      ket('Isi kartu: ⚔️ Serangan Ganda, 🛡️ Perisai, 🔍 50:50, ❤️ Pulih, ⏱️ Waktu +10. Tiga kali jawaban benar beruntun mengisi Jurus Pamungkas ×3.') + '</div>' +
      '<div class="db-card"><b style="font-size:13px;">⏱️ Aturan Main</b>' +
      '<label class="db-lbl">Nyawa tim</label>' + angka('db-nyawa', g.nyawa, 1, 9) +
      ket('Jawaban salah mengurangi 1 nyawa (bos menyerang). Nyawa habis berarti tim kalah. Tiap bos kalah memulihkan 1 nyawa.') +
      '<label class="db-lbl">Waktu per soal (detik)</label>' + angka('db-waktu', g.waktu, 0, 300) +
      ket('Isi 0 untuk tanpa batas waktu. Jawab cepat memberi poin bonus. Kalau waktu habis, jawaban dianggap salah.') +
      '<label style="display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;"><input type="checkbox" id="db-kunci" style="width:22px;height:22px;flex:0 0 auto;"' + (g.kunci ? ' checked' : '') + '><span>Tampilkan jawaban benar saat pemain salah</span></label></div>' +
      '<div class="db-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam soal atau pilihan jawaban agar gambarnya muncul.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="db-img-nama" class="db-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="db-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Duel.unggahGambar(this)"></label></div>' +
      '<button type="button" class="db-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Duel.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="db-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      kartuJenis('db-pg', '1️⃣ Pilihan Ganda', 'Format: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 (satu soal per baris).', 'pg', 'Ibu kota Indonesia adalah | Jakarta | Bandung | Medan | Surabaya', g.pg) +
      kartuJenis('db-pgk', '2️⃣ Pilihan Ganda Kompleks (2 jawaban)', 'Format: Pertanyaan | Benar 1 | Benar 2 | Salah 1 | Salah 2. Pemain harus memilih kedua jawaban yang benar.', 'pgk', 'Dua contoh hewan herbivora adalah | Sapi | Kambing | Harimau | Elang', g.pgk) +
      kartuJenis('db-bs', '3️⃣ Benar atau Salah', 'Format: Pernyataan | B atau S (satu soal per baris).', 'bs', 'Matahari adalah sumber energi utama di bumi | B', g.bs) +
      '<div class="db-card"><div id="db-info" style="font-size:12px;font-weight:800;"></div><div style="font-size:11px;color:#64748b;margin-top:6px;">Tiap ronde memakai satu soal dari kumpulan ini secara acak tanpa pengulangan sampai semua soal terpakai. Baris yang diawali # diabaikan.</div></div>' +
      '<button type="button" class="db-big" style="background:linear-gradient(135deg,#8b5cf6,#d97706);color:#fff;" onclick="Duel.simpan()">💾 SIMPAN GAME</button>';
  }

  /* ---------- permainan ---------- */
  function stop() { if (!P) return; if (P.raf) { cancelAnimationFrame(P.raf); P.raf = 0; } if (P.timer) { clearTimeout(P.timer); P.timer = 0; } }
  function tutupSoal() { var o = $('gq-db-q'); if (o) o.remove(); }
  function setPesan(h) { if (P) P.pesan = h; var e = $('db-pesan'); if (e) e.innerHTML = h; }
  function isiPanel(h) { if (P) P.ph = h; var e = $('db-panel'); if (e) { e.innerHTML = h; e.scrollTop = 0; } }
  function hati(s) { var h = ''; for (var i = 0; i < s.g.nyawa; i++) h += i < s.nyawa ? '❤️' : '🖤'; return h; }
  function ambil(s) {
    if (!s.deck.length) s.deck = acak(s.semua);
    if (s.semua.length > 1 && s.last && s.deck[s.deck.length - 1] === s.last) s.deck.unshift(s.deck.pop());
    s.last = s.deck.pop(); return s.last;
  }
  function hud(s) {
    var e = $('db-hud'), r = s.hpMax ? s.hp / s.hpMax : 0, h = $('db-hp'), t = $('db-hpt'), j = $('db-jr'), pl = $('db-pl');
    if (e) e.innerHTML = '<span>' + hati(s) + '</span><span>⭐ ' + s.pemain.reduce(function (a, x) { return a + x.skor; }, 0) + '</span><span>' + (s.b + 1) + '/' + s.g.bos + ' bos</span>';
    if (h) { h.style.transform = 'scaleX(' + r + ')'; h.style.background = r > .5 ? '#22c55e' : r > .25 ? '#f59e0b' : '#ef4444'; }
    if (t) t.textContent = s.hp + ' / ' + s.hpMax;
    if (j) { j.className = 'db-jr' + (s.jurus >= 3 ? ' pen' : ''); [].forEach.call(j.querySelectorAll('span'), function (x, i) { x.className = i < s.jurus ? 'on' : ''; }); j.firstChild.textContent = s.jurus >= 3 ? '💥 JURUS SIAP!' : 'JURUS'; }
    if (pl) pl.innerHTML = s.pemain.length < 2 ? '' : '<div class="db-pl">' + s.pemain.map(function (p, i) { return '<div class="db-p' + (i === s.giliran ? ' on' : '') + '" style="--pc:' + p.c + '"><b>' + esc(p.n) + '</b>⭐ ' + p.skor + '</div>'; }).join('') + '</div>';
  }
  function rMain() {
    var s = P, b = BOS[s.urut[s.b]];
    return '<div class="db-wrap db-wide"><div class="db-bar">' + back('Duel.keluar()', '← Keluar') + '<div class="db-jd">🐉 ' + esc(s.g.judul) + '</div><div class="db-hd" id="db-hud"></div></div><div id="db-pl"></div>' +
      '<div class="db-mid"><div class="db-arena"><div class="db-bosbox" id="db-bosbox"><div class="db-bn">' + b[1] + '</div><div class="db-hpbar"><i id="db-hp"></i><b id="db-hpt"></b></div>' +
      '<div class="db-bos" id="db-bos"><b id="db-bi">' + b[0] + '</b></div><div class="db-jr" id="db-jr"><small>JURUS</small><span></span><span></span><span></span></div></div>' +
      '<div class="db-panel" id="db-panel"></div></div><div class="db-ps" id="db-pesan">' + (s.pesan || '') + '</div></div></div>';
  }
  function dialogMain(id) {
    var g = cari(id); if (!g) return;
    var S = semuaSoal(g);
    if (!S.list.length) { alert('Game ini belum punya soal yang valid. Buka tombol Edit.'); return; }
    var j = V.jp || 1, nm = V.np || ['', '', '', ''];
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">👥 Pemain</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Tim melawan bos bersama, pemain bergantian menjawab. Nama boleh dikosongkan.</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:10px;">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" class="db-ib" data-j="' + n + '" style="flex:1;min-height:48px;font-size:15px;">' + n + '</button>'; }).join('') + '</div>' +
      [0, 1, 2, 3].map(function (i) {
        return '<div data-r="' + i + '" style="display:flex;align-items:center;gap:8px;margin-bottom:8px;"><span style="width:26px;height:26px;border-radius:50%;background:' + WP[i] + ';border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;flex:0 0 auto;"></span>' +
          '<input class="db-in" data-n="' + i + '" maxlength="14" value="' + esc(nm[i]) + '" placeholder="Pemain ' + (i + 1) + '"></div>';
      }).join('') +
      '<button type="button" class="db-big" style="background:linear-gradient(135deg,#8b5cf6,#d97706);color:#fff;margin-top:6px;" data-k="ok">▶ MULAI</button>');
    function pilihJ(n) {
      j = n;
      o.querySelectorAll('[data-j]').forEach(function (b) { var on = +b.getAttribute('data-j') === n; b.style.background = on ? '#7c3aed' : '#e0e7ff'; b.style.color = on ? '#fff' : '#3730a3'; });
      o.querySelectorAll('[data-r]').forEach(function (r) { r.style.display = +r.getAttribute('data-r') < n ? 'flex' : 'none'; });
    }
    o.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { pilihJ(+b.getAttribute('data-j')); }; });
    pilihJ(j);
    o.querySelector('[data-k=ok]').onclick = function () {
      var arr = [0, 1, 2, 3].map(function (i) { return o.querySelector('[data-n="' + i + '"]').value.trim(); });
      V.jp = j; V.np = arr; o.remove();
      mulaiMain(g, arr.slice(0, j).map(function (x, i) { return x || (j === 1 ? 'Kamu' : 'Pemain ' + (i + 1)); }));
    };
  }
  function mulaiMain(g0, nama) {
    var g = cari(g0.id) || g0, o = atur(g), S = semuaSoal(g);
    stop(); tutupSoal();
    P = { g: { id: g.id, judul: g.judul, bos: o.bos, pukul: o.pukul, nyawa: o.nyawa, waktu: o.waktu, kartu: o.kartu, kunci: o.kunci }, ref: g, nama: nama, semua: S.list, deck: [], last: null, peta: petaGambar(g),
      urut: acak(BOS.map(function (x, i) { return i; })).slice(0, o.bos), b: 0, hp: 0, hpMax: 0, nyawa: o.nyawa, giliran: 0, fase: '', q: null, opts: [], pilih: [], sembunyi: [], pk: [], pu: '', terjawab: false, benarJwb: false, sisa: 0, w: 0, poin: 0, dmg: 0, combo: 0, jurus: 0, kalah: 0, raf: 0, timer: 0, pesan: '', ph: '',
      pemain: nama.map(function (n, k) { return { n: n, c: WP[k], skor: 0, benar: 0, salah: 0 }; }) };
    V.v = 'main'; bunyi('mulai'); tampil(); mulaiBos(P);
  }
  function ulangi() { if (P) mulaiMain(P.ref, P.nama); }
  function mulaiBos(s) { s.hpMax = (s.g.pukul + s.b) * 10; s.hp = s.hpMax; s.pesan = '👊 <b>' + BOS[s.urut[s.b]][1] + '</b> muncul! Kalahkan dengan jawaban benar.'; render(); ronde(s); }
  function kartuPU(s) {
    var v = ['ganda', 'perisai'];
    if (s.q.t !== 'bs') v.push('lima'); if (s.nyawa < s.g.nyawa) v.push('pulih'); if (s.g.waktu > 0) v.push('waktu');
    return acak(v).slice(0, 3);
  }
  function ronde(s) {
    s.q = ambil(s); s.pu = ''; s.terjawab = false; s.sembunyi = []; hud(s);
    if (!s.g.kartu) { bukaSoal(s); return; }
    var p = s.pemain[s.giliran]; s.fase = 'kartu'; s.pk = kartuPU(s);
    isiPanel('<div class="db-qh"><b style="color:' + p.c + '">' + esc(p.n) + '</b><span>Pilih satu kartu bantuan</span></div><div class="db-cs" id="db-cs" style="grid-template-columns:repeat(' + s.pk.length + ',minmax(0,1fr));">' + s.pk.map(function (k, i) {
      return '<button type="button" class="db-c" id="gq-opt-db-c' + i + '" data-hening="1" style="--d:' + (i * 70) + 'ms" aria-label="Kartu ' + (i + 1) + '" onclick="Duel.kartu(' + i + ')"><span class="db-ci"><span class="db-f db-dep"><u>?</u><b>' + (i + 1) + '</b></span><span class="db-f db-bel u"><i>' + PU[k][0] + '</i><small>' + PU[k][1] + '</small></span></span></button>';
    }).join('') + '</div>');
    setPesan('🃏 <b>' + esc(p.n) + '</b>, pilih satu kartu. Isinya bantuan untuk soal berikutnya!');
  }
  function kartu(i) {
    var s = P; if (!s || V.v !== 'main' || s.fase !== 'kartu' || !s.pk[i]) return;
    var el = $('gq-opt-db-c' + i), cs = $('db-cs'); if (!el) return;
    s.fase = 'buka'; s.pu = s.pk[i]; bunyi('buka'); el.classList.add('flip', 'pilih'); if (cs) cs.classList.add('kunci');
    s.pk.forEach(function (k, n) { if (n === i) return; var e = $('gq-opt-db-c' + n); if (e) { e.style.setProperty('--td', (n * 80) + 'ms'); e.classList.add('flip', 'redup'); } });
    if (s.pu === 'pulih' && s.nyawa < s.g.nyawa) { s.nyawa++; hud(s); }
    setPesan(PU[s.pu][0] + ' <b>' + PU[s.pu][1] + '</b>: ' + PU[s.pu][2]);
    s.timer = setTimeout(function () { s.timer = 0; if (P === s) bukaSoal(s); }, 1200);
  }

  /* ---------- soal ---------- */
  function opsiHtml(s) {
    var q = s.q, peta = s.peta;
    if (q.t === 'bs') {
      return '<button type="button" id="gq-opt-db-b1" class="db-op" style="text-align:center;font-weight:900;" onclick="Duel.pilihBS(true)">✅ Benar</button>' +
        '<button type="button" id="gq-opt-db-b0" class="db-op" style="text-align:center;font-weight:900;" onclick="Duel.pilihBS(false)">❌ Salah</button>';
    }
    var kmp = q.t === 'pgk';
    return s.opts.map(function (o, i) {
      var h = s.sembunyi.indexOf(i) >= 0;
      return '<button type="button" id="gq-opt-db-o' + i + '" class="db-op"' + (h ? ' disabled style="visibility:hidden"' : '') + ' onclick="Duel.' + (kmp ? 'centang' : 'pilih') + '(' + i + ')">' +
        (kmp ? '<span class="db-cb" style="margin-right:6px;">☐</span>' : '<b>' + 'ABCD'[i] + '.</b> ') + rich(o.t, peta) + '</button>';
    }).join('') + (kmp ? '<button type="button" id="gq-opt-db-jwb" class="db-big" disabled style="background:#7c3aed;color:#fff;opacity:.5;" onclick="Duel.jawabPGK()">✅ JAWAB</button>' : '');
  }
  function bukaSoal(s) {
    var q = s.q, p = s.pemain[s.giliran], w = s.g.waktu > 0 ? s.g.waktu + (s.pu === 'waktu' ? 10 : 0) : 0;
    s.fase = 'soal'; s.terjawab = false; s.pilih = []; s.benarJwb = false; s.sisa = w; s.w = w; s.sembunyi = [];
    if (q.t === 'pg') s.opts = acak([{ t: q.a, ok: true }].concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    else if (q.t === 'pgk') s.opts = acak(q.c.map(function (x) { return { t: x, ok: true }; }).concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    else s.opts = [];
    if (s.pu === 'lima' && q.t !== 'bs') { var sl = []; s.opts.forEach(function (o, n) { if (!o.ok) sl.push(n); }); s.sembunyi = acak(sl).slice(0, q.t === 'pg' ? 2 : 1); }
    var jenis = q.t === 'pg' ? 'Pilihan Ganda' : q.t === 'pgk' ? 'Pilih 2 jawaban' : 'Benar atau Salah';
    isiPanel('<div class="db-qh"><b style="color:' + p.c + '">' + esc(p.n) + '</b><span>' + jenis + '</span>' + (s.pu ? '<em class="db-pu">' + PU[s.pu][0] + ' ' + PU[s.pu][1] + '</em>' : '') + '</div>' +
      (w > 0 ? '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;"><div style="font-size:16px;">⏱</div><div style="flex:1;height:12px;background:rgba(127,127,127,.25);border-radius:99px;overflow:hidden;"><div id="db-fill" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;"></div></div><b id="db-tt" style="min-width:28px;text-align:right;">' + w + '</b></div>' : '') +
      '<div class="db-qt">' + rich(q.q, s.peta) + '</div><div class="db-ops" id="db-opsi">' + opsiHtml(s) + '</div><div id="db-umpan"></div>');
    setPesan('⚔️ <b>' + esc(p.n) + '</b>, jawab dengan benar untuk menyerang bos!');
    mulaiWaktu(s);
  }
  function mulaiWaktu(s) {
    var w = s.g.waktu; if (!(w > 0)) return;
    var t0 = performance.now(), tt = -1, wr = '';
    (function lp() {
      var f = $('db-fill'), t = $('db-tt');
      if (P !== s || s.terjawab || !f) return;
      var sisa = w - (performance.now() - t0) / 1000; s.sisa = sisa;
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
      var b = $('gq-opt-db-o' + n); if (!b) return;
      var on = s.pilih.indexOf(n) >= 0; b.className = 'db-op' + (on ? ' on' : '');
      var m = b.querySelector('.db-cb'); if (m) m.textContent = on ? '☑' : '☐';
    });
    var j = $('gq-opt-db-jwb'); if (j) { var ok = s.pilih.length === 2; j.disabled = !ok; j.style.opacity = ok ? '1' : '.5'; }
  }
  function jawabPGK() {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pgk' || s.pilih.length !== 2) return;
    tandai(s, s.pilih.every(function (i) { return s.opts[i].ok; }));
  }
  function pilih(i) {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pg' || !s.opts[i] || s.sembunyi.indexOf(i) >= 0) return;
    s.pilih = [i]; tandai(s, s.opts[i].ok);
  }
  function pilihBS(v) {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'bs') return;
    s.pilih = [v ? 1 : 0]; tandai(s, !!v === s.q.ans);
  }
  function centang(i) {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pgk' || !s.opts[i] || s.sembunyi.indexOf(i) >= 0) return;
    var k = s.pilih.indexOf(i);
    if (k >= 0) s.pilih.splice(k, 1); else { s.pilih.push(i); if (s.pilih.length > 2) s.pilih.shift(); }
    bunyi('klik');
    s.opts.forEach(function (o, n) {
      var b = $('gq-opt-db-o' + n); if (!b) return;
      var on = s.pilih.indexOf(n) >= 0; b.className = 'db-op' + (on ? ' on' : '');
      var m = b.querySelector('.db-cb'); if (m) m.textContent = on ? '☑' : '☐';
    });
    var j = $('gq-opt-db-jwb'); if (j) { var ok = s.pilih.length === 2; j.disabled = !ok; j.style.opacity = ok ? '1' : '.5'; }
  }
  function jawabPGK() {
    var s = P; if (!s || s.terjawab || !s.q || s.q.t !== 'pgk' || s.pilih.length !== 2) return;
    tandai(s, s.pilih.every(function (i) { return s.opts[i].ok; }));
  }
  function efek(s, benar, jur) {
    var bx = $('db-bosbox'), b = $('db-bi'); if (!bx || !b) return;
    var n = document.createElement('i'); n.className = 'db-fl ' + (benar ? 'ok' : 'no'); n.textContent = benar ? (jur ? '💥 -' : '-') + s.dmg : '💔';
    bx.appendChild(n); setTimeout(function () { if (n.parentNode) n.remove(); }, 1000);
    b.classList.remove('kena', 'serang'); void b.offsetWidth; b.classList.add(benar ? 'kena' : 'serang');
  }
  function tandai(s, benar, habis) {
    if (s.terjawab) return;
    if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    s.terjawab = true; s.benarJwb = benar;
    var q = s.q, g = s.g, p = s.pemain[s.giliran], kunci = !!g.kunci, jur = false, mul = 1;
    if (benar) {
      jur = s.jurus >= 3; mul = (jur ? 3 : 1) * (s.pu === 'ganda' ? 2 : 1);
      var bonus = s.w > 0 ? Math.round(50 * Math.max(0, s.sisa) / s.w) : 0;
      s.dmg = 10 * mul; s.poin = (100 + bonus + Math.min(s.combo, 10) * 10) * mul;
      s.hp = Math.max(0, s.hp - s.dmg); s.combo++; s.jurus = jur ? 0 : Math.min(3, s.jurus + 1);
      p.skor += s.poin; p.benar++;
    } else {
      s.dmg = 0; s.poin = 0; s.combo = 0; s.jurus = 0; p.salah++; s.deck.unshift(q);
      if (s.pu !== 'perisai') s.nyawa--;
    }
    bunyi(benar ? (jur ? 'jurus' : 'pukul') : 'salah'); efek(s, benar, jur); hud(s);
    var hijau = function (b) { b.style.background = '#bbf7d0'; b.style.borderColor = '#16a34a'; b.style.color = '#14532d'; };
    var merah = function (b) { b.style.background = '#fecaca'; b.style.borderColor = '#dc2626'; b.style.color = '#7f1d1d'; };
    if (q.t === 'bs') {
      [1, 0].forEach(function (v) {
        var b = $('gq-opt-db-b' + v); if (!b) return; b.disabled = true;
        if (s.pilih[0] === v) { if (benar) hijau(b); else merah(b); }
        else if (!benar && kunci && ((v === 1) === q.ans)) hijau(b);
        else b.style.opacity = '.55';
      });
    } else {
      s.opts.forEach(function (o, n) {
        var b = $('gq-opt-db-o' + n); if (!b) return; b.disabled = true;
        if (s.pilih.indexOf(n) >= 0) { if (o.ok) hijau(b); else merah(b); }
        else if (o.ok && !benar && kunci) hijau(b);
        else b.style.opacity = '.6';
      });
      var j = $('gq-opt-db-jwb'); if (j) j.remove();
    }
    var kt = !benar && kunci ? '<div style="margin-top:6px;font-size:13px;font-weight:700;">Jawaban benar: ' + esc(q.t === 'pg' ? q.a : q.t === 'pgk' ? q.c.join(' dan ') : (q.ans ? 'Benar' : 'Salah')) + '</div>' : '';
    var u = $('db-umpan'); if (!u) return;
    var ket = benar ? (s.hp <= 0 ? '🎉 Bos dikalahkan!' : '') : (s.nyawa <= 0 ? '💀 Nyawa tim habis.' : '');
    u.innerHTML = '<div style="margin:10px 0;padding:12px;border-radius:14px;text-align:center;font-weight:900;font-size:15px;line-height:1.4;' + (benar ? 'background:#dcfce7;color:#166534;' : 'background:#fee2e2;color:#991b1b;') + '">' +
      (benar ? '✅ Benar! ' + (jur ? '💥 JURUS PAMUNGKAS ' : '') + 'Bos kehilangan ' + s.dmg + ' HP • +' + s.poin + ' poin'
        : (habis ? '⏰ Waktu habis. ' : '❌ Belum tepat. ') + (s.pu === 'perisai' ? '🛡️ Perisai melindungi tim!' : 'Bos menyerang! Nyawa ' + hati(s))) + (ket ? '<br>' + ket : '') + kt + '</div>' +
      '<button type="button" id="gq-opt-db-lanjut" class="db-big" style="background:linear-gradient(135deg,#dc2626,#6d28d9);color:#fff;margin:0;" onclick="Duel.lanjut()">Lanjut ▶</button>';
    try { u.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function lanjut() {
    var s = P; if (!s || !s.terjawab || s.fase !== 'soal') return;
    s.fase = 'hasil'; s.terjawab = false;
    if (s.hp <= 0) {
      s.kalah++; bunyi('menang'); var b = $('db-bi'); if (b) b.classList.add('mati');
      if (s.b + 1 >= s.g.bos) { setPesan('🏆 <b>' + BOS[s.urut[s.b]][1] + '</b> kalah! Semua bos terkalahkan!'); s.timer = setTimeout(function () { s.timer = 0; if (P === s) akhir(s, true); }, 1500); return; }
      s.nyawa = Math.min(s.g.nyawa, s.nyawa + 1); s.b++;
      setPesan('🎉 <b>' + BOS[s.urut[s.b - 1]][1] + '</b> kalah! +1 nyawa. Bos berikutnya datang...');
      s.timer = setTimeout(function () { s.timer = 0; if (P === s) mulaiBos(s); }, 1700); return;
    }
    if (s.nyawa <= 0) { bunyi('zonk'); setPesan('💀 Nyawa tim habis. Bos menang kali ini...'); s.timer = setTimeout(function () { s.timer = 0; if (P === s) akhir(s, false); }, 1500); return; }
    s.giliran = (s.giliran + 1) % s.pemain.length; ronde(s);
  }
  function akhir(s, menang) {
    s.fase = 'selesai'; s.menang = !!menang; stop(); tutupSoal();
    var ref = s.ref, tot = function (k) { return s.pemain.reduce(function (a, x) { return a + x[k]; }, 0); };
    if (ref && s.kalah > (ref.best || 0)) { ref.best = s.kalah; simpan(); }
    if (window.RiwayatGame) { try { RiwayatGame.catat({ ref: s, g: 'db', j: s.g.judul, s: tot('skor'), b: tot('benar'), x: tot('salah'), m: !!menang }); } catch (e) {} }
    bunyi(menang ? 'menang' : 'salah'); V.v = 'hasil'; render(); window.scrollTo(0, 0);
  }
  function rHasil() {
    var s = P, g = s.g, u = s.pemain.map(function (p, n) { return { p: p, n: n }; }).sort(function (a, b) { return b.p.skor - a.p.skor || a.n - b.n; }), cf = '';
    if (s.menang && !lite) for (var i = 0; i < 16; i++) cf += '<i style="--x:' + Math.round(Math.random() * 96) + '%;--dl:' + (Math.random() * .9).toFixed(2) + 's;--cl:' + ['#f59e0b', '#8b5cf6', '#ef4444', '#22c55e', '#3b82f6'][i % 5] + ';"></i>';
    return '<div class="db-wrap">' + back('Duel.ke(\'daftar\')', '← Daftar Game') + '<div class="db-cf">' + cf + '</div>' +
      '<div style="text-align:center;margin:6px 0 14px;"><div style="font-size:64px;">' + (s.menang ? '🏆' : '💀') + '</div>' +
      '<div style="font-size:24px;font-weight:900;word-break:break-word;color:var(--k-strong,#1e1b4b);">' + (s.menang ? 'Semua Bos Terkalahkan!' : 'Tim Kalah') + '</div>' +
      '<div style="font-size:13px;opacity:.85;margin-top:4px;">' + s.kalah + ' dari ' + g.bos + ' bos dikalahkan • nyawa tersisa ' + Math.max(0, s.nyawa) + '</div></div>' +
      u.map(function (o, i) {
        return '<div class="db-hs"><div style="font-size:22px;font-weight:900;width:30px;text-align:center;">' + (i + 1) + '</div>' +
          '<span style="width:22px;height:22px;border-radius:50%;background:' + o.p.c + ';border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;flex:0 0 auto;"></span>' +
          '<div style="flex:1;min-width:0;"><div style="font-weight:900;word-break:break-word;">' + esc(o.p.n) + '</div><div style="font-size:11.5px;opacity:.8;">⭐ ' + o.p.skor + ' • ✅ ' + o.p.benar + ' • ❌ ' + o.p.salah + '</div></div></div>';
      }).join('') +
      '<button type="button" class="db-big" style="background:linear-gradient(135deg,#dc2626,#6d28d9);color:#fff;margin-top:6px;" onclick="Duel.ulangi()">🔄 MAIN LAGI</button></div>';
  }

  /* ---------- editor: info & simpan ---------- */
  function teksSemua() { return ['db-pg', 'db-pgk', 'db-bs'].map(function (i) { var e = $(i); return e ? e.value : ''; }).join('\n'); }
  function bacaPengaturan() {
    var v = function (i) { var e = $(i); return e ? e.value : ''; };
    return atur({ bos: v('db-bos'), pukul: v('db-pukul'), nyawa: v('db-nyawa'), waktu: v('db-waktu'), kartu: v('db-kartu'), kunci: ($('db-kunci') || {}).checked });
  }
  function info() {
    var e = $('db-info'); if (!e) return;
    var S = semuaSoal({ pg: $('db-pg').value, pgk: $('db-pgk').value, bs: $('db-bs').value }), n = S.list.length, peta = petaGambar(V.g), o = bacaPengaturan();
    var hilang = namaGambar(teksSemua()).filter(function (x) { return !peta[x]; });
    var butuh = o.bos * o.pukul;
    var h = '<div style="color:' + (n ? '#059669' : '#dc2626') + ';">Soal valid: PG ' + S.n[0] + ' • Kompleks ' + S.n[1] + ' • B/S ' + S.n[2] + ' = ' + n + (n ? ' ✅' : '') + '</div>' +
      '<div style="margin-top:3px;color:#475569;">' + o.bos + ' bos • ' + o.pukul + ' serangan untuk bos pertama • ' + o.nyawa + ' nyawa</div>';
    if (n && n < Math.min(butuh, 8)) h += '<div style="color:#b45309;margin-top:3px;">💡 Soal masih sedikit, akan sering berulang. Disarankan minimal ' + Math.min(butuh, 8) + ' soal.</div>';
    if (S.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + S.rusak + ' baris belum valid dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('db-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar(teksSemua()).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Duel.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Duel'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('db-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $(V.fokus) || $('db-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('db-pg').value, pgk = $('db-pgk').value, bs = $('db-bs').value, o = bacaPengaturan();
    var S = semuaSoal({ pg: pg, pgk: pgk, bs: bs }), n = S.list.length;
    if (!n) { alert('Belum ada soal yang valid. Isi minimal satu soal pada salah satu jenis.'); return; }
    if (S.rusak && !confirm(S.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('db'), best: 0, dek: V.dek || '' }; games.push(g); }
    g.judul = $('db-judul').value.trim().slice(0, 60) || 'Duel Bos ' + games.length;
    g.pg = pg; g.pgk = pgk; g.bs = bs;
    g.bos = o.bos; g.pukul = o.pukul; g.nyawa = o.nyawa; g.waktu = o.waktu; g.kartu = o.kartu; g.kunci = o.kunci;
    var own = {}; namaGambar([pg, pgk, bs].join('\n')).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-db-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-db-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="db-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {}, o = atur(g);
    namaGambar([g.pg, g.pgk, g.bs].join('\n')).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    return { judul: g.judul, pg: g.pg || '', pgk: g.pgk || '', bs: g.bs || '', kunci: o.kunci, kartu: o.kartu, bos: o.bos, pukul: o.pukul, nyawa: o.nyawa, waktu: o.waktu, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="db-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="db-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (DBL-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'DUEL_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('DBL-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = atur(x);
    g.id = idBaru('db'); g.dek = ''; g.judul = x.judul.trim().slice(0, 60) || 'Duel Bos'; g.pg = f(x.pg); g.pgk = f(x.pgk); g.bs = f(x.bs); g.best = 0; g.gambar = {};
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
      if (teks.indexOf('DBL-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-db-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Duel Bos.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="db-kode" class="db-in" rows="3" placeholder="Tempel kode DBL-... di sini"></textarea>' +
      '<button type="button" class="db-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="db-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('db-kode').value); };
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
      '<input id="db-nama" class="db-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="db-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('db-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="db-tujuan" class="db-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="db-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('db-tujuan').value; o.remove(); ok(v); };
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
    var tb = function (k, t, gaya) { return '<button type="button" class="db-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.Duel = {
    gqTerima: function (t) { V.dek = null; proses(t); },
    gqPaket: function (id) { var g = cari(id); return g ? { tipe: TIPE, dek: [], games: [satu(g, '')] } : null; },
    gqDaftar: function () { return games.map(function (g) { return { id: g.id, judul: g.judul }; }); },
    gqHapus: function (id) { games = games.filter(function (g) { return g.id !== id; }); simpan(); },
    buka: function () { stop(); tutupSoal(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { stop(); tutupSoal(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { stop(); tutupSoal(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      stop(); tutupSoal();
      var g = id && cari(id), o = atur(g || { waktu: 20 });
      V.g = { id: g ? g.id : '', judul: g ? g.judul : '', pg: g ? g.pg || '' : '', pgk: g ? g.pgk || '' : '', bs: g ? g.bs || '' : '', kunci: o.kunci, kartu: o.kartu, bos: o.bos, pukul: o.pukul, nyawa: o.nyawa, waktu: o.waktu, gambar: g ? salinObj(g.gambar) : {} };
      V.baru = {}; V.fokus = 'db-pg'; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    segar: function () { render(); }, simpan: simpanEdit, info: info, fokus: function (id) { V.fokus = id; },
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    main: dialogMain, kartu: kartu, ulangi: ulangi, pilih: pilih, pilihBS: pilihBS, centang: centang, jawabPGK: jawabPGK, lanjut: lanjut,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function (k) { salin(PROMPTS[k] || PROMPTS.pg, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); },
    keluar: function () { stop(); tutupSoal(); V.v = 'daftar'; render(); window.scrollTo(0, 0); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { stop(); tutupSoal(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { stop(); tutupSoal(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  /* kartu di menu Games (tanpa mengubah games.js), ditaruh setelah kartu Ular Tangga */
  function kartuHub() {
    var el = $('gq-games'); if (!el || $('db-kartu-hub')) return;
    var anchor = $('mn-kartu-hub') || $('ut-kartu-hub') || el.querySelector('[onclick*="Susun.buka"]'); if (!anchor) return;
    var d = document.createElement('div'); d.id = 'db-kartu-hub'; d.setAttribute('onclick', 'window.Duel&&Duel.buka()');
    d.style.cssText = 'cursor:pointer;background:linear-gradient(135deg,#dc2626,#6d28d9);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;';
    d.innerHTML = '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;">🐉</div><div style="font-size:30px;">🐉</div>' +
      '<div style="font-size:20px;font-weight:900;margin:4px 0;">Duel Bos</div>' +
      '<div style="font-size:13px;opacity:.92;line-height:1.45;">Satu bos raksasa, satu tim. Jawab benar untuk menyerang, salah membuat bos menyerang balik. Pilih kartu bantuan antar soal dan isi Jurus Pamungkas dengan jawaban beruntun.</div>' +
      '<div style="display:inline-block;background:#fff;color:#b91c1c;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Buka ▶</div>';
    anchor.parentNode.insertBefore(d, anchor.nextSibling);
  }
  var gm = $('gq-games'); if (gm) new MutationObserver(kartuHub).observe(gm, { childList: true });

  /* tema terang/gelap: latar per-game (sama seperti game lain) */
  (function () {
    var a = '#dc2626', b = '#6d28d9', q = 'body:has(#gq-duel.gq-active)::before', r = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(','); };
    var st = document.createElement('style');
    st.textContent = 'html[data-theme="dark"] ' + q + '{background:radial-gradient(110% 60% at 50% -8%,rgba(' + r(a) + ',.42) 0,transparent 62%),radial-gradient(80% 50% at 100% 100%,rgba(' + r(b) + ',.4) 0,transparent 60%),#090c18 !important;}' +
      q + '{background:linear-gradient(160deg,' + a + ' 0%,' + b + ' 130%);}';
    document.head.appendChild(st);
  })();
  muat(); pasangCss(); buatLayar(); kartuHub();
})();
