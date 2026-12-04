/* ===== GAMES (di menu Latihan) : RANDOM CARD / KARTU BOM ===== */
(function () {
  'use strict';
  var K = 'gq_rc_games_v1', K2 = 'gq_rc_dek_v1', ID = 'gq-games', TIPE = 'RANDOMCARD_V1';
  var games = [], deks = [], V = { v: 'menu', g: null, dek: null }, P = null;
  var PROMPT = 'Buatkan 10 soal pilihan ganda SD tentang [TOPIK]. Format wajib, satu soal per baris:\nPertanyaan | Jawaban benar | Salah 1 | Salah 2 | Salah 3';

  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function acak(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function angka(v, min, max, def) { v = parseInt(v, 10); return isNaN(v) ? def : Math.max(min, Math.min(max, v)); }
  function baca(k) { try { var o = JSON.parse(localStorage.getItem(k)); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
  function muat() { games = baca(K); deks = baca(K2); }
  function simpan() { try { localStorage.setItem(K, JSON.stringify(games)); localStorage.setItem(K2, JSON.stringify(deks)); } catch (e) { alert('Penyimpanan HP penuh, game terakhir mungkin belum tersimpan.'); } }
  function cari(id) { for (var i = 0; i < games.length; i++) if (games[i].id === id) return games[i]; return null; }
  function idBaru(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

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
      if (!d) { d = { id: idBaru('rd'), nama: path }; deks.push(d); }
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

  /* teks soal: baris baru + @nama gambar dari Bank Gambar */
  function rich(t) {
    var s = esc(t).replace(/\n/g, '<br>'), peta = {};
    try { peta = (window.Bank && window.Bank.gambarPeta) ? window.Bank.gambarPeta() : {}; } catch (e) {}
    return s.replace(/@([a-zA-Z0-9_]+)/g, function (m, n) { var u = peta[n.toLowerCase()]; return u ? '<div style="margin:8px 0;text-align:center;"><img src="' + u + '" style="max-width:100%;max-height:200px;border-radius:12px;"></div>' : m; });
  }
  /* format baris: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 */
  function parseSoal(teks) {
    return String(teks || '').split('\n').map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); })
      .filter(function (p) { return p.length >= 5 && p.slice(0, 5).every(Boolean); })
      .map(function (p) { return { q: p[0], b: p[1], s: p.slice(2, 5) }; });
  }
  function bersih(x) {
    if (!x || typeof x.judul !== 'string' || typeof x.soal !== 'string') return null;
    var k = angka(x.kartu, 3, 60, 9);
    return { id: idBaru('rc'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Random Card', kartu: k, bom: angka(x.bom, 1, k - 1, 1), waktu: angka(x.waktu, 3, 300, 15), soal: x.soal, best: 0 };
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
    buka: function () { derau(0, 0.12, 0.1, 4000, 800); nada(420, 0, 0.1, 'triangle', 0.12, 760); nada(660, 0.12, 0.1, 'sine', 0.14); nada(880, 0.2, 0.14, 'sine', 0.14); },
    benar: function () { nada(587, 0, 0.12, 'triangle', 0.18); nada(880, 0.09, 0.2, 'triangle', 0.18); },
    salah: function () { nada(190, 0, 0.16, 'sawtooth', 0.12); nada(150, 0.12, 0.22, 'sawtooth', 0.12); },
    tik: function (n) { nada(n <= 1 ? 1300 : 950, 0, 0.07, 'square', 0.08); },
    boom: function () { derau(0, 0.9, 0.5, 2200, 60); nada(140, 0, 0.6, 'sine', 0.4, 38); nada(70, 0.05, 0.5, 'sawtooth', 0.15, 30); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); }
  };
  function bunyi(n, a) { if (suaraOn) { try { SFX[n](a); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-rc-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-rc-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol Games. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.closest('.rc-k,.rc-op')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-rc-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.rc-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.rc-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.rc-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.rc-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.rc-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.rc-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;}' +
      '.rc-k{aspect-ratio:1/1.1;border:none;border-radius:12px;font-size:22px;padding:0;font-weight:900;color:#fff;background:linear-gradient(135deg,#7c3aed,#4f46e5);box-shadow:0 4px 10px rgba(0,0,0,.3);cursor:pointer;}' +
      '.rc-k.ok{background:linear-gradient(135deg,#10b981,#059669);}' +
      '.rc-k.boom{background:linear-gradient(135deg,#ef4444,#b91c1c);animation:rcboom .5s;}.rc-k.sisa{background:#64748b;opacity:.75;}' +
      '.rc-op{width:100%;text-align:left;min-height:52px;border:2px solid #c7d2fe;border-radius:14px;background:#fff;color:#1e1b4b;font-size:14px;font-weight:700;padding:10px 12px;margin-bottom:8px;}' +
      '@keyframes rcboom{0%{transform:scale(1)}30%{transform:scale(1.25) rotate(-6deg)}60%{transform:scale(.95) rotate(6deg)}100%{transform:scale(1)}}';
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
    return '<div style="display:flex;align-items:center;gap:12px;margin:2px 4px 14px;color:#fff;"><div style="font-size:34px;background:rgba(255,255,255,.18);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + ikon + '</div><div style="min-width:0;"><div style="font-size:22px;font-weight:900;line-height:1.1;">' + judul + '</div><div style="font-size:12px;opacity:.88;margin-top:3px;">' + ket + '</div></div></div>';
  }
  function back(fn, teks) { return '<button type="button" class="top-nav-home" onclick="' + fn + '">' + teks + '</button>'; }
  function render() {
    var el = $(ID); if (!el) return;
    el.innerHTML = ({ menu: rMenu, daftar: rDaftar, edit: rEdit, main: rMain, hasil: rHasil }[V.v])(); tombolSuara(); el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-rc' + i; });
    if (V.v === 'main' && P && P.q != null) { stop(); var s = P; s.raf = requestAnimationFrame(function () { tick(s); }); }
  }
  function rMenu() {
    return back('bukaPilihanLatihan()', '← Pilihan Latihan') + kepala('🎮', 'Games', 'Belajar sambil bermain') +
      '<div onclick="RandomCard.ke(\'daftar\')" style="cursor:pointer;background:linear-gradient(135deg,#dc2626,#9f1239);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;">' +
      '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;">💣</div><div style="font-size:30px;">💣</div>' +
      '<div style="font-size:20px;font-weight:900;margin:4px 0;">Random Card</div>' +
      '<div style="font-size:13px;opacity:.92;line-height:1.45;">Buka kartu satu per satu dan jawab soalnya. Awas, ada kartu bom! Salah jawab atau waktu habis, bom meledak.</div>' +
      '<div style="display:inline-block;background:#fff;color:#9f1239;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Buka ▶</div></div>' +
      '<div onclick="window.Spinner&&Spinner.buka()" style="cursor:pointer;background:linear-gradient(135deg,#7c3aed,#4338ca);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;">' +
      '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;">🎡</div><div style="font-size:30px;">🎡</div>' +
      '<div style="font-size:20px;font-weight:900;margin:4px 0;">Spinner</div>' +
      '<div style="font-size:13px;opacity:.92;line-height:1.45;">Putar roda nomor soal. Jawab benar, nomornya tereliminasi. Jawab salah, nomornya tetap di roda.</div>' +
      '<div style="display:inline-block;background:#fff;color:#4338ca;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Buka ▶</div></div>' +
      '<div onclick=\"window.Tiles&&Tiles.buka()\" style=\"cursor:pointer;background:linear-gradient(135deg,#0d9488,#047857);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;\">' +
      '<div style=\"position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;\">🎹</div><div style=\"font-size:30px;\">🎹</div>' +
      '<div style=\"font-size:20px;font-weight:900;margin:4px 0;\">Piano Kuis</div>' +
      '<div style=\"font-size:13px;opacity:.92;line-height:1.45;\">Empat kotak jawaban turun dari bar pertanyaan. Ketuk yang benar sebelum menyentuh dasar!</div>' +
      '<div style=\"display:inline-block;background:#fff;color:#047857;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;\">Buka ▶</div></div>' +
      '<div onclick=\"window.Tembak&&Tembak.buka()\" style=\"cursor:pointer;background:linear-gradient(135deg,#ea580c,#be123c);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;\">' +
      '<div style=\"position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;\">🎯</div><div style=\"font-size:30px;\">🎯</div>' +
      '<div style=\"font-size:20px;font-weight:900;margin:4px 0;\">Tembak Kuis</div>' +
      '<div style=\"font-size:13px;opacity:.92;line-height:1.45;\">Penembak bergerak kiri dan kanan. Bidik dan tembak jawaban yang benar sebelum peluru atau waktu habis.</div>' +
      '<div style=\"display:inline-block;background:#fff;color:#be123c;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;\">Buka ▶</div></div>' +
      '<div onclick=\"window.TembakSalah&&TembakSalah.buka()\" style=\"cursor:pointer;background:linear-gradient(135deg,#0891b2,#1d4ed8);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;\">' +
      '<div style=\"position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;\">🛡️</div><div style=\"font-size:30px;\">🛡️</div>' +
      '<div style=\"font-size:20px;font-weight:900;margin:4px 0;\">Tembak Salah</div>' +
      '<div style=\"font-size:13px;opacity:.92;line-height:1.45;\">Pernyataan turun seperti ban berjalan. Tembak yang SALAH saja, biarkan yang BENAR lewat. Terlalu banyak salah, game over.</div>' +
      '<div style=\"display:inline-block;background:#fff;color:#1d4ed8;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;\">Buka ▶</div></div>' +
      '<div onclick=\"window.Susun&&Susun.buka()\" style=\"cursor:pointer;background:linear-gradient(135deg,#be185d,#6d28d9);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;\">' +
      '<div style=\"position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;\">🧩</div><div style=\"font-size:30px;\">🧩</div>' +
      '<div style=\"font-size:20px;font-weight:900;margin:4px 0;\">Susun Kalimat</div>' +
      '<div style=\"font-size:13px;opacity:.92;line-height:1.45;\">Susun terjemahan kalimat bahasa asing dari bubble kata. Ada kata pengecoh, hitung mundur, dan soal bisa dibalik.</div>' +
      '<div style=\"display:inline-block;background:#fff;color:#6d28d9;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;\">Buka ▶</div></div>' +
      '<div onclick=\"window.Memori&&Memori.buka()\" style=\"cursor:pointer;background:linear-gradient(135deg,#db2777,#f97316);color:#fff;border-radius:22px;padding:18px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;margin-top:14px;\">' +
      '<div style=\"position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;\">🃏</div><div style=\"font-size:30px;\">🃏</div>' +
      '<div style=\"font-size:20px;font-weight:900;margin:4px 0;\">Memory</div>' +
      '<div style=\"font-size:13px;opacity:.92;line-height:1.45;\">Hafalkan posisi kartu lalu cocokkan pasangannya. Kartu berputar 3D, ada kombo, bonus waktu, dan ronde berlapis.</div>' +
      '<div style=\"display:inline-block;background:#fff;color:#be185d;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;\">Buka ▶</div></div>';
  }
  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="rc-card" onclick="RandomCard.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="rc-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();RandomCard.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
      return '<div class="rc-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">💣 ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + g.kartu + ' kartu • ' + g.bom + ' bom • ' + g.waktu + ' dtk • ' + parseSoal(g.soal).length + ' soal' + (g.best ? ' • 🏆 ' + g.best : '') + '</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="rc-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="RandomCard.main(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="rc-ib" style="background:#f1f5f9;" onclick="RandomCard.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="rc-ib" style="background:#f1f5f9;" onclick="RandomCard.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="rc-ib" style="background:#f1f5f9;" onclick="RandomCard.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="rc-ib" style="background:#fee2e2;color:#b91c1c;" onclick="RandomCard.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('RandomCard.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('RandomCard.ke(\'menu\')', '← Games')) +
      kepala(cur ? '📂' : '💣', cur ? esc(pendek(cur)) : 'Random Card', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game kartu bom') +
      '<div style="display:flex;gap:8px;"><button type="button" class="rc-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="RandomCard.edit()">➕ Game Baru</button>' +
      '<button type="button" class="rc-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#059669);color:#fff;font-size:14px;" onclick="RandomCard.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="rc-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RandomCard.impor()">📥 Impor</button>' +
      '<button type="button" class="rc-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'rc\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="rc-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RandomCard.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }
  function rEdit() {
    var g = V.g;
    return back('RandomCard.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Game' : 'Game Baru', 'Atur kartu, bom, waktu, dan soal') +
      '<div class="rc-card"><label class="rc-lbl" style="margin-top:0;">Judul Game</label><input id="rc-judul" class="rc-in" value="' + esc(g.judul) + '" placeholder="Contoh: Kartu Bom IPAS">' +
      '<div style="display:flex;gap:8px;"><div style="flex:1;"><label class="rc-lbl">Jumlah Kartu</label><input id="rc-kartu" type="number" class="rc-in" value="' + g.kartu + '" oninput="RandomCard.info()"></div>' +
      '<div style="flex:1;"><label class="rc-lbl">Jumlah Bom</label><input id="rc-bom" type="number" class="rc-in" value="' + g.bom + '" oninput="RandomCard.info()"></div>' +
      '<div style="flex:1;"><label class="rc-lbl">Waktu (dtk)</label><input id="rc-waktu" type="number" class="rc-in" value="' + g.waktu + '"></div></div>' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Jumlah kartu sudah termasuk bom. Minimal 1 bom.</div></div>' +
      '<div class="rc-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Soal Pilihan Ganda</b>' +
      '<button type="button" onclick="RandomCard.prompt()" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Format: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 (satu soal per baris). Gambar: tulis @nama.</div>' +
      '<textarea id="rc-soal" class="rc-in" rows="9" oninput="RandomCard.info()" placeholder="Ibu kota Indonesia adalah | Jakarta | Bandung | Medan | Surabaya">' + esc(g.soal) + '</textarea>' +
      '<div id="rc-info" style="font-size:12px;font-weight:800;margin-top:6px;"></div></div>' +
      '<button type="button" class="rc-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="RandomCard.simpan()">💾 SIMPAN GAME</button>';
  }
  function rHud() {
    var aman = P.kartu.filter(function (k) { return !k.bomb; }).length;
    return '<div style="display:flex;gap:8px;margin-bottom:12px;color:#fff;text-align:center;">' +
      [['Aman', P.benar + '/' + aman], ['Skor', P.skor], ['Bom', P.g.bom]].map(function (x) { return '<div style="flex:1;background:rgba(255,255,255,.15);border-radius:12px;padding:8px;"><div style="font-size:11px;opacity:.85;">' + x[0] + '</div><div style="font-size:18px;font-weight:900;">' + x[1] + '</div></div>'; }).join('') + '</div>';
  }
  function gridHtml(buka) {
    return '<div class="rc-grid">' + P.kartu.map(function (k, i) {
      var c = k.st === 1 ? 'ok' : k.st === 2 ? 'boom' : (buka && k.bomb ? 'boom' : buka ? 'sisa' : '');
      var isi = c === 'ok' ? '✅' : c === 'boom' ? '💥' : buka ? '❔' : (i + 1);
      return '<button type="button" class="rc-k ' + c + '"' + (buka || k.st ? ' disabled' : ' onclick="RandomCard.buka(' + i + ')"') + '>' + isi + '</button>';
    }).join('') + '</div>';
  }
  function rMain() {
    var h = back('RandomCard.keluar()', '← Keluar Game') + kepala('💣', esc(P.g.judul), 'Pilih kartu. Jawab benar atau bom meledak!') + rHud();
    if (P.q == null) return h + gridHtml(false);
    var s = P.kartu[P.q].soal;
    return h + '<div class="rc-card"><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;"><div style="font-size:20px;">⏱</div>' +
      '<div style="flex:1;height:12px;background:#e2e8f0;border-radius:99px;overflow:hidden;"><div id="rc-fill" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;transition:background .3s;"></div></div>' +
      '<b id="rc-tt" style="min-width:28px;text-align:right;">' + P.g.waktu + '</b></div>' +
      '<div style="font-size:16px;font-weight:800;line-height:1.45;">' + rich(s.q) + '</div></div>' +
      P.opts.map(function (o, i) { return '<button type="button" class="rc-op" onclick="RandomCard.jawab(' + i + ')"><b>' + 'ABCD'[i] + '.</b> ' + rich(o.t) + '</button>'; }).join('');
  }
  function rHasil() {
    var menang = P.menang;
    return back('RandomCard.ke(\'daftar\')', '← Daftar Game') +
      '<div style="text-align:center;color:#fff;margin:6px 0 14px;"><div style="font-size:64px;">' + (menang ? '🏆' : '💥') + '</div>' +
      '<div style="font-size:24px;font-weight:900;">' + (menang ? 'Semua Kartu Aman!' : 'BOOM!') + '</div>' +
      '<div style="font-size:13px;opacity:.9;margin-top:4px;">' + esc(P.alasan) + '</div></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:14px;color:#fff;text-align:center;">' +
      [['Kartu Aman', P.benar], ['Skor', P.skor], ['Rekor', P.g.best]].map(function (x) { return '<div style="flex:1;background:rgba(255,255,255,.15);border-radius:12px;padding:10px;"><div style="font-size:11px;opacity:.85;">' + x[0] + '</div><div style="font-size:20px;font-weight:900;">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      gridHtml(true) +
      '<button type="button" class="rc-big" style="margin-top:14px;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" onclick="RandomCard.main(\'' + P.g.id + '\')">🔄 MAIN LAGI</button>';
  }

  /* ---------- permainan ---------- */
  function mulai(id) {
    var g = cari(id); if (!g) return;
    var soal = parseSoal(g.soal), perlu = g.kartu - g.bom;
    if (soal.length < perlu) { alert('Soal kurang. Game ini butuh ' + perlu + ' soal, baru ada ' + soal.length + '. Tambahkan lewat tombol Edit.'); return; }
    var deck = acak(soal).slice(0, perlu).map(function (s) { return { bomb: false, soal: s, st: 0 }; });
    for (var i = 0; i < g.bom; i++) deck.push({ bomb: true, soal: null, st: 0 });
    stop();
    P = { g: g, kartu: acak(deck), q: null, opts: [], benar: 0, skor: 0, kunci: false, menang: false, alasan: '', raf: 0, t0: 0, warna: '', tt: -1 };
    V.v = 'main'; bunyi('mulai'); tampil(); render();
  }
  function stop() { if (P && P.raf) { cancelAnimationFrame(P.raf); P.raf = 0; } }
  function tick(s) {
    var el = $(ID);
    if (P !== s || s.kunci || !el || !el.classList.contains('gq-active')) return;
    var sisa = s.g.waktu - (performance.now() - s.t0) / 1000, f = $('rc-fill'), t = $('rc-tt');
    if (sisa <= 0) { ledak('⏰ Waktu habis, bom meledak!', s.q); return; }
    var w = sisa <= 3 ? '#f43f5e' : sisa <= s.g.waktu / 2 ? '#fb923c' : '#34d399';
    if (f) { f.style.transform = 'scaleX(' + (sisa / s.g.waktu) + ')'; if (s.warna !== w) { s.warna = w; f.style.background = w; } }
    var n = Math.ceil(sisa); if (s.tt !== n) { s.tt = n; if (t) t.textContent = n; if (n <= 3) bunyi('tik', n); }
    s.raf = requestAnimationFrame(function () { tick(s); });
  }
  function ledak(alasan, idx) {
    if (!P) return;
    stop(); P.kunci = true; bunyi('boom');
    if (idx != null) P.kartu[idx].st = 2;
    P.alasan = alasan; P.menang = false; selesai();
  }
  function selesai() {
    if (P.menang) bunyi('menang');
    if (P.skor > (P.g.best || 0)) P.g.best = P.skor;
    simpan();
    if (window.RiwayatGame) RiwayatGame.catat({ ref: P, g: 'rc', j: P.g.judul, s: P.skor, b: P.benar, x: P.menang ? 0 : 1, m: P.menang });
    V.v = 'hasil'; render(); window.scrollTo(0, 0);
  }
  function bukaKartu(i) {
    if (!P || P.q != null || P.kartu[i].st) return;
    if (P.kartu[i].bomb) { P.kartu[i].st = 2; ledak('Kamu membuka kartu bom!'); return; }
    var s = P.kartu[i].soal;
    P.q = i; P.kunci = false; P.t0 = performance.now(); P.warna = ''; P.tt = -1; bunyi('buka');
    P.opts = acak([{ t: s.b, ok: true }].concat(s.s.map(function (x) { return { t: x, ok: false }; })));
    render();
  }
  function jawab(i) {
    if (!P || P.kunci || P.q == null) return;
    P.kunci = true; stop(); bunyi(P.opts[i].ok ? 'benar' : 'salah');
    var sisa = Math.max(0, P.g.waktu - (performance.now() - P.t0) / 1000), s = P, idx = P.q, benar = P.opts[i].ok;
    document.querySelectorAll('#' + ID + ' .rc-op').forEach(function (b, n) {
      if (s.opts[n].ok) { b.style.background = '#bbf7d0'; b.style.borderColor = '#16a34a'; }
      else if (n === i) { b.style.background = '#fecaca'; b.style.borderColor = '#dc2626'; }
    });
    setTimeout(function () {
      if (P !== s) return;
      if (!benar) { ledak('Jawaban salah, bom meledak!', idx); return; }
      s.kartu[idx].st = 1; s.benar++; s.skor += 10 + Math.ceil(sisa); s.q = null; s.kunci = false;
      if (s.kartu.every(function (k) { return k.bomb || k.st === 1; })) { s.menang = true; s.alasan = 'Hebat! Kamu menghindari semua bom.'; selesai(); }
      else render();
    }, 900);
  }

  /* ---------- editor, ekspor, impor ---------- */
  function info() {
    var e = $('rc-info'); if (!e) return;
    var n = parseSoal($('rc-soal').value).length, k = angka($('rc-kartu').value, 0, 999, 0), b = angka($('rc-bom').value, 0, 999, 0), perlu = Math.max(0, k - b);
    e.style.color = n >= perlu ? '#059669' : '#dc2626';
    e.textContent = 'Soal valid: ' + n + ' • Dibutuhkan: ' + perlu + (n >= perlu ? ' ✅' : ' (kurang ' + (perlu - n) + ')');
  }
  function simpanEdit() {
    var k = angka($('rc-kartu').value, 3, 60, 0), b = angka($('rc-bom').value, 1, 59, 0), w = angka($('rc-waktu').value, 3, 300, 0);
    if (!k || !b || !w) { alert('Isi jumlah kartu (3-60), bom (minimal 1), dan waktu (3-300 detik).'); return; }
    if (b >= k) { alert('Jumlah bom harus lebih kecil dari jumlah kartu.'); return; }
    var soal = $('rc-soal').value, n = parseSoal(soal).length;
    if (n < k - b) { alert('Soal kurang. Butuh ' + (k - b) + ' soal, baru ada ' + n + '.'); return; }
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('rc'), best: 0, dek: V.dek || '' }; games.push(g); }
    g.judul = $('rc-judul').value.trim().slice(0, 60) || 'Random Card ' + games.length; g.kartu = k; g.bom = b; g.waktu = w; g.soal = soal;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-rc-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-rc-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="rc-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) { return { judul: g.judul, kartu: g.kartu, bom: g.bom, waktu: g.waktu, soal: g.soal, dek: dekNama || '' }; }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek</div>' +
      '<button type="button" class="rc-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="rc-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (RCG-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'RANDOMCARD_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('RCG-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
  function proses(teks) {
    try {
      teks = String(teks || '').trim();
      if (teks.indexOf('RCG-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-rc-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Random Card.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="rc-kode" class="rc-in" rows="3" placeholder="Tempel kode RCG-... di sini"></textarea>' +
      '<button type="button" class="rc-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="rc-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('rc-kode').value); };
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
      '<input id="rc-nama" class="rc-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="rc-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('rc-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilih, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="rc-tujuan" class="rc-in">' + opsiDek(tanpa, pilih) + '</select>' +
      '<button type="button" class="rc-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('rc-tujuan').value; o.remove(); ok(v); };
  }
  function dekBaru() {
    var cur = V.dek ? dekById(V.dek) : null;
    dialogNama('📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru', '', function (n) {
      var full = (cur ? cur.nama + '::' : '') + n;
      if (deks.some(function (x) { return x.nama === full; })) { alert('Nama itu sudah dipakai di sini.'); return; }
      deks.push({ id: idBaru('rd'), nama: full }); simpan(); render();
    });
  }
  function menuDek(id) {
    var d = dekById(id); if (!d) return;
    var tb = function (k, t, gaya) { return '<button type="button" class="rc-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
    var pesan = 'Dek "' + d.nama.split('::').pop() + '" beserta ' + jd + ' subdek dan ' + jg + ' game di dalamnya akan dihapus.';
    if (typeof gqHapusAman === 'function') gqHapusAman({ judul: 'Hapus dek?', pesan: pesan, aksi: aksi, sukses: 'Dek dihapus.', pulihkan: function () { deks = dekLama; games = gameLama; simpan(); render(); } });
    else if (confirm(pesan)) aksi();
  }

  /* ---------- API & kaitan ke menu Latihan ---------- */
  window.RandomCard = {
    ke: function (v) { stop(); if (v === 'menu') V.dek = null; V.v = v; render(); window.scrollTo(0, 0); },
    edit: function (id) { var g = id && cari(id); V.g = g ? { id: g.id, judul: g.judul, kartu: g.kartu, bom: g.bom, waktu: g.waktu, soal: g.soal } : { id: '', judul: '', kartu: 9, bom: 2, waktu: 15, soal: '' }; V.v = 'edit'; render(); info(); window.scrollTo(0, 0); },
    simpan: simpanEdit, info: info, main: mulai, buka: bukaKartu, jawab: jawab, ekspor: ekspor, impor: impor, hapus: hapus,
    bukaDek: function (id) { stop(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { if (window.PromptAI) PromptAI.buka('game_rc', 'Game Random Card', PROMPT); else salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); },
    keluar: function () { stop(); V.v = 'daftar'; render(); }
  };
  window.bukaGames = function () { stop(); V.dek = null; V.v = 'menu'; tampil(); render(); };

  function kartuMenu() {
    var el = $('gq-latihan-pilih'); if (!el || $('gq-card-games')) return;
    var d = document.createElement('div'); d.id = 'gq-card-games'; d.onclick = function () { bunyi('klik'); window.bukaGames(); };
    d.style.cssText = 'cursor:pointer;background:linear-gradient(135deg,#dc2626,#9f1239);color:#fff;border-radius:22px;padding:18px;margin-bottom:14px;box-shadow:0 10px 24px rgba(15,23,42,.35);position:relative;overflow:hidden;';
    d.innerHTML = '<div style="position:absolute;right:-10px;top:-14px;font-size:92px;opacity:.16;">💣</div><div style="font-size:30px;">💣</div><div style="font-size:20px;font-weight:900;margin:4px 0;">Games</div>' +
      '<div style="font-size:13px;opacity:.92;line-height:1.45;">Belajar lewat permainan seru: Random Card (kartu bom), Spinner (roda soal), Piano Kuis (kotak jawaban turun), Tembak Kuis, Tembak Salah (pernyataan benar/salah), Susun Kalimat (bubble kata), dan Memory (cocokkan kartu).</div>' +
      '<div style="display:inline-block;background:#fff;color:#9f1239;border-radius:12px;padding:9px 18px;font-weight:900;font-size:13px;margin-top:12px;">Main Game ▶</div>';
    el.appendChild(d);
  }
  var asli = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { stop(); if (asli) asli.apply(this, arguments); kartuMenu(); };

  muat(); pasangCss(); buatLayar(); setTimeout(kartuMenu, 400);
})();

/* ===== GAMES (di menu Latihan) : SPINNER / RODA NOMOR SOAL ===== */
(function () {
  'use strict';
  var K = 'gq_sp_games_v1', K2 = 'gq_sp_dek_v1', ID = 'gq-spinner', TIPE = 'SPINNER_V1', MAKS = 60;
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, fokus: 'sp-pg' }, P = null;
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
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-sp-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-sp-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-sp-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.sp-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.sp-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.sp-big[disabled]{cursor:default;}' +
      '.sp-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.sp-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.sp-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.sp-op{width:100%;text-align:left;min-height:52px;border:2px solid #c7d2fe;border-radius:14px;background:#fff;color:#1e1b4b;font-size:14px;font-weight:700;padding:10px 12px;margin-bottom:8px;cursor:pointer;font-family:inherit;}' +
      '.sp-op.on{border-color:#4f46e5;background:#eef2ff;}' +
      '.sp-op[disabled]{cursor:default;}' +
      '@keyframes sp-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@keyframes sp-muncul{0%{transform:scale(.94)}100%{transform:scale(1)}}' +
      '@media (prefers-reduced-motion:reduce){#sp-roda{transition-duration:1ms !important}}';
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
    el.innerHTML = ({ daftar: rDaftar, edit: rEdit, main: rMain, hasil: rHasil }[V.v])();
    tombolSuara();
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-sp' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="sp-card" onclick="Spinner.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="sp-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();Spinner.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
      var S = semuaSoal(g);
      return '<div class="sp-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">🎡 ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + S.list.length + ' soal (PG ' + S.n[0] + ' • Kompleks ' + S.n[1] + ' • B/S ' + S.n[2] + ')' + (g.waktu ? ' • ' + g.waktu + ' dtk' : '') + (g.best ? ' • 🏆 ' + g.best + ' putaran' : '') + '</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="sp-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="Spinner.main(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="sp-ib" style="background:#f1f5f9;" onclick="Spinner.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="sp-ib" style="background:#f1f5f9;" onclick="Spinner.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="sp-ib" style="background:#f1f5f9;" onclick="Spinner.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="sp-ib" style="background:#fee2e2;color:#b91c1c;" onclick="Spinner.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('Spinner.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('bukaGames()', '← Games')) +
      kepala(cur ? '📂' : '🎡', cur ? esc(pendek(cur)) : 'Spinner', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game roda soal') +
      '<div style="display:flex;gap:8px;"><button type="button" class="sp-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="Spinner.edit()">➕ Game Baru</button>' +
      '<button type="button" class="sp-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#059669);color:#fff;font-size:14px;" onclick="Spinner.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="sp-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Spinner.impor()">📥 Impor</button>' +
      '<button type="button" class="sp-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'sp\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="sp-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Spinner.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }

  function kartuJenis(id, judul, ket, kunci, contoh, isi) {
    return '<div class="sp-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">' + judul + '</b>' +
      '<button type="button" onclick="Spinner.prompt(\'' + kunci + '\')" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">' + ket + '</div>' +
      '<textarea id="' + id + '" class="sp-in" rows="6" onfocus="Spinner.fokus(\'' + id + '\')" oninput="Spinner.info()" placeholder="' + esc(contoh) + '">' + esc(isi) + '</textarea></div>';
  }
  function rEdit() {
    var g = V.g;
    return back('Spinner.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Spinner' : 'Spinner Baru', 'Isi soal, nomornya otomatis di roda') +
      '<div class="sp-card"><label class="sp-lbl" style="margin-top:0;">Judul Game</label><input id="sp-judul" class="sp-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Roda Soal IPAS">' +
      '<label style="display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;"><input type="checkbox" id="sp-kunci" style="width:22px;height:22px;flex:0 0 auto;"' + (g.kunci ? ' checked' : '') + '><span>Tampilkan jawaban benar saat pemain salah</span></label>' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Kalau tidak dicentang, soal yang salah tetap di roda tanpa membocorkan kuncinya.</div>' +
      '<label class="sp-lbl">Waktu per soal (detik)</label><input id="sp-waktu" type="number" min="0" max="300" class="sp-in" value="' + (g.waktu || 0) + '" placeholder="0">' +
      '<div style="font-size:11px;color:#64748b;margin-top:6px;">Isi 0 untuk tanpa batas waktu. Kalau waktu habis, soal dianggap salah dan nomornya tetap di roda.</div></div>' +
      '<div class="sp-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam soal atau pilihan jawaban agar gambarnya muncul.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="sp-img-nama" class="sp-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="sp-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Spinner.unggahGambar(this)"></label></div>' +
      '<button type="button" class="sp-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Spinner.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="sp-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      kartuJenis('sp-pg', '1️⃣ Pilihan Ganda', 'Format: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 (satu soal per baris).', 'pg', 'Ibu kota Indonesia adalah | Jakarta | Bandung | Medan | Surabaya', g.pg) +
      kartuJenis('sp-pgk', '2️⃣ Pilihan Ganda Kompleks (2 jawaban)', 'Format: Pertanyaan | Benar 1 | Benar 2 | Salah 1 | Salah 2. Pemain harus memilih kedua jawaban yang benar.', 'pgk', 'Dua contoh hewan herbivora adalah | Sapi | Kambing | Harimau | Elang', g.pgk) +
      kartuJenis('sp-bs', '3️⃣ Benar atau Salah', 'Format: Pernyataan | B atau S (satu soal per baris).', 'bs', 'Matahari adalah sumber energi utama di bumi | B', g.bs) +
      '<div class="sp-card"><div id="sp-info" style="font-size:12px;font-weight:800;"></div><div style="font-size:11px;color:#64748b;margin-top:6px;">Nomor di roda mengikuti urutan: Pilihan Ganda, lalu Kompleks, lalu Benar/Salah. Maksimal ' + MAKS + ' soal per game. Baris yang diawali # diabaikan.</div></div>' +
      '<button type="button" class="sp-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="Spinner.simpan()">💾 SIMPAN GAME</button>';
  }

  /* ---------- tampilan main: roda ---------- */
  function warna(i, n) { var c = i % WARNA.length; if (i === n - 1 && n > 1 && c === 0) c = 3; return WARNA[c]; }
  function xy(r, a) { var t = a * Math.PI / 180; return (r * Math.sin(t)).toFixed(2) + ' ' + (-r * Math.cos(t)).toFixed(2); }
  function svgRoda() {
    var L = P.sisa, n = L.length, R = 148, seg = 360 / n, h = '<svg viewBox="-150 -150 300 300" width="100%" height="100%" style="display:block;border-radius:50%;" aria-hidden="true">';
    if (n === 1) {
      h += '<circle class="sp-seg" data-i="0" r="' + R + '" fill="' + warna(0, 1) + '"/><text x="0" y="-105" text-anchor="middle" dy=".35em" font-size="34" font-weight="900" fill="#fff">' + L[0].no + '</text>';
    } else {
      var fs = Math.max(7, Math.min(24, 2 * Math.PI * R * 0.78 / n * 0.62));
      for (var i = 0; i < n; i++) {
        var a0 = i * seg, a1 = (i + 1) * seg, am = (i + 0.5) * seg;
        h += '<path class="sp-seg" data-i="' + i + '" d="M0 0L' + xy(R, a0) + 'A' + R + ' ' + R + ' 0 ' + (seg > 180 ? 1 : 0) + ' 1 ' + xy(R, a1) + 'Z" fill="' + warna(i, n) + '" stroke="#fff" stroke-width="1.5"/>';
        var kiri = am > 180;
        h += '<text transform="rotate(' + (kiri ? am + 90 : am - 90) + ') translate(' + (kiri ? -(R - 10) : R - 10) + ',0)" text-anchor="' + (kiri ? 'start' : 'end') + '" dy=".35em" font-size="' + fs.toFixed(1) + '" font-weight="900" fill="#fff" style="pointer-events:none;">' + L[i].no + '</text>';
      }
    }
    return h + '<circle r="' + R + '" fill="none" stroke="#fff" stroke-width="3"/></svg>';
  }
  function rHud() {
    return '<div style="display:flex;gap:8px;margin-bottom:12px;color:#fff;text-align:center;">' +
      [['Sisa', P.sisa.length + '/' + P.semua.length], ['Benar', P.benar], ['Salah', P.salah], ['Putaran', P.putaran]].map(function (x) { return '<div style="flex:1;background:rgba(255,255,255,.15);border-radius:12px;padding:8px 4px;"><div style="font-size:11px;opacity:.85;">' + x[0] + '</div><div style="font-size:18px;font-weight:900;">' + x[1] + '</div></div>'; }).join('') + '</div>';
  }
  function rMain() {
    return back('Spinner.keluar()', '← Keluar Game') + kepala('🎡', esc(P.g.judul), 'Putar roda, jawab nomor yang terpilih') + rHud() +
      '<div style="padding:26px 0 18px;">' +
      '<div id="sp-wrap" style="position:relative;width:86vw;max-width:340px;aspect-ratio:1/1;margin:0 auto;border-radius:50%;box-shadow:0 0 0 8px #fff,0 0 0 12px #4338ca,0 16px 34px rgba(0,0,0,.45);animation:sp-muncul .3s ease;">' +
      '<div style="position:absolute;left:50%;top:-28px;transform:translateX(-50%);width:0;height:0;border-left:16px solid transparent;border-right:16px solid transparent;border-top:34px solid #fbbf24;filter:drop-shadow(0 3px 2px rgba(0,0,0,.5));z-index:3;"></div>' +
      '<div style="position:absolute;inset:0;border-radius:50%;overflow:hidden;"><div id="sp-roda" style="width:100%;height:100%;border-radius:50%;transform:rotate(' + P.rot + 'deg);will-change:transform;">' + svgRoda() + '</div></div>' +
      '<div id="sp-hub" data-hening="1" onclick="Spinner.putar()" style="position:absolute;left:50%;top:50%;width:24%;aspect-ratio:1/1;transform:translate(-50%,-50%);border-radius:50%;background:#fff;box-shadow:0 0 0 5px #fbbf24,0 4px 12px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;color:#4338ca;cursor:pointer;z-index:2;">PUTAR</div>' +
      '</div></div>' +
      '<button type="button" id="gq-opt-sp-putar" data-hening="1" class="sp-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:17px;min-height:56px;" onclick="Spinner.putar()">🎡 PUTAR RODA</button>' +
      '<div style="text-align:center;color:#e2e8f0;font-size:12px;line-height:1.5;">Jawab benar: nomor tereliminasi. Jawab salah: nomor tetap di roda.</div>';
  }
  function rHasil() {
    var tg = P.benar + P.salah, akur = tg ? Math.round(P.benar / tg * 100) : 0;
    return back('Spinner.ke(\'daftar\')', '← Daftar Game') +
      '<div style="text-align:center;color:#fff;margin:6px 0 14px;"><div style="font-size:64px;">🏆</div>' +
      '<div style="font-size:24px;font-weight:900;">Semua Soal Tereliminasi!</div>' +
      '<div style="font-size:13px;opacity:.9;margin-top:4px;">' + (P.rekorBaru ? '🎉 Rekor baru: ' + P.putaran + ' putaran' : 'Selesai dalam ' + P.putaran + ' putaran • Rekor ' + P.g.best) + '</div></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:14px;color:#fff;text-align:center;">' +
      [['Soal', P.semua.length], ['Putaran', P.putaran], ['Salah', P.salah], ['Akurasi', akur + '%']].map(function (x) { return '<div style="flex:1;background:rgba(255,255,255,.15);border-radius:12px;padding:10px 4px;"><div style="font-size:11px;opacity:.85;">' + x[0] + '</div><div style="font-size:19px;font-weight:900;">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      '<button type="button" class="sp-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" onclick="Spinner.main(\'' + P.g.id + '\')">🔄 MAIN LAGI</button>';
  }

  /* ---------- permainan ---------- */
  function mulai(id) {
    var g = cari(id); if (!g) return;
    var S = semuaSoal(g);
    if (!S.list.length) { alert('Game ini belum punya soal yang valid. Tambahkan lewat tombol Edit.'); return; }
    stop(); tutupSoal();
    P = { g: g, semua: S.list, sisa: S.list.slice(), rot: Math.floor(Math.random() * 360), benar: 0, salah: 0, putaran: 0, sibuk: false, terpilih: -1, q: null, opts: [], pilih: [], terjawab: false, benarJwb: false, raf: 0, timer: 0, menang: false, rekorBaru: false, peta: petaGambar(g), warnaNo: '#4f46e5' };
    V.v = 'main'; bunyi('mulai'); tampil(); render();
  }
  function stop() { if (P) { if (P.raf) { cancelAnimationFrame(P.raf); P.raf = 0; } if (P.timer) { clearTimeout(P.timer); P.timer = 0; } } }
  function tutupSoal() { var o = $('gq-sp-q'); if (o) o.remove(); }
  function sudut(el) {
    var m = getComputedStyle(el).transform, v = m && m !== 'none' ? m.match(/matrix\(([^)]+)\)/) : null;
    if (!v) return 0; var p = v[1].split(',');
    return Math.atan2(parseFloat(p[1]), parseFloat(p[0])) * 180 / Math.PI;
  }
  function putar() {
    var s = P; if (!s || V.v !== 'main' || s.sibuk || !s.sisa.length) return;
    var el = $('sp-roda'); if (!el) return;
    s.sibuk = true; bunyi('putar');
    var n = s.sisa.length, seg = 360 / n, t = Math.floor(Math.random() * n), f = (0.2 + Math.random() * 0.6) * seg;
    var mau = ((-(t * seg + f)) % 360 + 360) % 360, cur = s.rot, curMod = ((cur % 360) + 360) % 360, delta = ((mau - curMod) + 360) % 360;
    var dur = 4600 + Math.floor(Math.random() * 900);
    s.terpilih = t; s.putaran++; s.rot = cur + 360 * (5 + Math.floor(Math.random() * 3)) + delta;
    var b = $('gq-opt-sp-putar'); if (b) { b.disabled = true; b.style.opacity = '.55'; }
    var h = $('sp-hub'); if (h) h.style.pointerEvents = 'none';
    el.style.transition = 'transform ' + dur + 'ms cubic-bezier(.12,.62,.1,1)';
    el.style.transform = 'rotate(' + s.rot + 'deg)';
    var last = -1, lastT = 0;
    (function lp() {
      if (P !== s || !s.sibuk || !document.body.contains(el)) return;
      var idx = Math.floor((((-sudut(el)) % 360 + 360) % 360) / seg) % n, now = performance.now();
      if (idx !== last) { if (last >= 0 && now - lastT > 55) { bunyi('tik'); lastT = now; } last = idx; }
      s.raf = requestAnimationFrame(lp);
    })();
    s.timer = setTimeout(function () { if (P === s) selesaiPutar(s); }, dur + 80);
  }
  function selesaiPutar(s) {
    s.timer = 0; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var q = s.sisa[s.terpilih], n = s.sisa.length, el = $('sp-roda');
    if (el) {
      var svg = el.querySelector('svg'), sg = el.querySelector('.sp-seg[data-i="' + s.terpilih + '"]');
      if (svg && sg) { var c = sg.cloneNode(false); c.removeAttribute('class'); c.setAttribute('fill', 'rgba(255,255,255,.38)'); c.setAttribute('stroke', '#fde047'); c.setAttribute('stroke-width', '4'); c.style.pointerEvents = 'none'; svg.appendChild(c); }
    }
    bunyi('buka');
    s.timer = setTimeout(function () { s.timer = 0; if (P === s && V.v === 'main') bukaSoal(s, q, warna(s.terpilih, n)); }, 700);
  }

  /* ---------- jendela soal ---------- */
  function opsiHtml(s) {
    var q = s.q, peta = s.peta;
    if (q.t === 'bs') {
      return '<div style="display:flex;gap:10px;">' +
        '<button type="button" id="gq-opt-sp-b1" class="sp-op" style="text-align:center;font-size:16px;font-weight:900;min-height:60px;" onclick="Spinner.pilihBS(true)">✅ Benar</button>' +
        '<button type="button" id="gq-opt-sp-b0" class="sp-op" style="text-align:center;font-size:16px;font-weight:900;min-height:60px;" onclick="Spinner.pilihBS(false)">❌ Salah</button></div>';
    }
    var kmp = q.t === 'pgk';
    return s.opts.map(function (o, i) {
      return '<button type="button" id="gq-opt-sp-o' + i + '" class="sp-op" onclick="Spinner.' + (kmp ? 'centang' : 'pilih') + '(' + i + ')">' +
        (kmp ? '<span class="sp-cb" style="margin-right:6px;">☐</span>' : '<b>' + 'ABCD'[i] + '.</b> ') + rich(o.t, peta) + '</button>';
    }).join('') + (kmp ? '<button type="button" id="gq-opt-sp-jwb" class="sp-big" disabled style="background:#4f46e5;color:#fff;opacity:.5;margin:2px 0 0;" onclick="Spinner.jawabPGK()">✅ JAWAB</button>' : '');
  }
  function bukaSoal(s, q, warnaNo) {
    tutupSoal();
    s.q = q; s.warnaNo = warnaNo; s.terjawab = false; s.pilih = []; s.benarJwb = false;
    if (q.t === 'pg') s.opts = acak([{ t: q.a, ok: true }].concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    else if (q.t === 'pgk') s.opts = acak(q.c.map(function (x) { return { t: x, ok: true }; }).concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    else s.opts = [];
    var jenis = q.t === 'pg' ? 'Pilihan Ganda' : q.t === 'pgk' ? 'Pilihan Ganda Kompleks • pilih 2 jawaban' : 'Benar atau Salah';
    var o = document.createElement('div'); o.id = 'gq-sp-q'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.88);z-index:99980;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:94vh;overflow-y:auto;border-radius:22px;padding:16px;box-sizing:border-box;animation:sp-pop .28s ease;">' +
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;"><div style="flex:0 0 auto;min-width:58px;height:58px;padding:0 8px;box-sizing:border-box;border-radius:18px;background:' + warnaNo + ';color:#fff;display:flex;align-items:center;justify-content:center;font-size:' + (q.no > 99 ? 20 : 26) + 'px;font-weight:900;">' + q.no + '</div>' +
      '<div style="min-width:0;"><div style="font-size:12px;font-weight:800;color:#64748b;">Soal nomor ' + q.no + '</div><div style="font-size:13px;font-weight:900;color:#4338ca;">' + jenis + '</div></div></div>' +
      (s.g.waktu > 0 ? '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;"><div style="font-size:18px;">⏱</div><div style="flex:1;height:12px;background:#e2e8f0;border-radius:99px;overflow:hidden;"><div id="sp-fill" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;"></div></div><b id="sp-tt" style="min-width:28px;text-align:right;">' + s.g.waktu + '</b></div>' : '') +
      '<div style="font-size:16px;font-weight:800;line-height:1.5;margin-bottom:14px;word-break:break-word;">' + rich(q.q, s.peta) + '</div>' +
      '<div id="sp-opsi">' + opsiHtml(s) + '</div><div id="sp-umpan"></div></div>';
    document.body.appendChild(o);
    mulaiWaktu(s);
  }
  function mulaiWaktu(s) {
    var w = s.g.waktu; if (!(w > 0)) return;
    var t0 = performance.now(), tt = -1, wr = '';
    (function lp() {
      var f = $('sp-fill'), t = $('sp-tt');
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
      var b = $('gq-opt-sp-o' + n); if (!b) return;
      var on = s.pilih.indexOf(n) >= 0; b.className = 'sp-op' + (on ? ' on' : '');
      var m = b.querySelector('.sp-cb'); if (m) m.textContent = on ? '☑' : '☐';
    });
    var j = $('gq-opt-sp-jwb'); if (j) { var ok = s.pilih.length === 2; j.disabled = !ok; j.style.opacity = ok ? '1' : '.5'; }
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
        var b = $('gq-opt-sp-b' + v); if (!b) return; b.disabled = true;
        if (s.pilih[0] === v) { if (benar) hijau(b); else merah(b); }
        else if (!benar && kunci && ((v === 1) === q.ans)) hijau(b);
        else b.style.opacity = '.55';
      });
    } else {
      s.opts.forEach(function (o, n) {
        var b = $('gq-opt-sp-o' + n); if (!b) return; b.disabled = true;
        if (s.pilih.indexOf(n) >= 0) { if (o.ok) hijau(b); else merah(b); }
        else if (o.ok && !benar && kunci) hijau(b);
        else b.style.opacity = '.6';
      });
      var j = $('gq-opt-sp-jwb'); if (j) j.remove();
    }
    var kunciTeks = !benar && kunci ? '<div style="margin-top:6px;font-size:13px;font-weight:700;">Jawaban benar: ' + esc(q.t === 'pg' ? q.a : q.t === 'pgk' ? q.c.join(' dan ') : (q.ans ? 'Benar' : 'Salah')) + '</div>' : '';
    var u = $('sp-umpan'); if (!u) return;
    u.innerHTML = '<div style="margin:6px 0 10px;padding:12px;border-radius:14px;text-align:center;font-weight:900;font-size:15px;line-height:1.4;' + (benar ? 'background:#dcfce7;color:#166534;' : 'background:#fee2e2;color:#991b1b;') + '">' +
      (benar ? '✅ Benar! Nomor ' + q.no + ' tereliminasi.' : (habis ? '⏰ Waktu habis. ' : '❌ Belum tepat. ') + 'Nomor ' + q.no + ' tetap di roda.') + kunciTeks + '</div>' +
      '<button type="button" id="gq-opt-sp-lanjut" class="sp-big" style="background:linear-gradient(135deg,#4f46e5,#4338ca);color:#fff;margin:0;" onclick="Spinner.lanjut()">' + (benar && s.sisa.length === 1 ? '🏆 Selesai' : 'Lanjut ▶') + '</button>';
    try { u.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function lanjut() {
    var s = P; if (!s || !s.terjawab || !s.q) return;
    var q = s.q; tutupSoal();
    if (s.benarJwb) { s.sisa = s.sisa.filter(function (x) { return x !== q; }); s.benar++; bunyi('hapus'); } else s.salah++;
    s.q = null; s.sibuk = false; s.terjawab = false;
    if (!s.sisa.length) { selesai(); return; }
    render();
  }
  function selesai() {
    var g = P.g;
    if (!g.best || P.putaran < g.best) { g.best = P.putaran; P.rekorBaru = true; }
    P.menang = true; simpan(); bunyi('menang');
    if (window.RiwayatGame) RiwayatGame.catat({ ref: P, g: 'sp', j: g.judul, s: Math.max(0, P.benar * 100 - P.salah * 25), b: P.benar, x: P.salah, m: true });
    V.v = 'hasil'; render(); window.scrollTo(0, 0);
  }

  /* ---------- editor ---------- */
  function teksSemua() { return ['sp-pg', 'sp-pgk', 'sp-bs'].map(function (i) { var e = $(i); return e ? e.value : ''; }).join('\n'); }
  function info() {
    var e = $('sp-info'); if (!e) return;
    var S = semuaSoal({ pg: $('sp-pg').value, pgk: $('sp-pgk').value, bs: $('sp-bs').value }), n = S.list.length, peta = petaGambar(V.g);
    var hilang = namaGambar(teksSemua()).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n && n <= MAKS ? '#059669' : '#dc2626') + ';">Soal valid: PG ' + S.n[0] + ' • Kompleks ' + S.n[1] + ' • B/S ' + S.n[2] + ' = ' + n + (n > MAKS ? ' (maks. ' + MAKS + ')' : n ? ' ✅' : '') + '</div>';
    if (S.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + S.rusak + ' baris belum valid dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('sp-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar(teksSemua()).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Spinner.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Spinner'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('sp-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $(V.fokus) || $('sp-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('sp-pg').value, pgk = $('sp-pgk').value, bs = $('sp-bs').value;
    var S = semuaSoal({ pg: pg, pgk: pgk, bs: bs }), n = S.list.length;
    if (!n) { alert('Belum ada soal yang valid. Isi minimal satu soal pada salah satu jenis.'); return; }
    if (n > MAKS) { alert('Maksimal ' + MAKS + ' soal per game agar roda tetap terbaca. Kurangi ' + (n - MAKS) + ' soal atau pecah menjadi dua game.'); return; }
    if (S.rusak && !confirm(S.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('sp'), best: 0, dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg || g.pgk !== pgk || g.bs !== bs) g.best = 0;
    g.judul = $('sp-judul').value.trim().slice(0, 60) || 'Spinner ' + games.length;
    g.pg = pg; g.pgk = pgk; g.bs = bs; g.kunci = !!$('sp-kunci').checked;
    var w = parseInt($('sp-waktu').value, 10); g.waktu = isNaN(w) ? 0 : Math.max(0, Math.min(300, w));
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
    var o = $('gq-sp-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-sp-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="sp-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar([g.pg, g.pgk, g.bs].join('\n')).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    return { judul: g.judul, pg: g.pg || '', pgk: g.pgk || '', bs: g.bs || '', kunci: !!g.kunci, waktu: g.waktu || 0, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="sp-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="sp-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (SPN-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'SPINNER_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('SPN-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = { id: idBaru('sp'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Spinner', pg: f(x.pg), pgk: f(x.pgk), bs: f(x.bs), kunci: !!x.kunci, waktu: Math.max(0, Math.min(300, parseInt(x.waktu, 10) || 0)), best: 0, gambar: {} };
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
      if (teks.indexOf('SPN-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-sp-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Spinner.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="sp-kode" class="sp-in" rows="3" placeholder="Tempel kode SPN-... di sini"></textarea>' +
      '<button type="button" class="sp-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="sp-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('sp-kode').value); };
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
      '<input id="sp-nama" class="sp-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="sp-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('sp-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="sp-tujuan" class="sp-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="sp-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('sp-tujuan').value; o.remove(); ok(v); };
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
    var tb = function (k, t, gaya) { return '<button type="button" class="sp-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.Spinner = {
    buka: function () { stop(); tutupSoal(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { stop(); tutupSoal(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { stop(); tutupSoal(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      stop(); tutupSoal();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', pgk: g.pgk || '', bs: g.bs || '', kunci: !!g.kunci, waktu: g.waktu || 0, gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', pgk: '', bs: '', kunci: false, waktu: 0, gambar: {} };
      V.baru = {}; V.fokus = 'sp-pg'; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    simpan: simpanEdit, info: info, fokus: function (id) { V.fokus = id; },
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    main: mulai, putar: putar, pilih: pilih, pilihBS: pilihBS, centang: centang, jawabPGK: jawabPGK, lanjut: lanjut,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function (k) { var t = PROMPTS[k] || PROMPTS.pg; if (window.PromptAI) PromptAI.buka('game_sp_' + (PROMPTS[k] ? k : 'pg'), 'Game Spinner (' + (PROMPTS[k] ? k.toUpperCase() : 'PG') + ')', t); else salin(t, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); },
    keluar: function () { stop(); tutupSoal(); V.v = 'daftar'; render(); window.scrollTo(0, 0); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { stop(); tutupSoal(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { stop(); tutupSoal(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  muat(); pasangCss(); buatLayar();
})();

/* ===== GAMES (di menu Latihan) : PIANO KUIS / KOTAK JAWABAN TURUN ===== */
(function () {
  'use strict';
  var K = 'gq_tl_games_v1', K2 = 'gq_tl_dek_v1', ID = 'gq-tiles', TIPE = 'TILES_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, id: null }, S = null;
  /* t = detik yang dibutuhkan kotak dari muncul sampai menyentuh dasar */
  var KEC = { pelan: { n: 'Pelan', t: 14, e: '🐢' }, sedang: { n: 'Sedang', t: 10, e: '🚶' }, cepat: { n: 'Cepat', t: 7, e: '🏃' }, kilat: { n: 'Kilat', t: 4.5, e: '⚡' } };
  var URUT = ['pelan', 'sedang', 'cepat', 'kilat'];
  var WARNA = ['#2563eb', '#7c3aed', '#db2777', '#0d9488'];
  var PROMPT = 'Buatkan 10 soal pilihan ganda SD tentang [TOPIK]. Format wajib, satu soal per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam teks. Jawaban dibuat singkat (maksimal 3 kata) agar muat di kotak kecil:\nPertanyaan | Jawaban benar | Salah 1 | Salah 2 | Salah 3';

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
      if (!d) { d = { id: idBaru('td'), nama: path }; deks.push(d); }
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
  function rich(t, peta, mh) {
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) {
      var u = peta[n.toLowerCase()];
      return u ? '<img src="' + u + '" style="display:block;margin:4px auto;max-width:100%;max-height:' + mh + 'px;border-radius:8px;">' : m;
    });
  }

  /* ---------- soal: hanya pilihan ganda (format sama dengan editor kuis) ---------- */
  function bagi(l) { return l.split('|').map(function (x) { return x.trim(); }); }
  function beda(a) { var s = {}; for (var i = 0; i < a.length; i++) { var k = a[i].toLowerCase(); if (s[k]) return false; s[k] = 1; } return true; }
  function parsePG(teks) {
    var ok = [], rusak = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var p = bagi(l);
      if (p.length >= 5 && p.slice(0, 5).every(Boolean) && beda(p.slice(1, 5))) ok.push({ q: p[0], a: p[1], w: [p[2], p[3], p[4]] }); else rusak++;
    });
    return { ok: ok, rusak: rusak };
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
  var NOTE = [523, 587, 659, 784, 880, 1046];
  var SFX = {
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    tik: function () { nada(880, 0, 0.08, 'square', 0.07, 700); },
    benar: function () { nada(NOTE[S ? S.skor % NOTE.length : 0], 0, 0.16, 'triangle', 0.2); nada(NOTE[S ? (S.skor + 2) % NOTE.length : 2] * 1.5, 0.07, 0.14, 'sine', 0.12); },
    salah: function () { nada(190, 0, 0.18, 'sawtooth', 0.13); nada(140, 0.14, 0.3, 'sawtooth', 0.13); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-tl-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-tl-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-tl-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.tl-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.tl-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.tl-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.tl-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.tl-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.tl-kc{flex:1;min-width:0;min-height:74px;border:3px solid #c7d2fe;border-radius:14px;background:#fff;color:#1e1b4b;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer;padding:6px 2px;}' +
      '.tl-kc.on{border-color:#4f46e5;background:#eef2ff;color:#3730a3;}' +
      '@keyframes tl-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@keyframes tl-cd{0%{transform:scale(1.6);opacity:0}30%{opacity:1}100%{transform:scale(.9);opacity:.9}}';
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
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-tl' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="tl-card" onclick="Tiles.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="tl-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();Tiles.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
      var n = parsePG(g.pg).ok.length;
      return '<div class="tl-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">🎹 ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + n + ' soal pilihan ganda</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="tl-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="Tiles.siap(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="tl-ib" style="background:#f1f5f9;" onclick="Tiles.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="tl-ib" style="background:#f1f5f9;" onclick="Tiles.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="tl-ib" style="background:#f1f5f9;" onclick="Tiles.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="tl-ib" style="background:#fee2e2;color:#b91c1c;" onclick="Tiles.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('Tiles.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('bukaGames()', '← Games')) +
      kepala(cur ? '📂' : '🎹', cur ? esc(pendek(cur)) : 'Piano Kuis', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game kotak jawaban') +
      '<div style="display:flex;gap:8px;"><button type="button" class="tl-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#047857);color:#fff;font-size:14px;" onclick="Tiles.edit()">➕ Game Baru</button>' +
      '<button type="button" class="tl-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="Tiles.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="tl-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Tiles.impor()">📥 Impor</button>' +
      '<button type="button" class="tl-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'tl\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="tl-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Tiles.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }

  function rEdit() {
    var g = V.g;
    return back('Tiles.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Piano Kuis' : 'Piano Kuis Baru', 'Isi soal pilihan ganda') +
      '<div class="tl-card"><label class="tl-lbl" style="margin-top:0;">Judul Game</label><input id="tl-judul" class="tl-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Piano Kuis IPAS"></div>' +
      '<div class="tl-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam soal atau pilihan jawaban agar gambarnya muncul. Gambar di kotak jawaban akan tampil kecil.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="tl-img-nama" class="tl-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="tl-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Tiles.unggahGambar(this)"></label></div>' +
      '<button type="button" class="tl-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Tiles.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="tl-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      '<div class="tl-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Soal Pilihan Ganda</b>' +
      '<button type="button" onclick="Tiles.prompt()" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Format: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 (satu soal per baris). Buat jawaban singkat agar muat di kotak. Baris yang diawali # diabaikan.</div>' +
      '<textarea id="tl-pg" class="tl-in" rows="9" oninput="Tiles.info()" onfocus="Tiles.fokus()" placeholder="Ibu kota Indonesia adalah | Jakarta | Bandung | Medan | Surabaya">' + esc(g.pg) + '</textarea>' +
      '<div id="tl-info" style="font-size:12px;font-weight:800;margin-top:8px;"></div></div>' +
      '<button type="button" class="tl-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="Tiles.simpan()">💾 SIMPAN GAME</button>';
  }

  function rSiap() {
    var g = cari(V.id); if (!g) { V.v = 'daftar'; return rDaftar(); }
    var n = parsePG(g.pg).ok.length, kec = KEC[g.kec] ? g.kec : 'sedang', rek = g.best && g.best[kec] ? g.best[kec] : 0;
    return back('Tiles.ke(\'daftar\')', '← Daftar Game') + kepala('🎹', esc(g.judul), n + ' soal pilihan ganda') +
      '<div class="tl-card"><b style="font-size:14px;">🎚️ Pilih kecepatan turun</b>' +
      '<div style="display:flex;gap:6px;margin-top:10px;">' + URUT.map(function (k) {
        return '<button type="button" class="tl-kc' + (k === kec ? ' on' : '') + '" onclick="Tiles.kec(\'' + k + '\')"><div style="font-size:22px;">' + KEC[k].e + '</div>' + KEC[k].n + '<div style="font-size:10px;font-weight:700;opacity:.7;">' + KEC[k].t + ' dtk</div></button>';
      }).join('') + '</div>' +
      '<div style="font-size:12px;color:#64748b;margin-top:10px;line-height:1.5;">Angka di bawah nama adalah lama kotak turun dari atas sampai menyentuh dasar.' + (rek ? '<br>🏆 Rekor kecepatan ini: <b>' + rek + ' soal</b>' : '') + '</div></div>' +
      '<div class="tl-card" style="font-size:12.5px;line-height:1.6;"><b>Cara main</b><br>1. Baca pertanyaan di bar atas.<br>2. Empat kotak jawaban turun, ketuk yang benar.<br>3. Salah ketuk atau jawaban benar sampai ke dasar: <b>game over</b>.</div>' +
      '<button type="button" class="tl-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:17px;min-height:56px;" onclick="Tiles.main()">▶ MULAI</button>';
  }

  /* ---------- permainan ---------- */
  function fsz(t) {
    var s = String(t).replace(/@[A-Za-z0-9_\-]+/g, ''), n = s.length, lw = 0;
    s.split(/\s+/).forEach(function (w) { if (w.length > lw) lw = w.length; });
    var a = n > 45 ? 10 : n > 28 ? 11 : n > 14 ? 12 : 14, b = lw > 13 ? 9 : lw > 10 ? 10 : lw > 8 ? 12 : 14;
    return Math.min(a, b);
  }
  function stop() {
    if (S) { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } S.timers.forEach(clearTimeout); S.timers = []; S.st = 'selesai'; }
  }
  function tutupMain() { stop(); var o = $('gq-tl-play'); if (o) o.remove(); S = null; }
  function main() {
    var g = cari(V.id); if (!g) return;
    var list = parsePG(g.pg).ok;
    if (!list.length) { alert('Game ini belum punya soal yang valid. Tambahkan lewat tombol Edit.'); return; }
    tutupMain();
    var kec = KEC[g.kec] ? g.kec : 'sedang';
    var s = S = { g: g, kec: kec, t: KEC[kec].t, list: acak(list), idx: 0, skor: 0, st: 'hitung', tiles: [], raf: 0, timers: [], last: 0, peta: petaGambar(g), fh: 0, H: 100, q: null };
    var o = document.createElement('div'); o.id = 'gq-tl-play'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;z-index:99970;background:linear-gradient(180deg,#0f172a,#1e1b4b);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;';
    o.innerHTML =
      '<div style="display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 8px;color:#fff;">' +
      '<button type="button" id="gq-opt-tl-x" data-hening="1" onclick="Tiles.keluarMain()" style="width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '<div style="flex:1;font-weight:900;font-size:17px;">Skor <span id="tl-skor">0</span></div><div id="tl-no" style="font-size:12px;opacity:.85;">Soal 1/' + s.list.length + '</div></div>' +
      '<div id="tl-q" style="margin:0 10px;background:#fff;color:#1e1b4b;border-radius:14px;padding:10px 12px;font-weight:800;font-size:15px;line-height:1.4;max-height:30vh;overflow-y:auto;text-align:center;word-break:break-word;"></div>' +
      '<div id="tl-field" style="position:relative;flex:1;min-height:0;margin:10px;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.06);">' +
      '<div style="position:absolute;top:0;bottom:0;left:25%;width:1px;background:rgba(255,255,255,.12);"></div><div style="position:absolute;top:0;bottom:0;left:50%;width:1px;background:rgba(255,255,255,.12);"></div><div style="position:absolute;top:0;bottom:0;left:75%;width:1px;background:rgba(255,255,255,.12);"></div>' +
      '<div style="position:absolute;left:0;right:0;bottom:0;height:12px;background:linear-gradient(to top,rgba(244,63,94,.85),rgba(244,63,94,0));z-index:2;pointer-events:none;"></div></div>';
    document.body.appendChild(o);
    $('tl-field').addEventListener('pointerdown', function (e) {
      var t = e.target.closest ? e.target.closest('.tl-tile') : null;
      if (t && S === s) ketuk(s, parseInt(t.getAttribute('data-i'), 10));
    });
    $('tl-q').innerHTML = '<span style="opacity:.6;">Bersiap...</span>';
    bunyi('mulai'); hitung(s, 3);
  }
  function hitung(s, n) {
    if (S !== s) return;
    var f = $('tl-field'), c = $('tl-cd');
    if (c) c.remove();
    if (n === 0) { soal(s); return; }
    c = document.createElement('div'); c.id = 'tl-cd';
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:900;color:#fff;z-index:3;pointer-events:none;animation:tl-cd .9s ease;';
    c.textContent = n; f.appendChild(c); bunyi('tik');
    s.timers.push(setTimeout(function () { hitung(s, n - 1); }, 900));
  }
  function soal(s) {
    if (S !== s) return;
    var q = s.list[s.idx], f = $('tl-field'); s.q = q;
    $('tl-q').innerHTML = rich(q.q, s.peta, 110);
    $('tl-no').textContent = 'Soal ' + (s.idx + 1) + '/' + s.list.length; $('tl-skor').textContent = s.skor;
    f.querySelectorAll('.tl-tile').forEach(function (e) { e.remove(); });
    s.fh = f.clientHeight; s.H = Math.max(92, Math.min(150, Math.round(s.fh * 0.27)));
    var opts = acak([{ t: q.a, ok: true }].concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    s.tiles = opts.map(function (o, i) {
      var el = document.createElement('div'); el.className = 'tl-tile'; el.setAttribute('data-i', i);
      el.style.cssText = 'position:absolute;left:' + (i * 25) + '%;top:0;width:25%;height:' + s.H + 'px;box-sizing:border-box;padding:3px;will-change:transform;transform:translate3d(0,' + (-s.H) + 'px,0);cursor:pointer;';
      el.innerHTML = '<div style="width:100%;height:100%;box-sizing:border-box;border-radius:12px;background:' + WARNA[i] + ';color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px 4px;font-weight:800;line-height:1.25;overflow:hidden;word-break:break-word;font-size:' + fsz(o.t) + 'px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.25);pointer-events:none;"><div style="max-width:100%;">' + rich(o.t, s.peta, 50) + '</div></div>';
      f.appendChild(el);
      return { el: el, box: el.firstChild, y: -s.H, ok: o.ok };
    });
    s.st = 'jalan'; s.last = 0;
    if (!s.raf) s.raf = requestAnimationFrame(function (ts) { tick(s, ts); });
  }
  function tick(s, ts) {
    s.raf = 0;
    if (S !== s || s.st === 'selesai') return;
    if (s.st === 'jalan') {
      var dt = s.last ? Math.min(0.05, (ts - s.last) / 1000) : 0, v = s.fh / s.t;
      s.last = ts;
      s.tiles.forEach(function (t) { t.y += v * dt; t.el.style.transform = 'translate3d(0,' + t.y.toFixed(1) + 'px,0)'; });
      var bn = s.tiles.filter(function (t) { return t.ok; })[0];
      if (bn && bn.y + s.H >= s.fh) { over(s, 'waktu', -1); return; }
    } else s.last = 0;
    s.raf = requestAnimationFrame(function (t2) { tick(s, t2); });
  }
  function ketuk(s, i) {
    if (s.st !== 'jalan') return;
    var t = s.tiles[i]; if (!t) return;
    if (!t.ok) { over(s, 'salah', i); return; }
    s.st = 'jeda'; s.skor++; $('tl-skor').textContent = s.skor; bunyi('benar');
    t.box.style.background = '#16a34a'; t.box.style.transform = 'scale(1.06)';
    s.tiles.forEach(function (x) { if (x !== t) { x.el.style.transition = 'opacity .25s'; x.el.style.opacity = '.12'; } });
    s.timers.push(setTimeout(function () {
      if (S !== s) return;
      if (s.idx + 1 >= s.list.length) akhir(s, true, '');
      else { s.idx++; soal(s); }
    }, 450));
  }
  function over(s, alasan, i) {
    if (s.st === 'over' || s.st === 'selesai') return;
    s.st = 'over'; bunyi('salah');
    s.tiles.forEach(function (t, n) {
      if (n === i) t.box.style.background = '#dc2626';
      else if (t.ok) { t.box.style.background = '#16a34a'; t.box.style.outline = '3px solid #bbf7d0'; }
      else t.el.style.opacity = '.35';
    });
    s.timers.push(setTimeout(function () { akhir(s, false, alasan); }, 1200));
  }
  function akhir(s, menang, alasan) {
    if (S !== s) return;
    s.st = 'selesai'; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var g = s.g; g.best = g.best && typeof g.best === 'object' ? g.best : {};
    var lama = g.best[s.kec] || 0, rekor = s.skor > lama; if (rekor) g.best[s.kec] = s.skor;
    simpan(); if (menang) bunyi('menang');
    if (window.RiwayatGame) RiwayatGame.catat({ ref: s, g: 'tl', j: g.judul, s: s.skor, b: s.skor, x: menang ? 0 : 1, m: menang });
    var judul = menang ? '🏆 Semua Soal Terjawab!' : alasan === 'waktu' ? '⏰ Tidak Terjawab!' : '❌ Jawaban Salah!';
    var o = $('gq-tl-play'); if (!o) return;
    var p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;background:rgba(15,23,42,.9);z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    p.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:20px;box-sizing:border-box;text-align:center;animation:tl-pop .28s ease;">' +
      '<div style="font-size:12px;font-weight:900;color:#94a3b8;letter-spacing:2px;">' + (menang ? 'SELESAI' : 'GAME OVER') + '</div>' +
      '<div style="font-size:23px;font-weight:900;margin:4px 0 6px;">' + judul + '</div>' +
      (menang ? '' : '<div style="font-size:13px;color:#475569;line-height:1.5;margin-bottom:8px;">Jawaban benar: <b>' + esc(s.q ? s.q.a : '') + '</b></div>') +
      '<div style="display:flex;gap:8px;margin:12px 0;">' +
      [['Skor', s.skor], ['Rekor', g.best[s.kec] || 0], ['Kecepatan', KEC[s.kec].n]].map(function (x) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:8px 2px;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + x[0] + '</div><div style="font-size:18px;font-weight:900;color:#312e81;">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      (rekor && s.skor > 0 ? '<div style="font-size:13px;font-weight:900;color:#d97706;margin-bottom:10px;">🎉 Rekor baru!</div>' : '') +
      '<button type="button" id="gq-opt-tl-lagi" class="tl-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;" onclick="Tiles.main()">🔄 MAIN LAGI</button>' +
      '<button type="button" id="gq-opt-tl-ganti" class="tl-big" style="background:#e0e7ff;color:#3730a3;" onclick="Tiles.keluarMain()">🎚️ Ganti Kecepatan</button>' +
      '<button type="button" id="gq-opt-tl-keluar" class="tl-big" style="background:#f1f5f9;color:#475569;margin:0;" onclick="Tiles.keluarMain(true)">← Daftar Game</button></div>';
    o.appendChild(p);
  }

  /* ---------- editor ---------- */
  function info() {
    var e = $('tl-info'); if (!e) return;
    var P = parsePG($('tl-pg').value), n = P.ok.length, peta = petaGambar(V.g);
    var hilang = namaGambar($('tl-pg').value).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n ? '#059669' : '#dc2626') + ';">Soal valid: ' + n + (n ? ' ✅' : '') + '</div>';
    if (P.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + P.rusak + ' baris belum valid dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('tl-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar($('tl-pg').value).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Tiles.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Piano Kuis'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('tl-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $('tl-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('tl-pg').value, P = parsePG(pg), n = P.ok.length;
    if (!n) { alert('Belum ada soal yang valid. Isi minimal satu soal pilihan ganda.'); return; }
    if (P.rusak && !confirm(P.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('tl'), best: {}, kec: 'sedang', dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg) g.best = {};
    g.judul = $('tl-judul').value.trim().slice(0, 60) || 'Piano Kuis ' + games.length;
    g.pg = pg;
    var own = {}; namaGambar(pg).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }

  /* ---------- dialog, ekspor, impor ---------- */
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-tl-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-tl-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="tl-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar(g.pg).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    return { judul: g.judul, pg: g.pg || '', kec: g.kec || 'sedang', gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="tl-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="tl-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (TLS-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'PIANOKUIS_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('TLS-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = { id: idBaru('tl'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Piano Kuis', pg: typeof x.pg === 'string' ? x.pg.slice(0, 60000) : '', kec: KEC[x.kec] ? x.kec : 'sedang', best: {}, gambar: {} };
    if (!parsePG(g.pg).ok.length) return null;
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
      if (teks.indexOf('TLS-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-tl-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Piano Kuis.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="tl-kode" class="tl-in" rows="3" placeholder="Tempel kode TLS-... di sini"></textarea>' +
      '<button type="button" class="tl-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="tl-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('tl-kode').value); };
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
      '<input id="tl-nama" class="tl-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="tl-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('tl-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="tl-tujuan" class="tl-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="tl-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('tl-tujuan').value; o.remove(); ok(v); };
  }
  function dekBaru() {
    var cur = V.dek ? dekById(V.dek) : null;
    dialogNama('📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru', '', function (n) {
      var full = (cur ? cur.nama + '::' : '') + n;
      if (deks.some(function (x) { return x.nama === full; })) { alert('Nama itu sudah dipakai di sini.'); return; }
      deks.push({ id: idBaru('td'), nama: full }); simpan(); render();
    });
  }
  function menuDek(id) {
    var d = dekById(id); if (!d) return;
    var tb = function (k, t, gaya) { return '<button type="button" class="tl-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.Tiles = {
    buka: function () { tutupMain(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { tutupMain(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { tutupMain(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    siap: function (id) { tutupMain(); V.id = id; V.v = 'siap'; render(); window.scrollTo(0, 0); },
    kec: function (k) { var g = cari(V.id); if (g && KEC[k]) { g.kec = k; simpan(); render(); } },
    main: main,
    keluarMain: function (daftar) { tutupMain(); V.v = daftar === true ? 'daftar' : 'siap'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      tutupMain();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', gambar: {} };
      V.baru = {}; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    simpan: simpanEdit, info: info, fokus: function () {},
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { if (window.PromptAI) PromptAI.buka('game_tl', 'Game Piano Kuis', PROMPT); else salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { tutupMain(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { tutupMain(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  muat(); pasangCss(); buatLayar();
})();

/* ===== GAMES (di menu Latihan) : TEMBAK KUIS / PENEMBAK JAWABAN ===== */
(function () {
  'use strict';
  var K = 'gq_tk_games_v1', K2 = 'gq_tk_dek_v1', ID = 'gq-tembak', TIPE = 'TEMBAK_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, id: null }, S = null;
  /* p = lama satu siklus gerak penembak (kiri ke kanan lalu kembali), dalam detik */
  var KEC = { pelan: { n: 'Pelan', p: 6, e: '🐢' }, sedang: { n: 'Sedang', p: 4, e: '🚶' }, cepat: { n: 'Cepat', p: 2.6, e: '🏃' }, kilat: { n: 'Kilat', p: 1.7, e: '⚡' } };
  var URUT = ['pelan', 'sedang', 'cepat', 'kilat'];
  var WARNA = ['#2563eb', '#7c3aed', '#db2777', '#0d9488'];
  var PROMPT = 'Buatkan 10 soal pilihan ganda SD tentang [TOPIK]. Format wajib, satu soal per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam teks. Jawaban dibuat singkat (maksimal 3 kata) agar muat di kotak kecil:\nPertanyaan | Jawaban benar | Salah 1 | Salah 2 | Salah 3';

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
  function rich(t, peta, mh) {
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) {
      var u = peta[n.toLowerCase()];
      return u ? '<img src="' + u + '" style="display:block;margin:4px auto;max-width:100%;max-height:' + mh + 'px;border-radius:8px;">' : m;
    });
  }

  /* ---------- soal: hanya pilihan ganda (format sama dengan editor kuis) ---------- */
  function bagi(l) { return l.split('|').map(function (x) { return x.trim(); }); }
  function beda(a) { var s = {}; for (var i = 0; i < a.length; i++) { var k = a[i].toLowerCase(); if (s[k]) return false; s[k] = 1; } return true; }
  function parsePG(teks) {
    var ok = [], rusak = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var p = bagi(l);
      if (p.length >= 5 && p.slice(0, 5).every(Boolean) && beda(p.slice(1, 5))) ok.push({ q: p[0], a: p[1], w: [p[2], p[3], p[4]] }); else rusak++;
    });
    return { ok: ok, rusak: rusak };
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
  var SFX = {
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    tik: function () { nada(880, 0, 0.08, 'square', 0.07, 700); },
    tembak: function () { nada(1000, 0, 0.16, 'square', 0.07, 180); },
    benar: function () { nada(660, 0, 0.12, 'triangle', 0.2); nada(990, 0.08, 0.18, 'triangle', 0.2); },
    salah: function () { nada(190, 0, 0.18, 'sawtooth', 0.13); nada(140, 0.14, 0.3, 'sawtooth', 0.13); },
    meleset: function () { nada(260, 0, 0.12, 'sine', 0.12, 120); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-tk-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-tk-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-tk-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.tk-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.tk-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.tk-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.tk-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.tk-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.tk-kc{flex:1;min-width:0;min-height:74px;border:3px solid #c7d2fe;border-radius:14px;background:#fff;color:#1e1b4b;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer;padding:6px 2px;}' +
      '.tk-kc.on{border-color:#4f46e5;background:#eef2ff;color:#3730a3;}' +
      '@keyframes tk-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@keyframes tk-cd{0%{transform:scale(1.6);opacity:0}30%{opacity:1}100%{transform:scale(.9);opacity:.9}}';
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
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-tk' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="tk-card" onclick="Tembak.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="tk-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();Tembak.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
      var n = parsePG(g.pg).ok.length;
      return '<div class="tk-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">🎯 ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + n + ' soal • ' + Math.max(n, parseInt(g.peluru, 10) || n) + ' peluru • ' + (parseInt(g.waktu, 10) || Math.max(60, n * 20)) + ' dtk' + (g.bestSkor ? ' • 🏆 ' + g.bestSkor : '') + '</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="tk-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="Tembak.siap(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="tk-ib" style="background:#f1f5f9;" onclick="Tembak.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="tk-ib" style="background:#f1f5f9;" onclick="Tembak.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="tk-ib" style="background:#f1f5f9;" onclick="Tembak.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="tk-ib" style="background:#fee2e2;color:#b91c1c;" onclick="Tembak.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('Tembak.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('bukaGames()', '← Games')) +
      kepala(cur ? '📂' : '🎯', cur ? esc(pendek(cur)) : 'Tembak Kuis', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game kotak jawaban') +
      '<div style="display:flex;gap:8px;"><button type="button" class="tk-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#047857);color:#fff;font-size:14px;" onclick="Tembak.edit()">➕ Game Baru</button>' +
      '<button type="button" class="tk-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="Tembak.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="tk-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Tembak.impor()">📥 Impor</button>' +
      '<button type="button" class="tk-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'tk\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="tk-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Tembak.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }

  function rEdit() {
    var g = V.g;
    return back('Tembak.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Tembak Kuis' : 'Tembak Kuis Baru', 'Atur soal, peluru, dan waktu') +
      '<div class="tk-card"><label class="tk-lbl" style="margin-top:0;">Judul Game</label><input id="tk-judul" class="tk-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Tembak Kuis IPAS"></div>' +
      '<div class="tk-card"><b style="font-size:13px;">⚙️ Pengaturan Permainan</b>' +
      '<label class="tk-lbl">Kecepatan gerak penembak</label>' +
      '<div style="display:flex;gap:6px;">' + URUT.map(function (k) {
        return '<button type="button" id="gq-opt-tk-kc-' + k + '" class="tk-kc' + (k === g.kec ? ' on' : '') + '" onclick="Tembak.setKec(\'' + k + '\')"><div style="font-size:22px;">' + KEC[k].e + '</div>' + KEC[k].n + '</button>';
      }).join('') + '</div>' +
      '<label class="tk-lbl">Jumlah peluru</label><input id="tk-pel" type="number" min="1" max="999" class="tk-in" value="' + esc(g.peluru) + '" placeholder="Kosongkan = otomatis" oninput="Tembak.info()">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Minimal sama dengan jumlah soal. Peluru habis sebelum soal selesai = game over.</div>' +
      '<label class="tk-lbl">Total waktu (detik)</label><input id="tk-waktu" type="number" min="10" max="900" class="tk-in" value="' + esc(g.waktu) + '" placeholder="Kosongkan = otomatis">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Waktu berlaku untuk seluruh soal, seperti hitung mundur sebelum ketahuan musuh.</div></div>' +
      '<div class="tk-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam soal atau pilihan jawaban agar gambarnya muncul. Gambar di kotak jawaban akan tampil kecil.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="tk-img-nama" class="tk-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="tk-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Tembak.unggahGambar(this)"></label></div>' +
      '<button type="button" class="tk-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Tembak.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="tk-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      '<div class="tk-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Soal Pilihan Ganda</b>' +
      '<button type="button" onclick="Tembak.prompt()" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Format: Pertanyaan | Benar | Salah 1 | Salah 2 | Salah 3 (satu soal per baris). Buat jawaban singkat agar muat di kotak. Baris yang diawali # diabaikan.</div>' +
      '<textarea id="tk-pg" class="tk-in" rows="9" oninput="Tembak.info()" onfocus="Tembak.fokus()" placeholder="Ibu kota Indonesia adalah | Jakarta | Bandung | Medan | Surabaya">' + esc(g.pg) + '</textarea>' +
      '<div id="tk-info" style="font-size:12px;font-weight:800;margin-top:8px;"></div></div>' +
      '<button type="button" class="tk-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="Tembak.simpan()">💾 SIMPAN GAME</button>';
  }

  function atur(g) {
    var n = parsePG(g.pg).ok.length;
    return { n: n, pel: Math.max(n, parseInt(g.peluru, 10) || n), w: Math.max(10, Math.min(900, parseInt(g.waktu, 10) || Math.max(60, n * 20))), kec: KEC[g.kec] ? g.kec : 'sedang' };
  }
  function rSiap() {
    var g = cari(V.id); if (!g) { V.v = 'daftar'; return rDaftar(); }
    var a = atur(g), kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:10px 2px;text-align:center;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:17px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    return back('Tembak.ke(\'daftar\')', '← Daftar Game') + kepala('🎯', esc(g.judul), a.n + ' soal pilihan ganda') +
      '<div class="tk-card"><div style="display:flex;gap:6px;">' + kotak('Soal', a.n) + kotak('Peluru', a.pel) + kotak('Waktu', a.w + ' dtk') + kotak('Gerak', KEC[a.kec].e + ' ' + KEC[a.kec].n) + '</div>' +
      (g.bestSkor ? '<div style="font-size:12.5px;color:#64748b;margin-top:10px;">🏆 Rekor skor: <b>' + g.bestSkor + '</b></div>' : '') + '</div>' +
      '<div class="tk-card" style="font-size:12.5px;line-height:1.6;"><b>Cara main</b><br>1. Baca pertanyaan di bar atas.<br>2. Penembak bergerak kiri dan kanan. Ketuk <b>TEMBAK</b> saat garis bidik tepat di jawaban yang benar.<br>3. Salah tembak hanya menambah kesalahan dan memakai peluru.<br>4. Selesaikan semua soal sebelum <b>peluru habis</b> atau <b>waktu habis</b>.</div>' +
      '<button type="button" class="tk-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:17px;min-height:56px;" onclick="Tembak.main()">▶ MULAI</button>';
  }

  /* ---------- permainan ---------- */
  var UK = 56; /* ukuran penembak (px) */
  function fsz(t) {
    var s = String(t).replace(/@[A-Za-z0-9_\-]+/g, ''), n = s.length, lw = 0;
    s.split(/\s+/).forEach(function (w) { if (w.length > lw) lw = w.length; });
    var a = n > 45 ? 10 : n > 28 ? 11 : n > 14 ? 12 : 14, b = lw > 13 ? 9 : lw > 10 ? 10 : lw > 8 ? 12 : 14;
    return Math.min(a, b);
  }
  function stop() {
    if (S) { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } S.timers.forEach(clearTimeout); S.timers = []; S.st = 'selesai'; }
  }
  function tutupMain() { stop(); var o = $('gq-tk-play'); if (o) o.remove(); S = null; }
  function ukur(s) {
    var f = $('tk-field'); s.fw = f.clientWidth; s.fh = f.clientHeight;
    s.cx = s.fw / 2; s.amp = Math.max(0, (s.fw - UK) / 2 - 6);
    s.H = Math.max(80, Math.min(130, Math.round(s.fh * 0.2))); s.yHit = 10 + s.H; s.yShip = s.fh - 8 - UK; s.vb = s.fh * 1.7;
  }
  function main() {
    var g = cari(V.id); if (!g) return;
    var list = parsePG(g.pg).ok;
    if (!list.length) { alert('Game ini belum punya soal yang valid. Tambahkan lewat tombol Edit.'); return; }
    tutupMain();
    var a = atur(g);
    var s = S = { g: g, kec: a.kec, per: KEC[a.kec].p, list: acak(list), idx: 0, benar: 0, salah: 0, pel0: a.pel, peluru: a.pel, w0: a.w, sisa: a.w, st: 'hitung', raf: 0, timers: [], last: 0, peta: petaGambar(g), fw: 0, fh: 0, H: 100, yHit: 0, yShip: 0, vb: 800, q: null, qDone: false, tiles: [], b: null, ph: 0, x: 0, cx: 0, amp: 0, tt: -1 };
    var o = document.createElement('div'); o.id = 'gq-tk-play'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;z-index:99970;background:linear-gradient(180deg,#0f172a,#1e1b4b);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;';
    o.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 6px;color:#fff;font-size:12.5px;font-weight:800;">' +
      '<button type="button" id="gq-opt-tk-x" data-hening="1" onclick="Tembak.keluarMain()" style="width:44px;height:44px;flex:0 0 auto;border:none;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '<div style="flex:1;text-align:center;">✅ <b id="tk-b" style="font-size:16px;">0</b>/' + s.list.length + '</div>' +
      '<div style="flex:1;text-align:center;">❌ <b id="tk-s" style="font-size:16px;">0</b></div>' +
      '<div style="flex:1;text-align:center;">🔹 <b id="tk-p" style="font-size:16px;">' + s.peluru + '</b></div></div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin:0 12px 8px;color:#fff;"><div style="font-size:16px;">👁️</div><div style="flex:1;height:12px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden;"><div id="tk-tf" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;"></div></div><b id="tk-tt" style="min-width:34px;text-align:right;font-size:15px;">' + s.sisa + '</b></div>' +
      '<div id="tk-q" style="margin:0 10px;background:#fff;color:#1e1b4b;border-radius:14px;padding:10px 12px;font-weight:800;font-size:15px;line-height:1.4;max-height:26vh;overflow-y:auto;text-align:center;word-break:break-word;"></div>' +
      '<div id="tk-field" style="position:relative;flex:1;min-height:0;margin:10px;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 100%,rgba(99,102,241,.3),rgba(255,255,255,.04) 65%);">' +
      '<div id="tk-ship" style="position:absolute;left:0;bottom:8px;width:' + UK + 'px;height:' + UK + 'px;will-change:transform;z-index:1;">' +
      '<div style="position:absolute;left:' + (UK / 2 - 1) + 'px;bottom:' + UK + 'px;width:2px;height:1400px;background:linear-gradient(to top,rgba(255,255,255,.4),rgba(255,255,255,0));pointer-events:none;"></div>' +
      '<svg viewBox="0 0 56 56" width="' + UK + '" height="' + UK + '" aria-hidden="true"><rect x="25" y="2" width="6" height="22" rx="3" fill="#fbbf24"/><path d="M6 54V40Q6 30 17 30H39Q50 30 50 40V54Z" fill="#6366f1"/><rect x="13" y="42" width="30" height="6" rx="3" fill="#a5b4fc"/><circle cx="28" cy="36" r="5" fill="#fde047"/></svg></div></div>' +
      '<div style="padding:0 10px 10px;"><button type="button" id="gq-opt-tk-fire" data-hening="1" style="width:100%;min-height:62px;border:none;border-radius:18px;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;font-size:20px;font-weight:900;cursor:pointer;">🔫 TEMBAK</button></div>';
    document.body.appendChild(o);
    s.ship = $('tk-ship');
    $('tk-field').addEventListener('pointerdown', function () { if (S === s) tembak(); });
    $('gq-opt-tk-fire').addEventListener('pointerdown', function (e) { e.preventDefault(); if (S === s) tembak(); });
    ukur(s);
    $('tk-q').innerHTML = '<span style="opacity:.6;">Bersiap...</span>';
    bunyi('mulai'); hitung(s, 3);
    s.raf = requestAnimationFrame(function (ts) { tick(s, ts); });
  }
  function hitung(s, n) {
    if (S !== s) return;
    var f = $('tk-field'), c = $('tk-cd');
    if (c) c.remove();
    if (n === 0) { soal(s); return; }
    c = document.createElement('div'); c.id = 'tk-cd';
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:900;color:#fff;z-index:4;pointer-events:none;animation:tk-cd .9s ease;';
    c.textContent = n; f.appendChild(c); bunyi('tik');
    s.timers.push(setTimeout(function () { hitung(s, n - 1); }, 900));
  }
  function hud(s) {
    $('tk-b').textContent = s.benar; $('tk-s').textContent = s.salah;
    var p = $('tk-p'); p.textContent = s.peluru; p.style.color = s.peluru < s.list.length - s.idx ? '#fca5a5' : '#fff';
  }
  function soal(s) {
    if (S !== s) return;
    var q = s.list[s.idx], f = $('tk-field'); s.q = q; s.qDone = false;
    $('tk-q').innerHTML = rich(q.q, s.peta, 90);
    f.querySelectorAll('.tk-tile').forEach(function (e) { e.remove(); });
    ukur(s);
    var opts = acak([{ t: q.a, ok: true }].concat(q.w.map(function (x) { return { t: x, ok: false }; })));
    s.tiles = opts.map(function (o, i) {
      var el = document.createElement('div'); el.className = 'tk-tile';
      el.style.cssText = 'position:absolute;left:' + (i * 25) + '%;top:10px;width:25%;height:' + s.H + 'px;box-sizing:border-box;padding:3px;z-index:2;animation:tk-pop .3s ease;';
      el.innerHTML = '<div style="width:100%;height:100%;box-sizing:border-box;border-radius:12px;background:' + WARNA[i] + ';color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px 4px;font-weight:800;line-height:1.25;overflow:hidden;word-break:break-word;font-size:' + fsz(o.t) + 'px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.25);transition:background .15s;"><div style="max-width:100%;">' + rich(o.t, s.peta, 50) + '</div></div>';
      f.appendChild(el);
      return { el: el, box: el.firstChild, ok: o.ok, off: false };
    });
    s.b = null; s.st = 'main'; hud(s);
  }
  function tick(s, ts) {
    s.raf = 0;
    if (S !== s || s.st === 'selesai') return;
    var dt = s.last ? Math.min(0.05, (ts - s.last) / 1000) : 0; s.last = ts;
    var aktif = s.st === 'hitung' || s.st === 'main' || s.st === 'jeda';
    if (aktif) {
      s.ph += dt; s.x = s.cx + s.amp * Math.sin(2 * Math.PI * s.ph / s.per);
      s.ship.style.transform = 'translate3d(' + (s.x - UK / 2).toFixed(1) + 'px,0,0)';
    }
    if (s.st === 'main' || s.st === 'jeda') {
      s.sisa -= dt;
      if (s.sisa <= 0) { s.sisa = 0; waktuUI(s); over(s, 'waktu'); }
      else waktuUI(s);
    }
    if (s.b && s.st === 'main') {
      s.b.y -= s.vb * dt; s.b.el.style.transform = 'translate3d(' + s.b.x.toFixed(1) + 'px,' + s.b.y.toFixed(1) + 'px,0)';
      if (s.b.y <= s.yHit) kena(s);
    }
    if (S === s && s.st !== 'selesai') s.raf = requestAnimationFrame(function (t2) { tick(s, t2); });
  }
  function waktuUI(s) {
    var fr = s.sisa / s.w0, f = $('tk-tf'), t = $('tk-tt'); if (!f) return;
    f.style.transform = 'scaleX(' + fr.toFixed(4) + ')'; f.style.background = fr > 0.5 ? '#34d399' : fr > 0.25 ? '#fb923c' : '#f43f5e';
    var n = Math.ceil(s.sisa);
    if (n !== s.tt) { s.tt = n; t.textContent = n; t.style.color = n <= 10 ? '#fca5a5' : '#fff'; if (n <= 5 && n > 0 && s.st !== 'over') bunyi('tik'); }
  }
  function tembak() {
    var s = S; if (!s || s.st !== 'main' || s.b || s.peluru <= 0) return;
    s.peluru--; hud(s); bunyi('tembak');
    var el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;top:0;width:8px;height:22px;margin-left:-4px;border-radius:4px;background:linear-gradient(#fde047,#f59e0b);box-shadow:0 0 10px #fbbf24;will-change:transform;z-index:3;pointer-events:none;transform:translate3d(' + s.x.toFixed(1) + 'px,' + s.yShip + 'px,0);';
    $('tk-field').appendChild(el);
    s.b = { x: s.x, y: s.yShip, el: el };
  }
  function kilas(s, teks) {
    var f = $('tk-field'); if (!f) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:0;right:0;top:46%;text-align:center;font-size:20px;font-weight:900;color:#fca5a5;z-index:4;pointer-events:none;transition:opacity .7s,transform .7s;';
    d.textContent = teks; f.appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; d.style.transform = 'translateY(-16px)'; }, 30);
    setTimeout(function () { d.remove(); }, 800);
  }
  function kena(s) {
    var b = s.b; s.b = null; b.el.remove();
    var col = Math.max(0, Math.min(3, Math.floor(b.x / (s.fw / 4)))), t = s.tiles[col];
    if (t.off) { s.salah++; bunyi('meleset'); kilas(s, 'Meleset!'); hud(s); if (s.peluru <= 0) over(s, 'peluru'); return; }
    if (!t.ok) {
      t.off = true; t.box.style.background = '#dc2626'; t.el.style.opacity = '.55';
      s.salah++; bunyi('salah'); hud(s);
      if (s.peluru <= 0) over(s, 'peluru');
      return;
    }
    s.st = 'jeda'; s.qDone = true; s.benar++; hud(s); bunyi('benar');
    t.box.style.background = '#16a34a'; t.box.style.transform = 'scale(1.06)';
    s.tiles.forEach(function (x) { if (x !== t) { x.el.style.transition = 'opacity .25s'; x.el.style.opacity = '.12'; } });
    s.timers.push(setTimeout(function () {
      if (S !== s || s.st !== 'jeda') return;
      if (s.idx + 1 >= s.list.length) akhir(s, true, '');
      else if (s.peluru <= 0) over(s, 'peluru');
      else { s.idx++; soal(s); }
    }, 450));
  }
  function over(s, alasan) {
    if (s.st === 'over' || s.st === 'selesai') return;
    s.st = 'over'; bunyi('salah');
    if (s.b) { s.b.el.remove(); s.b = null; }
    if (!s.qDone) s.tiles.forEach(function (t) { if (t.ok) { t.box.style.background = '#16a34a'; t.box.style.outline = '3px solid #bbf7d0'; } else t.el.style.opacity = '.35'; });
    s.timers.push(setTimeout(function () { akhir(s, false, alasan); }, 1300));
  }
  function akhir(s, menang, alasan) {
    if (S !== s) return;
    s.st = 'selesai'; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var g = s.g, sw = Math.ceil(s.sisa);
    var skor = Math.max(0, s.benar * 100 + (menang ? s.peluru * 10 + sw * 2 : 0) - s.salah * 25);
    var rekor = skor > (g.bestSkor || 0); if (rekor) g.bestSkor = skor;
    simpan(); if (menang) bunyi('menang');
    if (window.RiwayatGame) RiwayatGame.catat({ ref: s, g: 'tk', j: g.judul, s: skor, b: s.benar, x: s.salah, m: menang });
    var judul = menang ? '🏆 Misi Berhasil!' : alasan === 'waktu' ? '👁️ Ketahuan Musuh!' : '🔫 Peluru Habis!';
    var o = $('gq-tk-play'); if (!o) return;
    var kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:8px 2px;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:17px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    var p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;background:rgba(15,23,42,.9);z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    p.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:20px;box-sizing:border-box;text-align:center;animation:tk-pop .28s ease;">' +
      '<div style="font-size:12px;font-weight:900;color:#94a3b8;letter-spacing:2px;">' + (menang ? 'SELESAI' : 'GAME OVER') + '</div>' +
      '<div style="font-size:23px;font-weight:900;margin:4px 0 6px;">' + judul + '</div>' +
      (!menang && !s.qDone && s.q ? '<div style="font-size:13px;color:#475569;line-height:1.5;margin-bottom:8px;">Jawaban benar: <b>' + esc(s.q.a) + '</b></div>' : '') +
      '<div style="display:flex;gap:8px;margin:12px 0 8px;">' + kotak('Skor', skor) + kotak('Rekor', g.bestSkor || 0) + kotak('Soal', s.benar + '/' + s.list.length) + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:' + (rekor && skor > 0 ? '8' : '14') + 'px;">' + kotak('Salah', s.salah) + kotak('Sisa peluru', s.peluru) + kotak('Sisa waktu', sw + ' dtk') + '</div>' +
      (rekor && skor > 0 ? '<div style="font-size:13px;font-weight:900;color:#d97706;margin-bottom:12px;">🎉 Rekor baru!</div>' : '') +
      '<button type="button" id="gq-opt-tk-lagi" class="tk-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;" onclick="Tembak.main()">🔄 MAIN LAGI</button>' +
      '<button type="button" id="gq-opt-tk-ganti" class="tk-big" style="background:#e0e7ff;color:#3730a3;" onclick="Tembak.keluarMain()">📋 Ringkasan Game</button>' +
      '<button type="button" id="gq-opt-tk-keluar" class="tk-big" style="background:#f1f5f9;color:#475569;margin:0;" onclick="Tembak.keluarMain(true)">← Daftar Game</button></div>';
    o.appendChild(p);
  }

  /* ---------- editor ---------- */
  function info() {
    var e = $('tk-info'); if (!e) return;
    var P = parsePG($('tk-pg').value), n = P.ok.length, peta = petaGambar(V.g), pel = parseInt($('tk-pel').value, 10);
    var hilang = namaGambar($('tk-pg').value).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n ? '#059669' : '#dc2626') + ';">Soal valid: ' + n + (n ? ' ✅' : '') + '</div>';
    if (n) h += '<div style="color:#475569;margin-top:3px;">Peluru minimal: ' + n + (pel && pel < n ? ' <span style="color:#dc2626;">(isianmu ' + pel + ', akan dinaikkan saat disimpan)</span>' : '') + '</div>';
    if (P.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + P.rusak + ' baris belum valid dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('tk-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar($('tk-pg').value).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Tembak.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Tembak Kuis'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('tk-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $('tk-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('tk-pg').value, P = parsePG(pg), n = P.ok.length;
    if (!n) { alert('Belum ada soal yang valid. Isi minimal satu soal pilihan ganda.'); return; }
    if (P.rusak && !confirm(P.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var rawP = parseInt($('tk-pel').value, 10), pel = isNaN(rawP) || rawP < 1 ? n + Math.ceil(n / 2) : rawP;
    if (pel < n) pel = n;
    var rawW = parseInt($('tk-waktu').value, 10), w = isNaN(rawW) ? Math.max(60, n * 20) : Math.max(10, Math.min(900, rawW));
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('kg'), bestSkor: 0, dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg || g.kec !== V.g.kec || g.peluru !== pel || g.waktu !== w) g.bestSkor = 0;
    g.judul = $('tk-judul').value.trim().slice(0, 60) || 'Tembak Kuis ' + games.length;
    g.pg = pg; g.kec = KEC[V.g.kec] ? V.g.kec : 'sedang'; g.peluru = pel; g.waktu = w;
    var own = {}; namaGambar(pg).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
    if (!isNaN(rawP) && rawP >= 1 && rawP < n) alert('Jumlah peluru dinaikkan menjadi ' + pel + ' (minimal sama dengan jumlah soal).');
  }

  /* ---------- dialog, ekspor, impor ---------- */
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-tk-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-tk-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="tk-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar(g.pg).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    var a = atur(g); return { judul: g.judul, pg: g.pg || '', kec: a.kec, peluru: a.pel, waktu: a.w, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="tk-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="tk-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (TBK-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'TEMBAKKUIS_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('TBK-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = { id: idBaru('kg'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Tembak Kuis', pg: typeof x.pg === 'string' ? x.pg.slice(0, 60000) : '', kec: KEC[x.kec] ? x.kec : 'sedang', peluru: parseInt(x.peluru, 10) || 0, waktu: parseInt(x.waktu, 10) || 0, bestSkor: 0, gambar: {} };
    var nn = parsePG(g.pg).ok.length; if (!nn) return null;
    g.peluru = Math.max(nn, g.peluru || nn); g.waktu = Math.max(10, Math.min(900, g.waktu || Math.max(60, nn * 20)));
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
      if (teks.indexOf('TBK-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-tk-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Tembak Kuis.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="tk-kode" class="tk-in" rows="3" placeholder="Tempel kode TBK-... di sini"></textarea>' +
      '<button type="button" class="tk-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="tk-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('tk-kode').value); };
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
      '<input id="tk-nama" class="tk-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="tk-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('tk-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="tk-tujuan" class="tk-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="tk-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('tk-tujuan').value; o.remove(); ok(v); };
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
    var tb = function (k, t, gaya) { return '<button type="button" class="tk-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.Tembak = {
    buka: function () { tutupMain(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { tutupMain(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { tutupMain(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    siap: function (id) { tutupMain(); V.id = id; V.v = 'siap'; render(); window.scrollTo(0, 0); },
    main: main, tembak: tembak,
    keluarMain: function (daftar) { tutupMain(); V.v = daftar === true ? 'daftar' : 'siap'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      tutupMain();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', kec: KEC[g.kec] ? g.kec : 'sedang', peluru: g.peluru || '', waktu: g.waktu || '', gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', kec: 'sedang', peluru: '', waktu: '', gambar: {} };
      V.baru = {}; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    setKec: function (k) { if (!KEC[k] || !V.g) return; V.g.kec = k; URUT.forEach(function (x) { var b = $('gq-opt-tk-kc-' + x); if (b) b.className = 'tk-kc' + (x === k ? ' on' : ''); }); },
    simpan: simpanEdit, info: info, fokus: function () {},
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { if (window.PromptAI) PromptAI.buka('game_tk', 'Game Tembak Kuis', PROMPT); else salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { tutupMain(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { tutupMain(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  muat(); pasangCss(); buatLayar();
})();

/* ===== GAMES (di menu Latihan) : TEMBAK SALAH / SELAMATKAN YANG BENAR ===== */
(function () {
  'use strict';
  var K = 'gq_ts_games_v1', K2 = 'gq_ts_dek_v1', ID = 'gq-tembaksalah', TIPE = 'TEMBAKSALAH_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, id: null }, S = null;
  var INT0 = 4, BATAS0 = 30; /* bawaan: jarak antar pernyataan (detik), batas kesalahan (%) */
  var PROMPT = 'Buatkan 10 pernyataan benar atau salah untuk siswa SD tentang [TOPIK]. Campur kira-kira setengah benar dan setengah salah. Format wajib, satu pernyataan per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam pernyataan. Akhiri dengan | B jika pernyataan benar atau | S jika salah:\nPernyataan | B';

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
  function rich(t, peta, mh) {
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) {
      var u = peta[n.toLowerCase()];
      return u ? '<img src="' + u + '" style="display:block;margin:4px auto;max-width:100%;max-height:' + mh + 'px;border-radius:8px;">' : m;
    });
  }


  /* ---------- soal: pernyataan benar/salah (format sama dengan Spinner): Pernyataan | B atau S ---------- */
  function parseTF(s) {
    var l = String(s || '').trim().toLowerCase();
    if (l === 'b' || l === 'benar' || l === 'true' || l === 't') return true;
    if (l === 's' || l === 'salah' || l === 'false' || l === 'f') return false;
    return null;
  }
  function parseBS(teks) {
    var ok = [], rusak = 0, salah = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var p = l.split('|').map(function (x) { return x.trim(); }), tf = p.length >= 2 && p[0] ? parseTF(p[1]) : null;
      if (tf === null) rusak++; else { ok.push({ q: p[0], ans: tf }); if (!tf) salah++; }
    });
    return { ok: ok, rusak: rusak, salah: salah };
  }
  function atur(g) {
    var P = parseBS(g.pg), n = P.ok.length, it = parseFloat(g.interval), bt = parseInt(g.batas, 10);
    it = isNaN(it) ? INT0 : Math.max(1, Math.min(20, it)); bt = isNaN(bt) ? BATAS0 : Math.max(0, Math.min(100, bt));
    return { n: n, ns: P.salah, nb: n - P.salah, it: it, bt: bt, mx: Math.floor(n * bt / 100) };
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
  var SFX = {
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    tik: function () { nada(880, 0, 0.08, 'square', 0.07, 700); },
    tembak: function () { nada(1000, 0, 0.16, 'square', 0.07, 180); },
    benar: function () { nada(660, 0, 0.12, 'triangle', 0.2); nada(990, 0.08, 0.18, 'triangle', 0.2); },
    salah: function () { nada(190, 0, 0.18, 'sawtooth', 0.13); nada(140, 0.14, 0.3, 'sawtooth', 0.13); },
    meleset: function () { nada(260, 0, 0.12, 'sine', 0.12, 120); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); },
    selamat: function () { nada(784, 0, 0.1, 'sine', 0.12); nada(988, 0.07, 0.12, 'sine', 0.12); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-ts-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-ts-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-ts-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.ts-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.ts-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.ts-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.ts-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.ts-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '@keyframes ts-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@keyframes ts-cd{0%{transform:scale(1.6);opacity:0}30%{opacity:1}100%{transform:scale(.9);opacity:.9}}';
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
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-ts' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="ts-card" onclick="TembakSalah.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="ts-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();TembakSalah.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
      var n = parseBS(g.pg).ok.length;
      return '<div class="ts-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">🛡️ ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + n + ' pernyataan • tiap ' + atur(g).it + ' dtk • boleh salah ' + atur(g).mx + 'x' + (g.bestSkor ? ' • 🏆 ' + g.bestSkor : '') + '</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="ts-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="TembakSalah.siap(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="ts-ib" style="background:#f1f5f9;" onclick="TembakSalah.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="ts-ib" style="background:#f1f5f9;" onclick="TembakSalah.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="ts-ib" style="background:#f1f5f9;" onclick="TembakSalah.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="ts-ib" style="background:#fee2e2;color:#b91c1c;" onclick="TembakSalah.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('TembakSalah.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('bukaGames()', '← Games')) +
      kepala(cur ? '📂' : '🛡️', cur ? esc(pendek(cur)) : 'Tembak Salah', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game pernyataan') +
      '<div style="display:flex;gap:8px;"><button type="button" class="ts-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#047857);color:#fff;font-size:14px;" onclick="TembakSalah.edit()">➕ Game Baru</button>' +
      '<button type="button" class="ts-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="TembakSalah.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="ts-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="TembakSalah.impor()">📥 Impor</button>' +
      '<button type="button" class="ts-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'ts\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="ts-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="TembakSalah.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }


  function rEdit() {
    var g = V.g;
    return back('TembakSalah.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Tembak Salah' : 'Tembak Salah Baru', 'Atur pernyataan, jarak waktu, dan batas salah') +
      '<div class="ts-card"><label class="ts-lbl" style="margin-top:0;">Judul Game</label><input id="ts-judul" class="ts-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Tembak Salah IPAS"></div>' +
      '<div class="ts-card"><b style="font-size:13px;">⚙️ Pengaturan Permainan</b>' +
      '<label class="ts-lbl">Jarak waktu antar pernyataan (detik)</label><input id="ts-int" type="number" min="1" max="20" step="0.5" class="ts-in" value="' + esc(g.interval) + '" placeholder="Kosongkan = ' + INT0 + '" oninput="TembakSalah.info()">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Makin kecil angkanya, makin cepat dan padat pernyataan yang turun.</div>' +
      '<label class="ts-lbl">Batas kesalahan (% dari jumlah pernyataan)</label><input id="ts-bat" type="number" min="0" max="100" class="ts-in" value="' + esc(g.batas) + '" placeholder="Kosongkan = ' + BATAS0 + '" oninput="TembakSalah.info()">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Menembak pernyataan benar atau membiarkan yang salah lolos dihitung kesalahan. Kesalahan lebih dari batas = game over.</div></div>' +
      '<div class="ts-card"><b style="font-size:13px;">🖼️ Gambar Pernyataan</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam pernyataan agar gambarnya muncul.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="ts-img-nama" class="ts-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="ts-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="TembakSalah.unggahGambar(this)"></label></div>' +
      '<button type="button" class="ts-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="TembakSalah.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="ts-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      '<div class="ts-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Pernyataan Benar / Salah</b>' +
      '<button type="button" onclick="TembakSalah.prompt()" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Format: Pernyataan | B (benar) atau Pernyataan | S (salah), satu per baris. Harus ada minimal 1 yang salah. Baris yang diawali # diabaikan.</div>' +
      '<textarea id="ts-pg" class="ts-in" rows="9" oninput="TembakSalah.info()" placeholder="Matahari terbit dari timur | B&#10;Kucing berkembang biak dengan bertelur | S">' + esc(g.pg) + '</textarea>' +
      '<div id="ts-info" style="font-size:12px;font-weight:800;margin-top:8px;"></div></div>' +
      '<button type="button" class="ts-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="TembakSalah.simpan()">💾 SIMPAN GAME</button>';
  }
  function rSiap() {
    var g = cari(V.id); if (!g) { V.v = 'daftar'; return rDaftar(); }
    var a = atur(g), kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:10px 2px;text-align:center;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:17px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    return back('TembakSalah.ke(\'daftar\')', '← Daftar Game') + kepala('🛡️', esc(g.judul), a.n + ' pernyataan • ' + a.ns + ' salah, ' + a.nb + ' benar') +
      '<div class="ts-card"><div style="display:flex;gap:6px;">' + kotak('Pernyataan', a.n) + kotak('Jarak', a.it + ' dtk') + kotak('Boleh salah', a.mx + 'x') + '</div>' +
      (g.bestSkor ? '<div style="font-size:12.5px;color:#64748b;margin-top:10px;">🏆 Rekor skor: <b>' + g.bestSkor + '</b></div>' : '') + '</div>' +
      '<div class="ts-card" style="font-size:12.5px;line-height:1.6;"><b>Cara main</b><br>1. Pernyataan turun dari atas satu per satu seperti ban berjalan.<br>2. Ketuk <b>TEMBAK</b> untuk menembak pernyataan yang <b>SALAH</b>.<br>3. Biarkan pernyataan yang <b>BENAR</b> lewat. Menembaknya dihitung kesalahan.<br>4. Pernyataan salah yang lolos sampai garis bawah juga dihitung kesalahan.<br>5. Kesalahan lebih dari <b>' + a.mx + ' kali</b> = game over.</div>' +
      '<button type="button" class="ts-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:17px;min-height:56px;" onclick="TembakSalah.main()">▶ MULAI</button>';
  }

  /* ---------- permainan ---------- */
  var UK = 56; /* ukuran penembak (px) */
  function fsz(t) { var n = String(t).replace(/@[A-Za-z0-9_\-]+/g, '').length; return n > 90 ? 10 : n > 65 ? 11 : n > 40 ? 12 : 13; }
  function tinggiBar(t) { return /@[A-Za-z0-9_\-]+/.test(t) ? 100 : 60; }
  function stop() {
    if (S) { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } S.timers.forEach(clearTimeout); S.timers = []; S.st = 'selesai'; }
  }
  function tutupMain() { stop(); var o = $('gq-ts-play'); if (o) o.remove(); S = null; }
  function ukur(s) {
    var f = $('ts-field'); s.fw = f.clientWidth; s.fh = f.clientHeight;
    s.yShip = s.fh - 8 - UK; s.yLine = s.yShip - 8; s.vb = s.fh * 1.7;
    s.vy = s.fh / Math.max(4.5, Math.min(16, s.it * 3.2)); /* kecepatan turun mengikuti jarak waktu */
  }
  function main() {
    var g = cari(V.id); if (!g) return;
    var P = parseBS(g.pg);
    if (!P.ok.length || !P.salah) { alert('Game ini belum punya pernyataan yang valid (minimal 1 salah). Perbaiki lewat tombol Edit.'); return; }
    tutupMain();
    var a = atur(g);
    var s = S = { g: g, list: acak(P.ok), spawn: 0, next: 0, bars: [], aktif: 0, selesaiN: 0, tepat: 0, selamat: 0, salah: 0, mx: a.mx, it: a.it, st: 'hitung', raf: 0, timers: [], last: 0, peta: petaGambar(g), fw: 0, fh: 0, yShip: 0, yLine: 0, vb: 800, vy: 100, b: null };
    var o = document.createElement('div'); o.id = 'gq-ts-play'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;z-index:99970;background:linear-gradient(180deg,#0f172a,#1e1b4b);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;';
    o.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 6px;color:#fff;font-size:12.5px;font-weight:800;">' +
      '<button type="button" id="gq-opt-ts-x" data-hening="1" onclick="TembakSalah.keluarMain()" style="width:44px;height:44px;flex:0 0 auto;border:none;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '<div style="flex:1;text-align:center;">✅ <b id="ts-b" style="font-size:16px;">0</b></div>' +
      '<div style="flex:1;text-align:center;">❌ <b id="ts-s" style="font-size:16px;">0</b>/' + s.mx + '</div>' +
      '<div style="flex:1;text-align:center;">📄 <b id="ts-p" style="font-size:16px;">' + s.list.length + '</b></div></div>' +
      '<div style="text-align:center;color:#cbd5e1;font-size:11.5px;margin:0 12px 2px;">Tembak yang <b style="color:#fca5a5;">SALAH</b> • biarkan yang <b style="color:#86efac;">BENAR</b> lewat</div>' +
      '<div id="ts-field" style="position:relative;flex:1;min-height:0;margin:8px 10px 10px;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 100%,rgba(99,102,241,.3),rgba(255,255,255,.04) 65%);">' +
      '<div id="ts-ship" style="position:absolute;left:50%;bottom:8px;width:' + UK + 'px;height:' + UK + 'px;margin-left:-' + UK / 2 + 'px;z-index:1;">' +
      '<div style="position:absolute;left:' + (UK / 2 - 1) + 'px;bottom:' + UK + 'px;width:2px;height:1400px;background:linear-gradient(to top,rgba(255,255,255,.4),rgba(255,255,255,0));pointer-events:none;"></div>' +
      '<svg viewBox="0 0 56 56" width="' + UK + '" height="' + UK + '" aria-hidden="true"><rect x="25" y="2" width="6" height="22" rx="3" fill="#fbbf24"/><path d="M6 54V40Q6 30 17 30H39Q50 30 50 40V54Z" fill="#6366f1"/><rect x="13" y="42" width="30" height="6" rx="3" fill="#a5b4fc"/><circle cx="28" cy="36" r="5" fill="#fde047"/></svg></div></div>' +
      '<div style="padding:0 10px 10px;"><button type="button" id="gq-opt-ts-fire" data-hening="1" style="width:100%;min-height:62px;border:none;border-radius:18px;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;font-size:20px;font-weight:900;cursor:pointer;">🔫 TEMBAK</button></div>';
    document.body.appendChild(o);
    $('ts-field').addEventListener('pointerdown', function () { if (S === s) tembak(); });
    $('gq-opt-ts-fire').addEventListener('pointerdown', function (e) { e.preventDefault(); if (S === s) tembak(); });
    ukur(s);
    var ln = document.createElement('div'); /* garis batas: pernyataan yang melewatinya dianggap lolos */
    ln.style.cssText = 'position:absolute;left:0;right:0;height:0;border-top:2px dashed rgba(248,113,113,.7);pointer-events:none;top:' + s.yLine + 'px;';
    $('ts-field').appendChild(ln);
    bunyi('mulai'); hitung(s, 3);
    s.raf = requestAnimationFrame(function (ts) { tick(s, ts); });
  }
  function hitung(s, n) {
    if (S !== s) return;
    var f = $('ts-field'), c = $('ts-cd');
    if (c) c.remove();
    if (n === 0) { s.st = 'main'; s.next = 0.2; return; }
    c = document.createElement('div'); c.id = 'ts-cd';
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:900;color:#fff;z-index:4;pointer-events:none;animation:ts-cd .9s ease;';
    c.textContent = n; f.appendChild(c); bunyi('tik');
    s.timers.push(setTimeout(function () { hitung(s, n - 1); }, 900));
  }
  function hud(s) {
    $('ts-b').textContent = s.tepat + s.selamat;
    var e = $('ts-s'); e.textContent = s.salah; e.style.color = s.salah >= s.mx ? '#fca5a5' : '#fff';
    $('ts-p').textContent = s.list.length - s.selesaiN;
  }
  function tambahBar(s) {
    var q = s.list[s.spawn++], h = tinggiBar(q.q), el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:6px;right:6px;top:0;height:' + h + 'px;will-change:transform;z-index:1;transform:translate3d(0,' + (-h) + 'px,0);';
    el.innerHTML = '<div style="width:100%;height:100%;box-sizing:border-box;border-radius:12px;background:#f8fafc;color:#1e1b4b;border:3px solid #a5b4fc;display:flex;align-items:center;justify-content:center;text-align:center;padding:4px 8px;font-weight:800;line-height:1.25;overflow:hidden;word-break:break-word;font-size:' + fsz(q.q) + 'px;box-shadow:0 4px 10px rgba(0,0,0,.3);transition:background .15s;"><div style="max-width:100%;">' + rich(q.q, s.peta, h - 22) + '</div></div>';
    $('ts-field').appendChild(el);
    s.bars.push({ el: el, box: el.firstChild, q: q, h: h, y: -h, done: false }); s.aktif++;
  }
  function tick(s, ts) {
    s.raf = 0;
    if (S !== s || s.st === 'selesai') return;
    var dt = s.last ? Math.min(0.05, (ts - s.last) / 1000) : 0; s.last = ts;
    if (s.st === 'main') {
      s.next -= dt;
      if (s.spawn < s.list.length && s.next <= 0) { tambahBar(s); s.next += s.it; }
      for (var i = 0; i < s.bars.length && s.st === 'main'; i++) {
        var r = s.bars[i]; if (r.done) continue;
        r.y += s.vy * dt; r.el.style.transform = 'translate3d(0,' + r.y.toFixed(1) + 'px,0)';
        if (r.y + r.h >= s.yLine) { r.y = s.yLine - r.h; lewat(s, r); }
      }
      if (s.b && s.st === 'main') {
        var py = s.b.y, hit = null; s.b.y -= s.vb * dt; s.b.el.style.transform = 'translate3d(' + s.b.x + 'px,' + s.b.y.toFixed(1) + 'px,0)';
        s.bars.forEach(function (r) { if (!r.done && py >= r.y && s.b.y <= r.y + r.h && (!hit || r.y > hit.y)) hit = r; });
        if (hit) { s.b.el.remove(); s.b = null; kena(s, hit); }
        else if (s.b.y < -30) { s.b.el.remove(); s.b = null; }
      }
      if (s.st === 'main' && s.spawn >= s.list.length && s.aktif === 0) akhir(s, true);
    }
    if (S === s && s.st !== 'selesai') s.raf = requestAnimationFrame(function (t2) { tick(s, t2); });
  }
  function tembak() {
    var s = S; if (!s || s.st !== 'main' || s.b) return;
    bunyi('tembak');
    var x = s.fw / 2, el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;top:0;width:8px;height:22px;margin-left:-4px;border-radius:4px;background:linear-gradient(#fde047,#f59e0b);box-shadow:0 0 10px #fbbf24;will-change:transform;z-index:3;pointer-events:none;transform:translate3d(' + x + 'px,' + s.yShip + 'px,0);';
    $('ts-field').appendChild(el);
    s.b = { x: x, y: s.yShip, el: el };
  }
  function kilas(teks, warna) {
    var f = $('ts-field'); if (!f) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:absolute;left:0;right:0;top:46%;text-align:center;font-size:19px;font-weight:900;color:' + warna + ';z-index:4;pointer-events:none;transition:opacity .7s,transform .7s;text-shadow:0 2px 6px rgba(0,0,0,.6);';
    d.textContent = teks; f.appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; d.style.transform = 'translateY(-16px)'; }, 30);
    setTimeout(function () { d.remove(); }, 800);
  }
  /* jenis: tepat (salah ditembak) | selamat (benar lolos) = baik; keliru (benar ditembak) | lolos (salah lolos) = kesalahan */
  function beres(s, r, jenis) {
    r.done = true; s.aktif--; s.selesaiN++;
    var d = { tepat: ['✓ SALAH · tepat ditembak', '#16a34a'], selamat: ['✓ BENAR · selamat', '#16a34a'], keliru: ['✗ BENAR · jangan ditembak', '#dc2626'], lolos: ['✗ SALAH · harusnya ditembak', '#dc2626'] }[jenis];
    r.box.style.background = d[1]; r.box.style.borderColor = d[1]; r.box.style.color = '#fff'; r.box.style.transform = 'scale(1.03)';
    var bd = document.createElement('div');
    bd.style.cssText = 'position:absolute;top:-9px;left:10px;background:#fff;color:' + d[1] + ';font-size:10px;font-weight:900;padding:1px 9px;border-radius:99px;box-shadow:0 1px 4px rgba(0,0,0,.3);white-space:nowrap;';
    bd.textContent = d[0]; r.el.appendChild(bd);
    r.el.style.transition = 'opacity .5s'; r.el.style.zIndex = '2';
    s.timers.push(setTimeout(function () { r.el.style.opacity = '0'; }, 650));
    s.timers.push(setTimeout(function () { r.el.remove(); }, 1200));
    if (jenis === 'tepat') { s.tepat++; bunyi('benar'); }
    else if (jenis === 'selamat') { s.selamat++; bunyi('selamat'); }
    else { s.salah++; bunyi('salah'); kilas(jenis === 'keliru' ? 'Itu pernyataan BENAR!' : 'Yang salah lolos!', '#fca5a5'); }
    hud(s);
    if (s.salah > s.mx) over(s);
  }
  function kena(s, r) { beres(s, r, r.q.ans ? 'keliru' : 'tepat'); }
  function lewat(s, r) { beres(s, r, r.q.ans ? 'selamat' : 'lolos'); }
  function over(s) {
    if (s.st === 'over' || s.st === 'selesai') return;
    s.st = 'over';
    if (s.b) { s.b.el.remove(); s.b = null; }
    s.timers.push(setTimeout(function () { akhir(s, false); }, 1300));
  }
  function akhir(s, menang) {
    if (S !== s) return;
    s.st = 'selesai'; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var g = s.g, a = atur(g);
    var skor = Math.max(0, (s.tepat + s.selamat) * 100 - s.salah * 25 + (menang ? (s.mx - s.salah) * 20 : 0));
    var rekor = skor > (g.bestSkor || 0); if (rekor) g.bestSkor = skor;
    simpan(); if (menang) bunyi('menang');
    if (window.RiwayatGame) RiwayatGame.catat({ ref: s, g: 'ts', j: g.judul, s: skor, b: s.tepat + s.selamat, x: s.salah, m: menang });
    var o = $('gq-ts-play'); if (!o) return;
    var kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:8px 2px;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:17px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    var p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;background:rgba(15,23,42,.9);z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    p.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:20px;box-sizing:border-box;text-align:center;animation:ts-pop .28s ease;">' +
      '<div style="font-size:12px;font-weight:900;color:#94a3b8;letter-spacing:2px;">' + (menang ? 'SELESAI' : 'GAME OVER') + '</div>' +
      '<div style="font-size:23px;font-weight:900;margin:4px 0 6px;">' + (menang ? '🏆 Misi Berhasil!' : '💥 Terlalu Banyak Salah!') + '</div>' +
      '<div style="display:flex;gap:8px;margin:12px 0 8px;">' + kotak('Skor', skor) + kotak('Rekor', g.bestSkor || 0) + kotak('Selesai', s.selesaiN + '/' + s.list.length) + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:' + (rekor && skor > 0 ? '8' : '14') + 'px;">' + kotak('Salah tertembak', s.tepat + '/' + a.ns) + kotak('Benar selamat', s.selamat + '/' + a.nb) + kotak('Kesalahan', s.salah + '/' + s.mx) + '</div>' +
      (rekor && skor > 0 ? '<div style="font-size:13px;font-weight:900;color:#d97706;margin-bottom:12px;">🎉 Rekor baru!</div>' : '') +
      '<button type="button" id="gq-opt-ts-lagi" class="ts-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;" onclick="TembakSalah.main()">🔄 MAIN LAGI</button>' +
      '<button type="button" id="gq-opt-ts-ganti" class="ts-big" style="background:#e0e7ff;color:#3730a3;" onclick="TembakSalah.keluarMain()">📋 Ringkasan Game</button>' +
      '<button type="button" id="gq-opt-ts-keluar" class="ts-big" style="background:#f1f5f9;color:#475569;margin:0;" onclick="TembakSalah.keluarMain(true)">← Daftar Game</button></div>';
    o.appendChild(p);
  }

  /* ---------- editor ---------- */
  function info() {
    var e = $('ts-info'); if (!e) return;
    var teks = $('ts-pg').value, P = parseBS(teks), n = P.ok.length, peta = petaGambar(V.g);
    var a = atur({ pg: teks, interval: $('ts-int').value, batas: $('ts-bat').value });
    var hilang = namaGambar(teks).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n && P.salah ? '#059669' : '#dc2626') + ';">Pernyataan valid: ' + n + (n ? ' (' + P.salah + ' salah, ' + (n - P.salah) + ' benar)' : '') + (n && P.salah ? ' ✅' : '') + '</div>';
    if (n && !P.salah) h += '<div style="color:#dc2626;margin-top:3px;">Butuh minimal 1 pernyataan SALAH agar ada yang bisa ditembak.</div>';
    if (n) h += '<div style="color:#475569;margin-top:3px;">Boleh salah maksimal ' + a.mx + ' kali. Kesalahan ke-' + (a.mx + 1) + ' = game over.</div>';
    if (P.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + P.rusak + ' baris belum valid (akhiri dengan | B atau | S) dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('ts-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar($('ts-pg').value).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="TembakSalah.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Tembak Salah'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('ts-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $('ts-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('ts-pg').value, P = parseBS(pg), n = P.ok.length;
    if (!n) { alert('Belum ada pernyataan yang valid. Contoh: Matahari terbit dari timur | B'); return; }
    if (!P.salah) { alert('Harus ada minimal 1 pernyataan SALAH (akhiri dengan | S) agar ada yang bisa ditembak.'); return; }
    if (P.rusak && !confirm(P.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var it = parseFloat($('ts-int').value), bt = parseInt($('ts-bat').value, 10);
    it = isNaN(it) ? INT0 : Math.max(1, Math.min(20, Math.round(it * 2) / 2)); bt = isNaN(bt) ? BATAS0 : Math.max(0, Math.min(100, bt));
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('ks'), bestSkor: 0, dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg || g.interval !== it || g.batas !== bt) g.bestSkor = 0;
    g.judul = $('ts-judul').value.trim().slice(0, 60) || 'Tembak Salah ' + games.length;
    g.pg = pg; g.interval = it; g.batas = bt;
    var own = {}; namaGambar(pg).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }

  /* ---------- dialog, ekspor, impor ---------- */
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-ts-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-ts-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="ts-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar(g.pg).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    var a = atur(g); return { judul: g.judul, pg: g.pg || '', interval: a.it, batas: a.bt, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="ts-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="ts-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (TBS-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'TEMBAKSALAH_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('TBS-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = { id: idBaru('ks'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Tembak Salah', pg: typeof x.pg === 'string' ? x.pg.slice(0, 60000) : '', interval: parseFloat(x.interval), batas: parseInt(x.batas, 10), bestSkor: 0, gambar: {} };
    var P = parseBS(g.pg); if (!P.ok.length || !P.salah) return null;
    g.interval = isNaN(g.interval) ? INT0 : Math.max(1, Math.min(20, g.interval)); g.batas = isNaN(g.batas) ? BATAS0 : Math.max(0, Math.min(100, g.batas));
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
      if (teks.indexOf('TBS-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-ts-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Tembak Salah.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="ts-kode" class="ts-in" rows="3" placeholder="Tempel kode TBS-... di sini"></textarea>' +
      '<button type="button" class="ts-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="ts-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('ts-kode').value); };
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
      '<input id="ts-nama" class="ts-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="ts-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('ts-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="ts-tujuan" class="ts-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="ts-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('ts-tujuan').value; o.remove(); ok(v); };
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
    var tb = function (k, t, gaya) { return '<button type="button" class="ts-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.TembakSalah = {
    buka: function () { tutupMain(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { tutupMain(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { tutupMain(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    siap: function (id) { tutupMain(); V.id = id; V.v = 'siap'; render(); window.scrollTo(0, 0); },
    main: main, tembak: tembak,
    keluarMain: function (daftar) { tutupMain(); V.v = daftar === true ? 'daftar' : 'siap'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      tutupMain();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', interval: g.interval == null ? '' : g.interval, batas: g.batas == null ? '' : g.batas, gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', interval: '', batas: '', gambar: {} };
      V.baru = {}; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    simpan: simpanEdit, info: info,
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { if (window.PromptAI) PromptAI.buka('game_ts', 'Game Tembak Salah', PROMPT); else salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { tutupMain(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { tutupMain(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  muat(); pasangCss(); buatLayar();
})();

/* ===== GAMES (di menu Latihan) : SUSUN KALIMAT / TERJEMAHAN DARI BUBBLE KATA ===== */
(function () {
  'use strict';
  var K = 'gq_sn_games_v1', K2 = 'gq_sn_dek_v1', ID = 'gq-susun', TIPE = 'SUSUN_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, id: null }, S = null;
  var ARAH = { ab: '➡️ Searah', ba: '⬅️ Dibalik', acak: '🔀 Acak' }, URUT = ['ab', 'ba', 'acak'];
  var PROMPT = 'Buatkan 10 kalimat sederhana untuk siswa SD dalam bahasa Indonesia beserta terjemahan bahasa Inggrisnya tentang [TOPIK]. Format wajib, satu kalimat per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam kalimat. Kolom ketiga berisi 2 sampai 3 kata pengecoh bahasa Inggris (pisahkan dengan koma), kolom keempat berisi 2 sampai 3 kata pengecoh bahasa Indonesia (pisahkan dengan koma):\nKalimat Indonesia | English sentence | pengecoh Inggris, pengecoh | pengecoh Indonesia, pengecoh';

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
  function rich(t, peta, mh) {
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) {
      var u = peta[n.toLowerCase()];
      return u ? '<img src="' + u + '" style="display:block;margin:4px auto;max-width:100%;max-height:' + mh + 'px;border-radius:8px;">' : m;
    });
  }



  /* ---------- soal: Kalimat 1 | Kalimat 2 | pengecoh bahasa 2 | pengecoh bahasa 1 ---------- */
  function clean(t) { return String(t || '').replace(/@[A-Za-z0-9_\-]+/g, '').replace(/\s+/g, ' ').trim(); }
  function kata(t) { return String(t || '').split(/\s+/).filter(function (w) { return w && !/^@[A-Za-z0-9_\-]+$/.test(w); }); }
  function norm(t) { return String(t).toLowerCase().replace(/[’‘]/g, "'").replace(/[.,!?;:"“”()\[\]…]+/g, ''); }
  function pecah(s) { return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function bh(s) { return String(s || '').trim().slice(0, 20); }
  function parseSN(teks) {
    var ok = [], rusak = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var p = l.split('|').map(function (x) { return x.trim(); });
      if (p.length >= 2 && kata(p[0]).length && kata(p[1]).length) ok.push({ a: p[0], b: p[1], xb: pecah(p[2]), xa: pecah(p[3]) }); else rusak++;
    });
    return { ok: ok, rusak: rusak };
  }
  function atur(g) {
    var n = parseSN(g.pg).ok.length, j = parseInt(g.jumlah, 10), w = parseInt(g.waktu, 10);
    return { n: n, jml: isNaN(j) || j < 1 ? n : Math.min(200, j), w: isNaN(w) || w < 1 ? 0 : Math.max(5, Math.min(600, w)), arah: ARAH[g.arah] ? g.arah : 'acak', A: bh(g.bahasaA) || 'Indonesia', B: bh(g.bahasaB) || 'Inggris' };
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
  var SFX = {
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    tik: function () { nada(880, 0, 0.08, 'square', 0.07, 700); },
    tembak: function () { nada(1000, 0, 0.16, 'square', 0.07, 180); },
    benar: function () { nada(660, 0, 0.12, 'triangle', 0.2); nada(990, 0.08, 0.18, 'triangle', 0.2); },
    salah: function () { nada(190, 0, 0.18, 'sawtooth', 0.13); nada(140, 0.14, 0.3, 'sawtooth', 0.13); },
    meleset: function () { nada(260, 0, 0.12, 'sine', 0.12, 120); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); },
    pilih: function () { nada(600, 0, 0.06, 'sine', 0.12, 820); },
    batal: function () { nada(500, 0, 0.06, 'sine', 0.09, 340); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-sn-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-sn-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-sn-dlg')) klik(e); });

  /* ---------- tampilan ---------- */
  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.sn-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.sn-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.sn-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.sn-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.sn-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.sn-kc{flex:1;min-width:0;min-height:48px;border:3px solid #c7d2fe;border-radius:14px;background:#fff;color:#1e1b4b;font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer;padding:6px 2px;}' +
      '.sn-kc.on{border-color:#4f46e5;background:#eef2ff;color:#3730a3;}' +
      '.sn-bub{border:none;border-radius:99px;padding:9px 15px;font-family:inherit;font-weight:800;font-size:15px;cursor:pointer;color:#1e1b4b;background:#fff;box-shadow:0 3px 0 rgba(0,0,0,.25);}' +
      '.sn-bub.sel{background:#c7d2fe;animation:sn-pop .18s ease;}' +
      '.sn-bub.gh{visibility:hidden;}' +
      '@keyframes sn-pop{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@keyframes sn-cd{0%{transform:scale(1.6);opacity:0}30%{opacity:1}100%{transform:scale(.9);opacity:.9}}';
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
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-ts' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="sn-card" onclick="Susun.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="sn-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();Susun.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
      var n = parseSN(g.pg).ok.length;
      return '<div class="sn-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">🧩 ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + n + ' kalimat • ' + esc(atur(g).A) + ' ↔ ' + esc(atur(g).B) + ' • ' + (atur(g).w ? atur(g).w + ' dtk' : 'waktu otomatis') + (g.bestSkor ? ' • 🏆 ' + g.bestSkor : '') + '</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="sn-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="Susun.siap(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="sn-ib" style="background:#f1f5f9;" onclick="Susun.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="sn-ib" style="background:#f1f5f9;" onclick="Susun.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="sn-ib" style="background:#f1f5f9;" onclick="Susun.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="sn-ib" style="background:#fee2e2;color:#b91c1c;" onclick="Susun.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('Susun.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('bukaGames()', '← Games')) +
      kepala(cur ? '📂' : '🧩', cur ? esc(pendek(cur)) : 'Susun Kalimat', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game susun kalimat') +
      '<div style="display:flex;gap:8px;"><button type="button" class="sn-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#047857);color:#fff;font-size:14px;" onclick="Susun.edit()">➕ Game Baru</button>' +
      '<button type="button" class="sn-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="Susun.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="sn-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Susun.impor()">📥 Impor</button>' +
      '<button type="button" class="sn-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'sn\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="sn-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Susun.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }


  function rEdit() {
    var g = V.g;
    return back('Susun.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Susun Kalimat' : 'Susun Kalimat Baru', 'Atur kalimat, bahasa, waktu, dan jumlah soal') +
      '<div class="sn-card"><label class="sn-lbl" style="margin-top:0;">Judul Game</label><input id="sn-judul" class="sn-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Susun Kalimat Inggris Bab 1"></div>' +
      '<div class="sn-card"><b style="font-size:13px;">⚙️ Pengaturan Permainan</b>' +
      '<div style="display:flex;gap:8px;"><div style="flex:1;min-width:0;"><label class="sn-lbl">Bahasa 1 (kalimat pertama)</label><input id="sn-ba" class="sn-in" maxlength="20" value="' + esc(g.bahasaA) + '" oninput="Susun.info()"></div>' +
      '<div style="flex:1;min-width:0;"><label class="sn-lbl">Bahasa 2 (kalimat kedua)</label><input id="sn-bb" class="sn-in" maxlength="20" value="' + esc(g.bahasaB) + '" oninput="Susun.info()"></div></div>' +
      '<label class="sn-lbl">Arah soal</label><div style="display:flex;gap:6px;">' + URUT.map(function (k) {
        return '<button type="button" id="gq-opt-sn-ar-' + k + '" class="sn-kc' + (k === g.arah ? ' on' : '') + '" onclick="Susun.setArah(\'' + k + '\')">' + ARAH[k] + '</button>';
      }).join('') + '</div>' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;line-height:1.5;"><b>Searah</b>: kalimat bahasa 1 tampil, pemain menyusun bahasa 2. <b>Dibalik</b>: sebaliknya. <b>Acak</b>: berganti-ganti secara acak di setiap soal.</div>' +
      '<label class="sn-lbl">Jumlah soal yang dimainkan</label><input id="sn-jml" type="number" min="1" max="200" class="sn-in" value="' + esc(g.jumlah) + '" placeholder="Kosongkan = semua kalimat" oninput="Susun.info()">' +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Kalau lebih banyak dari jumlah kalimat, kalimat akan diulang (diacak lagi).</div>' +
      '<label class="sn-lbl">Waktu tiap soal (detik)</label><input id="sn-waktu" type="number" min="5" max="600" class="sn-in" value="' + esc(g.waktu) + '" placeholder="Kosongkan = otomatis (menyesuaikan panjang kalimat)" oninput="Susun.info()"></div>' +
      '<div class="sn-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di dalam kalimat agar gambarnya tampil di bar soal (tulisan @nama tidak jadi bubble).</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="sn-img-nama" class="sn-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="sn-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Susun.unggahGambar(this)"></label></div>' +
      '<button type="button" class="sn-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Susun.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="sn-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      '<div class="sn-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Daftar Kalimat</b>' +
      '<button type="button" onclick="Susun.prompt()" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;line-height:1.5;">Format satu kalimat per baris:<br><b>Kalimat bahasa 1 | Kalimat bahasa 2 | pengecoh bahasa 2 | pengecoh bahasa 1</b><br>Dua kolom pertama wajib. Kolom pengecoh boleh dikosongkan, kata dipisah koma. Pengecoh bahasa 2 dipakai saat pemain menyusun bahasa 2, pengecoh bahasa 1 dipakai saat soal dibalik. Baris yang diawali # diabaikan.</div>' +
      '<textarea id="sn-pg" class="sn-in" rows="9" oninput="Susun.info()" placeholder="Saya makan nasi | I eat rice | ate, drink | pergi, buku&#10;Dia membaca buku | She reads a book | write, pen">' + esc(g.pg) + '</textarea>' +
      '<div id="sn-info" style="font-size:12px;font-weight:800;margin-top:8px;"></div></div>' +
      '<button type="button" class="sn-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="Susun.simpan()">💾 SIMPAN GAME</button>';
  }
  function rSiap() {
    var g = cari(V.id); if (!g) { V.v = 'daftar'; return rDaftar(); }
    var a = atur(g), kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:10px 2px;text-align:center;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:15px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    return back('Susun.ke(\'daftar\')', '← Daftar Game') + kepala('🧩', esc(g.judul), esc(a.A) + ' ↔ ' + esc(a.B)) +
      '<div class="sn-card"><div style="display:flex;gap:6px;">' + kotak('Soal', a.jml) + kotak('Waktu/soal', a.w ? a.w + ' dtk' : 'Otomatis') + kotak('Arah', ARAH[a.arah]) + '</div>' +
      (g.bestSkor ? '<div style="font-size:12.5px;color:#64748b;margin-top:10px;">🏆 Rekor skor: <b>' + g.bestSkor + '</b></div>' : '') + '</div>' +
      '<div class="sn-card" style="font-size:12.5px;line-height:1.6;"><b>Cara main</b><br>1. Baca kalimat di bar atas.<br>2. Ketuk bubble kata untuk menyusun terjemahannya. Hati-hati, ada kata pengecoh.<br>3. Salah pilih? Ketuk bubble di kotak jawaban untuk membatalkannya.<br>4. Tekan <b>CEK</b> sebelum waktu habis. Makin cepat, makin besar skor.</div>' +
      '<button type="button" class="sn-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:17px;min-height:56px;" onclick="Susun.main()">▶ MULAI</button>';
  }

  /* ---------- permainan ---------- */
  function stop() {
    if (S) { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } S.timers.forEach(clearTimeout); S.timers = []; S.st = 'selesai'; }
  }
  function tutupMain() { stop(); var o = $('gq-sn-play'); if (o) o.remove(); S = null; }
  function byId(s, i) { return s.bub.filter(function (b) { return b.i === i; })[0]; }
  function main() {
    var g = cari(V.id); if (!g) return;
    var list = parseSN(g.pg).ok;
    if (!list.length) { alert('Game ini belum punya kalimat yang valid. Tambahkan lewat tombol Edit.'); return; }
    tutupMain();
    var a = atur(g), pool = [];
    while (pool.length < a.jml) pool = pool.concat(acak(list));
    var items = pool.slice(0, a.jml).map(function (q) {
      var ab = a.arah === 'ab' || (a.arah === 'acak' && Math.random() < 0.5);
      return { tanya: ab ? q.a : q.b, jawab: ab ? q.b : q.a, x: ab ? q.xb : q.xa, bhs: ab ? a.B : a.A };
    });
    var s = S = { g: g, items: items, idx: 0, benar: 0, skor: 0, w: a.w, w0: 1, sisa: 0, st: 'hitung', sel: [], bub: [], raf: 0, timers: [], last: 0, peta: petaGambar(g), tt: -1 };
    var o = document.createElement('div'); o.id = 'gq-sn-play'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;z-index:99970;background:linear-gradient(180deg,#0f172a,#1e1b4b);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;';
    o.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 6px;color:#fff;font-size:12.5px;font-weight:800;">' +
      '<button type="button" id="gq-opt-sn-x" data-hening="1" onclick="Susun.keluarMain()" style="width:44px;height:44px;flex:0 0 auto;border:none;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '<div style="flex:1;text-align:center;">📝 <b id="sn-i" style="font-size:16px;">1</b>/' + items.length + '</div>' +
      '<div style="flex:1;text-align:center;">✅ <b id="sn-b" style="font-size:16px;">0</b></div>' +
      '<div style="flex:1;text-align:center;">⭐ <b id="sn-k" style="font-size:16px;">0</b></div></div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin:0 12px 8px;color:#fff;"><div style="font-size:16px;">⏱️</div><div style="flex:1;height:12px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden;"><div id="sn-tf" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;"></div></div><b id="sn-tt" style="min-width:34px;text-align:right;font-size:15px;">0</b></div>' +
      '<div id="sn-q" style="margin:0 10px;background:#fff;color:#1e1b4b;border-radius:14px;padding:10px 12px;text-align:center;max-height:24vh;overflow-y:auto;"><span style="opacity:.6;font-weight:800;">Bersiap...</span></div>' +
      '<div id="sn-ans" style="margin:10px 10px 0;min-height:76px;max-height:28vh;overflow-y:auto;border:3px dashed rgba(255,255,255,.35);border-radius:14px;padding:8px;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;box-sizing:border-box;background:rgba(255,255,255,.06);"></div>' +
      '<div id="sn-fb" style="margin:6px 12px 0;min-height:20px;text-align:center;font-size:13.5px;font-weight:800;color:#cbd5e1;line-height:1.4;word-break:break-word;"></div>' +
      '<div id="sn-pool" style="flex:1;min-height:0;overflow-y:auto;padding:8px 10px;display:flex;flex-wrap:wrap;gap:10px;align-content:flex-start;justify-content:center;"></div>' +
      '<div style="display:flex;gap:8px;padding:0 10px 10px;"><button type="button" id="gq-opt-sn-rs" data-hening="1" style="width:62px;min-height:58px;border:none;border-radius:18px;background:rgba(255,255,255,.16);color:#fff;font-size:22px;font-weight:900;cursor:pointer;">↺</button>' +
      '<button type="button" id="gq-opt-sn-go" data-hening="1" style="flex:1;min-height:58px;border:none;border-radius:18px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-size:19px;font-weight:900;cursor:pointer;">✔ CEK</button></div>';
    document.body.appendChild(o);
    $('sn-pool').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b && S === s) pilih(s, +b.getAttribute('data-i')); });
    $('sn-ans').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b && S === s) batal(s, +b.getAttribute('data-i')); });
    $('gq-opt-sn-rs').addEventListener('click', function () { if (S === s && s.st === 'tanya' && s.sel.length) { s.sel = []; bunyi('batal'); rBub(s); } });
    $('gq-opt-sn-go').addEventListener('click', function () { if (S !== s) return; if (s.st === 'tanya') cek(s); else lanjut(s, s.idx); });
    bunyi('mulai'); hitung(s, 3);
    s.raf = requestAnimationFrame(function (ts) { tick(s, ts); });
  }
  function hitung(s, n) {
    if (S !== s) return;
    var o = $('gq-sn-play'), c = $('sn-cd');
    if (c) c.remove();
    if (n === 0) { soal(s); return; }
    c = document.createElement('div'); c.id = 'sn-cd';
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:900;color:#fff;z-index:4;pointer-events:none;animation:sn-cd .9s ease;';
    c.textContent = n; o.appendChild(c); bunyi('tik');
    s.timers.push(setTimeout(function () { hitung(s, n - 1); }, 900));
  }
  function hud(s) { $('sn-i').textContent = s.idx + 1; $('sn-b').textContent = s.benar; $('sn-k').textContent = s.skor; }
  function soal(s) {
    if (S !== s) return;
    var it = s.items[s.idx], ws = kata(it.jawab), bub = ws.concat(it.x).map(function (t, i) { return { t: t, i: i }; });
    var sama = function (b) { return !it.x.length && b.map(function (o) { return norm(o.t); }).join(' ') === ws.map(norm).join(' '); };
    bub = acak(bub); for (var k = 0; k < 6 && ws.length > 1 && sama(bub); k++) bub = acak(bub);
    s.bub = bub; s.sel = []; s.w0 = s.w || Math.max(15, ws.length * 5); s.sisa = s.w0; s.tt = -1; s.st = 'tanya';
    var tk = clean(it.tanya), fz = tk.length > 80 ? 14 : tk.length > 50 ? 16 : 18;
    var gm = namaGambar(it.tanya + ' ' + it.jawab).filter(function (n) { return s.peta[n]; }).map(function (n) { return '<img src="' + s.peta[n] + '" style="display:block;margin:6px auto 0;max-width:100%;max-height:70px;border-radius:8px;">'; }).join('');
    $('sn-q').innerHTML = '<div style="font-size:11px;font-weight:800;color:#6366f1;margin-bottom:4px;">Susun terjemahan dalam bahasa ' + esc(it.bhs) + '</div><div style="font-weight:900;font-size:' + fz + 'px;line-height:1.35;word-break:break-word;">' + esc(tk) + '</div>' + gm;
    var A = $('sn-ans'); A.style.borderColor = 'rgba(255,255,255,.35)'; A.style.background = 'rgba(255,255,255,.06)';
    $('sn-fb').innerHTML = ''; $('sn-pool').style.opacity = '1'; $('gq-opt-sn-go').textContent = '✔ CEK';
    rBub(s); hud(s); waktuUI(s);
  }
  function rBub(s) {
    var pool = '', ans = '';
    s.bub.forEach(function (b) { pool += '<button type="button" id="gq-opt-sn-p' + b.i + '" class="sn-bub' + (s.sel.indexOf(b.i) >= 0 ? ' gh' : '') + '" data-i="' + b.i + '">' + esc(b.t) + '</button>'; });
    s.sel.forEach(function (i) { ans += '<button type="button" id="gq-opt-sn-a' + i + '" class="sn-bub sel" data-i="' + i + '">' + esc(byId(s, i).t) + '</button>'; });
    $('sn-pool').innerHTML = pool;
    $('sn-ans').innerHTML = ans || '<div style="width:100%;text-align:center;color:rgba(255,255,255,.5);font-size:12.5px;font-weight:700;align-self:center;">Ketuk kata di bawah untuk menyusun jawaban</div>';
  }
  function pilih(s, i) { if (s.st !== 'tanya' || s.sel.indexOf(i) >= 0) return; s.sel.push(i); bunyi('pilih'); rBub(s); }
  function batal(s, i) { if (s.st !== 'tanya') return; var k = s.sel.indexOf(i); if (k < 0) return; s.sel.splice(k, 1); bunyi('batal'); rBub(s); }
  function cek(s) {
    if (s.st !== 'tanya' || !s.sel.length) return;
    var mine = s.sel.map(function (i) { return norm(byId(s, i).t); }), want = kata(s.items[s.idx].jawab).map(norm);
    hasil(s, mine.length === want.length && mine.every(function (t, k) { return t === want[k]; }), false);
  }
  function hasil(s, ok, habis) {
    if (s.st !== 'tanya') return;
    s.st = 'jawab';
    var A = $('sn-ans'), fb = $('sn-fb'), it = s.items[s.idx], idx = s.idx, last = idx + 1 >= s.items.length;
    A.style.borderColor = ok ? '#34d399' : '#f87171'; A.style.background = ok ? 'rgba(52,211,153,.18)' : 'rgba(248,113,113,.18)';
    if (ok) {
      var pts = 100 + Math.ceil(s.sisa) * 2; s.benar++; s.skor += pts; bunyi('benar');
      fb.innerHTML = '<span style="color:#86efac;">✅ Benar! +' + pts + '</span>';
      s.timers.push(setTimeout(function () { lanjut(s, idx); }, 1000));
    } else {
      bunyi('salah');
      fb.innerHTML = '<span style="color:#fca5a5;">' + (habis ? '⏰ Waktu habis!' : '❌ Kurang tepat.') + '</span><br>Jawaban benar: <b style="color:#fff;">' + esc(clean(it.jawab)) + '</b>';
    }
    $('sn-pool').style.opacity = '.35'; $('gq-opt-sn-go').textContent = last ? 'Selesai 🏁' : 'Lanjut ▶';
    hud(s);
  }
  function lanjut(s, idx) {
    if (S !== s || s.st !== 'jawab' || s.idx !== idx) return;
    if (s.idx + 1 >= s.items.length) akhir(s); else { s.idx++; soal(s); }
  }
  function tick(s, ts) {
    s.raf = 0;
    if (S !== s || s.st === 'selesai') return;
    var dt = s.last ? Math.min(0.05, (ts - s.last) / 1000) : 0; s.last = ts;
    if (s.st === 'tanya') { s.sisa -= dt; if (s.sisa <= 0) { s.sisa = 0; waktuUI(s); hasil(s, false, true); } else waktuUI(s); }
    if (S === s && s.st !== 'selesai') s.raf = requestAnimationFrame(function (t2) { tick(s, t2); });
  }
  function waktuUI(s) {
    var fr = s.sisa / s.w0, f = $('sn-tf'), t = $('sn-tt'); if (!f) return;
    f.style.transform = 'scaleX(' + fr.toFixed(4) + ')'; f.style.background = fr > 0.5 ? '#34d399' : fr > 0.25 ? '#fb923c' : '#f43f5e';
    var n = Math.ceil(s.sisa);
    if (n !== s.tt) { s.tt = n; t.textContent = n; t.style.color = n <= 5 ? '#fca5a5' : '#fff'; if (n <= 5 && n > 0 && s.st === 'tanya') bunyi('tik'); }
  }
  function akhir(s) {
    if (S !== s) return;
    s.st = 'selesai'; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var g = s.g, tot = s.items.length, pr = s.benar / tot;
    var rekor = s.skor > (g.bestSkor || 0); if (rekor) g.bestSkor = s.skor;
    simpan(); if (pr >= 0.6) bunyi('menang');
    if (window.RiwayatGame) RiwayatGame.catat({ ref: s, g: 'sn', j: g.judul, s: s.skor, b: s.benar, x: tot - s.benar, m: pr >= 0.6 });
    var o = $('gq-sn-play'); if (!o) return;
    var kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:8px 2px;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:17px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    var p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;background:rgba(15,23,42,.9);z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    p.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:20px;box-sizing:border-box;text-align:center;animation:sn-pop .28s ease;">' +
      '<div style="font-size:12px;font-weight:900;color:#94a3b8;letter-spacing:2px;">SELESAI</div>' +
      '<div style="font-size:23px;font-weight:900;margin:4px 0 6px;">' + (s.benar === tot ? '🏆 Sempurna!' : pr >= 0.6 ? '🎉 Bagus!' : '💪 Terus Berlatih!') + '</div>' +
      '<div style="display:flex;gap:8px;margin:12px 0 8px;">' + kotak('Skor', s.skor) + kotak('Rekor', g.bestSkor || 0) + kotak('Benar', s.benar + '/' + tot) + '</div>' +
      (rekor && s.skor > 0 ? '<div style="font-size:13px;font-weight:900;color:#d97706;margin:4px 0 12px;">🎉 Rekor baru!</div>' : '<div style="height:6px;"></div>') +
      '<button type="button" id="gq-opt-sn-lagi" class="sn-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;" onclick="Susun.main()">🔄 MAIN LAGI</button>' +
      '<button type="button" id="gq-opt-sn-ganti" class="sn-big" style="background:#e0e7ff;color:#3730a3;" onclick="Susun.keluarMain()">📋 Ringkasan Game</button>' +
      '<button type="button" id="gq-opt-sn-keluar" class="sn-big" style="background:#f1f5f9;color:#475569;margin:0;" onclick="Susun.keluarMain(true)">← Daftar Game</button></div>';
    o.appendChild(p);
  }

  /* ---------- editor ---------- */
  function info() {
    var e = $('sn-info'); if (!e) return;
    var teks = $('sn-pg').value, P = parseSN(teks), n = P.ok.length, peta = petaGambar(V.g);
    var a = atur({ pg: teks, jumlah: $('sn-jml').value, waktu: $('sn-waktu').value, arah: V.g.arah, bahasaA: $('sn-ba').value, bahasaB: $('sn-bb').value });
    var hilang = namaGambar(teks).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n ? '#059669' : '#dc2626') + ';">Kalimat valid: ' + n + (n ? ' ✅' : '') + '</div>';
    if (n) h += '<div style="color:#475569;margin-top:3px;">Soal yang dimainkan: ' + a.jml + ' • Waktu: ' + (a.w ? a.w + ' dtk/soal' : 'otomatis') + '</div>';
    if (P.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + P.rusak + ' baris belum valid (butuh minimal Kalimat 1 | Kalimat 2) dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }
  function daftarGambar() {
    var el = $('sn-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar($('sn-pg').value).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Susun.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Susun Kalimat'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('sn-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $('sn-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('sn-pg').value, P = parseSN(pg), n = P.ok.length;
    if (!n) { alert('Belum ada kalimat yang valid. Contoh: Saya makan nasi | I eat rice'); return; }
    if (P.rusak && !confirm(P.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var ba = bh($('sn-ba').value) || 'Indonesia', bb = bh($('sn-bb').value) || 'Inggris', j = parseInt($('sn-jml').value, 10), w = parseInt($('sn-waktu').value, 10);
    j = isNaN(j) || j < 1 ? 0 : Math.min(200, j); w = isNaN(w) || w < 1 ? 0 : Math.max(5, Math.min(600, w));
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('ku'), bestSkor: 0, dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg || g.arah !== V.g.arah || g.jumlah !== j || g.waktu !== w) g.bestSkor = 0;
    g.judul = $('sn-judul').value.trim().slice(0, 60) || 'Susun Kalimat ' + games.length;
    g.pg = pg; g.bahasaA = ba; g.bahasaB = bb; g.arah = ARAH[V.g.arah] ? V.g.arah : 'acak'; g.jumlah = j; g.waktu = w;
    var own = {}; namaGambar(pg).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }

  /* ---------- dialog, ekspor, impor ---------- */
  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-sn-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-sn-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="sn-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar(g.pg).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    var a = atur(g); return { judul: g.judul, pg: g.pg || '', bahasaA: a.A, bahasaB: a.B, arah: a.arah, jumlah: parseInt(g.jumlah, 10) || 0, waktu: a.w, gambar: gb, dek: dekNama || '' };
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="sn-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="sn-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (SSN-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'SUSUNKALIMAT_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('SSN-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = { id: idBaru('ku'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Susun Kalimat', pg: typeof x.pg === 'string' ? x.pg.slice(0, 60000) : '', bahasaA: bh(x.bahasaA) || 'Indonesia', bahasaB: bh(x.bahasaB) || 'Inggris', arah: ARAH[x.arah] ? x.arah : 'acak', jumlah: Math.max(0, Math.min(200, parseInt(x.jumlah, 10) || 0)), waktu: Math.max(0, Math.min(600, parseInt(x.waktu, 10) || 0)), bestSkor: 0, gambar: {} };
    if (!parseSN(g.pg).ok.length) return null;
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
      if (teks.indexOf('SSN-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-sn-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Susun Kalimat.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="sn-kode" class="sn-in" rows="3" placeholder="Tempel kode SSN-... di sini"></textarea>' +
      '<button type="button" class="sn-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="sn-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('sn-kode').value); };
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
      '<input id="sn-nama" class="sn-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="sn-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('sn-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="sn-tujuan" class="sn-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="sn-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('sn-tujuan').value; o.remove(); ok(v); };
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
    var tb = function (k, t, gaya) { return '<button type="button" class="sn-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.Susun = {
    buka: function () { tutupMain(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { tutupMain(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { tutupMain(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    siap: function (id) { tutupMain(); V.id = id; V.v = 'siap'; render(); window.scrollTo(0, 0); },
    main: main,
    keluarMain: function (daftar) { tutupMain(); V.v = daftar === true ? 'daftar' : 'siap'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      tutupMain();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', bahasaA: g.bahasaA || 'Indonesia', bahasaB: g.bahasaB || 'Inggris', arah: ARAH[g.arah] ? g.arah : 'acak', jumlah: g.jumlah || '', waktu: g.waktu || '', gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', bahasaA: 'Indonesia', bahasaB: 'Inggris', arah: 'acak', jumlah: '', waktu: '', gambar: {} };
      V.baru = {}; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    setArah: function (k) { if (!ARAH[k] || !V.g) return; V.g.arah = k; URUT.forEach(function (x) { var b = $('gq-opt-sn-ar-' + x); if (b) b.className = 'sn-kc' + (x === k ? ' on' : ''); }); },
    simpan: simpanEdit, info: info,
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { if (window.PromptAI) PromptAI.buka('game_sn', 'Game Susun Kalimat', PROMPT); else salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { tutupMain(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { tutupMain(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  muat(); pasangCss(); buatLayar();
})();

/* ===== GAMES (di menu Latihan) : MEMORY / COCOKKAN KARTU ===== */
(function () {
  'use strict';
  var K = 'gq_mm_games_v1', K2 = 'gq_mm_dek_v1', ID = 'gq-memori', TIPE = 'MEMORI_V1';
  var games = [], deks = [], V = { v: 'daftar', g: null, dek: null, baru: {}, id: null }, S = null;
  var PROMPT = 'Buatkan 10 pasangan kartu memory untuk siswa SD tentang [TOPIK]. Format wajib, satu pasangan per baris, tanpa nomor, tanpa tabel, dan tanpa tanda | di dalam isi kartu:\nIsi Kartu A | Isi Kartu B\nContoh:\nKucing | Cat\n2 x 5 | 10';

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
  function rich(t, peta, mh) {
    return esc(t).replace(/@([A-Za-z0-9_\-]+)/g, function (m, n) {
      var u = peta[n.toLowerCase()];
      return u ? '<img src="' + u + '" style="display:block;margin:4px auto;max-width:100%;max-height:' + mh + 'px;border-radius:8px;">' : m;
    });
  }




  /* ---------- soal: Kartu A | Kartu B (satu pasangan per baris, boleh juga A = B) ---------- */
  function clean(t) { return String(t || '').replace(/@[A-Za-z0-9_\-]+/g, '').replace(/\s+/g, ' ').trim(); }
  function parseMM(teks) {
    var ok = [], rusak = 0;
    String(teks || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(function (l) { return l && l.charAt(0) !== '#'; }).forEach(function (l) {
      var i = l.indexOf('|') >= 0 ? l.indexOf('|') : l.indexOf('='), a = i > 0 ? l.slice(0, i).trim() : '', b = i > 0 ? l.slice(i + 1).split('|')[0].trim() : '';
      if (a && b) ok.push({ a: a, b: b }); else rusak++;
    });
    return { ok: ok, rusak: rusak };
  }
  function atur(g) {
    var n = parseMM(g.pg).ok.length, i = parseInt(g.isi, 10), r = parseInt(g.ronde, 10), w = parseInt(g.waktu, 10);
    i = Math.min(n, isNaN(i) || i < 2 ? 6 : Math.min(10, i));
    return { n: n, isi: i, ronde: isNaN(r) || r < 1 ? Math.min(20, Math.ceil(n / Math.max(i, 1))) : Math.min(20, r), w: isNaN(w) || w < 5 ? 0 : Math.min(600, w) };
  }
  /* kartu lama dari menu Kuis (format "A=B ; C=D | tingkat") dipindahkan sekali saja ke game Memory */
  function migrasi() {
    try {
      if (localStorage.getItem('gq_mm_migrasi') || typeof daftarPaket === 'undefined' || !Array.isArray(daftarPaket)) return;
      daftarPaket.forEach(function (p) {
        if (!p || !p.memory) return;
        var baris = [];
        String(p.memory).split('\n').forEach(function (b) {
          b = b.trim(); if (!b || b.charAt(0) === '#') return;
          b.split('|')[0].split(';').forEach(function (x) { var i = x.indexOf('='); if (i > 0 && x.slice(0, i).trim() && x.slice(i + 1).trim()) baris.push(x.slice(0, i).trim() + ' | ' + x.slice(i + 1).trim()); });
        });
        if (baris.length < 2) return;
        games.push({ id: idBaru('ku'), dek: pastikanDek('Dari Kuis').id, judul: String(p.judul || 'Kuis').slice(0, 50) + ' (Memory)', pg: baris.join('\n'), isi: 0, ronde: 0, waktu: 0, bestSkor: 0, gambar: {} });
      });
      localStorage.setItem('gq_mm_migrasi', '1'); simpan();
    } catch (e) {}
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
  var SFX = {
    flip: function () { nada(520, 0, 0.07, 'sine', 0.12, 780); },
    klik: function () { nada(700, 0, 0.06, 'sine', 0.12, 520); },
    mulai: function () { nada(392, 0, 0.1, 'triangle', 0.16); nada(523, 0.09, 0.1, 'triangle', 0.16); nada(784, 0.18, 0.2, 'triangle', 0.18); },
    tik: function () { nada(880, 0, 0.08, 'square', 0.07, 700); },
    tembak: function () { nada(1000, 0, 0.16, 'square', 0.07, 180); },
    benar: function () { nada(660, 0, 0.12, 'triangle', 0.2); nada(990, 0.08, 0.18, 'triangle', 0.2); },
    salah: function () { nada(190, 0, 0.18, 'sawtooth', 0.13); nada(140, 0.14, 0.3, 'sawtooth', 0.13); },
    meleset: function () { nada(260, 0, 0.12, 'sine', 0.12, 120); },
    menang: function () { [523, 659, 784].forEach(function (f, i) { nada(f, i * 0.1, 0.12, 'triangle', 0.18); }); nada(1046, 0.3, 0.3, 'triangle', 0.2); },
    hapus: function () { nada(300, 0, 0.14, 'sine', 0.14, 150); },
    pilih: function () { nada(600, 0, 0.06, 'sine', 0.12, 820); },
    batal: function () { nada(500, 0, 0.06, 'sine', 0.09, 340); }
  };
  function bunyi(n) { if (suaraOn) { try { SFX[n](); } catch (e) {} } }
  function tombolSuara() {
    var el = $(ID); if (!el) return;
    var b = $('gq-opt-mm-suara');
    if (!b) { b = document.createElement('button'); b.id = 'gq-opt-mm-suara'; b.type = 'button'; b.setAttribute('aria-label', 'Suara'); b.onclick = function () { suaraOn = !suaraOn; try { localStorage.setItem('gq_rc_suara', suaraOn ? '1' : '0'); } catch (e) {} tombolSuara(); }; b.style.cssText = 'position:absolute;top:12px;right:12px;width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:20px;cursor:pointer;z-index:2;'; }
    b.textContent = suaraOn ? '🔊' : '🔇';
    el.style.position = 'relative'; if (b.parentNode !== el) el.appendChild(b);
  }
  /* suara klik tombol. Id tombol diawali "gq-opt-" (lihat render) agar suara tap bawaan kuis tidak ikut bunyi */
  function klik(e) {
    var t = e.target.closest ? e.target.closest('button,[onclick],label') : null;
    if (t && !t.hasAttribute('data-hening')) bunyi('klik');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#gq-mm-dlg')) klik(e); });

  /* ---------- tampilan ---------- */

  function pasangCss() {
    var st = document.createElement('style');
    st.textContent =
      '.mm-card{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.15);}' +
      '.mm-big{width:100%;min-height:50px;border:none;border-radius:16px;font-weight:900;font-size:15px;margin-bottom:10px;cursor:pointer;}' +
      '.mm-ib{min-width:44px;min-height:44px;border:none;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;}' +
      '.mm-in{width:100%;box-sizing:border-box;padding:11px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;}' +
      '.mm-lbl{display:block;font-size:12px;font-weight:800;color:#475569;margin:10px 0 4px;}' +
      '.mm-grid{display:grid;gap:10px;width:100%;max-width:520px;margin:0 auto;padding:6px 10px 14px;box-sizing:border-box;}' +
      '.mm-k{perspective:800px;aspect-ratio:1/1.05;min-height:78px;border:none;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;font-family:inherit;}' +
      '.mm-t{position:relative;width:100%;height:100%;transition:transform .45s cubic-bezier(.4,.2,.2,1);transform-style:preserve-3d;}' +
      '.mm-k.up .mm-t,.mm-k.ok .mm-t{transform:rotateY(180deg);}' +
      '.mm-f{position:absolute;inset:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6px;box-sizing:border-box;overflow:hidden;word-break:break-word;line-height:1.2;}' +
      '.mm-bk{background:linear-gradient(145deg,#818cf8,#c026d3);border:3px solid rgba(255,255,255,.6);box-shadow:0 5px 0 rgba(0,0,0,.28);font-size:28px;color:rgba(255,255,255,.9);}' +
      '.mm-fr{transform:rotateY(180deg);background:#fff;color:#1e1b4b;font-weight:900;border:3px solid #a5b4fc;box-shadow:0 5px 0 rgba(0,0,0,.2);}' +
      '.mm-fr.b{border-color:#fcd34d;}' +
      '.mm-k.ok .mm-fr{background:#dcfce7;border-color:#34d399;animation:mm-pop .5s ease;}' +
      '.mm-k.bad .mm-fr{background:#fee2e2;border-color:#f87171;animation:mm-shake .4s;}' +
      '.mm-k.miss .mm-fr{background:#f1f5f9;border-color:#94a3b8;color:#64748b;}' +
      '@keyframes mm-pop{0%,100%{transform:rotateY(180deg) scale(1)}50%{transform:rotateY(180deg) scale(1.12)}}' +
      '@keyframes mm-shake{0%,100%{transform:rotateY(180deg) translateX(0)}25%{transform:rotateY(180deg) translateX(-6px)}75%{transform:rotateY(180deg) translateX(6px)}}' +
      '@keyframes mm-fall{to{transform:translateY(105vh) rotate(360deg);opacity:.8}}' +
      '@keyframes mm-cd{0%{transform:scale(1.6);opacity:0}30%{opacity:1}100%{transform:scale(.9);opacity:.9}}' +
      '@keyframes mm-up{0%{transform:scale(.9);opacity:0}100%{transform:scale(1);opacity:1}}';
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
    el.querySelectorAll('button').forEach(function (b, i) { if (!b.id) b.id = 'gq-opt-ts' + i; });
  }

  function rDaftar() {
    var cur = V.dek ? dekById(V.dek) : null; if (!cur) V.dek = null;
    var ind = cur ? indukDari(cur) : null;
    var sub = anak(cur).map(function (d) {
      return '<div class="mm-card" onclick="Memori.bukaDek(\'' + d.id + '\')" style="display:flex;align-items:center;gap:10px;cursor:pointer;"><div style="font-size:24px;">📂</div>' +
        '<div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:15px;word-break:break-word;">' + esc(pendek(d)) + '</div><div style="font-size:11px;color:#94a3b8;margin-top:2px;">' + (pohon(d).length - 1) + ' subdek • ' + gameDalam(d).length + ' game</div></div>' +
        '<button type="button" class="mm-ib" style="background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;" onclick="event.stopPropagation();Memori.menuDek(\'' + d.id + '\')">⋮</button></div>';
    }).join('');
    var gl = gameDi(cur ? cur.id : '').map(function (g) {
            return '<div class="mm-card"><div style="font-weight:900;font-size:15px;word-break:break-word;">🃏 ' + esc(g.judul) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;margin:4px 0 10px;">' + atur(g).n + ' pasang • ' + atur(g).ronde + ' ronde • ' + (atur(g).w ? atur(g).w + ' dtk' : 'waktu otomatis') + (g.bestSkor ? ' • 🏆 ' + g.bestSkor : '') + '</div>' +
        '<div style="display:flex;gap:6px;"><button type="button" class="mm-ib" style="flex:1;background:#4f46e5;color:#fff;" onclick="Memori.siap(\'' + g.id + '\')">▶ Main</button>' +
        '<button type="button" class="mm-ib" style="background:#f1f5f9;" onclick="Memori.edit(\'' + g.id + '\')">✏️</button>' +
        '<button type="button" class="mm-ib" style="background:#f1f5f9;" onclick="Memori.pindahGame(\'' + g.id + '\')">📂</button>' +
        '<button type="button" class="mm-ib" style="background:#f1f5f9;" onclick="Memori.ekspor(\'' + g.id + '\')">📤</button>' +
        '<button type="button" class="mm-ib" style="background:#fee2e2;color:#b91c1c;" onclick="Memori.hapus(\'' + g.id + '\')">🗑️</button></div></div>';
    }).join('');
    return (cur ? back('Memori.bukaDek(\'' + (ind ? ind.id : '') + '\')', '← ' + (ind ? esc(pendek(ind)) : 'Semua Dek')) : back('bukaGames()', '← Games')) +
      kepala(cur ? '📂' : '🃏', cur ? esc(pendek(cur)) : 'Memory', cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Dek, subdek, dan game memory') +
      '<div style="display:flex;gap:8px;"><button type="button" class="mm-big" style="flex:1;background:linear-gradient(135deg,#0d9488,#047857);color:#fff;font-size:14px;" onclick="Memori.edit()">➕ Game Baru</button>' +
      '<button type="button" class="mm-big" style="flex:1;background:linear-gradient(135deg,#d97706,#b45309);color:#fff;font-size:14px;" onclick="Memori.dekBaru()">📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</button></div>' +
      '<div style="display:flex;gap:8px;"><button type="button" class="mm-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Memori.impor()">📥 Impor</button>' +
      '<button type="button" class="mm-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="RiwayatGame.buka(\'mm\')">📜 Riwayat</button>' +
      (!cur && (games.length > 1 || deks.length) ? '<button type="button" class="mm-big" style="flex:1;background:rgba(255,255,255,.18);color:#fff;font-size:13px;" onclick="Memori.ekspor()">📤 Ekspor Semua</button>' : '') + '</div>' +
      sub + gl + (sub || gl ? '' : '<div style="background:rgba(255,255,255,.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;line-height:1.5;">' + (cur ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan <b>➕ Game Baru</b> atau <b>📁 ' + (cur ? 'Subdek' : 'Dek') + ' Baru</b>.</div>');
  }



  function rEdit() {
    var g = V.g, num = function (id, lbl, v, mn, mx, ph) { return '<label class="mm-lbl">' + lbl + '</label><input id="mm-' + id + '" type="number" min="' + mn + '" max="' + mx + '" class="mm-in" value="' + esc(v) + '" placeholder="' + ph + '" oninput="Memori.info()">'; };
    return back('Memori.ke(\'daftar\')', '← Batal') + kepala('✏️', g.id ? 'Edit Memory' : 'Memory Baru', 'Atur pasangan kartu, ronde, dan waktu') +
      '<div class="mm-card"><label class="mm-lbl" style="margin-top:0;">Judul Game</label><input id="mm-judul" class="mm-in" maxlength="60" value="' + esc(g.judul) + '" placeholder="Contoh: Memory Hewan dan Makanannya"></div>' +
      '<div class="mm-card"><b style="font-size:13px;">⚙️ Pengaturan Permainan</b>' +
      num('isi', 'Pasangan kartu per ronde (2-10)', g.isi, 2, 10, 'Kosongkan = 6') +
      num('ronde', 'Jumlah ronde', g.ronde, 1, 20, 'Kosongkan = otomatis (semua pasangan terpakai)') +
      '<div style="font-size:11px;color:#64748b;margin-top:4px;">Kalau pasangan kurang dari kebutuhan ronde, pasangan akan diulang (diacak lagi).</div>' +
      num('waktu', 'Waktu tiap ronde (detik)', g.waktu, 5, 600, 'Kosongkan = otomatis (10 detik per pasangan)') + '</div>' +
      '<div class="mm-card"><b style="font-size:13px;">🖼️ Gambar Soal</b>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;">Beri nama singkat lalu pilih foto. Tulis <b>@nama</b> di isi kartu agar gambarnya tampil di kartu.</div>' +
      '<div style="display:flex;gap:8px;align-items:stretch;"><input id="mm-img-nama" class="mm-in" style="flex:1;min-width:0;" maxlength="30" placeholder="nama, contoh: kucing">' +
      '<label class="mm-ib" style="display:flex;align-items:center;justify-content:center;padding:0 12px;background:#e0e7ff;color:#312e81;cursor:pointer;font-size:13px;">🖼️ Foto<input type="file" accept="image/*" style="display:none;" onchange="Memori.unggahGambar(this)"></label></div>' +
      '<button type="button" class="mm-big" style="background:#e0e7ff;color:#3730a3;margin:8px 0 0;min-height:44px;font-size:13px;" onclick="Memori.dariBank()">🗂️ Pilih dari Bank Gambar</button>' +
      '<div id="mm-gambar" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;"></div></div>' +
      '<div class="mm-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b style="font-size:13px;">Daftar Pasangan</b>' +
      '<button type="button" onclick="Memori.prompt()" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button></div>' +
      '<div style="font-size:11px;color:#64748b;margin:6px 0;line-height:1.5;">Format satu pasangan per baris:<br><b>Isi kartu A | Isi kartu B</b><br>Minimal 2 pasangan. Boleh juga ditulis <b>A = B</b>. Baris yang diawali # diabaikan.</div>' +
      '<textarea id="mm-pg" class="mm-in" rows="9" oninput="Memori.info()" placeholder="Kucing | Cat&#10;Anjing | Dog&#10;2 x 5 | 10">' + esc(g.pg) + '</textarea>' +
      '<div id="mm-info" style="font-size:12px;font-weight:800;margin-top:8px;"></div></div>' +
      '<button type="button" class="mm-big" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;" onclick="Memori.simpan()">💾 SIMPAN GAME</button>';
  }
  function rSiap() {
    var g = cari(V.id); if (!g) { V.v = 'daftar'; return rDaftar(); }
    var a = atur(g), kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:10px 2px;text-align:center;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:15px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    return back('Memori.ke(\'daftar\')', '← Daftar Game') + kepala('🃏', esc(g.judul), a.n + ' pasangan kartu') +
      '<div class="mm-card"><div style="display:flex;gap:6px;">' + kotak('Ronde', a.ronde) + kotak('Kartu/ronde', a.isi * 2) + kotak('Waktu/ronde', (a.w || a.isi * 10) + ' dtk') + '</div>' +
      (g.bestSkor ? '<div style="font-size:12.5px;color:#64748b;margin-top:10px;">🏆 Rekor skor: <b>' + g.bestSkor + '</b></div>' : '') + '</div>' +
      '<div class="mm-card" style="font-size:12.5px;line-height:1.6;"><b>Cara main</b><br>1. Semua kartu dibuka sebentar. Hafalkan posisinya!<br>2. Ketuk dua kartu untuk mencari pasangan yang cocok (kartu A dengan kartu B).<br>3. Pasangan beruntun menambah <b>kombo</b> dan skor. Salah membuka mengulang kombo.<br>4. Cocokkan semua kartu sebelum waktu habis. Sisa waktu jadi bonus.</div>' +
      '<button type="button" class="mm-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:17px;min-height:56px;" onclick="Memori.main()">▶ MULAI</button>';
  }

  /* ---------- permainan ---------- */
  function stop() { if (S) { if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; } S.timers.forEach(clearTimeout); S.timers = []; S.st = 'selesai'; } }
  function tutupMain() { stop(); var o = $('gq-mm-play'); if (o) o.remove(); S = null; }
  function later(s, f, ms) { s.timers.push(setTimeout(function () { if (S === s) f(); }, ms)); }
  function main() {
    var g = cari(V.id); if (!g) return;
    var list = parseMM(g.pg).ok;
    if (list.length < 2) { alert('Game ini belum punya minimal 2 pasangan valid. Tambahkan lewat tombol Edit.'); return; }
    tutupMain();
    var a = atur(g), bag = [], rounds = [];
    for (var r = 0; r < a.ronde; r++) { var rd = []; while (rd.length < a.isi) { if (!bag.length) bag = acak(list); var q = bag.pop(); if (rd.indexOf(q) < 0) rd.push(q); } rounds.push(rd); }
    var s = S = { g: g, rounds: rounds, r: 0, w: a.w, w0: 1, sisa: 0, st: 'hitung', cards: [], open: [], lock: true, done: 0, benar: 0, salah: 0, skor: 0, combo: 0, maxc: 0, tuntas: 0, raf: 0, timers: [], last: 0, peta: petaGambar(g), tt: -1 };
    var o = document.createElement('div'); o.id = 'gq-mm-play'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;z-index:99970;background:linear-gradient(180deg,#0f172a,#312e81);display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:border-box;';
    o.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 6px;color:#fff;font-size:12.5px;font-weight:800;">' +
      '<button type="button" id="gq-opt-mm-x" data-hening="1" onclick="Memori.keluarMain()" style="width:44px;height:44px;flex:0 0 auto;border:none;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '<div style="flex:1;text-align:center;">🃏 <b id="mm-r" style="font-size:16px;">1</b>/' + rounds.length + '</div>' +
      '<div style="flex:1;text-align:center;">✅ <b id="mm-b" style="font-size:16px;">0</b>/' + a.isi + '</div>' +
      '<div style="flex:1;text-align:center;">⭐ <b id="mm-s" style="font-size:16px;">0</b></div></div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin:0 12px 6px;color:#fff;"><div style="font-size:16px;">⏱️</div><div style="flex:1;height:12px;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden;"><div id="mm-tf" style="height:100%;width:100%;background:#34d399;transform-origin:left center;will-change:transform;"></div></div><b id="mm-tt" style="min-width:34px;text-align:right;font-size:15px;">0</b></div>' +
      '<div id="mm-fb" style="margin:0 12px 4px;min-height:22px;text-align:center;font-size:13.5px;font-weight:800;color:#cbd5e1;line-height:1.4;"></div>' +
      '<div style="flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:center;"><div id="mm-grid" class="mm-grid"></div></div>' +
      '<div style="padding:0 10px 10px;"><button type="button" id="gq-opt-mm-go" data-hening="1" style="display:none;width:100%;min-height:58px;border:none;border-radius:18px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-size:19px;font-weight:900;cursor:pointer;">Lanjut ▶</button></div>';
    document.body.appendChild(o);
    $('mm-grid').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b && S === s) balik(s, +b.getAttribute('data-i')); });
    $('gq-opt-mm-go').addEventListener('click', function () { if (S === s && s.st === 'jeda') lanjut(s, s.r); });
    bunyi('mulai'); hitung(s, 3);
    s.raf = requestAnimationFrame(function (ts) { tick(s, ts); });
  }

  function hitung(s, n) {
    if (S !== s) return;
    var o = $('gq-mm-play'), c = $('mm-cd');
    if (c) c.remove();
    if (n === 0) { soal(s); return; }
    c = document.createElement('div'); c.id = 'mm-cd';
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:900;color:#fff;z-index:4;pointer-events:none;animation:mm-cd .9s ease;';
    c.textContent = n; o.appendChild(c); bunyi('tik');
    s.timers.push(setTimeout(function () { hitung(s, n - 1); }, 900));
  }
  function hud(s) { $('mm-r').textContent = s.r + 1; $('mm-b').textContent = s.done; $('mm-s').textContent = s.skor; }
  function fs(t) { var n = clean(t).length; return n > 40 ? 11 : n > 22 ? 13 : n > 10 ? 15 : 18; }
  function soal(s) {
    if (S !== s) return;
    var rd = s.rounds[s.r], cs = [];
    rd.forEach(function (p, k) { cs.push({ k: k, t: p.a, x: 'a' }, { k: k, t: p.b, x: 'b' }); });
    s.cards = acak(cs); s.open = []; s.done = 0; s.lock = true; s.w0 = s.w || rd.length * 10; s.sisa = s.w0; s.tt = -1; s.st = 'lihat';
    var G = $('mm-grid'); G.style.gridTemplateColumns = 'repeat(' + (cs.length <= 12 ? 3 : 4) + ',1fr)';
    G.innerHTML = s.cards.map(function (c, i) {
      return '<button type="button" id="gq-opt-mm-c' + i + '" class="mm-k up" data-i="' + i + '"><div class="mm-t"><div class="mm-f mm-bk">❓</div><div class="mm-f mm-fr ' + c.x + '" style="font-size:' + fs(c.t) + 'px;">' + rich(c.t, s.peta, 60) + '</div></div></button>';
    }).join('');
    $('gq-opt-mm-go').style.display = 'none'; $('mm-fb').innerHTML = '👀 Hafalkan posisi kartunya!'; hud(s); waktuUI(s);
    later(s, function () {
      s.cards.forEach(function (c, i) { var e = $('gq-opt-mm-c' + i); if (e) e.classList.remove('up'); });
      s.st = 'main'; s.lock = false; $('mm-fb').innerHTML = 'Ketuk dua kartu untuk mencari pasangan';
    }, Math.min(4500, 1200 + rd.length * 350));
  }
  function balik(s, i) {
    if (s.st !== 'main' || s.lock) return;
    var e2 = $('gq-opt-mm-c' + i); if (!e2 || e2.classList.contains('up') || e2.classList.contains('ok')) return;
    e2.classList.add('up'); s.open.push(i); bunyi('flip');
    if (s.open.length < 2) return;
    var i1 = s.open[0], e1 = $('gq-opt-mm-c' + i1), cocok = s.cards[i1].k === s.cards[i].k;
    s.lock = true; s.open = [];
    if (cocok) later(s, function () {
      if (s.st !== 'main') return;
      s.combo++; s.maxc = Math.max(s.maxc, s.combo); s.done++;
      var pts = 100 + (s.combo - 1) * 25; s.skor += pts; s.benar++; bunyi('benar');
      e1.classList.add('ok'); e2.classList.add('ok');
      $('mm-fb').innerHTML = '<span style="color:#86efac;">✅ Cocok! +' + pts + (s.combo > 1 ? ' • 🔥 Kombo x' + s.combo : '') + '</span>';
      hud(s); s.lock = false;
      if (s.done === s.rounds[s.r].length) selesaiRonde(s);
    }, 350);
    else {
      later(s, function () { if (s.st !== 'main') return; s.combo = 0; s.salah++; e1.classList.add('bad'); e2.classList.add('bad'); bunyi('salah'); $('mm-fb').innerHTML = '<span style="color:#fca5a5;">❌ Belum cocok. Ingat posisinya!</span>'; }, 300);
      later(s, function () { if (s.st !== 'main') return; e1.classList.remove('up', 'bad'); e2.classList.remove('up', 'bad'); s.lock = false; }, 1050);
    }
  }
  function tombolLanjut(s) { var b = $('gq-opt-mm-go'); b.style.display = 'block'; b.textContent = s.r + 1 >= s.rounds.length ? 'Selesai 🏁' : 'Lanjut ▶'; }
  function selesaiRonde(s) {
    s.st = 'jeda'; s.tuntas++;
    var bonus = Math.ceil(s.sisa) * 3, idx = s.r; s.skor += bonus; bunyi('menang'); burst();
    $('mm-fb').innerHTML = '<span style="color:#86efac;">🎉 Ronde selesai! Bonus waktu +' + bonus + '</span>';
    tombolLanjut(s); hud(s);
    later(s, function () { lanjut(s, idx); }, 2200);
  }
  function habis(s) {
    s.st = 'jeda'; s.combo = 0; bunyi('salah');
    s.cards.forEach(function (c, i) { var e = $('gq-opt-mm-c' + i); if (e && !e.classList.contains('ok')) e.classList.add('up', 'miss'); });
    $('mm-fb').innerHTML = '<span style="color:#fca5a5;">⏰ Waktu habis! Kartu yang belum cocok ditampilkan.</span>';
    tombolLanjut(s);
  }
  function lanjut(s, idx) {
    if (S !== s || s.st !== 'jeda' || s.r !== idx) return;
    if (s.r + 1 >= s.rounds.length) akhir(s); else { s.r++; soal(s); }
  }
  function burst() {
    var o = $('gq-mm-play'); if (!o) return;
    var d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3;';
    for (var i = 0; i < 16; i++) d.innerHTML += '<span style="position:absolute;left:' + Math.round(Math.random() * 95) + '%;top:-24px;font-size:' + Math.round(18 + Math.random() * 16) + 'px;animation:mm-fall ' + (1.2 + Math.random()).toFixed(2) + 's ease-in ' + (Math.random() * 0.4).toFixed(2) + 's forwards;">' + ['✨', '⭐', '🎉', '🌟'][i % 4] + '</span>';
    o.appendChild(d); setTimeout(function () { d.remove(); }, 2800);
  }
  function tick(s, ts) {
    s.raf = 0;
    if (S !== s || s.st === 'selesai') return;
    var dt = s.last ? Math.min(0.05, (ts - s.last) / 1000) : 0; s.last = ts;
    if (s.st === 'main') { s.sisa -= dt; if (s.sisa <= 0) { s.sisa = 0; waktuUI(s); habis(s); } else waktuUI(s); }
    if (S === s && s.st !== 'selesai') s.raf = requestAnimationFrame(function (t2) { tick(s, t2); });
  }
  function waktuUI(s) {
    var fr = s.sisa / s.w0, f = $('mm-tf'), t = $('mm-tt'); if (!f) return;
    f.style.transform = 'scaleX(' + fr.toFixed(4) + ')'; f.style.background = fr > 0.5 ? '#34d399' : fr > 0.25 ? '#fb923c' : '#f43f5e';
    var n = Math.ceil(s.sisa);
    if (n !== s.tt) { s.tt = n; t.textContent = n; t.style.color = n <= 5 ? '#fca5a5' : '#fff'; if (n <= 5 && n > 0 && s.st === 'main') bunyi('tik'); }
  }
  function akhir(s) {
    if (S !== s) return;
    s.st = 'selesai'; if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    var g = s.g, R = s.rounds.length, pr = s.tuntas / R;
    var rekor = s.skor > (g.bestSkor || 0); if (rekor) g.bestSkor = s.skor;
    simpan(); if (pr >= 0.6) bunyi('menang');
    if (window.RiwayatGame) RiwayatGame.catat({ ref: s, g: 'mm', j: g.judul, s: s.skor, b: s.benar, x: s.salah, m: pr >= 0.6 });
    var o = $('gq-mm-play'); if (!o) return;
    var kotak = function (j, v) { return '<div style="flex:1;background:#eef2ff;border-radius:12px;padding:8px 2px;"><div style="font-size:11px;color:#6366f1;font-weight:800;">' + j + '</div><div style="font-size:17px;font-weight:900;color:#312e81;">' + v + '</div></div>'; };
    var p = document.createElement('div');
    p.style.cssText = 'position:absolute;inset:0;background:rgba(15,23,42,.9);z-index:5;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    p.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:20px;box-sizing:border-box;text-align:center;animation:mm-up .28s ease;">' +
      '<div style="font-size:12px;font-weight:900;color:#94a3b8;letter-spacing:2px;">SELESAI</div>' +
      '<div style="font-size:23px;font-weight:900;margin:4px 0 6px;">' + (s.tuntas === R && !s.salah ? '🏆 Sempurna!' : pr >= 0.6 ? '🎉 Bagus!' : '💪 Terus Berlatih!') + '</div>' +
      '<div style="display:flex;gap:8px;margin:12px 0 8px;">' + kotak('Skor', s.skor) + kotak('Rekor', g.bestSkor || 0) + kotak('Ronde', s.tuntas + '/' + R) + '</div>' +
      '<div style="display:flex;gap:8px;margin:0 0 8px;">' + kotak('Cocok', s.benar) + kotak('Salah buka', s.salah) + kotak('Kombo maks', 'x' + s.maxc) + '</div>' +
      (rekor && s.skor > 0 ? '<div style="font-size:13px;font-weight:900;color:#d97706;margin:4px 0 12px;">🎉 Rekor baru!</div>' : '<div style="height:6px;"></div>') +
      '<button type="button" id="gq-opt-mm-lagi" class="mm-big" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;" onclick="Memori.main()">🔄 MAIN LAGI</button>' +
      '<button type="button" id="gq-opt-mm-ganti" class="mm-big" style="background:#e0e7ff;color:#3730a3;" onclick="Memori.keluarMain()">📋 Ringkasan Game</button>' +
      '<button type="button" id="gq-opt-mm-keluar" class="mm-big" style="background:#f1f5f9;color:#475569;margin:0;" onclick="Memori.keluarMain(true)">← Daftar Game</button></div>';
    o.appendChild(p);
  }

  /* ---------- editor ---------- */
  function info() {
    var e = $('mm-info'); if (!e) return;
    var teks = $('mm-pg').value, P = parseMM(teks), n = P.ok.length, peta = petaGambar(V.g);
    var a = atur({ pg: teks, isi: $('mm-isi').value, ronde: $('mm-ronde').value, waktu: $('mm-waktu').value });
    var hilang = namaGambar(teks).filter(function (x) { return !peta[x]; });
    var h = '<div style="color:' + (n >= 2 ? '#059669' : '#dc2626') + ';">Pasangan valid: ' + n + (n >= 2 ? ' ✅' : ' (minimal 2)') + '</div>';
    if (n >= 2) h += '<div style="color:#475569;margin-top:3px;">' + a.ronde + ' ronde × ' + a.isi + ' pasangan • Waktu: ' + (a.w ? a.w + ' dtk/ronde' : 'otomatis') + '</div>';
    if (P.rusak) h += '<div style="color:#b45309;margin-top:3px;">⚠ ' + P.rusak + ' baris belum valid (butuh Kartu A | Kartu B) dan akan diabaikan.</div>';
    if (hilang.length) h += '<div style="color:#b45309;margin-top:3px;word-break:break-word;">⚠ Gambar belum ada: ' + hilang.map(function (x) { return '@' + esc(x); }).join(', ') + '</div>';
    e.innerHTML = h;
  }

  function daftarGambar() {
    var el = $('mm-gambar'); if (!el) return;
    var peta = petaGambar(V.g), nama = Object.keys(V.baru);
    namaGambar($('mm-pg').value).forEach(function (x) { if (peta[x] && nama.indexOf(x) < 0) nama.push(x); });
    el.innerHTML = nama.filter(function (x) { return peta[x]; }).map(function (x) {
      return '<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;width:90px;">' +
        '<img src="' + peta[x] + '" style="width:76px;height:55px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">' +
        '<div style="font-size:11px;font-weight:700;color:#312e81;word-break:break-all;">@' + esc(x) + '</div>' +
        '<button type="button" onclick="Memori.sisip(\'' + x + '\')" style="margin-top:4px;background:#e0e7ff;color:#3730a3;border:none;border-radius:6px;padding:4px 8px;font-size:10px;font-weight:800;cursor:pointer;">Sisipkan</button></div>';
    }).join('');
  }
  function catatGambar(nama, data) {
    try { if (window.Bank && window.Bank.simpanGambarOtomatis) window.Bank.simpanGambarOtomatis(nama, data, 'Memory'); } catch (e) {}
    if (bankPeta()[nama] === data) delete V.g.gambar[nama]; else V.g.gambar[nama] = data;
    V.baru[nama] = true;
  }
  function unggahGambar(input) {
    var ni = $('mm-img-nama'), nama = ni ? ni.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '';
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
    var e = $('mm-pg'); if (!e) return;
    var a = typeof e.selectionStart === 'number' ? e.selectionStart : e.value.length, b = typeof e.selectionEnd === 'number' ? e.selectionEnd : a;
    var pre = e.value.slice(0, a), tag = (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + nama + ' ';
    e.value = pre + tag + e.value.slice(b);
    var pos = pre.length + tag.length; try { e.focus(); e.setSelectionRange(pos, pos); } catch (x) {}
    info(); daftarGambar();
  }
  function simpanEdit() {
    var pg = $('mm-pg').value, P = parseMM(pg), n = P.ok.length;
    if (n < 2) { alert('Minimal 2 pasangan valid. Contoh: Kucing | Cat'); return; }
    if (P.rusak && !confirm(P.rusak + ' baris belum valid dan akan diabaikan. Tetap simpan?')) return;
    var num = function (id, mn, mx) { var v = parseInt($('mm-' + id).value, 10); return isNaN(v) || v < mn ? 0 : Math.min(mx, v); };
    var isi = num('isi', 2, 10), ronde = num('ronde', 1, 20), waktu = num('waktu', 5, 600);
    var g = V.g.id ? cari(V.g.id) : null;
    if (!g) { g = { id: idBaru('ku'), bestSkor: 0, dek: V.dek || '' }; games.push(g); }
    else if (g.pg !== pg || g.isi !== isi || g.ronde !== ronde || g.waktu !== waktu) g.bestSkor = 0;
    g.judul = $('mm-judul').value.trim().slice(0, 60) || 'Memory ' + games.length;
    g.pg = pg; g.isi = isi; g.ronde = ronde; g.waktu = waktu;
    var own = {}; namaGambar(pg).forEach(function (nm) { if (V.g.gambar[nm]) own[nm] = V.g.gambar[nm]; });
    g.gambar = own;
    simpan(); bunyi('benar'); V.v = 'daftar'; render();
  }

  /* ---------- dialog, ekspor, impor ---------- */

  function salin(teks, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(teks).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', teks); }); } catch (e) { prompt('Salin teks ini:', teks); }
  }
  function dlg(html) {
    var o = $('gq-mm-dlg'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gq-mm-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:99990;display:flex;align-items:flex-end;justify-content:center;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:16px 16px 22px;box-sizing:border-box;">' + html + '<button type="button" class="mm-big" style="background:#f1f5f9;color:#475569;margin:8px 0 0;" data-k="x">Tutup</button></div>';
    o.onclick = function (e) { if (e.target === o || e.target.getAttribute('data-k') === 'x') o.remove(); };
    document.body.appendChild(o); return o;
  }
  function paket(dl, gl, pre) {
    var potong = function (n) { return pre && n.indexOf(pre) === 0 ? n.slice(pre.length) : n; };
    return { tipe: TIPE, dek: dl.map(function (d) { return potong(d.nama); }), games: gl.map(function (g) { var d = dekById(g.dek); return satu(g, d ? potong(d.nama) : ''); }) };
  }
  function satu(g, dekNama) {
    var peta = petaGambar(g), gb = {};
    namaGambar(g.pg).forEach(function (nm) { if (peta[nm]) gb[nm] = peta[nm]; });
    return { judul: g.judul, pg: g.pg || '', isi: parseInt(g.isi, 10) || 0, ronde: parseInt(g.ronde, 10) || 0, waktu: atur(g).w, gambar: gb, dek: dekNama || '' };
  }

  function dialogEkspor(judul, nama, data) {
    var json = JSON.stringify(data);
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📤 Ekspor</div>' +
      '<div style="text-align:center;font-size:12.5px;color:#475569;margin-bottom:10px;word-break:break-word;">' + esc(judul) + '<br>' + data.games.length + ' game • ' + data.dek.length + ' dek • ±' + Math.max(1, Math.round(json.length / 1024)) + ' KB</div>' +
      '<button type="button" class="mm-big" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;" data-k="f">💾 Unduh File (.json)</button>' +
      '<button type="button" class="mm-big" style="background:#e0e7ff;color:#3730a3;" data-k="c">📋 Salin Kode Teks (SMM-...)</button>');
    o.querySelector('[data-k=f]').onclick = function () {
      var fn = 'MEMORI_' + (nama.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'game') + '.json';
      if (typeof simpanFileHP === 'function' && simpanFileHP(fn, json)) { o.remove(); return; }
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); o.remove(); }
      catch (e) { alert('File tidak bisa disimpan. Coba pakai Salin Kode Teks.'); }
    };
    o.querySelector('[data-k=c]').onclick = function () { salin('SMM-' + btoa(unescape(encodeURIComponent(json))), '✅ Kode disalin.'); o.remove(); };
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
    var g = { id: idBaru('ku'), dek: '', judul: x.judul.trim().slice(0, 60) || 'Memory', pg: typeof x.pg === 'string' ? x.pg.slice(0, 60000) : '', isi: Math.max(0, Math.min(10, parseInt(x.isi, 10) || 0)), ronde: Math.max(0, Math.min(20, parseInt(x.ronde, 10) || 0)), waktu: Math.max(0, Math.min(600, parseInt(x.waktu, 10) || 0)), bestSkor: 0, gambar: {} };
    if (parseMM(g.pg).ok.length < 2) return null;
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
      if (teks.indexOf('SMM-') === 0) teks = decodeURIComponent(escape(atob(teks.slice(4).replace(/\s+/g, ''))));
      var o = JSON.parse(teks), n = 0, cur = V.dek ? dekById(V.dek) : null, pre = cur ? cur.nama + '::' : '';
      if (!o || o.tipe !== TIPE || !Array.isArray(o.games)) throw 0;
      (o.dek || []).forEach(function (x) { x = bersihPath(x); if (x) pastikanDek(pre + x); });
      o.games.forEach(function (x) {
        var g = bersih(x); if (!g) return;
        var p = bersihPath(x.dek), d = p ? pastikanDek(pre + p) : cur;
        g.dek = d ? d.id : ''; games.push(g); n++;
      });
      if (!n && !(o.dek || []).length) throw 0;
      simpan(); var d2 = $('gq-mm-dlg'); if (d2) d2.remove(); V.v = 'daftar'; render(); bunyi('benar'); alert('✅ Impor berhasil: ' + n + ' game.');
    } catch (e) { alert('Data tidak valid. Pastikan kode lengkap atau file berasal dari ekspor Memory.'); }
  }
  function impor() {
    var cur = V.dek ? dekById(V.dek) : null;
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:4px;">📥 Impor</div>' +
      '<div style="text-align:center;font-size:12px;color:#475569;margin-bottom:10px;">Akan masuk ke: <b>' + (cur ? esc(cur.nama.replace(/::/g, ' › ')) : 'Utama') + '</b></div>' +
      '<textarea id="mm-kode" class="mm-in" rows="3" placeholder="Tempel kode SMM-... di sini"></textarea>' +
      '<button type="button" class="mm-big" style="background:#4f46e5;color:#fff;margin-top:8px;" data-k="k">✅ Impor dari Kode</button>' +
      '<label class="mm-big" style="display:flex;align-items:center;justify-content:center;background:#0d9488;color:#fff;cursor:pointer;">📁 Pilih File (.json)<input type="file" accept=".json,application/json,text/plain" style="display:none;" data-k="p"></label>');
    o.querySelector('[data-k=k]').onclick = function () { proses($('mm-kode').value); };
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
      '<input id="mm-nama" class="mm-in" maxlength="40" value="' + esc(awal) + '" placeholder="Nama (contoh: IPAS Bab 1)">' +
      '<button type="button" class="mm-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Simpan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var n = bersihNama($('mm-nama').value); if (!n) { alert('Nama tidak boleh kosong.'); return; } o.remove(); ok(n); };
  }
  function dialogPilihDek(judul, tanpa, pilihId, ok) {
    var o = dlg('<div style="font-size:17px;font-weight:900;color:#312e81;text-align:center;margin-bottom:10px;">' + judul + '</div>' +
      '<select id="mm-tujuan" class="mm-in">' + opsiDek(tanpa, pilihId) + '</select>' +
      '<button type="button" class="mm-big" style="background:#4f46e5;color:#fff;margin-top:10px;" data-k="ok">✅ Pindahkan</button>');
    o.querySelector('[data-k=ok]').onclick = function () { var v = $('mm-tujuan').value; o.remove(); ok(v); };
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
    var tb = function (k, t, gaya) { return '<button type="button" class="mm-big" style="' + (gaya || 'background:#e0e7ff;color:#3730a3;') + '" data-k="' + k + '">' + t + '</button>'; };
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
  window.Memori = {
    buka: function () { migrasi(); tutupMain(); V.dek = null; V.v = 'daftar'; tampil(); render(); },
    ke: function (v) { tutupMain(); V.v = v; render(); window.scrollTo(0, 0); },
    bukaDek: function (id) { tutupMain(); V.dek = id || null; V.v = 'daftar'; render(); window.scrollTo(0, 0); },
    siap: function (id) { tutupMain(); V.id = id; V.v = 'siap'; render(); window.scrollTo(0, 0); },
    main: main,
    keluarMain: function (daftar) { tutupMain(); V.v = daftar === true ? 'daftar' : 'siap'; render(); window.scrollTo(0, 0); },
    edit: function (id) {
      tutupMain();
      var g = id && cari(id);
      V.g = g ? { id: g.id, judul: g.judul, pg: g.pg || '', isi: g.isi || '', ronde: g.ronde || '', waktu: g.waktu || '', gambar: salinObj(g.gambar) } : { id: '', judul: '', pg: '', isi: '', ronde: '', waktu: '', gambar: {} };
      V.baru = {}; V.v = 'edit'; render(); info(); daftarGambar(); window.scrollTo(0, 0);
    },
    simpan: simpanEdit, info: info,
    unggahGambar: unggahGambar, dariBank: dariBank, sisip: sisip,
    ekspor: ekspor, impor: impor, hapus: hapus, dekBaru: dekBaru, menuDek: menuDek, pindahGame: pindahGame,
    prompt: function () { if (window.PromptAI) PromptAI.buka('game_mm', 'Game Memory', PROMPT); else salin(PROMPT, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); }
  };
  /* berhenti bersih saat pemain pindah ke layar lain */
  var asliGames = window.bukaGames;
  window.bukaGames = function () { tutupMain(); if (asliGames) return asliGames.apply(this, arguments); };
  var asliLatihan = window.bukaPilihanLatihan;
  window.bukaPilihanLatihan = function () { tutupMain(); if (asliLatihan) return asliLatihan.apply(this, arguments); };

  muat(); pasangCss(); buatLayar();
})();

/* ===== PEMISAH SOAL AI : untuk semua game (tombol muncul di atas kotak soal tiap game) ===== */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* id kotak soal : [jenis, nama game] */
  var T = { 'rc-soal': ['pg', 'Random Card'], 'sp-pg': ['pg', 'Roda Nomor · Pilihan Ganda'], 'sp-pgk': ['pgk', 'Roda Nomor · PG Kompleks'], 'sp-bs': ['bs', 'Roda Nomor · Benar/Salah'], 'tl-pg': ['pg', 'Piano Kuis'], 'tk-pg': ['pg', 'Tembak Kuis'], 'ts-pg': ['bs', 'Tembak Salah'], 'sn-pg': ['sn', 'Susun Kalimat'], 'mm-pg': ['mm', 'Memory'] };
  var FMT = 'Format wajib per soal (satu baris kosong antar soal, tanpa tabel):\n';
  var PROMPT = {
    mm: 'Buatkan 10 pasangan kartu memory untuk siswa SD tentang [TOPIK]. ' + FMT + '1. Isi kartu A\nPasangan: Isi kartu B',
    pg: 'Buatkan 10 soal pilihan ganda SD tentang [TOPIK]. ' + FMT + '1. Pertanyaan\nA. Pilihan 1\nB. Pilihan 2\nC. Pilihan 3\nD. Pilihan 4\nJawaban: B',
    pgk: 'Buatkan 10 soal pilihan ganda kompleks SD tentang [TOPIK]. Tiap soal punya tepat 2 jawaban benar. ' + FMT + '1. Pertanyaan\nA. Pilihan 1\nB. Pilihan 2\nC. Pilihan 3\nD. Pilihan 4\nJawaban: A, C',
    bs: 'Buatkan 10 pernyataan benar atau salah untuk siswa SD tentang [TOPIK]. Campur pernyataan benar dan salah. ' + FMT + '1. Pernyataan\nJawaban: Benar',
    sn: 'Buatkan 10 kalimat sederhana untuk siswa SD dalam bahasa Indonesia beserta terjemahan bahasa Inggrisnya tentang [TOPIK]. ' + FMT + '1. Kalimat Indonesia\nTerjemahan: English sentence\nPengecoh: 2-3 kata pengecoh bahasa Inggris, pisahkan koma\nPengecoh Balik: 2-3 kata pengecoh bahasa Indonesia, pisahkan koma'
  };
  var H = [], tid = '';

  function salin(t, pesan) {
    if (typeof salinTeksHP === 'function' && salinTeksHP(t)) { alert(pesan); return; }
    try { navigator.clipboard.writeText(t).then(function () { alert(pesan); }, function () { prompt('Salin teks ini:', t); }); } catch (e) { prompt('Salin teks ini:', t); }
  }
  /* teks AI -> daftar soal siap masuk (format baris tiap game) */
  function baca(teks, jenis) {
    var ok = [], lewat = 0;
    String(teks || '').replace(/\r/g, '').trim().split(/\n(?=\d+[.)]\s+)/).forEach(function (blok) {
      var b = blok.split('\n').map(function (x) { return x.trim().replace(/\|/g, '/'); }).filter(Boolean);
      if (b.length < 2) return;
      var no = (b[0].match(/^\d+[.)]/) || ['•'])[0], q = b[0].replace(/^\d+[.)]\s*/, ''), op = [], k = '', tr = '', x1 = '', x2 = '', pa = '', m, s = null;
      for (var i = 1; i < b.length; i++) {
        if ((m = b[i].match(/^(?:Jawaban|Kunci|Answer)\s*[:\-]\s*(.+)$/i))) k = m[1].trim().toUpperCase();
        else if ((m = b[i].match(/^(?:Pasangan|Pair)\s*[:\-]\s*(.+)$/i))) pa = m[1].trim();
        else if ((m = b[i].match(/^(?:Terjemahan|Arti)\s*[:\-]\s*(.+)$/i))) tr = m[1].trim();
        else if ((m = b[i].match(/^Pengecoh Balik\s*[:\-]\s*(.*)$/i))) x2 = m[1].trim();
        else if ((m = b[i].match(/^Pengecoh\s*[:\-]\s*(.*)$/i))) x1 = m[1].trim();
        else if ((m = b[i].match(/^([A-Da-d])[.)]\s*(.+)$/))) op.push({ h: m[1].toUpperCase(), t: m[2].trim() });
      }
      if (jenis === 'mm') {
        if (q && pa) s = { baris: q + ' | ' + pa, kunci: pa };
      } else if (jenis === 'sn') {
        if (q && tr) { var f = [q, tr, x1, x2]; while (f.length > 2 && !f[f.length - 1]) f.pop(); s = { baris: f.join(' | '), kunci: tr }; }
      } else if (jenis === 'bs') {
        var v = /^(BENAR|B|TRUE)$/.test(k) ? 'B' : (/^(SALAH|S|FALSE)$/.test(k) ? 'S' : '');
        if (v) s = { baris: q + ' | ' + v, kunci: v === 'B' ? 'Benar' : 'Salah' };
      } else {
        var kk = k.replace(/[\s,&]/g, ''), hs = /^[A-D]{1,4}$/.test(kk) ? kk.split('') : (k.match(/\b[A-D]\b/g) || []);
        var bn = op.filter(function (o) { return hs.indexOf(o.h) >= 0; }), sl = op.filter(function (o) { return hs.indexOf(o.h) < 0; });
        var n = jenis === 'pg' ? 1 : 2, p = bn.slice(0, n).concat(sl.slice(0, 4 - n)), u = {};
        p.forEach(function (o) { u[o.t.toLowerCase()] = 1; });
        if (bn.length >= n && sl.length >= 4 - n && Object.keys(u).length === 4) s = { baris: q + ' | ' + p.map(function (o) { return o.t; }).join(' | '), kunci: bn.slice(0, n).map(function (o) { return o.h + '. ' + o.t; }).join(', ') };
      }
      if (s) { s.no = no; s.q = q; s.on = true; ok.push(s); } else lewat++;
    });
    return { ok: ok, lewat: lewat };
  }

  function pasang() {
    Object.keys(T).forEach(function (id) {
      var ta = $(id); if (!ta || $('pmg-' + id)) return;
      var d = document.createElement('div'); d.id = 'pmg-' + id; d.style.cssText = 'margin:6px 0;';
      d.innerHTML = '<button type="button" onclick="PemisahGame.buka(\'' + id + '\')" style="width:100%;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;border:none;border-radius:10px;padding:10px;font-size:12.5px;font-weight:800;cursor:pointer;">🪄 Pisahkan & Pilih Soal dari AI</button>';
      ta.parentNode.insertBefore(d, ta);
    });
  }
  var tmr = 0;
  function jadwal() { if (!tmr) tmr = setTimeout(function () { tmr = 0; pasang(); }, 150); }
  new MutationObserver(jadwal).observe(document.body, { childList: true, subtree: true });
  pasang();

  function daftar() {
    var n = H.filter(function (x) { return x.on; }).length;
    $('pmg-info').innerText = 'Ditemukan ' + H.length + ' soal (' + n + ' dipilih)';
    $('pmg-daftar').innerHTML = H.map(function (x, i) {
      return '<label style="display:flex;align-items:flex-start;gap:10px;background:' + (x.on ? '#eef2ff' : '#fff') + ';border:2px solid ' + (x.on ? '#6366f1' : '#cbd5e1') + ';border-radius:14px;padding:11px;margin-bottom:8px;cursor:pointer;">' +
        '<input type="checkbox" ' + (x.on ? 'checked' : '') + ' onchange="PemisahGame.centang(' + i + ',this.checked)" style="width:20px;height:20px;margin-top:2px;accent-color:#4f46e5;">' +
        '<div style="flex:1;font-size:12.5px;color:#1e293b;"><div style="font-weight:800;margin-bottom:3px;">' + esc(x.no) + ' ' + esc(x.q) + '</div><div style="font-size:11px;font-weight:700;color:#059669;">' + (T[tid][0] === 'sn' ? 'Terjemahan: ' : T[tid][0] === 'mm' ? 'Pasangan: ' : 'Kunci: ') + esc(x.kunci) + '</div></div></label>';
    }).join('');
  }
  function tutup() { var o = $('pmg-page'); if (o) o.remove(); }

  window.PemisahGame = {
    baca: baca,
    buka: function (id) {
      tutup(); H = []; tid = id;
      var o = document.createElement('div'); o.id = 'pmg-page'; o.className = 'gq-tampil-selalu';
      o.style.cssText = 'position:fixed;inset:0;background:#f8fafc;z-index:99997;display:flex;flex-direction:column;overflow:hidden;';
      o.innerHTML =
        '<div style="padding:14px 16px;background:linear-gradient(135deg,#312e81,#4338ca);color:#fff;display:flex;align-items:center;justify-content:space-between;"><div><div style="font-size:11px;opacity:.85;font-weight:700;">🪄 PEMISAH & PEMILIH SOAL AI</div><div style="font-size:15px;font-weight:900;">' + esc(T[id][1]) + '</div></div>' +
        '<button type="button" onclick="PemisahGame.tutup()" style="background:rgba(255,255,255,.2);color:#fff;border:none;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:800;cursor:pointer;">← Kembali</button></div>' +
        '<div style="padding:14px;overflow-y:auto;flex:1;"><div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:16px;padding:12px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><span style="font-size:12px;font-weight:800;color:#1e1b4b;">1. Tempel Hasil Soal dari AI:</span>' +
        '<button type="button" onclick="PemisahGame.prompt()" style="background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt</button></div>' +
        '<textarea id="pmg-teks" rows="6" placeholder="Tempel soal bernomor (1. 2. 3.) dari AI di sini..." style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:10px;font-size:13px;font-family:inherit;color:#1e293b;background:#fff;"></textarea>' +
        '<button type="button" onclick="PemisahGame.proses()" style="width:100%;margin-top:10px;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;border:none;border-radius:12px;padding:12px;font-size:13px;font-weight:800;cursor:pointer;">⚡ PISAHKAN SOAL PER NOMOR</button></div>' +
        '<div id="pmg-hasil" style="display:none;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span id="pmg-info" style="font-size:13px;font-weight:900;color:#1e1b4b;"></span>' +
        '<button type="button" onclick="PemisahGame.semua()" style="background:#e0e7ff;color:#312e81;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">☑️ Pilih / Batal Semua</button></div><div id="pmg-daftar"></div></div></div>' +
        '<div id="pmg-foot" style="display:none;padding:12px 16px;background:#fff;border-top:1px solid #e2e8f0;"><button type="button" onclick="PemisahGame.masuk()" style="width:100%;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:none;border-radius:12px;padding:13px;font-size:13px;font-weight:800;cursor:pointer;">✅ MASUKKAN SOAL TERPILIH KE GAME</button></div>';
      document.body.appendChild(o);
    },
    tutup: tutup,
    prompt: function () { var t = PROMPT[T[tid][0]]; if (window.PromptAI) PromptAI.buka('pisah_' + T[tid][0], 'Pemisah Soal AI · ' + T[tid][1], t); else salin(t, '✅ Prompt disalin. Ganti [TOPIK], lalu kirim ke ChatGPT / Gemini.'); },
    proses: function () {
      var r = baca($('pmg-teks').value, T[tid][0]);
      if (!r.ok.length) { alert('⚠️ Soal tidak terbaca. Pastikan nomor soal diawali angka titik (1. 2. 3.) dan format kunci sesuai Prompt AI.'); return; }
      H = r.ok; $('pmg-hasil').style.display = 'block'; $('pmg-foot').style.display = 'block'; daftar();
      if (r.lewat) alert('ℹ️ ' + r.lewat + ' soal dilewati karena formatnya tidak lengkap (pilihan kurang, kunci tidak ada, atau ada pilihan yang sama).');
    },
    centang: function (i, v) { H[i].on = v; daftar(); },
    semua: function () { var s = H.every(function (x) { return x.on; }); H.forEach(function (x) { x.on = !s; }); daftar(); },
    masuk: function () {
      var p = H.filter(function (x) { return x.on; }), ta = $(tid);
      if (!p.length) { alert('Centang minimal 1 soal terlebih dahulu!'); return; }
      if (!ta) { tutup(); return; }
      var isi = p.map(function (x) { return x.baris; }).join('\n'), lama = ta.value.trim();
      ta.value = lama ? lama + '\n' + isi : isi;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      tutup(); alert('✅ Berhasil memasukkan ' + p.length + ' soal terpilih! Jangan lupa tekan SIMPAN GAME.');
    }
  };
})();

/* ===== RIWAYAT GAMES : catat skor tiap permainan + peringkat (ringan, tanpa library) =====
   Dipanggil dari akhir tiap game: RiwayatGame.catat({...}). Tombol "📜 Riwayat" ada di samping tombol Impor. */
(function () {
  'use strict';
  var KEY = 'gq_rg_riwayat_v1', KN = 'gq_rg_terakhir_v1', MAKS = 500, TAMPIL = 80;
  var GAME = { rc: ['💣', 'Random Card'], sp: ['🎡', 'Spinner'], tl: ['🎹', 'Piano Kuis'], tk: ['🎯', 'Tembak Kuis'], ts: ['🛡️', 'Tembak Salah'], sn: ['🧩', 'Susun Kalimat'], mm: ['🃏', 'Memory'] };
  var R = [], sel = {}, F = { g: '', n: '' }, urut = 'skor', satu = false, mulaiDari = '';

  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bersihNama(n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, 30); }
  function kunci(n) { return bersihNama(n).toLowerCase(); }
  function muat() { try { var o = JSON.parse(localStorage.getItem(KEY)); R = Array.isArray(o) ? o : []; } catch (e) { R = []; } }
  function simpan() {
    if (R.length > MAKS) R = R.slice(-MAKS);
    try { localStorage.setItem(KEY, JSON.stringify(R)); }
    catch (e) { try { R = R.slice(-Math.floor(R.length / 2)); localStorage.setItem(KEY, JSON.stringify(R)); } catch (e2) {} }
  }
  function akurasi(r) { var t = (r.b || 0) + (r.x || 0); return t > 0 ? Math.round((r.b || 0) / t * 100) : null; }
  function tgl(ms) {
    var d = new Date(ms), p = function (v) { return v < 10 ? '0' + v : v; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function tstr(a) { return a == null ? '-' : a + '%'; }

  /* ---------- nama pemain: anggota kelas + nama yang pernah main ---------- */
  function namaSaran() {
    var out = [], seen = {};
    function tambah(n) { n = bersihNama(n); var k = kunci(n); if (n && !seen[k]) { seen[k] = 1; out.push(n); } }
    try {
      var a = typeof window.bacaAnggota === 'function' ? window.bacaAnggota() : { kelas: [] };
      (a.kelas || []).forEach(function (k) { (k.siswa || []).forEach(function (s) { tambah(s.nama); }); });
    } catch (e) {}
    R.slice().reverse().forEach(function (r) { tambah(r.n); });
    return out;
  }
  function namaAwal() {
    try { var s = typeof window.bacaSiswaAktif === 'function' ? window.bacaSiswaAktif() : null; if (s && s.nama) return bersihNama(s.nama); } catch (e) {}
    try { return bersihNama(localStorage.getItem(KN) || ''); } catch (e) { return ''; }
  }

  /* ---------- dialog "Siapa yang main?" setelah game selesai ---------- */
  function tanyaNama(rec) {
    var lama = $('rg-tanya'); if (lama) lama.remove();
    var saran = namaSaran(), cepat = R.length || saran.length ? saran.slice(0, 8) : [];
    var o = document.createElement('div'); o.id = 'rg-tanya';
    o.style.cssText = 'position:fixed;inset:0;z-index:100070;background:rgba(15,23,42,.8);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:380px;max-height:92vh;overflow-y:auto;border-radius:22px;padding:18px;box-sizing:border-box;text-align:center;">' +
      '<div style="font-size:34px;">📜</div><div style="font-size:17px;font-weight:900;margin:2px 0;">Simpan skor ke Riwayat?</div>' +
      '<div style="font-size:12.5px;color:#64748b;margin-bottom:10px;">' + GAME[rec.g][0] + ' ' + esc(GAME[rec.g][1]) + ' • Skor <b>' + rec.s + '</b></div>' +
      '<input id="rg-nama" list="rg-dl" maxlength="30" autocomplete="off" placeholder="Ketik nama pemain" value="' + esc(namaAwal()) + '" style="width:100%;box-sizing:border-box;padding:12px;border:2px solid #c7d2fe;border-radius:12px;font-size:15px;font-family:inherit;background:#fff;color:#1e1b4b;">' +
      '<datalist id="rg-dl">' + saran.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
      (cepat.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px;">' + cepat.map(function (n, i) { return '<button type="button" data-i="' + i + '" style="border:none;background:#eef2ff;color:#3730a3;border-radius:99px;padding:8px 12px;font-size:12.5px;font-weight:800;min-height:36px;">' + esc(n) + '</button>'; }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:14px;"><button type="button" id="rg-skip" style="flex:1;min-height:48px;border:none;border-radius:14px;background:#f1f5f9;color:#475569;font-weight:800;font-size:14px;">Lewati</button>' +
      '<button type="button" id="rg-ok" style="flex:2;min-height:48px;border:none;border-radius:14px;background:#4f46e5;color:#fff;font-weight:900;font-size:14px;">💾 Simpan</button></div></div>';
    document.body.appendChild(o);
    var inp = $('rg-nama');
    o.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.dataset && b.dataset.i != null) { inp.value = cepat[+b.dataset.i]; return; }
      if (b.id === 'rg-skip') { o.remove(); return; }
      if (b.id === 'rg-ok') {
        var n = bersihNama(inp.value);
        if (!n) { inp.style.borderColor = '#ef4444'; inp.focus(); return; }
        rec.n = n; R.push(rec); simpan();
        try { localStorage.setItem(KN, n); } catch (x) {}
        o.remove();
      }
    };
  }

  /* dipanggil dari akhir tiap game */
  function catat(d) {
    try {
      if (!d || !GAME[d.g]) return;
      if (d.ref) { if (d.ref._rg) return; d.ref._rg = 1; }
      muat();
      var rec = { i: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), n: '', g: d.g, j: String(d.j || '').slice(0, 60), s: Math.round(+d.s || 0), b: Math.max(0, Math.round(+d.b || 0)), x: Math.max(0, Math.round(+d.x || 0)), m: d.m ? 1 : 0 };
      setTimeout(function () { tanyaNama(rec); }, 700);
    } catch (e) {}
  }

  /* ---------- urutan & peringkat ---------- */
  function banding(a, b) {
    if (urut === 'baru') return b.t - a.t;
    if (urut === 'nama') return kunci(a.n).localeCompare(kunci(b.n)) || b.s - a.s;
    if (urut === 'akurasi') return (akurasi(b) || 0) - (akurasi(a) || 0) || b.s - a.s || a.t - b.t;
    return b.s - a.s || (akurasi(b) || 0) - (akurasi(a) || 0) || a.t - b.t;
  }
  function tersaring() {
    return R.filter(function (r) { return (!F.g || r.g === F.g) && (!F.n || kunci(r.n) === F.n); });
  }
  function untukPeringkat() {
    var ada = Object.keys(sel).some(function (k) { return sel[k]; });
    var L = ada ? R.filter(function (r) { return sel[r.i]; }) : tersaring();
    if (satu) {
      var best = {};
      L.forEach(function (r) { var k = kunci(r.n) + '|' + (F.g ? '' : r.g); if (!best[k] || banding(r, best[k]) < 0) best[k] = r; });
      L = Object.keys(best).map(function (k) { return best[k]; });
    }
    return { L: L.sort(banding), ada: ada };
  }

  /* ---------- tampilan ---------- */
  var CSS = '#rg-ov .rg-c{background:#fff;color:#1e1b4b;border-radius:16px;padding:12px 14px;margin-bottom:12px;box-shadow:0 4px 12px rgba(0,0,0,.18)}' +
    '#rg-ov select{width:100%;box-sizing:border-box;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;margin-bottom:8px}' +
    '#rg-ov .rg-b{min-height:40px;border:none;border-radius:12px;padding:0 12px;font-size:13px;font-weight:800;background:#eef2ff;color:#3730a3}' +
    '#rg-ov .rg-r{display:flex;align-items:flex-start;gap:8px;border-bottom:1px solid #e2e8f0;padding:8px 0;font-size:13px}' +
    '#rg-ov .rg-r input{width:20px;height:20px;margin-top:2px;flex:0 0 auto}' +
    '#rg-ov .rg-r small{color:#64748b;line-height:1.5}' +
    '#rg-ov .rg-k{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #e2e8f0}' +
    '#rg-ov .rg-no{width:34px;text-align:center;font-size:20px;font-weight:900;flex:0 0 auto}' +
    '#rg-ov .rg-s{font-size:18px;font-weight:900;color:#4338ca}';
  function pasangCss() { if ($('rg-css')) return; var st = document.createElement('style'); st.id = 'rg-css'; st.textContent = CSS; document.head.appendChild(st); }

  function render() {
    var ov = $('rg-ov'); if (!ov) return;
    var namaMap = {}, namaList = [];
    R.forEach(function (r) { var k = kunci(r.n); if (!namaMap[k]) { namaMap[k] = r.n; namaList.push(k); } else namaMap[k] = r.n; });
    namaList.sort();
    if (F.n && !namaMap[F.n]) F.n = '';
    var L = tersaring().slice().sort(function (a, b) { return b.t - a.t; });
    var pr = untukPeringkat(), top = pr.L.slice(0, 30);
    var opsiGame = '<option value="">Semua game</option>' + Object.keys(GAME).map(function (k) { return '<option value="' + k + '"' + (F.g === k ? ' selected' : '') + '>' + GAME[k][0] + ' ' + GAME[k][1] + '</option>'; }).join('');
    var opsiNama = '<option value="">Semua pemain (' + namaList.length + ')</option>' + namaList.map(function (k) { return '<option value="' + esc(k) + '"' + (F.n === k ? ' selected' : '') + '>' + esc(namaMap[k]) + '</option>'; }).join('');
    var opsiUrut = [['skor', 'Skor tertinggi'], ['akurasi', 'Akurasi tertinggi'], ['baru', 'Terbaru'], ['nama', 'Nama A-Z']].map(function (u) { return '<option value="' + u[0] + '"' + (urut === u[0] ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('');
    var baris = L.slice(0, TAMPIL).map(function (r) {
      return '<label class="rg-r"><input type="checkbox" data-id="' + r.i + '"' + (sel[r.i] ? ' checked' : '') + '><span style="flex:1;min-width:0;word-break:break-word;"><b>' + esc(r.n) + '</b> • ' + GAME[r.g][0] + ' ' + esc(r.j || GAME[r.g][1]) +
        '<br><small>Skor <b>' + r.s + '</b> • Benar ' + r.b + ' • Salah ' + r.x + ' • Akurasi ' + tstr(akurasi(r)) + (r.m ? ' • 🏆 Tuntas' : '') + '<br>' + tgl(r.t) + '</small></span></label>';
    }).join('');
    ov.innerHTML = '<div style="max-width:500px;margin:0 auto;">' +
      '<button type="button" id="rg-tutup" class="top-nav-home">← Kembali</button>' +
      '<div style="display:flex;align-items:center;gap:12px;margin:2px 4px 14px;color:#fff;"><div style="font-size:34px;background:rgba(255,255,255,.18);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">📜</div>' +
      '<div style="min-width:0;"><div style="font-size:22px;font-weight:900;line-height:1.1;">Riwayat Permainan</div><div style="font-size:12.5px;opacity:.85;margin-top:3px;">' + R.length + ' permainan tercatat di HP ini</div></div></div>' +
      '<div class="rg-c"><select id="rg-fg">' + opsiGame + '</select><select id="rg-fn">' + opsiNama + '</select>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button type="button" class="rg-b" id="rg-all">☑️ Pilih semua</button><button type="button" class="rg-b" id="rg-none">Batal pilih</button><button type="button" class="rg-b" id="rg-del" style="background:#fee2e2;color:#b91c1c;">🗑️ Hapus</button></div>' +
      '<div style="margin-top:6px;">' + (baris || '<div style="font-size:12.5px;color:#64748b;padding:14px;text-align:center;line-height:1.5;">Belum ada riwayat.<br>Setelah selesai main, muncul pertanyaan nama pemain, lalu skor tersimpan di sini.</div>') +
      (L.length > TAMPIL ? '<div style="font-size:11.5px;color:#94a3b8;text-align:center;padding-top:8px;">Menampilkan ' + TAMPIL + ' terbaru dari ' + L.length + '. Pakai filter untuk mempersempit.</div>' : '') + '</div></div>' +
      '<div class="rg-c"><div style="font-weight:900;font-size:15px;margin-bottom:4px;">🏆 Peringkat</div>' +
      '<div style="font-size:11.5px;color:#64748b;margin-bottom:8px;">' + (pr.ada ? 'Hanya dari baris yang kamu centang.' : 'Dari semua baris sesuai filter. Centang baris untuk memilih sendiri.') + '</div>' +
      '<select id="rg-urut">' + opsiUrut + '</select>' +
      '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;margin-bottom:6px;"><input type="checkbox" id="rg-satu" style="width:18px;height:18px;"' + (satu ? ' checked' : '') + '> Satu skor terbaik per pemain (per game)</label>' +
      (top.length ? top.map(function (r, i) {
        var m = urut === 'skor' || urut === 'akurasi' ? (['🥇', '🥈', '🥉'][i] || (i + 1)) : (i + 1);
        return '<div class="rg-k"><span class="rg-no">' + m + '</span><div style="flex:1;min-width:0;font-size:13px;line-height:1.4;word-break:break-word;"><b>' + esc(r.n) + '</b><br><small style="color:#64748b;">' + GAME[r.g][0] + ' ' + esc(r.j || GAME[r.g][1]) + ' • Akurasi ' + tstr(akurasi(r)) + ' • ' + tgl(r.t) + '</small></div><span class="rg-s">' + r.s + '</span></div>';
      }).join('') : '<div style="font-size:12.5px;color:#64748b;padding:10px 0;">Belum ada data untuk diurutkan.</div>') +
      (top.length ? '<button type="button" class="rg-b" id="rg-salin" style="width:100%;margin-top:10px;">📋 Salin peringkat (untuk WhatsApp)</button>' : '') + '</div></div>';
  }

  function salinPeringkat() {
    var L = untukPeringkat().L.slice(0, 30);
    var t = '🏆 PERINGKAT GAMES' + (F.g ? ' - ' + GAME[F.g][1] : '') + '\n' + L.map(function (r, i) { return (i + 1) + '. ' + r.n + ' - ' + r.s + ' (' + GAME[r.g][1] + ', akurasi ' + tstr(akurasi(r)) + ')'; }).join('\n');
    function ok() { alert('Peringkat disalin.'); }
    try { navigator.clipboard.writeText(t).then(ok, function () { prompt('Salin teks ini:', t); }); } catch (e) { prompt('Salin teks ini:', t); }
  }

  function buka(g) {
    muat(); pasangCss();
    F.g = GAME[g] ? g : ''; F.n = ''; sel = {};
    var ov = $('rg-ov');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'rg-ov'; ov.className = 'gq-tampil-selalu';
      ov.style.cssText = 'position:fixed;inset:0;z-index:100060;overflow:auto;background:#1e1b4b;padding:14px 14px 60px;display:none;box-sizing:border-box;';
      document.body.appendChild(ov);
      ov.addEventListener('change', function (e) {
        var t = e.target;
        if (t.dataset && t.dataset.id) { sel[t.dataset.id] = t.checked; render(); return; }
        if (t.id === 'rg-fg') { F.g = t.value; render(); }
        else if (t.id === 'rg-fn') { F.n = t.value; render(); }
        else if (t.id === 'rg-urut') { urut = t.value; render(); }
        else if (t.id === 'rg-satu') { satu = t.checked; render(); }
      });
      ov.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
        if (b.id === 'rg-tutup') { ov.style.display = 'none'; if (mulaiDari) { try { window.scrollTo(0, +mulaiDari || 0); } catch (x) {} } }
        else if (b.id === 'rg-all') { tersaring().forEach(function (r) { sel[r.i] = true; }); render(); }
        else if (b.id === 'rg-none') { sel = {}; render(); }
        else if (b.id === 'rg-del') {
          var d = R.filter(function (r) { return sel[r.i]; });
          if (!d.length) { alert('Centang riwayat yang mau dihapus dulu.'); return; }
          if (!confirm('Hapus ' + d.length + ' riwayat terpilih?')) return;
          R = R.filter(function (r) { return !sel[r.i]; }); sel = {}; simpan(); render();
        }
        else if (b.id === 'rg-salin') salinPeringkat();
      });
    }
    mulaiDari = String(window.pageYOffset || 0);
    ov.style.display = 'block'; render(); ov.scrollTop = 0;
  }

  window.RiwayatGame = { catat: catat, buka: buka };
})();
