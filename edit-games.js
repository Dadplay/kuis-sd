/* ===== EDITOR GAMES v2 : tampilan baru layar edit semua game (muat SETELAH games.js; fungsi simpan/info tidak berubah) ===== */
(function () {
  'use strict';
  var A = { 'gq-games': ['#f43f5e', '#be123c'], 'gq-spinner': ['#8b5cf6', '#4f46e5'], 'gq-tiles': ['#14b8a6', '#059669'], 'gq-tembak': ['#f97316', '#e11d48'], 'gq-tembaksalah': ['#06b6d4', '#2563eb'], 'gq-susun': ['#ec4899', '#7c3aed'], 'gq-memori': ['#fb7185', '#f97316'], 'gq-kata': ['#0ea5e9', '#6366f1'], 'gq-tangga': ['#22c55e', '#ca8a04'], 'gq-menara': ['#8b5cf6', '#f59e0b'], 'gq-duel': ['#ef4444', '#6d28d9'] };
  var IDS = Object.keys(A), PRE = ['rc', 'sp', 'tl', 'tk', 'ts', 'sn', 'mm', 'kt', 'ut', 'mn', 'db'], q = 0;
  var CARD = PRE.map(function (p) { return '.' + p + '-card'; }).join(','), IN = PRE.map(function (p) { return '.' + p + '-in'; }).join('|'), LB = PRE.map(function (p) { return '.' + p + '-lbl'; }).join('|'), KC = PRE.map(function (p) { return '.' + p + '-kc'; }).join('|');
  var P = 'html:root body :is(' + IDS.map(function (i) { return '#' + i; }).join(',') + ').ge.ge ';
  function R(s, d) { return s.split('|').map(function (x) { return P + x; }).join(',') + '{' + d + '}'; }
  var GR = 'linear-gradient(135deg,var(--ga),var(--gb))';

  var st = document.createElement('style');
  st.textContent = IDS.map(function (i) { return '#' + i + '{--ga:' + A[i][0] + ';--gb:' + A[i][1] + '}'; }).join('') +
    '.ge{--gt:var(--k-ac2)}@supports(color:color-mix(in srgb,red,blue)){.ge{--gt:color-mix(in srgb,var(--ga) 60%,var(--k-strong))}}' +
    P.trim() + '{display:block !important;column-count:auto !important}' +
    R('>*', 'flex-shrink:0;min-height:min-content;grid-column:auto !important') +
    R('.ge-hero', 'background:' + GR + ' !important;border-radius:28px;padding:18px !important;margin:8px 0 12px !important;position:relative;overflow:hidden;box-shadow:0 16px 32px -14px var(--ga)') +
    R('.ge-hero *', 'color:#fff !important') +
    R('.ge-hero>div:first-child', 'background:rgba(255,255,255,.22) !important;border:0 !important;width:60px !important;height:60px !important;border-radius:20px !important') +
    R('.ge-hero::after', 'content:"";position:absolute;right:-34px;top:-44px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.16);pointer-events:none') +
    R('.ge-judul', 'background:var(--k-s1);color:var(--k-tx);border:1px solid var(--k-line);border-radius:22px;padding:14px 16px 16px;margin-bottom:12px;box-shadow:var(--k-shadow)') +
    R('.ge-judul input[id$="-judul"]', 'font-size:18px !important;font-weight:800 !important') +
    R('.ge-nav', 'position:sticky;top:calc(6px + env(safe-area-inset-top,0px));z-index:6;display:flex;gap:6px;overflow-x:auto;padding:6px;margin:0 0 12px;border-radius:20px;background:var(--k-s1);border:1px solid var(--k-line);scrollbar-width:none;box-shadow:var(--k-shadow)') +
    R('.ge-nav button', 'flex:none;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-height:40px;padding:0 14px;border-radius:14px;border:0;background:transparent;color:var(--k-mut);font-weight:800;font-size:13px;font-family:inherit;cursor:pointer') +
    R('.ge-nav button.on', 'background:var(--k-acsoft);color:var(--gt);box-shadow:inset 0 0 0 1.5px var(--ga)') +
    R('.ge-sec', 'position:relative;overflow:hidden;margin:0 0 12px;background:var(--k-s1);color:var(--k-tx);border:1px solid var(--k-line);border-radius:22px;box-shadow:var(--k-shadow);transition:box-shadow .3s,border-color .3s;animation:ge-in .45s backwards;animation-delay:calc(var(--i,0)*70ms)') +
    R('.ge-sec::before', 'content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(var(--ga),var(--gb))') +
    R('.ge-sec.open', 'border-color:var(--ga);box-shadow:0 14px 30px -16px var(--ga)') +
    R('.ge-h', 'all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:64px;padding:10px 16px 10px 20px;color:var(--k-strong);font-weight:800;font-size:15px;line-height:1.25;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent') +
    R('.ge-h:focus-visible', 'outline:3px solid var(--ga);outline-offset:-3px;border-radius:22px') +
    R('.ge-ic', 'flex:none;width:40px;height:40px;border-radius:14px;display:grid;place-items:center;font-size:20px;font-style:normal;background:' + GR + ';box-shadow:0 6px 14px -6px var(--ga)') +
    R('.ge-t', 'flex:1;min-width:0') +
    R('.ge-chip', 'font-style:normal;font-size:11.5px;font-weight:800;padding:5px 10px;border-radius:99px;background:var(--k-acsoft);color:var(--gt);max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap') +
    R('.ge-chip:empty', 'display:none') +
    R('.ge-cv', 'flex:none;width:9px;height:9px;margin:-4px 4px 0 2px;border:solid var(--k-mut);border-width:0 2.5px 2.5px 0;transform:rotate(45deg);transition:transform .3s,margin .3s') +
    R('.ge-sec.open .ge-cv', 'transform:rotate(-135deg);margin-top:4px') +
    R('.ge-bw', 'display:grid;grid-template-rows:0fr;transition:grid-template-rows .32s cubic-bezier(.2,.8,.2,1)') +
    R('.ge-sec.open>.ge-bw', 'grid-template-rows:1fr') +
    R('.ge-body', 'min-height:0;overflow:hidden;padding:0 16px 0 20px;visibility:hidden;transition:padding .32s,visibility 0s .32s') +
    R('.ge-sec.open .ge-body', 'padding:2px 16px 16px 20px;visibility:visible;transition-delay:0s') +
    R('.ge-body>div[style*="justify-content:space-between"]', 'justify-content:flex-end !important;margin-bottom:6px') +
    R(IN.split('|').map(function (x) { return '.ge-body ' + x + '|.ge-judul ' + x; }).join('|'), 'box-sizing:border-box;min-height:50px;padding:12px 14px !important;border-radius:14px !important;border:1.5px solid var(--k-line) !important;background:var(--k-s2) !important;color:var(--k-tx) !important;font-size:15px !important;transition:border-color .2s,box-shadow .2s') +
    R(IN.split('|').map(function (x) { return x + ':focus'; }).join('|'), 'border-color:var(--ga) !important;box-shadow:0 0 0 4px rgba(127,127,127,.18);box-shadow:0 0 0 4px color-mix(in srgb,var(--ga) 26%,transparent)') +
    R('textarea', 'field-sizing:content;min-height:230px;max-height:62vh;line-height:1.65;font:13.5px/1.65 ui-monospace,SFMono-Regular,Menlo,monospace !important;resize:none') +
    R(LB, 'font-size:12px !important;font-weight:800 !important;letter-spacing:.05em;text-transform:uppercase;margin:16px 0 7px !important') +
    R('.ge-body [style*="font-size:11px"][style*="#64748b"]', 'font-size:12.3px !important;line-height:1.55;color:var(--k-mut) !important;border-left:3px solid var(--ga);padding:1px 0 1px 10px;margin:8px 0 !important') +
    R('[id$="-info"]', 'font-size:13px !important;padding:10px 12px;border-radius:12px;background:var(--k-s2);margin-top:10px !important') +
    R('.ge-note', 'border-radius:18px !important') +
    R('.ge-body div[style="display:flex;gap:8px;"]', 'flex-wrap:wrap !important') +
    R('.ge-body div[style="display:flex;gap:8px;"]>div', 'flex:1 1 150px !important') +
    R('.ge-step', 'display:flex;gap:8px') +
    R('.ge-step input', 'flex:1;min-width:0;text-align:center;font-weight:800 !important;font-size:17px !important;-moz-appearance:textfield') +
    R('.ge-step input::-webkit-inner-spin-button', '-webkit-appearance:none;margin:0') +
    R('.ge-step input::placeholder', 'font-size:12px;font-weight:600') +
    R('.ge-sb', 'flex:none;width:50px;min-height:50px;border:0;border-radius:14px;background:var(--k-acsoft);color:var(--gt);font-weight:900;font-size:24px;font-family:inherit;cursor:pointer;transition:transform .12s') +
    R('.ge-sb:active|.ge-save:active', 'transform:scale(.93)') +
    R(KC, 'min-height:68px !important;border-width:1.5px !important;border-radius:16px !important;transition:transform .2s,box-shadow .2s') +
    R(KC.split('|').map(function (x) { return x + '.on'; }).join('|'), 'background:' + GR + ' !important;color:#fff !important;border-color:transparent !important;transform:translateY(-3px);box-shadow:0 10px 18px -8px var(--ga)') +
    R('.ge-body input[type=checkbox]', '-webkit-appearance:none;appearance:none;flex:none;position:relative;width:52px !important;height:30px !important;margin:0;border-radius:99px;background:var(--k-line);cursor:pointer;transition:background .25s') +
    R('.ge-body input[type=checkbox]::after', 'content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.35);transition:transform .25s cubic-bezier(.3,1.5,.5,1)') +
    R('.ge-body input[type=checkbox]:checked', 'background:' + GR) +
    R('.ge-body input[type=checkbox]:checked::after', 'transform:translateX(22px)') +
    R('.ge-body [class$="-ib"]|.ge-body [class$="-big"]', 'min-height:50px !important;border-radius:14px !important;font-weight:800 !important;border:1.5px dashed var(--ga) !important;background:transparent !important;color:var(--gt) !important') +
    R('.ge-body button[onclick*="prompt("]', 'background:' + GR + ' !important;color:#fff !important;border-radius:12px !important;min-height:40px;padding:0 14px !important;font-size:12px !important;box-shadow:none !important') +
    R('.ge-tb', 'display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px') +
    R('.ge-n', 'font-size:12.5px;font-weight:800;color:var(--gt)') +
    R('.ge-fs', 'border:0;min-height:40px;padding:0 14px;border-radius:12px;background:var(--k-acsoft);color:var(--gt);font-weight:800;font-size:12.5px;font-family:inherit;cursor:pointer') +
    R('.ge-sec.full', 'position:fixed;inset:0;z-index:99980;margin:0;border-radius:0;display:flex;flex-direction:column;animation:none;padding-top:env(safe-area-inset-top,0px)') +
    R('.ge-sec.full>.ge-bw', 'display:flex;flex:1;min-height:0') +
    R('.ge-sec.full .ge-body', 'flex:1;display:flex;flex-direction:column;overflow:auto;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))') +
    R('.ge-sec.full textarea', 'flex:1;max-height:none;min-height:40vh') +
    R('.ge-bar', 'position:sticky;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:6;display:flex;flex-direction:column;gap:8px;margin-top:14px;padding:10px;border-radius:24px;background:var(--k-s1);border:1px solid var(--k-line);box-shadow:0 14px 36px -10px rgba(0,0,0,.5)') +
    '@supports(backdrop-filter:blur(1px)) and (color:color-mix(in srgb,red,blue)){' + R('.ge-bar|.ge-nav', 'background:color-mix(in srgb,var(--k-s1) 80%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5)') + '}' +
    R('.ge-st', 'font-size:12.5px;font-weight:800;text-align:center;padding:0 4px') + R('.ge-st:empty', 'display:none') +
    R('.ge-save', 'width:100% !important;min-height:56px !important;margin:0 !important;border:0 !important;border-radius:18px !important;font-size:16px !important;font-weight:900 !important;letter-spacing:.04em;color:#fff !important;background:' + GR + ' !important;box-shadow:0 12px 24px -10px var(--ga) !important') +
    '@keyframes ge-in{from{opacity:0;transform:translateY(16px) scale(.98)}}' +
    '@media(prefers-reduced-motion:reduce){.ge *{transition:none !important;animation:none !important}}';
  document.head.appendChild(st);

  function $(i) { return document.getElementById(i); }
  function baris(v) { return String(v || '').split('\n').filter(function (l) { l = l.trim(); return l && l[0] !== '#'; }).length; }
  function ikon(t) { var m = /^((?:\p{Extended_Pictographic}\uFE0F?|\d\uFE0F?\u20E3)+)\s*([\s\S]*)$/u.exec(t); return m ? [m[1], m[2]] : ['📝', t]; }
  function sb(d) { var b = document.createElement('button'); b.type = 'button'; b.className = 'ge-sb'; b.dataset.d = d; b.textContent = d > 0 ? '+' : '\u2212'; b.setAttribute('aria-label', d > 0 ? 'Tambah' : 'Kurangi'); return b; }

  /* ringkasan di kepala bagian: jumlah baris, jumlah gambar, atau nilai pengaturan */
  function sum(s) {
    var ta = s.querySelectorAll('textarea'), g = s.querySelector('[id$="-gambar"]');
    if (ta.length) return [].reduce.call(ta, function (n, t) { return n + baris(t.value); }, 0) + ' baris';
    if (g) return g.children.length ? g.children.length + ' gambar' : '';
    return [].map.call(s.querySelectorAll('input:not([type=file]):not([type=checkbox])'), function (i) { return i.value; }).filter(Boolean).join(' \u00B7 ') || 'Otomatis';
  }
  function sync(el) {
    var secs = el.querySelectorAll('.ge-sec'), i = el.querySelector('[id$="-info"]'), t = el.querySelector('.ge-st');
    [].forEach.call(secs, function (s, n) {
      var c = s.querySelector('.ge-chip'), x = sum(s), b = el.querySelectorAll('.ge-nav button')[n];
      if (c.textContent !== x) c.textContent = x;
      if (b) b.classList.toggle('on', s.classList.contains('open'));
    });
    [].forEach.call(el.querySelectorAll('textarea'), function (a) { var n = a.previousElementSibling && a.previousElementSibling.firstChild; if (n && n.className === 'ge-n') { var x = '\uD83D\uDCC4 ' + baris(a.value) + ' baris'; if (n.textContent !== x) n.textContent = x; } });
    if (i && t) { if (t.textContent !== i.textContent) t.textContent = i.textContent; t.style.color = i.style.color; }
  }
  function buka(el, s, on) { s.classList.toggle('open', on == null ? !s.classList.contains('open') : on); el._st[s.dataset.k] = s.classList.contains('open'); sync(el); }

  function bangun(el) {
    var mem = el._st || (el._st = {}), secs = [], hero = el.querySelector('[style*="margin:2px 4px 14px"]');
    el.classList.add('ge'); if (hero) hero.classList.add('ge-hero');
    [].slice.call(el.querySelectorAll(CARD)).forEach(function (c) {
      var lb = c.firstElementChild;
      if (lb && lb.tagName === 'LABEL' && /judul/i.test(lb.textContent)) {       /* judul game dipisah, selalu tampak */
        var j = document.createElement('div'); j.className = 'ge-judul'; c.before(j); j.append(lb, lb.nextElementSibling);
        if (!c.children.length) { c.remove(); return; }
      }
      var b = c.querySelector(':scope>b,:scope>div:first-child>b');
      if (!b && !c.querySelector('input,textarea')) { c.classList.add('ge-note'); return; }
      var t = ikon(b ? b.textContent.trim() : '\u2699\uFE0F Pengaturan'), s = document.createElement('div'), body;
      if (b) b.remove();
      s.className = 'ge-sec'; s.dataset.k = t[1]; s.style.setProperty('--i', secs.length);
      s.innerHTML = '<button type="button" class="ge-h"><i class="ge-ic"></i><span class="ge-t"></span><em class="ge-chip"></em><u class="ge-cv"></u></button><div class="ge-bw"><div class="ge-body"></div></div>';
      s.querySelector('.ge-ic').textContent = t[0]; s.querySelector('.ge-t').textContent = t[1];
      body = s.querySelector('.ge-body'); while (c.firstChild) body.appendChild(c.firstChild);
      c.replaceWith(s); secs.push(s);
      s.classList.toggle('open', t[1] in mem ? mem[t[1]] : !!body.querySelector('textarea'));
    });
    [].forEach.call(el.querySelectorAll('input[type=number]'), function (i) { var w = document.createElement('div'); w.className = 'ge-step'; i.before(w); w.append(sb(-1), i, sb(1)); });
    [].forEach.call(el.querySelectorAll('textarea'), function (t) { var d = document.createElement('div'); d.className = 'ge-tb'; d.innerHTML = '<span class="ge-n"></span><button type="button" class="ge-fs">\u2922 Layar penuh</button>'; t.before(d); });
    if (secs.length) {
      var nav = document.createElement('div'); nav.className = 'ge-nav';
      secs.forEach(function (s) { var b = document.createElement('button'); b.type = 'button'; b.textContent = s.querySelector('.ge-ic').textContent + ' ' + s.dataset.k; nav.appendChild(b); });
      if (hero) hero.after(nav); else (el.querySelector('.ge-judul') || secs[0]).before(nav);
    }
    var sv = el.querySelector('button[onclick*="simpan()"]'), bar = document.createElement('div');
    bar.className = 'ge-bar'; bar.innerHTML = '<div class="ge-st"></div>'; sv.classList.add('ge-save'); el.appendChild(bar); bar.appendChild(sv);
    if (el._ge) return; el._ge = 1;
    el.addEventListener('click', function (e) {
      var h = e.target.closest ? e.target.closest('.ge-h,.ge-nav button,.ge-fs,.ge-sb') : null; if (!h || !el.contains(h)) return;
      var s = h.closest('.ge-sec'), c = h.classList;
      if (c.contains('ge-sb')) {
        var i = h.parentNode.querySelector('input'), d = +h.dataset.d, n = parseFloat(i.value), stp = +i.step || 1, lo = i.min === '' ? -Infinity : +i.min, hi = i.max === '' ? Infinity : +i.max;
        n = isNaN(n) ? (isFinite(lo) ? lo : 0) : n + d * stp; i.value = +Math.min(hi, Math.max(lo, n)).toFixed(2);
        i.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (c.contains('ge-fs')) { s.classList.toggle('full'); h.textContent = s.classList.contains('full') ? '\u2715 Tutup layar penuh' : '\u2922 Layar penuh'; }
      else if (c.contains('ge-h')) { if (s.classList.contains('full')) s.classList.remove('full'); else buka(el, s); }
      else { var t = el.querySelectorAll('.ge-sec')[[].indexOf.call(h.parentNode.children, h)]; buka(el, t, true); setTimeout(function () { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }
    });
    el.addEventListener('input', function () { requestAnimationFrame(function () { sync(el); }); });
  }

  function scan() {
    q = 0;
    IDS.forEach(function (id) {
      var el = $(id); if (!el || !el.classList.contains('gq-active')) return;
      var bar = el.querySelector('.ge-bar');
      if (!bar && el.querySelector('button[onclick*="simpan()"]')) bangun(el);
      else if (!bar) { el.classList.remove('ge'); el._st = {}; return; }
      sync(el);
    });
  }
  new MutationObserver(function () { if (!q) q = requestAnimationFrame(scan); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  scan();
})();
