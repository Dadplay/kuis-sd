/* PENILAIAN KELAS: input nilai cepat di HP + konversi otomatis (soal benar / poin / langsung) + rekap salin ke Excel */
(function () {
  'use strict';
  const KEY = 'gq_nilai_v1', $ = (s) => ov && ov.querySelector(s);
  const rd = (k, d) => { try { return window.bacaSimpanan ? bacaSimpanan(k, d) : (JSON.parse(localStorage.getItem(k)) || d); } catch (e) { return d; } };
  const wr = (k, v) => { try { window.tulisSimpanan ? tulisSimpanan(k, v) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const JN = { kuis: ['Kuis', '🎯', '#6366f1'], latihan: ['Latihan Singkat', '✏️', '#0ea5e9'], praktik: ['Praktik', '🛠️', '#10b981'], ph: ['Penilaian Harian', '📝', '#f59e0b'], ujian: ['Ujian', '🏆', '#ef4444'] };
  const MP = ['IPAS', 'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'PPKn', 'PJOK', 'Seni Rupa', 'Pendidikan Agama', 'Bahasa Minang'];
  const UNIT = { s: 'soal benar', p: 'poin', n: 'nilai' };
  const PAD = ['7', '8', '9', '⌫', '4', '5', '6', ',', '1', '2', '3', 'MAKS', '0', 'ABSEN', '◀', '▶'];
  let D = rd(KEY, null) || { k: [], ak: '' }, ov, L = 'home', P, F, sel = 0, buf = '', RM = '', tt;

  /* saat fitur guru terbuka, layar portal di belakangnya tidak digambar ulang (scroll jadi ringan) */
  if (!window.gqGuruBuka) window.gqGuruBuka = function (d) {
    var n = Math.max(0, (window.gqGuruN || 0) + d); window.gqGuruN = n;
    document.body.classList.toggle('gq-guru-open', n > 0);
    if (!document.getElementById('gq-guru-st')) { var s = document.createElement('style'); s.id = 'gq-guru-st'; s.textContent = 'body.gq-guru-open>*:not(.gq-tampil-selalu){content-visibility:hidden;contain-intrinsic-size:auto 1000px}'; document.head.appendChild(s); }
  };
  const save = () => wr(KEY, D);
  const K = () => D.k.find((k) => k.id === D.ak) || D.k[0];
  const fmt = (n, d) => n == null ? '–' : String(+(+n).toFixed(d == null ? 1 : d)).replace('.', ',');
  const cv = (p, v, k) => { const f = Math.pow(10, k.des); return Math.round(Math.min(100, v / p.N * 100) * f + 1e-9) / f; };
  const nl = (p, id, k) => typeof p.sk[id] === 'number' ? cv(p, p.sk[id], k) : null;
  const avg = (a) => { a = a.filter((x) => x != null); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
  const tg = (p) => p.d ? p.d.slice(8, 10) + '/' + p.d.slice(5, 7) : '';
  const hari = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const out = (k, n) => n == null ? '' : fmt(n, 1).replace(',', k.ds || ',');
  const col = (n, k) => n == null ? '#94a3b8' : n < k.kkm ? '#dc2626' : '#059669';
  const mdl = (p) => p.md === 's' ? p.N + ' soal' : p.md === 'p' ? 'maks ' + p.N + ' poin' : 'nilai 0–100';
  const kosong = (p, k) => k.s.findIndex((s) => p.sk[s.id] === undefined);
  const find = (id) => K().p.find((p) => p.id === id);
  const num = (b) => parseFloat(String(b).replace(',', '.'));

  const toast = (m) => { const e = $('#nl-ts'); if (!e) return; e.textContent = m; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = ''; }, 1800); };
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(30); } catch (e) { } const c = $('#nl-cur'); if (c) { c.classList.remove('nl-shk'); void c.offsetWidth; c.classList.add('nl-shk'); } };
  const salin = (t, ok) => {
    const f = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-1000px'; document.body.appendChild(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { } a.remove(); toast(r ? ok : 'Gagal menyalin'); };
    try { navigator.clipboard.writeText(t).then(() => toast(ok), f); } catch (e) { f(); }
  };
  // tombol hapus 2 ketukan (tanpa confirm(), aman di APK)
  const arm = (t, lb) => { if (t.dataset.ar) return 1; t.dataset.ar = 1; const o = t.innerHTML; t.innerHTML = lb || '⚠️ Ketuk lagi untuk hapus'; setTimeout(() => { if (t.isConnected) { t.innerHTML = o; delete t.dataset.ar; } }, 3000); return 0; };
  const sheet = (h) => { const s = $('#nl-sh'); s.innerHTML = '<div class="box">' + h + '</div>'; s.className = 'on'; };
  const tutupSheet = () => { const s = $('#nl-sh'); if (s) { s.className = ''; s.innerHTML = ''; } };

  const CSS = `@keyframes nl-in{from{opacity:0;transform:translateY(24px)}}@keyframes nl-out{to{opacity:0;transform:translateY(24px)}}@keyframes nl-sw{from{opacity:0;transform:translateY(10px)}}@keyframes nl-up{from{transform:translateY(100%)}}@keyframes nl-fd{from{opacity:0}}@keyframes nl-shk{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#nl{--bg:#eef0f9;--cd:#fff;--tx:#1e1b4b;--mu:#64748b;--br:#e3e6f3;--cb:#eef2ff;--ct:#3730a3;--in:#f8faff;--key:#f1f3fb;position:fixed;inset:0;z-index:100050;display:flex;flex-direction:column;background:var(--bg);color:var(--tx);animation:nl-in .28s cubic-bezier(.2,.8,.2,1)}
html[data-theme="dark"] #nl{--bg:#0b1020;--cd:#161d33;--tx:#e5e7f5;--mu:#9aa3c0;--br:#2a3354;--cb:#252d52;--ct:#c7d2fe;--in:#0f1528;--key:#232c52}
#nl.out{animation:nl-out .2s ease-in forwards}#nl *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;touch-action:manipulation}#nl button{font-family:inherit;cursor:pointer;border:0;transition:transform .1s}#nl button:active{transform:scale(.95)}
.nl-top{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 14px;background:linear-gradient(135deg,#312e81 0%,#4f46e5 55%,#7c3aed 100%);color:#fff;border-radius:0 0 24px 24px;box-shadow:0 6px 20px rgba(49,46,129,.35);position:relative;z-index:2}
.nl-top .tt{flex:1;min-width:0}.nl-top b{display:block;font-size:17px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nl-top small{display:block;font-size:11.5px;opacity:.88;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#nl .nb{flex:0 0 auto;width:auto;height:auto;min-width:42px;min-height:42px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.22);color:#fff;font-size:18px;font-weight:900;white-space:nowrap}
.nl-sc{flex:1;overflow:auto;padding:14px 14px 16px;-webkit-overflow-scrolling:touch}.nl-sw{animation:nl-sw .25s ease-out}
.nl-card{background:var(--cd);border:1px solid var(--br);border-radius:20px;padding:15px;margin-bottom:12px;box-shadow:0 3px 14px rgba(0,0,0,.08)}
.lb{font-size:12px;font-weight:800;color:var(--mu);margin:13px 0 7px;letter-spacing:.2px}.lb:first-child{margin-top:0}
.in{width:100%;border:1.5px solid var(--br);border-radius:14px;padding:13px;font-size:15px;font-family:inherit;color:var(--tx);background:var(--in)}.in:focus{outline:none;border-color:#8b5cf6;box-shadow:0 0 0 4px rgba(124,58,237,.18)}
.ch{display:flex;gap:8px;overflow-x:auto;padding:2px 0 12px}.ch2{display:flex;flex-wrap:wrap;gap:8px}
#nl .nl-c{flex:0 0 auto;border-radius:999px;padding:11px 16px;background:var(--cb);color:var(--ct);border:1px solid var(--br);font-weight:800;font-size:13px;white-space:nowrap}#nl .nl-c.on{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;border-color:transparent;box-shadow:0 4px 12px rgba(99,102,241,.4)}
#nl .nl-b{flex:1;border-radius:16px;padding:14px;font-weight:900;font-size:14px;min-height:52px;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;box-shadow:0 6px 16px rgba(79,70,229,.35)}#nl .nl-b.s{background:var(--cb);color:var(--ct);box-shadow:none}#nl .nl-b.r{background:rgba(239,68,68,.14);color:#ef4444;box-shadow:none}#nl .nl-b.wide{width:100%;margin-top:8px;text-align:left}
#nl-bt{background:var(--cd);border-top:1px solid var(--br)}.bb{display:flex;gap:10px;padding:10px 14px calc(12px + env(safe-area-inset-bottom,0px))}
.pc{display:flex;gap:12px;align-items:center;cursor:pointer;padding:13px}.pc .ic{flex:0 0 auto;width:46px;height:46px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:22px}.pc .bd{flex:1;min-width:0}.pj{font-size:11.5px;font-weight:800;color:var(--mu)}.pn{font-size:15.5px;font-weight:900;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pm{font-size:11.5px;color:var(--mu);margin:3px 0 7px}
.pb{height:6px;border-radius:9px;background:var(--cb);overflow:hidden}.pb i{display:block;height:100%;border-radius:9px;transition:width .4s}.pc .av{flex:0 0 auto;text-align:center;min-width:44px}.pc .av b{display:block;font-size:22px;font-weight:900;line-height:1}.pc .av small{font-size:10px;color:var(--mu)}
#nl .nl-m{flex:0 0 auto;width:38px;height:38px;border-radius:12px;background:var(--cb);color:var(--ct);font-size:18px;font-weight:900}
#nl .md{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px;border-radius:16px;background:var(--cb);margin-bottom:8px;border:2px solid transparent;color:var(--tx)}#nl .md.on{border-color:#818cf8;box-shadow:0 0 0 3px rgba(129,140,248,.25)}.md span{font-size:24px}.md b{display:block;font-size:14px}.md small{color:var(--mu);font-size:11.5px}
.stp{display:flex;gap:8px;margin-bottom:10px}#nl .stp button{flex:0 0 56px;height:52px;border-radius:14px;background:var(--cb);color:var(--ct);font-size:24px;font-weight:900}.stp input{flex:1;min-width:0;text-align:center;font-size:22px;font-weight:900}
.tg{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:14px;font-weight:700}.tg input{width:22px;height:22px}
.pvr{display:flex;flex-wrap:wrap;gap:6px}.pvr div{background:rgba(16,185,129,.15);color:#10b981;border-radius:10px;padding:7px 11px;font-size:13px;font-weight:800}
.rw{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:16px;background:var(--cd);border:1px solid var(--br);margin-bottom:7px;min-height:54px;transition:background .15s,box-shadow .15s}.rw.on{background:var(--cb);border-color:#818cf8;box-shadow:0 0 0 3px rgba(129,140,248,.3)}
.rw .no{flex:0 0 30px;height:30px;border-radius:50%;background:var(--cb);color:var(--ct);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px}.rw.on .no{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff}.rw .nm{flex:1;font-size:13.5px;font-weight:700;line-height:1.25}.rw .rv{min-width:56px;text-align:center;font-weight:900;font-size:15px;background:var(--in);border:1px solid var(--br);border-radius:10px;padding:6px 8px}.rw .nv{min-width:46px;text-align:right;font-size:21px;font-weight:900}
#nl-cur{margin:10px 12px 4px;border-radius:18px;padding:10px 14px 6px;background:linear-gradient(135deg,#312e81,#6d28d9);color:#fff}.cn{font-size:12.5px;font-weight:800;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cr{display:flex;align-items:baseline;gap:8px}.cvl{font-size:36px;font-weight:900;min-width:30px}.cu{font-size:13px;opacity:.85;flex:1}.cx{font-size:15px;font-weight:800}.cx b{font-size:26px;padding:1px 8px;background:#fff;border-radius:10px}.ci{font-size:11.5px;opacity:.8;padding-bottom:4px}.nl-shk{animation:nl-shk .18s}
.pad{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:6px 12px calc(12px + env(safe-area-inset-bottom,0px))}#nl .pad button{height:52px;border-radius:15px;background:var(--key);color:var(--tx);font-size:22px;font-weight:900;box-shadow:0 3px 0 rgba(0,0,0,.18)}#nl .pad .op{background:var(--cb);color:var(--ct)}#nl .pad .mk{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#451a03;font-size:14px}#nl .pad .ab{background:rgba(239,68,68,.16);color:#ef4444;font-size:12px}#nl .pad .go{background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-size:15px}#nl .pad button:disabled{opacity:.3}
#nl-sh{position:absolute;inset:0;background:rgba(0,0,0,.55);display:none;align-items:flex-end}#nl-sh.on{display:flex;animation:nl-fd .2s}#nl-sh .box{width:100%;max-height:82%;overflow:auto;background:var(--cd);color:var(--tx);border-radius:24px 24px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));animation:nl-up .28s cubic-bezier(.2,.8,.2,1)}.sh-t{font-size:16px;font-weight:900;margin-bottom:4px}.sm{font-size:12.5px;color:var(--mu);margin-bottom:10px}
#nl-ts{position:absolute;left:50%;bottom:110px;transform:translate(-50%,10px);background:#0f172a;color:#fff;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:700;opacity:0;pointer-events:none;transition:.2s;max-width:90%;text-align:center;z-index:5}#nl-ts.on{opacity:1;transform:translate(-50%,0)}
.nl-t{border-collapse:collapse;font-size:12.5px;width:100%}.nl-t th,.nl-t td{padding:9px 8px;border-bottom:1px solid var(--br);text-align:center;white-space:nowrap}.nl-t th{background:var(--cb);color:var(--ct);font-size:11.5px}.nl-t th small{display:block;font-weight:600;color:var(--mu)}.nl-t .sk{position:sticky;left:0;background:var(--cd);text-align:left;max-width:130px;overflow:hidden;text-overflow:ellipsis;font-weight:700}.nl-t th.sk{background:var(--cb)}.nl-t tfoot td{font-weight:900;background:var(--cb)}
.cvg{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}.cvg div{background:var(--cb);border-radius:12px;padding:7px;text-align:center}.cvg b{display:block;font-size:14px}.cvg i{font-style:normal;font-size:13px;color:#10b981;font-weight:800}
.sg{display:flex;gap:8px}#nl .sg button{flex:1;padding:13px 6px;border-radius:14px;background:var(--cb);color:var(--ct);font-weight:800;font-size:13px}#nl .sg button.on{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff}
.sr{display:flex;gap:8px;align-items:center;margin-bottom:7px}.sr span{width:24px;text-align:center;font-size:12px;color:var(--mu);font-weight:800}.sr .in{padding:10px}#nl .sr .nl-m{width:auto;padding:0 11px}
.em{text-align:center;color:var(--mu);font-size:14px;line-height:1.5;padding:18px}#nl .em .nl-b{margin-top:12px;width:100%}
@media(prefers-reduced-motion:reduce){#nl,#nl *{animation:none!important;transition:none!important}}`;

  /* ---------- layar ---------- */
  function home(k) {
    const ch = (D.k.length > 1 ? '<div class="ch">' + D.k.map((x) => `<button class="nl-c${x.id === k.id ? ' on' : ''}" data-a="kelas" data-id="${x.id}">🏫 ${esc(x.n)}</button>`).join('') + '</div>' : '') +
      '<div class="ch">' + k.m.map((m) => `<button class="nl-c${m.id === k.am ? ' on' : ''}" data-a="mapel" data-id="${m.id}">${esc(m.n)}</button>`).join('') + '<button class="nl-c" data-a="atur">＋ Mapel</button></div>';
    if (!k.s.length || !k.m.length) return ch + '<div class="nl-card em">Isi dulu daftar siswa dan mata pelajaran.<button class="nl-b" data-a="atur">⚙️ Buka Pengaturan</button></div>';
    const ps = k.p.filter((p) => p.m === k.am).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
    if (!ps.length) return ch + '<div class="nl-card em">Belum ada penilaian untuk mapel ini.<br>Tekan <b>＋ Penilaian Baru</b> di bawah.</div>';
    return ch + ps.map((p) => {
      const isi = k.s.filter((s) => p.sk[s.id] !== undefined).length, a = avg(k.s.map((s) => nl(p, s.id, k))), c = JN[p.j][2];
      return `<div class="nl-card pc" data-a="buka" data-id="${p.id}"><div class="ic" style="background:${c}26;color:${c}">${JN[p.j][1]}</div><div class="bd"><div class="pj">${JN[p.j][0]} · ${tg(p)}</div><div class="pn">${esc(p.t)}</div><div class="pm">${mdl(p)} · ${isi}/${k.s.length} terisi</div><div class="pb"><i style="width:${Math.round(isi / k.s.length * 100)}%;background:${c}"></i></div></div><div class="av"><b style="color:${col(a, k)}">${fmt(a)}</b><small>rata²</small></div><button class="nl-m" data-a="menu" data-id="${p.id}">⋯</button></div>`;
    }).join('');
  }

  const draft = (k, j) => ({ j, t: JN[j][0] + ' ' + (k.p.filter((p) => p.m === k.am && p.j === j).length + 1), auto: 1, d: hari(), md: 's', N: F ? F.N : 15, dc: 0 });
  function form(k) {
    const m = k.m.find((x) => x.id === k.am), md = (v, ik, jd, ct) => `<button class="md${F.md === v ? ' on' : ''}" data-a="mode" data-v="${v}"><span>${ik}</span><div><b>${jd}</b><small>${ct}</small></div></button>`;
    return `<div class="nl-card"><div class="lb">Mapel: ${esc(m ? m.n : '')}</div><div class="lb">Jenis penilaian</div><div class="ch2">${Object.keys(JN).map((j) => `<button class="nl-c${F.j === j ? ' on' : ''}" data-a="jenis" data-v="${j}">${JN[j][1]} ${JN[j][0]}</button>`).join('')}</div>` +
      `<div class="lb">Judul</div><input class="in" data-f="t" value="${esc(F.t)}"><div class="lb">Tanggal</div><input class="in" type="date" data-f="d" value="${F.d}"></div>` +
      `<div class="nl-card"><div class="lb">Cara memberi skor</div>${md('s', '✅', 'Jumlah soal benar', 'mis. 13 benar dari 15 soal')}${md('p', '⭐', 'Poin', 'mis. 36 dari 40 poin')}${md('n', '💯', 'Nilai langsung', 'ketik 0 sampai 100')}` +
      (F.md === 'n' ? '' : `<div class="lb">${F.md === 's' ? 'Jumlah soal' : 'Skor maksimal (poin)'}</div><div class="stp"><button data-a="step" data-v="-1">−</button><input class="in" type="number" inputmode="numeric" data-f="N" value="${F.N}"><button data-a="step" data-v="1">＋</button></div><div class="ch2">${[5, 10, 15, 20, 25, 30, 40, 50, 100].map((n) => `<button class="nl-c${+F.N === n ? ' on' : ''}" data-a="nchip" data-v="${n}">${n}</button>`).join('')}</div>`) +
      (F.md === 's' ? '' : `<label class="tg"><input type="checkbox" data-f="dc"${F.dc ? ' checked' : ''}> Boleh pakai koma (mis. 7,5)</label>`) + '<div class="lb">Hasil konversi otomatis</div><div id="nl-pv"></div></div>';
  }
  function pv() {
    const e = $('#nl-pv'); if (!e) return; const N = F.md === 'n' ? 100 : +F.N, k = K();
    if (F.md === 'n') { e.innerHTML = '<div class="sm">Nilai yang diketik langsung menjadi nilai akhir.</div>'; return; }
    if (!(N >= 1)) { e.innerHTML = '<div class="sm">Isi angka dulu.</div>'; return; }
    const a = []; for (let i = 0; i < 5 && N - i >= 0; i++) a.push(`<div>${N - i} → ${fmt(cv({ N }, N - i, k))}</div>`);
    e.innerHTML = `<div class="pvr">${a.join('')}</div><div class="sm" style="margin-top:8px">Nilai = skor ÷ ${N} × 100. Tabel lengkap ada di menu ⋯</div>`;
  }

  const row = (s, i, k) => {
    const v = P.sk[s.id], on = i === sel, typing = on && buf !== '', b = typing ? num(buf) : v, n = typeof b === 'number' && !isNaN(b) ? cv(P, b, k) : null;
    return `<div class="rw${on ? ' on' : ''}" data-a="pilih" data-i="${i}"><span class="no">${i + 1}</span><span class="nm">${esc(s.n)}</span><span class="rv">${typing ? buf + '▏' : v === 'x' ? 'Tdk hadir' : v == null ? '·' : fmt(v, 2)}</span><span class="nv" style="color:${col(n, k)}">${n == null ? '–' : fmt(n)}</span></div>`;
  };
  function cur() {
    const k = K(), s = k.s[sel], e = $('#nl-cur'); if (!e || !s) return;
    const v = buf !== '' ? num(buf) : P.sk[s.id], ok = typeof v === 'number' && !isNaN(v), n = ok ? cv(P, v, k) : null, isi = k.s.filter((x) => P.sk[x.id] !== undefined).length;
    e.innerHTML = `<div class="cn">${sel + 1}. ${esc(s.n)}</div><div class="cr"><span class="cvl">${buf !== '' ? buf : v === 'x' ? 'Tdk hadir' : ok ? fmt(v, 2) : '–'}</span><span class="cu">/ ${P.N} ${UNIT[P.md]}</span>${P.md === 'n' ? '' : `<span class="cx">→ <b style="color:${col(n, k)}">${n == null ? '–' : fmt(n)}</b></span>`}</div><div class="ci">Terisi ${isi}/${k.s.length} · Rata-rata ${fmt(avg(k.s.map((x) => nl(P, x.id, k))))}</div>`;
  }
  function drawIsi(sc) {
    const k = K(); $('#nl-rows').innerHTML = k.s.map((s, i) => row(s, i, k)).join(''); cur();
    if (sc) { const e = $('#nl-rows .on'); e && e.scrollIntoView({ block: 'center' }); }
  }
  const commit = () => { if (buf !== '') { const x = num(buf); if (!isNaN(x)) P.sk[K().s[sel].id] = x; buf = ''; save(); } };
  function adv() { save(); if (sel < K().s.length - 1) sel++; else toast('✅ Sampai siswa terakhir'); drawIsi(1); }
  function next() { commit(); adv(); }
  function key(v) {
    const s = K().s[sel]; if (!s) return;
    if (/^\d$/.test(v)) {
      const b = buf === '0' ? v : buf + v, x = num(b);
      if (x > P.N || /,\d{3}/.test(b)) return buzz();
      buf = b; if (!P.dc && (b === '0' || x * 10 > P.N)) return next(); // angka sudah pasti: langsung lanjut
    } else if (v === ',') { if (!buf.includes(',')) buf = (buf || '0') + ','; }
    else if (v === '⌫') { if (buf) buf = buf.slice(0, -1); else { delete P.sk[s.id]; save(); } }
    else if (v === 'MAKS') { P.sk[s.id] = P.N; buf = ''; return adv(); }
    else if (v === 'ABSEN') { P.sk[s.id] = 'x'; buf = ''; return adv(); }
    else if (v === '◀') { commit(); sel = Math.max(0, sel - 1); }
    else if (v === '▶') return next();
    drawIsi(v === '◀');
  }

  function rekapData(k, m) {
    const ps = k.p.filter((p) => p.m === m.id).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0), rows = k.s.map((s) => { const a = ps.map((p) => nl(p, s.id, k)); return { s, a, r: avg(a) }; });
    return { ps, rows, cm: ps.map((p, i) => avg(rows.map((r) => r.a[i]))), cr: avg(rows.map((r) => r.r)) };
  }
  function rekap(k) {
    const m = k.m.find((x) => x.id === RM) || k.m[0]; if (!m) return '<div class="nl-card em">Belum ada mata pelajaran.</div>'; RM = m.id;
    const ch = '<div class="ch">' + k.m.map((x) => `<button class="nl-c${x.id === m.id ? ' on' : ''}" data-a="rekapm" data-id="${x.id}">${esc(x.n)}</button>`).join('') + '</div>', R = rekapData(k, m);
    if (!R.ps.length) return ch + '<div class="nl-card em">Belum ada penilaian untuk ' + esc(m.n) + '.</div>';
    const td = (n) => `<td style="color:${col(n, k)};font-weight:800">${n == null ? '' : fmt(n)}</td>`;
    return ch + `<div class="nl-card" style="padding:0;overflow:auto"><table class="nl-t"><thead><tr><th class="sk">Nama</th>${R.ps.map((p) => `<th style="border-top:4px solid ${JN[p.j][2]}">${esc(p.t)}<small>${tg(p)}</small></th>`).join('')}<th>Rata²</th></tr></thead><tbody>${R.rows.map((r, i) => `<tr><td class="sk">${i + 1}. ${esc(r.s.n)}</td>${r.a.map(td).join('')}${td(r.r)}</tr>`).join('')}</tbody><tfoot><tr><td class="sk">Rata-rata kelas</td>${R.cm.map(td).join('')}${td(R.cr)}</tr></tfoot></table></div>`;
  }

  function atur(k) {
    const seg = (key, o) => `<div class="sg">${o.map(([v, l]) => `<button class="${String(k[key]) === String(v) ? 'on' : ''}" data-a="seg" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
    return `<div class="nl-card"><div class="lb">Kelas</div><div class="ch2">${D.k.map((x) => `<button class="nl-c${x.id === k.id ? ' on' : ''}" data-a="kelas" data-id="${x.id}">${esc(x.n)}</button>`).join('')}<button class="nl-c" data-a="newkelas">＋ Kelas Baru</button></div>` +
      `<div class="lb">Nama kelas</div><input class="in" data-f="kn" value="${esc(k.n)}"><div class="lb">KKM (batas tuntas, nilai di bawahnya berwarna merah)</div><input class="in" type="number" inputmode="numeric" data-f="kkm" value="${k.kkm}">` +
      `<div class="lb">Pembulatan nilai</div>${seg('des', [[0, 'Bulat (87)'], [1, '1 desimal (86,7)']])}<div class="lb">Desimal saat disalin ke Excel</div>${seg('ds', [[',', 'Koma (86,7)'], ['.', 'Titik (86.7)']])}` +
      (D.k.length > 1 ? '<button class="nl-b r wide" data-a="delkelas">🗑️ Hapus kelas ini</button>' : '') + '</div>' +
      `<div class="nl-card"><div class="lb">Mata pelajaran</div><div class="ch2">${k.m.map((m) => `<button class="nl-c on" data-a="delmapel" data-id="${m.id}">${esc(m.n)} ✕</button>`).join('') || '<div class="sm">Belum ada.</div>'}</div><div class="lb">Tambah cepat</div><div class="ch2">${MP.filter((n) => !k.m.some((m) => m.n === n)).map((n) => `<button class="nl-c" data-a="addmapel" data-v="${n}">＋ ${n}</button>`).join('')}</div><div class="lb">Atau ketik sendiri</div><div class="stp"><input class="in" id="nl-mi" placeholder="Nama mapel"><button data-a="addmapel" style="width:70px">＋</button></div></div>` +
      `<div class="nl-card"><div class="lb">Daftar siswa (${k.s.length})</div><textarea class="in" id="nl-ta" rows="4" placeholder="Tempel daftar nama, satu nama per baris. Nomor di depan otomatis dibuang."></textarea><button class="nl-b wide" data-a="addsiswa" style="text-align:center">＋ Tambahkan ke daftar</button><div class="lb">Ketuk nama untuk mengubah</div>${k.s.map((s, i) => `<div class="sr"><span>${i + 1}</span><input class="in" data-f="sn" data-id="${s.id}" value="${esc(s.n)}"><button class="nl-m" data-a="delsiswa" data-id="${s.id}">✕</button></div>`).join('')}</div>`;
  }

  function draw(anim) {
    const k = K(); if (!k) return;
    const T = { home: ['📊 Penilaian Kelas', `${k.n} · ${k.s.length} siswa · KKM ${k.kkm}`], baru: [F && F.id ? 'Ubah Penilaian' : 'Penilaian Baru', k.n], isi: [P && P.t, P && `${mdl(P)} · ${k.n}`], rekap: ['📋 Rekap Nilai', k.n], atur: ['⚙️ Pengaturan', 'Kelas, mapel, siswa'] }[L];
    $('#nl-tt').textContent = T[0]; $('#nl-sb').textContent = T[1];
    $('#nl-ac').innerHTML = L === 'home' ? '<button class="nb" data-a="atur">⚙️</button>' : L === 'isi' ? `<button class="nb" data-a="menu" data-id="${P.id}">⋯</button>` : '';
    const sc = $('#nl-sc'), bb = (h) => `<div class="bb">${h}</div>`;
    sc.innerHTML = { home, baru: form, isi: () => '<div id="nl-rows"></div>', rekap, atur }[L](k);
    const keys = () => '<div id="nl-cur"></div><div class="pad">' + PAD.map((v) => `<button class="${v === 'MAKS' ? 'mk' : v === 'ABSEN' ? 'ab' : v === '▶' ? 'go' : /\d/.test(v) ? '' : 'op'}"${v === ',' && !P.dc ? ' disabled' : ''} data-a="k" data-v="${v}">${v === 'ABSEN' ? 'Tdk hadir' : v === 'MAKS' ? 'MAKS ' + P.N : v}</button>`).join('') + '</div>';
    $('#nl-bt').innerHTML = L === 'isi' ? keys() : bb({ home: '<button class="nl-b s" data-a="rekap">📊 Rekap</button><button class="nl-b" data-a="baru" style="flex:2">＋ Penilaian Baru</button>', baru: `<button class="nl-b" data-a="simpanbaru">${F && F.id ? '💾 Simpan' : 'Mulai Input ▶'}</button>`, rekap: '<button class="nl-b" data-a="salinrekap">📋 Salin ke Excel / Sheets</button>', atur: '<button class="nl-b" data-a="back">✔ Selesai</button>' }[L]);
    if (L === 'isi') drawIsi(1); if (L === 'baru') pv();
    if (anim) { sc.scrollTop = 0; sc.classList.remove('nl-sw'); void sc.offsetWidth; sc.classList.add('nl-sw'); }
  }
  const go = (l) => { L = l; draw(1); };
  const tutup = () => { const o = ov; ov = null; window.gqGuruBuka(-1); o.classList.add('out'); setTimeout(() => o.remove(), 200); };

  function menu(id) {
    const p = find(id), b = (a, t, c) => `<button class="nl-b ${c || 's'} wide" data-a="${a}" data-id="${id}">${t}</button>`;
    sheet(`<div class="sh-t">${esc(p.t)}</div><div class="sm">${mdl(p)}</div>` + b('ubah', '✏️ Ubah judul / jumlah soal') + b('tabel', '🔢 Tabel konversi') + (L === 'isi' ? b('maks', '⚡ Isi yang masih kosong = nilai maksimal') + b('salinkolom', '📋 Salin kolom nilai (tempel ke Excel)') + b('kosongkan', '🧹 Kosongkan semua nilai', 'r') : '') + b('dup', '📑 Duplikat penilaian') + b('hapusP', '🗑️ Hapus penilaian', 'r'));
  }

  function act(t) {
    const a = t.dataset.a, v = t.dataset.v, id = t.dataset.id, k = K();
    switch (a) {
      case 'back': if (L === 'home') return tutup(); if (L === 'isi') commit(); return go('home');
      case 'kelas': D.ak = id; save(); return draw(L !== 'atur');
      case 'mapel': k.am = id; save(); return draw();
      case 'atur': return go('atur');
      case 'rekap': RM = k.am; return go('rekap');
      case 'rekapm': RM = id; return draw();
      case 'baru': if (!k.m.length || !k.s.length) { go('atur'); return toast('Isi siswa dan mapel dulu'); } F = draft(k, 'kuis'); return go('baru');
      case 'ubah': tutupSheet(); F = Object.assign({}, find(id), { auto: 0 }); return go('baru');
      case 'jenis': F.j = v; if (F.auto) F.t = draft(k, v).t; return draw();
      case 'mode': F.md = v; if (v === 'n') F.N = 100; else if (+F.N === 100 && v === 's') F.N = 15; return draw();
      case 'step': F.N = Math.max(1, (+F.N || 0) + +v); return draw();
      case 'nchip': F.N = +v; return draw();
      case 'simpanbaru': {
        if (F.md === 'n') F.N = 100; if (F.md === 's') F.dc = 0;
        if (!(+F.N >= 1)) return toast('Isi jumlah soal / skor maksimal'); if (!F.t.trim()) return toast('Isi judul penilaian');
        if (F.id) { Object.assign(find(F.id), { j: F.j, t: F.t.trim(), d: F.d, md: F.md, N: +F.N, dc: F.dc ? 1 : 0 }); save(); return go('home'); }
        P = { id: uid(), m: k.am, j: F.j, t: F.t.trim(), d: F.d || hari(), md: F.md, N: +F.N, dc: F.dc ? 1 : 0, sk: {} }; k.p.push(P); save(); sel = 0; buf = ''; return go('isi');
      }
      case 'buka': P = find(id); sel = Math.max(0, kosong(P, k)); buf = ''; return go('isi');
      case 'pilih': commit(); sel = +t.dataset.i; return drawIsi();
      case 'k': return key(v);
      case 'menu': return menu(id);
      case 'tabel': {
        const p = find(id); let h = `<div class="sh-t">Tabel konversi</div><div class="sm">${esc(p.t)} · Nilai = skor ÷ ${p.N} × 100 · ${k.des ? '1 desimal' : 'dibulatkan'}</div>`;
        h += p.md === 'n' ? '<div class="sm">Mode nilai langsung tidak perlu konversi.</div>' : p.N > 60 ? '<div class="sm">Skor maksimal besar, cukup pakai rumus di atas. Aplikasi menghitungnya otomatis.</div>' : '<div class="cvg">' + Array.from({ length: p.N + 1 }, (_, i) => `<div><b>${i}</b><i>${fmt(cv(p, i, k))}</i></div>`).join('') + '</div>';
        return sheet(h);
      }
      case 'maks': k.s.forEach((s) => { if (P.sk[s.id] === undefined) P.sk[s.id] = P.N; }); save(); tutupSheet(); return drawIsi();
      case 'kosongkan': if (!arm(t)) return; P.sk = {}; save(); sel = 0; buf = ''; tutupSheet(); return drawIsi(1);
      case 'salinkolom': tutupSheet(); return salin(k.s.map((s) => out(k, nl(P, s.id, k))).join('\n'), 'Kolom nilai disalin');
      case 'dup': { const p = find(id), c = Object.assign({}, p, { id: uid(), t: p.t + ' (salinan)', sk: {} }); k.p.push(c); save(); tutupSheet(); draw(); return toast('Penilaian diduplikat'); }
      case 'hapusP': if (!arm(t)) return; k.p = k.p.filter((p) => p.id !== id); save(); tutupSheet(); return go('home');
      case 'salinrekap': {
        const m = k.m.find((x) => x.id === RM) || k.m[0], R = rekapData(k, m), r = [['No', 'Nama'].concat(R.ps.map((p) => p.t), 'Rata-rata')].concat(R.rows.map((x, i) => [i + 1, x.s.n].concat(x.a.map((n) => out(k, n)), out(k, x.r))), [['', 'Rata-rata kelas'].concat(R.cm.map((n) => out(k, n)), out(k, R.cr))]);
        return salin(r.map((x) => x.map((c) => String(c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n'), 'Rekap disalin. Tempel di Excel / Sheets');
      }
      case 'seg': k[t.dataset.k] = t.dataset.k === 'des' ? +v : v; save(); return draw();
      case 'newkelas': { const n = { id: uid(), n: 'Kelas ' + (D.k.length + 1), kkm: k.kkm, des: k.des, ds: k.ds, s: [], m: [], am: '', p: [] }; D.k.push(n); D.ak = n.id; save(); return draw(1); }
      case 'delkelas': if (!arm(t)) return; D.k = D.k.filter((x) => x.id !== k.id); D.ak = D.k[0].id; save(); return draw(1);
      case 'addmapel': {
        const n = (v || ($('#nl-mi').value || '')).trim(); if (!n) return;
        if (!k.m.some((m) => m.n.toLowerCase() === n.toLowerCase())) { const m = { id: uid(), n }; k.m.push(m); if (!k.am) k.am = m.id; } save(); return draw();
      }
      case 'delmapel': if (!arm(t, 'Hapus + nilainya?')) return; k.m = k.m.filter((m) => m.id !== id); k.p = k.p.filter((p) => p.m !== id); if (k.am === id) k.am = k.m[0] ? k.m[0].id : ''; save(); return draw();
      case 'addsiswa': {
        const a = $('#nl-ta').value.split('\n').map((x) => x.replace(/^\s*\d+\s*[.)\-:\t]*\s*/, '').trim()).filter(Boolean);
        a.forEach((n) => k.s.push({ id: uid(), n })); save(); draw(); return toast(a.length + ' siswa ditambahkan');
      }
      case 'delsiswa': if (!arm(t, 'Yakin?')) return; k.s = k.s.filter((s) => s.id !== id); save(); return draw();
    }
  }

  window.bukaNilai = function () {
    if (ov) return;
    if (!document.getElementById('nl-style')) { const s = document.createElement('style'); s.id = 'nl-style'; s.textContent = CSS; document.head.appendChild(s); }
    if (!D.k.length) { const n = { id: uid(), n: 'Kelas 3', kkm: 75, des: 0, ds: ',', s: [], m: [], am: '', p: [] }; D.k.push(n); D.ak = n.id; }
    D.k.forEach((k) => { if (!k.am && k.m[0]) k.am = k.m[0].id; });
    const k = K(); L = k.s.length && k.m.length ? 'home' : 'atur'; buf = '';
    ov = document.createElement('div'); ov.id = 'nl'; ov.className = 'gq-tampil-selalu';
    ov.innerHTML = '<div class="nl-top"><button class="nb" data-a="back">←</button><div class="tt"><b id="nl-tt"></b><small id="nl-sb"></small></div><div id="nl-ac"></div></div><div class="nl-sc" id="nl-sc"></div><div id="nl-bt"></div><div id="nl-sh"></div><div id="nl-ts"></div>';
    document.body.appendChild(ov); window.gqGuruBuka(1);
    ov.addEventListener('click', (e) => { if (e.target.id === 'nl-sh') return tutupSheet(); const t = e.target.closest('[data-a]'); if (t && ov.contains(t)) act(t); });
    ov.addEventListener('input', (e) => {
      const t = e.target, f = t.dataset.f, k = K(); if (!f) return;
      if (f === 'kn') k.n = t.value; else if (f === 'kkm') k.kkm = +t.value || 75; else if (f === 'sn') { const s = k.s.find((x) => x.id === t.dataset.id); if (s) s.n = t.value; }
      else if (f === 't' || f === 'd') { F[f] = t.value; if (f === 't') F.auto = 0; } else if (f === 'N') { F.N = +t.value || 0; pv(); } else if (f === 'dc') F.dc = t.checked ? 1 : 0;
      if (L === 'atur') save();
    });
    draw(1);
  };
})();
