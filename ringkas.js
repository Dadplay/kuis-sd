(function () {
  var C = '#deck-list-container>.beranda-card';
  var st = document.createElement('style');
  st.textContent =
    '#gq-modal-ekspor-dek{z-index:100030!important}' +
    C + '{display:grid!important;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;align-items:center;padding:10px 12px!important;margin-bottom:8px!important;border-radius:16px!important;cursor:pointer}' +
    C + ':active{filter:brightness(.96)}' +
    C + '>div:first-child{grid-column:1;grid-row:2;display:flex!important;justify-content:flex-start!important;flex-wrap:wrap;gap:4px 8px;margin:0!important}' +
    C + '>.beranda-title{grid-column:1;grid-row:1;margin:0 0 3px!important;font-size:15px!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    C + '>.beranda-actions{grid-column:2;grid-row:1/span 2;display:flex;margin:0!important}' +
    C + '>div:not(:first-child):not(.beranda-title):not(.beranda-actions){display:none!important}' +
    C + ' .rk-h{display:none!important}' +
    '.rk-dot{width:44px;height:44px;border:none;border-radius:14px;background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;font-weight:900;cursor:pointer;padding:0}';
  document.head.appendChild(st);

  var L = [
    [/mainkanSemua/, '🔥 Mainkan Semua'], [/kelolaKunci/, '🔑 Kunci / PIN'],
    [/btn-ekspor-dek-utuh|eksporSatu/, '📤 Ekspor Dek'], [/bagikanPaket/, '📤 Bagikan Kode'],
    [/unduhFilePaket/, '💾 Unduh File'], [/bukaModalMateri/, '📖 Materi'],
    [/Riwayat/, '🏆 Riwayat Skor'], [/bukaEditor|bukaFormDekUtama|kelolaSubdekFolder/, '✏️ Edit'],
    [/duplikat/, '📋 Duplikat'], [/pindah/i, '📦 Pindahkan'], [/hapus/i, '🗑️ Hapus']
  ];
  var lama = function (b) { return !b.dataset.rkMine && /^[⋮︙⋯…]$/.test(b.textContent.trim()); };
  var daftar = function (card) {
    return [].slice.call(card.querySelectorAll('button')).filter(function (b) { return !b.dataset.rkMine && !lama(b); });
  };
  function nama(b) {
    var k = (b.getAttribute('onclick') || '') + ' ' + b.className + ' ' + b.title;
    for (var i = 0; i < L.length; i++) if (L[i][0].test(k)) return L[i][1];
    return b.title || b.textContent.trim();
  }

  function rapikan() {
    document.querySelectorAll(C).forEach(function (card) {
      var a = card.querySelector('.beranda-actions');
      if (!a) return;
      if (!a.querySelector('[data-rk-mine]')) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'rk-dot'; d.textContent = '⋮'; d.dataset.rkMine = 1;
        a.appendChild(d);
      }
      [].forEach.call(card.querySelectorAll('button'), function (b) { b.classList.toggle('rk-h', !b.dataset.rkMine); });
    });
  }

  function sheet(card) {
    var ov = document.createElement('div'), box = document.createElement('div'), h = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:100040;display:flex;align-items:flex-end;justify-content:center;';
    box.style.cssText = 'width:100%;max-width:500px;background:#fff;color:#1e1b4b;border-radius:22px 22px 0 0;padding:12px 14px 16px;max-height:75vh;overflow:auto;';
    h.style.cssText = 'font-weight:900;font-size:14px;color:#312e81;margin:2px 4px 8px;';
    h.textContent = (card.querySelector('.beranda-title') || {}).textContent.trim();
    box.appendChild(h);
    function baris(teks, fn, merah) {
      var r = document.createElement('button');
      r.type = 'button'; r.textContent = teks;
      r.style.cssText = 'display:block;width:100%;text-align:left;padding:13px 12px;margin-bottom:4px;border:none;border-radius:12px;background:#f1f5f9;font-size:14px;font-weight:700;color:' + (merah ? '#dc2626' : '#1e1b4b') + ';';
      r.onclick = function () { ov.remove(); if (fn) fn(); };
      box.appendChild(r);
    }
    daftar(card).slice(1).map(function (b) { return { b: b, t: nama(b) }; })
      .sort(function (x, y) { return /Hapus/.test(x.t) - /Hapus/.test(y.t); })
      .forEach(function (o) { baris(o.t, function () { o.b.click(); }, /Hapus/.test(o.t)); });
    baris('Tutup');
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    ov.appendChild(box);
    document.body.appendChild(ov);
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest(C);
    if (!card || e.target.closest('button,label,input,select,a')) return;
    if (card.querySelector('.up-cek-wrap')) return;
    var u = daftar(card)[0];
    if (u) u.click();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.rk-dot');
    if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    sheet(b.closest(C));
  }, true);

  var t;
  new MutationObserver(function () { cancelAnimationFrame(t); t = requestAnimationFrame(rapikan); })
    .observe(document.getElementById('deck-list-container') || document.body, { childList: true, subtree: true });
  rapikan();
})();
/* ===== TAMBAHAN: tombol Laporan (kanan atas) & Beranda (kiri atas) di layar hasil ===== */
(function () {
  var r = document.getElementById('gq-result'); if (!r || document.getElementById('rs-bar')) return;
  var st = document.createElement('style');
  st.textContent = '#gq-btn-report,#gq-result button[onclick*="bukaBeranda"]{display:none!important}' +
    '#rs-bar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;gap:8px;padding:8px 0}' +
    '#rs-bar button{background:rgba(255,255,255,.95);color:#312e81;border:none;border-radius:999px;padding:9px 14px;font-size:12.5px;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,.22);cursor:pointer}';
  document.head.appendChild(st);
  var bar = document.createElement('div'); bar.id = 'rs-bar';
  [['🏠 Beranda', '#gq-result button[onclick*="bukaBeranda"]'], ['📄 Laporan', '#gq-btn-report']].forEach(function (x) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0];
    b.onclick = function () { var o = document.querySelector(x[1]); if (o) o.click(); };
    bar.appendChild(b);
  });
  r.insertBefore(bar, r.firstChild);
})();
/* ===== TAMBAHAN: tombol Kembali / Ulangi / Salin di bagian atas layar laporan ===== */
(function () {
  var r = document.getElementById('gq-report'); if (!r || document.getElementById('rp-bar')) return;
  var st = document.createElement('style');
  st.textContent = '#gq-btn-back,#gq-btn-again2,#gq-btn-copy{display:none!important}' +
    '#rp-bar{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px 0}' +
    '#rp-bar button{background:rgba(255,255,255,.95);color:#312e81;border:none;border-radius:999px;padding:9px 6px;font-size:12px;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,.22);cursor:pointer;white-space:nowrap}';
  document.head.appendChild(st);
  var bar = document.createElement('div'); bar.id = 'rp-bar';
  [['← Kembali', 'gq-btn-back'], ['🔄 Ulangi', 'gq-btn-again2'], ['📋 Salin', 'gq-btn-copy']].forEach(function (x) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0];
    b.onclick = function () { var o = document.getElementById(x[1]); if (o) o.click(); };
    bar.appendChild(b);
  });
  r.insertBefore(bar, r.firstChild);
})();
/* ===== PERBAIKAN: Nilai Murni langsung muncul saat layar hasil tampil ===== */
(function () {
  var hasil = document.getElementById('gq-result');
  if (!hasil) return;

  function tampilkanNilaiCepat() {
    if (!hasil.classList.contains('gq-active')) return;
    var acc = document.getElementById('gq-res-acc');
    var angka = acc ? parseInt(String(acc.textContent).replace(/[^0-9]/g, ''), 10) : 0;
    if (!isFinite(angka)) angka = 0;

    var lama = document.getElementById('gq-box-nilai-asli');
    if (lama) lama.remove();

    var panel = hasil.querySelector('.gq-panel, div');
    if (!panel || !panel.parentNode) return;

    var badge = document.createElement('div');
    badge.id = 'gq-box-nilai-asli';
    badge.style.cssText = 'background:linear-gradient(135deg,#059669,#10b981);color:#fff;border-radius:16px;padding:12px 16px;margin:10px 0;text-align:center;box-shadow:0 6px 16px rgba(16,185,129,0.25);';
    badge.innerHTML =
      '<div style="font-size:11px;font-weight:800;letter-spacing:0.5px;opacity:0.9;">📝 NILAI MURNI UJIAN (SKALA 0–100)</div>' +
      '<div style="font-size:28px;font-weight:900;line-height:1.2;">' + angka + '</div>';
    panel.parentNode.insertBefore(badge, panel.nextSibling);
  }

  new MutationObserver(tampilkanNilaiCepat)
    .observe(hasil, { attributes: true, attributeFilter: ['class'] });
})();