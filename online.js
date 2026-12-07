/* Berbagi dek lewat kode 6 huruf atau tautan (Firestore REST, tanpa login).
   Guru: tombol 📤 di halaman guru. Murid: kolom Impor Kuis atau tautan ?kode=XXXXXX. */
(function () {
  var P = 'kuis-sd-4b7f0', K = 'AIzaSyDwWL4xfrEBby_H7XnmM53NxGE7-DcU-LM';
  var B = 'https://firestore.googleapis.com/v1/projects/' + P + '/databases/(default)/documents/dek';
  var AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', RE = /^[A-HJKMNP-Z2-9]{6}$/;
  var BASE = location.origin + location.pathname.replace(/[^\/]*$/, '');
  var asliBagi = window.bagikanPaket, asliImpor = window.prosesImporDek;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function acak() { var a = new Uint32Array(6), s = ''; crypto.getRandomValues(a); for (var i = 0; i < 6; i++) s += AB[a[i] % AB.length]; return s; }
  /* ---------- login anonim (tanpa data pribadi): memberi setiap perangkat identitas pemilik ---------- */
  var KA = 'gq_auth_v1', tok = null, janji = null;
  function bacaA() { try { return JSON.parse(localStorage.getItem(KA)) || {}; } catch (e) { return {}; } }
  function simpanA(o) { try { localStorage.setItem(KA, JSON.stringify(o)); } catch (e) {} }
  function cekA(r) { if (!r.ok) throw new Error('auth ' + r.status); return r.json(); }
  function daftarA() {
    return fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) })
      .then(cekA).then(function (d) { simpanA({ rt: d.refreshToken, uid: d.localId }); return { t: d.idToken, uid: d.localId, exp: Date.now() + (parseInt(d.expiresIn, 10) || 3600) * 1000 }; });
  }
  function segarA(rt) {
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + K, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt) })
      .then(cekA).then(function (d) { simpanA({ rt: d.refresh_token, uid: d.user_id }); return { t: d.id_token, uid: d.user_id, exp: Date.now() + (parseInt(d.expires_in, 10) || 3600) * 1000 }; });
  }
  function token() {
    if (tok && tok.exp > Date.now() + 60000) return Promise.resolve(tok);
    if (janji) return janji;
    var rt = bacaA().rt;
    janji = (rt ? segarA(rt).catch(daftarA) : daftarA()).then(function (t) { tok = t; janji = null; return t; }, function () { janji = null; return null; });
    return janji;
  }
  /* fetch dengan identitas; jika login gagal, tetap dikirim tanpa identitas */
  function af(url, o) {
    return token().then(function (t) {
      o = o || {}; o.headers = Object.assign({}, o.headers);
      if (t) o.headers.Authorization = 'Bearer ' + t.t;
      return fetch(url, o);
    });
  }
  window.GQ_ONLINE = { B: B, K: K, BASE: BASE, acak: acak, token: token, af: af };
  function tb(id, t, abu) {
    return '<button type="button" id="' + id + '" style="display:block;width:100%;margin-top:10px;padding:13px;border:none;border-radius:14px;font-weight:800;font-size:14px;cursor:pointer;' +
      (abu ? 'background:#f1f5f9;color:#334155;' : 'background:linear-gradient(135deg,#4f46e5,#3730a3);color:#fff;') + '">' + t + '</button>';
  }
  function tutup() { var o = document.getElementById('gq-online-dlg'); if (o) o.remove(); }
  function dlg(isi) {
    tutup();
    var o = document.createElement('div');
    o.id = 'gq-online-dlg'; o.className = 'gq-tampil-selalu';
    o.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(15,23,42,.85);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    o.innerHTML = '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:360px;border-radius:22px;padding:20px;text-align:center;box-shadow:0 12px 28px rgba(0,0,0,.3);">' + isi + '</div>';
    o.onclick = function (e) { if (e.target === o) tutup(); };
    document.body.appendChild(o);
    return o;
  }
  function judulDlg(ikon, t, sub) {
    return '<div style="font-size:34px;">' + ikon + '</div><div style="font-weight:900;font-size:16px;color:#312e81;">' + t + '</div>' +
      (sub ? '<div style="font-size:12px;color:#64748b;margin-top:4px;line-height:1.4;">' + sub + '</div>' : '');
  }
  function pesan(ikon, t, sub) { var o = dlg(judulDlg(ikon, t, sub) + tb('go-ok', 'Tutup', 1)); o.querySelector('#go-ok').onclick = tutup; }
  function salin(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { pesan('📋', 'Tersalin', 'Tempel di WhatsApp atau chat.'); }, function () { prompt('Salin teks ini:', t); });
    else prompt('Salin teks ini:', t);
  }

  /* ---------- guru: kirim dek ---------- */
  function kirim(p, n) {
    var kode = acak();
    return token().then(function (t) {
      var fl = { judul: { stringValue: String(p.judul || '') }, data: { stringValue: JSON.stringify(p) }, dibuat: { timestampValue: new Date().toISOString() } };
      if (t) fl.uid = { stringValue: t.uid };
      return af(B + '?documentId=' + kode + '&key=' + K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fl }) });
    }).then(function (r) {
      if (r.ok) return kode;
      if ((r.status === 409 || r.status === 403) && n < 4) return kirim(p, n + 1);
      throw new Error('galat ' + r.status);
    });
  }
  function hasil(kode, judul) {
    var tautan = BASE + '?kode=' + kode;
    var teks = 'Kerjakan kuis "' + judul + '". Buka tautan ini: ' + tautan + ' atau masukkan kode ' + kode + ' di menu Impor Kuis.';
    var o = dlg(judulDlg('✅', 'Kuis siap dibagikan', 'Murid membuka tautan, atau memasukkan kode di menu Impor Kuis pada halaman umum.') +
      '<div style="font-size:34px;font-weight:900;letter-spacing:6px;color:#4f46e5;background:#eef2ff;border-radius:14px;padding:10px;margin-top:12px;">' + kode + '</div>' +
      tb('go-wa', '📲 Kirim lewat WhatsApp') + tb('go-salin', '📋 Salin pesan', 1) + tb('go-ok', 'Tutup', 1));
    o.querySelector('#go-wa').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank'); };
    o.querySelector('#go-salin').onclick = function () { salin(teks); };
    o.querySelector('#go-ok').onclick = tutup;
  }
  function bagi(p) {
    if (JSON.stringify(p).length > 290000) return pesan('⚠️', 'Dek terlalu besar', 'Kurangi gambar di dek ini, atau pakai Kode Panjang.');
    dlg(judulDlg('⏳', 'Mengirim…', ''));
    kirim(p, 0).then(function (k) { hasil(k, p.judul); }, function (e) {
      pesan('❌', 'Gagal membagikan', 'Periksa internet, lalu coba lagi. (' + (e && e.message || 'tidak diketahui') + ')');
    });
  }
  if (window.GQ_MODE === 'guru') {
    window.bagikanPaket = function (idx) {
      var p = daftarPaket[idx]; if (!p) return;
      var o = dlg(judulDlg('📤', 'Bagikan "' + esc(p.judul) + '"', 'Pilih cara berbagi dek ini.') +
        tb('go-online', '🌐 Bagikan Online (kode 6 huruf)') + tb('go-lama', '📋 Kode Panjang (tanpa internet)', 1) + tb('go-batal', 'Batal', 1));
      o.querySelector('#go-online').onclick = function () { bagi(p); };
      o.querySelector('#go-lama').onclick = function () { tutup(); if (asliBagi) asliBagi(idx); };
      o.querySelector('#go-batal').onclick = tutup;
    };
  }

  /* ---------- murid: ambil dek ---------- */
  function ambil(kode) {
    if (typeof window.GQ_DISCOVER_AMBIL === 'function') return window.GQ_DISCOVER_AMBIL(kode);
    dlg(judulDlg('⏳', 'Mengambil kuis…', ''));
    fetch(B + '/' + kode + '?key=' + K).then(function (r) {
      if (r.status === 404) throw new Error('nf');
      if (!r.ok) throw new Error('galat ' + r.status);
      return r.json();
    }).then(function (d) {
      var p = JSON.parse(d.fields.data.stringValue);
      if (p && p.tipe && Array.isArray(p.games) && window.GQ_TERIMA_GAME) { tutup(); return window.GQ_TERIMA_GAME(p, kode); }
      if (!p || !p.judul) throw new Error('data');
      p.uid = 'o_' + kode;
      if (daftarPaket.some(function (x) { return x.uid === p.uid; })) return pesan('ℹ️', 'Kuis ini sudah ada', 'Buka menu Latihan untuk memainkannya.');
      daftarPaket.push(p);
      tulisSimpanan('gq_paket_soal', daftarPaket);
      renderBeranda();
      if (typeof window.masukModeKuis === 'function') window.masukModeKuis();
      pesan('✅', 'Berhasil!', 'Kuis "' + esc(p.judul) + '" sudah masuk ke menu Latihan.');
    }).catch(function (e) {
      var m = e && e.message;
      if (m === 'nf') pesan('🔎', 'Kode tidak ditemukan', 'Periksa lagi kodenya (6 huruf dan angka) dan pastikan tidak salah ketik.');
      else pesan('❌', 'Gagal mengambil kuis', 'Periksa internet, lalu coba lagi. (' + (m || 'tidak diketahui') + ')');
    });
  }
  window.prosesImporDek = function () {
    var inp = document.getElementById('input-kode-dek');
    var t = inp ? inp.value.trim().toUpperCase().replace(/[\s-]/g, '') : '';
    if (RE.test(t)) { inp.value = ''; if (typeof tutupModalImpor === 'function') tutupModalImpor(); ambil(t); return; }
    if (asliImpor) asliImpor();
  };
  var kolom = document.getElementById('input-kode-dek');
  if (kolom) kolom.placeholder = 'Tempel kode KUIS-... atau ketik kode 6 huruf dari gurumu';

  /* tautan ?kode=XXXXXX membuka dan mengimpor otomatis */
  var m = /[?&]kode=([A-Za-z0-9]{6})/.exec(location.search);
  if (m) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    var k = m[1].toUpperCase();
    if (RE.test(k)) setTimeout(function () { ambil(k); }, 700);
  }
})();
