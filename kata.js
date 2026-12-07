/* ===== GAMES : KATA ACAK (tebak kata dari huruf yang diacak) ===== */
(function () {
  'use strict';
  var K = 'gq_kt_games_v1', K2 = 'gq_kt_dek_v1', ID = 'gq-kata', TIPE = 'KATAACAK_V1', PFX = 'KTA-', ABJ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, id: null }, S = null;
  var PROMPT = 'Buatkan 10 soal tebak kata untuk siswa SD tentang [TOPIK]. Format wajib, satu soal per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam pertanyaan. Jawaban berupa satu kata atau frasa pendek:\nPertanyaan | Jawaban';
  var PROMPT_AI = 'Buatkan 10 soal tebak kata untuk siswa SD tentang [TOPIK]. Format wajib per soal (satu baris kosong antar soal, tanpa tabel):\n1. Pertanyaan atau petunjuk\nJawaban: satu kata atau frasa pendek';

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
      if (!d) { d = { id: idBaru('kd'), nama: path }; deks.push(d); }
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

  /* ---------- gambar (Bank Gambar + gambar yang ikut tersimpan di game) ---------- */
  function bankPeta() {
    var r = {};
    try { var b = (window.Bank && window.Bank.gambarPeta) ? window.Bank.gambarPeta() : {}; Object.keys(b || {}).forEach(function (k) { r[String(k).toLowerCase()] = b[k]; }); } catch (e) {}
    return r;
  }
  function petaGambar(g) { var p = bankPeta(), own = (g && g.gambar) || {}; Object.keys(own).forEach(function (k) { p[k] = own[k]; }); return p; }
  function namaGambar(teks) { var s = {}, m, re = /@([A-Za-z0-9_\-]+)/g; while ((m = re.exec(String(teks || '')))) s[m[1].toLowerCase()] = 1; return Object.keys(s); }

  /* ---------- soal: satu baris "Pertanyaan | Jawaban" ---------- */
  function clean(t) { return String(t || '').replace(/@[A-Za-z0-9_\-]+/g, '').replace(/\s+/g, ' ').trim(); }
  function parseKT(teks) {
    var ok = [], rusak = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var p = l.split('|'), a = clean(p.pop()), q = p.join('|').trim();
      if (p.length && q && a.replace(/ /g, '').length >= 2) ok.push({ q: q, a: a }); else rusak++;
    });
    return { ok: ok, rusak: rusak };
  }
  function atur(g) {
    var n = parseKT(g.pg).ok.length, j = parseInt(g.jumlah, 10), w = parseInt(g.waktu, 10), y = parseInt(g.nyawa, 10), x = parseInt(g.pengecoh, 10);
    return { n: n, jml: isNaN(j) || j < 1 ? n : Math.min(200, j), w: isNaN(w) || w < 1 ? 0 : Math.max(5, Math.min(600, w)), ny: isNaN(y) ? 3 : y < 1 ? 0 : Math.min(10, y), x: isNaN(x) || x < 1 ? 0 : Math.min(6, x) };
  }

  /* ---------- efek suara (kode saja, tanpa file audio) ---------- */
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
  var SFX = {
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    tik: function () { nada(880, 0, 0.08, 'square', 0.07, 700); },
    pilih: function () { nada(620, 0, 0.07, 'triangle', 0.14, 900); },
    batal: function () { nada(500, 0, 0.06, 'sine', 0.09, 340); },
    kocok: function () { nada(400, 0, 0.05, 'square', 0.06, 600); nada(500, 0.06, 0.05, 'square', 0.06, 700); nada(600, 0.12, 0.05, 'square', 0.06, 800); },
    petunjuk: function () { nada(1200, 0, 0.1, 'sine', 0.14); nada(1600, 0.08, 0.16, 'sine', 0.12); },
    benar: function () { nada(660, 0, 0.12, 'triangle', 0.2); nada(990, 0.08, 0.18, 'triangle', 0.2); },
    salah: function () { nada(190, 0, 0.18, 'sawtooth', 0.13); nada(140, 0.14, 0.3, 'sawtooth', 0.13); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function setSuara() { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); var b = $('gq-opt-kt-sd'); if (b) b.textContent = suaraOn ? '🔊' : '🔇'; }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-kt-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-kt-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = setSuara; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  function klik(e) { var t = e.target.closest ? e.target.closest('button,[onclick],label') : null; if (t && !t.hasAttribute('data-hening')) bunyi('klik'); }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-kt-dlg')) klik(e); });

  /* ---------- tampilan umum ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.kt-card{background:#fff;color:#134e4a;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.kt-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.kt-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.kt-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #99f6e4;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#134e4a;}' +
      '.kt-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.kt-hd{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 6px;color:#fff;font-size:13px;font-weight:800;}' +
      '.kt-hd>div{flex:1;text-align:center;white-space:nowrap;}.kt-hd b{font-size:16px;}' +
      '.kt-rb{width:44px;height:44px;flex:0 0 auto;border:none;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;font-weight:900;cursor:pointer;}' +
      '.kt-tm{display:flex;align-items:center;gap:8px;margin:0 12px 10px;color:#fff;}' +
      '.kt-tb{flex:1;height:12px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden;}' +
      '#kt-tf{height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;}' +
      '.kt-qw{position:relative;margin:6px 10px 0;}' +
      '#kt-q{background:#fffbeb;color:#134e4a;border-radius:18px;padding:12px 14px;text-align:center;max-height:26vh;overflow-y:auto;box-shadow:inset 6px 0 0 #fbbf24,0 6px 0 rgba(0,0,0,.25);}' +
      '#kt-cmb{position:absolute;top:-12px;right:12px;z-index:2;display:none;background:linear-gradient(135deg,#f97316,#dc2626);color:#fff;font-weight:900;font-size:12.5px;padding:4px 10px;border-radius:99px;animation:kt-pop .2s ease-out;}' +
      '.kt-ans{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:12px 18px;margin:14px 10px 0;padding:14px 8px;min-height:84px;background:rgba(0,0,0,.2);border-radius:20px;}' +
      '.kt-w{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;}' +
      '.kt-t{border:none;font-family:inherit;font-weight:900;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;}' +
      '.kt-s{width:var(--ts);height:calc(var(--ts)*1.18);box-sizing:border-box;border-radius:11px;font-size:calc(var(--ts)*.56);color:#fff;background:rgba(255,255,255,.09);border:2px dashed rgba(255,255,255,.3);}' +
      '.kt-s.f{background:linear-gradient(#fef3c7,#fbbf24);border:none;color:#78350f;box-shadow:0 4px 0 #b45309;}' +
      '.kt-s.lk{background:linear-gradient(#e0f2fe,#38bdf8);color:#0c4a6e;box-shadow:0 4px 0 #0369a1;}' +
      '.kt-s.pop{animation:kt-pop .18s ease-out;}' +
      '.kt-k{width:48px;height:54px;border-radius:13px;font-size:23px;color:#134e4a;background:linear-gradient(#fff,#e2e8f0);box-shadow:0 5px 0 #94a3b8;}' +
      '.kt-k:active{transform:translateY(3px);box-shadow:0 2px 0 #94a3b8;}' +
      '.kt-k.gh{opacity:.16;box-shadow:none;pointer-events:none;}' +
      '.kt-ans.ok .kt-s{background:linear-gradient(#dcfce7,#4ade80);color:#14532d;border:none;box-shadow:0 4px 0 #15803d;animation:kt-hop .5s ease both;}' +
      '.kt-ans.no{animation:kt-shake .4s;}' +
      '.kt-ans.no .kt-s{background:linear-gradient(#fee2e2,#f87171);color:#7f1d1d;border:none;box-shadow:0 4px 0 #b91c1c;}' +
      '#kt-fb{margin:8px 12px 0;min-height:22px;text-align:center;font-size:14px;font-weight:800;color:#ccfbf1;line-height:1.4;word-break:break-word;}' +
      '#kt-keys{flex:1;min-height:0;overflow-y:auto;padding:12px 10px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-content:flex-start;}' +
      '.kt-ac{display:flex;gap:8px;padding:0 10px 10px;}' +
      '.kt-act{flex:1;min-height:54px;border:none;border-radius:16px;color:#fff;font-family:inherit;font-weight:900;font-size:15px;background:rgba(255,255,255,.14);cursor:pointer;}' +
      '.kt-bd{display:contents}.kt-L,.kt-R{display:contents}.kt-qw{order:1}.kt-ans{order:2}#kt-fb{order:3}#kt-keys{order:4}.kt-ac{order:5}' +
      '#gq-kt-play.kt-wide .kt-bd{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);grid-template-rows:minmax(0,1fr) auto;gap:12px 16px;flex:1;min-height:0;width:100%;max-width:none;margin:0;padding:4px 20px calc(14px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
      '.kt-wide .kt-hd{padding:calc(8px + env(safe-area-inset-top,0px)) 20px 6px;font-size:15px}.kt-wide .kt-hd b{font-size:19px}.kt-wide .kt-tm{margin:0 20px 8px}' +
      '.kt-wide .kt-L{display:flex;flex-direction:column;gap:10px;min-height:0;grid-row:1;grid-column:1}' +
      '.kt-wide .kt-R{display:flex;flex-direction:column;gap:12px;min-height:0;grid-row:1/3;grid-column:2;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:24px;padding:14px;box-sizing:border-box}' +
      '.kt-wide .kt-qw{order:0;flex:1;min-height:0;margin:0;display:flex}' +
      '.kt-wide #kt-q{flex:1;max-height:none;display:flex;flex-direction:column;justify-content:center;border-radius:24px;padding:16px 20px;box-shadow:inset 8px 0 0 #fbbf24,0 6px 0 rgba(0,0,0,.25)}' +
      '.kt-wide #kt-q div[style*=\"letter-spacing\"]{font-size:clamp(11px,min(1.3vw,2.6vh),17px)!important;margin-bottom:8px!important}' +
      '.kt-wide #kt-q div[style*=\"line-height:1.35\"]{font-size:clamp(20px,min(3.4vw,7.5vh),52px)!important}' +
      '.kt-wide #kt-q img{max-height:20vh!important}' +
      '.kt-wide .kt-ans{order:0;margin:0;flex:0 0 auto;min-height:0;padding:12px 8px;background:rgba(0,0,0,.22)}' +
      '.kt-wide #kt-fb{order:0;margin:0;min-height:20px;font-size:clamp(13px,min(1.6vw,3vh),20px)}' +
      '.kt-wide #kt-keys{order:0;flex:1;min-height:0;overflow-y:auto;padding:4px;gap:10px;align-content:center}' +
      '.kt-wide .kt-k{width:var(--kk,56px);height:calc(var(--kk,56px)*1.12);font-size:calc(var(--kk,56px)*.5);border-radius:16px}' +
      '.kt-wide .kt-ac{order:0;grid-row:2;grid-column:1;padding:0;gap:10px}' +
      '.kt-wide .kt-act{min-height:clamp(46px,10vh,64px);font-size:clamp(14px,min(1.6vw,3vh),20px);border-radius:18px}' +
      '.kt-short .kt-rb{width:38px;height:38px;font-size:15px}.kt-short .kt-hd{padding-top:calc(4px + env(safe-area-inset-top,0px));padding-bottom:2px}.kt-short .kt-tm{margin-bottom:4px}' +
      '@keyframes kt-pop{0%{transform:scale(.6);opacity:.3}100%{transform:scale(1);opacity:1}}' +
      '@keyframes kt-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-14px)}}' +
      '@keyframes kt-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}' +
      '@keyframes kt-cd{0%{transform:scale(1.6);opacity:0}30%{opacity:1}100%{transform:scale(.9);opacity:.9}}' +
      '.kt-box{background:#fff;color:#134e4a;}.kt-kb{background:#f0fdfa;}.kt-kl{color:#0f766e;}.kt-kv{color:#115e59;}';
    /* tema gelap: warna kartu, kotak, dan teks dibuat kontras tinggi */
    var dk = '', R = ['#gq-kata', '#gq-kt-dlg', '#gq-kt-play'];
    function d(sel, css) { R.forEach(function (r) { dk += 'html[data-theme="dark"] ' + r + ' ' + sel + '{' + css + '}'; }); }
    d('.kt-card', 'background:#172338!important;color:#e5eaf4!important;'); d('.kt-box', 'background:#172338!important;color:#e5eaf4!important;');
    d('#kt-q', 'background:#16233a!important;color:#f1f5f9!important;');
    d('.kt-kb', 'background:#0f3a3d!important;'); d('.kt-kl', 'color:#5eead4!important;'); d('.kt-kv', 'color:#f0fdfa!important;'); d('.kt-lbl', 'color:#b6c3d8!important;');
    d('[style*="color:#64748b"]', 'color:#b6c3d8!important;'); d('[style*="color:#475569"]', 'color:#b6c3d8!important;'); d('[style*="color:#94a3b8"]', 'color:#aebbd0!important;');
    d('[style*="color:#134e4a"]', 'color:#e5eaf4!important;'); d('[style*="color:#115e59"]', 'color:#99f6e4!important;'); d('[style*="color:#0d9488"]', 'color:#5eead4!important;');
    d('[style*="color:#b45309"]', 'color:#fbbf24!important;'); d('[style*="color:#dc2626"]', 'color:#f87171!important;'); d('[style*="color:#059669"]', 'color:#34d399!important;');
    d('[style*="background:#ccfbf1"]', 'background:#134e4a!important;color:#99f6e4!important;');
    d('[style*="background:#f1f5f9"]', 'background:#26344c!important;color:#e4eaf5!important;');
    d('[style*="background:#fee2e2"]', 'background:#512b39!important;color:#fecdd3!important;');
    d('label[style*="background:#fff"]', 'background:#172338!important;border-color:#3b4b66!important;'); d('label[style*="background:#f0fdfa"]', 'background:#0f3a3d!important;');
    st.textContent += dk;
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
    el.innerHTML = ({ daftar: rDaftar, edit: rEdit, siap: rSiap }[V.v])();
    tombolSuara();
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-kt' + i; });
  }
  var BT = function (bg, fs) { return 'background:' + bg + ';color:#fff;' + (fs ? 'font-size:' + fs + 'px;' : ''); };

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null, ds = anak(cur), gl = gameDi(cur ? cur.id : ''), soal = 0;
    var gm = gl.map(function (g) {
      var a = atur(g); soal += a.n;
      return { id: g.id, judul: g.judul, pin: g.pin, rek: g.bestSkor || 0, badge: g.bestSkor ? '🏆 ' + g.bestSkor : '', meta: a.n + ' soal • ' + (a.w ? a.w + ' dtk' : 'waktu otomatis') + ' • ' + (a.ny ? a.ny + ' nyawa' : 'tanpa batas nyawa') };
    });
    return GameShell.daftar({
      ns: 'KataAcak', kode: 'kt', ikon: '🎲', c: ['#0ea5e9', '#6366f1'], rekor: true, inDek: !!cur, play: 'siap',
      judul: cur ? pendek(cur) : 'Kata Acak', sub: cur ? cur.nama.replace(/::/g, ' › ') : 'Susun huruf jadi jawaban',
      crumb: 'Games › Kata Acak' + (cur ? ' › ' + cur.nama.replace(/::/g, ' › ') : ''),
      back: cur ? "KataAcak.bukaDek('" + (ind ? ind.id : '') + "')" : 'bukaGames()',
      stat: [[gl.length, 'Game'], [ds.length, 'Subdek'], [soal, 'Soal']],
      dek: ds.map(function (d) { return { id: d.id, nama: pendek(d), info: (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game' }; }),
      games: gm
    });
  }

  function rEdit() {
    var g = V.g;
    return back('KataAcak.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Kata Acak' : 'Kata Acak Baru', 'Atur soal, waktu, nyawa, dan jumlah soal') +
      '<div class="kt-card"><label class="kt-lbl" style="margin-top:0;">Judul Game</label><input id="kt-judul" class="kt-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Hewan di Sekitar Kita"></div>' +
      '<div class="kt-card"><b style="font-size:13px;">⚙️ Pengaturan Permainan</b>' +
      '<label class="kt-lbl">Jumlah soal yang dimainkan</label><input id="kt-jml" type="number" min="1" max="200" class="kt-in" value="' + esc(g.jumlah) + '" placeholder="Kosongkan = semua soal" oninput="KataAcak.info()">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Kalau lebih banyak dari jumlah soal, soal akan diulang (diacak lagi).</div>' +
      '<label class="kt-lbl">Waktu tiap soal (detik)</label><input id="kt-waktu" type="number" min="5" max="600" class="kt-in" value="' + esc(g.waktu) + '" placeholder="Kosongkan = otomatis (menyesuaikan panjang kata)" oninput="KataAcak.info()">' +
      '<label class="kt-lbl">Nyawa (0 = tanpa batas)</label><input id="kt-nyawa" type="number" min="0" max="10" class="kt-in" value="' + esc(g.nyawa) + '" placeholder="Kosongkan = 3 nyawa" oninput="KataAcak.info()">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Jawaban salah atau waktu habis mengurangi 1 nyawa. Nyawa habis, game berakhir.</div>' +
      '<label class="kt-lbl">Huruf pengecoh di keyboard (0 sampai 6)</label><input id="kt-x" type="number" min="0" max="6" class="kt-in" value="' + esc(g.pengecoh) + '" placeholder="0 = tanpa pengecoh" oninput="KataAcak.info()"></div>' +
      '<div class="kt-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam pertanyaan agar gambarnya tampil di bar soal.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="kt-img-nama" class="kt-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="kt-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#ccfbf1;color:#115e59;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="KataAcak.unggahGambar(this)"></label></div>' +
      '<button type="button" class="kt-big" style="background:#ccfbf1;color:#115e59;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="KataAcak.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="kt-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      '<div class="kt-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Daftar Soal</b>' +
      '<button type="button" onclick="KataAcak.prompt()" style="background:#0d9488;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;line-height:1.5;">Format satu soal per baris:<br><b>Pertanyaan | Jawaban</b><br>Jawaban boleh lebih dari satu kata (huruf dikelompokkan per kata). Baris yang diawali # diabaikan.</div>' +
      '<button type="button" class="kt-big" style="' + BT('linear-gradient(135deg,#4f46e5,#6366f1)', 13) + 'min-height:44px;" onclick="KataAcak.pemisah()">🪄 Pisahkan &amp; Pilih Soal dari AI</button>' +
      '<textarea id="kt-pg" class="kt-in" rows="9" oninput="KataAcak.info()" placeholder="Hewan berkaki empat yang mengeong | kucing&#10;Ibu kota Indonesia | Jakarta&#10;Alat untuk menulis di papan tulis | spidol">' + esc(g.pg) + '</textarea>' +
      '<div id="kt-info" style="font-size:12px;font-weight:800;margin-top:8px;"></div></div>' +
      '<button type="button" class="kt-big" style="' + BT('linear-gradient(135deg,#10b981,#059669)') + '" onclick="KataAcak.simpan()">💾 SIMPAN GAME</button>';
  }
  function rSiap() {
    var g = cari(V.id); if (!g) { V.v = 'daftar'; return rDaftar(); }
    var a = atur(g), kotak = function (j, v) { return '<div class="kt-kb" style="flex:1;border-radius:12px;padding:10px 2px;text-align:center;"><div class="kt-kl" style="font-size:11px;font-weight:800;">' + j + '</div><div class="kt-kv" style="font-size:15px;font-weight:900;">' + v + '</div></div>'; };
    return back('KataAcak.ke(\'daftar\')', '← Daftar Game') + kepala('🎲', esc(g.judul), 'Susun huruf acak jadi jawaban') +
      '<div class="kt-card"><div style="display:flex;gap:6px;">' + kotak('Soal', a.jml) + kotak('Waktu/soal', a.w ? a.w + ' dtk' : 'Otomatis') + kotak('Nyawa', a.ny || '∞') + '</div>' +
      (g.bestSkor ? '<div style="font-size:12.5px;color:#64748b;margin-top:10px;">🏆 Rekor skor: <b>' + g.bestSkor + '</b></div>' : '') + '</div>' +
      '<div class="kt-card" style="font-size:12.5px;line-height:1.6;"><b>Cara main</b><br>1. Baca pertanyaan di bar atas.<br>2. Ketuk huruf di keyboard untuk mengisi kotak jawaban. Ketuk huruf di kotak untuk membatalkannya.<br>3. Kotak penuh otomatis dicek. Salah = nyawa berkurang.<br>4. Jawab beruntun untuk <b>🔥 combo</b>. Buntu? Pakai <b>💡 petunjuk</b> (3 kali) atau <b>🔀 kocok</b> huruf.</div>' +
      '<button type="button" class="kt-big" style="' + BT('linear-gradient(135deg,#f59e0b,#d97706)', 17) + 'min-height:56px;" onclick="KataAcak.main()">▶ MULAI</button>';
  }

  /* ---------- permainan ---------- */
  function stop() { if (S) { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } S.timers.forEach(clearTimeout); S.timers = []; S.st = 'selesai'; } }
  function tutupMain() { stop(); var o = $('gq-kt-play'); if (o) o.remove(); S = null; }
  function nyawaTxt(s) { if (!s.ny0) return '❤️ ∞'; if (s.ny0 > 5) return '❤️ ' + s.ny; var t = ''; for (var i = 0; i < s.ny0; i++) t += i < s.ny ? '❤️' : '🖤'; return t; }
  function kunci(s, id) { for (var i = 0; i < s.keys.length; i++) if (s.keys[i].id === id) return s.keys[i]; return null; }
  function fb(h) { var e = $('kt-fb'); if (e) e.innerHTML = h; }
  function efek(cls) { var A = $('kt-ans'); if (!A) return; A.className = 'kt-ans' + (cls ? ' ' + cls : ''); A.querySelectorAll('.kt-s').forEach(function (e, i) { e.style.animationDelay = (i * 55) + 'ms'; }); }
  /* tata letak adaptif: ukuran dihitung dari kotak layar main yang sebenarnya (bukan dari lebar jendela) */
  function sesuaikanZoom() {
    var o = $('gq-kt-play'); if (!o) return;
    function skala() { var w = o.offsetWidth, r = o.getBoundingClientRect().width; return w ? r / w : 1; }
    o.style.zoom = '';
    var z = skala();
    if (z > 0.05 && Math.abs(z - 1) > 0.02) {
      o.style.zoom = String(1 / z);
      /* cek ulang: kalau hasilnya masih tidak 1:1 (browser menghitung zoom beda), batalkan supaya layar tidak mengecil */
      var z2 = skala();
      if (Math.abs(z2 - 1) > 0.05) o.style.zoom = '';
    }
  }
  function tata(s) {
    var o = $('gq-kt-play'); if (!o) return;
    var w = o.clientWidth, h = o.clientHeight, wide = w >= 560 && w / h >= 1.1;
    o.classList.toggle('kt-wide', wide); o.classList.toggle('kt-short', h < 520);
    if (!s || !s.ws || !s.ws.length) return;
    var A = $('kt-ans'), K = $('kt-keys'), R = A && A.parentNode; if (!A || !K) return;
    var mx = Math.max.apply(null, s.ws.map(function (x) { return x.length; })), rows = s.ws.length, ts, kk;
    if (!wide) {
      ts = Math.max(26, Math.min(46, Math.floor((Math.min(w, 520) - 48 - (mx - 1) * 5) / mx)));
    } else {
      var aw = A.clientWidth - 16, hr = R.clientHeight - 28;
      ts = Math.min(84, Math.floor((aw - (mx - 1) * 5) / mx), Math.floor((hr * 0.4 - 24 - (rows - 1) * 12) / rows / 1.18));
      ts = Math.max(24, ts);
    }
    A.style.setProperty('--ts', ts + 'px');
    if (wide) {
      var kw = K.clientWidth - 8, kh = K.clientHeight - 8, n = s.keys.length, g = 10; kk = 30;
      for (var z = 88; z >= 30; z -= 2) {
        var cols = Math.max(1, Math.floor((kw + g) / (z + g))), rr = Math.ceil(n / cols);
        if (rr * (z * 1.12 + g) - g <= kh) { kk = z; break; }
      }
      o.style.setProperty('--kk', kk + 'px');
    }
  }
  window.addEventListener('resize', function () { if ($('gq-kt-play')) { sesuaikanZoom(); tata(S); } });
  function main() {
    var g = cari(V.id); if (!g) return;
    var list = parseKT(g.pg).ok;
    if (!list.length) { alert('Game ini belum punya soal yang valid. Tambahkan lewat tombol Edit.'); return; }
    tutupMain();
    var a = atur(g), pool = [];
    while (pool.length < a.jml) pool = pool.concat(acak(list));
    var s = S = { g: g, items: pool.slice(0, a.jml), idx: 0, benar: 0, skor: 0, combo: 0, maxc: 0, ny: a.ny, ny0: a.ny, pt: 3, hn: 0, x: a.x, w: a.w, w0: 1, sisa: 0, st: 'hitung', keys: [], slot: [], lock: [], ws: [], ch: [], pop: -1, rev: 0, raf: 0, timers: [], last: 0, peta: petaGambar(g), tt: -1 };
    var o = document.createElement('div'); o.id = 'gq-kt-play'; o.className = 'gq-tampil-selalu'; o.setAttribute('data-v', '2');
    o.style.cssText = 'position:fixed;inset:0;z-index:99970;background:radial-gradient(circle at 20% 0%,#0f766e 0,#042f2e 62%);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;';
    o.innerHTML =
      '<div class="kt-hd"><button type="button" id="gq-opt-kt-x" class="kt-rb" data-hening="1" onclick="KataAcak.keluarMain(true)">✕</button>' +
      '<div>📝 <b id="kt-i">1</b>/' + s.items.length + '</div><div id="kt-y"></div><div>⭐ <b id="kt-k">0</b></div>' +
      '<button type="button" id="gq-opt-kt-sd" class="kt-rb" data-hening="1">' + (suaraOn ? '🔊' : '🔇') + '</button></div>' +
      '<div class="kt-tm"><div style="font-size:16px;">⏱️</div><div class="kt-tb"><div id="kt-tf"></div></div><b id="kt-tt" style="min-width:34px;text-align:right;font-size:15px;">0</b></div>' +
      '<div class="kt-bd"><div class="kt-L"><div class="kt-qw"><div id="kt-cmb"></div><div id="kt-q"><span style="opacity:.6;font-weight:800;">Bersiap...</span></div></div><div id="kt-fb"></div></div>' +
      '<div class="kt-R"><div id="kt-ans" class="kt-ans"></div><div id="kt-keys"></div></div>' +
      '<div class="kt-ac"><button type="button" id="gq-opt-kt-ks" class="kt-act" data-hening="1" data-a="ks">🔀 Kocok</button>' +
      '<button type="button" id="gq-opt-kt-bk" class="kt-act" data-hening="1" data-a="bk">⌫ Hapus</button>' +
      '<button type="button" id="gq-opt-kt-pt" class="kt-act" data-hening="1" data-a="pt" style="background:linear-gradient(135deg,#0ea5e9,#0369a1);">💡 <span id="kt-pn">3</span></button></div></div>';
    document.body.appendChild(o); sesuaikanZoom(); tata(null);
    o.addEventListener('click', function (e) {
      if (S !== s || s.st !== 'tanya') return;
      var b = e.target.closest ? e.target.closest('[data-k],[data-s],[data-a]') : null; if (!b) return;
      if (b.hasAttribute('data-k')) isi(s, +b.getAttribute('data-k'));
      else if (b.hasAttribute('data-s')) lepas(s, +b.getAttribute('data-s'));
      else { var t = b.getAttribute('data-a'); if (t === 'ks') kocok(s); else if (t === 'bk') hapusAkhir(s); else petunjuk(s); }
    });
    $('gq-opt-kt-sd').onclick = setSuara;
    bunyi('mulai'); hitung(s, 3);
    s.raf = requestAnimationFrame(function (ts) { tick(s, ts); });
  }
  function hitung(s, n) {
    if (S !== s) return;
    var o = $('gq-kt-play'), c = $('kt-cd');
    if (c) c.remove();
    if (n === 0) { soal(s); return; }
    c = document.createElement('div'); c.id = 'kt-cd';
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:900;color:#fde68a;z-index:4;pointer-events:none;animation:kt-cd .9s ease;';
    c.textContent = n; o.appendChild(c); bunyi('tik');
    s.timers.push(setTimeout(function () { hitung(s, n - 1); }, 900));
  }
  function hud(s) {
    $('kt-i').textContent = s.idx + 1; $('kt-k').textContent = s.skor; $('kt-y').innerHTML = '<b>' + nyawaTxt(s) + '</b>';
    var c = $('kt-cmb'); c.style.display = s.combo >= 2 ? 'block' : 'none'; c.textContent = '🔥 Combo x' + s.combo;
    $('kt-pn').textContent = s.pt; $('gq-opt-kt-pt').style.opacity = s.pt ? '1' : '.4';
  }
  function soal(s) {
    if (S !== s) return;
    var it = s.items[s.idx], ws = it.a.split(' '), ch = ws.join('').toUpperCase().split(''), ex = [];
    for (var i = 0; i < s.x; i++) ex.push(ABJ.charAt(Math.floor(Math.random() * 26)));
    var kk = ch.concat(ex).map(function (c, n) { return { c: c, id: n }; }), asli = ch.join('');
    var sama = function (b) { return !ex.length && b.map(function (o) { return o.c; }).join('') === asli; };
    kk = acak(kk); for (var t = 0; t < 8 && ch.length > 1 && sama(kk); t++) kk = acak(kk);
    s.ws = ws; s.ch = ch; s.keys = kk; s.slot = ch.map(function () { return -1; }); s.lock = ch.map(function () { return false; }); s.hn = 0; s.rev = 0; s.pop = -1;
    s.w0 = s.w || Math.max(15, ch.length * 4); s.sisa = s.w0; s.tt = -1; s.st = 'tanya';
    var tk = clean(it.q), fz = tk.length > 90 ? 15 : tk.length > 50 ? 17 : 20;
    var gm = namaGambar(it.q).filter(function (n) { return s.peta[n]; }).map(function (n) { return '<img src="' + s.peta[n] + '" style="display:block;margin:6px auto 0;max-width:100%;max-height:80px;border-radius:10px;">'; }).join('');
    $('kt-q').innerHTML = '<div style="font-size:10.5px;font-weight:900;color:#0d9488;letter-spacing:1px;margin-bottom:4px;">❓ TEBAK KATA • ' + ws.map(function (w) { return w.length; }).join(' + ') + ' HURUF</div><div style="font-weight:900;font-size:' + fz + 'px;line-height:1.35;word-break:break-word;">' + esc(tk) + '</div>' + gm;
    efek(''); fb(''); rKunci(s); hud(s); waktuUI(s); tata(s);
  }
  function rKunci(s) {
    var k = 0, h = '';
    s.ws.forEach(function (w) {
      h += '<div class="kt-w">';
      for (var j = 0; j < w.length; j++, k++) {
        var ki = s.slot[k], c = s.rev ? s.ch[k] : (ki >= 0 ? kunci(s, ki).c : '');
        h += '<button type="button" id="gq-opt-kt-s' + k + '" class="kt-t kt-s' + (c ? ' f' : '') + (s.lock[k] && !s.rev ? ' lk' : '') + (s.pop === k ? ' pop' : '') + '" data-s="' + k + '">' + esc(c) + '</button>';
      }
      h += '</div>';
    });
    $('kt-ans').innerHTML = h; s.pop = -1;
    $('kt-keys').innerHTML = s.keys.map(function (b) { return '<button type="button" id="gq-opt-kt-k' + b.id + '" class="kt-t kt-k' + (s.slot.indexOf(b.id) >= 0 ? ' gh' : '') + '" data-k="' + b.id + '">' + esc(b.c) + '</button>'; }).join('');
  }
  function isi(s, id) {
    var k = s.slot.indexOf(-1); if (k < 0 || s.slot.indexOf(id) >= 0) return;
    s.slot[k] = id; s.pop = k; bunyi('pilih'); rKunci(s);
    if (s.slot.indexOf(-1) < 0) cek(s);
  }
  function lepas(s, k) { if (s.slot[k] < 0 || s.lock[k]) return; s.slot[k] = -1; bunyi('batal'); rKunci(s); }
  function hapusAkhir(s) { for (var k = s.slot.length - 1; k >= 0; k--) if (s.slot[k] >= 0 && !s.lock[k]) { lepas(s, k); return; } }
  function kocok(s) { s.keys = acak(s.keys); bunyi('kocok'); rKunci(s); }
  function petunjuk(s) {
    if (s.pt < 1) return;
    var k = s.lock.indexOf(false); if (k < 0) return;
    s.slot = s.slot.map(function (v, i) { return s.lock[i] ? v : -1; });
    var c = s.ch[k], id = -1;
    s.keys.forEach(function (b) { if (id < 0 && b.c === c && s.slot.indexOf(b.id) < 0) id = b.id; });
    if (id < 0) return;
    s.slot[k] = id; s.lock[k] = true; s.pt--; s.hn++; s.pop = k; bunyi('petunjuk'); rKunci(s); hud(s);
    if (s.slot.indexOf(-1) < 0) cek(s);
  }
  function cek(s) {
    if (s.st !== 'tanya') return;
    var mine = s.slot.map(function (id) { return kunci(s, id).c; }).join('');
    if (mine === s.ch.join('')) benar(s); else salah(s);
  }
  function benar(s) {
    s.st = 'ok'; s.combo++; if (s.combo > s.maxc) s.maxc = s.combo;
    var pts = Math.max(20, 100 + Math.ceil(s.sisa) * 2 + Math.min(100, (s.combo - 1) * 20) - s.hn * 30), idx = s.idx;
    s.benar++; s.skor += pts; efek('ok'); bunyi('benar'); hud(s);
    fb('<span style="color:#86efac;">✅ Benar! +' + pts + (s.combo >= 2 ? ' • 🔥 x' + s.combo : '') + '</span>');
    s.timers.push(setTimeout(function () { lanjut(s, idx); }, 1200));
  }
  function salah(s) {
    s.st = 'salah'; s.combo = 0; if (s.ny0) s.ny--;
    var idx = s.idx, mati = s.ny0 && s.ny <= 0;
    bunyi('salah'); hud(s);
    if (mati) { s.rev = 1; rKunci(s); efek('no'); fb('<span style="color:#fca5a5;">💔 Nyawa habis!</span><br>Jawaban: <b style="color:#fff;">' + esc(s.items[idx].a) + '</b>'); s.timers.push(setTimeout(function () { akhir(s); }, 2200)); return; }
    efek('no'); fb('<span style="color:#fca5a5;">❌ Belum tepat, coba lagi!</span>');
    s.timers.push(setTimeout(function () {
      if (S !== s || s.idx !== idx || s.st !== 'salah') return;
      s.slot = s.slot.map(function (v, i) { return s.lock[i] ? v : -1; }); efek(''); fb(''); s.st = 'tanya'; rKunci(s);
    }, 850));
  }
  function habis(s) {
    s.st = 'habis'; s.combo = 0; if (s.ny0) s.ny--;
    var idx = s.idx, mati = s.ny0 && s.ny <= 0;
    s.rev = 1; rKunci(s); efek('no'); bunyi('salah'); hud(s);
    fb('<span style="color:#fca5a5;">' + (mati ? '💔 Nyawa habis!' : '⏰ Waktu habis!') + '</span><br>Jawaban: <b style="color:#fff;">' + esc(s.items[idx].a) + '</b>');
    s.timers.push(setTimeout(function () { if (mati) akhir(s); else lanjut(s, idx); }, 2000));
  }
  function lanjut(s, idx) {
    if (S !== s || s.idx !== idx || (s.st !== 'ok' && s.st !== 'habis')) return;
    if (s.idx + 1 >= s.items.length) akhir(s); else { s.idx++; soal(s); }
  }
  function tick(s, ts) {
    s.raf = 0;
    if (S !== s || s.st === 'selesai') return;
    var dt = s.last ? Math.min(0.05, (ts - s.last) / 1000) : 0; s.last = ts;
    if (s.st === 'tanya') { s.sisa -= dt; if (s.sisa <= 0) { s.sisa = 0; waktuUI(s); habis(s); } else waktuUI(s); }
    if (S === s && s.st !== 'selesai') s.raf = requestAnimationFrame(function (t2) { tick(s, t2); });
  }
  function waktuUI(s) {
    var fr = s.sisa / s.w0, f = $('kt-tf'), t = $('kt-tt'); if (!f) return;
    f.style.transform = 'scaleX(' + fr.toFixed(4) + ')'; f.style.background = fr > 0.5 ? '#34d399' : fr > 0.25 ? '#fb923c' : '#f43f5e';
    var n = Math.ceil(s.sisa);
    if (n !== s.tt) { s.tt = n; t.textContent = n; t.style.color = n <= 5 ? '#fca5a5' : '#fff'; if (n <= 5 && n > 0 && s.st === 'tanya') bunyi('tik'); }
  }
  function akhir(s) {
    if (S !== s) return;
    s.st = 'selesai'; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var g = s.g, tot = s.items.length, pr = s.benar / tot, mati = s.ny0 && s.ny <= 0;
    var rekor = s.skor > (g.bestSkor || 0); if (rekor) g.bestSkor = s.skor;
    simpan(); if (pr >= 0.6) bunyi('menang');
    var o = $('gq-kt-play'); if (!o) return;
    var bintang = pr >= 0.9 ? 3 : pr >= 0.6 ? 2 : s.benar ? 1 : 0, bt = '';
    for (var i = 0; i < 3; i++) bt += i < bintang ? '⭐' : '☆';
    var kotak = function (j, v) { return '<div class="kt-kb" style="flex:1;border-radius:12px;padding:8px 2px;"><div class="kt-kl" style="font-size:11px;font-weight:800;">' + j + '</div><div class="kt-kv" style="font-size:17px;font-weight:900;">' + v + '</div></div>'; };
    var p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;background:rgba(4,47,46,.92);z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    p.innerHTML = '<div class="kt-box" style="width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:20px;box-sizing:border-box;text-align:center;animation:kt-pop .28s ease;">' +
      '<div style="font-size:12px;font-weight:900;color:#94a3b8;letter-spacing:2px;">' + (mati ? 'GAME OVER' : 'SELESAI') + '</div>' +
      '<div style="font-size:30px;letter-spacing:4px;margin:6px 0;">' + bt + '</div>' +
      '<div style="font-size:22px;font-weight:900;margin:0 0 6px;">' + (mati ? '💔 Nyawa Habis' : s.benar === tot ? '🏆 Sempurna!' : pr >= 0.6 ? '🎉 Bagus!' : '💪 Terus Berlatih!') + '</div>' +
      '<div style="display:flex;gap:8px;margin:12px 0 8px;">' + kotak('Skor', s.skor) + kotak('Rekor', g.bestSkor || 0) + kotak('Benar', s.benar + '/' + tot) + kotak('Combo', 'x' + s.maxc) + '</div>' +
      (rekor && s.skor > 0 ? '<div style="font-size:13px;font-weight:900;color:#d97706;margin:4px 0 12px;">🎉 Rekor baru!</div>' : '<div style="height:6px;"></div>') +
      '<button type="button" id="gq-opt-kt-lagi" class="kt-big" style="' + BT('linear-gradient(135deg,#f59e0b,#d97706)') + '" onclick="KataAcak.main()">🔄 MAIN LAGI</button>' +
      '<button type="button" id="gq-opt-kt-ganti" class="kt-big" style="background:#ccfbf1;color:#115e59;" onclick="KataAcak.keluarMain()">📋 Ringkasan Game</button>' +
      '<button type="button" id="gq-opt-kt-keluar" class="kt-big" style="background:#f1f5f9;color:#475569;margin:0;" onclick="KataAcak.keluarMain(true)">← Daftar Game</button></div>';
    o.appendChild(p);
  }

  /* ---------- editor ---------- */
  function info() {
    var e = $('kt-info'); if (!e) return;
    var teks = $('kt-pg').value, P = parseKT(teks), n = P.ok.length, peta = petaGambar(V.g);
    var a = atur({ pg: teks, jumlah: $('kt-jml').value, waktu: $('kt-waktu').value, nyawa: $('kt-nyawa').value, pengecoh: $('kt-x').value });
    var hilang = namaGambar(teks).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n ? '#059669' : '#dc2626') + ';">Soal valid: ' + n + (n ? ' ✅' : '') + '</div>';
    if (n) h += '<div style="color:#475569;margin-top:3px;">Soal yang dimainkan: ' + a.jml + ' • Waktu: ' + (a.w ? a.w + ' dtk/soal' : 'otomatis') + ' • Nyawa: ' + (a.ny || '∞') + (a.x ? ' • Pengecoh: ' + a.x : '') + '</div>';
    if (P.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + P.rusak + ' baris belum valid (butuh Pertanyaan | Jawaban, jawaban minimal 2 huruf) dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('kt-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar($('kt-pg').value).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#115e59;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="KataAcak.sisip(\'' + x + '\')" style="margin-top:4px;background:#ccfbf1;color:#115e59;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Kata Acak'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('kt-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $('kt-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function angka(id, def, min, max) { var v = parseInt($(id).value, 10); return isNaN(v) ? def : Math.max(min, Math.min(max, v)); }
  function simpanEdit() {
    var pg = $('kt-pg').value, P = parseKT(pg), n = P.ok.length;
    if (!n) { alert('Belum ada soal yang valid. Contoh: Hewan yang mengeong | kucing'); return; }
    if (P.rusak && !confirm(P.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var j = angka('kt-jml', 0, 0, 200), w = angka('kt-waktu', 0, 0, 600), ny = angka('kt-nyawa', 3, 0, 10), x = angka('kt-x', 0, 0, 6);
    if (w > 0 && w < 5) w = 5;
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('ku'), bestSkor: 0, dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg || g.jumlah !== j || g.waktu !== w || g.nyawa !== ny || g.pengecoh !== x) g.bestSkor = 0;
    g.judul = $('kt-judul').value.trim().slice(0, 60) || 'Kata Acak ' + games.length;
    g.pg = pg; g.jumlah = j; g.waktu = w; g.nyawa = ny; g.pengecoh = x;
    var own = {}; namaGambar(pg).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }

  /* ---------- dialog, pemisah soal AI, ekspor, impor ---------- */
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-kt-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-kt-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(4,47,46,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div class="kt-box" style="width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="kt-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function bacaAI(teks) {
    var ok = [], lewat = 0;
    String(teks || '').replace(/\r/g, '').trim().split(/\n(?=\d+[.)]\s+)/).forEach(function (bl) {
      var b = bl.split('\n').map(function (x) { return x.trim().replace(/\|/g, '/'); }).filter(Boolean), q = [], a = '', m;
      b.forEach(function (x, i) { if ((m = x.match(/^(?:Jawaban|Kunci|Answer)\s*[:\-]\s*(.+)$/i))) a = m[1]; else if (!a) q.push(i ? x : x.replace(/^\d+[.)]\s*/, '')); });
      a = clean(a);
      if (q.length && a.replace(/ /g, '').length >= 2) ok.push({ q: q.join(' '), a: a, on: true, no: ((b[0] || '').match(/^\d+[.)]/) || ['•'])[0] }); else lewat++;
    });
    return { ok: ok, lewat: lewat };
  }
  function pemisah() {
    var H = [];
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#134e4a;text-align:center;margin-bottom:8px;">🪄 Pisahkan Soal dari AI</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><span style="font-size:12px;font-weight:800;">Tempel hasil soal dari AI:</span><button type="button" data-k="s" style="background:#ccfbf1;color:#115e59;border:none;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt</button></div>' +
      '<textarea id="kt-pm" class="kt-in" rows="6" placeholder="Tempel soal bernomor (1. 2. 3.) dari AI di sini..."></textarea>' +
      '<button type="button" class="kt-big" style="' + BT('#0d9488') + 'margin-top:8px;" data-k="p">⚡ Pisahkan per Nomor</button><div id="kt-pml"></div>' +
      '<button type="button" class="kt-big" style="' + BT('#059669') + 'display:none;" data-k="m">✅ Masukkan Soal Terpilih</button>');
    var L = o.querySelector('#kt-pml'), M = o.querySelector('[data-k=m]');
    var gambar = function () {
      L.innerHTML = '<div style="font-size:12.5px;font-weight:900;margin:4px 0 8px;">Ditemukan ' + H.length + ' soal (' + H.filter(function (x) { return x.on; }).length + ' dipilih)</div>' + H.map(function (x, i) {
        return '<label style="display:flex;align-items:flex-start;gap:10px;background:' + (x.on ? '#f0fdfa' : '#fff') + ';border:2px solid ' + (x.on ? '#14b8a6' : '#cbd5e1') + ';border-radius:14px;padding:10px;margin-bottom:8px;cursor:pointer;"><input type="checkbox" data-i="' + i + '"' + (x.on ? ' checked' : '') + ' style="width:20px;height:20px;margin-top:2px;accent-color:#0d9488;"><div style="flex:1;font-size:12.5px;"><div style="font-weight:800;margin-bottom:3px;">' + esc(x.no + ' ' + x.q) + '</div><div style="font-size:11px;font-weight:700;color:#059669;">Jawaban: ' + esc(x.a) + '</div></div></label>';
      }).join('');
    };
    o.querySelector('[data-k=s]').onclick = function () { salin(PROMPT_AI, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); };
    o.querySelector('[data-k=p]').onclick = function () {
      var r = bacaAI($('kt-pm').value);
      if (!r.ok.length) { alert('⚠️ Soal tidak terbaca. Pastikan nomor soal diawali angka titik (1. 2. 3.) dan ada baris "Jawaban: ...".'); return; }
      H = r.ok; M.style.display = 'block'; gambar();
      if (r.lewat) alert('ℹ️ ' + r.lewat + ' soal dilewati karena formatnya tidak lengkap.');
    };
    L.onchange = function (e) { var i = e.target.getAttribute('data-i'); if (i != null) { H[i].on = e.target.checked; gambar(); } };
    M.onclick = function () {
      var p = H.filter(function (x) { return x.on; }), ta = $('kt-pg');
      if (!p.length) { alert('Centang minimal 1 soal terlebih dahulu!'); return; }
      if (!ta) { o.remove(); return; }
      var isiBaru = p.map(function (x) { return x.q + ' | ' + x.a; }).join('\n'), lama = ta.value.trim();
      ta.value = lama ? lama + '\n' + isiBaru : isiBaru;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      o.remove(); alert('✅ Berhasil memasukkan ' + p.length + ' soal terpilih! Jangan lupa tekan SIMPAN GAME.');
    };
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {}, a = atur(g);
    namaGambar(g.pg).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    return { judul: g.judul, pg: g.pg || '', jumlah: parseInt(g.jumlah, 10) || 0, waktu: a.w, nyawa: a.ny, pengecoh: a.x, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#134e4a;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="kt-big" style="' + BT('linear-gradient(135deg,#d97706,#b45309)') + '" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="kt-big" style="background:#ccfbf1;color:#115e59;" data-k="c">📋 Salin Kode Teks (' + PFX + '...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'KATAACAK_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin(PFX + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var a = atur(x), g = { id: idBaru('ku'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Kata Acak', pg: typeof x.pg === 'string' ? x.pg.slice(0, 60000) : '', jumlah: Math.max(0, Math.min(200, parseInt(x.jumlah, 10) || 0)), waktu: a.w, nyawa: a.ny, pengecoh: a.x, bestSkor: 0, gambar: {} };
    if (!parseKT(g.pg).ok.length) return null;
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
      if (teks.indexOf(PFX) === 0) teks = decodeURIComponent(escape(atob(teks.slice(PFX.length).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-kt-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Kata Acak.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#134e4a;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="kt-kode" class="kt-in" rows="3" placeholder="Tempel kode ' + PFX + '... di sini"></textarea>' +
      '<button type="button" class="kt-big" style="' + BT('#0d9488') + 'margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="kt-big" style="display:flex;align-items:center;justify-content:center;background:#4f46e5;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('kt-kode').value); };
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
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#134e4a;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<input id="kt-nama" class="kt-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: Hewan)">' +
      '<button type="button" class="kt-big" style="' + BT('#0d9488') + 'margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('kt-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#134e4a;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="kt-tujuan" class="kt-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="kt-big" style="' + BT('#0d9488') + 'margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('kt-tujuan').value; o.remove(); ok(v); };
  }
  function dekBaru() {
    var cur = V.dek ? dekById(V.dek) : null;
    dialogNama('📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru', '', function (n) {
      var full = (cur ? cur.nama + '::' : '') + n;
      if (deks.some(function (x) { return x.nama === full; })) { alert('Nama itu sudah dipakai di sini.'); return; }
      deks.push({ id: idBaru('kd'), nama: full }); simpan(); render();
    });
  }
  function menuDek(id) {
    var d = dekById(id); if (!d) return;
    var tb = function (k, t, gaya) { return '<button type="button" class="kt-big" style="' + (gaya || 'background:#ccfbf1;color:#115e59;') + '" data-k="' + k + '">' + t + '</button>'; };
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#134e4a;text-align:center;margin-bottom:10px;word-break:break-word;">📂 ' + esc(pendek(d)) + '</div>' +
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
  window.KataAcak = { gqTerima: function (t) { V.dek = null; proses(t); }, gqPaket: function (id) { var g = cari(id); return g ? { tipe: TIPE, dek: [], games: [satu(g, '')] } : null; }, gqDaftar: function () { return games.map(function (g) { return { id: g.id, judul: g.judul }; }); }, gqHapus: function (id) { games = games.filter(function (g) { return g.id !== id; }); simpan(); }, 
    buka: function () { tutupMain(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { tutupMain(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { tutupMain(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    siap: function (id) { tutupMain(); V.id = id; V.v = 'siap'; render(); window.scrollTo(0, 0); },
    main: main,
    keluarMain: function (daftar) { tutupMain(); V.v = daftar === true ? 'daftar' : 'siap'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      tutupMain();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', jumlah: g.jumlah || '', waktu: g.waktu || '', nyawa: g.nyawa == null ? 3 : g.nyawa, pengecoh: g.pengecoh || 0, gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', jumlah: '', waktu: '', nyawa: 3, pengecoh: 0, gambar: {} };
      V.baru = {}; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    segar: function () { render(); }, simpan: simpanEdit, info: info, pemisah: pemisah,
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { tutupMain(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { tutupMain(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  /* kartu Kata Acak otomatis muncul di menu Games (tanpa mengubah games.js) */
  function kartuMenu() {
    var m = $('gq-games'); if (!m || $('gq-card-kata') || !m.querySelector('[onclick*="Susun.buka"]')) return;
    var d = document.createElement('div'); d.id = 'gq-card-kata'; d.onclick = function () { bunyi('klik'); window.KataAcak.buka(); };
    d.style.cssText = 'cursor:pointer;background:linear-gradient(135deg,#0d9488,#4d7c0f);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;';
    d.innerHTML = '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;">🎲</div><div style="font-size:30px;">🎲</div>' +
      '<div style="font-size:20px;font-weight:900;margin:4px 0;">Kata Acak</div>' +
      '<div style="font-size:13px;opacity:.92;line-height:1.45;">Baca pertanyaan, lalu susun huruf yang diacak jadi jawaban. Ada waktu, nyawa, combo, petunjuk, dan huruf pengecoh.</div>' +
      '<div style="display:inline-block;background:#fff;color:#0f766e;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Buka ▶</div>';
    m.appendChild(d);
  }

  /* tema terang/gelap: latar per-game (sama seperti game lain) */
  (function () {
    var a = '#0d9488', b = '#047857', q = 'body:has(#gq-kata.gq-active)::before', L = 'html:not([data-theme="dark"]) ';
    function r(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(','); }
    var st = document.createElement('style');
    st.textContent = 'html[data-theme="dark"] ' + q + '{background:radial-gradient(110% 60% at 50% -8%,rgba(' + r(a) + ',.42) 0,transparent 62%),radial-gradient(80% 50% at 100% 100%,rgba(' + r(b) + ',.5) 0,transparent 60%),#090c18 !important;}' +
      q + '{background:linear-gradient(160deg,' + b + ' 0%,' + a + ' 70%,' + a + ' 130%);}' +
      L + '#gq-kt-play{background:linear-gradient(160deg,#047857 0%,#0d9488 70%,#14b8a6 130%) !important;}';
    document.head.appendChild(st);
  })();
  muat(); pasangCss(); buatLayar();
  var gm = $('gq-games'); if (gm) { new MutationObserver(kartuMenu).observe(gm, { childList: true }); kartuMenu(); }
})();
