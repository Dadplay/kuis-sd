/* =====================================================================
   DISCOVER.JS : tab "Discover" di bar utama (di sebelah Beranda)
   - Murid & guru : lihat kuis dari guru lain, cari, saring, UNDUH ke menu Latihan
   - Guru         : POSTING kuis ke Discover, lalu BAGIKAN (WhatsApp / tautan / kode)
   Memakai Firestore yang sama dengan online.js (koleksi "dek"), jadi kode 6 huruf
   dan tautan ?kode=XXXXXX yang sudah ada tetap berfungsi.
   Dimuat SETELAH online.js dan bank.js.
   ===================================================================== */
(function () {
  'use strict';

  var KEY_CACHE = 'gq_discover_cache', KEY_SAYA = 'gq_discover_saya', KEY_NAMA = 'gq_discover_nama', KEY_GUNDUH = 'gq_discover_game_ok';
  var GURU = window.GQ_MODE === 'guru';
  var O = window.GQ_ONLINE || null;
  var items = [], memuat = false, galat = '', offline = false, terakhir = 0;
  var f = { q: '', kelas: '', mapel: '', jenis: '' };
  var sedangUnduh = {};

  /* game yang bisa diposting: tipe -> [objek window, nama, ikon, warna 1, warna 2] */
  var GAME = {
    RANDOMCARD_V1: ['RandomCard', 'Random Card', '💣', '#f43f5e', '#be123c'],
    SPINNER_V1: ['Spinner', 'Spinner', '🎡', '#8b5cf6', '#4f46e5'],
    TILES_V1: ['Tiles', 'Piano Kuis', '🎹', '#14b8a6', '#059669'],
    TEMBAK_V1: ['Tembak', 'Tembak Kuis', '🎯', '#f97316', '#e11d48'],
    TEMBAKSALAH_V1: ['TembakSalah', 'Tembak Salah', '✅', '#06b6d4', '#2563eb'],
    SUSUN_V1: ['Susun', 'Susun Kalimat', '🧩', '#ec4899', '#7c3aed'],
    MEMORI_V1: ['Memori', 'Memory', '🃏', '#fb7185', '#f97316'],
    KATAACAK_V1: ['KataAcak', 'Kata Acak', '🔤', '#0ea5e9', '#6366f1'],
    TANGGA_V1: ['Tangga', 'Ular Tangga', '🪜', '#22c55e', '#ca8a04'],
    MENARA_V1: ['Menara', 'Menara Kartu', '🏰', '#8b5cf6', '#f59e0b'],
    DUEL_V1: ['Duel', 'Duel Bos', '🐉', '#ef4444', '#6d28d9']
  };
  function adalahGame(x) { return /^game:/.test((x && x.jenis) || ''); }
  function infoGame(j) { return GAME[String(j || '').replace(/^game:/, '')] || null; }
  function sudahGame(kode) { return baca(KEY_GUNDUH, []).indexOf(kode) >= 0; }
  function cariItem(k) { for (var i = 0; i < items.length; i++) if (items[i].kode === k) return items[i]; return null; }
  function daftarGame() {
    var out = [];
    Object.keys(GAME).forEach(function (t) {
      var api = window[GAME[t][0]];
      if (api && api.gqDaftar) api.gqDaftar().forEach(function (g) { out.push({ tipe: t, id: g.id, judul: g.judul || 'Tanpa judul' }); });
    });
    return out;
  }
  function hitungGame(o) {
    var n = 0, g = (o.games || [])[0] || {};
    ['soal', 'pg', 'pgk', 'bs'].forEach(function (k) { if (typeof g[k] === 'string') n += g[k].split('\n').filter(function (l) { return l.trim(); }).length; });
    return n;
  }

  /* ---------- util ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function baca(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function paketSaya() { return Array.isArray(window.daftarPaket) ? window.daftarPaket : []; }
  function jumlahSoal(p) {
    try { if (typeof window.hitungGrupSoal === 'function') return window.hitungGrupSoal(p) || 0; } catch (e) {}
    return Array.isArray(p.soal) ? p.soal.length : 0;
  }
  function sudahUnduh(kode) { return paketSaya().some(function (x) { return x.uid === 'o_' + kode; }); }
  function daftarSaya() { return baca(KEY_SAYA, []); }
  function milikku(kode) { return daftarSaya().some(function (x) { return x.kode === kode; }); }
  function kunciPaket(p) { return String(p.judul || '') + '|' + String(p.mapel || ''); }

  function lalu(ms) {
    if (!ms) return '';
    var d = (Date.now() - ms) / 1000;
    if (d < 60) return 'baru saja';
    if (d < 3600) return Math.floor(d / 60) + ' menit lalu';
    if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
    if (d < 86400 * 7) return Math.floor(d / 86400) + ' hari lalu';
    try { return new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
  }

  var TEMA = [
    [/ipas|ipa\b|sains|alam/i, '🔬', '#0ea5a4', '#14b8a6'],
    [/mat/i, '➕', '#f59e0b', '#ea580c'],
    [/indonesia|bahasa/i, '📖', '#ec4899', '#e11d48'],
    [/inggris|english/i, '🌍', '#0ea5e9', '#2563eb'],
    [/ips|sosial/i, '🗺️', '#84cc16', '#16a34a'],
    [/pkn|pancasila|kewarga/i, '🇮🇩', '#ef4444', '#b91c1c'],
    [/agama|pai|islam/i, '🕌', '#10b981', '#047857'],
    [/seni|budaya|sbdp/i, '🎨', '#a855f7', '#7e22ce'],
    [/pjok|olahraga|jasmani/i, '⚽', '#f97316', '#c2410c'],
    [/daerah|jawa|sunda|minang/i, '🏮', '#eab308', '#a16207']
  ];
  function tema(mapel) {
    for (var i = 0; i < TEMA.length; i++) if (TEMA[i][0].test(mapel || '')) return TEMA[i];
    return [null, '📚', '#6366f1', '#7c3aed'];
  }
  var AVA = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6'];
  function warnaAva(s) { var h = 0; s = String(s || '?'); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return AVA[h % AVA.length]; }

  /* ---------- gaya ---------- */
  function pasangGaya() {
    if ($('gq-disc-css')) return;
    var st = document.createElement('style');
    st.id = 'gq-disc-css';
    st.textContent = `
#gq-discover{padding:8px 4px 140px;box-sizing:border-box;color:var(--k-tx,#1e1b4b)}
.dc-hero{position:relative;overflow:hidden;border-radius:26px;padding:16px 16px 14px;color:#fff;background:linear-gradient(135deg,#3730a3 0%,#6d28d9 52%,#c026d3 118%);box-shadow:0 16px 36px rgba(79,70,229,.34)}
.dc-hero::before{content:"";position:absolute;width:210px;height:210px;right:-70px;top:-90px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.34),rgba(255,255,255,0) 68%)}
.dc-hero::after{content:"";position:absolute;width:190px;height:190px;left:-80px;bottom:-110px;border-radius:50%;background:radial-gradient(circle,rgba(251,191,36,.38),rgba(251,191,36,0) 66%)}
.dc-spark{position:absolute;font-size:16px;opacity:.85;animation:dc-float 4.2s ease-in-out infinite;pointer-events:none}
.dc-top{position:relative;z-index:1;display:flex;align-items:flex-start;gap:12px}
.dc-ico{width:50px;height:50px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-size:27px;background:rgba(255,255,255,.2);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.3);flex:0 0 auto}
.dc-ttl{font-size:24px;font-weight:900;letter-spacing:-.6px;line-height:1.05}
.dc-sub{font-size:12.5px;opacity:.92;margin-top:4px;line-height:1.4;max-width:30em}
.dc-refresh{margin-left:auto;width:42px;height:42px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.16);color:#fff;font-size:18px;flex:0 0 auto;font-family:inherit}
.dc-refresh.putar span{display:inline-block;animation:dc-spin .8s linear infinite}
.dc-row{position:relative;z-index:1;display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap}
.dc-count{font-size:12px;font-weight:800;padding:8px 12px;border-radius:999px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.28)}
.dc-post{margin-left:auto;min-height:42px;padding:0 16px;border:none;border-radius:15px;background:#fff;color:#4338ca;font-weight:900;font-size:13px;font-family:inherit;box-shadow:0 8px 18px rgba(15,23,42,.25);display:flex;align-items:center;gap:7px;transition:transform .15s}
.dc-post:active{transform:scale(.96)}
.dc-sbar{position:sticky;top:6px;z-index:6;margin:14px 0 0;padding:2px;transition:transform .25s,opacity .25s}.dc-sbar.off{transform:translateY(-140%);opacity:0;pointer-events:none}
.dc-search{position:relative}
.dc-search input{width:100%;box-sizing:border-box;height:50px;border-radius:17px;border:1.5px solid var(--k-line,rgba(30,41,90,.14));background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);padding:0 44px 0 46px;font-size:15px;font-family:inherit;box-shadow:var(--k-shadow,0 4px 14px rgba(15,23,42,.08));outline:none;transition:border-color .15s,box-shadow .15s}
.dc-search input:focus{border-color:var(--k-ac,#4f46e5);box-shadow:0 0 0 4px var(--k-acsoft,rgba(79,70,229,.12))}
.dc-search .dc-si{position:absolute;left:16px;top:50%;transform:translateY(-50%);font-size:17px;pointer-events:none}
.dc-search .dc-sx{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:34px;height:34px;border:none;border-radius:50%;background:var(--k-s2,#f1f4fb);color:var(--k-mut,#5b6488);font-size:14px;display:none;font-family:inherit}
.dc-chips{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.dc-chips::-webkit-scrollbar{display:none}
.dc-chips:empty{display:none}
.dc-chip{flex:0 0 auto;min-height:38px;padding:0 14px;border-radius:999px;border:1.5px solid var(--k-line,rgba(30,41,90,.14));background:var(--k-s1,#fff);color:var(--k-mut,#5b6488);font-weight:800;font-size:12.5px;font-family:inherit;transition:all .15s}
.dc-chip.on{background:linear-gradient(135deg,#4f46e5,#7c3aed);border-color:transparent;color:#fff;box-shadow:0 6px 14px rgba(79,70,229,.32)}
.dc-info{margin:8px 2px 0;padding:10px 14px;border-radius:14px;font-size:12px;font-weight:700;line-height:1.4;background:rgba(245,158,11,.14);color:#b45309;border:1px solid rgba(245,158,11,.35)}
html[data-theme="dark"] .dc-info{color:#fcd34d}
#dc-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}
.dc-card{--a:#6366f1;--b:#7c3aed;position:relative;display:flex;flex-direction:column;border-radius:20px;background:var(--k-s1,#fff);border:1px solid var(--k-line,rgba(30,41,90,.14));box-shadow:var(--k-shadow,0 6px 18px rgba(15,23,42,.08));overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent;animation:dc-in .5s cubic-bezier(.2,.9,.3,1) both;animation-delay:calc(var(--i,0) * 45ms);transition:transform .15s,box-shadow .2s}
.dc-card:active{transform:scale(.975)}
html[data-theme="dark"] .dc-card{border-color:rgba(255,255,255,.09)}
.dc-ban{position:relative;height:74px;display:flex;align-items:flex-end;justify-content:flex-start;padding:0 12px 7px;box-sizing:border-box;background:linear-gradient(135deg,var(--a),var(--b));overflow:hidden}
.dc-ban::before{content:"";position:absolute;width:92px;height:92px;right:-26px;top:-44px;border-radius:50%;background:rgba(255,255,255,.2)}
.dc-ban::after{content:"";position:absolute;width:62px;height:62px;left:-18px;bottom:-36px;border-radius:50%;background:rgba(0,0,0,.14)}
.dc-emo{position:relative;z-index:1;font-size:30px;line-height:1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}
.dc-type{position:absolute;z-index:1;left:8px;top:8px;max-width:calc(100% - 56px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;font-weight:900;padding:3px 8px;border-radius:99px;background:rgba(0,0,0,.3);color:#fff}
.dc-more{position:absolute;z-index:2;right:4px;top:4px;width:36px;height:36px;border:none;border-radius:50%;background:rgba(0,0,0,.28);color:#fff;font-size:21px;font-weight:900;line-height:1;font-family:inherit;display:flex;align-items:center;justify-content:center;transition:background .15s,transform .12s}
.dc-more::after{content:"";position:absolute;inset:-4px}
.dc-more:active{transform:scale(.9);background:rgba(0,0,0,.5)}
.dc-cb{display:flex;flex-direction:column;gap:5px;padding:10px 11px 11px;flex:1;min-width:0}
.dc-name{font-size:14px;font-weight:900;line-height:1.25;color:var(--k-strong,#0f172a);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.dc-by{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--k-mut,#5b6488);font-weight:700;min-width:0}
.dc-ava{width:20px;height:20px;border-radius:50%;flex:0 0 auto;color:#fff;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center}
.dc-by span.t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-sub2{font-size:11px;font-weight:700;color:var(--k-mut,#5b6488);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-meta{display:flex;flex-wrap:wrap;gap:5px;margin-top:2px}
.dc-pill{font-size:10.5px;font-weight:800;padding:4px 8px;border-radius:999px;background:var(--k-acsoft,rgba(79,70,229,.10));color:var(--k-ac2,#4338ca)}
.dc-pill.baru{background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff}
.dc-pill.aku{background:rgba(16,185,129,.16);color:#047857}
html[data-theme="dark"] .dc-pill.aku{color:#6ee7b7}
.dc-go{margin-top:auto;min-height:40px;border:none;border-radius:13px;font-weight:900;font-size:12.5px;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:6px;background:linear-gradient(135deg,var(--a),var(--b));color:#fff;box-shadow:0 6px 14px -6px var(--a);transition:transform .12s}
.dc-go:active{transform:scale(.95)}
.dc-go[disabled]{opacity:.7}
.dc-go.ok{background:rgba(16,185,129,.16);color:#047857;box-shadow:none}
html[data-theme="dark"] .dc-go.ok{color:#6ee7b7}
.dc-seg{display:flex;gap:4px;padding:4px;border-radius:16px;background:var(--k-s2,#f1f4fb);margin-top:4px}
.dc-seg button{flex:1;min-height:42px;border:none;border-radius:12px;background:transparent;color:var(--k-mut,#5b6488);font-weight:900;font-size:13px;font-family:inherit;transition:all .15s}
.dc-seg button.on{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;box-shadow:0 6px 14px rgba(79,70,229,.35)}
.dc-seg button[disabled]{opacity:.4}
.dc-pop{position:fixed;z-index:100003;min-width:200px;padding:6px;border-radius:16px;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border:1px solid var(--k-line,rgba(30,41,90,.18));box-shadow:0 14px 36px rgba(0,0,0,.38);animation:dc-menu .16s cubic-bezier(.2,1.2,.4,1) both;transform-origin:top right}
.dc-pop button{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:0 12px;border:none;border-radius:11px;background:transparent;color:inherit;font-weight:800;font-size:13.5px;font-family:inherit;text-align:left}
.dc-pop button:active{background:var(--k-acsoft,rgba(79,70,229,.12))}
.dc-pop button.d{color:#dc2626}
html[data-theme="dark"] .dc-pop button.d{color:#fda4af}
.dc-pop i{font-style:normal;font-size:18px;width:24px;text-align:center}
@keyframes dc-menu{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:none}}
.dc-spin{display:inline-block;width:15px;height:15px;border-radius:50%;border:2.5px solid rgba(255,255,255,.4);border-top-color:#fff;animation:dc-spin .7s linear infinite}
.dc-sk{height:190px;border-radius:22px;background:linear-gradient(100deg,var(--k-s1,#fff) 30%,var(--k-s2,#f1f4fb) 50%,var(--k-s1,#fff) 70%);background-size:220% 100%;animation:dc-shine 1.3s linear infinite;border:1px solid var(--k-line,rgba(30,41,90,.14))}
.dc-empty{grid-column:1/-1;text-align:center;padding:38px 20px;border-radius:24px;background:var(--k-s1,#fff);border:1.5px dashed var(--k-line,rgba(30,41,90,.2));color:var(--k-mut,#5b6488)}
.dc-empty .e{font-size:52px;animation:dc-float 3.4s ease-in-out infinite;display:inline-block}
.dc-empty b{display:block;margin-top:8px;font-size:16px;color:var(--k-strong,#0f172a)}
.dc-empty p{margin:6px 0 14px;font-size:12.5px;line-height:1.5}
.dc-empty button{min-height:44px;padding:0 20px;border:none;border-radius:14px;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;font-weight:900;font-size:13px;font-family:inherit}
.dc-ov{position:fixed;inset:0;z-index:100001;background:rgba(10,12,35,.62);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;animation:dc-fade .2s both}
.dc-sheet{width:100%;max-width:520px;max-height:90vh;overflow-y:auto;box-sizing:border-box;background:var(--k-s1,#fff);color:var(--k-tx,#1e1b4b);border-radius:28px 28px 0 0;padding:10px 18px calc(20px + env(safe-area-inset-bottom,0px));animation:dc-up .3s cubic-bezier(.2,.9,.3,1) both;box-shadow:0 -12px 40px rgba(0,0,0,.35)}
.dc-grab{width:44px;height:5px;border-radius:9px;background:var(--k-line,rgba(30,41,90,.25));margin:2px auto 14px}
.dc-sh-t{font-size:19px;font-weight:900;color:var(--k-strong,#0f172a);display:flex;align-items:center;gap:10px}
.dc-sh-s{font-size:12.5px;color:var(--k-mut,#5b6488);margin:5px 0 14px;line-height:1.45}
.dc-lbl{display:block;font-size:12px;font-weight:800;color:var(--k-mut,#5b6488);margin:10px 0 5px}.dc-g2{display:flex;gap:8px}.dc-g2>div{flex:1;min-width:0}
.dc-in{width:100%;box-sizing:border-box;min-height:44px;border-radius:14px;border:1.5px solid var(--k-line,rgba(30,41,90,.18));background:var(--k-s2,#f1f4fb);color:var(--k-tx,#1e1b4b);padding:0 14px;font-size:15px;font-family:inherit;outline:none}
textarea.dc-in{padding:10px 14px;min-height:56px;resize:none;line-height:1.4}
.dc-in:focus{border-color:var(--k-ac,#4f46e5);box-shadow:0 0 0 4px var(--k-acsoft,rgba(79,70,229,.12))}
.dc-kel{display:flex;flex-wrap:wrap;gap:8px}
.dc-kel button{min-width:46px;min-height:42px;padding:0 13px;border-radius:13px;border:1.5px solid var(--k-line,rgba(30,41,90,.18));background:var(--k-s2,#f1f4fb);color:var(--k-mut,#5b6488);font-weight:800;font-size:13px;font-family:inherit}
.dc-kel button.on{background:linear-gradient(135deg,#4f46e5,#7c3aed);border-color:transparent;color:#fff}
.dc-sh-b{display:block;width:100%;min-height:50px;margin-top:10px;border:none;border-radius:16px;font-weight:900;font-size:14px;font-family:inherit}
.dc-sh-b.p{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;box-shadow:0 10px 22px rgba(79,70,229,.34)}
.dc-sh-b.g{background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;box-shadow:0 10px 22px rgba(22,163,74,.3)}
.dc-sh-b.s{background:var(--k-acsoft,rgba(79,70,229,.10));color:var(--k-ac2,#4338ca)}
.dc-sh-b.d{background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff}
.dc-kode{margin:14px 0 4px;text-align:center;font-size:36px;font-weight:900;letter-spacing:9px;padding:14px 0 14px 9px;border-radius:20px;color:#fff;background:linear-gradient(135deg,#4338ca,#7c3aed 60%,#c026d3);box-shadow:0 12px 26px rgba(79,70,229,.36)}
.dc-ok{width:78px;height:78px;margin:6px auto 8px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:38px;background:linear-gradient(135deg,#22c55e,#15803d);color:#fff;box-shadow:0 12px 26px rgba(22,163,74,.38);animation:dc-pop .55s cubic-bezier(.2,1.4,.4,1) both}
.dc-center{text-align:center}
#gq-disc-toast{position:fixed;left:12px;right:12px;bottom:calc(var(--gq-nav-h,72px) + 14px);max-width:440px;margin:0 auto;z-index:100002;padding:13px 16px;border-radius:16px;background:#1e1b4b;color:#fff;font-size:13px;font-weight:800;line-height:1.4;box-shadow:0 10px 26px rgba(0,0,0,.4);animation:dc-up .25s both;text-align:center}
@keyframes dc-in{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}
@keyframes dc-fade{from{opacity:0}to{opacity:1}}
@keyframes dc-up{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
@keyframes dc-pop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes dc-spin{to{transform:rotate(360deg)}}
@keyframes dc-shine{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes dc-float{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-9px) rotate(8deg)}}
.dc-join{display:flex;gap:8px;align-items:center;margin-top:12px;padding:6px;border-radius:19px;background:var(--k-s1,#fff);border:1.5px solid var(--k-line,rgba(30,41,90,.14));box-shadow:var(--k-shadow,0 4px 14px rgba(15,23,42,.08))}
.dc-jk{width:40px;height:40px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:19px;flex:0 0 auto;background:linear-gradient(135deg,#fbbf24,#ea580c);box-shadow:0 6px 14px -4px rgba(234,88,12,.5)}
.dc-join input{flex:1;min-width:0;height:42px;border:none;background:transparent;color:var(--k-strong,#0f172a);font-size:19px;font-weight:900;letter-spacing:6px;text-transform:uppercase;font-family:inherit;outline:none;padding:0 4px}
.dc-join input::placeholder{letter-spacing:0;font-size:13px;font-weight:700;color:var(--k-mut,#5b6488);text-transform:none}
.dc-join button{height:42px;padding:0 18px;border:none;border-radius:14px;font-weight:900;font-size:13px;font-family:inherit;color:#fff;flex:0 0 auto;background:linear-gradient(135deg,#4f46e5,#7c3aed);box-shadow:0 6px 14px rgba(79,70,229,.32);transition:transform .12s}
.dc-join button:active{transform:scale(.95)}
.dc-tabs{margin-top:12px}
.dc-quota{display:flex;align-items:center;gap:9px;margin:2px 0 12px;padding:10px 12px;border-radius:15px;font-size:12.5px;font-weight:800;line-height:1.35;background:var(--k-acsoft,rgba(79,70,229,.10));color:var(--k-ac2,#4338ca)}
.dc-quota.habis{background:rgba(239,68,68,.12);color:#b91c1c}
html[data-theme="dark"] .dc-quota.habis{color:#fda4af}
.dc-dots{display:flex;gap:4px;margin-left:auto;flex:0 0 auto}
.dc-dots i{width:10px;height:10px;border-radius:50%;background:currentColor;opacity:.2}
.dc-dots i.on{opacity:1}
.dc-spin-d{border-color:rgba(79,70,229,.25);border-top-color:#4f46e5}
.dc-akses{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dc-akses button span{display:flex;flex-direction:column;gap:2px;min-width:0}.dc-akses button{display:flex;flex-direction:row;align-items:center;gap:9px;text-align:left;padding:9px 10px;border-radius:17px;border:2px solid var(--k-line,rgba(30,41,90,.18));background:var(--k-s2,#f1f4fb);color:var(--k-tx,#1e1b4b);font-family:inherit;transition:all .15s}
.dc-akses button i{font-style:normal;font-size:23px;line-height:1}
.dc-akses button b{font-size:13.5px;font-weight:900}
.dc-akses button small{font-size:11px;font-weight:700;line-height:1.35;color:var(--k-mut,#5b6488)}
.dc-akses button.on{border-color:var(--k-ac,#4f46e5);background:var(--k-acsoft,rgba(79,70,229,.10));box-shadow:0 0 0 3px var(--k-acsoft,rgba(79,70,229,.10))}
.dc-akses button.on[data-a="kelas"]{border-color:#f59e0b;background:rgba(245,158,11,.13);box-shadow:0 0 0 3px rgba(245,158,11,.18)}
.dc-act{display:flex;gap:6px;margin-top:auto}
.dc-act .dc-go{flex:1;min-width:0;margin-top:0}
.dc-go.lain{background:var(--k-acsoft,rgba(79,70,229,.12));color:var(--k-ac2,#4338ca);box-shadow:none}
.dc-pkb{flex:0 0 auto;width:42px;min-height:40px;border:none;border-radius:13px;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#fff;font-size:18px;font-family:inherit;box-shadow:0 6px 14px -6px #f59e0b;transition:transform .12s}
.dc-pkb:active{transform:scale(.92)}
.dc-kcode{display:inline-flex;align-items:center;gap:8px;width:fit-content;max-width:100%;padding:6px 11px;border:none;border-radius:12px;font-family:inherit;font-size:16px;font-weight:900;letter-spacing:4px;background:var(--k-acsoft,rgba(79,70,229,.10));color:var(--k-ac2,#4338ca)}
.dc-kcode small{font-size:12px;letter-spacing:0}
#dc-list.dc-satu{grid-template-columns:1fr}
.dc-pill.kunci{background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff}
.pk-head{text-align:center}
.pk-trophy{font-size:46px;display:inline-block;animation:dc-float 3.4s ease-in-out infinite}
.pk-pod{display:flex;align-items:flex-end;justify-content:center;gap:8px;margin:14px 0 8px}
.pk-p{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}
.pk-p .dc-ava{width:44px;height:44px;font-size:18px;border:3px solid #fff;box-shadow:0 6px 14px rgba(0,0,0,.25)}
.pk-p.p1 .dc-ava{width:56px;height:56px;font-size:23px;border-color:#fbbf24}
.pk-pn{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:900;color:var(--k-strong,#0f172a)}
.pk-p.me .pk-pn{color:var(--k-ac,#4f46e5)}
.pk-ps{font-size:14px;font-weight:900;color:var(--k-ac2,#4338ca)}
.pk-bar{width:100%;display:flex;align-items:flex-start;justify-content:center;padding-top:8px;box-sizing:border-box;border-radius:15px 15px 4px 4px;font-size:25px;transform-origin:bottom;animation:pk-rise .7s cubic-bezier(.2,.9,.3,1) both}
.p1 .pk-bar{height:98px;background:linear-gradient(180deg,#fde68a,#f59e0b);animation-delay:.25s}
.p2 .pk-bar{height:72px;background:linear-gradient(180deg,#e2e8f0,#94a3b8);animation-delay:.1s}
.p3 .pk-bar{height:56px;background:linear-gradient(180deg,#fdba74,#c2410c);animation-delay:.4s}
@keyframes pk-rise{from{transform:scaleY(0);opacity:0}to{transform:none;opacity:1}}
.pk-list{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.pk-r{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:15px;background:var(--k-s2,#f1f4fb);animation:dc-in .4s both;animation-delay:calc(var(--i,0) * 40ms)}
.pk-r.me{background:var(--k-acsoft,rgba(79,70,229,.12));box-shadow:inset 0 0 0 2px var(--k-ac,#4f46e5)}
.pk-no{width:26px;text-align:center;font-weight:900;font-size:15px;color:var(--k-mut,#5b6488);flex:0 0 auto}
.pk-nm{flex:1;min-width:0;font-size:13.5px;font-weight:900;color:var(--k-strong,#0f172a);overflow:hidden;text-overflow:ellipsis}
.pk-nm small{display:block;font-size:11px;font-weight:700;color:var(--k-mut,#5b6488);margin-top:1px}
.pk-sc{font-size:17px;font-weight:900;color:var(--k-ac2,#4338ca);flex:0 0 auto}
.pk-you{margin:10px 0 0;padding:10px 12px;border-radius:14px;background:rgba(245,158,11,.14);color:#b45309;font-weight:800;font-size:12.5px;text-align:center}
html[data-theme="dark"] .pk-you{color:#fcd34d}
.pk-st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.pk-st div{padding:11px 4px;border-radius:16px;text-align:center;background:var(--k-acsoft,rgba(79,70,229,.10))}
.pk-st b{display:block;font-size:21px;font-weight:900;color:var(--k-ac2,#4338ca)}
.pk-st span{font-size:10.5px;font-weight:800;color:var(--k-mut,#5b6488)}
.pk-scroll{max-height:250px;overflow-y:auto;margin:0 -4px;padding:0 4px}
.dc-toast-aksi{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left}
.dc-toast-aksi button{flex:0 0 auto;min-height:38px;padding:0 14px;border:none;border-radius:12px;background:#fbbf24;color:#451a03;font-weight:900;font-size:12.5px;font-family:inherit}
.dc-note{margin:12px 0 0;padding:10px 12px;border-radius:14px;font-size:12px;font-weight:800;line-height:1.45;background:rgba(245,158,11,.14);color:#b45309}
html[data-theme="dark"] .dc-note{color:#fcd34d}
@media (min-width:1000px){#dc-list.dc-satu{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:720px){
  #gq-discover{padding-bottom:40px}
  .dc-ov{align-items:center}
  .dc-sheet{border-radius:28px;max-height:84vh}
  #gq-disc-toast{left:calc(var(--rail,92px) + 12px)}
  .dc-hero{padding:26px 26px 22px}
  .dc-ttl{font-size:32px}
}
@media (min-width:1000px){
  .gq-app:has(#gq-discover.gq-active){max-width:1040px}
  #dc-list{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
}
@media (prefers-reduced-motion:reduce){
  .dc-card,.dc-spark,.dc-empty .e,.dc-sk,.dc-ok,.dc-sheet,.dc-ov{animation:none !important}
}`;
    document.head.appendChild(st);
  }

  /* ---------- kerangka layar ---------- */
  function buatLayar() {
    var app = $('gq-app');
    if (!app) return null;
    var el = $('gq-discover');
    if (el) return el;
    el = document.createElement('section');
    el.id = 'gq-discover';
    el.className = 'gq-screen';
    el.innerHTML =
      '<div class="dc-hero">' +
        '<span class="dc-spark" style="right:22%;top:14px;animation-delay:.2s">✨</span>' +
        '<span class="dc-spark" style="right:9%;top:62px;font-size:13px;animation-delay:1.1s">⭐</span>' +
        '<span class="dc-spark" style="left:46%;bottom:12px;font-size:12px;animation-delay:2s">✨</span>' +
        '<div class="dc-top">' +
          '<div class="dc-ico">🧭</div>' +
          '<div><div class="dc-ttl">Discover</div>' +
          '<div class="dc-sub">' + (GURU ? 'Jelajahi kuis dan game dari guru lain, atau posting karyamu agar mudah dibagikan.' : 'Temukan kuis dan game dari guru, lalu unduh untuk dikerjakan.') + '</div></div>' +
          '<button type="button" class="dc-refresh" id="dc-refresh" aria-label="Segarkan"><span>🔄</span></button>' +
        '</div>' +
        '<div class="dc-row">' +
          '<div class="dc-count" id="dc-count">Memuat…</div>' +
          (GURU ? '<button type="button" class="dc-post" id="dc-post"><span>📤</span> Posting</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="dc-join"><span class="dc-jk">🔑</span><input id="dc-kode" type="text" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Punya kode kelas? Ketik di sini"><button type="button" id="dc-masuk">Masuk</button></div>' +
      (GURU ? '<div class="dc-seg dc-tabs" id="dc-tabs"><button type="button" class="on" data-t="jelajah">🌐 Jelajah</button><button type="button" data-t="kelasku">🔑 Kelasku</button></div>' : '') +
      '<div class="dc-sbar">' +
        '<div class="dc-search"><span class="dc-si">🔎</span>' +
          '<input id="dc-q" type="search" inputmode="search" autocomplete="off" placeholder="Cari judul, mapel, atau nama guru">' +
          '<button type="button" class="dc-sx" id="dc-sx" aria-label="Hapus pencarian">✕</button></div>' +
        '</div><div class="dc-chw">' +
        '<div class="dc-chips" id="dc-chips-t"></div>' +
        '<div class="dc-chips" id="dc-chips-k"></div>' +
        '<div class="dc-chips" id="dc-chips-m"></div>' +
      '</div>' +
      '<div id="dc-info"></div>' +
      '<div id="dc-list"></div>';
    app.appendChild(el);
    var yL = 0;
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset, b = el.querySelector('.dc-sbar');
      if (b && Math.abs(y - yL) > 8) { b.classList.toggle('off', y > yL && y > 90); yL = y; }
    }, { passive: true });

    var q = $('dc-q'), sx = $('dc-sx'), tmr = 0;
    q.addEventListener('input', function () {
      sx.style.display = q.value ? 'block' : 'none';
      clearTimeout(tmr);
      tmr = setTimeout(function () { f.q = q.value; gambarDaftar(); }, 120);
    });
    sx.onclick = function () { q.value = ''; f.q = ''; sx.style.display = 'none'; gambarDaftar(); q.focus(); };
    $('dc-refresh').onclick = function () { muat(true); };
    if (GURU) $('dc-post').onclick = function () { bukaPosting(); };
    var kd = $('dc-kode'), mk = $('dc-masuk');
    function masukKode() {
      var v = kd.value.trim().toUpperCase().replace(/[\s-]/g, '');
      if (!RE_KODE.test(v)) { toast('🔑 Kode terdiri dari 6 huruf/angka. Periksa lagi ya.'); kd.focus(); return; }
      kd.value = ''; unduh(v);
    }
    mk.onclick = masukKode;
    kd.addEventListener('input', function () { kd.value = kd.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    kd.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); masukKode(); } });
    var tb = $('dc-tabs');
    if (tb) tb.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) setTab(b.getAttribute('data-t')); });
    el.addEventListener('click', klikLayar);
    var cT = $('dc-chips-t'), cK = $('dc-chips-k'), cM = $('dc-chips-m');
    [cT, cK, cM].forEach(function (c) {
      c.addEventListener('click', function (e) {
        var b = e.target.closest('[data-chip]'); if (!b) return;
        var jenis = b.getAttribute('data-j'), v = b.getAttribute('data-chip');
        f[jenis] = (f[jenis] === v) ? '' : v;
        gambarChip(); gambarDaftar();
      });
    });
    return el;
  }

  /* ---------- ambil daftar dari Firestore ---------- */
  function urai(doc) {
    var fl = doc.fields || {};
    function s(k) { return fl[k] && fl[k].stringValue != null ? fl[k].stringValue : ''; }
    return {
      kode: String(doc.name || '').split('/').pop(),
      judul: s('judul'), jenis: s('jenis'), penulis: s('penulis'), mapel: s('mapel'), kelas: s('kelas'), deskripsi: s('deskripsi'),
      pratinjau: !!(fl.pratinjau && fl.pratinjau.booleanValue),
      jumlah: fl.jumlah && fl.jumlah.integerValue != null ? parseInt(fl.jumlah.integerValue, 10) || 0 : 0,
      dibuat: fl.dibuat && fl.dibuat.timestampValue ? Date.parse(fl.dibuat.timestampValue) || 0 : 0
    };
  }

  function muat(paksa) {
    if (memuat) return;
    if (!O) { galat = 'modul'; gambarSemua(); return; }
    if (!paksa && items.length && Date.now() - terakhir < 60000) { gambarSemua(); return; }
    memuat = true; galat = ''; offline = false;
    var rf = $('dc-refresh'); if (rf) rf.classList.add('putar');
    if (!items.length) gambarSemua();
    var akar = O.B.replace(/\/dek$/, '');
    var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    fetch(akar + ':runQuery?key=' + O.K, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: 'dek' }],
        where: { fieldFilter: { field: { fieldPath: 'publik' }, op: 'EQUAL', value: { booleanValue: true } } },
        select: { fields: ['judul', 'penulis', 'mapel', 'kelas', 'deskripsi', 'jumlah', 'dibuat', 'jenis', 'pratinjau'].map(function (x) { return { fieldPath: x }; }) },
        limit: 100
      } })
    }).then(function (r) {
      if (!r.ok) { var e = new Error('galat ' + r.status); e.status = r.status; throw e; }
      return r.json();
    }).then(function (arr) {
      var baru = [];
      (arr || []).forEach(function (x) { if (x && x.document) baru.push(urai(x.document)); });
      baru = baru.filter(function (x) { return x.kode && x.judul; }).sort(function (a, b) { return b.dibuat - a.dibuat; });
      items = baru; terakhir = Date.now();
      tulis(KEY_CACHE, items);
      if ((arr || []).length >= 100) return; /* daftar terpotong: jangan buang catatan postingan sendiri */
      var saya = daftarSaya().filter(function (s) { return s.akses === 'kelas' || items.some(function (x) { return x.kode === s.kode; }); });
      if (saya.length !== daftarSaya().length) tulis(KEY_SAYA, saya);
    }).catch(function (e) {
      var cache = baca(KEY_CACHE, []);
      if (!items.length && cache.length) items = cache;
      offline = !!items.length;
      galat = items.length ? '' : ((e && e.status === 403) ? 'izin' : 'jaringan');
      try { console.warn('[Discover]', e); } catch (x) {}
    }).then(function () {
      clearTimeout(to); memuat = false;
      var rf2 = $('dc-refresh'); if (rf2) rf2.classList.remove('putar');
      gambarSemua();
    });
  }

  /* ---------- gambar tampilan ---------- */
  function gambarChip() {
    var cT = $('dc-chips-t'), cK = $('dc-chips-k'), cM = $('dc-chips-m'); if (!cT || !cK || !cM) return;
    var nG = items.filter(adalahGame).length, nK = items.length - nG;
    cT.innerHTML = nG && nK ? [['', '✨ Semua'], ['kuis', '📝 Kuis ' + nK], ['game', '🎮 Game ' + nG]].map(function (a) { return '<button type="button" class="dc-chip' + ((f.jenis || '') === a[0] ? ' on' : '') + '" data-j="jenis" data-chip="' + a[0] + '">' + a[1] + '</button>'; }).join('') : '';
    var kel = {}, map = {};
    items.forEach(function (x) { if (x.kelas) kel[x.kelas] = 1; if (x.mapel) map[x.mapel] = (map[x.mapel] || 0) + 1; });
    var ks = Object.keys(kel).sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); });
    var ms = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; }).slice(0, 12);
    var xk = cK.scrollLeft, xm = cM.scrollLeft;
    cK.innerHTML = ks.length > 1 ? ks.map(function (k) { return '<button type="button" class="dc-chip' + (f.kelas === k ? ' on' : '') + '" data-j="kelas" data-chip="' + esc(k) + '">🎓 ' + esc(k) + '</button>'; }).join('') : '';
    cM.innerHTML = ms.length > 1 ? ms.map(function (m) { return '<button type="button" class="dc-chip' + (f.mapel === m ? ' on' : '') + '" data-j="mapel" data-chip="' + esc(m) + '">' + tema(m)[1] + ' ' + esc(m) + '</button>'; }).join('') : '';
    cK.scrollLeft = xk; cM.scrollLeft = xm;
  }

  function kartu(x, i) {
    var game = adalahGame(x), g = infoGame(x.jenis), t = tema(x.mapel);
    var ico = game ? (g ? g[2] : '🎮') : t[1], ca = g ? g[3] : t[2], cb = g ? g[4] : t[3];
    var baru = x.dibuat && (Date.now() - x.dibuat) < 3 * 86400000;
    var aku = milikku(x.kode), ada = game ? sudahGame(x.kode) : sudahUnduh(x.kode), unduh = !!sedangUnduh[x.kode];
    var nama = x.penulis || 'Guru';
    var go = '';
    if (aku) go = '<button type="button" class="dc-go lain" data-act="hasil" data-k="' + x.kode + '">📊 Hasil</button>';
    else {
      if (unduh) go = '<button type="button" class="dc-go" data-act="unduh" data-k="' + x.kode + '" disabled><span class="dc-spin"></span> Mengunduh…</button>';
      else if (ada && !game) go = '<button type="button" class="dc-go ok" data-act="buka" data-k="' + x.kode + '">✅ Buka</button>';
      else go = '<button type="button" class="dc-go" data-act="unduh" data-k="' + x.kode + '">⬇️ ' + (ada ? 'Unduh lagi' : 'Unduh') + '</button>';
    }
    var sub = [x.mapel, x.kelas].filter(Boolean).join(' · ');
    return '<div class="dc-card" data-k="' + x.kode + '" style="--a:' + ca + ';--b:' + cb + ';--i:' + Math.min(i, 10) + '">' +
      '<div class="dc-ban"><span class="dc-type">' + (game ? '🎮 ' + esc(g ? g[1] : 'Game') : '📝 Kuis') + '</span>' +
        '<span class="dc-emo">' + ico + '</span>' +
        '<button type="button" class="dc-more" data-act="menu" data-k="' + x.kode + '" aria-label="Menu">⋮</button></div>' +
      '<div class="dc-cb">' +
        '<div class="dc-name">' + esc(x.judul) + '</div>' +
        '<div class="dc-by"><span class="dc-ava" style="background:' + warnaAva(nama) + '">' + esc(nama.trim().charAt(0).toUpperCase() || 'G') + '</span><span class="t">' + esc(nama) + (x.dibuat ? ' · ' + lalu(x.dibuat) : '') + '</span></div>' +
        (sub ? '<div class="dc-sub2">' + esc(sub) + '</div>' : '') +
        '<div class="dc-meta">' +
          (baru ? '<span class="dc-pill baru">🔥 Baru</span>' : '') +
          (aku ? '<span class="dc-pill aku">✓ Milikmu</span>' : '') +
          (x.jumlah ? '<span class="dc-pill">❓ ' + x.jumlah + '</span>' : '') +
        '</div><div class="dc-act">' + go + '<button type="button" class="dc-pkb" data-act="papan" data-k="' + x.kode + '" aria-label="Peringkat">🏆</button></div>' +
      '</div></div>';
  }

  function tersaring() {
    var q = f.q.trim().toLowerCase();
    return items.filter(function (x) {
      if (f.jenis === 'game' && !adalahGame(x)) return false;
      if (f.jenis === 'kuis' && adalahGame(x)) return false;
      if (f.kelas && x.kelas !== f.kelas) return false;
      if (f.mapel && x.mapel !== f.mapel) return false;
      if (!q) return true;
      return (x.judul + ' ' + x.penulis + ' ' + x.mapel + ' ' + x.kelas + ' ' + x.deskripsi).toLowerCase().indexOf(q) >= 0;
    });
  }

  function gambarDaftar() {
    var box = $('dc-list'); if (!box) return;
    if (GURU && tab === 'kelasku') { gambarKelasku(); return; }
    var cnt = $('dc-count');
    if (memuat && !items.length) {
      box.innerHTML = '<div class="dc-sk"></div><div class="dc-sk" style="animation-delay:.15s"></div><div class="dc-sk" style="animation-delay:.3s"></div>';
      if (cnt) cnt.textContent = 'Memuat…';
      return;
    }
    if (galat && !items.length) {
      var izin = galat === 'izin';
      box.innerHTML = '<div class="dc-empty"><span class="e">' + (izin ? '🔒' : '📡') + '</span><b>' + (izin ? 'Discover belum aktif' : 'Tidak bisa terhubung') + '</b><p>' +
        (izin ? 'Daftar kuis belum diizinkan oleh server.' + (GURU ? ' Periksa aturan (Rules) Firestore, lalu coba lagi.' : ' Coba lagi nanti ya.') : 'Periksa internet kamu, lalu coba lagi.') +
        '</p><button type="button" data-act="ulang">🔄 Coba Lagi</button></div>';
      if (cnt) cnt.textContent = 'Tidak tersambung';
      return;
    }
    var arr = tersaring();
    if (cnt) cnt.textContent = '🧭 ' + (arr.length === items.length ? items.length + ' postingan' : arr.length + ' dari ' + items.length + ' postingan');
    if (!arr.length) {
      var ada = items.length > 0;
      box.innerHTML = '<div class="dc-empty"><span class="e">' + (ada ? '🔍' : '🌱') + '</span><b>' + (ada ? 'Tidak ditemukan' : 'Belum ada postingan di sini') + '</b><p>' +
        (ada ? 'Coba kata kunci lain atau hapus saringan.' : (GURU ? 'Jadilah yang pertama memposting kuis atau game untuk dibagikan.' : 'Guru belum memposting apa pun. Cek lagi nanti ya.')) + '</p>' +
        (ada ? '<button type="button" data-act="reset">Hapus Saringan</button>' : (GURU ? '<button type="button" data-act="posting">📤 Posting</button>' : '')) + '</div>';
      return;
    }
    box.innerHTML = arr.map(kartu).join('');
  }

  function gambarInfo() {
    var i = $('dc-info'); if (!i) return;
    i.innerHTML = offline ? '<div class="dc-info">📴 Sedang offline. Menampilkan daftar terakhir yang tersimpan; mengunduh butuh internet.</div>' : '';
  }
  function gambarSemua() {
    var kl = GURU && tab === 'kelasku', sb = document.querySelectorAll('#gq-discover .dc-sbar,#gq-discover .dc-chw'), box = $('dc-list');
    [].forEach.call(sb, function (b) { b.style.display = kl ? 'none' : ''; });
    if (box && !kl) box.classList.remove('dc-satu');
    if (kl) { gambarInfo(); gambarKelasku(); return; }
    gambarChip(); gambarInfo(); gambarDaftar();
  }

  /* ---------- toast & lembar (sheet) ---------- */
  function toast(t) {
    var l = $('gq-disc-toast'); if (l) l.remove();
    var e = document.createElement('div');
    e.id = 'gq-disc-toast'; e.className = 'gq-tampil-selalu'; e.textContent = t;
    document.body.appendChild(e);
    setTimeout(function () { if (e.parentNode) e.remove(); }, 2800);
  }
  function tutupSheet() { var o = $('gq-disc-sheet'); if (o) o.remove(); }
  function sheet(isi) {
    tutupSheet();
    var o = document.createElement('div');
    o.id = 'gq-disc-sheet'; o.className = 'dc-ov gq-tampil-selalu';
    o.innerHTML = '<div class="dc-sheet"><div class="dc-grab"></div>' + isi + '</div>';
    o.addEventListener('click', function (e) { if (e.target === o) tutupSheet(); });
    document.body.appendChild(o);
    return o;
  }
  function salin(teks, pesan) {
    function cadangan() { try { window.prompt('Salin teks ini:', teks); } catch (e) {} }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(function () { toast(pesan || '📋 Tersalin'); }, cadangan);
    else cadangan();
  }

  /* ---------- unduh ---------- */
  function unduh(kode, langsung, sem) {
    if (sedangUnduh[kode] || !O) return;
    if (!sem) lepasSem(kode);
    var x = cariItem(kode), game = x && adalahGame(x);
    if (!game && sudahUnduh(kode)) { if (langsung) bukaKuisLangsung(kode, sem); else toast('ℹ️ Kuis ini sudah ada di menu Latihan'); return; }
    if (langsung) { if (sudahGame(kode) && bukaGameDariKode(kode)) return; toast('⏳ Mengambil dari gurumu…'); }
    sedangUnduh[kode] = 1; gambarDaftar();
    var judul = x ? x.judul : '';
    fetch(O.B + '/' + kode + '?key=' + O.K).then(function (r) {
      if (r.status === 404) throw new Error('nf');
      if (!r.ok) throw new Error('galat ' + r.status);
      return r.json();
    }).then(function (d) {
      if (d.fields && d.fields.tutup && d.fields.tutup.booleanValue === true) throw new Error('tutup');
      var p = JSON.parse(d.fields.data.stringValue);
      if (p && p.tipe && Array.isArray(p.games)) { delete sedangUnduh[kode]; gambarDaftar(); terimaGame(p, kode, judul, langsung, sem); return; }
      if (!p || !p.judul) throw new Error('data');
      p.uid = 'o_' + kode;
      if (!sudahUnduh(kode)) {
        window.daftarPaket.push(p);
        if (sem) tandaSem('kuis', p.judul, kode);
        window.tulisSimpanan('gq_paket_soal', window.daftarPaket);
        if (typeof window.renderBeranda === 'function') window.renderBeranda();
      }
      delete sedangUnduh[kode]; gambarDaftar();
      if (langsung) bukaKuisLangsung(kode, sem); else berhasilUnduh(p.judul || judul, p.akses);
    }).catch(function (e) {
      delete sedangUnduh[kode]; gambarDaftar();
      var nf = e && e.message === 'nf', tt = e && e.message === 'tutup';
      sheet('<div class="dc-center"><div style="font-size:46px">' + (tt ? '🔒' : nf ? '🔎' : '📡') + '</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">' +
        (tt ? 'Kode ini sedang ditutup' : nf ? 'Kode atau postingan tidak ditemukan' : 'Gagal mengunduh') + '</div><div class="dc-sh-s">' +
        (tt ? 'Gurumu menutup kode ini. Tanyakan ke gurumu ya.' : nf ? 'Periksa lagi kodenya, atau mungkin sudah dihapus pembuatnya.' : 'Periksa internet kamu, lalu coba lagi.') + '</div></div><button type="button" class="dc-sh-b s" id="dc-x">Tutup</button>');
      $('dc-x').onclick = tutupSheet;
      if (nf) muat(true);
    });
  }
  /* game: diserahkan ke modul game masing-masing (impor bawaan), hasilnya dibaca dari pesannya */
  function terimaGame(o, kode, judul, langsung, sem) {
    var inf = GAME[o.tipe], api = inf && window[inf[0]];
    var nama = (o.games && o.games[0] && o.games[0].judul) || judul || 'Game';
    var msg = '', asli = window.alert;
    if (api && api.gqTerima) {
      window.alert = function (m) { msg = String(m); };
      try { api.gqTerima(JSON.stringify(o)); } catch (e) { msg = ''; }
      window.alert = asli;
    }
    if (msg.indexOf('✅') !== 0) {
      sheet('<div class="dc-center"><div style="font-size:46px">⚠️</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">Game belum bisa dibuka</div><div class="dc-sh-s">' +
        (api ? 'Datanya tidak valid.' : 'Jenis game ini belum didukung. Muat ulang halaman, lalu coba lagi.') + '</div></div><button type="button" class="dc-sh-b s" id="dc-x">Tutup</button>');
      $('dc-x').onclick = tutupSheet; return;
    }
    if (kode) { var l = baca(KEY_GUNDUH, []); if (l.indexOf(kode) < 0) { l.push(kode); tulis(KEY_GUNDUH, l); } petaGame(o.tipe, nama, kode); if (sem) tandaSem('game', nama, kode, o.tipe); gambarDaftar(); }
    if (langsung && bukaGameLangsung(o.tipe, nama)) { toast(o.akses === 'kelas' ? '🔑 Game kelas: hasilmu akan dikirim ke gurumu' : sem ? '▶ Main langsung · tidak disimpan' : '📥 Game tersimpan di Games › Diunduh'); return; }
    sheet('<div class="dc-center"><div class="dc-ok">✓</div><div class="dc-sh-t" style="justify-content:center">Game berhasil diunduh!</div>' +
      '<div class="dc-sh-s">“' + esc(nama) + '” sudah masuk ke Games › ' + esc(inf[1]) + ' di menu Latihan.</div></div>' + catatanAkses(o.akses) +
      '<button type="button" class="dc-sh-b p" id="dc-go">🎮 Buka Games</button><button type="button" class="dc-sh-b s" id="dc-x">Tetap di Discover</button>');
    $('dc-x').onclick = tutupSheet;
    $('dc-go').onclick = function () { tutupSheet(); if (typeof window.bukaGames === 'function') window.bukaGames(); else bukaLatihan(); };
  }
  window.GQ_TERIMA_GAME = terimaGame;
  function berhasilUnduh(judul, akses) {
    var o = sheet('<div class="dc-center"><div class="dc-ok">✓</div><div class="dc-sh-t" style="justify-content:center">Berhasil diunduh!</div>' +
      '<div class="dc-sh-s">“' + esc(judul) + '” sudah masuk ke menu Latihan.</div></div>' + catatanAkses(akses) +
      '<button type="button" class="dc-sh-b p" id="dc-go">🎮 Buka di Latihan</button><button type="button" class="dc-sh-b s" id="dc-x">Tetap di Discover</button>');
    $('dc-x').onclick = tutupSheet;
    $('dc-go').onclick = function () { tutupSheet(); bukaLatihan(); };
    return o;
  }
  function bukaLatihan() {
    if (typeof window.bukaPilihanLatihan === 'function') window.bukaPilihanLatihan();
    else if (typeof window.masukModeKuis === 'function') window.masukModeKuis();
  }

  /* ---------- bagikan ---------- */
  function bagi(kode) {
    var x = infoItem(kode) || {};
    var judul = x.judul || 'kuis', game = adalahGame(x), kelasMode = x.akses === 'kelas';
    var tautan = (O ? O.BASE : (location.origin + location.pathname.replace(/[^\/]*$/, ''))) + '?kode=' + kode;
    var teks = (game ? 'Mainkan game "' : 'Kerjakan kuis "') + judul + '". Buka tautan ini: ' + tautan + ' atau buka tab Discover lalu ketik kode ' + kode + '.';
    sheet('<div class="dc-center"><div style="font-size:40px">🚀</div><div class="dc-sh-t" style="justify-content:center">' + (kelasMode ? 'Bagikan ke kelas' : 'Bagikan ke murid') + '</div>' +
      '<div class="dc-sh-s">' + (kelasMode ? 'Hanya murid yang menerima kode ini yang bisa mengerjakan. Hasil mereka masuk ke Kelasku-mu.' : 'Murid cukup membuka tautan, atau membuka tab Discover lalu menekan Unduh.') + '</div></div>' +
      '<div class="dc-kode">' + kode + '</div>' +
      '<button type="button" class="dc-sh-b g" id="dc-wa">📲 Kirim lewat WhatsApp</button>' +
      '<button type="button" class="dc-sh-b s" id="dc-lk">🔗 Salin Tautan</button>' +
      '<button type="button" class="dc-sh-b s" id="dc-kd">🔑 Salin Kode</button>' +
      '<button type="button" class="dc-sh-b s" id="dc-x" style="background:transparent">Tutup</button>');
    $('dc-wa').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank'); };
    $('dc-lk').onclick = function () { salin(tautan, '🔗 Tautan tersalin'); };
    $('dc-kd').onclick = function () { salin(kode, '🔑 Kode tersalin'); };
    $('dc-x').onclick = tutupSheet;
  }

  /* ---------- guru: posting ---------- */
  var KELAS = ['Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6', 'Umum'];
  var KET_AKSES = { publik: 'Tampil di Discover dan bisa diunduh semua pengguna aplikasi.', kelas: 'Tidak tampil di Discover. Hanya murid yang kamu beri kode yang bisa memakai, dan hasil mereka masuk ke Analisis Kelas-mu.' };
  /* yang boleh diposting: bukan unduhan terkunci, bukan isi dek ber-PIN, bukan game unduhan */
  function bisaPostingKuis(p) { return !!p && !terkunciEdit(p) && !(window.cekDekTerkunci && window.cekDekTerkunci(String(p.mapel || 'Umum').trim())); }
  function bisaPostingGame(g) { return !baca(KEY_PETA, {})[g.tipe + '|' + kunciJudul(g.judul)]; }
  window.GQ_POSTING_GAME = function (ns, id) {
    if (!GURU || !O) return null;
    var g = daftarGame().filter(bisaPostingGame).filter(function (x) { return GAME[x.tipe][0] === ns && String(x.id) === String(id); })[0];
    return g ? function () { bukaPosting(g); } : null;
  };
  function bukaPosting(awal) {
    var pk = paketSaya(), gl = daftarGame().filter(bisaPostingGame);
    if (!items.length) items = baca(KEY_CACHE, []);
    if (!pk.filter(bisaPostingKuis).length && !gl.length) {
      sheet('<div class="dc-center"><div style="font-size:46px">📝</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">Belum ada kuis atau game</div><div class="dc-sh-s">Buat dulu di menu Latihan, lalu posting ke sini.</div></div><button type="button" class="dc-sh-b p" id="dc-go">Buka Latihan</button><button type="button" class="dc-sh-b s" id="dc-x">Tutup</button>');
      $('dc-x').onclick = tutupSheet; $('dc-go').onclick = function () { tutupSheet(); bukaLatihan(); };
      return;
    }
    var kelas = '', akses = 'publik', kuota = null, izin = { pratinjau: false, edit: false };
    var opsi = pk.map(function (p, i) { return ['k' + i, p.judul, p]; }).filter(function (o) { return bisaPostingKuis(o[2]); }).concat(gl.map(function (g, i) { return ['g' + i, g.judul]; }));
    sheet('<div class="dc-sh-t"><span>📤</span> Posting</div>' +
      '<label class="dc-lbl">Pilih judul</label><select id="dc-pk" class="dc-in">' + opsi.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1] || 'Tanpa judul') + '</option>'; }).join('') + '</select>' +
      '<div class="dc-meta" id="dc-lb" style="margin-top:8px"></div>' +
      '<div class="dc-g2"><div><label class="dc-lbl">Nama guru</label><input id="dc-nm" class="dc-in" type="text" maxlength="40" placeholder="Bu Rina" value="' + esc(baca(KEY_NAMA, '')) + '"></div>' +
        '<div id="dc-mp"><label class="dc-lbl">Mapel</label><input id="dc-mpi" class="dc-in" type="text" maxlength="30" placeholder="IPAS"></div></div>' +
      '<label class="dc-lbl">Siapa yang boleh memakai?</label>' +
      '<div class="dc-akses" id="dc-ak"><button type="button" data-a="publik" class="on"><i>🌍</i><span><b>Publik</b><small>Tampil di Discover</small></span></button>' +
        '<button type="button" data-a="kelas"><i>🔑</i><span><b>Kode Kelas</b><small>Tersembunyi</small></span></button></div>' +
      '<div class="dc-sh-s" id="dc-aks" style="margin:6px 2px 0">' + KET_AKSES.publik + '</div>' +
      '<label class="dc-lbl">Izin untuk orang lain (ketuk untuk mengubah)</label><div class="dc-akses" id="dc-iz"></div>' +
      '<label class="dc-lbl">Kelas (opsional)</label><div class="dc-kel" id="dc-kl">' + KELAS.map(function (k) { return '<button type="button" data-k="' + k + '">' + k.replace('Kelas ', '') + '</button>'; }).join('') + '</div>' +
      '<label class="dc-lbl">Deskripsi singkat (opsional)</label><textarea id="dc-ds" class="dc-in" maxlength="140" rows="2" placeholder="Contoh: Latihan bab Gaya untuk persiapan PH"></textarea>' +
      '<div class="dc-quota" id="dc-quota" style="margin:12px 0 0"><span class="dc-spin dc-spin-d"></span><span>Mengecek kuota posting…</span></div>' +
      '<button type="button" class="dc-sh-b p" id="dc-ok" disabled>🚀 Posting Sekarang</button><button type="button" class="dc-sh-b s" id="dc-x">Batal</button>');
    function pilih() { var v = $('dc-pk').value, i = +v.slice(1); return v.charAt(0) === 'k' ? { p: pk[i] } : { g: gl[i] }; }
    function label() {
      var s = pilih(), h;
      if (s.p) h = '<span class="dc-pill">📝 Kuis</span>' + (s.p.mapel ? '<span class="dc-pill">📚 ' + esc(s.p.mapel) + '</span>' : '') + '<span class="dc-pill">❓ ' + jumlahSoal(s.p) + ' soal</span>';
      else {
        var api = window[GAME[s.g.tipe][0]], pq = api && api.gqPaket ? api.gqPaket(s.g.id) : null;
        h = '<span class="dc-pill">' + GAME[s.g.tipe][2] + ' ' + GAME[s.g.tipe][1] + '</span>' + (pq ? '<span class="dc-pill">❓ ' + hitungGame(pq) + ' soal</span>' : '');
      }
      $('dc-lb').innerHTML = h; $('dc-mp').style.display = s.g ? '' : 'none';
      gambarIzin();
    }
    function gambarIzin() {
      var game = !!pilih().g;
      $('dc-iz').innerHTML = [['pratinjau', '🙈', '👀', 'Pratinjau soal'], ['edit', '🔒', '✏️', 'Edit & salin']].filter(function (a) { return !(game && a[0] === 'edit'); }).map(function (a) {
        var on = izin[a[0]];
        return '<button type="button" data-i="' + a[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '><i>' + a[on ? 2 : 1] + '</i><span><b>' + a[3] + '</b><small>' + (on ? 'Diizinkan' : 'Terkunci') + '</small></span></button>';
      }).join('');
    }
    $('dc-iz').onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var i = b.getAttribute('data-i'); izin[i] = !izin[i]; gambarIzin(); };
    /* dibuka dari menu ⋮: judulnya langsung terpilih */
    if (typeof awal === 'number') $('dc-pk').value = 'k' + awal;
    else if (awal && awal.tipe) gl.forEach(function (g, i) { if (g.tipe === awal.tipe && g.id === awal.id) $('dc-pk').value = 'g' + i; });
    label(); $('dc-pk').onchange = label;
    sisaKuota().then(function (k) {
      kuota = k;
      var q = $('dc-quota'); if (!q) return;
      q.className = 'dc-quota' + (k.sisa <= 0 ? ' habis' : '');
      q.innerHTML = htmlKuota(k);
      var ok = $('dc-ok'); if (ok) ok.disabled = k.sisa <= 0;
    });
    $('dc-ak').addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      akses = b.getAttribute('data-a');
      [].forEach.call($('dc-ak').children, function (c) { c.classList.toggle('on', c.getAttribute('data-a') === akses); });
      $('dc-aks').textContent = KET_AKSES[akses];
    });
    $('dc-x').onclick = tutupSheet;
    $('dc-kl').addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var v = b.getAttribute('data-k');
      kelas = (kelas === v) ? '' : v;
      [].forEach.call($('dc-kl').children, function (c) { c.classList.toggle('on', c.getAttribute('data-k') === kelas); });
    });
    $('dc-ok').onclick = function () {
      if (!kuota || kuota.sisa <= 0) { toast('⛔ Batas posting hari ini sudah tercapai'); return; }
      var nama = $('dc-nm').value.trim(), info, s = pilih();
      if (!nama) { toast('✍️ Isi nama guru dulu ya'); $('dc-nm').focus(); return; }
      if (s.p) {
        var p = s.p, salinan = JSON.parse(JSON.stringify(p)); delete salinan.uid; salinan.akses = akses; salinan.izinEdit = izin.edit;
        info = { kunci: kunciPaket(p), judul: String(p.judul || ''), mapel: String(p.mapel || ''), data: salinan, jumlah: jumlahSoal(p), jenis: '' };
      } else {
        var g = s.g, api = window[GAME[g.tipe][0]], paket = api && api.gqPaket ? api.gqPaket(g.id) : null; if (!paket) return;
        paket.akses = akses;
        info = { kunci: 'G|' + g.tipe + '|' + g.judul, judul: g.judul, mapel: $('dc-mpi').value.trim(), data: paket, jumlah: hitungGame(paket), jenis: 'game:' + g.tipe };
      }
      if (akses === 'publik') {
        var dup = daftarSaya().filter(function (x) { return x.k === info.kunci && x.akses !== 'kelas' && items.some(function (y) { return y.kode === x.kode; }); })[0];
        if (dup) { toast('ℹ️ Ini sudah diposting. Tarik dulu yang lama jika ingin menggantinya.'); return; }
      }
      tulis(KEY_NAMA, nama);
      kirimPosting(info, { penulis: nama, kelas: kelas, deskripsi: $('dc-ds').value.trim(), akses: akses, pratinjau: izin.pratinjau });
    };
  }

  function kirimPosting(inf, m) {
    if (!O) return;
    var teksData = JSON.stringify(inf.data);
    if (teksData.length > 290000) {
      sheet('<div class="dc-center"><div style="font-size:46px">⚠️</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">Terlalu besar</div><div class="dc-sh-s">Kurangi gambar di dalamnya, lalu coba lagi.</div></div><button type="button" class="dc-sh-b s" id="dc-x">Tutup</button>');
      $('dc-x').onclick = tutupSheet; return;
    }
    sheet(spinnerHtml('Memposting…'));
    var uidSaya = '';
    function coba(ulang) {
      var kode = O.acak();
      var fl = {
        judul: { stringValue: inf.judul },
        data: { stringValue: teksData },
        dibuat: { timestampValue: new Date().toISOString() },
        publik: { booleanValue: m.akses === 'publik' },
        akses: { stringValue: m.akses },
        pratinjau: { booleanValue: m.pratinjau },
        penulis: { stringValue: m.penulis },
        mapel: { stringValue: inf.mapel },
        kelas: { stringValue: m.kelas },
        deskripsi: { stringValue: m.deskripsi },
        jumlah: { integerValue: String(inf.jumlah) }
      };
      if (inf.jenis) fl.jenis = { stringValue: inf.jenis };
      if (uidSaya) fl.uid = { stringValue: uidSaya };
      return O.af(O.B + '?documentId=' + kode + '&key=' + O.K, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fl })
      }).then(function (r) {
        if (r.ok) return kode;
        if (r.status === 409 && ulang < 4) return coba(ulang + 1);
        var e = new Error('galat ' + r.status); e.status = r.status; throw e;
      });
    }
    O.token().then(function (t) { uidSaya = t ? t.uid : ''; return coba(0); }).then(function (kode) {
      tambahKuotaLokal();
      simpanSaya(kode, inf, m, m.akses);
      if (m.akses === 'publik') {
        items.unshift({ kode: kode, judul: inf.judul, jenis: inf.jenis, penulis: m.penulis, mapel: inf.mapel, kelas: m.kelas, deskripsi: m.deskripsi, jumlah: inf.jumlah, pratinjau: m.pratinjau, dibuat: Date.now() });
        tulis(KEY_CACHE, items); terakhir = Date.now();
      } else { setTab('kelasku'); }
      gambarSemua();
      if (m.akses === 'kelas') {
        sheet('<div class="dc-center"><div class="dc-ok">🔑</div><div class="dc-sh-t" style="justify-content:center">Kode Kelas siap!</div>' +
          '<div class="dc-sh-s">Bagikan kode ini ke murid. Setelah mereka selesai, buka Discover › Kelasku › 📊 Hasil Murid.</div></div>' +
          '<div class="dc-kode">' + kode + '</div>' +
          '<button type="button" class="dc-sh-b p" id="dc-bg">🚀 Bagikan ke Kelas</button><button type="button" class="dc-sh-b s" id="dc-x">Selesai</button>');
      } else {
        sheet('<div class="dc-center"><div class="dc-ok">✓</div><div class="dc-sh-t" style="justify-content:center">Berhasil diposting!</div>' +
          '<div class="dc-sh-s">Sekarang muncul di Discover. Bagikan ke murid dengan sekali tekan.</div></div>' +
          '<button type="button" class="dc-sh-b p" id="dc-bg">🚀 Bagikan ke Murid</button><button type="button" class="dc-sh-b s" id="dc-x">Selesai</button>');
      }
      $('dc-x').onclick = tutupSheet;
      $('dc-bg').onclick = function () { bagi(kode); };
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function (e) {
      var izin = e && (e.status === 403);
      sheet('<div class="dc-center"><div style="font-size:46px">' + (izin ? '🔒' : '📡') + '</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">Gagal memposting</div><div class="dc-sh-s">' +
        (izin ? 'Server menolak posting. Periksa aturan (Rules) Firestore.' : 'Periksa internet kamu, lalu coba lagi.') + '</div></div><button type="button" class="dc-sh-b s" id="dc-x">Tutup</button>');
      $('dc-x').onclick = tutupSheet;
    });
  }

  function tarik(kode) {
    var x = null; items.forEach(function (i) { if (i.kode === kode) x = i; });
    sheet('<div class="dc-center"><div style="font-size:44px">🗑️</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">Tarik dari Discover?</div>' +
      '<div class="dc-sh-s">“' + esc(x ? x.judul : 'Kuis') + '” tidak akan muncul lagi di Discover. Murid yang sudah mengunduhnya tetap bisa memakainya.</div></div>' +
      '<button type="button" class="dc-sh-b d" id="dc-ya">Ya, Tarik</button><button type="button" class="dc-sh-b s" id="dc-x">Batal</button>');
    $('dc-x').onclick = tutupSheet;
    $('dc-ya').onclick = function () {
      $('dc-ya').disabled = true; $('dc-ya').textContent = 'Menarik…';
      O.af(O.B + '/' + kode + '?updateMask.fieldPaths=publik&key=' + O.K, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { publik: { booleanValue: false } } })
      }).then(function (r) {
        if (!r.ok) throw new Error('galat ' + r.status);
        items = items.filter(function (i) { return i.kode !== kode; });
        tulis(KEY_SAYA, daftarSaya().filter(function (s) { return s.kode !== kode; }));
        tulis(KEY_CACHE, items);
        tutupSheet(); gambarSemua(); toast('✅ Kuis ditarik dari Discover');
      }).catch(function (e) {
        tutupSheet(); toast(e && e.message === 'galat 403' ? '🔒 Hanya pembuat aslinya yang bisa menarik postingan ini.' : '❌ Gagal menarik. Periksa internet atau aturan Firestore.');
      });
    };
  }

  /* ---------- menu titik tiga ---------- */
  function tutupPop() {
    var p = $('dc-pop'); if (p) p.remove();
    document.removeEventListener('click', luarPop, true);
    window.removeEventListener('scroll', tutupPop, true);
  }
  function luarPop(e) { var p = $('dc-pop'); if (p && !p.contains(e.target)) { tutupPop(); e.stopPropagation(); e.preventDefault(); } }
  function menu(k, el) {
    tutupPop();
    var x = infoItem(k); if (!x) return;
    var aku = milikku(k), game = adalahGame(x), ada = game ? false : sudahUnduh(k), kelasMode = x.akses === 'kelas';
    function it(a, ico, t, d) { return '<button type="button" data-act="' + a + '"' + (d ? ' class="d"' : '') + '><i>' + ico + '</i>' + t + '</button>'; }
    var isi = (bolehLihat(k) ? it('soal', '👀', 'Pratinjau Soal') : '') + (aku
      ? it('bagi', '🚀', 'Bagikan ke Murid') + it('hasil', '📊', 'Hasil Murid') + it('papan', '🏆', 'Peringkat 10 Besar') + it('salin', '🔑', 'Salin Kode') +
        (kelasMode ? it('hapusdaftar', '🧹', 'Hapus dari Daftar', 1) : it('tarik', '🗑️', 'Tarik dari Discover', 1))
      : it('main', '▶️', 'Main Sekarang') + (ada ? it('buka', '✅', 'Buka di Latihan') : it('unduh', '⬇️', 'Unduh')) + it('papan', '🏆', 'Peringkat 10 Besar') + it('bagi', '↗️', 'Bagikan'));
    var p = document.createElement('div');
    p.id = 'dc-pop'; p.className = 'dc-pop gq-tampil-selalu'; p.style.visibility = 'hidden'; p.innerHTML = isi;
    document.body.appendChild(p);
    var r = el.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var l = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)), t = r.bottom + 6;
    if (t + h > window.innerHeight - 8) t = Math.max(8, r.top - h - 6);
    p.style.left = l + 'px'; p.style.top = t + 'px'; p.style.visibility = '';
    p.onclick = function (e) { var b = e.target.closest('[data-act]'); tutupPop(); if (b) aksi(b.getAttribute('data-act'), k); };
    setTimeout(function () { document.addEventListener('click', luarPop, true); window.addEventListener('scroll', tutupPop, true); }, 0);
  }

  /* ---------- klik di layar ---------- */
  function aksi(a, k) {
    if (a === 'unduh') unduh(k);
    else if (a === 'main') mainSekarang(k);
    else if (a === 'soal') pratinjauSoal(k);
    else if (a === 'bagi') bagi(k);
    else if (a === 'tarik') tarik(k);
    else if (a === 'buka') bukaLatihan();
    else if (a === 'ulang') muat(true);
    else if (a === 'posting') bukaPosting();
    else if (a === 'papan') bukaPeringkat(k);
    else if (a === 'hasil') bukaHasil(k);
    else if (a === 'salin') salin(k, '🔑 Kode ' + k + ' tersalin');
    else if (a === 'hapusdaftar') hapusDaftar(k);
    else if (a === 'reset') {
      f = { q: '', kelas: '', mapel: '', jenis: '' };
      var q = $('dc-q'); if (q) q.value = '';
      var sx = $('dc-sx'); if (sx) sx.style.display = 'none';
      gambarChip(); gambarDaftar();
    }
  }
  function klikLayar(e) {
    var b = e.target.closest('[data-act]');
    if (!b) {
      var c = e.target.closest('.dc-card');
      if (c) { var kk = c.getAttribute('data-k'); if (milikku(kk)) menu(kk, c.querySelector('.dc-more') || c); else pratinjau(kk); }
      return;
    }
    var a = b.getAttribute('data-act'), k = b.getAttribute('data-k');
    if (a === 'menu') menu(k, b); else aksi(a, k);
  }

  /* =====================================================================
     BARU : batas posting harian, Kode Kelas, Peringkat 10 besar, hasil murid
     ===================================================================== */
  var BATAS_HARI = 5; /* <<< UBAH ANGKA INI untuk mengganti batas posting per guru per hari */
  var KEY_KUOTA = 'gq_discover_kuota', KEY_PETA = 'gq_discover_peta', KEY_ANTRE = 'gq_discover_antre', KEY_NAMAKU = 'gq_discover_namaku';
  var SINGKAT = { rc: 'RANDOMCARD_V1', sp: 'SPINNER_V1', tl: 'TILES_V1', tk: 'TEMBAK_V1', ts: 'TEMBAKSALAH_V1', sn: 'SUSUN_V1', mm: 'MEMORI_V1', mn: 'MENARA_V1', db: 'DUEL_V1' };
  var RE_KODE = /^[A-HJKMNP-Z2-9]{6}$/;
  var tab = 'jelajah';

  /* ---------- pembantu data Firestore ---------- */
  function fs(o) {
    var r = {};
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (v == null) return;
      if (typeof v === 'boolean') r[k] = { booleanValue: v };
      else if (typeof v === 'number') r[k] = { integerValue: String(Math.round(v)) };
      else if (v instanceof Date) r[k] = { timestampValue: v.toISOString() };
      else r[k] = { stringValue: String(v) };
    });
    return r;
  }
  function fStr(fl, k) { return fl && fl[k] && fl[k].stringValue != null ? fl[k].stringValue : ''; }
  function fInt(fl, k) { return fl && fl[k] && fl[k].integerValue != null ? (parseInt(fl[k].integerValue, 10) || 0) : 0; }
  function fTgl(fl, k) { return fl && fl[k] && fl[k].timestampValue ? (Date.parse(fl[k].timestampValue) || 0) : 0; }
  function galatHttp(r) { var e = new Error('galat ' + r.status); e.status = r.status; return e; }
  function bersihNama(n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, 30); }
  function idNama(n) {
    var s = bersihNama(n).toLowerCase(), h = 5381, i;
    for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return 'n' + (s.replace(/[^a-z0-9]/g, '').slice(0, 12) || 'x') + '_' + h.toString(36);
  }
  function kunciJudul(j) { return String(j == null ? '' : j).slice(0, 60).trim().toLowerCase(); }
  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function durTeks(s) { s = Math.max(0, Math.round(+s || 0)); return s < 60 ? s + ' dtk' : Math.floor(s / 60) + ' mnt ' + (s % 60) + ' dtk'; }
  function dengan(ms, p) {
    return new Promise(function (ok) {
      var t = setTimeout(function () { ok(null); }, ms);
      p.then(function (v) { clearTimeout(t); ok(v); }, function () { clearTimeout(t); ok(null); });
    });
  }
  function spinnerHtml(t) {
    return '<div class="dc-center" style="padding:26px 0"><div class="dc-spin dc-spin-d" style="width:34px;height:34px;border-width:4px"></div><div class="dc-sh-t" style="justify-content:center;margin-top:14px">' + esc(t) + '</div></div>';
  }
  function galatSheet(ikon, judul, sub) {
    sheet('<div class="dc-center"><div style="font-size:46px">' + ikon + '</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">' + esc(judul) + '</div><div class="dc-sh-s">' + esc(sub) + '</div></div><button type="button" class="dc-sh-b s" id="dc-x">Tutup</button>');
    $('dc-x').onclick = tutupSheet;
  }
  function metaSaya(kode) { var a = daftarSaya(); for (var i = 0; i < a.length; i++) if (a[i].kode === kode) return a[i]; return null; }
  function infoItem(kode) {
    var s = metaSaya(kode), it = cariItem(kode);
    if (!s && !it) return null;
    var o = {};
    [it, s].forEach(function (src) { if (src) Object.keys(src).forEach(function (k) { if (src[k] !== '' && src[k] != null) o[k] = src[k]; }); });
    o.kode = kode; if (!o.akses) o.akses = 'publik';
    return o;
  }
  function simpanSaya(kode, inf, m, akses) {
    var s = daftarSaya();
    s.push({ kode: kode, k: inf.kunci, judul: inf.judul, jenis: inf.jenis || '', akses: akses, mapel: inf.mapel || '', kelas: m.kelas || '', jumlah: inf.jumlah || 0, penulis: m.penulis || '', dibuat: Date.now() });
    tulis(KEY_SAYA, s);
  }
  function toastAksi(teks, label, fn) {
    var l = $('gq-disc-toast'); if (l) l.remove();
    var e = document.createElement('div');
    e.id = 'gq-disc-toast'; e.className = 'gq-tampil-selalu dc-toast-aksi';
    e.innerHTML = '<span></span><button type="button"></button>';
    e.firstChild.textContent = teks; e.lastChild.textContent = label;
    e.lastChild.onclick = function () { e.remove(); fn(); };
    document.body.appendChild(e);
    setTimeout(function () { if (e.parentNode) e.remove(); }, 7000);
  }

  /* ---------- batas posting per hari ---------- */
  function kuotaLokal() { var k = baca(KEY_KUOTA, {}); return k && k.tgl === hariIni() ? (k.n || 0) : 0; }
  function tambahKuotaLokal() { tulis(KEY_KUOTA, { tgl: hariIni(), n: kuotaLokal() + 1 }); }
  function kuotaServer() {
    if (!O) return Promise.resolve(null);
    return dengan(6000, O.token().then(function (t) {
      if (!t) return null;
      var akar = O.B.replace(/\/dek$/, '');
      return O.af(akar + ':runQuery?key=' + O.K, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery: {
          from: [{ collectionId: 'dek' }],
          where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: t.uid } } },
          select: { fields: ['dibuat', 'publik', 'akses'].map(function (x) { return { fieldPath: x }; }) },
          limit: 300
        } })
      }).then(function (r) { if (!r.ok) throw galatHttp(r); return r.json(); }).then(function (arr) {
        var awal = new Date(); awal.setHours(0, 0, 0, 0); awal = awal.getTime();
        var n = 0;
        (arr || []).forEach(function (x) {
          if (!x || !x.document) return;
          var fl = x.document.fields || {};
          var posting = (fl.publik && fl.publik.booleanValue === true) || fl.akses;
          if (posting && fTgl(fl, 'dibuat') >= awal) n++;
        });
        return n;
      });
    }));
  }
  function sisaKuota() {
    return kuotaServer().then(function (n) {
      var pakai = Math.max(n == null ? 0 : n, kuotaLokal());
      return { pakai: pakai, sisa: Math.max(0, BATAS_HARI - pakai) };
    });
  }
  function htmlKuota(k) {
    if (k.sisa <= 0) return '<span>⛔</span><span>Batas posting hari ini tercapai (' + BATAS_HARI + ' dari ' + BATAS_HARI + '). Coba lagi besok ya.</span>';
    var d = ''; for (var i = 0; i < BATAS_HARI; i++) d += '<i class="' + (i < k.sisa ? 'on' : '') + '"></i>';
    return '<span>🗓️</span><span>Sisa posting hari ini: <b>' + k.sisa + '</b> dari ' + BATAS_HARI + '</span><span class="dc-dots">' + d + '</span>';
  }

  /* ---------- kirim skor (peringkat) & laporan kelas ---------- */
  function kirimSkor(kode, e) {
    var url = O.B + '/' + kode + '/skor/' + idNama(e.nama) + '?key=' + O.K;
    return fetch(url).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw galatHttp(r);
      return r.json();
    }).then(function (d) {
      var lama = d && d.fields ? fInt(d.fields, 'skor') : -1;
      if (lama >= e.skor) return { naik: false, terbaik: lama };
      return O.af(url, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: fs({ nama: e.nama, skor: e.skor, nilai: e.nilai, durasi: e.durasi, benar: e.benar, total: e.total, dibuat: new Date() }) })
      }).then(function (r) { if (!r.ok) throw galatHttp(r); return { naik: true, terbaik: e.skor }; });
    });
  }
  function kirimLaporan(kode, d) {
    return O.token().then(function (t) {
      var fl = fs({ nama: d.nama, kelas: d.kelas, judul: d.judul, tgl: d.tgl, skor: d.skor, acc: d.acc, h: d.h, l: d.l, t: d.t, dibuat: new Date() });
      if (t) fl.uid = { stringValue: t.uid };
      return O.af(O.B + '/' + kode + '/hasil?key=' + O.K, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fl }) });
    }).then(function (r) { if (!r.ok) throw galatHttp(r); return true; });
  }
  function antre(it) { var a = baca(KEY_ANTRE, []); a.push(it); if (a.length > 30) a = a.slice(-30); tulis(KEY_ANTRE, a); }
  function jalankan(it, tenang) {
    if (!O) return Promise.resolve();
    tulis(KEY_NAMAKU, it.e.nama);
    var p = it.kelas
      ? kirimLaporan(it.kode, it.d).then(function () { return kirimSkor(it.kode, it.e).catch(function () { return null; }); })
      : kirimSkor(it.kode, it.e);
    /* hasil masuk otomatis tanpa jendela/notifikasi; bila offline, diantre dan dikirim sendiri nanti */
    return p.then(function () {}, function (err) {
      if (err && (err.status === 403 || err.status === 400)) { return; }
      antre(it);
    });
  }
  function kosongkanAntre() {
    var a = baca(KEY_ANTRE, []);
    if (!a.length || !O || navigator.onLine === false) return;
    tulis(KEY_ANTRE, []);
    a.forEach(function (it) { if (it && it.kode && it.e) jalankan(it, true); });
  }
  window.addEventListener('online', kosongkanAntre);

  /* ---------- kuis selesai (dipanggil dari script.js lewat kirimKeAnalisis) ---------- */
  var terlacak = {};
  function paketOnline(judul) {
    var pk = paketSaya();
    for (var i = pk.length - 1; i >= 0; i--) {
      if (pk[i] && /^o_/.test(String(pk[i].uid || '')) && String(pk[i].judul || '') === String(judul || '')) return pk[i];
    }
    return null;
  }
  function lacakKuis(d) {
    if (!O || !d) return;
    var p = paketOnline(d.judul); if (!p) return;
    var tk = String(d.judul) + '|' + d.tgl + '|' + d.nama; if (terlacak[tk]) return; terlacak[tk] = 1;
    var kode = String(p.uid).slice(2), h = String(d.l || '').split('\t'), n = function (i) { return parseFloat(h[i]) || 0; };
    var benar = n(3);
    var e = { nama: bersihNama(d.nama), skor: Math.round(+d.skor || n(2)), nilai: Math.round(+d.acc || n(6)), durasi: Math.round(n(7)), benar: benar, total: benar + n(4) + n(5) };
    var dd = { nama: e.nama, kelas: bersihNama(d.kelas), judul: String(d.judul), tgl: String(d.tgl || ''), skor: e.skor, acc: e.nilai, h: String(d.h || ''), l: String(d.l || ''), t: String(d.t || '').slice(0, 1800) };
    if (p.akses === 'kelas') {
      if (!e.nama) return;
      setTimeout(function () { jalankan({ j: 'kuis', kode: kode, kelas: true, d: dd, e: e }); }, 1500);
    } else {
      setTimeout(function () { tanyaPapan(kode, dd, e, p.judul); }, 1800);
    }
  }
  /* skor kuis langsung dikirim ke peringkat (tanpa dialog); nama dari murid, bila kosong "Siswa" */
  function tanyaPapan(kode, dd, e) {
    e.nama = bersihNama(e.nama) || 'Siswa'; dd.nama = e.nama;
    jalankan({ j: 'kuis', kode: kode, kelas: false, d: dd, e: e });
  }
  var asliKirim = window.kirimKeAnalisis;
  window.kirimKeAnalisis = function (d) {
    var r;
    try { if (typeof asliKirim === 'function') r = asliKirim.apply(this, arguments); }
    finally { try { lacakKuis(d); } catch (x) {} }
    return r;
  };

  /* ---------- game selesai (dipanggil dari games.js setelah murid menyimpan skor) ---------- */
  function petaGame(tipe, judul, kode) { var p = baca(KEY_PETA, {}); p[tipe + '|' + kunciJudul(judul)] = kode; tulis(KEY_PETA, p); }
  function kodeGame(rec) {
    if (!rec || !SINGKAT[rec.g]) return '';
    return baca(KEY_PETA, {})[SINGKAT[rec.g] + '|' + kunciJudul(rec.j)] || '';
  }
  window.GQ_PAPAN_ADA = function (rec) { return !!(O && kodeGame(rec)); };
  window.GQ_PAPAN_GAME = function (rec) {
    var kode = O && kodeGame(rec); if (!kode) return;
    var b = +rec.b || 0, x = +rec.x || 0;
    jalankan({ j: 'game', kode: kode, kelas: false, e: { nama: bersihNama(rec.n), skor: Math.round(+rec.s || 0), nilai: (b + x) ? Math.round(b / (b + x) * 100) : 0, durasi: 0, benar: b, total: b + x } });
  };

  /* ---------- peringkat 10 besar ---------- */
  function banding(a, b) { return (b.skor - a.skor) || ((a.durasi > 0 && b.durasi > 0) ? a.durasi - b.durasi : 0) || (a.t - b.t); }
  function ambilSkor(kode, batas) {
    return fetch(O.B + '/' + kode + ':runQuery?key=' + O.K, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'skor' }], orderBy: [{ field: { fieldPath: 'skor' }, direction: 'DESCENDING' }], limit: batas || 100 } })
    }).then(function (r) { if (!r.ok) throw galatHttp(r); return r.json(); }).then(function (arr) {
      var out = [];
      (arr || []).forEach(function (x) {
        if (!x || !x.document) return;
        var fl = x.document.fields || {};
        out.push({ nama: fStr(fl, 'nama'), skor: fInt(fl, 'skor'), nilai: fInt(fl, 'nilai'), durasi: fInt(fl, 'durasi'), benar: fInt(fl, 'benar'), total: fInt(fl, 'total'), t: fTgl(fl, 'dibuat') });
      });
      return out.sort(banding);
    });
  }
  function avaHtml(nama) {
    var n = bersihNama(nama) || '?';
    return '<span class="dc-ava" style="background:' + warnaAva(n) + '">' + esc(n.charAt(0).toUpperCase()) + '</span>';
  }
  function metaBaris(r) {
    var a = [];
    if (r.total) a.push(r.benar + '/' + r.total + ' benar');
    if (r.durasi > 0) a.push('⏱ ' + durTeks(r.durasi));
    return a.join(' • ');
  }
  function gambarPeringkat(x, list) {
    var top = list.slice(0, 10), me = idNama(baca(KEY_NAMAKU, '')), medal = ['🥇', '🥈', '🥉'], i;
    var h = '<div class="pk-head"><span class="pk-trophy">🏆</span><div class="dc-sh-t" style="justify-content:center">Peringkat 10 Besar</div>' +
      '<div class="dc-sh-s" style="margin-bottom:4px">' + esc(x.judul || 'Kuis') + ' · ' + list.length + (list.length >= 100 ? '+' : '') + ' peserta</div></div>';
    if (!top.length) {
      h += '<div class="dc-empty" style="margin-top:10px"><span class="e">🚀</span><b>Belum ada skor</b><p>Jadilah yang pertama masuk peringkat!</p></div>';
    } else {
      h += '<div class="pk-pod">' + [1, 0, 2].map(function (k) {
        var r = top[k];
        if (!r) return '<div class="pk-p p' + (k + 1) + '" style="visibility:hidden"><span class="dc-ava"></span><div class="pk-pn">-</div><div class="pk-ps">0</div><div class="pk-bar"></div></div>';
        return '<div class="pk-p p' + (k + 1) + (idNama(r.nama) === me ? ' me' : '') + '">' + avaHtml(r.nama) + '<div class="pk-pn">' + esc(r.nama) + '</div><div class="pk-ps">' + r.skor + '</div><div class="pk-bar">' + medal[k] + '</div></div>';
      }).join('') + '</div>';
      if (top.length > 3) {
        h += '<div class="pk-list">' + top.slice(3).map(function (r, k) {
          return '<div class="pk-r' + (idNama(r.nama) === me ? ' me' : '') + '" style="--i:' + k + '"><span class="pk-no">' + (k + 4) + '</span>' + avaHtml(r.nama) +
            '<span class="pk-nm">' + esc(r.nama) + '<small>' + esc(metaBaris(r)) + '</small></span><span class="pk-sc">' + r.skor + '</span></div>';
        }).join('') + '</div>';
      }
      if (me) {
        for (i = 10; i < list.length; i++) {
          if (idNama(list[i].nama) === me) { h += '<div class="pk-you">Kamu ada di peringkat #' + (i + 1) + ' dengan skor ' + list[i].skor + '. Ayo naik ke 10 besar! 💪</div>'; break; }
        }
      }
    }
    return h + '<button type="button" class="dc-sh-b s" id="dc-rf">🔄 Segarkan</button><button type="button" class="dc-sh-b s" id="dc-x" style="background:transparent">Tutup</button>';
  }
  function bukaPeringkat(kode) {
    if (!O) return;
    var x = infoItem(kode) || { judul: 'Kuis' };
    sheet(spinnerHtml('Memuat peringkat…'));
    ambilSkor(kode, 100).then(function (list) {
      sheet(gambarPeringkat(x, list));
      $('dc-x').onclick = tutupSheet;
      $('dc-rf').onclick = function () { bukaPeringkat(kode); };
    }).catch(function () {
      galatSheet('📡', 'Peringkat belum bisa dimuat', 'Periksa internet kamu, lalu coba lagi.');
    });
  }

  /* ---------- guru: hasil semua murid ---------- */
  function infoKode(kode) {
    return fetch(O.B + '/' + kode + '?mask.fieldPaths=tutup&mask.fieldPaths=akses&key=' + O.K).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var fl = (d && d.fields) || {};
      return { tutup: !!(fl.tutup && fl.tutup.booleanValue), akses: fStr(fl, 'akses') };
    }).catch(function () { return { tutup: false, akses: '' }; });
  }
  function ambilHasil(kode) {
    var out = [];
    function hal(tok, n) {
      var u = O.B + '/' + kode + '/hasil?pageSize=300&key=' + O.K + (tok ? '&pageToken=' + encodeURIComponent(tok) : '');
      return O.af(u).then(function (r) { if (!r.ok) throw galatHttp(r); return r.json(); }).then(function (d) {
        (d.documents || []).forEach(function (doc) {
          var fl = doc.fields || {};
          out.push({ id: 'on-' + String(doc.name || '').split('/').pop(), nama: fStr(fl, 'nama'), kelas: fStr(fl, 'kelas'), judul: fStr(fl, 'judul'), tgl: fStr(fl, 'tgl'), skor: fInt(fl, 'skor'), acc: fInt(fl, 'acc'), h: fStr(fl, 'h'), l: fStr(fl, 'l'), t: fStr(fl, 't') });
        });
        return (d.nextPageToken && n < 8) ? hal(d.nextPageToken, n + 1) : out;
      });
    }
    return hal('', 0);
  }
  function rekapTeks(x, kode, list) {
    var t = 'REKAP: ' + (x.judul || '') + ' (kode ' + kode + ')\nPeserta: ' + list.length + '\n';
    list.forEach(function (r, i) { t += (i + 1) + '. ' + r.nama + ' - skor ' + r.skor + (r.total ? ' (' + r.benar + '/' + r.total + ' benar' + (r.durasi > 0 ? ', ' + durTeks(r.durasi) : '') + ')' : '') + '\n'; });
    return t;
  }
  function gambarHasil(kode, x, game, list, info) {
    var n = list.length, jum = 0, mx = 0;
    list.forEach(function (r) { jum += r.skor; if (r.skor > mx) mx = r.skor; });
    var rata = n ? Math.round(jum / n * 10) / 10 : 0, me = '';
    var h = '<div class="pk-head"><span class="pk-trophy">📊</span><div class="dc-sh-t" style="justify-content:center">Hasil Murid</div>' +
      '<div class="dc-sh-s" style="margin-bottom:0">' + esc(x.judul || '') + ' · Kode <b>' + kode + '</b>' + (info.tutup ? ' · 🔒 ditutup' : '') + '</div></div>' +
      '<div class="pk-st"><div><b>' + n + '</b><span>Peserta</span></div><div><b>' + rata + '</b><span>Rata-rata skor</span></div><div><b>' + mx + '</b><span>Tertinggi</span></div></div>';
    if (!n) {
      h += '<div class="dc-empty" style="margin-bottom:6px"><span class="e">⏳</span><b>Belum ada hasil masuk</b><p>Bagikan kodenya ke murid. Hasil muncul setelah mereka selesai mengerjakan.</p></div>';
    } else {
      h += '<div class="pk-scroll"><div class="pk-list">' + list.map(function (r, k) {
        return '<div class="pk-r" style="--i:' + Math.min(k, 12) + '"><span class="pk-no">' + (k + 1) + '</span>' + avaHtml(r.nama) +
          '<span class="pk-nm">' + esc(r.nama) + '<small>' + esc(metaBaris(r)) + '</small></span><span class="pk-sc">' + r.skor + '</span></div>';
      }).join('') + '</div></div>';
    }
    if (!game && info.akses === 'kelas') h += '<button type="button" class="dc-sh-b p" id="dc-imp">📈 Masukkan Laporan ke Analisis Kelas</button>';
    if (n) h += '<button type="button" class="dc-sh-b s" id="dc-rk">📋 Salin Rekap</button>';
    h += '<button type="button" class="dc-sh-b s" id="dc-tp">' + (info.tutup ? '🔓 Buka Kode Lagi' : '🔒 Tutup Kode (murid baru tidak bisa masuk)') + '</button>' +
      '<button type="button" class="dc-sh-b s" id="dc-x" style="background:transparent">Tutup</button>';
    return h;
  }
  function bukaHasil(kode) {
    if (!O) return;
    var x = infoItem(kode) || { judul: 'Kuis' }, game = adalahGame(x);
    sheet(spinnerHtml('Mengambil hasil murid…'));
    Promise.all([ambilSkor(kode, 300), infoKode(kode)]).then(function (r) {
      var list = r[0], info = r[1];
      sheet(gambarHasil(kode, x, game, list, info));
      $('dc-x').onclick = tutupSheet;
      if ($('dc-rk')) $('dc-rk').onclick = function () { salin(rekapTeks(x, kode, list), '📋 Rekap tersalin'); };
      $('dc-tp').onclick = function () {
        var b = $('dc-tp'); b.disabled = true;
        O.af(O.B + '/' + kode + '?updateMask.fieldPaths=tutup&key=' + O.K, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { tutup: { booleanValue: !info.tutup } } })
        }).then(function (rr) {
          if (!rr.ok) throw galatHttp(rr);
          toast(info.tutup ? '🔓 Kode dibuka lagi' : '🔒 Kode ditutup');
          bukaHasil(kode);
        }).catch(function () { b.disabled = false; toast('🔒 Hanya perangkat yang memposting yang bisa mengubah ini.'); });
      };
      if ($('dc-imp')) $('dc-imp').onclick = function () {
        var b = $('dc-imp'); b.disabled = true; b.innerHTML = '<span class="dc-spin"></span> Mengambil laporan…';
        ambilHasil(kode).then(function (arr) {
          b.disabled = false; b.textContent = '📈 Masukkan Laporan ke Analisis Kelas';
          if (typeof window.gqImporOnline !== 'function') { toast('ℹ️ Analisis Kelas hanya ada di halaman guru.'); return; }
          if (!arr.length) { toast('ℹ️ Belum ada laporan lengkap dari murid.'); return; }
          var baru = window.gqImporOnline(arr), lama = arr.length - baru;
          toastAksi('✅ ' + baru + ' laporan baru masuk' + (lama ? ' (' + lama + ' sudah ada)' : ''), '📈 Buka', function () { tutupSheet(); if (typeof window.bukaAnalisis === 'function') window.bukaAnalisis(); });
        }).catch(function (e) {
          b.disabled = false; b.textContent = '📈 Masukkan Laporan ke Analisis Kelas';
          toast(e && e.status === 403 ? '🔒 Hanya perangkat yang memposting yang bisa membaca laporan ini.' : '❌ Gagal mengambil laporan. Periksa internet.');
        });
      };
    }).catch(function () {
      galatSheet('📡', 'Hasil belum bisa dimuat', 'Periksa internet kamu, lalu coba lagi.');
    });
  }

  /* ---------- guru: tab Kelasku ---------- */
  function kartuSaya(s, i) {
    var m = infoItem(s.kode) || s, game = adalahGame(m), g = infoGame(m.jenis), t = tema(m.mapel);
    var ico = game ? (g ? g[2] : '🎮') : t[1], ca = game && g ? g[3] : t[2], cb = game && g ? g[4] : t[3];
    var kelasMode = m.akses === 'kelas';
    return '<div class="dc-card" data-k="' + s.kode + '" style="--a:' + ca + ';--b:' + cb + ';--i:' + Math.min(i, 10) + '">' +
      '<div class="dc-ban"><span class="dc-type">' + (kelasMode ? '🔑 Kode Kelas' : '🌍 Publik') + ' · ' + (game ? '🎮 Game' : '📝 Kuis') + '</span>' +
        '<span class="dc-emo">' + ico + '</span>' +
        '<button type="button" class="dc-more" data-act="menu" data-k="' + s.kode + '" aria-label="Menu">⋮</button></div>' +
      '<div class="dc-cb">' +
        '<div class="dc-name">' + esc(m.judul || ('Postingan ' + s.kode)) + '</div>' +
        '<button type="button" class="dc-kcode" data-act="salin" data-k="' + s.kode + '">' + s.kode + ' <small>📋</small></button>' +
        '<div class="dc-meta">' + (m.jumlah ? '<span class="dc-pill">❓ ' + m.jumlah + '</span>' : '') + (m.dibuat ? '<span class="dc-pill">🕒 ' + esc(lalu(m.dibuat)) + '</span>' : '') + '</div>' +
        '<div class="dc-act"><button type="button" class="dc-go" data-act="hasil" data-k="' + s.kode + '">📊 Hasil Murid</button>' +
          '<button type="button" class="dc-pkb" data-act="papan" data-k="' + s.kode + '" aria-label="Peringkat">🏆</button></div>' +
      '</div></div>';
  }
  function gambarKelasku() {
    var box = $('dc-list'); if (!box) return;
    box.classList.add('dc-satu');
    var a = daftarSaya().slice().reverse(), cnt = $('dc-count');
    if (cnt) cnt.textContent = '🔑 ' + a.length + ' postinganmu';
    if (!a.length) {
      box.innerHTML = '<div class="dc-empty"><span class="e">🔑</span><b>Belum ada postingan</b><p>Posting kuis dengan <b>Kode Kelas</b>, lalu pantau hasil murid dari sini.</p><button type="button" data-act="posting">📤 Posting</button></div>';
      return;
    }
    box.innerHTML = a.map(kartuSaya).join('');
  }
  function setTab(t) {
    tab = t;
    [].forEach.call(document.querySelectorAll('#dc-tabs [data-t]'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
    gambarSemua();
  }
  function hapusDaftar(kode) {
    var x = infoItem(kode);
    sheet('<div class="dc-center"><div style="font-size:44px">🧹</div><div class="dc-sh-t" style="justify-content:center;margin-top:6px">Hapus dari daftar?</div>' +
      '<div class="dc-sh-s">“' + esc(x ? x.judul : 'Postingan') + '” hanya hilang dari daftar Kelasku. Kodenya tetap berlaku, tetapi kamu tidak bisa lagi membuka hasil muridnya dari sini.</div></div>' +
      '<button type="button" class="dc-sh-b d" id="dc-ya">Ya, Hapus dari Daftar</button><button type="button" class="dc-sh-b s" id="dc-x">Batal</button>');
    $('dc-x').onclick = tutupSheet;
    $('dc-ya').onclick = function () { tulis(KEY_SAYA, daftarSaya().filter(function (s) { return s.kode !== kode; })); tutupSheet(); gambarSemua(); toast('🧹 Dihapus dari daftar'); };
  }
  function catatanAkses(akses) {
    return akses === 'kelas' ? '<div class="dc-note">🔑 Ini kuis/game kelas dari gurumu. Hasil dan namamu akan dikirim ke gurumu setelah selesai.</div>' : '';
  }

  /* ---------- pintu masuk dari bar bawah ---------- */
  window.bukaDiscover = function () {
    pasangGaya();
    var el = buatLayar(); if (!el) return;
    if (typeof window.sembunyikanSemuaLayar === 'function') window.sembunyikanSemuaLayar();
    window.asalDariKuis = false;
    el.classList.add('gq-active');
    window.scrollTo(0, 0);
    if (!items.length) { var c = baca(KEY_CACHE, []); if (c.length) items = c; }
    muat(false);
    kosongkanAntre();
  };
  window.GQ_DISCOVER_AMBIL = function (k) { unduh(k, true); };

  /* ---------- dari tautan / kode: langsung masuk ke kuis atau game-nya ---------- */
  /* masuk langsung lewat tautan: lepas kunci awal, agar dialog/jendela jeda tidak ikut tersembunyi */
  function bukaKunci() { var k = $('kunci-awal-home'); if (k) k.remove(); }
  function bukaKuisLangsung(kode, sem) {
    var i = paketSaya().findIndex(function (x) { return x.uid === 'o_' + kode; });
    if (i < 0 || typeof window.pilihDanMain !== 'function' || !window.muatPaketBaruKeMesin) return bukaLatihan();
    if (!sem) tabKuis = 'unduh';
    bukaKunci();
    window.pilihDanMain(i);
    toast(paketSaya()[i].akses === 'kelas' ? '🔑 Kuis kelas: hasilmu akan dikirim ke gurumu' : sem ? '▶ Main langsung · tidak disimpan' : '📥 Kuis tersimpan di Latihan › Diunduh');
  }
  function bukaGameLangsung(tipe, judul) {
    var inf = GAME[tipe], A = inf && window[inf[0]], k = kunciJudul(judul), GS = window.GameShell;
    var g = A && A.gqDaftar && A.gqDaftar().filter(function (x) { return kunciJudul(x.judul) === k; }).pop();
    if (!g || !GS) return false;
    bukaKunci();
    if (A === window.RandomCard) { window.bukaGames(); A.ke('daftar'); } else A.buka();
    GS.tab(inf[0], 'unduh');
    GS.main(inf[0], g.id);
    return true;
  }
  function bukaGameDariKode(kode) {
    var p = baca(KEY_PETA, {}), t = Object.keys(p).filter(function (x) { return p[x] === kode; })[0];
    return !!t && bukaGameLangsung(t.split('|')[0], t.slice(t.indexOf('|') + 1));
  }

  /* ---------- MAIN SEKARANG: pratinjau, lalu unduh sementara di balik layar (dibersihkan diam-diam setelah selesai) ---------- */
  var KEM = 'gq_discover_sementara';
  var LAYAR_GAME = { RANDOMCARD_V1: 'gq-games', SPINNER_V1: 'gq-spinner', TILES_V1: 'gq-tiles', TEMBAK_V1: 'gq-tembak', TEMBAKSALAH_V1: 'gq-tembaksalah', SUSUN_V1: 'gq-susun', MEMORI_V1: 'gq-memori', KATAACAK_V1: 'gq-kata', TANGGA_V1: 'gq-tangga', MENARA_V1: 'gq-menara', DUEL_V1: 'gq-duel' };
  function tandaSem(j, judul, kode, tipe) { var a = baca(KEM, []); a.push({ j: j, judul: judul, kode: kode, tipe: tipe || '', t: Date.now() }); tulis(KEM, a); }
  function lepasSem(kode) { var a = baca(KEM, []), b = a.filter(function (s) { return s.kode !== kode; }); if (b.length !== a.length) tulis(KEM, b); }
  function ada(sel) { return !!document.querySelector(sel); }
  function dipakai(s) {
    if (s.j === 'kuis') return ada('#gq-start.gq-active,#gq-play.gq-active,#gq-result.gq-active,#gq-report.gq-active');
    return ada('#' + (LAYAR_GAME[s.tipe] || 'x') + '.gq-active') || ada('[id^="gq-"][id$="-play"]:not(.gq-screen),[id^="gq-"][id$="-dlg"],#gq-sp-q');
  }
  function hapusSem(s) {
    if (s.j === 'kuis') {
      var P = paketSaya(), i = P.findIndex(function (x) { return x.uid === 'o_' + s.kode; });
      if (i < 0) return;
      P.splice(i, 1); window.tulisSimpanan('gq_paket_soal', P);
      if (typeof window.renderBeranda === 'function') window.renderBeranda();
    } else {
      var inf = GAME[s.tipe], A = inf && window[inf[0]], k = kunciJudul(s.judul);
      var g = A && A.gqHapus && A.gqDaftar().filter(function (x) { return kunciJudul(x.judul) === k; }).pop();
      if (!g) return;
      A.gqHapus(g.id);
      var p = baca(KEY_PETA, {}); delete p[s.tipe + '|' + k]; tulis(KEY_PETA, p);
      tulis(KEY_GUNDUH, baca(KEY_GUNDUH, []).filter(function (x) { return x !== s.kode; }));
    }
  }
  function sapuSementara() {
    var a = baca(KEM, []); if (!a.length || $('rg-tanya')) return;
    var sisa = a.filter(function (s) { if (Date.now() - s.t < 6000 || dipakai(s)) return true; try { hapusSem(s); } catch (e) {} return false; });
    if (sisa.length !== a.length) tulis(KEM, sisa);
  }
  setInterval(sapuSementara, 3000); setTimeout(sapuSementara, 1500);

  /* ---------- PRATINJAU SOAL: lihat contoh soal sebelum memilih (hanya pertanyaan, tanpa pilihan & kunci) ---------- */
  var cachePv = {}, JK = { bank: 'pg', pg: 'pg', kompleks: 'pgk', pgk: 'pgk', bs: 'bs' }, NJ = { pg: 'PG', pgk: 'PGK', bs: 'B/S' };
  function bacaSoal(p) {
    var o = (p.games && p.games[0]) || p, out = [];
    function tambah(t, j) {
      String(t || '').split('\n').forEach(function (l) {
        var a = l.split('|').map(function (x) { return x.trim(); });
        if (a.length < 2 || !a[0]) return;
        out.push({ a: a, t: j || (/^(b|s|benar|salah)$/i.test(a[1]) && a.length <= 4 ? 'bs' : a.length >= 5 ? 'pg' : '') });
      });
    }
    Object.keys(o).forEach(function (k) {
      var v = o[k], j = JK[k.toLowerCase()];
      if (typeof v === 'string' && (j || v.indexOf('|') > 0)) tambah(v, j);
      else if (Array.isArray(v)) v.forEach(function (x) { if (typeof x === 'string') tambah(x, j); });
    });
    return out;
  }
  function htmlSoal(s) {
    return '<div class="pv-q"><span class="dc-pill" style="margin-right:6px">' + (NJ[s.t] || 'Soal') + '</span>' + esc(s.a[0].replace(/@\w+/g, '🖼️')) + '</div>';
  }
  /* pratinjau: khusus guru, dan hanya milik sendiri atau yang diizinkan pembuatnya */
  function bolehLihat(k) { return GURU && (milikku(k) || !!(infoItem(k) || {}).pratinjau); }
  function pratinjauSoal(kode) {
    if (!bolehLihat(kode)) return;
    var x = infoItem(kode) || {};
    sheet(spinnerHtml('Memuat soal…'));
    (cachePv[kode] ? Promise.resolve(cachePv[kode]) : fetch(O.B + '/' + kode + '?key=' + O.K).then(function (r) { if (!r.ok) throw galatHttp(r); return r.json(); }).then(function (d) { return (cachePv[kode] = JSON.parse(d.fields.data.stringValue)); })).then(function (p) {
      var L = bacaSoal(p), n = 6, c = {};
      L.forEach(function (s) { c[s.t] = (c[s.t] || 0) + 1; });
      sheet('<div class="dc-sh-t" style="word-break:break-word">👀 ' + esc(x.judul || p.judul || 'Soal') + '</div>' +
        '<div class="dc-meta" style="margin:8px 0 2px"><span class="dc-pill">❓ ' + L.length + ' soal</span>' + Object.keys(c).map(function (t) { return '<span class="dc-pill">' + (NJ[t] || 'Lainnya') + ' ' + c[t] + '</span>'; }).join('') + '</div>' +
        (L.length ? '<div class="pv-box" id="pv-box"></div><button type="button" class="dc-sh-b s" id="pv-lagi">＋ Lebih banyak</button>' : '<div class="dc-note">Isi soal belum bisa dibaca untuk pratinjau.</div>') +
        '<button type="button" class="dc-sh-b g" id="pv-main">▶ Main Sekarang</button><button type="button" class="dc-sh-b s" id="dc-x" style="background:transparent">Tutup</button>');
      function isi() {
        $('pv-box').innerHTML = L.slice(0, n).map(htmlSoal).join('');
        $('pv-lagi').style.display = n >= L.length ? 'none' : '';
      }
      if (L.length) { isi(); $('pv-lagi').onclick = function () { n += 6; isi(); }; }
      $('pv-main').onclick = function () { mainSekarang(kode); };
      $('dc-x').onclick = tutupSheet;
    }).catch(function () { galatSheet('📡', 'Soal belum bisa dimuat', 'Periksa internet kamu, lalu coba lagi.'); });
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = '.pv-box{max-height:50vh;overflow-y:auto;margin:0 -4px;padding:0 4px}' +
      '.pv-q{margin-top:8px;padding:11px 12px;border-radius:15px;background:var(--k-s2,#f1f4fb);color:var(--k-strong,#0f172a);font-size:13.5px;font-weight:800;line-height:1.4;word-break:break-word}';
    document.head.appendChild(st);
  })();

  function mainSekarang(k) { tutupSheet(); unduh(k, true, true); }
  function pratinjau(k) {
    var x = infoItem(k); if (!x) return;
    var game = adalahGame(x), g = infoGame(x.jenis), t = tema(x.mapel), sdh = game ? sudahGame(k) : sudahUnduh(k);
    var nama = x.penulis || 'Guru', sub = [x.mapel, x.kelas].filter(Boolean).join(' · ');
    var o = sheet('<div class="dc-pv-ban" style="--a:' + (g ? g[3] : t[2]) + ';--b:' + (g ? g[4] : t[3]) + '"><span class="dc-pv-emo">' + (game ? (g ? g[2] : '🎮') : t[1]) + '</span>' +
      '<span class="dc-pv-ty">' + (game ? '🎮 ' + esc(g ? g[1] : 'Game') : '📝 Kuis') + '</span></div>' +
      '<div class="dc-sh-t" style="word-break:break-word">' + esc(x.judul) + '</div>' +
      '<div class="dc-by" style="margin:8px 0 0"><span class="dc-ava" style="background:' + warnaAva(nama) + '">' + esc(nama.trim().charAt(0).toUpperCase() || 'G') + '</span><span class="t">' + esc(nama) + (x.dibuat ? ' · ' + lalu(x.dibuat) : '') + '</span></div>' +
      '<div class="dc-meta" style="margin-top:10px">' + (sub ? '<span class="dc-pill">📚 ' + esc(sub) + '</span>' : '') + (x.jumlah ? '<span class="dc-pill">❓ ' + x.jumlah + ' soal</span>' : '') + (sdh ? '<span class="dc-pill aku">✓ Tersimpan</span>' : '') + '</div>' +
      (x.deskripsi ? '<div class="dc-sh-s" style="margin:12px 0 0;word-break:break-word">' + esc(x.deskripsi) + '</div>' : '') +
      (bolehLihat(k) ? '<button type="button" class="dc-sh-b s" id="dc-pv-soal">👀 Pratinjau Soal</button>' : '') +
      '<button type="button" class="dc-sh-b g dc-pv-go" id="dc-pv-main">▶ Main Sekarang</button>' +
      '<button type="button" class="dc-sh-b s" id="dc-pv-simpan">' + (sdh ? (game ? '🎮 Buka di Games' : '✅ Buka di Latihan') : '⬇️ Simpan ke Diunduh') + '</button>' +
      '<div class="dc-sh-s" style="text-align:center;margin:10px 0 0">' + (sdh ? 'Sudah ada di perangkatmu.' : 'Main Sekarang tidak menyimpan apa-apa. Perlu internet.') + '</div>');
    if (bolehLihat(k)) $('dc-pv-soal').onclick = function () { pratinjauSoal(k); };
    $('dc-pv-main').onclick = function () { mainSekarang(k); };
    $('dc-pv-simpan').onclick = function () { tutupSheet(); if (!sdh) unduh(k); else if (game) { if (window.bukaGames) window.bukaGames(); } else bukaLatihan(); };
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = '.dc-pv-ban{position:relative;overflow:hidden;margin:0 0 14px;padding:24px 16px 18px;border-radius:22px;text-align:center;color:#fff;background:linear-gradient(135deg,var(--a),var(--b))}' +
      '.dc-pv-ban::before,.dc-pv-ban::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.15)}.dc-pv-ban::before{width:140px;height:140px;right:-36px;top:-48px}.dc-pv-ban::after{width:96px;height:96px;left:-28px;bottom:-40px}' +
      '.dc-pv-emo{position:relative;display:block;font-size:64px;line-height:1;filter:drop-shadow(0 8px 12px rgba(0,0,0,.28));animation:dc-float 3.4s ease-in-out infinite}' +
      '.dc-pv-ty{position:relative;display:inline-block;margin-top:10px;padding:4px 12px;border-radius:99px;background:rgba(255,255,255,.22);font-size:11.5px;font-weight:900}' +
      '.dc-pv-go{margin-top:16px;min-height:56px;font-size:16px;animation:dc-pv-p 2s ease-in-out infinite}@keyframes dc-pv-p{50%{box-shadow:0 12px 30px rgba(22,163,74,.58)}}' +
      '@media (prefers-reduced-motion:reduce){.dc-pv-emo,.dc-pv-go{animation:none}}';
    document.head.appendChild(st);
  })();

  /* ---------- tempat khusus "Diunduh": tab kecil di daftar Kuis dan di tiap Game (bar utama tetap 5) ---------- */
  var tabKuis = 'milik', renderAsli = window.renderBeranda, dupAsli = window.duplikatPaket;
  function dariUnduh(p) { return /^o_/.test(String((p && p.uid) || '')); }
  window.GQ_TAB_KUIS = function (v) { tabKuis = v; window.dekUtamaAktif = null; window.renderBeranda(); };
  window.GQ_UNDUHAN = function (ns, judul) {
    var t = Object.keys(GAME).filter(function (k) { return GAME[k][0] === ns; })[0];
    return t ? (baca(KEY_PETA, {})[t + '|' + kunciJudul(judul)] || '') : '';
  };
  if (typeof renderAsli === 'function') {
    /* daftar disaring tanpa menggeser nomor urut (sparse), jadi tombol Main/Edit/Hapus tetap menunjuk kuis yang benar */
    window.renderBeranda = function () {
      var semua = window.daftarPaket, lihat = [], n = 0, GS = window.GameShell;
      if (!Array.isArray(semua)) return renderAsli.apply(this, arguments);
      lihat.length = semua.length;
      semua.forEach(function (p, i) { var u = dariUnduh(p); if (u) n++; if (u === (tabKuis === 'unduh')) lihat[i] = p; });
      window.daftarPaket = lihat;
      try { renderAsli.apply(this, arguments); } finally { window.daftarPaket = semua; }
      var box = $('deck-list-container'); if (!box || !GS) return;
      var lama = box.querySelector('.dl-seg'); if (lama) lama.remove();
      box.insertAdjacentHTML('afterbegin', GS.seg(tabKuis, n, 'GQ_TAB_KUIS(', true));
      if (tabKuis === 'unduh' && !n) box.insertAdjacentHTML('beforeend', GS.kosong());
    };
    window.renderBeranda();
  }
  /* salinan kuis unduhan = milik sendiri */
  if (typeof dupAsli === 'function') window.duplikatPaket = function () {
    var n = window.daftarPaket.length; dupAsli.apply(this, arguments);
    var z = window.daftarPaket[n];
    if (z && z.uid) { delete z.uid; window.tulisSimpanan('gq_paket_soal', window.daftarPaket); window.renderBeranda(); }
  };


  /* ---------- kuis unduhan tanpa izin edit: tombol ✏️ 📋 📤 💾 disembunyikan dan fungsinya ditolak ---------- */
  var AKSI_KUNCI = ['bukaEditor', 'duplikatPaket', 'bagikanPaket', 'unduhFilePaket'];
  function terkunciEdit(p) { return dariUnduh(p) && p.izinEdit !== true; }
  AKSI_KUNCI.forEach(function (n) {
    var asli = window[n]; if (typeof asli !== 'function') return;
    window[n] = function (i) {
      if (terkunciEdit(paketSaya()[i])) { toast('🔒 Pembuat kuis ini tidak mengizinkan edit atau salin'); return; }
      return asli.apply(this, arguments);
    };
  });
  var eksporAsli = window.eksporSatuDekUtuh;
  if (typeof eksporAsli === 'function') window.eksporSatuDekUtuh = function () {
    var semua = window.daftarPaket;
    window.daftarPaket = semua.filter(function (p) { return !terkunciEdit(p); });
    try { return eksporAsli.apply(this, arguments); } finally { window.daftarPaket = semua; }
  };
  function sembunyikanAksi() {
    [].forEach.call(document.querySelectorAll('#deck-list-container button[onclick]'), function (b) {
      var m = /^(\w+)\((\d+)\)/.exec(b.getAttribute('onclick'));
      if (m && AKSI_KUNCI.indexOf(m[1]) >= 0 && terkunciEdit(paketSaya()[m[2]])) b.style.display = 'none';
    });
  }
  /* menu ⋮ kartu kuis sudah ada di aplikasi: cukup sisipkan "Posting" saat menunya muncul */
  function sisipPosting() {
    if (!GURU || !O) return;
    var semua = [].slice.call(document.querySelectorAll('button'));
    semua.filter(function (b) { return /Bagikan Kode\s*$/.test(b.textContent); }).forEach(function (bagi) {
      var daftar = bagi.parentNode; if (daftar.querySelector('.dc-menu-post')) return;
      var i = -1, kotak = daftar;
      for (var n = 0; n < 3 && i < 0 && kotak && kotak !== document.body; n++, kotak = kotak.parentNode) {
        var teks = [].map.call(kotak.querySelectorAll('*'), function (e) { return e.textContent.replace(/^\s*📄\s*/, '').trim(); });
        i = paketSaya().findIndex(function (p) { return p && teks.indexOf(String(p.judul).trim()) >= 0; });
      }
      if (i < 0 || !bisaPostingKuis(paketSaya()[i])) return;
      var b = bagi.cloneNode(false);
      b.removeAttribute('id'); b.removeAttribute('onclick'); b.classList.add('dc-menu-post');
      b.textContent = '🚀 Posting ke Discover';
      b.onclick = function (e) {
        e.stopPropagation();
        var tutup = daftar;
        while (tutup.parentNode && tutup !== document.body && getComputedStyle(tutup).position !== 'fixed') tutup = tutup.parentNode;
        if (tutup !== document.body) tutup.click(); /* ketuk latar = tutup menu */
        bukaPosting(i);
      };
      daftar.insertBefore(b, daftar.querySelector('button'));
    });
  }
  if (window.MutationObserver) new MutationObserver(sisipPosting).observe(document.body, { childList: true, subtree: true });
  var daftarBox = $('deck-list-container');
  if (daftarBox && window.MutationObserver) { new MutationObserver(sembunyikanAksi).observe(daftarBox, { childList: true, subtree: true }); sembunyikanAksi(); }

  /* ---------- tombol pilihan kuis: lepas fokus/hover setelah ditekan dan saat soal berganti ---------- */
  (function () {
    var st = document.createElement('style');
    st.textContent = '.gq-opt{-webkit-tap-highlight-color:transparent;touch-action:manipulation}.gq-opt:focus{outline:none}.gq-opts-lepas .gq-opt{pointer-events:none}';
    document.head.appendChild(st);
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.gq-opt'); if (b) setTimeout(function () { b.blur(); }, 0); }, true);
    var q = $('gq-qtext'), o = $('gq-options');
    if (q && o && window.MutationObserver) new MutationObserver(function () {
      o.classList.add('gq-opts-lepas'); [].forEach.call(o.children, function (b) { b.blur(); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { o.classList.remove('gq-opts-lepas'); }); });
    }).observe(q, { childList: true, characterData: true, subtree: true });
  })();

  /* sudah siap lebih awal agar bar bawah tidak menunggu */
  pasangGaya();
  setTimeout(kosongkanAntre, 3000);
  if ($('gq-app')) buatLayar();
  else document.addEventListener('DOMContentLoaded', buatLayar);
})();
