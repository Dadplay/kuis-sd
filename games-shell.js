/* ===== GAME SHELL : kerangka halaman daftar game, dipakai semua game =====
   Atas: bar jejak + tombol kembali. Tengah: hero (lanjutkan / main acak), cari & urut, kartu game.
   Kiri: panel sticky (jejak, hero, aksi). Kanan: dek & game 3 kolom (Impor, Dek, +, Riwayat, Ekspor). Aksi kartu lain ada di lembar bawah (⋮).
   Dipakai: html = GameShell.daftar({ns:'Spinner', ...}). Tidak menyentuh area bermain. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ST = {};
  function st(ns) { return ST[ns] || (ST[ns] = { u: 'baru', q: '', tab: 'milik', play: 'main', ids: [], t: {} }); }
  function last(ns) { try { return localStorage.getItem('gs_last_' + ns) || ''; } catch (e) { return ''; } }

  var css = [
    '.gs{margin:0 auto;padding-bottom:24px;color:var(--k-tx,#1e1b4b);display:grid;grid-template-columns:272px minmax(0,1fr);gap:16px;align-items:start}.gs-main{min-width:0;padding-top:50px}.gs-side{position:sticky;top:10px;display:flex;flex-direction:column;gap:12px;min-width:0}',
    '.gq-app:has(.gq-active .gs){max-width:none!important}',
    '.gs button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.gs button:focus-visible,.gs input:focus-visible{outline:3px solid var(--k-ac,#4f46e5);outline-offset:2px}',
    '.gs-top{display:flex;align-items:center;gap:10px;padding:0}',
    '.gs-back{flex:none;width:44px;height:44px;border-radius:14px;border:1px solid var(--k-line);background:var(--k-s1);color:var(--k-tx);font-size:18px;font-weight:900}',
    '.gs-crumb{min-width:0;font-size:12px;font-weight:800;color:var(--k-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.gs-hero{position:relative;overflow:hidden;border-radius:26px;padding:18px;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:var(--k-shadow)}',
    '.gs-hero::after{content:attr(data-i);position:absolute;right:-6px;top:-18px;font-size:118px;line-height:1;opacity:.14;pointer-events:none}',
    '.gs-hh{display:flex;align-items:center;gap:12px;position:relative}',
    '.gs-ic{flex:none;width:54px;height:54px;border-radius:17px;display:grid;place-items:center;font-size:30px;background:rgba(255,255,255,.2)}',
    '.gs-hh h2{margin:0;font-size:23px;font-weight:900;line-height:1.1;word-break:break-word;color:#fff}',
    '.gs-hh p{margin:3px 0 0;font-size:12px;opacity:.88;color:#fff}',
    '.gs-st{display:flex;gap:8px;margin:14px 0;position:relative}',
    '.gs-st div{flex:1;background:rgba(255,255,255,.18);border-radius:14px;padding:8px 4px;text-align:center}',
    '.gs-st b{display:block;font-size:19px;font-weight:900;color:#fff}.gs-st span{font-size:10.5px;font-weight:700;opacity:.88;color:#fff}',
    '.gs-cta{display:flex;gap:8px;position:relative}',
    '.gs-go{flex:1;min-width:0;min-height:58px;border:0;border-radius:18px;background:#fff;color:var(--c2);text-align:left;padding:8px 16px;box-shadow:0 5px 0 rgba(0,0,0,.18)}',
    '.gs-go:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.18)}',
    '.gs-go small{display:block;font-size:10.5px;font-weight:800;opacity:.7}.gs-go b{display:block;font-size:16px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.gs-dice{flex:none;width:58px;border:0;border-radius:18px;background:rgba(255,255,255,.22);color:#fff;font-size:26px}',
    '.gs-tb{display:flex;flex-direction:column;gap:8px;margin:14px 0 4px}',
    '.gs-q{width:100%;box-sizing:border-box;min-height:46px;padding:0 14px;border-radius:14px;border:1.5px solid var(--k-line);background:var(--k-s1);color:var(--k-tx);font:inherit;font-size:14px}',
    '.gs-sort{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}',
    '.gs-chip{flex:none;min-height:36px;padding:0 14px;border-radius:99px;border:1px solid var(--k-line);background:var(--k-s1);color:var(--k-mut);font-size:12.5px;font-weight:800}',
    '.gs-chip.on{background:var(--k-ac);border-color:var(--k-ac);color:#fff}',
    '.gs-sec{display:flex;align-items:center;gap:8px;margin:18px 2px 8px;font-size:12.5px;font-weight:900;color:var(--k-mut);letter-spacing:.3px}',
    '.gs-sec::after{content:"";flex:1;height:1px;background:var(--k-line)}',
    '.gs-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
    '.gs-dk{display:flex;align-items:center;gap:10px;padding:12px;border-radius:18px;background:var(--k-s1);border:1px solid var(--k-line);box-shadow:var(--k-shadow);cursor:pointer;min-height:44px}',
    '.gs-dk .e{font-size:26px}.gs-dk .t{flex:1;min-width:0;font-weight:900;font-size:14.5px;word-break:break-word;color:var(--k-strong)}.gs-dk .t small{display:block;font-size:11px;font-weight:700;color:var(--k-mut);margin-top:2px}',
    '.gs-more{flex:none;width:44px;height:44px;border:0;border-radius:12px;background:var(--k-acsoft);color:var(--k-ac2);font-size:22px;font-weight:900;line-height:1}',
    '.gs-gm{padding:14px;border-radius:20px;background:var(--k-s1);border:1px solid var(--k-line);border-left:5px solid var(--c1);box-shadow:var(--k-shadow);animation:gs-in .35s ease both}',
    '.gs-gh{display:flex;align-items:flex-start;gap:8px}',
    '.gs-gt{font-weight:900;font-size:16px;line-height:1.25;word-break:break-word;color:var(--k-strong)}',
    '.gs-gmeta{font-size:11.5px;color:var(--k-mut);margin-top:3px;line-height:1.45}',
    '.gs-bd{display:inline-block;margin-top:6px;padding:3px 10px;border-radius:99px;background:var(--g-warnbg,#fef3c7);color:var(--g-warn,#b45309);font-size:11px;font-weight:900}',
    '.gs-star{flex:none;width:44px;height:44px;margin:-6px -6px 0 0;border:0;background:none;font-size:24px;color:var(--k-mut)}.gs-star.on{color:#f59e0b}',
    '.gs-ga{display:flex;gap:8px;margin-top:12px}',
    '.gs-play{flex:1;min-height:50px;border:0;border-radius:15px;background:linear-gradient(135deg,var(--c1),var(--c2));color:#fff;font-size:15px;font-weight:900;box-shadow:0 4px 0 rgba(0,0,0,.2)}',
    '.gs-play:active{transform:translateY(2px);box-shadow:0 2px 0 rgba(0,0,0,.2)}',
    '.gs-nol,.gs-kosong{display:none;text-align:center;padding:26px 16px;border-radius:20px;background:var(--k-s1);border:1px dashed var(--k-line);color:var(--k-mut);font-size:13px;line-height:1.6;margin-top:12px}',
    '.gs-kosong{display:block}.gs-kosong .e{font-size:46px;display:block;margin-bottom:6px}',
    '.gs-dock{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:8px;border-radius:22px;background:var(--k-s1);border:1px solid var(--k-line);box-shadow:var(--k-shadow)}',
    '.gs-db{border:0;background:none;color:var(--k-tx);min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:800;border-radius:14px}',
    '.gs-db:active{background:var(--k-acsoft)}.gs-db i{font-style:normal;font-size:21px;line-height:1}.gs-db:disabled{opacity:.35}',
    '.gs-fab{grid-column:1/-1;min-height:52px;margin-bottom:4px;border-radius:16px;border:0;background:linear-gradient(135deg,var(--c1),var(--c2));color:#fff;font-size:16px;font-weight:900;box-shadow:0 4px 0 rgba(0,0,0,.2)}',
    '.gs-fab:active{transform:translateY(2px);box-shadow:0 2px 0 rgba(0,0,0,.2)}',
    '@media (max-width:1000px){.gs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media (max-width:680px){.gs{grid-template-columns:1fr;gap:0}.gs-side{position:static;margin-bottom:6px}.gs-main{padding-top:0}.gs-top{padding-right:54px}.gs-dock{grid-template-columns:repeat(4,1fr)}.gs-grid{grid-template-columns:1fr}}',
    '#gs-sheet{position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.6);display:flex;align-items:flex-end;justify-content:center}',
    '.gs-sh{width:100%;max-width:520px;box-sizing:border-box;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border-radius:26px 26px 0 0;padding:10px 14px calc(16px + env(safe-area-inset-bottom,0px));animation:gs-up .25s ease}',
    '.gs-grip{display:block;width:40px;height:5px;border-radius:9px;background:var(--k-line);margin:0 auto 10px}',
    '.gs-sht{text-align:center;font-weight:900;font-size:15px;margin-bottom:8px;word-break:break-word;color:var(--k-strong,#0f172a)}',
    '.gs-row{display:flex;align-items:center;gap:14px;width:100%;min-height:52px;border:0;background:none;color:var(--k-tx,#1e1b4b);border-radius:14px;padding:0 12px;font-size:15px;font-weight:800;text-align:left}',
    '.gs-row i{font-style:normal;font-size:22px;width:28px;text-align:center}.gs-row:active{background:var(--k-acsoft)}.gs-row.x{color:var(--g-bad,#dc2626)}',
    '@keyframes gs-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes gs-up{from{transform:translateY(40px);opacity:.5}to{transform:none;opacity:1}}',
    '.dl-seg{--sg-bg:var(--k-acsoft,#eef2ff);--sg-th:var(--k-ac,#4f46e5);--sg-tx:var(--k-mut,#64748b);--sg-on:#fff;position:relative;isolation:isolate;display:grid;grid-template-columns:1fr 1fr;padding:4px;margin:0 0 14px;border-radius:20px;background:var(--sg-bg)}',
    '.dl-seg.dk{--sg-bg:rgba(255,255,255,.16);--sg-th:#fff;--sg-tx:rgba(255,255,255,.88);--sg-on:#312e81}',
    '.dl-seg::before{content:"";position:absolute;z-index:-1;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:16px;background:var(--sg-th);box-shadow:0 4px 12px rgba(0,0,0,.22);transition:transform .3s cubic-bezier(.3,1.4,.5,1)}',
    '.dl-seg[data-on=unduh]::before{transform:translateX(100%)}',
    '.dl-seg button{min-height:48px;border:0;border-radius:16px;background:none;color:var(--sg-tx);font-family:inherit;font-size:13.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .2s}',
    '.dl-seg button[aria-selected=true]{color:var(--sg-on)}',
    '.dl-seg b{min-width:22px;padding:3px 7px;border-radius:99px;background:#f59e0b;color:#fff;font-size:11px;line-height:1.2;text-align:center}',
    '.dl-kosong{text-align:center;padding:28px 18px;border-radius:22px;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border:1.5px dashed var(--k-line,#c7d2fe);font-size:13px;line-height:1.6}',
    '.dl-kosong .e{display:block;font-size:48px;margin-bottom:4px;animation:dl-bob 2.4s ease-in-out infinite}.dl-kosong b{font-size:15px}',
    '.dl-kosong button{display:block;margin:14px auto 0;min-height:46px;padding:0 20px;border:0;border-radius:14px;background:var(--k-ac,#4f46e5);color:#fff;font-family:inherit;font-weight:800;font-size:13.5px;cursor:pointer}',
    '.gs-bd.dl{background:var(--k-acsoft,#eef2ff);color:var(--k-ac2,#4338ca);margin-right:6px}',
    '@keyframes dl-bob{50%{transform:translateY(-7px)}}',
    '@media (prefers-reduced-motion:reduce){.gs-gm,.gs-sh,.dl-kosong .e{animation:none}.dl-seg::before{transition:none}}'
  ].join('');
  var el = document.createElement('style'); el.textContent = css; document.head.appendChild(el);

  function seg(on, n, fn, gelap) {
    return '<div class="dl-seg' + (gelap ? ' dk' : '') + '" data-on="' + on + '" role="tablist">' +
      [['milik', '📚 Milikku', 0], ['unduh', '📥 Diunduh', n]].map(function (x) {
        return '<button type="button" role="tab" aria-selected="' + (on === x[0]) + '" onclick="' + fn + "'" + x[0] + "')\">" + x[1] + (x[2] ? '<b>' + x[2] + '</b>' : '') + '</button>';
      }).join('') + '</div>';
  }
  function kosongUnduh() {
    return '<div class="dl-kosong"><span class="e">📥</span><b>Belum ada unduhan</b><br>Kuis dan game dari Discover atau tautan gurumu tersimpan di sini, terpisah dari buatanmu.<button type="button" onclick="window.bukaDiscover&&bukaDiscover()">🔎 Jelajahi Discover</button></div>';
  }

  function daftar(o) {
    var ns = o.ns, S = st(ns), A = window[ns] || {}, q = S.q.toLowerCase().trim(), n = o.games.length;
    S.play = o.play || 'main'; S.ids = o.games.map(function (g) { return g.id; }); S.t = {};
    o.games.forEach(function (g) { S.t[g.id] = g.judul; });
    var J = function (f, id) { return "GameShell.aksi('" + ns + "','" + f + "'" + (id ? ",'" + id + "'" : '') + ')'; };
    var dl = window.GQ_UNDUHAN || function () { return ''; }, isU = function (g) { return !!dl(ns, g.judul); }, seg0 = !o.inDek,
      nU = seg0 ? o.games.filter(isU).length : 0, tU = seg0 && S.tab === 'unduh',
      src = seg0 ? o.games.filter(function (g) { return isU(g) === tU; }) : o.games, m = src.length;
    var L = src.slice().reverse();
    if (S.u === 'nama') L.sort(function (a, b) { return a.judul.localeCompare(b.judul); });
    else if (S.u === 'rekor') L.sort(function (a, b) { return (b.rek || 0) - (a.rek || 0); });
    L = L.filter(function (g) { return g.pin; }).concat(L.filter(function (g) { return !g.pin; }));
    var tampil = L.filter(function (g) { return !q || g.judul.toLowerCase().indexOf(q) >= 0; });
    var lg = o.games.filter(function (g) { return g.id === last(ns); })[0];
    var go = lg ? ['Lanjutkan bermain', esc(lg.judul) + ' ▶', "GameShell.main('" + ns + "','" + lg.id + "')"]
      : n ? ['Belum tahu mau main apa?', '🎲 Main Acak', "GameShell.acak('" + ns + "')"]
      : ['Belum ada game', '➕ Buat Game Pertama', J('edit')];
    var chips = [['baru', 'Terbaru'], ['nama', 'A-Z']].concat(o.rekor ? [['rekor', 'Rekor']] : []);
    var db = function (ic, tx, fn, off) { return '<button type="button" class="gs-db" onclick="' + fn + '"' + (off ? ' disabled' : '') + '><i>' + ic + '</i>' + tx + '</button>'; };

    return '<div class="gs" id="gs-' + ns + '" style="--c1:' + o.c[0] + ';--c2:' + o.c[1] + '">' +
      '<aside class="gs-side"><div class="gs-top"><button type="button" class="gs-back" aria-label="Kembali" onclick="' + o.back + '">←</button><div class="gs-crumb">' + esc(o.crumb) + '</div></div>' +
      '<section class="gs-hero" data-i="' + o.ikon + '"><div class="gs-hh"><div class="gs-ic">' + o.ikon + '</div><div style="min-width:0;"><h2>' + esc(o.judul) + '</h2><p>' + esc(o.sub) + '</p></div></div>' +
      '<div class="gs-st">' + o.stat.map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
      '<div class="gs-cta"><button type="button" class="gs-go" onclick="' + go[2] + '"><small>' + go[0] + '</small><b>' + go[1] + '</b></button>' +
      (lg && n > 1 ? '<button type="button" class="gs-dice" aria-label="Main acak" onclick="GameShell.acak(\'' + ns + '\')">🎲</button>' : '') + '</div></section>' +
      '<nav class="gs-dock" aria-label="Aksi cepat"><button type="button" class="gs-fab" aria-label="Game baru" onclick="' + J('edit') + '">＋ Game Baru</button>' +
      db('📥', 'Impor', J('impor')) + db('📁', o.inDek ? 'Subdek' : 'Dek', J('dekBaru')) +
      db('📜', 'Riwayat', "RiwayatGame.buka('" + o.kode + "')") + db('📤', 'Ekspor', J('ekspor'), !(n > 1 || o.dek.length)) + '</nav></aside><div class="gs-main">' +
      (seg0 ? seg(S.tab, nU, "GameShell.tab('" + ns + "',") : '') +
      (m >= 3 ? '<div class="gs-tb"><input class="gs-q" type="search" placeholder="🔍 Cari game..." value="' + esc(S.q) + '" oninput="GameShell.cari(\'' + ns + '\',this.value)"><div class="gs-sort">' +
        chips.map(function (c) { return '<button type="button" class="gs-chip' + (S.u === c[0] ? ' on' : '') + '" onclick="GameShell.urut(\'' + ns + '\',\'' + c[0] + '\')">' + c[1] + '</button>'; }).join('') + '</div></div>' : '') +
      (o.dek.length && !tU ? '<div class="gs-sec">📂 DEK</div><div class="gs-grid">' + o.dek.map(function (d) {
        return '<div class="gs-dk" onclick="' + ns + ".bukaDek('" + d.id + '\')"><span class="e">📂</span><div class="t">' + esc(d.nama) + '<small>' + esc(d.info) + '</small></div>' +
          '<button type="button" class="gs-more" aria-label="Menu dek" onclick="event.stopPropagation();' + ns + ".menuDek('" + d.id + '\')">⋮</button></div>';
      }).join('') + '</div>' : '') +
      (m ? '<div class="gs-sec">' + (tU ? '📥 DIUNDUH' : '🎮 GAME') + ' (' + m + ')</div><div class="gs-grid">' + tampil.map(function (g) {
        return '<article class="gs-gm" data-t="' + esc(g.judul.toLowerCase()) + '"><div class="gs-gh"><div style="min-width:0;flex:1;"><div class="gs-gt">' + esc(g.judul) + '</div><div class="gs-gmeta">' + esc(g.meta) + '</div>' +
          (tU ? '<span class="gs-bd dl">📥 Dari Discover</span>' : '') + (g.badge ? '<span class="gs-bd">' + esc(g.badge) + '</span>' : '') + '</div>' +
          (A.pin ? '<button type="button" class="gs-star' + (g.pin ? ' on' : '') + '" aria-label="Sematkan" onclick="' + J('pin', g.id) + '">' + (g.pin ? '★' : '☆') + '</button>' : '') + '</div>' +
          '<div class="gs-ga"><button type="button" class="gs-play" onclick="GameShell.main(\'' + ns + '\',\'' + g.id + '\')">▶ Main</button>' +
          '<button type="button" class="gs-more" aria-label="Menu game" onclick="GameShell.more(\'' + ns + '\',\'' + g.id + '\')">⋮</button></div></article>';
      }).join('') + '</div><div class="gs-nol" id="gs-nol-' + ns + '"' + (tampil.length ? '' : ' style="display:block"') + '>🔎 Tidak ada game yang cocok.</div>'
        : (tU ? kosongUnduh() : o.dek.length ? '' : '<div class="gs-kosong"><span class="e">🌱</span>' + (o.inDek ? 'Dek ini masih kosong.' : 'Belum ada game.') + '<br>Tekan tombol <b>＋</b> di kiri untuk membuat yang pertama.</div>')) +
      '</div></div>';
  }

  function more(ns, id) {
    var A = window[ns]; if (!A) return;
    var it = [['edit', '✏️', 'Edit game'], ['duplikat', '📑', 'Duplikat game'], ['pindahGame', '📂', 'Pindahkan ke dek'], ['ekspor', '📤', 'Ekspor game ini'], ['hapus', '🗑️', 'Hapus', 'x']]
      .filter(function (x) { return typeof A[x[0]] === 'function'; });
    var o = $('gs-sheet'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'gs-sheet'; o.className = 'gq-tampil-selalu';
    o.innerHTML = '<div class="gs-sh"><i class="gs-grip"></i><div class="gs-sht">' + esc(st(ns).t[id] || '') + '</div>' +
      it.map(function (x) { return '<button type="button" class="gs-row ' + (x[3] || '') + '" data-f="' + x[0] + '"><i>' + x[1] + '</i>' + x[2] + '</button>'; }).join('') + '</div>';
    o.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('[data-f]') : null;
      if (b || e.target === o) { o.remove(); if (b) A[b.getAttribute('data-f')](id); }
    };
    document.body.appendChild(o);
  }

  window.GameShell = {
    daftar: daftar, more: more, seg: seg, kosong: kosongUnduh,
    tab: function (ns, v) { var s = st(ns), A = window[ns]; s.tab = v; s.q = ''; if (A && A.segar) A.segar(); },
    aksi: function (ns, f, id) { var A = window[ns]; if (A && A[f]) A[f](id); },
    main: function (ns, id) {
      try { localStorage.setItem('gs_last_' + ns, id); } catch (e) {}
      var A = window[ns], f = st(ns).play; if (A && A[f]) A[f](id);
    },
    acak: function (ns) { var d = st(ns).ids; if (d.length) window.GameShell.main(ns, d[Math.floor(Math.random() * d.length)]); },
    urut: function (ns, k) { st(ns).u = k; var A = window[ns]; if (A && A.segar) A.segar(); },
    cari: function (ns, v) {
      st(ns).q = v; v = v.toLowerCase().trim();
      var c = 0, r = $('gs-' + ns); if (!r) return;
      r.querySelectorAll('.gs-gm').forEach(function (e) { var ok = !v || e.getAttribute('data-t').indexOf(v) >= 0; e.style.display = ok ? '' : 'none'; if (ok) c++; });
      var k = $('gs-nol-' + ns); if (k) k.style.display = c ? 'none' : 'block';
    }
  };
})();

/* Asal layar: game / kuis yang dibuka dari Discover kembali ke Discover saat keluar (dan Beranda tidak kosong) */
(function () {
  var GAME = ['gq-games', 'gq-spinner', 'gq-tiles', 'gq-tembak', 'gq-tembaksalah', 'gq-susun', 'gq-memori', 'gq-kata', 'gq-tangga'];
  var KUIS = ['gq-start', 'gq-play', 'gq-result', 'gq-report'];
  var kini = '', asal = '', tunggu = 0;
  function dalam(x) { return GAME.indexOf(x) > -1 || KUIS.indexOf(x) > -1; }
  var jaga = 0, pulih = 0;
  /* pengaman layar hitam: bila layar aktif tidak tampil / kosong, buka Beranda utama */
  function jagaLayar() {
    clearTimeout(jaga);
    jaga = setTimeout(function () {
      var e = document.querySelector('.gq-screen.gq-active');
      if (e && e.getClientRects().length && e.getBoundingClientRect().height > 60) return;
      if (Date.now() - pulih < 2000) return; pulih = Date.now();
      if (typeof window.kembaliKeGerbang === 'function') window.kembaliKeGerbang();
      else if (typeof window.bukaDiscover === 'function') window.bukaDiscover();
    }, 350);
  }
  function cek() {
    tunggu = 0; jagaLayar();
    var e = document.querySelector('.gq-screen.gq-active'), id = e ? e.id : '';
    if (!id || id === kini) return;
    if (dalam(id)) { if (!dalam(kini)) asal = kini; } else asal = '';
    kini = id;
  }
  function keDiscover() {
    if (asal !== 'gq-discover' || typeof window.bukaDiscover !== 'function') return false;
    asal = ''; window.bukaDiscover(); return true;
  }
  function pasang() {
    new MutationObserver(function () { if (!tunggu) tunggu = requestAnimationFrame(cek); })
      .observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
    cek();
    ['RandomCard', 'Spinner', 'Tiles', 'Tembak', 'TembakSalah', 'Susun', 'Memori', 'KataAcak', 'Tangga'].forEach(function (ns) {
      var M = window[ns]; if (!M) return;
      ['keluar', 'keluarMain', 'ke'].forEach(function (f) {
        var asli = M[f]; if (typeof asli !== 'function') return;
        M[f] = function (a) {
          var r = asli.apply(this, arguments);
          if (f === 'keluar' || (f === 'keluarMain' && a === true) || (f === 'ke' && a === 'daftar')) keDiscover();
          return r;
        };
      });
    });
    /* tombol Beranda setelah kuis: dari Discover kembali ke Discover; kunci awal #gq-home dilepas agar tidak kosong */
    var asliB = window.bukaBeranda;
    window.bukaBeranda = function () {
      if (keDiscover()) { jagaLayar(); return; }
      jagaLayar();
      if (asliB) return asliB.apply(this, arguments);
    };
  }
  if (document.readyState === 'complete') pasang(); else window.addEventListener('load', pasang);
})();
