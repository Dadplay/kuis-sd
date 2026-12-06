/* kuis-baru.js : 2 tambahan kecil, tanpa mengubah script.js
   1) nama kuis ditampilkan di samping nomor soal pada layar soal
   2) label "Target skor" di layar identitas selalu mengikuti paket yang dibuka */
(function () {
  function $(id) { return document.getElementById(id); }

  /* 1) nama kuis */
  function isiNama() {
    var q = $('gq-qno'), t = $('gq-title');
    if (!q || !t) return;
    var n = $('gq-qname');
    if (!n) {
      n = document.createElement('div');
      n.id = 'gq-qname'; n.className = 'gq-qname';
      q.parentNode.insertBefore(n, q.nextSibling);
    }
    var v = (t.textContent || '').trim();
    if (n.textContent !== v) { n.textContent = v; n.title = v; }
  }
  function pasangNama() {
    var q = $('gq-qno');
    if (!q) return;
    isiNama();
    new MutationObserver(isiNama).observe(q, { childList: true, characterData: true, subtree: true });
  }

  /* 2) target skor */
  function bungkusMuat() {
    var f = window.muatPaketBaruKeMesin;
    if (typeof f !== 'function' || f._kb) return false;
    var g = function (p) {
      var r = f.apply(this, arguments);
      var el = $('gq-target-label');
      if (el) { var t = parseInt(p && p.target, 10) || 500; el.textContent = 'Target skor: ' + t; }
      isiNama();
      return r;
    };
    g._kb = 1;
    window.muatPaketBaruKeMesin = g;
    return true;
  }
  var tick = setInterval(function () { if (bungkusMuat()) clearInterval(tick); }, 250);
  setTimeout(function () { clearInterval(tick); }, 60000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangNama); else pasangNama();
})();
