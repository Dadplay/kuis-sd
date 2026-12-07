/* Analisis Kelas: riwayat laporan, impor WhatsApp, kode verifikasi anti-kecurangan, tabel Excel */
(function () {
  var K = 'gq_riwayat_analisis', KB = 'gq_kotak_analisis', KS = 'gq_simpan_analisis', RAHASIA = 'bKs#9fQ2x!Lm7-GQ';
  var FH = ['Nama', 'Kelas', 'Skor', 'Benar', 'Salah', 'Tidak terjawab', 'Akurasi (%)', 'Total waktu (dtk)', 'Percobaan ke-', 'Keluar app (kali)', 'Keluar app (dtk)', 'Remedial benar', 'Remedial total', 'Mode', 'Jawaban cepat', 'Indikasi menebak (1=ya)'];
  var TH = ['Profil sesi', 'Penguasaan kumulatif (%)', 'Level'];
  var $ = function (i) { return document.getElementById(i); };
  var rd = function (k, d) { try { return window.bacaSimpanan ? bacaSimpanan(k, d) : (JSON.parse(localStorage.getItem(k)) || d); } catch (e) { return d; } };
  var wr = function (k, v) { try { window.tulisSimpanan ? tulisSimpanan(k, v) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cl = function (s) { return String(s == null ? '' : s).replace(/[\t\r\n]+/g, ' ').trim(); };
  var H = rd(K, []), box = rd(KB, []), S = rd(KS, []), op = '', sel = {}, fil = '', SOAL = /^Soal \d+$/;

  var CSS = '@keyframes an-sheet{from{opacity:0;transform:translateY(28px)}}@keyframes an-sheet-out{to{opacity:0;transform:translateY(28px)}}@keyframes an-rise{from{opacity:0;transform:translateY(12px)}}@keyframes an-fold{from{opacity:0;transform:translateY(-6px)}}@keyframes an-fold-out{to{opacity:0;transform:translateY(-6px)}}@keyframes an-fade{from{opacity:0}}' +
    '#an-ov.an-on{animation:an-sheet .3s cubic-bezier(.2,.8,.2,1)}#an-ov.an-out{animation:an-sheet-out .2s ease-in forwards}' +
    '.an-anim .an-row{animation:an-rise .28s ease-out backwards}.an-anim .an-row:nth-child(2){animation-delay:.04s}.an-anim .an-row:nth-child(3){animation-delay:.08s}.an-anim .an-row:nth-child(n+4){animation-delay:.12s}' +
    '#an-wa-box.an-fold{animation:an-fold .22s ease-out}#an-wa-box.an-fo{animation:an-fold-out .18s ease-in forwards}.an-f{animation:an-fade .25s ease-out}' +
    '#an-kartu{transition:scale .12s ease-out}#an-kartu:active{scale:.97}' +
    '@media(prefers-reduced-motion:reduce){#an-ov,.an-row,#an-wa-box,.an-f{animation:none!important}}' +
    '.an-row{display:flex;align-items:center;gap:6px;border-bottom:1px solid rgba(148,163,184,.35);padding:6px 0}.an-row label{flex:1;display:flex;gap:8px;align-items:flex-start;font-size:13px}.an-row input{width:20px;height:20px;margin-top:2px}.an-row button{border:none;background:#eef2ff;border-radius:10px;padding:8px 10px;font-size:14px}.an-bar{display:flex;gap:6px;margin:8px 0}.an-bar .btn-mini{padding:9px 6px;font-size:12px}#an-list{max-height:320px;overflow:auto;margin-bottom:10px}' +
    '.an-w{overflow-x:auto;margin:8px 0}.an-w table{border-collapse:collapse;font-size:11px;white-space:nowrap}.an-w td,.an-w th{border:1px solid rgba(148,163,184,.55);padding:4px 6px}.an-w th{background:#4338ca;color:#fff}.an-w td{color:inherit}' +
    '.an-tb{display:flex;gap:8px;margin:0 0 12px}.an-tb button{flex:1;border:none;border-radius:14px;padding:11px 6px;font-size:13px;font-weight:800;background:rgba(255,255,255,.16);color:#fff}.an-tb button.on{background:#fff;color:#4338ca}' +
    '.an-sv{border:1px solid rgba(148,163,184,.45);border-radius:14px;padding:10px;margin-bottom:8px}.an-sv-h{display:flex;align-items:center;gap:8px}.an-sv-h b{flex:1;font-size:13px}.an-sv-h button{border:none;background:#eef2ff;border-radius:10px;padding:8px 10px;font-size:14px}.an-sv small{opacity:.75}.an-sv-d{margin-top:8px}.an-ch{display:inline-block;margin:6px 4px 0 0;padding:3px 8px;border-radius:99px;background:rgba(99,102,241,.16);font-size:11px;font-weight:700}.an-up{color:#16a34a}.an-dn{color:#ef4444}' +
    '.an-rk{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,.35)}.an-no{width:34px;text-align:center;font-size:20px;font-weight:900}.an-nm{flex:1;font-size:13px;line-height:1.4}.an-nm small{opacity:.75}.an-sk{font-size:18px;font-weight:900}';
  var stl = document.createElement('style'); stl.textContent = CSS; document.head.appendChild(stl);
  function ulang(el, k, ms) {
    el.classList.remove(k); void el.offsetWidth; el.classList.add(k);
    if (ms) setTimeout(function () { el.classList.remove(k); }, ms);
  }

  /* ---------- kode verifikasi ---------- */
  function cy(s, seed) {
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed, i, c;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  function xor(b) { for (var i = 0; i < b.length; i++) b[i] ^= cy(RAHASIA + i, 3) & 255; return b; }
  window.gqKode = function (judul, tgl, line) {
    var js = JSON.stringify([judul, tgl, line]), b = xor(new TextEncoder().encode(js));
    return 'GQ1.' + btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.' + cy(RAHASIA + js, 7).toString(36);
  };
  function buka64(p) {
    var s = atob(p.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length), i;
    for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(xor(b)));
  }
  function detik(s) { var m = /(\d+)\s*mnt/.exec(s), d = /(\d+)\s*dtk/.exec(s); return (m ? m[1] * 60 : 0) + (d ? +d[1] : 0); }
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

  /* ---------- impor teks WhatsApp ---------- */
  function impor(teks) {
    var r = { ok: 0, warn: [], rusak: [], tanpa: [], dup: 0 }, P = teks.split(/LAPORAN KUIS:/);
    P.slice(1).forEach(function (c) {
      var nm = /Nama:\s*(.+?)(?:\s*\(Kelas (.*?)\))?\s*(?:\n|$)/.exec(c), nama = nm ? nm[1].trim() : '(tanpa nama)';
      var kd = /GQ1\.([A-Za-z0-9_-]+)\.([a-z0-9]+)/.exec(c), d;
      if (!kd) { r.tanpa.push(nama); return; }
      try {
        d = buka64(kd[1]);
        if (cy(RAHASIA + JSON.stringify(d), 7).toString(36) !== kd[2]) throw 0;
      } catch (e) { r.rusak.push(nama); return; }
      var id = 'wa-' + kd[2];
      if (H.some(function (e) { return e.id === id; })) { r.dup++; return; }
      var l = d[2].split('\t'), bad = [], g = function (re) { var m = re.exec(c); return m || []; }, b = g(/Benar:\s*(\d+)\s*\|\s*Salah:\s*(\d+)\s*\|\s*Tidak terjawab:\s*(\d+)/);
      var cek = [
        ['Judul', norm(c.split('\n')[0]), norm(d[0])], ['Nama', norm(nm && nm[1]), norm(l[0])], ['Kelas', norm(nm && nm[2]), norm(l[1])],
        ['Tanggal', norm(g(/Tanggal:\s*(.+)/)[1]), norm(d[1])], ['Skor', g(/Skor:\s*(\d+)/)[1], String(l[2])],
        ['Benar', b[1], String(l[3])], ['Salah', b[2], String(l[4])], ['Tidak terjawab', b[3], String(l[5])],
        ['Akurasi', g(/Akurasi:\s*(\d+)%/)[1], String(l[6])], ['Total waktu', String(detik(g(/Total waktu mengerjakan:\s*([^|\n]+)/)[1] || '')), String(l[7])]
      ];
      cek.forEach(function (x) { if (x[1] !== x[2]) bad.push(x[0]); });
      var ns = l.length - FH.length - TH.length, h = FH.slice(), i;
      for (i = 1; i <= ns; i++) h.push('Soal ' + i);
      H.push({ id: id, nama: cl(l[0]), kelas: cl(l[1]), judul: cl(d[0]), tgl: cl(d[1]), skor: l[2], acc: l[6], h: h.concat(TH), l: l, t: c.trim().slice(0, 1800), src: 'WA', v: bad.length ? 'TIDAK COCOK: ' + bad.join(', ') : 'OK' });
      if (bad.length) r.warn.push(nama + ' (' + bad.join(', ') + ')'); else r.ok++;
    });
    if (H.length > 400) H = H.slice(-400);
    wr(K, H); sync();
    return r;
  }

  function T(m) {
    var e = $('gq-toast'); if (!e) return;
    e.textContent = m; e.classList.add('gq-toast-on');
    clearTimeout(T.t); T.t = setTimeout(function () { e.classList.remove('gq-toast-on'); }, 2600);
  }
  function salin(txt, ok) {
    var f = function () {
      var a = document.createElement('textarea'); a.value = txt; a.style.cssText = 'position:fixed;left:-1000px';
      document.body.appendChild(a); a.select();
      var r = false; try { r = document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(a); T(r ? ok : 'Gagal menyalin');
    };
    try { navigator.clipboard.writeText(txt).then(function () { T(ok); }, f); } catch (e) { f(); }
  }
  function sync() { upd(); if (window.gqJum) window.gqJum(); }

  /* dipanggil script.js saat kuis selesai */
  window.kirimKeAnalisis = function (d) {
    H.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), nama: cl(d.nama), kelas: cl(d.kelas),
      judul: cl(d.judul), tgl: cl(d.tgl), skor: d.skor, acc: d.acc, h: d.h.split('\t'), l: d.l.split('\t'), t: d.t });
    if (H.length > 400) H = H.slice(-400);
    wr(K, H); sync(); T('✅ Laporan terkirim ke Analisis');
  };

  /* laporan murid dari Kode Kelas online (diambil guru lewat Discover > Kelasku) */
  window.gqImporOnline = function (arr) {
    var baru = 0;
    (arr || []).forEach(function (d) {
      if (!d || !d.id || !d.h || !d.l || H.some(function (e) { return e.id === d.id; })) return;
      H.push({ id: d.id, nama: cl(d.nama), kelas: cl(d.kelas), judul: cl(d.judul), tgl: cl(d.tgl), skor: d.skor, acc: d.acc, h: String(d.h).split('\t'), l: String(d.l).split('\t'), t: d.t, src: 'Online', v: 'OK' });
      baru++;
    });
    if (H.length > 400) H = H.slice(-400);
    if (baru) { wr(K, H); sync(); }
    return baru;
  };

  function parse(e) {
    var h = e.h, st = h.findIndex(function (x) { return SOAL.test(x); }), en;
    if (st < 0) st = en = h.length - 3;
    else { en = st; while (en < h.length && SOAL.test(h[en])) en++; }
    return { fh: h.slice(0, st), f: e.l.slice(0, st), s: e.l.slice(st, en), th: h.slice(en), z: e.l.slice(en) };
  }

  function tabel(ids, ring, src) {
    var E = ents(ids, src);
    if (!E.length) return null;
    var P = E.map(parse), a = P[0], n = Math.max.apply(0, P.map(function (p) { return p.s.length; }));
    var hd = ['Kuis', 'Tanggal'].concat(a.fh), i;
    for (i = 1; i <= n; i++) hd.push('Soal ' + i);
    hd = hd.concat(a.th, ['Verifikasi']);
    var rows = E.map(function (e, k) {
      var s = P[k].s.slice(); while (s.length < n) s.push('');
      return [e.judul, e.tgl].concat(P[k].f, s, P[k].z, [e.v || 'Lokal']);
    });
    if (ring) {
      var r = hd.map(function () { return ''; }), mean = function (c) {
        var v = rows.map(function (x) { return parseFloat(x[c]); }).filter(function (x) { return !isNaN(x); });
        return v.length ? v.reduce(function (p, q) { return p + q; }, 0) / v.length : null;
      }, m, c;
      r[0] = 'RATA-RATA (kolom Soal = % benar)';
      for (c = 4; c <= 9 && c < 2 + a.fh.length; c++) { m = mean(c); if (m !== null) r[c] = m.toFixed(1); }
      for (i = 0; i < n; i++) { c = 2 + a.fh.length + i; m = mean(c); if (m !== null) r[c] = Math.round(m * 100); }
      rows.push(r);
    }
    return { hd: hd, rows: rows, n: E.length };
  }

  function fmtD(x) { x = Math.round(x); return x < 60 ? x + ' dtk' : Math.floor(x / 60) + ' mnt ' + (x % 60) + ' dtk'; }
  function tglMs(t) {
    var m = /(\d{1,2})\/(\d{1,2})\/(\d{4})\D+(\d{1,2})[:.](\d{2})/.exec(t || '');
    return m ? new Date(+m[3], m[2] - 1, +m[1], +m[4], +m[5]).getTime() : (Date.parse(t) || Infinity);
  }
  function ents(ids, src) { return ids.map(function (id) { return (src || H).filter(function (e) { return e.id === id; })[0]; }).filter(Boolean); }
  function urut(E) {
    return E.map(function (e) {
      var d = parseFloat(e.l[7]) || 0;
      return { n: e.nama, k: e.kelas, s: parseFloat(e.l[2]) || 0, d: d, t: e.tgl, m: tglMs(e.tgl) - d * 1000, i: e.id, e: e };
    }).sort(function (a, b) { return b.s - a.s || a.d - b.d || a.m - b.m; });
  }
  function rankHtml(E, kosong) {
    var R = urut(E);
    return R.length ? R.map(function (r, i) {
      return '<div class="an-rk"><span class="an-no">' + (['🥇', '🥈', '🥉'][i] || (i + 1)) + '</span><div class="an-nm"><b>' + esc(r.n || '(tanpa nama)') + '</b>' + (r.k ? ' (' + esc(r.k) + ')' : '') +
        '<br><small>⏱ ' + fmtD(r.d) + ' • 🕒 ' + esc(r.t) + '</small></div><span class="an-sk">' + r.s + '</span></div>';
    }).join('') : kosong;
  }
  function renderRank() { $('an-rank').innerHTML = rankHtml(ents(dibox()), '<div style="font-size:12px;opacity:.7;padding:8px 0">Peringkat muncul setelah laporan masuk kotak analisis.</div>'); }

  function terpilih() { return H.filter(function (e) { return sel[e.id] && (!fil || e.judul === fil); }); }

  function dibox() { return box.filter(function (id) { return H.some(function (e) { return e.id === id; }); }); }

  function tblHtml(t) {
    return t ? '<table><tr>' + t.hd.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr>' +
      t.rows.map(function (r) { return '<tr' + (/^TIDAK/.test(r[r.length - 1]) ? ' style="background:rgba(220,38,38,.28)"' : '') + '>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' : '';
  }

  function renderBox() {
    var t = tabel(dibox(), $('an-ring').checked), w = $('an-wrap');
    $('an-info').textContent = t ? t.n + ' siswa di kotak analisis' : 'Kotak masih kosong. Pilih laporan di riwayat lalu tekan Masukkan.';
    w.innerHTML = tblHtml(t);
    renderRank();
  }

  function renderHist() {
    var ju = [], s = $('an-fil');
    H.forEach(function (e) { if (ju.indexOf(e.judul) < 0) ju.push(e.judul); });
    if (fil && ju.indexOf(fil) < 0) fil = '';
    s.innerHTML = '<option value="">Semua kuis (' + H.length + ' laporan)</option>' +
      ju.map(function (j) { return '<option' + (j === fil ? ' selected' : '') + ' value="' + esc(j) + '">' + esc(j) + '</option>'; }).join('');
    var L = H.filter(function (e) { return !fil || e.judul === fil; }).reverse();
    $('an-list').innerHTML = L.length ? L.map(function (e) {
      var bad = e.v && e.v !== 'OK';
      return '<div class="an-row"' + (bad ? ' style="background:rgba(220,38,38,.28)"' : '') + '><label><input type="checkbox" data-id="' + e.id + '"' + (sel[e.id] ? ' checked' : '') + '><span><b>' + esc(e.nama || '(tanpa nama)') +
        '</b>' + (e.kelas ? ' (' + esc(e.kelas) + ')' : '') + ' • ' + esc(e.judul) + (e.src ? ' 💬' : '') + '<br><small>Skor ' + esc(e.skor) + ' • Akurasi ' + esc(e.acc) + '% • ' + esc(e.tgl) +
        '</small>' + (bad ? '<br><small style="color:#ef4444;font-weight:800">⚠️ ' + esc(e.v) + '</small>' : '') + '</span></label><button type="button" data-cp="' + e.id + '">📋</button></div>';
    }).join('') : '<div style="font-size:12px;color:#64748b;padding:12px;text-align:center;">Belum ada laporan. Laporan masuk otomatis setelah murid selesai mengerjakan kuis, atau impor dari WhatsApp.</div>';
  }

  /* ---------- simpan: arsip analisis & progres murid ---------- */
  function tgl(w) { return new Date(w).toLocaleDateString('id-ID'); }
  function simpan() {
    var E = ents(dibox()); if (!E.length) return T('Kotak analisis masih kosong');
    var n = cl($('an-sn').value) || E[0].judul + ' • ' + tgl(Date.now());
    S.push({ id: 's' + Date.now(), n: n, w: Date.now(), E: E.map(function (e) { var c = {}; for (var k in e) if (k !== 't') c[k] = e[k]; return c; }) });
    wr(KS, S); $('an-sn').value = ''; renderSave(); T('💾 Tersimpan: ' + n);
  }
  function renderSave() {
    $('an-t-s').textContent = '💾 Simpan' + (S.length ? ' (' + S.length + ')' : '');
    $('an-sv-list').innerHTML = S.length ? S.slice().reverse().map(function (s) {
      var R = urut(s.E), o = op === s.id, av = R.reduce(function (p, r) { return p + r.s; }, 0) / R.length;
      return '<div class="an-sv"><div class="an-sv-h" data-tg="' + s.id + '"><b>' + esc(s.n) + '<br><small>' + tgl(s.w) + ' • 👥 ' + R.length + ' • rata-rata ' + av.toFixed(1) + '</small></b><button type="button" data-rn="' + s.id + '">✏️</button><button type="button" data-dl="' + s.id + '">🗑️</button></div>' +
        (o ? '<div class="an-sv-d"><div class="an-w">' + tblHtml(tabel(s.E.map(function (e) { return e.id; }), true, s.E)) + '</div>' + rankHtml(s.E) + '</div>' : '') + '</div>';
    }).join('') : '<div style="font-size:12px;color:#64748b;padding:12px;text-align:center">Belum ada analisis tersimpan. Isi kotak analisis, lalu tekan Simpan.</div>';
    renderProg();
  }
  function renderProg() {
    var P = {}, seen = {}, q = norm($('an-cari').value);
    S.forEach(function (s) {
      urut(s.E).forEach(function (r, i) {
        if (seen[r.i]) return; seen[r.i] = 1;
        var k = norm(r.n), p = P[k] || (P[k] = { n: r.n, k: r.k, x: [], tb: 0, kl: 0, d: 0 });
        p.x.push({ s: r.s, k: i + 1 }); p.d += r.d; p.tb += +r.e.l[15] || 0; p.kl += +r.e.l[9] || 0;
      });
    });
    var L = Object.keys(P).filter(function (k) { return !q || k.indexOf(q) >= 0; }).sort();
    $('an-prog').innerHTML = L.length ? L.map(function (k) {
      var p = P[k], n = p.x.length, sm = p.x.reduce(function (a, b) { return a + b.s; }, 0), df = Math.round((p.x[n - 1].s - p.x[0].s) * 10) / 10;
      return '<div class="an-sv"><div class="an-sv-h"><b>' + esc(p.n || '(tanpa nama)') + (p.k ? ' (' + esc(p.k) + ')' : '') + '<br><small>' + n + ' percobaan • rata-rata ' + (sm / n).toFixed(1) + ' • terbaik ' + Math.max.apply(0, p.x.map(function (z) { return z.s; })) + ' • ⏱ ' + fmtD(p.d / n) + '</small></b>' +
        (n > 1 ? '<span class="an-sk ' + (df > 0 ? 'an-up' : df < 0 ? 'an-dn' : '') + '">' + (df > 0 ? '▲ +' : df < 0 ? '▼ ' : '▬ ') + df + '</span>' : '') + '</div>' +
        p.x.map(function (z) { return '<span class="an-ch">' + (['🥇', '🥈', '🥉'][z.k - 1] || '#' + z.k) + ' • ' + z.s + '</span>'; }).join('') +
        (p.tb || p.kl ? '<br><small>🎲 indikasi menebak ' + p.tb + 'x • 📵 keluar app ' + p.kl + 'x</small>' : '') + '</div>';
    }).join('') : '<div style="font-size:12px;color:#64748b;padding:12px;text-align:center">Progres muncul setelah ada analisis tersimpan.</div>';
  }

  function upd() {
    var b = $('btn-analisis');
    if (b) b.textContent = '📈 ANALISIS KELAS' + (H.length ? ' (' + H.length + ')' : '');
  }

  function bukaSec() {
    var sec = $('gq-analisis-screen');
    if (!sec) {
      sec = document.createElement('section'); sec.id = 'gq-analisis-screen'; sec.className = 'gq-screen';
      sec.innerHTML = '<button type="button" class="top-nav-home" onclick="bukaBeranda()">← Kembali</button>' +
        '<div class="gq-hero" style="padding-top:4px"><div class="gq-logo">📈</div><h1 class="gq-h1">Analisis Kelas</h1><div class="gq-sub">Laporan murid masuk otomatis atau lewat impor WhatsApp</div></div>' +
        '<div class="an-tb"><button type="button" id="an-t-a" class="on">📈 Analisis</button><button type="button" id="an-t-s">💾 Simpan</button></div><div id="an-p-a">' +
        '<div class="gq-panel" style="color:#1e1b4b"><div class="gq-label">🕘 Riwayat Laporan</div>' +
        '<button type="button" class="btn-mini btn-play-deck" id="an-wa-btn" style="width:100%;margin-bottom:8px">💬 Impor laporan dari WhatsApp</button>' +
        '<div id="an-wa-box" style="display:none;margin-bottom:8px"><textarea id="an-wa" class="ed-input" rows="5" placeholder="Tempel satu atau banyak laporan dari WhatsApp di sini"></textarea>' +
        '<button type="button" class="btn-mini btn-play-deck" id="an-wa-go" style="width:100%;margin-top:6px">✅ Proses & Verifikasi</button><div id="an-wa-res" style="font-size:12px;margin-top:8px"></div></div>' +
        '<select id="an-fil" class="ed-input"></select>' +
        '<div class="an-bar"><button type="button" class="btn-mini btn-edit-deck" id="an-all">☑️ Pilih semua</button><button type="button" class="btn-mini btn-edit-deck" id="an-none">Batal pilih</button><button type="button" class="btn-mini btn-del-deck" id="an-del">🗑️ Hapus</button></div>' +
        '<div id="an-list"></div><button type="button" class="gq-btn gq-btn-main" id="an-add">➡️ MASUKKAN KE KOTAK ANALISIS</button></div>' +
        '<div class="gq-panel" style="color:#1e1b4b"><div class="gq-label">🧪 Kotak Analisis</div><div id="an-info" style="font-size:12px;color:#64748b;margin-bottom:6px"></div>' +
        '<label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="an-ring" checked> Tambah baris rata-rata & % benar tiap soal</label>' +
        '<div id="an-wrap" class="an-w"></div><input id="an-sn" class="ed-input" placeholder="Nama analisis (misal: Pertemuan 1)" style="margin:8px 0 6px"><button type="button" class="gq-btn gq-btn-main" id="an-save">💾 SIMPAN ANALISIS INI</button><button type="button" class="gq-btn gq-btn-main" id="an-copy">📋 SALIN UNTUK EXCEL</button><button type="button" class="gq-btn gq-btn-sec" id="an-clear">Kosongkan kotak</button></div>' +
        '<div class="gq-panel" style="color:#1e1b4b"><div class="gq-label">🏆 Peringkat</div><div style="font-size:11px;color:#64748b;margin-bottom:6px">Urutan: skor tertinggi, lalu waktu tercepat, lalu yang mulai paling awal</div><div id="an-rank"></div></div></div>' +
        '<div id="an-p-s" style="display:none"><div class="gq-panel" style="color:#1e1b4b"><div class="gq-label">💾 Analisis Tersimpan</div><div style="font-size:11px;color:#64748b;margin-bottom:6px">Salinan kotak analisis yang kamu simpan, tetap aman walau riwayat laporan dihapus. Ketuk untuk lihat tabel & peringkat.</div><div id="an-sv-list"></div></div>' +
        '<div class="gq-panel" style="color:#1e1b4b"><div class="gq-label">📊 Progres Murid</div><div style="font-size:11px;color:#64748b;margin-bottom:6px">Tiap lencana = peringkat • skor di satu analisis tersimpan, urut dari yang terlama ke terbaru</div><input id="an-cari" class="ed-input" placeholder="Cari nama murid" style="margin-bottom:8px"><div id="an-prog"></div></div></div>';
      $('gq-app').appendChild(sec);
      $('an-wa-btn').onclick = function () { var b = $('an-wa-box'); if (b.style.display === 'none') { b.classList.remove('an-fo'); b.style.display = 'block'; ulang(b, 'an-fold', 300); } else { b.classList.add('an-fo'); setTimeout(function () { b.style.display = 'none'; b.classList.remove('an-fo'); }, 180); } };
      $('an-wa-go').onclick = function () {
        var t = $('an-wa').value; if (!t.trim()) return T('Tempel laporan dulu');
        var r = impor(t), h = [];
        if (r.ok) h.push('<div style="color:#22c55e;font-weight:800">✅ ' + r.ok + ' laporan terverifikasi dan masuk riwayat</div>');
        if (r.warn.length) h.push('<div style="color:#ef4444;font-weight:800">⚠️ ' + r.warn.length + ' laporan masuk, tapi isi tidak cocok dengan kode (kemungkinan diubah): ' + esc(r.warn.join('; ')) + '</div>');
        if (r.rusak.length) h.push('<div style="color:#ef4444;font-weight:800">⛔ ' + r.rusak.length + ' laporan ditolak, kode tidak valid (kemungkinan diubah): ' + esc(r.rusak.join(', ')) + '</div>');
        if (r.tanpa.length) h.push('<div style="color:#f59e0b;font-weight:800">❓ ' + r.tanpa.length + ' laporan tanpa kode dilewati (kode dihapus atau laporan versi lama): ' + esc(r.tanpa.join(', ')) + '</div>');
        if (r.dup) h.push('<div style="color:#64748b">' + r.dup + ' laporan sudah pernah diimpor, dilewati</div>');
        $('an-wa-res').innerHTML = h.join('') || '<div style="color:#f59e0b">Tidak ada laporan ditemukan. Pastikan teks diawali "LAPORAN KUIS:".</div>';
        if (r.ok || r.warn.length) $('an-wa').value = '';
        renderHist();
      };
      $('an-fil').onchange = function () { fil = this.value; H.forEach(function (e) { if (fil && e.judul !== fil) delete sel[e.id]; }); renderHist(); };
      $('an-ring').onchange = renderBox;
      $('an-list').onchange = function (e) { if (e.target.dataset.id) sel[e.target.dataset.id] = e.target.checked; };
      $('an-list').onclick = function (e) {
        var id = e.target.dataset && e.target.dataset.cp; if (!id) return;
        H.forEach(function (x) { if (x.id === id) salin(x.t, 'Laporan ' + (x.nama || '') + ' disalin'); });
      };
      $('an-all').onclick = function () { H.forEach(function (e) { if (!fil || e.judul === fil) sel[e.id] = true; }); renderHist(); };
      $('an-none').onclick = function () { sel = {}; renderHist(); };
      $('an-del').onclick = function () {
        var d = terpilih();
        if (!d.length) return T('Pilih laporan dulu');
        if (!confirm('Hapus ' + d.length + ' laporan terpilih dari riwayat?')) return;
        var ids = d.map(function (e) { return e.id; }); H = H.filter(function (e) { return ids.indexOf(e.id) < 0; }); sel = {}; wr(K, H); sync(); renderHist(); renderBox();
      };
      $('an-add').onclick = function () {
        var p = terpilih().map(function (e) { return e.id; });
        if (!p.length) return T('Pilih laporan dulu');
        box = dibox(); p.forEach(function (id) { if (box.indexOf(id) < 0) box.push(id); });
        wr(KB, box); renderBox(); T(p.length + ' laporan masuk kotak analisis');
        $('an-info').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      $('an-clear').onclick = function () { box = []; wr(KB, box); renderBox(); };
      var tab = function (x) { ['a', 's'].forEach(function (y) { $('an-p-' + y).style.display = x === y ? '' : 'none'; $('an-t-' + y).className = x === y ? 'on' : ''; }); $('an-ov').scrollTop = 0; };
      $('an-t-a').onclick = function () { tab('a'); }; $('an-t-s').onclick = function () { tab('s'); renderSave(); };
      $('an-save').onclick = simpan; $('an-cari').oninput = renderProg;
      $('an-sv-list').onclick = function (e) {
        var d = e.target.dataset, h = e.target.closest('[data-tg]'), s;
        if (d.dl) { if (confirm('Hapus analisis tersimpan ini?')) { S = S.filter(function (x) { return x.id !== d.dl; }); wr(KS, S); renderSave(); } }
        else if (d.rn) { s = S.filter(function (x) { return x.id === d.rn; })[0]; var n = cl(prompt('Nama analisis', s.n) || ''); if (n) { s.n = n; wr(KS, S); renderSave(); } }
        else if (h) { op = op === h.dataset.tg ? '' : h.dataset.tg; renderSave(); }
      };
      $('an-copy').onclick = function () {
        var t = tabel(dibox(), $('an-ring').checked); if (!t) return T('Kotak analisis masih kosong');
        salin([t.hd].concat(t.rows).map(function (r) { return r.map(cl).join('\t'); }).join('\n'), 'Tabel disalin. Tempel di Excel');
      };
      ['an-wrap', 'an-wa-res', 'an-rank'].forEach(function (id) { var e = $(id); new MutationObserver(function () { ulang(e, 'an-f'); }).observe(e, { childList: true }); });
    }
    renderHist(); renderBox(); renderSave(); return sec;
  }

  /* membuka sebagai jendela penuh di atas portal */
  window.bukaAnalisis = function () {
    var s = bukaSec(), ov = $('an-ov');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'an-ov'; ov.className = 'gq-tampil-selalu';
      ov.style.cssText = 'position:fixed;inset:0;z-index:100050;overflow:auto;background:#1e1b4b;padding:14px 14px 40px;display:none';
      document.body.appendChild(ov);
      s.querySelector('.top-nav-home').onclick = function () {
        ov.classList.add('an-out');
        setTimeout(function () { ov.style.display = 'none'; ov.classList.remove('an-out'); sync(); }, 200);
      };
    }
    ov.classList.remove('an-out'); ov.appendChild(s); s.style.cssText = 'display:block;max-width:500px;margin:0 auto';
    ov.style.display = 'block'; ov.scrollTop = 0;
    ulang(ov, 'an-on'); ulang($('an-list'), 'an-anim', 700);
  };
  window.gqJum = function () {
    try { localStorage.setItem('gq_an_n', H.length); } catch (x) { }
    var e = $('an-kartu-n'); if (e) e.textContent = H.length + ' laporan murid tersimpan';
  };
  window.gqJum();

  /* tombol di layar Latihan Kuis */
  var hm = $('gq-home'), hero = hm && hm.querySelector('.gq-hero');
  if (hero && !$('btn-analisis')) {
    var b = document.createElement('button');
    b.id = 'btn-analisis'; b.type = 'button'; b.className = 'gq-btn gq-btn-sec'; b.style.marginBottom = '12px'; b.onclick = window.bukaAnalisis;
    hero.parentNode.insertBefore(b, hero.nextSibling); upd();
  }
})();
