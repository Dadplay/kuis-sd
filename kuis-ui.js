/* kuis-ui.js : membuang emoji hiasan dari label, tombol, dan statistik di layar kuis.
   Teks soal dan pilihan jawaban TIDAK disentuh. */
(function () {
  var RE = /[\u{1F000}-\u{1FFFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;
  var KECUALI = '.gq-qtext, .gq-otext, #gq-task, #gq-title, #gq-mapel, .gq-input, textarea, #gq-btn-pause, .top-nav-home';
  var ROOTS = ['gq-start', 'gq-play', 'gq-result'];
  var antri = false;

  function bersih(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) { if (RE.test(n.nodeValue)) list.push(n); RE.lastIndex = 0; }
    list.forEach(function (t) {
      var p = t.parentNode;
      if (!p || (p.closest && p.closest(KECUALI))) return;
      var v = t.nodeValue.replace(RE, '').replace(/\s{2,}/g, ' ');
      if (t === t.parentNode.firstChild) v = v.replace(/^\s+/, '');
      if (t === t.parentNode.lastChild) v = v.replace(/\s+$/, '');
      if (v !== t.nodeValue) t.nodeValue = v;
    });
  }
  function jalan() {
    antri = false;
    ROOTS.forEach(function (id) { var r = document.getElementById(id); if (r) bersih(r); });
  }
  function jadwal() { if (antri) return; antri = true; (window.requestAnimationFrame || setTimeout)(jalan); }

  function init() {
    jalan();
    var mo = new MutationObserver(jadwal);
    ROOTS.forEach(function (id) {
      var r = document.getElementById(id);
      if (r) mo.observe(r, { childList: true, subtree: true, characterData: true });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
