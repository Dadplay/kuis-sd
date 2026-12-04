(function () {
  var E = 'cubic-bezier(.2,.8,.2,1)';
  var st = document.createElement('style');
  st.textContent =
    '@keyframes a-fade{from{opacity:0}}' +
    '@keyframes a-up{from{transform:translateY(100%)}}' +
    '@keyframes a-pop{from{opacity:0;transform:scale(.92)}}' +
    '@keyframes a-rise{from{opacity:0;transform:translateY(16px)}}' +
    '@keyframes a-drop{from{opacity:0;transform:translateY(-8px) scale(.96)}}' +
    '*{-webkit-tap-highlight-color:transparent}' +
    'button,label{transition:scale .12s ease-out}' +
    'button:active,label:active{scale:.95}' +
    '.a-ov{animation:a-fade .2s ease-out}' +
    '.a-sheet>*{animation:a-up .3s ' + E + '}' +
    '.a-dlg>*{animation:a-pop .22s ' + E + '}' +
    '.a-pg{animation:a-rise .25s ease-out}' +
    '.gq-menu-kelola-box{animation:a-drop .18s ease-out;transform-origin:top right}' +
    '#box-impor-dek{animation:a-rise .22s ease-out}' +
    '@keyframes a-fold{from{opacity:0;transform:translateY(-6px)}}' +
    '[data-bacabody],[data-edmbody],button[onclick*="toggleBilahMateri"]+*{animation:a-fold .2s ease-out}' +
    '.a-swap>*{animation:a-rise .25s ease-out backwards}' +
    '.a-swap>:nth-child(2){animation-delay:.04s}.a-swap>:nth-child(3){animation-delay:.08s}.a-swap>:nth-child(n+4){animation-delay:.12s}' +
    '[style*="backdrop-filter"]{backdrop-filter:none!important}' +
    '@keyframes a-new{from{opacity:0;transform:translateY(10px) scale(.98)}}' +
    '@keyframes a-bump{50%{transform:scale(1.2)}}' +
    '.a-new{animation:a-new .3s ' + E + ' backwards}' +
    '.a-lipat{animation:a-fold .22s ease-out}' +
    '.a-bump{animation:a-bump .25s ease-out}' +
    '.ks-sheet.on,.jr-sheet.on{animation:a-fade .2s ease-out}' +
    '.ks-sheet.on>.ks-sheetbox,.jr-sheet.on>.jr-sheetbox{animation:a-up .3s ' + E + '}' +
    '#gq-kisi #ks-toast,#gq-jurnal #jr-toast{transform:translateY(14px) scale(.97);transition:opacity .2s,transform .28s ' + E + '}' +
    '#gq-kisi #ks-toast.on,#gq-jurnal #jr-toast.on{transform:none}' +
    'summary{transition:opacity .12s}summary:active{opacity:.7}' +
    'input,textarea,select{transition:border-color .15s,box-shadow .15s}' +
    '@media(prefers-reduced-motion:reduce){.a-ov,.a-ov>*,.a-swap>*,.gq-menu-kelola-box,#box-impor-dek,[data-bacabody],[data-edmbody],.a-new,.a-lipat,.a-bump,.ks-sheet.on,.ks-sheet.on>.ks-sheetbox,.jr-sheet.on,.jr-sheet.on>.jr-sheetbox{animation:none!important}}';
  document.head.appendChild(st);

  // Pembantu animasi kecil, dipanggil dari kisi.js dan jurnal2.js
  // gqMuncul: elemen baru muncul pelan (bisa satu elemen atau banyak, berurutan)
  window.gqMuncul = function (els) {
    if (!els) return;
    els = els.nodeType ? [els] : Array.prototype.slice.call(els);
    els.forEach(function (el, n) {
      if (!el || !el.classList) return;
      el.style.animationDelay = Math.min(n, 8) * 35 + 'ms';
      el.classList.add('a-new');
      setTimeout(function () { el.classList.remove('a-new'); el.style.animationDelay = ''; }, 700);
    });
  };
  // gqDenyut: angka berdenyut sebentar saat berubah
  window.gqDenyut = function (el) {
    if (!el) return;
    el.classList.remove('a-bump'); void el.offsetWidth; el.classList.add('a-bump');
    setTimeout(function () { el.classList.remove('a-bump'); }, 400);
  };
  // gqLipat: isi kartu turun pelan saat dibuka
  window.gqLipat = function (el) {
    if (!el || !el.classList) return;
    el.classList.add('a-lipat');
    setTimeout(function () { el.classList.remove('a-lipat'); }, 350);
  };

  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        var c = getComputedStyle(n);
        if (c.position !== 'fixed' || c.display === 'none') return;
        var big = n.offsetWidth > innerWidth * .9 && n.offsetHeight > innerHeight * .9;
        var flex = c.display === 'flex';
        var k = !big ? (c.transform === 'none' ? 'a-pg' : '') :
          flex && c.alignItems === 'flex-end' ? 'a-sheet' :
          flex && c.alignItems === 'center' ? 'a-dlg' : 'a-pg';
        if (!k) return;
        var t = k === 'a-pg' ? ['a-pg'] : ['a-ov', k];
        n.classList.add.apply(n.classList, t);
        setTimeout(function () { n.classList.remove.apply(n.classList, t); }, 450);
      });
    });
  }).observe(document.body, { childList: true });

  // Pindah halaman di dalam layar yang sama (dek, subdek, game, bank soal, bank gambar, materi)
  var tap = 0, wadah = '.gq-screen,#deck-list-container,#ed-materi-list,#bk-daftar-soal,#bk-daftar-gambar';
  var swap = new MutationObserver(function (ms) {
    if (Date.now() - tap > 600) return;
    ms.forEach(function (m) {
      var t = m.target;
      t.classList.add('a-swap');
      setTimeout(function () { t.classList.remove('a-swap'); }, 500);
    });
  });
  // Flashcard: kotak "Siswa yang Sedang Belajar" langsung tampil, tidak menunggu pemeriksaan 0,4 detik
  var fc = new MutationObserver(function () {
    var d = document.getElementById('gq-fc-dek');
    if (d.classList.contains('gq-active') && !document.getElementById('up-dd-anggota-fc') && window.sinkronDropdownAnggota) window.sinkronDropdownAnggota();
  });
  function pasang() {
    var d = document.getElementById('gq-fc-dek');
    if (d && !d._f) { d._f = 1; fc.observe(d, { childList: true, attributes: true, attributeFilter: ['class'] }); }
    document.querySelectorAll(wadah).forEach(function (e) {
      if (!e._a) { e._a = 1; swap.observe(e, { childList: true }); }
    });
  }
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[class*="chips"]');
    tap = c ? 0 : Date.now();   // menekan chip (Urut, Memori, dll) tidak menggeser layar
    pasang();
    if (c) {   // barisan chip tetap di posisi geser semula setelah digambar ulang
      var all = document.querySelectorAll('[class*="chips"]'), i = Array.prototype.indexOf.call(all, c), x = c.scrollLeft;
      Promise.resolve().then(function () {
        var n = document.querySelectorAll('[class*="chips"]')[i];
        if (n) n.scrollLeft = x;
      });
    }
  }, true);
  var app = document.getElementById('gq-app');
  if (app) new MutationObserver(pasang).observe(app, { childList: true });
  pasang();
})();
