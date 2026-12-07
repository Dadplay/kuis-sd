(function () {
  const STORAGE_MATERI = 'gq_ruang_materi_v1';
  const STORAGE_KELAS = 'gq_materi_kelas_v1';
  const STORAGE_LAST_READ = 'gq_materi_last_read';
  const STORAGE_MATERI_DRAFT = 'gq_ruang_materi_draft_v1';
  let dataMateri = [];
  let aktifMapelId = null;
  let aktifBabId = null;
  let modeEditBab = false;
  let dataKelas = [];
  let aktifKelasId = null;
  const edTerbuka = new Set();
  let guruBuka = false;
  window.gqGuruToggle = function () {
    guruBuka = !guruBuka;
    const e = document.getElementById('gu-sub'), c = document.getElementById('gu-pnh');
    if (e) e.style.gridTemplateRows = guruBuka ? '1fr' : '0fr';
    if (c) c.style.transform = guruBuka ? 'rotate(180deg)' : 'none';
  };

  function muatDataMateri() {
    try {
      const raw = localStorage.getItem(STORAGE_MATERI);
      dataMateri = raw ? JSON.parse(raw) : [];
    } catch (e) {
      dataMateri = [];
    }
    muatDataKelas();
    migrasiKelas();
  }

  function muatDataKelas() {
    try {
      const raw = localStorage.getItem(STORAGE_KELAS);
      dataKelas = raw ? JSON.parse(raw) : [];
    } catch (e) {
      dataKelas = [];
    }
    if (!Array.isArray(dataKelas)) dataKelas = [];
  }

  function simpanDataKelas() {
    try {
      localStorage.setItem(STORAGE_KELAS, JSON.stringify(dataKelas));
    } catch (e) {}
  }

  // Mapel lama (tanpa kelas) otomatis dimasukkan ke kelas "Umum"
  function migrasiKelas() {
    let berubah = false;
    dataMateri.forEach(function (mp) {
      if (!mp.kelasId || !dataKelas.some((k) => k.id === mp.kelasId)) {
        let umum = dataKelas.find((k) => k.id === 'kls_umum');
        if (!umum) {
          umum = { id: 'kls_umum', nama: 'Umum' };
          dataKelas.push(umum);
        }
        mp.kelasId = umum.id;
        berubah = true;
      }
    });
    if (berubah) {
      simpanDataKelas();
      simpanDataMateri();
    }
  }

  function simpanDataMateri() {
    try {
      if (modeEditBab && aktifBabId && aktifMapelId) {
        const mp = dataMateri.find((x) => x.id === aktifMapelId);
        const babAktif = mp && (mp.bab || []).find((x) => x.id === aktifBabId);
        if (babAktif) {
          localStorage.setItem(STORAGE_MATERI_DRAFT, JSON.stringify({ mapelId: aktifMapelId, babId: aktifBabId, bab: babAktif, updatedAt: Date.now() }));
          return;
        }
      }
      localStorage.setItem(STORAGE_MATERI, JSON.stringify(dataMateri));
    } catch (e) {
      alert('Penyimpanan penuh! Hapus beberapa gambar besar.');
    }
  }

  function pulihkanDraftMateri(mapelId, babId) {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_MATERI_DRAFT) || 'null');
      if (!d || d.mapelId !== mapelId || d.babId !== babId || !d.bab) return false;
      const tgl = d.updatedAt ? new Date(d.updatedAt).toLocaleString('id-ID') : 'sebelumnya';
      if (!confirm('Ada draft materi terakhir yang tersimpan pada ' + tgl + '. Pulihkan draft ini untuk melanjutkan edit?')) return false;
      const mp = dataMateri.find((x) => x.id === mapelId);
      if (!mp) return false;
      const i = (mp.bab || []).findIndex((x) => x.id === babId);
      if (i < 0) return false;
      mp.bab[i] = d.bab;
      return true;
    } catch (e) { return false; }
  }

  function keluarEditKeDraft() {
    if (!modeEditBab) return;
    simpanDataMateri();
    modeEditBab = false;
    // Ambil kembali versi terbit terakhir; draft tetap tersimpan untuk dipulihkan nanti.
    try { const a = JSON.parse(localStorage.getItem(STORAGE_MATERI) || '[]'); if (Array.isArray(a)) dataMateri = a; } catch (e) {}
  }

  function kompresGambar(file, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement('canvas');
        const maxW = 1000;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/webp', 0.88));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function formatTeksDenganGambar(teks, kamusGambar) {
    if (!teks) return '';
    kamusGambar = Object.assign({}, window.Bank ? window.Bank.gambarPeta() : {}, kamusGambar || {});
    let aman = teks
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    aman = aman.replace(/@([a-zA-Z0-9_]+)/g, function (match, nama) {
      const key = nama.toLowerCase();
      if (kamusGambar && kamusGambar[key]) {
        return '<div style="margin:10px 0;text-align:center;">' +
          '<img src="' + kamusGambar[key] + '" style="max-width:100%;max-height:260px;border-radius:12px;">' +
          '</div>';
      }
      return '<span style="background:#fee2e2;color:#b91c1c;padding:2px 6px;border-radius:6px;font-size:12px;">' +
        '[Gambar @' + nama + ' belum ada]</span>';
    });
    return aman.replace(/\n/g, '<br>');
  }

  const TIPS_PORTAL = [
    'Ketik @nama di materi atau soal untuk memanggil gambar dari Bank Gambar.',
    'Soal yang kamu simpan di kuis otomatis masuk Bank Soal sesuai jenisnya.',
    'Terhapus tidak sengaja? Tekan ↩ Urungkan yang muncul beberapa detik setelahnya.',
    'Bagikan materi ke teman lewat kode atau file dengan tombol Bagikan.',
    'Pakai Buka Semua di halaman materi untuk melihat seluruh isi bab sekaligus.',
    'Beri kunci 🔒 pada mapel atau bab supaya tidak terhapus murid.',
    'Pindahkan mapel ke kelas lain dengan tombol 📦 di kartu mapel.',
    'Ketuk tab yang sedang aktif di menu navigasi untuk kembali ke atas halaman.'
  ];

  function bacaJson(kunci, bawaan) {
    try { const v = localStorage.getItem(kunci); return v ? JSON.parse(v) : bawaan; } catch (e) { return bawaan; }
  }

  // ===== Fakta Harian: "sosmed" offline, fakta tampil acak, ada dek/subdek, berbagi & impor =====
  const STORAGE_FAKTA = 'gq_fakta_harian_v1';
  const FAKTA_BAWAAN = [
    ['Gurita punya 3 jantung', 'Dua jantung memompa darah ke insang, dan satu jantung lagi mengalirkannya ke seluruh tubuh.', 'IPAS', 'Hewan'],
    ['Kilat dulu, baru guruh', 'Cahaya merambat jauh lebih cepat daripada suara, jadi kilat terlihat lebih dulu sebelum bunyi petir terdengar.', 'IPAS', 'Cuaca'],
    ['Indonesia negara kepulauan', 'Indonesia punya lebih dari 17 ribu pulau, menjadikannya salah satu negara kepulauan terbesar di dunia.', 'IPS', 'Geografi'],
    ['Madu awet sangat lama', 'Madu murni hampir tidak bisa basi karena kadar airnya sedikit dan bersifat asam, sehingga kuman sulit hidup.', 'IPAS', 'Makanan'],
    ['Pelangi itu lingkaran', 'Pelangi sebenarnya berbentuk lingkaran penuh. Dari tanah kita hanya melihat setengahnya karena bagian bawah terhalang cakrawala.', 'IPAS', 'Cuaca']
  ];
  let fakBuka = false, fakAktif = null, fakForm = false, fakDaftar = false, fakImp = false, fakEdit = null, fakDek = '', fakSub = '';
  const $f = (i) => document.getElementById(i);
  const fakTulis = (a) => { try { localStorage.setItem(STORAGE_FAKTA, JSON.stringify(a)); } catch (e) { alert('Penyimpanan penuh!'); } };
  const fakDekOf = (x) => x.d || 'Umum';
  const fakArg = (t) => encodeURIComponent(t || '').replace(/'/g, '%27');
  const fakId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fakNama = () => String((bacaJson('gq_profil_pemilik_v1', null) || {}).nama || '').trim();
  const fakUniq = (r) => r.filter((v, k) => v && r.indexOf(v) === k).sort();
  function fakBaca() {
    try {
      if (localStorage.getItem(STORAGE_FAKTA) === null) fakTulis(FAKTA_BAWAAN.map((f) => ({ id: fakId(), j: f[0], i: f[1], d: f[2], s: f[3], n: 'Portal Belajar', w: Date.now(), l: 0, y: false })));
    } catch (e) {}
    const a = bacaJson(STORAGE_FAKTA, []);
    if (!Array.isArray(a)) return [];
    let ubah = false; // suka dulu bisa bertambah tanpa batas: jadikan satu suka per perangkat
    a.forEach((f) => { if (f.y === undefined) { f.y = (f.l || 0) > 0; f.l = f.y ? 1 : 0; ubah = true; } });
    if (ubah) fakTulis(a);
    return a;
  }
  function fakSaring() {
    const a = fakBaca();
    let r = a.filter((x) => (!fakDek || fakDekOf(x) === fakDek) && (!fakSub || x.s === fakSub));
    if (!r.length && (fakDek || fakSub)) { fakDek = fakSub = ''; r = a; }
    return r;
  }
  function fakPilih() {
    const a = fakSaring(), c = a.length > 1 ? a.filter((x) => x.id !== fakAktif) : a;
    fakAktif = c.length ? c[Math.floor(Math.random() * c.length)].id : null;
  }
  function fakKartu() {
    let f = fakBaca().find((x) => x.id === fakAktif);
    if (!f) { fakPilih(); f = fakBaca().find((x) => x.id === fakAktif); }
    if (!f) return '<div style="background:rgba(255,255,255,0.96);color:#475569;border-radius:20px;padding:18px;text-align:center;font-size:13px;line-height:1.5;">Belum ada fakta. Ketuk <b>➕ Tambah</b> untuk membuat fakta pertama.</div>';
    const tg = f.w ? new Date(f.w).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    const pil = 'border:none;border-radius:999px;padding:7px 14px;font-weight:900;font-size:13px;cursor:pointer;';
    return '<div style="background:rgba(255,255,255,0.96);color:#1e1b4b;border-radius:20px;padding:16px;box-shadow:0 8px 20px rgba(0,0,0,0.22);">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;"><div style="flex:0 0 auto;width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#ec4899,#8b5cf6);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;">' + gqEsc((f.n || '✨').charAt(0).toUpperCase()) + '</div>' +
      '<div style="min-width:0;flex:1;"><div style="font-size:13px;font-weight:900;">' + gqEsc(f.n || 'Portal Belajar') + '</div><div style="font-size:11px;color:#64748b;">' + tg + '</div></div>' +
      '<span style="flex:0 0 auto;background:#ede9fe;color:#6d28d9;border-radius:999px;padding:4px 10px;font-size:11px;font-weight:800;">📁 ' + gqEsc(fakDekOf(f)) + (f.s ? ' › ' + gqEsc(f.s) : '') + '</span></div>' +
      '<div style="font-size:16px;font-weight:900;line-height:1.3;">' + gqEsc(f.j) + '</div>' +
      '<div style="font-size:13.5px;line-height:1.55;margin-top:6px;">' + formatTeksDenganGambar(f.i) + '</div>' +
      '<div style="margin-top:12px;display:flex;gap:8px;"><button type="button" onclick="gqFkSuka(\'' + f.id + '\')" style="' + pil + 'background:' + (f.y ? '#fbcfe8' : '#f1f5f9') + ';color:#be185d;">' + (f.y ? '❤️' : '🤍') + ' ' + (f.l || 0) + '</button>' +
      '<button type="button" onclick="gqFkBagi(\'f\',\'' + f.id + '\')" style="' + pil + 'background:#ede9fe;color:#6d28d9;">📤 Bagikan</button></div></div>';
  }
  function fakTeaser() {
    const a = fakBaca(), f = a.find((x) => x.id === fakAktif);
    return a.length ? a.length + ' fakta • ' + (f ? f.j : '') : 'Belum ada fakta, ketuk untuk menambah';
  }
  function fakChips() {
    const a = fakBaca(), deks = fakUniq(a.map(fakDekOf)), dk = fakDek || (deks.length === 1 ? deks[0] : ''),
      subs = dk ? fakUniq(a.filter((x) => fakDekOf(x) === dk).map((x) => x.s || '')) : [];
    const cp = (t, on, aksi) => '<span onclick="' + aksi + '" style="flex:0 0 auto;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:800;cursor:pointer;' + (on ? 'background:#fff;color:#7c3aed;' : 'background:rgba(255,255,255,0.18);color:#fff;border:1px solid rgba(255,255,255,0.3);') + '">' + t + '</span>';
    const row = (h) => '<div style="display:flex;gap:6px;overflow-x:auto;padding:0 0 8px;">' + h + '</div>';
    return (deks.length > 1 ? row(cp('Semua', !fakDek, 'gqFkDek(\'\')') + deks.map((d) => cp('📁 ' + gqEsc(d), fakDek === d, 'gqFkDek(\'' + fakArg(d) + '\')')).join('')) : '') +
      (subs.length ? row(cp('Semua ' + gqEsc(dk), !fakSub, 'gqFkSub(\'\')') + subs.map((t) => cp(gqEsc(t), fakSub === t, 'gqFkSub(\'' + fakArg(t) + '\')')).join('')) : '');
  }
  function fakGrup() {
    const g = {}, kc = 'border:none;border-radius:8px;padding:6px 10px;font-weight:800;cursor:pointer;';
    fakBaca().forEach((x) => { const k = fakDekOf(x) + '\u0001' + (x.s || ''); (g[k] = g[k] || []).push(x); });
    return Object.keys(g).sort().map((k) => {
      const p = k.split('\u0001'), it = g[k].slice().reverse();
      return '<div style="padding:8px 0 2px;"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;font-size:12px;font-weight:900;color:#7c3aed;">📁 ' + gqEsc(p[0]) + (p[1] ? ' › ' + gqEsc(p[1]) : '') + ' <span style="color:#94a3b8;">(' + it.length + ')</span></div>' +
        '<button type="button" onclick="gqFkBagi(\'g\',\'' + fakArg(p[0]) + '\',\'' + fakArg(p[1]) + '\')" style="' + kc + 'background:#ede9fe;color:#6d28d9;">📤</button></div>' +
        it.map((x) => '<div style="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid #e2e8f0;"><div onclick="gqFkLihat(\'' + x.id + '\')" style="flex:1;min-width:0;cursor:pointer;font-size:13px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(x.j) + '</div>' +
          '<button type="button" onclick="gqFkForm(\'' + x.id + '\')" style="' + kc + 'background:#e0e7ff;color:#3730a3;">✏️</button>' +
          '<button type="button" onclick="gqFkHapus(\'' + x.id + '\')" style="' + kc + 'background:#fee2e2;color:#dc2626;">🗑️</button></div>').join('') + '</div>';
    }).join('') || '<div style="padding:12px 0;font-size:12px;color:#64748b;">Belum ada fakta.</div>';
  }
  function fakHtml() {
    const kartu = fakKartu();
    const bt = 'border-radius:12px;padding:10px 6px;font-size:12px;font-weight:800;cursor:pointer;background:rgba(255,255,255,0.18);color:#fff;border:1px solid rgba(255,255,255,0.3);flex:1;';
    const fld = 'width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;margin-top:6px;font-family:inherit;';
    const bs = 'flex:1;border:none;border-radius:12px;padding:10px;font-size:12px;font-weight:800;cursor:pointer;';
    const pan = 'background:rgba(255,255,255,0.96);color:#1e1b4b;border-radius:16px;padding:12px;margin-top:10px;';
    return '<div style="margin:0 0 14px;">' +
      '<div onclick="gqFkToggle()" style="background:linear-gradient(135deg,#ec4899,#8b5cf6);border-radius:20px;padding:14px 16px;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,0.28);cursor:pointer;display:flex;align-items:center;gap:10px;"><div style="min-width:0;flex:1;"><div style="font-size:16px;font-weight:900;">✨ Fakta Harian</div><div id="fk-jml" style="font-size:12px;opacity:0.95;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + gqEsc(fakTeaser()) + '</div></div><span id="fk-pnh" style="flex:0 0 auto;font-size:20px;transition:transform .3s;transform:' + (fakBuka ? 'rotate(180deg)' : 'none') + ';">▼</span></div>' +
      '<div id="fk-sub" style="display:grid;grid-template-rows:' + (fakBuka ? '1fr' : '0fr') + ';transition:grid-template-rows .3s ease;"><div style="overflow:hidden;min-height:0;"><div style="padding-top:10px;">' +
        '<div id="fk-chip">' + fakChips() + '</div><div id="fk-isi">' + kartu + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:10px;"><button type="button" onclick="gqFkAcak()" style="' + bt + '">🎲 Fakta lain</button><button type="button" onclick="gqFkForm()" style="' + bt + '">➕ Tambah</button><button type="button" onclick="gqFkDaftar()" style="' + bt + '">📚 Kelola</button></div>' +
        '<div id="fk-form" style="display:' + (fakForm ? 'block' : 'none') + ';' + pan + '">' +
          '<div id="fk-ft" style="font-size:13px;font-weight:900;">➕ Fakta baru</div>' +
          '<input id="fk-j" maxlength="80" placeholder="Judul fakta" style="' + fld + '">' +
          '<div style="display:flex;gap:8px;"><input id="fk-d" list="fk-dl-d" maxlength="30" oninput="gqFkOpsi()" placeholder="Dek (misal IPAS)" style="' + fld + '"><input id="fk-s" list="fk-dl-s" maxlength="30" placeholder="Subdek (opsional)" style="' + fld + '"></div>' +
          '<textarea id="fk-i" rows="3" maxlength="600" placeholder="Isi fakta (boleh pakai @nama untuk gambar dari Bank Gambar)" style="' + fld + '"></textarea>' +
          '<button type="button" onclick="gqFkSimpan()" style="width:100%;margin-top:8px;border:none;border-radius:12px;padding:11px;background:#7c3aed;color:#fff;font-size:13px;font-weight:900;cursor:pointer;">💾 Simpan Fakta</button></div>' +
        '<datalist id="fk-dl-d"></datalist><datalist id="fk-dl-s"></datalist>' +
        '<div id="fk-list" style="display:' + (fakDaftar ? 'block' : 'none') + ';' + pan + 'padding:8px 12px;">' +
          '<div style="display:flex;gap:8px;"><button type="button" onclick="gqFkImp()" style="' + bs + 'background:#e0e7ff;color:#3730a3;">📥 Impor</button><button type="button" onclick="gqFkBagi(\'a\')" style="' + bs + 'background:#ede9fe;color:#6d28d9;">📤 Bagikan semua</button></div>' +
          '<div id="fk-imp" style="display:' + (fakImp ? 'block' : 'none') + ';margin-top:8px;"><textarea id="fk-kode" rows="3" placeholder="Tempel kode atau pesan fakta (FAKTA-...) di sini" style="' + fld + '"></textarea>' +
            '<button type="button" onclick="gqFkImporKode()" style="width:100%;margin-top:6px;border:none;border-radius:12px;padding:10px;background:#0d9488;color:#fff;font-size:12px;font-weight:800;cursor:pointer;">✅ Impor dari Kode</button>' +
            '<label style="display:block;text-align:center;margin-top:6px;border-radius:12px;padding:10px;background:#4f46e5;color:#fff;font-size:12px;font-weight:800;cursor:pointer;">📁 Pilih File Fakta (.fakta / .json)<input type="file" accept=".fakta,.json,application/json,text/plain" style="display:none;" onchange="gqFkImporFile(this)"></label></div>' +
          '<div id="fk-grup" style="max-height:300px;overflow:auto;">' + fakGrup() + '</div></div>' +
      '</div></div></div></div>';
  }
  function fakRefresh(anim) {
    const k = $f('fk-isi'); if (!k) return;
    k.innerHTML = fakKartu();
    if (anim && k.animate) k.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280 });
    $f('fk-chip').innerHTML = fakChips(); $f('fk-grup').innerHTML = fakGrup(); $f('fk-jml').textContent = fakTeaser(); window.gqFkOpsi();
  }
  const fakTampil = (id, v) => { const e = $f(id); if (e) e.style.display = v ? 'block' : 'none'; };
  const fakOpt = (r) => fakUniq(r).map((v) => '<option value="' + gqEsc(v).replace(/"/g, '&quot;') + '">').join('');
  window.gqFkOpsi = function () {
    const a = fakBaca(), d = ($f('fk-d').value || '').trim();
    $f('fk-dl-d').innerHTML = fakOpt(a.map(fakDekOf));
    $f('fk-dl-s').innerHTML = fakOpt(a.filter((x) => !d || fakDekOf(x) === d).map((x) => x.s || ''));
  };
  window.gqFkToggle = function () {
    fakBuka = !fakBuka;
    const e = $f('fk-sub'), c = $f('fk-pnh');
    if (e) e.style.gridTemplateRows = fakBuka ? '1fr' : '0fr';
    if (c) c.style.transform = fakBuka ? 'rotate(180deg)' : 'none';
  };
  window.gqFkAcak = function () { fakPilih(); fakRefresh(true); };
  window.gqFkDek = function (d) { fakDek = decodeURIComponent(d); fakSub = ''; fakPilih(); fakRefresh(true); };
  window.gqFkSub = function (t) { fakSub = decodeURIComponent(t); fakPilih(); fakRefresh(true); };
  window.gqFkLihat = function (id) { fakAktif = id; fakRefresh(true); $f('fk-isi').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  window.gqFkDaftar = function () { fakDaftar = !fakDaftar; fakTampil('fk-list', fakDaftar); };
  window.gqFkImp = function () { fakImp = !fakImp; fakTampil('fk-imp', fakImp); };
  window.gqFkForm = function (id) {
    const tutup = !id && fakForm && !fakEdit, f = (id && fakBaca().find((x) => x.id === id)) || {};
    fakEdit = id || null; fakForm = !tutup;
    $f('fk-j').value = f.j || ''; $f('fk-i').value = f.i || ''; $f('fk-s').value = f.s || '';
    $f('fk-d').value = id ? (f.d || '') : fakDek;
    $f('fk-ft').textContent = id ? '✏️ Ubah fakta' : '➕ Fakta baru';
    window.gqFkOpsi(); fakTampil('fk-form', fakForm);
    if (fakForm) { $f('fk-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); $f('fk-j').focus(); }
  };
  window.gqFkSuka = function (id) {
    const a = fakBaca(), f = a.find((x) => x.id === id);
    if (!f) return;
    f.y = !f.y; f.l = Math.max(0, (f.l || 0) + (f.y ? 1 : -1)); fakTulis(a); fakRefresh(false);
  };
  window.gqFkSimpan = function () {
    const v = (i) => $f(i).value.trim(), jt = v('fk-j'), it = v('fk-i');
    if (!jt || !it) return alert('Isi judul dan isi fakta dulu ya.');
    const a = fakBaca(), d = { j: jt.slice(0, 80), i: it.slice(0, 600), d: v('fk-d').slice(0, 30) || 'Umum', s: v('fk-s').slice(0, 30) };
    let f = fakEdit && a.find((x) => x.id === fakEdit);
    if (f) Object.assign(f, d); else { f = Object.assign({ id: fakId(), n: fakNama(), w: Date.now(), l: 0, y: false }, d); a.push(f); }
    fakTulis(a); fakAktif = f.id; fakEdit = null; fakForm = false; fakTampil('fk-form', false); fakRefresh(true);
  };
  window.gqFkHapus = function (id) {
    if (!confirm('Hapus fakta ini?')) return;
    fakTulis(fakBaca().filter((x) => x.id !== id));
    if (fakAktif === id) fakPilih();
    fakRefresh(true);
  };
  // berbagi: mode f = satu fakta, g = satu dek/subdek, a = semua (pola sama dengan Bagikan materi)
  window.gqFkBagi = function (mode, p, q) {
    let a = fakBaca();
    if (mode === 'f') a = a.filter((x) => x.id === p);
    else if (mode === 'g') { const d = decodeURIComponent(p), s = decodeURIComponent(q || ''); a = a.filter((x) => fakDekOf(x) === d && (x.s || '') === s); }
    if (!a.length) return alert('Belum ada fakta untuk dibagikan.');
    const data = a.map((x) => ({ id: x.id, j: x.j, i: x.i, n: x.n || '', d: fakDekOf(x), s: x.s || '', w: x.w })), json = JSON.stringify({ tipe: 'fakta', fakta: data });
    const kode = 'FAKTA-' + btoa(unescape(encodeURIComponent(json)));
    const teks = '✨ Fakta Harian\n\n' + data.map((x) => '*' + x.j + '*\n' + x.i).join('\n\n') + '\n\nImpor ke Portal Belajar SD (Fakta Harian > Kelola > Impor), tempel kode ini:\n' + kode;
    const nama = 'Fakta_' + (a.length === 1 ? a[0].j : a.length + '_fakta').replace(/[^a-zA-Z0-9_-]/g, '_') + '.fakta';
    if (confirm('Cara membagikan ' + a.length + ' fakta:\n\n• OK = Unduh FILE (.fakta)\n• Batal = Salin teks + KODE (siap tempel di WA)')) {
      if (typeof simpanFileHP === 'function' && simpanFileHP(nama, json)) return;
      const u = URL.createObjectURL(new Blob([json], { type: 'application/json' })), l = document.createElement('a');
      l.href = u; l.download = nama; document.body.appendChild(l); l.click(); l.remove(); URL.revokeObjectURL(u);
    } else if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) alert('✅ Teks dan kode fakta disalin! Tempel di chat WA.');
    else if (navigator.clipboard) navigator.clipboard.writeText(teks).then(() => alert('✅ Teks dan kode fakta disalin! Tempel di chat WA.'));
    else prompt('Salin teks fakta di bawah ini:', teks);
  };
  function fakTerima(t) {
    let o;
    try { const m = /FAKTA-([A-Za-z0-9+/=]+)/.exec(t); o = JSON.parse(m ? decodeURIComponent(escape(atob(m[1]))) : t); } catch (e) { return alert('❌ Kode atau file fakta tidak valid.'); }
    const arr = o && o.tipe === 'fakta' && Array.isArray(o.fakta) ? o.fakta : null;
    if (!arr) return alert('❌ Ini bukan kode atau file fakta.');
    const a = fakBaca(), cut = (z, n) => String(z || '').slice(0, n);
    let ok = 0, lewat = 0;
    arr.forEach((x) => {
      if (!x || !x.j || !x.i) return;
      if (a.some((y) => y.id === x.id || (y.j === x.j && y.i === x.i))) { lewat++; return; }
      a.push({ id: x.id || fakId(), j: cut(x.j, 80), i: cut(x.i, 600), n: cut(x.n, 40), d: cut(x.d, 30) || 'Umum', s: cut(x.s, 30), w: x.w || Date.now(), l: 0, y: false });
      fakAktif = a[a.length - 1].id; ok++;
    });
    fakTulis(a); fakRefresh(true);
    alert('✅ ' + ok + ' fakta diimpor' + (lewat ? ', ' + lewat + ' dilewati karena sudah ada.' : '.'));
    return ok;
  }
  window.gqFkImporKode = function () { const t = $f('fk-kode'); if (!t.value.trim()) return alert('Tempel kode fakta dulu.'); if (fakTerima(t.value)) t.value = ''; };
  window.gqFkImporFile = function (inp) {
    if (!inp.files || !inp.files[0]) return;
    const r = new FileReader();
    r.onload = function (e) { fakTerima(String(e.target.result)); inp.value = ''; };
    r.readAsText(inp.files[0]);
  };

  function renderPortal(paksa) {
    const gw = document.getElementById('gq-gateway');
    if (!gw) return;
    if (!paksa && !gw.classList.contains('gq-active')) return;
    muatDataMateri();
    const jmlMapel = dataMateri.length;
    const jmlBab = dataMateri.reduce((a, x) => a + (x.bab ? x.bab.length : 0), 0);
    const rapor = bacaJson('gq_rapor_lengkap_v2', null) || {};
    const bank = window.Bank ? window.Bank.hitung() : { soal: 0, gambar: 0 };
    const akurasi = rapor.totalSoal > 0 ? Math.round(((rapor.totalBenar || 0) / rapor.totalSoal) * 100) + '%' : '–';
    const menit = Math.round((rapor.totalWaktu || 0) / 60);
    const nama = String((bacaJson('gq_profil_pemilik_v1', null) || {}).nama || '').trim(); // dikunci ke nama Profil
    const jam = new Date().getHours();
    const sapa = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
    const tanggal = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
    const tip = TIPS_PORTAL[Math.floor(Date.now() / 86400000) % TIPS_PORTAL.length];

    // terakhir dibaca
    let mLast = null, bLast = null;
    try {
      const last = JSON.parse(localStorage.getItem(STORAGE_LAST_READ) || 'null');
      mLast = last ? dataMateri.find((x) => x.id === last.mapelId) : null;
      bLast = mLast && mLast.bab ? mLast.bab.find((x) => x.id === last.babId) : null;
    } catch (e) {}
    const klLast = mLast ? dataKelas.find((k) => k.id === mLast.kelasId) : null;

    const hero = (mLast && bLast)
      ? '<div id="gw-lanjut-box" style="cursor:pointer;background:linear-gradient(135deg,#0d9488 0%,#4f46e5 100%);border-radius:24px;padding:18px;margin-bottom:14px;color:#fff;box-shadow:0 12px 28px rgba(15,23,42,0.35);position:relative;overflow:hidden;">' +
        '<div style="position:absolute;right:-18px;top:-18px;font-size:96px;opacity:0.14;">📖</div>' +
        '<div style="font-size:11px;font-weight:800;letter-spacing:0.6px;opacity:0.9;">⏱️ LANJUTKAN MEMBACA</div>' +
        '<div style="font-size:20px;font-weight:900;line-height:1.25;margin:6px 0 2px;">' + gqEsc(bLast.judul) + '</div>' +
        '<div style="font-size:12.5px;opacity:0.9;margin-bottom:14px;">' + (klLast ? gqEsc(klLast.nama) + ' • ' : '') + gqEsc(mLast.nama) + '</div>' +
        '<span style="display:inline-block;background:#fff;color:#0f766e;padding:10px 20px;border-radius:14px;font-size:14px;font-weight:900;">Buka Sekarang ▶</span></div>'
      : '<div style="background:linear-gradient(135deg,#0d9488 0%,#4f46e5 100%);border-radius:24px;padding:18px;margin-bottom:14px;color:#fff;box-shadow:0 12px 28px rgba(15,23,42,0.35);position:relative;overflow:hidden;">' +
        '<div style="position:absolute;right:-12px;top:-14px;font-size:92px;opacity:0.14;">✨</div>' +
        '<div style="font-size:11px;font-weight:800;letter-spacing:0.6px;opacity:0.9;">MULAI BELAJAR</div>' +
        '<div style="font-size:20px;font-weight:900;line-height:1.25;margin:6px 0 4px;">Siap belajar hari ini?</div>' +
        '<div style="font-size:13px;opacity:0.92;line-height:1.45;">' + (window.GQ_MODE === 'umum' ? 'Pilih <b>Latihan</b> untuk kuis, game, dan flashcard. Skormu tersimpan di perangkat ini.' : 'Pilih <b>Materi</b> untuk membaca, <b>Latihan</b> untuk menguji diri, atau buka bank soal lewat menu navigasi.') + '</div>' + (window.GQ_MODE === 'umum' ? '<span onclick="masukModeKuis()" style="display:inline-block;margin-top:14px;background:#fff;color:#0f766e;padding:11px 22px;border-radius:14px;font-size:14px;font-weight:900;cursor:pointer;">▶ Mulai Latihan</span>' : '') + '</div>';

    const ubin = function (ikon, angka, judul, ket, warna) {
      return '<div style="background:' + warna + ';border-radius:20px;padding:14px;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,0.22);min-height:112px;display:flex;flex-direction:column;justify-content:space-between;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:24px;">' + ikon + '</span><span style="font-size:30px;font-weight:900;line-height:1;">' + angka + '</span></div>' +
        '<div><div style="font-size:13.5px;font-weight:900;">' + judul + '</div><div style="font-size:11px;opacity:0.9;margin-top:2px;line-height:1.3;">' + ket + '</div></div></div>';
    };

    const subGuru = function (id, aksi, judul, ket, warna, ikon, idKet) {
      return '<div' + (id ? ' id="' + id + '"' : '') + ' onclick="' + aksi + '" style="background:' + warna + ';border-radius:18px;padding:14px 16px;color:#fff;box-shadow:0 6px 16px rgba(0,0,0,0.22);cursor:pointer;display:flex;align-items:center;justify-content:space-between;">' +
        '<div><div style="font-size:15px;font-weight:900;">' + judul + '</div><div' + (idKet ? ' id="' + idKet + '"' : '') + ' style="font-size:11.5px;opacity:0.9;margin-top:2px;">' + ket + '</div></div><span style="font-size:26px;">' + ikon + '</span></div>';
    };

    const tombolAksi = 'background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:16px;padding:14px 8px;font-weight:800;font-size:13px;min-height:52px;';
    gw.innerHTML =
      '<div style="margin:0 4px 10px;"><button type="button" id="gw-btn-setelan" onclick="if(window.bukaPengaturan)bukaPengaturan();" style="background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:8px 14px;font-size:12.5px;font-weight:800;">⚙️ Pengaturan</button></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 4px 16px;color:#fff;">' +
        '<div style="min-width:0;"><div style="font-size:13px;opacity:0.88;">' + sapa + (nama ? ', ' + gqEsc(nama) : '') + ' 👋</div>' +
        '<div style="font-size:26px;font-weight:900;line-height:1.15;">Portal Belajar SD</div>' +
        '<div style="font-size:12px;opacity:0.75;margin-top:3px;">' + tanggal + '</div></div>' +
        '<div style="flex:0 0 auto;font-size:36px;background:rgba(255,255,255,0.18);width:62px;height:62px;border-radius:20px;display:flex;align-items:center;justify-content:center;">🎓</div>' +
      '</div>' +
      hero +
      fakHtml() +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">' +
        (window.GQ_MODE === 'umum' ? '' : ubin('📚', jmlBab, 'Bab Materi', dataKelas.length + ' kelas • ' + jmlMapel + ' mapel', 'linear-gradient(135deg,#0d9488,#0f766e)')) +
        ubin('🎯', akurasi, 'Akurasi Kuis', (rapor.totalSesi || 0) + ' sesi • ' + menit + ' menit', 'linear-gradient(135deg,#4f46e5,#3730a3)') +
        (window.GQ_MODE === 'umum' ? '' : ubin('🗂️', bank.soal, 'Soal di Bank', 'semua jenis soal', 'linear-gradient(135deg,#d97706,#b45309)')) +
        ubin('⏱️', menit, 'Menit Belajar', 'total waktu latihan', 'linear-gradient(135deg,#db2777,#9d174d)') +
      '</div>' +
      (window.GQ_MODE === 'umum' ? '' : '<div style="margin:0 0 16px;">' +
        '<div onclick="gqGuruToggle()" style="background:linear-gradient(135deg,#f59e0b,#ea580c);border-radius:22px;padding:20px 18px;color:#fff;box-shadow:0 10px 24px rgba(0,0,0,0.28);cursor:pointer;display:flex;align-items:center;justify-content:space-between;"><div><div style="font-size:19px;font-weight:900;">🧑‍🏫 Fitur Guru</div><div style="font-size:12px;opacity:0.92;margin-top:3px;">Kisi-kisi, penilaian, analisis kelas</div></div><span id="gu-pnh" style="font-size:22px;transition:transform .3s;transform:' + (guruBuka ? 'rotate(180deg)' : 'none') + ';">▼</span></div>' +
        '<div id="gu-sub" style="display:grid;grid-template-rows:' + (guruBuka ? '1fr' : '0fr') + ';transition:grid-template-rows .3s ease;"><div style="overflow:hidden;min-height:0;"><div style="display:flex;flex-direction:column;gap:10px;padding-top:10px;">' +
        (window.GQ_MODE === 'guru' ? '' : subGuru('', 'if(window.bukaKisiKisi)bukaKisiKisi();', '📋 Kisi-Kisi Soal &amp; Perangkat', 'Buat TP, jurnal harian, kisi-kisi', 'linear-gradient(135deg,#8b5cf6,#6d28d9)', '📝', '')) +
          subGuru('', 'if(window.bukaNilai)bukaNilai();', '🧮 Penilaian Kelas <span style="background:#fde047;color:#713f12;border-radius:8px;padding:2px 7px;font-size:10px;margin-left:4px;">BARU</span>', 'Isi nilai cepat, konversi otomatis, rekap', 'linear-gradient(135deg,#10b981,#047857)', '✅', '') +
          subGuru('an-kartu', 'bukaAnalisis()', '📈 Analisis Kelas', (parseInt(localStorage.getItem('gq_an_n'), 10) || 0) + ' laporan murid tersimpan', 'linear-gradient(135deg,#0ea5e9,#6366f1)', '📊', 'an-kartu-n') +
        '</div></div></div></div>') +
      '<div style="background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.22);border-radius:18px;padding:14px;margin:6px 0 14px;color:#fff;">' +
        '<div style="font-size:12px;font-weight:900;margin-bottom:4px;">💡 Tahukah kamu?</div>' +
        '<div style="font-size:13px;line-height:1.5;opacity:0.95;">' + tip + '</div></div>' +
      '<div style="display:grid;grid-template-columns:' + (window.GQ_MODE === 'umum' ? '1fr' : '1fr 1fr') + ';gap:10px;">' +
        (window.GQ_MODE === 'umum' ? '' : '<button type="button" onclick="bukaRuangMateri();setTimeout(toggleBoxImporMateri,50);" style="' + tombolAksi + '">📥 Impor Materi</button>') +
        '<button type="button" onclick="masukModeKuis();setTimeout(function(){if(typeof bukaModalImpor===\'function\')bukaModalImpor();},50);" style="' + tombolAksi + '">📦 Impor Kuis</button>' +
      '</div>' +
      '<div style="text-align:center;color:rgba(255,255,255,0.6);font-size:11px;margin-top:16px;">Bekerja offline • data tersimpan di perangkat ini</div>';

    const elLanjut = document.getElementById('gw-lanjut-box');
    if (elLanjut && mLast && bLast) {
      elLanjut.onclick = function () {
        sembunyikanSemuaLayar();
        aktifKelasId = mLast.kelasId;
        aktifMapelId = mLast.id;
        aktifBabId = bLast.id;
        modeEditBab = false;
        document.getElementById('gq-materi-hub').classList.add('gq-active');
        renderRuangMateri();
      };
    }
  }

  function updateStatistikGerbang() {
    renderPortal(false);
  }
    function inisialisasiUI() {
    muatDataMateri();
    const app = document.getElementById('gq-app');
    if (!app) return;

    const gw = document.createElement('section');
    gw.id = 'gq-gateway';
    gw.className = 'gq-screen gq-active';
    gw.style.cssText = 'padding:18px 14px 40px;box-sizing:border-box;';
    gw.innerHTML = '';

    const matScreen = document.createElement('section');
    matScreen.id = 'gq-materi-hub';
    matScreen.className = 'gq-screen';
    matScreen.style.cssText = 'padding:12px 6px 80px;box-sizing:border-box;max-width:100%;';

    app.insertBefore(gw, app.firstChild);
    app.insertBefore(matScreen, gw.nextSibling);
    renderPortal(true);

                const homeKuis = document.getElementById('gq-home');
    if (homeKuis) {
      homeKuis.classList.remove('gq-active');
      const heroKuis = homeKuis.querySelector('.gq-hero');
      if (heroKuis) heroKuis.style.display = 'none';

      const dashKuis = document.createElement('div');
      dashKuis.style.cssText = 'margin:-8px 0 12px;';
      dashKuis.innerHTML = [
        '<div style="position:relative;background:rgba(255,255,255,0.14);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.22);border-radius:18px;padding:44px 12px 12px;">',
'<div style="position:absolute;top:14px;left:0;right:0;text-align:center;font-size:13px;font-weight:900;color:#fff;letter-spacing:0.5px;">BANK KUIS SD</div>',
        '  <div style="margin-bottom:8px;">',
        '    <div style="font-size:15px;font-weight:900;color:#fff;">🎯 Arena Latihan Kuis</div>',
        '    <div style="font-size:11.5px;color:#e0e7ff;opacity:0.9;">Kumpulkan XP, pecahkan rekor, & naik level!</div>',
        '  </div>',
        '  <div style="background:rgba(15,23,42,0.25);border-radius:12px;padding:8px 12px;display:flex;align-items:center;gap:8px;">',
        '    <span style="font-size:13px;">🔍</span>',
        '    <input type="text" oninput="filterDekCepat(this.value)" placeholder="Cari mapel, bab, atau paket kuis..." style="background:transparent;border:none;color:#fff;width:100%;font-size:13px;outline:none;">',
        '  </div>',
        '</div>'
      ].join('');
      homeKuis.insertBefore(dashKuis, homeKuis.firstChild);

      const thumbNav = document.createElement('div');
      thumbNav.id = 'gq-thumb-nav';
            thumbNav.style.cssText = 'position:fixed;bottom:85px;left:24px;right:24px;max-width:420px;margin:0 auto;display:flex;gap:8px;z-index:900;opacity:0;pointer-events:none;transition:opacity 0.5s ease;';
                  thumbNav.innerHTML = [
        '<button type="button" onclick="bukaRuangMateri(true)" style="flex:1;height:38px;display:flex;align-items:center;justify-content:center;gap:6px;background:rgba(13,148,136,0.95);color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:12px;font-size:12px;font-weight:800;cursor:pointer;"><span>📖</span><span>Buka Materi</span></button>'
      ].join('');

      document.body.appendChild(thumbNav);
    }

    setTimeout(kembaliKeGerbang, 30);
    updateStatistikGerbang();
  }

    window.asalDariKuis = false;

  window.filterDekCepat = function (kata) {
    const q = (kata || '').toLowerCase();
    document.querySelectorAll('#deck-list-container > div').forEach(function (card) {
      card.style.display = card.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  };

      function aturBarBawahKuis(tampil) {
    let st = document.getElementById('kunci-awal-home');
    if (!st) {
      st = document.createElement('style');
      st.id = 'kunci-awal-home';
      document.head.appendChild(st);
    }
    const barBawah = document.querySelector('#gq-app ~ div');
    if (!tampil) {
      st.textContent = '#gq-home, #gq-app ~ div:not(#gq-pin-modal):not(#gq-thumb-nav):not(.gq-tampil-selalu) { display: none !important; }';
      if (barBawah) barBawah.style.opacity = '0';
    } else {
      st.textContent = '';
      if (barBawah) {
        barBawah.style.opacity = '0';
        barBawah.style.transition = 'opacity 0.5s ease';
        setTimeout(function () {
          barBawah.style.opacity = '1';
        }, 150);
      }
    }
  }

      function sembunyikanSemuaLayar() {
    document.querySelectorAll('.gq-screen').forEach(function (el) {
      el.classList.remove('gq-active');
      el.style.display = '';
    });
    const tn = document.getElementById('gq-thumb-nav');
    if (tn) {
      tn.style.display = 'none';
      tn.style.opacity = '0';
      tn.style.pointerEvents = 'none';
    }
    aturBarBawahKuis(false);
  }

  window.sembunyikanSemuaLayar = sembunyikanSemuaLayar;
  window.updateStatistikGerbang = updateStatistikGerbang;

  // Pindah ke Ruang Materi lewat bar bawah: posisi terakhir (kelas/mapel/bab) dipertahankan
  window.tabMateri = function () {
    window.asalDariKuis = false;
    sembunyikanSemuaLayar();
    document.getElementById('gq-materi-hub').classList.add('gq-active');
    renderRuangMateri();
  };

  window.kembaliKeGerbang = function () {
    window.asalDariKuis = false;
    sembunyikanSemuaLayar();
    const gw = document.getElementById('gq-gateway');
    if (gw) gw.classList.add('gq-active');
    renderPortal(true);
  };

  window.masukModeKuis = function () {
    sembunyikanSemuaLayar();
    aturBarBawahKuis(true);
    document.getElementById('gq-home').classList.add('gq-active');
    const tn = document.getElementById('gq-thumb-nav');
    if (tn) {
      tn.style.display = 'flex';
      tn.style.opacity = '0';
      tn.style.transition = 'opacity 0.5s ease';
      setTimeout(function () {
        if (document.getElementById('gq-home').classList.contains('gq-active')) {
          tn.style.opacity = '1';
          tn.style.pointerEvents = 'auto';
        }
      }, 150);
    }
    if (typeof bukaBeranda === 'function') bukaBeranda();
  };


  window.bukaRuangMateri = function (dariKuis) {
    window.asalDariKuis = !!dariKuis;
    sembunyikanSemuaLayar();
    aktifKelasId = null;
    aktifMapelId = null;
    aktifBabId = null;
    modeEditBab = false;
    document.getElementById('gq-materi-hub').classList.add('gq-active');
    renderRuangMateri();
  };


    function tanyaPinKustom(judul, subjudul, tombolOk, callback) {
    const lama = document.getElementById('gq-pin-modal');
    if (lama) lama.remove();

    const ov = document.createElement('div');
    ov.id = 'gq-pin-modal';
    ov.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(15,23,42,0.85);z-index:99999;padding:14vh 16px 0;box-sizing:border-box;';
    ov.innerHTML = [
      '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:340px;margin:0 auto;border-radius:22px;padding:20px;box-shadow:0 12px 28px rgba(0,0,0,0.3);text-align:center;">',

      '  <div style="font-size:36px;margin-bottom:6px;">🔐</div>',
      '  <div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:4px;">' + judul + '</div>',
      '  <div style="font-size:12.5px;color:#64748b;margin-bottom:14px;line-height:1.4;">' + subjudul + '</div>',
      '  <input id="gq-pin-inp" type="text" maxlength="12" autocomplete="off" placeholder="Ketik PIN..." style="width:100%;box-sizing:border-box;padding:12px;border:2px solid #c7d2fe;border-radius:14px;font-size:18px;font-weight:800;text-align:center;letter-spacing:3px;outline:none;margin-bottom:14px;">',
      '  <div style="display:flex;gap:8px;">',
      '    <button type="button" id="gq-pin-batal" style="flex:1;padding:11px;border:none;border-radius:12px;background:#f1f5f9;color:#475569;font-weight:800;font-size:13px;cursor:pointer;">Batal</button>',
      '    <button type="button" id="gq-pin-ok" style="flex:1;padding:11px;border:none;border-radius:12px;background:linear-gradient(135deg,#0d9488,#0f766e);color:#fff;font-weight:800;font-size:13px;cursor:pointer;">' + tombolOk + '</button>',
      '  </div>',
      '</div>'
    ].join('');

    document.body.appendChild(ov);
    const inp = document.getElementById('gq-pin-inp');

    document.getElementById('gq-pin-batal').onclick = function () { ov.remove(); };
    document.getElementById('gq-pin-ok').onclick = function () {
      const val = (inp.value || '').trim();
      ov.remove();
      callback(val);
    };
  }

  /* menghapus tidak memerlukan PIN (agar memori HP siswa bisa dilegakan); PIN tetap untuk edit */
  function tanpaPinHapus(objek, aksi, lanjutkan) { lanjutkan(); }
  function jalankanDenganPin(objek, aksi, lanjutkan) {
    if (!objek || !objek.pin) return lanjutkan();
    tanyaPinKustom(
      'Materi Dilindungi Guru',
      'Masukkan PIN untuk ' + aksi + ':',
      'Buka Akses',
      function (pin) {
        if (!pin) return;
        if (pin === objek.pin) lanjutkan();
        else alert('❌ PIN salah! Kamu hanya memiliki akses baca.');
      }
    );
  }

  window.aturKunciMapel = function (id) {
    const m = dataMateri.find((x) => x.id === id);
    if (!m) return;
    if (m.pin) {
      jalankanDenganPin(m, 'membuka kunci mapel ini', function () {
        delete m.pin;
        simpanDataMateri();
        renderRuangMateri();
        alert('🔓 Kunci PIN pada Mapel berhasil dibuka!');
      });
    } else {
      tanyaPinKustom(
        'Kunci Mapel (PIN Guru)',
        'Buat PIN agar siswa tidak bisa mengubah atau menghapus mapel ini:',
        '🔒 Kunci Mapel',
        function (pinBaru) {
          if (!pinBaru) return;
          m.pin = pinBaru;
          simpanDataMateri();
          renderRuangMateri();
        }
      );
    }
  };

  window.aturKunciBab = function (mapelId, babId) {
    const m = dataMateri.find((x) => x.id === mapelId);
    const b = m ? m.bab.find((x) => x.id === babId) : null;
    if (!b) return;
    if (b.pin) {
      jalankanDenganPin(b, 'membuka kunci bab ini', function () {
        delete b.pin;
        simpanDataMateri();
        renderRuangMateri();
        alert('🔓 Kunci PIN pada Bab berhasil dibuka!');
      });
    } else {
      tanyaPinKustom(
        'Kunci Bab (PIN Guru)',
        'Buat PIN khusus agar siswa tidak bisa mengubah atau menghapus bab ini:',
        '🔒 Kunci Bab',
        function (pinBaru) {
          if (!pinBaru) return;
          b.pin = pinBaru;
          simpanDataMateri();
          renderRuangMateri();
        }
      );
    }
  };

  function barNavigasi(labelInduk, fnInduk) {
    return '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">' +
      '<button type="button" class="top-nav-home" style="margin:0;" onclick="' + fnInduk + '">← ' + labelInduk + '</button>' +
      '</div>';
  }

  function jejakHtml(kelas, mapel, bab, denganMenu) {
    const gaya = 'background:rgba(255,255,255,0.16);color:#fff;border:none;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    const akhir = 'color:#fff;font-size:12px;font-weight:900;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    const item = [];
    if (kelas) item.push('<button type="button" style="' + gaya + '" onclick="jejakKeKelas(\'' + kelas.id + '\')">🏫 ' + gqEsc(kelas.nama) + '</button>');
    if (mapel) item.push(bab
      ? '<button type="button" style="' + gaya + '" onclick="jejakKeMapel(\'' + mapel.id + '\')">📘 ' + gqEsc(mapel.nama) + '</button>'
      : '<span style="' + akhir + '">📘 ' + gqEsc(mapel.nama) + '</span>');
    if (bab) item.push('<span style="' + akhir + '">📑 ' + gqEsc(bab.judul) + '</span>');
    return '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:10px;padding:0 4px;">' +
      item.join('<span style="color:rgba(255,255,255,0.6);font-size:12px;">›</span>') + '</div>';
  }

  function boxImporHtml() {
    return [
      '<div id="box-impor-materi" class="gq-panel" style="display:none;color:#1e1b4b;margin-top:12px;">',
      '  <div class="gq-label">📥 Tempel Kode Materi (MATERI-...)</div>',
      '  <textarea id="input-kode-materi" class="ed-input" rows="3" placeholder="Tempel kode materi di sini..."></textarea>',
      '  <button type="button" class="btn-mini" style="width:100%;margin-top:8px;background:#0d9488;color:#fff;" onclick="prosesImporKodeMateri()">✅ Impor dari Kode</button>',
      '  <div style="border-top:2px dashed #e2e8f0;margin:12px 0;"></div>',
      '  <label class="btn-mini" style="display:block;text-align:center;background:#4f46e5;color:#fff;cursor:pointer;">',
      '    📁 Pilih File Materi (.materi / .json)',
      '    <input type="file" accept=".materi,.json,application/json,text/plain" style="display:none;" onchange="prosesImporFileMateri(this)">',
      '  </label>',
      '  <button type="button" class="btn-mini btn-edit-deck" style="width:100%;margin-top:12px;" onclick="toggleBoxImporMateri()">Batal / Tutup</button>',
      '</div>'
    ].join('');
  }

  /* ===== Header ringkas & kartu ringkas (satu tombol titik tiga) untuk Ruang Materi ===== */
  const menuKartu = {};

  function headerRingkas(ikon, judul, sub) {
    return '<div style="display:flex;align-items:center;gap:12px;margin:2px 4px 14px;color:#fff;">' +
      '<div style="font-size:34px;background:rgba(255,255,255,0.18);width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">' + ikon + '</div>' +
      '<div style="min-width:0;">' +
      '<div style="font-size:24px;font-weight:900;line-height:1.15;color:#fff;overflow:hidden;text-overflow:ellipsis;">' + judul + '</div>' +
      '<div style="font-size:13px;opacity:0.9;margin-top:3px;line-height:1.3;color:#fff;">' + sub + '</div>' +
      '</div></div>';
  }

  function kartuRingkas(o) {
    menuKartu[o.key] = { judul: o.judulPolos, aksi: o.aksi };
    const kodeBuka = "if(event.target.closest('label,button'))return;" + o.klik;
    return '<div class="beranda-card" style="' + (o.warna ? 'border-left:6px solid ' + o.warna + ';' : '') +
      'display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:8px;border-radius:16px;cursor:pointer;" onclick="' + kodeBuka + '">' +
      '<div style="flex:1;min-width:0;">' +
      '<div class="beranda-title" style="font-size:15px;margin:0 0 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + o.judulHtml + '</div>' +
      '<div class="beranda-sub" style="font-size:12px;margin:0;">' + o.sub + '</div>' +
      '</div>' +
      '<button type="button" aria-label="Menu" data-mk="' + o.key + '" style="width:42px;height:42px;flex:none;border:none;border-radius:14px;background:#eef2ff;color:#3730a3;font-size:22px;line-height:1;font-weight:900;cursor:pointer;padding:0;">⋮</button>' +
      '</div>';
  }

  function bukaMenuRuangMateri(key) {
    const d = menuKartu[key];
    if (!d) return;
    const ov = document.createElement('div'), box = document.createElement('div'), h = document.createElement('div');
    ov.className = 'gq-tampil-selalu';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:100040;display:flex;align-items:flex-end;justify-content:center;';
    box.style.cssText = 'width:100%;max-width:500px;background:#fff;color:#1e1b4b;border-radius:22px 22px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom));max-height:75vh;overflow:auto;';
    h.style.cssText = 'font-weight:900;font-size:14px;color:#312e81;margin:2px 4px 8px;';
    h.textContent = d.judul;
    box.appendChild(h);
    function baris(teks, fn, merah) {
      const r = document.createElement('button');
      r.type = 'button';
      r.textContent = teks;
      r.style.cssText = 'display:block;width:100%;text-align:left;padding:13px 12px;margin-bottom:4px;border:none;border-radius:12px;background:#f1f5f9;font-size:14px;font-weight:700;color:' + (merah ? '#dc2626' : '#1e1b4b') + ';';
      r.onclick = function () { ov.remove(); if (fn) fn(); };
      box.appendChild(r);
    }
    d.aksi.forEach(function (a) { baris(a.t, a.f, a.merah); });
    baris('Tutup');
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    ov.appendChild(box);
    document.body.appendChild(ov);
  }

  document.addEventListener('click', function (e) {
    const b = e.target && e.target.closest && e.target.closest('[data-mk]');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    bukaMenuRuangMateri(b.getAttribute('data-mk'));
  }, true);

  /* ===== Tombol aksi di bagian atas (kiri-kanan sejajar) ===== */
  function tombolAtas(teks, klik, gaya) {
    return '<button type="button" onclick="' + klik + '" style="flex:1;min-width:0;min-height:44px;border:none;border-radius:14px;padding:10px 8px;font-size:12.5px;font-weight:900;font-family:inherit;color:#fff;cursor:pointer;' + gaya + '">' + teks + '</button>';
  }
  function barisAtas(arr) {
    return '<div style="display:flex;gap:8px;margin:0 0 12px;">' + arr.filter(Boolean).join('') + '</div>';
  }
  const GAYA_SEKUNDER = 'background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.2);';

  function renderDaftarKelas(hub) {
    const urut = dataKelas.slice().sort((a, b) => a.nama.localeCompare(b.nama, undefined, { numeric: true }));
    const listHtml = urut.length === 0
      ? '<div style="background:rgba(255,255,255,0.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;margin-bottom:14px;">Belum ada Kelas. Tekan tombol di bawah untuk membuat kelas pertama, misalnya <b>Kelas 4</b>.</div>'
      : urut.map(function (k) {
          const mp = dataMateri.filter((x) => x.kelasId === k.id);
          const jmlBab = mp.reduce((a, x) => a + (x.bab ? x.bab.length : 0), 0);
          return kartuRingkas({
            key: 'kelas:' + k.id,
            warna: '#4f46e5',
            judulPolos: k.nama,
            judulHtml: '🏫 ' + gqEsc(k.nama),
            sub: mp.length + ' Mapel • ' + jmlBab + ' Bab',
            klik: "bukaKelas('" + k.id + "')",
            aksi: [
              { t: '📂 Buka Kelas', f: function () { window.bukaKelas(k.id); } },
              { t: '✏️ Ubah Nama', f: function () { window.ubahNamaKelas(k.id); } },
              { t: '🗑️ Hapus', f: function () { window.hapusKelas(k.id); }, merah: true }
            ]
          });
        }).join('');

    hub.innerHTML = [
      (window.asalDariKuis ? '<button type="button" class="top-nav-home" onclick="masukModeKuis()">← Kembali ke Kuis</button>' : ''),
      headerRingkas('📖', 'Ruang Materi', 'Pilih Kelas atau impor materi dari guru'),
      barisAtas([
        tombolAtas('➕ Buat Kelas', 'tambahKelasBaru()', 'background:linear-gradient(135deg,#4f46e5,#3730a3);'),
        tombolAtas('📥 Impor Materi', 'toggleBoxImporMateri()', GAYA_SEKUNDER)
      ]),
      boxImporHtml(),
      listHtml
    ].join('');
  }

  /* =====================================================================
     DOKUMEN WORD / GOOGLE DOCS DARI MATERI
     Bab dicentang (atau 1 bab dari layar baca) -> halaman dokumen
     -> Unduh Word (.rtf) atau Salin untuk ditempel ke Google Docs.
     Memakai mesin RTF yang sama dengan Bank Soal (window.Bank.dok*).
     ===================================================================== */
  const K_DOK_MATERI_DRAFT = 'gq_materi_dok_draft_v1';
  const K_DOK_MATERI_META = 'gq_materi_dok_v1';
  const DOK_GBR_LEBAR = 280;
  let modePilihBab = null;   // id mapel yang sedang dalam mode pilih bab
  let pilihBab = [];         // id bab terpilih (urut sesuai pilihan)
  let izinDok = {};          // PIN yang sudah dimasukkan (hanya selama mode/halaman dokumen)

  function dokBabTerkunci(mapel, bab) {
    return !!((mapel && mapel.pin && !izinDok['m:' + mapel.id]) || (bab && bab.pin && !izinDok['b:' + bab.id]));
  }

  function dokPastikanIzin(mapel, bab, lanjut) {
    jalankanDenganPin(mapel && mapel.pin && !izinDok['m:' + mapel.id] ? mapel : null, 'memakai materi ini di dokumen', function () {
      if (mapel && mapel.pin) izinDok['m:' + mapel.id] = true;
      jalankanDenganPin(bab && bab.pin && !izinDok['b:' + bab.id] ? bab : null, 'memakai bab ini di dokumen', function () {
        if (bab && bab.pin) izinDok['b:' + bab.id] = true;
        lanjut();
      });
    });
  }

  function dokCekBab(b) {
    if (!modePilihBab) return '';
    return '<label style="display:inline-flex;align-items:center;justify-content:center;min-width:40px;min-height:40px;margin:-6px 4px -6px -8px;vertical-align:middle;cursor:pointer;">' +
      '<input type="checkbox" ' + (pilihBab.indexOf(b.id) >= 0 ? 'checked ' : '') + 'onchange="dokPilihToggle(\'' + b.id + '\', this)" style="width:22px;height:22px;accent-color:#059669;"></label>';
  }

  function dokBarPilih(mapel) {
    if (!modePilihBab) return '';
    const tb = function (aksi, teks, gaya) {
      return '<button type="button" onclick="' + aksi + '()" style="min-height:44px;border:none;border-radius:10px;padding:0 9px;font-size:11.5px;font-weight:800;font-family:inherit;cursor:pointer;' + gaya + '">' + teks + '</button>';
    };
    return '<div style="position:sticky;top:0;z-index:20;background:#064e3b;border-radius:14px;padding:10px;margin:0 0 10px;box-shadow:0 6px 18px rgba(0,0,0,.3);">' +
      '<div style="color:#fff;font-weight:900;font-size:13px;margin-bottom:8px;">☑️ <span id="dok-n-bab">' + pilihBab.length + '</span> bab dipilih ' +
      '<span style="font-weight:600;opacity:.8;font-size:11px;">(centang bab yang mau dijadikan dokumen)</span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      tb('dokPilihSemua', 'Pilih semua', 'background:#d1fae5;color:#064e3b;') +
      tb('dokKosongkan', 'Kosongkan', 'background:#d1fae5;color:#064e3b;') +
      tb('dokBukaDariPilih', '📄 Buat Dokumen', 'background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;') +
      tb('dokBatalPilih', '✕', 'background:rgba(255,255,255,0.2);color:#fff;') +
      '</div></div>';
  }

  function dokTombolBuat(mapel) {
    if (!mapel.bab || !mapel.bab.length) return '';
    return '<button type="button" class="gq-btn gq-btn-sec" style="margin-bottom:10px;" onclick="dokMulaiPilih()">📄 BUAT DOKUMEN (WORD / DOCS)</button>';
  }

  function dokUpdateHitung() {
    const n = document.getElementById('dok-n-bab');
    if (n) n.textContent = pilihBab.length;
  }

  window.dokMulaiPilih = function () {
    if (!aktifMapelId) return;
    modePilihBab = aktifMapelId;
    pilihBab = [];
    izinDok = {};
    renderRuangMateri();
    window.scrollTo(0, 0);
  };
  window.dokBatalPilih = function () {
    modePilihBab = null; pilihBab = []; izinDok = {};
    renderRuangMateri();
  };
  window.dokPilihToggle = function (babId, el) {
    const mapel = dataMateri.find((x) => x.id === aktifMapelId);
    const bab = mapel && (mapel.bab || []).find((x) => x.id === babId);
    if (!bab) return;
    if (!el.checked) {
      pilihBab = pilihBab.filter((x) => x !== babId);
      dokUpdateHitung();
      return;
    }
    if (dokBabTerkunci(mapel, bab)) {
      el.checked = false;
      dokPastikanIzin(mapel, bab, function () {
        if (pilihBab.indexOf(babId) < 0) pilihBab.push(babId);
        renderRuangMateri();
      });
      return;
    }
    if (pilihBab.indexOf(babId) < 0) pilihBab.push(babId);
    dokUpdateHitung();
  };
  window.dokPilihSemua = function () {
    const mapel = dataMateri.find((x) => x.id === aktifMapelId);
    if (!mapel) return;
    let terlewat = 0;
    (mapel.bab || []).forEach(function (b) {
      if (dokBabTerkunci(mapel, b)) { terlewat++; return; }
      if (pilihBab.indexOf(b.id) < 0) pilihBab.push(b.id);
    });
    renderRuangMateri();
    if (terlewat) alert(terlewat + ' bab terkunci tidak ikut dipilih. Centang satu per satu lalu masukkan PIN-nya.');
  };
  window.dokKosongkan = function () { pilihBab = []; renderRuangMateri(); };

  window.dokBukaDariPilih = function () {
    const mapel = dataMateri.find((x) => x.id === aktifMapelId);
    if (!mapel) return;
    const draft = bacaJson(K_DOK_MATERI_DRAFT, null);
    if (!pilihBab.length && draft && draft.mapelId === mapel.id && Array.isArray(draft.ids)) {
      const valid = draft.ids.filter((id) => (mapel.bab || []).some((b) => b.id === id && !dokBabTerkunci(mapel, b)));
      if (valid.length && confirm('Ada draft dokumen materi yang tersimpan. Pulihkan pilihan bab dan pengaturannya?')) {
        pilihBab = valid;
        if (valid.length < draft.ids.length) alert('Bab terkunci tidak ikut dipulihkan. Pilih ulang lalu masukkan PIN-nya.');
        renderRuangMateri();
      }
    }
    if (!pilihBab.length) { alert('Centang minimal 1 bab dulu atau pulihkan draft dokumen yang tersimpan.'); return; }
    bukaDokumenMateri(mapel.id, pilihBab.slice(), true);
  };

  window.dokBukaSatuBab = function () {
    const mapel = dataMateri.find((x) => x.id === aktifMapelId);
    const bab = mapel && (mapel.bab || []).find((x) => x.id === aktifBabId);
    if (!bab) return;
    dokPastikanIzin(mapel, bab, function () { bukaDokumenMateri(mapel.id, [bab.id], false); });
  };

  /* ---- isi materi (teks biasa + @gambar) -> HTML yang dipahami konverter RTF ---- */
  function dokTeksKeHtml(teks, peta, o, indentPt) {
    if (!teks) return '';
    const kiri = indentPt || 0;
    let out = '';
    String(teks).split(/\r?\n/).forEach(function (baris) {
      if (!baris.trim()) return;
      let buf = '', terakhir = 0, m;
      const tutup = function () {
        if (buf.trim()) out += '<p style="margin:0 0 3pt ' + kiri + 'pt;">' + buf + '</p>';
        buf = '';
      };
      const re = /@([a-zA-Z0-9_]+)/g;
      while ((m = re.exec(baris))) {
        buf += gqEsc(baris.slice(terakhir, m.index));
        terakhir = m.index + m[0].length;
        const uri = peta[m[1].toLowerCase()] || peta[m[1]];
        if (uri) {
          if (o.gambar) {
            tutup();
            out += '<p style="text-align:center;margin:4pt 0 4pt ' + kiri + 'pt;"><img src="' + uri + '" width="' + DOK_GBR_LEBAR + '" style="max-width:100%;"></p>';
          }
        } else {
          buf += gqEsc('[Gambar ' + m[0] + ' belum ada]');
        }
      }
      buf += gqEsc(baris.slice(terakhir));
      tutup();
    });
    return out;
  }

  function dokBangunHtml(o, babList) {
    const B = window.Bank;
    const petaUmum = B && B.gambarPeta ? B.gambarPeta() : {};
    let h = '';
    if (o.sekolah) h += '<p style="text-align:center;margin:0;"><b>' + gqEsc(o.sekolah.toUpperCase()) + '</b></p>';
    h += '<p style="text-align:center;font-size:16pt;margin:0 0 6pt;"><b>' + gqEsc(o.judul || 'Ringkasan Materi') + '</b></p>';
    const sel = function (t, v) { return v ? '<td style="padding:1pt 12pt 1pt 0;">' + t + ' : ' + gqEsc(v) + '</td>' : ''; };
    const r1 = sel('Mata Pelajaran', o.mapel) + sel('Kelas', o.kelas);
    const r2 = sel('Penyusun', o.penyusun) + sel('Hari/Tanggal', o.tanggal);
    if (r1 || r2) h += '<table style="font-size:11pt;border-collapse:collapse;">' + (r1 ? '<tr>' + r1 + '</tr>' : '') + (r2 ? '<tr>' + r2 + '</tr>' : '') + '</table>';
    h += '<hr style="margin:6pt 0 8pt;">';
    babList.forEach(function (b, i) {
      const peta = Object.assign({}, petaUmum, b.gambar || {});
      if (i > 0 && o.halamanBaru) h += '<br style="page-break-before:always;clear:both;">';
      h += '<p style="font-size:14pt;margin:' + (i > 0 && !o.halamanBaru ? '14pt' : '4pt') + ' 0 4pt;"><b>' + gqEsc(b.judul) + '</b></p>';
      if (!(b.bagian || []).length) h += '<p style="margin:0 0 3pt;"><i>(Bab ini belum berisi materi.)</i></p>';
      (b.bagian || []).forEach(function (bag) {
        h += '<p style="font-size:13pt;margin:10pt 0 3pt;"><b>' + gqEsc(bag.judul) + '</b></p>' + dokTeksKeHtml(bag.isi, peta, o, 0);
        (bag.sub || []).forEach(function (s) {
          h += '<p style="font-size:12pt;margin:7pt 0 2pt 14pt;"><b>' + gqEsc(s.judul) + '</b></p>' + dokTeksKeHtml(s.isi, peta, o, 14);
          (s.sub || []).forEach(function (ss) {
            h += '<p style="font-size:11.5pt;margin:5pt 0 2pt 28pt;"><b><i>' + gqEsc(ss.judul) + '</i></b></p>' + dokTeksKeHtml(ss.isi, peta, o, 28);
          });
        });
      });
    });
    return h;
  }

  /* ---- halaman dokumen ---- */
  function bukaDokumenMateri(mapelId, ids, dariPilih) {
    const B = window.Bank;
    if (!B || !B.dokKeRtf || !B.dokPastikanGambar) { alert('Fitur dokumen butuh bank.js versi terbaru. Ganti file bank.js lalu muat ulang aplikasi.'); return; }
    const mapel = dataMateri.find((x) => x.id === mapelId);
    if (!mapel) return;
    const kelas = dataKelas.find((k) => k.id === mapel.kelasId);
    const lama = document.getElementById('gq-materi-dok'); if (lama) lama.remove();

    const meta = bacaJson(K_DOK_MATERI_META, {}) || {};
    const draft = bacaJson(K_DOK_MATERI_DRAFT, null);
    let tgl = '';
    try { tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { tgl = ''; }
    const sama = draft && draft.mapelId === mapelId && Array.isArray(draft.ids) && draft.ids.join('|') === ids.join('|') && draft.o;
    const dO = sama ? draft.o : {};
    const babPertama = (mapel.bab || []).find((b) => b.id === ids[0]);
    const st = {
      ids: ids.slice(),
      o: {
        sekolah: dO.sekolah != null ? dO.sekolah : (meta.sekolah || ''),
        judul: dO.judul || (ids.length === 1 && babPertama ? babPertama.judul : 'Ringkasan Materi ' + mapel.nama),
        mapel: dO.mapel != null ? dO.mapel : mapel.nama,
        kelas: dO.kelas != null ? dO.kelas : (kelas ? kelas.nama : ''),
        penyusun: dO.penyusun != null ? dO.penyusun : (meta.penyusun || ''),
        tanggal: dO.tanggal || tgl,
        gambar: dO.gambar !== false,
        halamanBaru: dO.halamanBaru !== false
      }
    };

    const page = document.createElement('div');
    page.id = 'gq-materi-dok';
    page.className = 'gq-tampil-selalu';
    page.style.cssText = 'position:fixed;inset:0;background:#f8fafc;z-index:99997;display:flex;flex-direction:column;overflow:hidden;color:#1e1b4b;';
    const inp = function (id, label, ph) {
      return '<div style="flex:1 1 140px;min-width:0;"><div style="font-size:11px;font-weight:800;margin:6px 0 3px;">' + label + '</div>' +
        '<input id="' + id + '" type="text" placeholder="' + ph + '" style="width:100%;box-sizing:border-box;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:13px;font-family:inherit;background:#fff;color:#1e1b4b;"></div>';
    };
    const kartu = function (isi) { return '<div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:16px;padding:12px;margin-bottom:12px;">' + isi + '</div>'; };
    const cek = function (id, teks) {
      return '<label style="display:flex;gap:10px;align-items:center;min-height:44px;font-size:13px;font-weight:700;"><input type="checkbox" id="' + id + '" style="width:20px;height:20px;accent-color:#4f46e5;flex:0 0 auto;">' + teks + '</label>';
    };
    page.innerHTML =
      '<div style="padding:14px 16px;padding-top:calc(14px + env(safe-area-inset-top));background:linear-gradient(135deg,#064e3b,#059669);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
        '<div style="min-width:0;"><div style="font-size:11px;opacity:.85;font-weight:700;">📄 DOKUMEN MATERI</div><div style="font-size:15px;font-weight:900;" id="dkm-judul-atas"></div></div>' +
        '<button type="button" data-k="kembali" style="flex:0 0 auto;min-height:44px;background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:800;">← Kembali</button></div>' +
      '<div style="padding:14px;overflow-y:auto;flex:1;-webkit-overflow-scrolling:touch;">' +
        '<div style="background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:12px;padding:9px 11px;font-size:11px;margin-bottom:10px;">💾 Draft dokumen tersimpan otomatis di perangkat ini. Bisa dilanjutkan setelah halaman ditutup.</div>' +
        '<button type="button" data-k="hapusdraft" style="min-height:40px;width:100%;border:1px solid #fecaca;border-radius:10px;background:#fff1f2;color:#be123c;font-weight:800;margin-bottom:10px;">🗑️ Hapus Draft Dokumen</button>' +
        kartu('<div style="font-size:12.5px;font-weight:900;">1. Identitas dokumen</div><div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          inp('dkm-sekolah', 'Nama sekolah (opsional)', 'SD Negeri ...') + inp('dkm-judul', 'Judul', 'Ringkasan Materi') + inp('dkm-mapel', 'Mata pelajaran', 'IPAS') + inp('dkm-kelas', 'Kelas', 'Kelas 4') + inp('dkm-penyusun', 'Penyusun (opsional)', 'Nama guru') + inp('dkm-tanggal', 'Hari/Tanggal', '') + '</div>') +
        kartu('<div style="font-size:12.5px;font-weight:900;margin-bottom:2px;">2. Isi dokumen</div>' +
          cek('dkm-gambar', 'Sertakan gambar materi') + cek('dkm-halaman', 'Tiap bab mulai di halaman baru')) +
        kartu('<div style="font-size:12.5px;font-weight:900;margin-bottom:6px;">3. Bab terpilih (<span id="dkm-n"></span>)</div><div id="dkm-list"></div>') +
        '<div style="font-size:12.5px;font-weight:900;margin:0 2px 6px;">4. Pratinjau</div>' +
        '<div id="dkm-pratinjau" style="background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:16px;font-family:\'Times New Roman\',serif;font-size:13px;line-height:1.35;overflow-x:auto;color:#000;"></div>' +
      '</div>' +
      '<div style="padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:8px;">' +
        '<button type="button" data-k="unduh" style="flex:1;min-height:46px;border:none;border-radius:14px;font-size:13px;font-weight:900;font-family:inherit;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;">💾 Unduh (Word/Docs)</button>' +
        '<button type="button" data-k="salin" style="flex:1;min-height:46px;border:none;border-radius:14px;font-size:13px;font-weight:900;font-family:inherit;background:linear-gradient(135deg,#059669,#10b981);color:#fff;">📋 Salin ke Docs</button></div>';
    document.body.appendChild(page);
    const q = function (s) { return page.querySelector(s); };

    q('#dkm-sekolah').value = st.o.sekolah; q('#dkm-judul').value = st.o.judul; q('#dkm-mapel').value = st.o.mapel;
    q('#dkm-kelas').value = st.o.kelas; q('#dkm-penyusun').value = st.o.penyusun; q('#dkm-tanggal').value = st.o.tanggal;
    q('#dkm-gambar').checked = st.o.gambar; q('#dkm-halaman').checked = st.o.halamanBaru;

    function babDariId(id) { return (mapel.bab || []).find((b) => b.id === id); }
    function simpanDraftDok() {
      try { localStorage.setItem(K_DOK_MATERI_DRAFT, JSON.stringify({ mapelId: mapelId, ids: st.ids.slice(), o: st.o, updatedAt: Date.now() })); } catch (e) { /* abaikan */ }
    }
    function simpanMeta() {
      try { localStorage.setItem(K_DOK_MATERI_META, JSON.stringify({ sekolah: st.o.sekolah, penyusun: st.o.penyusun })); } catch (e) { /* abaikan */ }
    }
    function baca() {
      const o = st.o;
      o.sekolah = q('#dkm-sekolah').value.trim(); o.judul = q('#dkm-judul').value.trim(); o.mapel = q('#dkm-mapel').value.trim();
      o.kelas = q('#dkm-kelas').value.trim(); o.penyusun = q('#dkm-penyusun').value.trim(); o.tanggal = q('#dkm-tanggal').value.trim();
      o.gambar = q('#dkm-gambar').checked; o.halamanBaru = q('#dkm-halaman').checked;
      simpanDraftDok();
    }
    function bodyHtml() {
      baca();
      return dokBangunHtml(st.o, st.ids.map(babDariId).filter(Boolean));
    }
    function gambarPratinjau() {
      q('#dkm-pratinjau').innerHTML = bodyHtml();
      q('#dkm-judul-atas').textContent = st.o.judul || 'Ringkasan Materi';
    }
    function gambarDaftar() {
      q('#dkm-n').textContent = st.ids.length;
      q('#dkm-list').innerHTML = st.ids.map(function (id, i) {
        const b = babDariId(id);
        const btn = function (a, teks, off) {
          return '<button type="button" data-a="' + a + '" data-i="' + i + '"' + (off ? ' disabled' : '') + ' style="width:40px;min-height:44px;border:none;border-radius:8px;background:#f1f5f9;color:#334155;font-size:14px;font-weight:800;' + (off ? 'opacity:.35;' : '') + '">' + teks + '</button>';
        };
        return '<div style="display:flex;align-items:center;gap:6px;border-bottom:1px solid #f1f5f9;padding:4px 0;">' +
          '<div style="flex:1;min-width:0;font-size:12.5px;font-weight:700;word-break:break-word;">📑 ' + gqEsc(b ? b.judul : '(bab dihapus)') +
          '<span style="display:block;font-weight:500;font-size:10.5px;color:#64748b;">' + ((b && b.bagian) ? b.bagian.length : 0) + ' bagian</span></div>' +
          btn('naik', '▲', i === 0) + btn('turun', '▼', i === st.ids.length - 1) + btn('hapus', '✕', false) + '</div>';
      }).join('');
      q('#dkm-list').querySelectorAll('[data-a]').forEach(function (bt) {
        bt.onclick = function () {
          const i = parseInt(bt.getAttribute('data-i'), 10), a = bt.getAttribute('data-a');
          if (a === 'hapus') { st.ids.splice(i, 1); }
          else { const j = a === 'naik' ? i - 1 : i + 1, t = st.ids[i]; st.ids[i] = st.ids[j]; st.ids[j] = t; }
          if (!st.ids.length) { try { localStorage.removeItem(K_DOK_MATERI_DRAFT); } catch (e) { /* abaikan */ } tutup(); return; }
          if (dariPilih) pilihBab = st.ids.slice();
          gambarDaftar(); simpanDraftDok(); gambarPratinjau();
        };
      });
    }
    function tutup() {
      page.remove();
      if (dariPilih && modePilihBab) { pilihBab = st.ids.filter(babDariId); renderRuangMateri(); }
      else { izinDok = {}; }
    }

    page.querySelectorAll('input').forEach(function (el) {
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () { gambarPratinjau(); });
    });
    q('[data-k=kembali]').onclick = function () { baca(); simpanMeta(); tutup(); };
    q('[data-k=hapusdraft]').onclick = function () {
      if (confirm('Hapus draft dokumen ini?')) { try { localStorage.removeItem(K_DOK_MATERI_DRAFT); } catch (e) { /* abaikan */ } alert('Draft dokumen dihapus.'); }
    };
    q('[data-k=unduh]').onclick = function () {
      const nama = 'Materi_' + ((st.o.judul || 'Dokumen').replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'Dokumen') + '.rtf';
      simpanMeta();
      B.dokPastikanGambar(bodyHtml(), function (h) {
        let isi;
        const info = '\n\nJika file tidak ditemukan, tekan tombol "Salin ke Docs" lalu tempel di Google Docs atau Word.';
        try { isi = B.dokKeRtf(h); } catch (e) { B.dokToast('Gagal membuat file: ' + e.message + info, true); return; }
        try { if (typeof simpanFileHP === 'function' && simpanFileHP(nama, isi)) { B.dokToast('✅ ' + nama + ' tersimpan. Cek folder Unduhan (Download) di HP.'); return; } } catch (e) { /* lanjut ke cara lain */ }
        try {
          const berkas = new File([isi], nama, { type: 'application/rtf' });
          if (navigator.canShare && navigator.canShare({ files: [berkas] })) { navigator.share({ files: [berkas], title: nama }).catch(function () { }); return; }
        } catch (e) { /* lanjut ke cara lain */ }
        try {
          const blob = new Blob([isi], { type: 'application/rtf' }), a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
          B.dokToast('⬇️ Mengunduh ' + nama + '. Cek folder Unduhan (Download) di HP.');
        } catch (e) { B.dokToast('File tidak bisa disimpan di aplikasi ini.' + info, true); }
      });
    };
    q('[data-k=salin]').onclick = function () {
      simpanMeta();
      const html = bodyHtml(), pesan = '✅ Dokumen disalin. Buka Google Docs atau Word, lalu Tempel.';
      const cadangan = function () {
        try {
          const el = q('#dkm-pratinjau'), r = document.createRange(); r.selectNodeContents(el);
          const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          const ok = document.execCommand('copy'); sel.removeAllRanges();
          alert(ok ? pesan : 'Tidak bisa menyalin otomatis. Pakai "Unduh Word" lalu buka file-nya.');
        } catch (e) { alert('Tidak bisa menyalin otomatis. Pakai "Unduh Word" lalu buka file-nya.'); }
      };
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([q('#dkm-pratinjau').innerText], { type: 'text/plain' }) })]).then(function () { alert(pesan); }, cadangan);
        } else cadangan();
      } catch (e) { cadangan(); }
    };
    gambarDaftar(); gambarPratinjau(); simpanDraftDok();
  }

  function renderRuangMateri() {
    const hub = document.getElementById('gq-materi-hub');
    if (!hub) return;
    if (modePilihBab && (modePilihBab !== aktifMapelId || aktifBabId)) { modePilihBab = null; pilihBab = []; izinDok = {}; }

    const kelasAktif = aktifKelasId ? dataKelas.find((k) => k.id === aktifKelasId) : null;
    if (!kelasAktif) {
      aktifKelasId = null;
      aktifMapelId = null;
      aktifBabId = null;
      return renderDaftarKelas(hub);
    }

    if (!aktifMapelId) {
      const mapelKelas = dataMateri.filter((x) => x.kelasId === kelasAktif.id);
      let listHtml = mapelKelas.length === 0
        ? '<div style="background:rgba(255,255,255,0.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;margin-bottom:14px;">Kelas ini belum memiliki Mata Pelajaran. Tekan tombol di bawah untuk membuat atau mengimpor materi!</div>'
        : mapelKelas.map(function (m) {
            return kartuRingkas({
              key: 'mapel:' + m.id,
              warna: '#0d9488',
              judulPolos: m.nama,
              judulHtml: '📘 ' + gqEsc(m.nama) + (m.pin ? ' <span style="font-size:11px;background:#fef3c7;color:#b45309;padding:2px 6px;border-radius:6px;">🔒</span>' : ''),
              sub: (m.bab || []).length + ' Bab Materi',
              klik: "bukaMapel('" + m.id + "')",
              aksi: [
                { t: '📂 Buka Mapel', f: function () { window.bukaMapel(m.id); } },
                { t: '✏️ Ubah Nama', f: function () { window.ubahNamaMapel(m.id); } },
                { t: '📦 Pindah Kelas', f: function () { window.pindahKelasMapel(m.id); } },
                { t: m.pin ? '🔒 Buka Kunci / Ganti PIN' : '🔓 Kunci dengan PIN', f: function () { window.aturKunciMapel(m.id); } },
                { t: '📤 Bagikan', f: function () { window.eksporMapel(m.id); } },
                { t: '🗑️ Hapus', f: function () { window.hapusMapel(m.id); }, merah: true }
              ]
            });
          }).join('');

      hub.innerHTML = [
        barNavigasi('Semua Kelas', 'kembaliKeDaftarKelas()'),
        headerRingkas('🏫', gqEsc(kelasAktif.nama), 'Pilih Mata Pelajaran atau impor materi dari guru'),
        barisAtas([
          tombolAtas('➕ Buat Mapel', 'tambahMapelBaru()', 'background:linear-gradient(135deg,#0d9488,#0f766e);'),
          tombolAtas('📥 Impor Materi', 'toggleBoxImporMateri()', GAYA_SEKUNDER)
        ]),
        boxImporHtml(),
        listHtml
      ].join('');
      return;
    }
    const mapel = dataMateri.find((x) => x.id === aktifMapelId);
    if (!mapel) { aktifMapelId = null; return renderRuangMateri(); }

    if (!aktifBabId) {
      let babHtml = (!mapel.bab || mapel.bab.length === 0)
        ? '<div style="background:rgba(255,255,255,0.1);border-radius:16px;padding:24px;text-align:center;color:#e2e8f0;margin-bottom:14px;">Mapel <b>' + mapel.nama + '</b> belum memiliki Bab.</div>'
        : mapel.bab.map(function (b) {
            const terkunci = !!(mapel.pin || b.pin);
            return kartuRingkas({
              key: 'bab:' + b.id,
              warna: null,
              judulPolos: b.judul,
              judulHtml: dokCekBab(b) + '📑 ' + gqEsc(b.judul) + (terkunci ? ' <span style="font-size:11px;background:#fef3c7;color:#b45309;padding:2px 6px;border-radius:6px;">🔒</span>' : ''),
              sub: (b.bagian || []).length + ' Bagian Materi',
              klik: modePilihBab
                ? "var c=this.querySelector('input[type=checkbox]');if(c)c.click();"
                : "bukaBab('" + b.id + "', false)",
              aksi: [
                { t: '📖 Baca Materi', f: function () { window.bukaBab(b.id, false); } },
                { t: '✏️ Edit Isi', f: function () { window.bukaBab(b.id, true); } },
                { t: '✏️ Ubah Judul', f: function () { window.ubahNamaBab(b.id); } },
                { t: b.pin ? '🔒 Buka Kunci / Ganti PIN' : '🔓 Kunci dengan PIN', f: function () { window.aturKunciBab(mapel.id, b.id); } },
                { t: '📤 Bagikan', f: function () { window.eksporBab(mapel.id, b.id); } },
                { t: '🗑️ Hapus', f: function () { window.hapusBab(b.id); }, merah: true }
              ]
            });
          }).join('');

      const nBab = (mapel.bab || []).length, nBag = (mapel.bab || []).reduce(function (a, b) { return a + (b.bagian || []).length; }, 0), nKunci = (mapel.bab || []).filter(function (b) { return mapel.pin || b.pin; }).length;
      const css = '<style>#gq-materi-hub .mh-info{position:relative;overflow:hidden;margin-bottom:12px;padding:16px;border-radius:24px;background:linear-gradient(135deg,#0d9488,#0f766e);box-shadow:0 14px 28px -14px #0d9488}' +
        '#gq-materi-hub .mh-info::after{content:"";position:absolute;right:-40px;top:-50px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.14)}' +
        '#gq-materi-hub .mh-info,#gq-materi-hub .mh-info *{color:#fff !important}#gq-materi-hub .mh-top{display:flex;align-items:center;gap:12px;position:relative;z-index:1}' +
        '#gq-materi-hub .mh-ik{flex:none;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:28px;background:rgba(255,255,255,.2)}' +
        '#gq-materi-hub .mh-t{font-size:20px;font-weight:900;line-height:1.15;word-break:break-word}#gq-materi-hub .mh-s{font-size:12px;opacity:.9;margin-top:3px}' +
        '#gq-materi-hub .mh-st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:14px;position:relative;z-index:1}' +
        '#gq-materi-hub .mh-st div{padding:9px 4px;border-radius:14px;text-align:center;background:rgba(255,255,255,.18)}#gq-materi-hub .mh-st b{display:block;font-size:22px;font-weight:900}#gq-materi-hub .mh-st span{font-size:10.5px;font-weight:700;opacity:.9}' +
        '#gq-materi-hub .mh-act{display:grid;gap:8px;margin-top:14px;position:relative;z-index:1}' +
        '#gq-materi-hub .mh-act button{min-height:48px;border:0;border-radius:14px;font:800 13.5px inherit;cursor:pointer;background:#fff !important;color:#0f766e !important;box-shadow:none !important}' +
        '#gq-materi-hub .mh-act button.s{background:rgba(255,255,255,.2) !important;color:#fff !important}' +
        '#gq-materi-hub .mh-list{counter-reset:b;display:grid;gap:10px}#gq-materi-hub .mh-list>.beranda-card{counter-increment:b;position:relative;display:flex;flex-direction:column;align-items:flex-start !important;margin:0 !important;padding:14px !important;min-height:120px;border-left:4px solid #0d9488 !important;min-width:0}' +
        '#gq-materi-hub .mh-list>.beranda-card::before{content:counter(b);display:grid;place-items:center;width:32px;height:32px;margin-bottom:8px;border-radius:11px;font-weight:900;font-size:15px;background:var(--k-acsoft);color:var(--k-ac2)}' +
        '#gq-materi-hub .mh-list>.beranda-card>button[data-mk]{position:absolute;top:8px;right:8px;width:36px;height:36px}' +
        '#gq-materi-hub .mh-list .beranda-title{white-space:normal !important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}' +
        '#gq-materi-hub .mh-list>div:not(.beranda-card){grid-column:1/-1}' +
        '@media(min-width:480px){#gq-materi-hub .mh-list{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
        '@media(min-width:720px){#gq-materi-hub .mh-bab{display:grid;grid-template-columns:minmax(250px,300px) minmax(0,1fr);gap:20px;align-items:start}#gq-materi-hub .mh-info{position:sticky;top:12px;margin:0}}' +
        '@media(min-width:1000px){#gq-materi-hub .mh-list{grid-template-columns:repeat(3,minmax(0,1fr))}}</style>';
      const aksi = modePilihBab ? '' : '<div class="mh-act"><button type="button" onclick="tambahBabBaru()">➕ Tambah Bab</button>' +
        (nBab ? '<button type="button" class="s" onclick="dokMulaiPilih()">📄 Buat Dokumen</button>' : '') + '</div>';
      hub.innerHTML = [
        css,
        barNavigasi('Mata Pelajaran', 'kembaliKeDaftarMapel()'),
        jejakHtml(kelasAktif, mapel, null, false),
        dokBarPilih(mapel),
        '<div class="mh-bab"><div class="mh-info"><div class="mh-top"><div class="mh-ik">📘</div><div style="min-width:0;"><div class="mh-t">' + gqEsc(mapel.nama) + '</div>' +
        '<div class="mh-s">' + (mapel.pin ? '🔒 Mapel ini dilindungi PIN Guru' : 'Pilih Bab untuk membaca atau menyusun materi') + '</div></div></div>' +
        '<div class="mh-st"><div><b>' + nBab + '</b><span>Bab</span></div><div><b>' + nBag + '</b><span>Bagian</span></div><div><b>' + nKunci + '</b><span>Terkunci</span></div></div>' + aksi + '</div>',
        '<div class="mh-list">' + babHtml + '</div></div>'
      ].join('');
      return;
    }

    const bab = mapel.bab.find((x) => x.id === aktifBabId);
    if (!bab) { aktifBabId = null; return renderRuangMateri(); }

    if (!modeEditBab) {
      let accordionHtml = (!bab.bagian || bab.bagian.length === 0)
        ? '<div style="text-align:center;padding:20px;color:#64748b;">Bab ini kosong. Klik <b>✏️ Edit Isi Bab</b> untuk menulis materi.</div>'
        : bab.bagian.map(function (bag, i) {
            let subHtml = (bag.sub || []).map(function (s, j) {
              let ssHtml = (s.sub || []).map(function (ss, k) {
                const kk = 'ss-' + i + '-' + j + '-' + k;
                return [
                  '<div style="border:1px solid #cbd5e1;border-radius:8px;margin-top:8px;overflow:hidden;background:#f1f5f9;">',
                  '  <div onclick="toggleLipatan(\'' + kk + '\',\'arrow-' + kk + '\')" style="padding:8px 10px;font-weight:700;font-size:13px;color:#134e4a;cursor:pointer;display:flex;align-items:center;gap:8px;">',
                  '    <span id="arrow-' + kk + '" style="color:#0d9488;font-size:11px;">▶</span>',
                  '    <span>' + gqEsc(ss.judul) + '</span>',
                  '  </div>',
                  '  <div id="' + kk + '" data-bacabody="1" style="display:none;padding:8px 10px;font-size:14px;line-height:1.6;color:#334155;border-top:1px solid #cbd5e1;background:#fff;">',
                  formatTeksDenganGambar(ss.isi, bab.gambar),
                  '  </div>',
                  '</div>'
                ].join('');
              }).join('');
              return [
                '<div style="border:1px solid #e2e8f0;border-radius:10px;margin-top:8px;overflow:hidden;background:#f8fafc;">',
                '  <div onclick="toggleLipatan(\'sub-' + i + '-' + j + '\',\'arrow-sub-' + i + '-' + j + '\')" style="padding:10px;font-weight:700;font-size:14px;color:#1e1b4b;cursor:pointer;display:flex;align-items:center;gap:8px;background:#f1f5f9;">',
                '    <span id="arrow-sub-' + i + '-' + j + '" style="color:#4f46e5;font-size:12px;">▶</span>',
                '    <span>' + s.judul + '</span>',
                '  </div>',
                '  <div id="sub-' + i + '-' + j + '" data-bacabody="1" style="display:none;padding:10px;font-size:14.5px;line-height:1.65;color:#334155;border-top:1px solid #e2e8f0;background:#fff;">',
                formatTeksDenganGambar(s.isi, bab.gambar),
                ssHtml,
                '  </div>',
                '</div>'
              ].join('');
            }).join('');

            return [
              '<div style="background:#fff;border:1.5px solid #cbd5e1;border-radius:14px;margin-bottom:10px;overflow:hidden;">',
              '  <div onclick="toggleLipatan(\'bag-' + i + '\',\'arrow-bag-' + i + '\')" style="padding:12px;font-weight:800;font-size:15px;color:#1e1b4b;cursor:pointer;display:flex;align-items:center;gap:8px;background:#eef2ff;">',
              '    <span id="arrow-bag-' + i + '" style="color:#312e81;font-size:13px;">▶</span>',
              '    <span>' + bag.judul + '</span>',
              '  </div>',
              '  <div id="bag-' + i + '" data-bacabody="1" style="display:none;padding:12px;font-size:14.5px;line-height:1.65;color:#334155;">',
              '    <div>' + formatTeksDenganGambar(bag.isi, bab.gambar) + '</div>',
              subHtml,
              panelKuisBagian(i, bag),
              '  </div>',
              '</div>'
            ].join('');
          }).join('');

      hub.innerHTML = [
        tombolKembaliKuis(bab),
        jejakHtml(kelasAktif, mapel, bab, true),
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;padding:0 4px;">',
        '  <button type="button" class="top-nav-home" style="margin:0;" onclick="kembaliKeDaftarBab()">← Daftar Bab</button>',
        '  <div style="display:flex;gap:6px;">',
        '    <button type="button" onclick="dokBukaSatuBab()" style="background:#059669;color:#fff;border:none;padding:8px 12px;border-radius:20px;font-size:13px;font-weight:800;cursor:pointer;">📄 Dokumen</button>',
        '    <button type="button" onclick="bukaBab(\'' + bab.id + '\', true)" style="background:#f59e0b;color:#fff;border:none;padding:8px 14px;border-radius:20px;font-size:13px;font-weight:800;cursor:pointer;">✏️ Edit Isi Bab</button>',
        '  </div>',
        '</div>',
        '<div style="background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 10px 25px rgba(0,0,0,0.2);width:100%;">',
        '  <div style="background:linear-gradient(135deg,#312e81,#4338ca);color:#fff;padding:14px 12px;">',
        '    <div style="font-size:11px;font-weight:700;opacity:0.85;">📖 MATERI BELAJAR • ' + mapel.nama + '</div>',
        '    <div style="font-size:18px;font-weight:900;margin-top:2px;">' + bab.judul + '</div>',
        '  </div>',
        '  <div style="padding:10px;">',
        (bab.bagian && bab.bagian.length ? '<button type="button" id="btn-semua-baca" onclick="toggleSemuaBaca()" style="width:100%;margin-bottom:10px;padding:9px;border:1.5px solid #c7d2fe;border-radius:12px;background:#eef2ff;color:#312e81;font-weight:800;font-size:13px;">⬇️ Buka Semua</button>' : ''),
        accordionHtml,
        '    <button type="button" onclick="kembaliKeDaftarBab()" style="width:100%;margin-top:6px;padding:14px;border:none;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-weight:900;font-size:15px;cursor:pointer;">✅ SELESAI MEMBACA</button>',
        '  </div>',
        '</div>'
      ].join('');
    } else {
      renderEditorBab(hub, bab);
    }
  }
  function renderEditorBab(hub, bab) {
    bab.gambar = bab.gambar || {};
    bab.bagian = bab.bagian || [];

    let daftarGambarHtml = Object.keys(bab.gambar).map(function (k) {
      return [
        '<div style="position:relative;border:1px solid #cbd5e1;border-radius:10px;padding:4px;background:#f8fafc;text-align:center;">',
        '  <img src="' + bab.gambar[k] + '" style="width:64px;height:64px;object-fit:cover;border-radius:6px;display:block;">',
        '  <div style="font-size:11px;font-weight:800;color:#312e81;margin-top:2px;">@' + k + '</div>',
        '  <button type="button" onclick="hapusGambarBab(\'' + k + '\')" style="position:absolute;top:-6px;right:-6px;background:#ef4444;color:#fff;border:none;border-radius:50%;width:20px;height:20px;font-size:11px;cursor:pointer;">×</button>',
        '</div>'
      ].join('');
    }).join('');

    let editorBagianHtml = bab.bagian.map(function (bag, i) {
      const kB = 'bag-' + i;
      const bukaB = edTerbuka.has(kB);
      let subEdHtml = (bag.sub || []).map(function (s, j) {
        const kS = 'sub-' + i + '-' + j;
        const bukaS = edTerbuka.has(kS);
        const ssEd = (s.sub || []).map(function (ss, k) {
          const kk = 'ss-' + i + '-' + j + '-' + k;
          const bukaK = edTerbuka.has(kk);
          return [
            '<div style="background:#ecfeff;border-left:4px solid #0d9488;border-radius:8px;margin-top:6px;overflow:hidden;">',
            '  <div style="display:flex;align-items:center;gap:6px;padding:7px 9px;">',
            '    <div onclick="toggleEdBagian(\'' + kk + '\')" style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;cursor:pointer;">',
            '      <span id="ed-arr-' + kk + '" style="color:#0d9488;font-size:11px;">' + (bukaK ? '▼' : '▶') + '</span>',
            '      <span id="ed-jdl-' + kk + '" style="font-size:12px;font-weight:800;color:#115e59;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(ss.judul || 'Sub-Sub ' + (k + 1)) + '</span>',
            '    </div>',
            '    <button type="button" onclick="hapusSubSubBab(' + i + ',' + j + ',' + k + ')" style="background:#fee2e2;color:#dc2626;border:none;border-radius:6px;padding:3px 8px;font-size:11px;font-weight:700;">Hapus</button>',
            '  </div>',
            '  <div id="ed-' + kk + '" data-edbody="1" style="display:' + (bukaK ? 'block' : 'none') + ';padding:0 9px 9px;">',
            '    <input class="ed-input" style="margin-bottom:6px;font-weight:700;" value="' + gqEsc(ss.judul) + '" oninput="updateSubSubBab(' + i + ',' + j + ',' + k + ',\'judul\',this.value);setJudulEd(\'' + kk + '\',this.value,\'Sub-Sub ' + (k + 1) + '\')" placeholder="Judul sub-sub (mis: Contoh)">',
            '    <textarea class="ed-input" rows="3" oninput="updateSubSubBab(' + i + ',' + j + ',' + k + ',\'isi\',this.value)" placeholder="Isi materi kecil / contoh... (tulis @nama_gambar)">' + gqEsc(ss.isi) + '</textarea>',
            '  </div>',
            '</div>'
          ].join('');
        }).join('');
        return [
          '<div style="background:#f1f5f9;border-left:4px solid #4f46e5;border-radius:10px;margin-top:8px;overflow:hidden;">',
          '  <div style="display:flex;align-items:center;gap:6px;padding:8px 10px;">',
          '    <div onclick="toggleEdBagian(\'' + kS + '\')" style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;cursor:pointer;">',
          '      <span id="ed-arr-' + kS + '" style="color:#4f46e5;font-size:12px;">' + (bukaS ? '▼' : '▶') + '</span>',
          '      <span id="ed-jdl-' + kS + '" style="font-size:12.5px;font-weight:800;color:#312e81;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(s.judul || 'Sub-Poin ' + (j + 1)) + '</span>',
          '    </div>',
          '    <button type="button" onclick="hapusSubBagianBab(' + i + ',' + j + ')" style="background:#fee2e2;color:#dc2626;border:none;border-radius:6px;padding:4px 9px;font-size:11px;font-weight:700;">Hapus</button>',
          '  </div>',
          '  <div id="ed-' + kS + '" data-edbody="1" style="display:' + (bukaS ? 'block' : 'none') + ';padding:0 10px 10px;">',
          '    <input class="ed-input" style="margin-bottom:6px;font-weight:700;" value="' + gqEsc(s.judul) + '" oninput="updateSubBab(' + i + ',' + j + ',\'judul\',this.value);setJudulEd(\'' + kS + '\',this.value,\'Sub-Poin ' + (j + 1) + '\')" placeholder="Judul sub-poin">',
          '    <textarea class="ed-input" rows="3" oninput="updateSubBab(' + i + ',' + j + ',\'isi\',this.value)" placeholder="Isi materi... (tulis @nama_gambar)">' + gqEsc(s.isi) + '</textarea>',
          ssEd,
          '    <button type="button" onclick="tambahSubSubBab(' + i + ',' + j + ')" style="margin-top:8px;background:#ccfbf1;color:#115e59;border:none;border-radius:10px;padding:7px 11px;font-size:12px;font-weight:800;cursor:pointer;">➕ Tambah Sub-Sub (contoh / materi kecil)</button>',
          '  </div>',
          '</div>'
        ].join('');
      }).join('');

      return [
        '<div class="gq-panel" style="color:#1e1b4b;border:1.5px solid #c7d2fe;padding:0;overflow:hidden;">',
        '  <div style="display:flex;align-items:center;gap:8px;padding:12px;background:#eef2ff;">',
        '    <div onclick="toggleEdBagian(\'' + kB + '\')" style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;cursor:pointer;">',
        '      <span id="ed-arr-' + kB + '" style="color:#312e81;font-size:13px;">' + (bukaB ? '▼' : '▶') + '</span>',
        '      <span id="ed-jdl-' + kB + '" style="font-weight:900;font-size:14px;color:#312e81;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(bag.judul || 'Bagian ' + (i + 1)) + '</span>',
        '      <span style="font-size:11px;color:#64748b;white-space:nowrap;">' + (bag.sub || []).length + ' sub</span>',
        '    </div>',
        '    <button type="button" onclick="hapusBagianBab(' + i + ')" style="background:#fee2e2;color:#dc2626;border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;">🗑️</button>',
        '  </div>',
        '  <div id="ed-' + kB + '" data-edbody="1" style="display:' + (bukaB ? 'block' : 'none') + ';padding:12px;">',
        '    <input class="ed-input" style="margin-bottom:6px;font-weight:800;" value="' + gqEsc(bag.judul) + '" oninput="updateBagianBab(' + i + ',\'judul\',this.value);setJudulEd(\'' + kB + '\',this.value,\'Bagian ' + (i + 1) + '\')" placeholder="Judul Bagian">',
        '    <textarea class="ed-input" rows="3" oninput="updateBagianBab(' + i + ',\'isi\',this.value)" placeholder="Penjelasan pembuka... (ketik @nama)">' + gqEsc(bag.isi) + '</textarea>',
        subEdHtml,
        '    <button type="button" onclick="tambahSubBagianBab(' + i + ')" style="margin-top:8px;background:#e0e7ff;color:#3730a3;border:none;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:800;cursor:pointer;">➕ Tambah Sub-Poin Lipatan</button>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');

    const mpEd = dataMateri.find((x) => x.id === aktifMapelId) || null;
    const klEd = mpEd ? dataKelas.find((x) => x.id === mpEd.kelasId) : null;
    hub.innerHTML = [
      jejakHtml(klEd, mpEd, bab, true),
      '<div style="background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:12px;padding:9px 11px;font-size:11.5px;margin-bottom:10px;">💾 Draft materi tersimpan otomatis di perangkat ini. Tekan <b>Selesai & Baca</b> untuk menerbitkan perubahan.</div>',
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">',
      '  <div style="color:#fff;font-weight:900;font-size:16px;">✏️ Edit: ' + bab.judul + '</div>',
      '  <button type="button" onclick="selesaiEditBab()" style="background:#10b981;color:#fff;border:none;padding:8px 16px;border-radius:12px;font-size:13px;font-weight:800;cursor:pointer;">✅ Selesai & Baca</button>',
      '</div>',
      '<div class="gq-panel" style="color:#1e1b4b;">',
      '  <div class="gq-label">🖼️ Gambar Materi (Panggil pakai @nama)</div>',
      '  <div style="display:flex;gap:8px;margin-bottom:8px;">',
      '    <input id="mat-img-name" class="ed-input" type="text" placeholder="Nama gambar (mis: gunung)" style="flex:1;">',
      '    <label style="background:#0d9488;color:#fff;padding:10px 12px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;">',
      '      📷 Foto <input type="file" accept="image/*" style="display:none;" onchange="tambahGambarKeBab(this)">',
      '    </label>',
      '  </div>',
      '  <button type="button" onclick="ambilGambarBankKeBab()" style="width:100%;min-height:44px;margin-bottom:10px;border:none;border-radius:12px;background:#fce7f3;color:#9d174d;font-weight:800;font-size:13px;">🖼️ Ambil dari Bank Gambar</button>',
      '  <div style="display:flex;flex-wrap:wrap;gap:10px;">' + daftarGambarHtml + '</div>',
      '</div>',
            '<div class="gq-panel" style="color:#1e1b4b;border:1.5px solid #a7f3d0;background:#ecfdf5;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;">',
      '    <span style="font-size:12px;font-weight:800;color:#065f46;">Tempel Materi dari AI (A. / 1.):</span>',
      '    <button type="button" onclick="salinPromptAiMateri()" style="background:#312e81;color:#fff;border:none;border-radius:10px;padding:6px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button>',
      '  </div>',
      '  <textarea id="mat-ai-paste" class="ed-input" rows="4" placeholder="Tempel teks materi dari AI di sini (format A. Judul, 1. Sub-judul)..."></textarea>',
      '  <button type="button" onclick="pisahkanOtomatisMateri()" style="width:100%;margin-top:8px;padding:11px;border:none;border-radius:12px;background:#10b981;color:#fff;font-size:13px;font-weight:900;cursor:pointer;">⚡ Pisahkan Otomatis</button>',
      '</div>',

      (bab.bagian.length ? '<button type="button" id="btn-semua-ed" onclick="toggleSemuaEd()" style="width:100%;margin-bottom:10px;padding:10px;border:none;border-radius:12px;background:rgba(255,255,255,0.18);color:#fff;font-weight:800;font-size:13px;">⬇️ Buka Semua</button>' : ''),
      editorBagianHtml,
      '<button type="button" class="gq-btn gq-btn-main" style="background:linear-gradient(135deg,#0d9488,#0f766e);" onclick="tambahBagianBab()">➕ TAMBAH BAGIAN UTAMA BARU</button>'
    ].join('');
  }
    window.toggleEdBagian = function (key) {
    const el = document.getElementById('ed-' + key);
    const ar = document.getElementById('ed-arr-' + key);
    if (!el) return;
    const buka = el.style.display === 'none';
    el.style.display = buka ? 'block' : 'none';
    if (ar) ar.textContent = buka ? '▼' : '▶';
    if (buka) edTerbuka.add(key); else edTerbuka.delete(key);
  };

  window.toggleSemuaEd = function () {
    const bodies = document.querySelectorAll('[data-edbody]');
    let adaTutup = false;
    bodies.forEach(function (b) { if (b.style.display === 'none') adaTutup = true; });
    bodies.forEach(function (b) {
      const key = b.id.slice(3);
      b.style.display = adaTutup ? 'block' : 'none';
      const ar = document.getElementById('ed-arr-' + key);
      if (ar) ar.textContent = adaTutup ? '▼' : '▶';
      if (adaTutup) edTerbuka.add(key); else edTerbuka.delete(key);
    });
    const tb = document.getElementById('btn-semua-ed');
    if (tb) tb.textContent = adaTutup ? '⬆️ Tutup Semua' : '⬇️ Buka Semua';
  };

  window.setJudulEd = function (key, v, cadangan) {
    const e = document.getElementById('ed-jdl-' + key);
    if (e) e.textContent = v || cadangan;
  };

  window.toggleSemuaBaca = function () {
    const bodies = document.querySelectorAll('[data-bacabody]');
    let adaTutup = false;
    bodies.forEach(function (b) { if (b.style.display === 'none') adaTutup = true; });
    bodies.forEach(function (b) {
      b.style.display = adaTutup ? 'block' : 'none';
      const ar = document.getElementById('arrow-' + b.id);
      if (ar) ar.textContent = adaTutup ? '▼' : '▶';
    });
    const tb = document.getElementById('btn-semua-baca');
    if (tb) tb.textContent = adaTutup ? '⬆️ Tutup Semua' : '⬇️ Buka Semua';
  };

    window.toggleLipatan = function (idK, idP) {
    const el = document.getElementById(idK);
    const ar = document.getElementById(idP);
    if (!el) return;
    const buka = el.style.display === 'none';
    el.style.display = buka ? 'block' : 'none';
    if (ar) ar.textContent = buka ? '▼' : '▶';
  };

    function tanyaTeksKustom(ikon, judul, subjudul, nilaiAwal, tombolOk, callback) {
    const lama = document.getElementById('gq-pin-modal');
    if (lama) lama.remove();

    const ov = document.createElement('div');
    ov.id = 'gq-pin-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML = [
      '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:350px;border-radius:22px;padding:20px;box-shadow:0 20px 40px rgba(0,0,0,0.35);text-align:center;">',
      '  <div style="font-size:34px;margin-bottom:6px;">' + ikon + '</div>',
      '  <div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:4px;">' + judul + '</div>',
      '  <div style="font-size:12.5px;color:#64748b;margin-bottom:14px;">' + subjudul + '</div>',
      '  <input id="gq-txt-inp" type="text" placeholder="Ketik di sini..." style="width:100%;box-sizing:border-box;padding:12px 14px;border:2px solid #c7d2fe;border-radius:14px;font-size:15px;font-weight:700;color:#1e1b4b;outline:none;margin-bottom:14px;">',
      '  <div style="display:flex;gap:8px;">',
      '    <button type="button" id="gq-txt-batal" style="flex:1;padding:11px;border:none;border-radius:12px;background:#f1f5f9;color:#475569;font-weight:800;font-size:13px;cursor:pointer;">Batal</button>',
      '    <button type="button" id="gq-txt-ok" style="flex:1;padding:11px;border:none;border-radius:12px;background:linear-gradient(135deg,#0d9488,#0f766e);color:#fff;font-weight:800;font-size:13px;cursor:pointer;">' + tombolOk + '</button>',
      '  </div>',
      '</div>'
    ].join('');

    document.body.appendChild(ov);
    const inp = document.getElementById('gq-txt-inp');
    inp.value = nilaiAwal || '';

    document.getElementById('gq-txt-batal').onclick = function () { ov.remove(); };
    document.getElementById('gq-txt-ok').onclick = function () {
      const val = (inp.value || '').trim();
      ov.remove();
      if (val) callback(val);
    };
  }

  function tanyaKonfirmasiKustom(ikon, judul, subjudul, tombolOk, callback) {
    gqKonfirmasi(ikon, judul, subjudul, tombolOk, callback);
  }

  function hapusMateriAman(judul, pesan, sukses, aksi) {
    const snap = JSON.stringify(dataMateri);
    gqHapusAman({
      judul: judul, pesan: pesan, sukses: sukses,
      aksi: function () { aksi(); simpanDataMateri(); renderRuangMateri(); },
      pulihkan: function () { dataMateri = JSON.parse(snap); simpanDataMateri(); renderRuangMateri(); }
    });
  }

  window.tambahMapelBaru = function () {
    tanyaTeksKustom('📘', 'Buat Mapel Baru', 'Masukkan nama mata pelajaran (misal: IPAS Kelas 5)', '', 'Simpan', function (nama) {
      dataMateri.push({ id: 'mpl_' + Date.now(), nama: nama, kelasId: aktifKelasId, bab: [] });
      simpanDataMateri();
      renderRuangMateri();
    });
  };

  window.ubahNamaMapel = function (id) {
    const m = dataMateri.find((x) => x.id === id);
    if (!m) return;
    jalankanDenganPin(m, 'mengubah nama mapel', function () {
      tanyaTeksKustom('✏️', 'Ubah Nama Mapel', 'Perbarui nama mata pelajaran di bawah ini:', m.nama, 'Simpan', function (baru) {
        m.nama = baru;
        simpanDataMateri();
        renderRuangMateri();
      });
    });
  };
  window.hapusMapel = function (id) {
    const m = dataMateri.find((x) => x.id === id);
    if (!m) return;
    tanpaPinHapus(m, 'menghapus mapel ini', function () {
      hapusMateriAman('Hapus Mapel?', 'Mapel <b>' + gqEsc(m.nama) + '</b> beserta seluruh babnya akan dihapus.', 'Mapel dihapus.', function () {
        dataMateri = dataMateri.filter((x) => x.id !== id);
      });
    });
  };

  window.bukaKelas = function (id) {
    if (modeEditBab) keluarEditKeDraft();
    aktifKelasId = id;
    aktifMapelId = null;
    aktifBabId = null;
    modeEditBab = false;
    renderRuangMateri();
  };

  window.kembaliKeDaftarKelas = function () {
    if (modeEditBab) keluarEditKeDraft();
    aktifKelasId = null;
    aktifMapelId = null;
    aktifBabId = null;
    modeEditBab = false;
    renderRuangMateri();
  };

  window.jejakKeKelas = function (id) {
    edTerbuka.clear();
    if (modeEditBab) keluarEditKeDraft();
    window.bukaKelas(id);
  };

  window.jejakKeMapel = function (id) {
    edTerbuka.clear();
    if (modeEditBab) keluarEditKeDraft();
    modeEditBab = false;
    aktifBabId = null;
    aktifMapelId = id;
    renderRuangMateri();
  };

  window.tambahKelasBaru = function () {
    tanyaTeksKustom('🏫', 'Buat Kelas Baru', 'Masukkan nama kelas (misal: Kelas 4)', '', 'Simpan', function (nama) {
      const n = nama.trim();
      if (dataKelas.some((k) => k.nama.toLowerCase() === n.toLowerCase())) {
        alert('Kelas "' + n + '" sudah ada.');
        return;
      }
      dataKelas.push({ id: 'kls_' + Date.now(), nama: n });
      simpanDataKelas();
      renderRuangMateri();
    });
  };

  window.ubahNamaKelas = function (id) {
    const k = dataKelas.find((x) => x.id === id);
    if (!k) return;
    tanyaTeksKustom('✏️', 'Ubah Nama Kelas', 'Perbarui nama kelas di bawah ini:', k.nama, 'Simpan', function (baru) {
      const n = baru.trim();
      if (dataKelas.some((x) => x.id !== id && x.nama.toLowerCase() === n.toLowerCase())) {
        alert('Kelas "' + n + '" sudah ada.');
        return;
      }
      k.nama = n;
      simpanDataKelas();
      renderRuangMateri();
    });
  };

  window.hapusKelas = function (id) {
    const k = dataKelas.find((x) => x.id === id);
    if (!k) return;
    const mp = dataMateri.filter((x) => x.kelasId === id);
    const jmlBab = mp.reduce((a, x) => a + (x.bab ? x.bab.length : 0), 0);
    const terkunci = mp.filter((x) => x.pin);
    const mulai = function () {
      const snapM = JSON.stringify(dataMateri);
      const snapK = JSON.stringify(dataKelas);
      gqHapusAman({
        judul: 'Hapus Kelas?',
        pesan: 'Kelas <b>' + gqEsc(k.nama) + '</b> beserta ' + mp.length + ' mapel dan ' + jmlBab + ' bab di dalamnya akan dihapus.',
        sukses: 'Kelas dihapus.',
        aksi: function () {
          dataMateri = dataMateri.filter((x) => x.kelasId !== id);
          dataKelas = dataKelas.filter((x) => x.id !== id);
          simpanDataMateri();
          simpanDataKelas();
          renderRuangMateri();
        },
        pulihkan: function () {
          dataMateri = JSON.parse(snapM);
          dataKelas = JSON.parse(snapK);
          simpanDataMateri();
          simpanDataKelas();
          renderRuangMateri();
        }
      });
    };
    (function lanjut(i) {
      if (i >= terkunci.length) return mulai();
      tanpaPinHapus(terkunci[i], 'menghapus kelas yang berisi mapel terkunci', function () { lanjut(i + 1); });
    })(0);
  };

  window.pindahKelasMapel = function (id) {
    const mp = dataMateri.find((x) => x.id === id);
    if (!mp) return;
    const lama = document.getElementById('gq-pilih-kelas');
    if (lama) lama.remove();
    const lain = dataKelas.filter((k) => k.id !== mp.kelasId);
    const ov = document.createElement('div');
    ov.id = 'gq-pilih-kelas';
    ov.className = 'gq-tampil-selalu';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.82);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML =
      '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:350px;border-radius:22px;padding:18px;max-height:80vh;overflow-y:auto;">' +
      '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:4px;text-align:center;">📦 Pindah Kelas</div>' +
      '<div style="font-size:12.5px;color:#64748b;margin-bottom:12px;text-align:center;">Pindahkan mapel <b>' + gqEsc(mp.nama) + '</b> ke kelas:</div>' +
      (lain.length
        ? lain.map(function (k) { return '<button type="button" data-id="' + k.id + '" style="display:block;width:100%;padding:12px;margin-bottom:8px;border:none;border-radius:12px;background:#eef2ff;color:#312e81;font-weight:800;font-size:14px;text-align:left;">🏫 ' + gqEsc(k.nama) + '</button>'; }).join('')
        : '<div style="text-align:center;color:#64748b;font-size:13px;margin-bottom:10px;">Belum ada kelas lain. Buat kelas baru dulu di daftar kelas.</div>') +
      '<button type="button" data-k="batal" style="width:100%;padding:11px;border:none;border-radius:12px;background:#f1f5f9;color:#475569;font-weight:800;font-size:13px;">Batal</button>' +
      '</div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-k=batal]').onclick = function () { ov.remove(); };
    ov.querySelectorAll('[data-id]').forEach(function (btn) {
      btn.onclick = function () {
        const asal = mp.kelasId;
        const tujuan = dataKelas.find((k) => k.id === btn.getAttribute('data-id'));
        mp.kelasId = tujuan.id;
        simpanDataMateri();
        ov.remove();
        renderRuangMateri();
        gqToastUndo('Mapel dipindah ke ' + gqEsc(tujuan.nama) + '.', function () {
          mp.kelasId = asal;
          simpanDataMateri();
          renderRuangMateri();
        });
      };
    });
  };

  window.bukaMapel = function (id) {
    aktifMapelId = id;
    aktifBabId = null;
    renderRuangMateri();
  };

  window.kembaliKeDaftarMapel = function () {
    aktifMapelId = null;
    aktifBabId = null;
    renderRuangMateri();
  };

  window.tambahBabBaru = function () {
    const m = dataMateri.find((x) => x.id === aktifMapelId);
    if (!m) return;
    jalankanDenganPin(m, 'menambah bab di mapel terkunci', function () {
      tanyaTeksKustom('📑', 'Tambah Bab Baru', 'Masukkan judul bab (misal: Bab 1 - Ekosistem)', '', 'Simpan', function (judul) {
        const babBaru = {
          id: 'bab_' + Date.now(),
          judul: judul.trim(),
          gambar: {},
          bagian: [{ judul: 'A. Pendahuluan', isi: '', sub: [] }]
        };
        m.bab.push(babBaru);
        simpanDataMateri();
        aktifBabId = babBaru.id;
        modeEditBab = true;
        renderRuangMateri();
      });
    });
  };

  window.ubahNamaBab = function (id) {
    const m = dataMateri.find((x) => x.id === aktifMapelId);
    const b = m ? m.bab.find((x) => x.id === id) : null;
    if (!m || !b) return;
    jalankanDenganPin(m, 'mengubah nama bab di mapel ini', function () {
      jalankanDenganPin(b, 'mengubah nama bab ini', function () {
        tanyaTeksKustom('✏️', 'Ubah Nama Bab', 'Perbarui judul bab di bawah ini:', b.judul, 'Simpan', function (baru) {
          b.judul = baru;
          simpanDataMateri();
          renderRuangMateri();
        });
      });
    });
  };

  window.hapusBab = function (id) {
    const m = dataMateri.find((x) => x.id === aktifMapelId);
    const b = m ? m.bab.find((x) => x.id === id) : null;
    if (!m || !b) return;
    tanpaPinHapus(m, 'menghapus bab di mapel ini', function () {
      tanpaPinHapus(b, 'menghapus bab ini', function () {
        hapusMateriAman('Hapus Bab?', 'Bab <b>' + gqEsc(b.judul) + '</b> beserta isinya akan dihapus.', 'Bab dihapus.', function () {
          m.bab = m.bab.filter((x) => x.id !== id);
        });
      });
    });
  };

  window.bukaBab = function (id, ed) {
    const m = dataMateri.find((x) => x.id === aktifMapelId);
    const b = m ? m.bab.find((x) => x.id === id) : null;
    if (!m || !b) return;
    const lanjutBuka = function () {
      edTerbuka.clear();
      aktifBabId = id;
      if (ed) pulihkanDraftMateri(aktifMapelId, id);
      modeEditBab = !!ed;
      try {
        localStorage.setItem(STORAGE_LAST_READ, JSON.stringify({ mapelId: aktifMapelId, babId: id }));
      } catch (e) {}
      renderRuangMateri();
    };
    if (ed) {
      jalankanDenganPin(m, 'mengedit isi mapel ini', function () {
        jalankanDenganPin(b, 'mengedit isi bab ini', lanjutBuka);
      });
    } else {
      lanjutBuka();
    }
  };

  window.kembaliKeDaftarBab = function () {
    kembaliKuis = null;
    if (modeEditBab) keluarEditKeDraft();
    aktifBabId = null;
    modeEditBab = false;
    renderRuangMateri();
  };

  window.selesaiEditBab = function () {
    modeEditBab = false;
    simpanDataMateri();
    try { localStorage.removeItem(STORAGE_MATERI_DRAFT); } catch (e) {}
    renderRuangMateri();
  };

  function getBabAktif() {
    const m = dataMateri.find((x) => x.id === aktifMapelId);
    return m ? m.bab.find((b) => b.id === aktifBabId) : null;
  }

window.salinPromptAiMateri = function () {
  const teksPrompt = [
    'Buatkan rangkuman materi pelajaran untuk siswa SD tentang topik: [TULIS TOPIK DI SINI].',
    'Gunakan format ketat berikut tanpa simbol bintang atau pagar markdown:',
    'A. Judul Bagian Utama',
    'Penjelasan ringkas bagian utama.',
    '1. Judul Sub-Bagian',
    'Penjelasan detail sub-bagian dengan bahasa yang mudah dipahami siswa.',
    'a. Judul Sub-Sub (contoh atau materi kecil, opsional)',
    'Penjelasan singkat sub-sub.',
    '2. Judul Sub-Bagian Berikutnya',
    'Penjelasan detail sub-bagian.'
  ].join('\n');

  if (window.PromptAI) return PromptAI.buka('materi_hub', 'Ringkasan Materi (Ruang Materi)', teksPrompt);
  if (salinTeksHP(teksPrompt)) {
    alert('✅ Prompt AI berhasil disalin! Tempel di ChatGPT/Gemini, lalu salin hasilnya ke kotak ini.');
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(teksPrompt).then(function () {
      alert('✅ Prompt AI berhasil disalin! Tempel di ChatGPT/Gemini, lalu salin hasilnya ke kotak ini.');
    });
  } else {
    prompt('Salin teks prompt AI di bawah ini:', teksPrompt);
  }
};

window.pisahkanOtomatisMateri = function () {
  const box = document.getElementById('mat-ai-paste');
  const raw = (box ? box.value : '').trim();
  if (!raw) {
    alert('Tempel dulu teks materi dari AI ke dalam kotak!');
    return;
  }
  const bab = getBabAktif();
  if (!bab) return;

  const baris = raw.split(/\r?\n/);
  const hasil = [];
  let bagAktif = null;
  let subAktif = null;
  let subSubAktif = null;

  baris.forEach(function (line) {
    const t = line.trim();
    if (!t) return;
    if (/^[A-Z]\.\s+/.test(t)) {
      bagAktif = { judul: t, isi: '', sub: [] };
      hasil.push(bagAktif);
      subAktif = null;
      subSubAktif = null;
    } else if (/^[a-z]\.\s+/.test(t) && subAktif) {
      subSubAktif = { judul: t, isi: '' };
      subAktif.sub = subAktif.sub || [];
      subAktif.sub.push(subSubAktif);
    } else if (/^\d+\.\s+/.test(t)) {
      if (!bagAktif) {
        bagAktif = { judul: 'A. Ringkasan Materi', isi: '', sub: [] };
        hasil.push(bagAktif);
      }
      subAktif = { judul: t, isi: '' };
      subSubAktif = null;
      bagAktif.sub.push(subAktif);
    } else {
      if (!bagAktif) {
        bagAktif = { judul: 'A. Ringkasan Materi', isi: '', sub: [] };
        hasil.push(bagAktif);
      }
      if (subSubAktif) {
        subSubAktif.isi += (subSubAktif.isi ? '\n' : '') + t;
      } else if (subAktif) {
        subAktif.isi += (subAktif.isi ? '\n' : '') + t;
      } else {
        bagAktif.isi += (bagAktif.isi ? '\n' : '') + t;
      }
    }
  });

  if (hasil.length === 0) {
    alert('Format teks belum terbaca. Pastikan ada awalan A. atau 1.');
    return;
  }

  bab.bagian = (bab.bagian || []).concat(hasil);
  simpanDataMateri();
  renderRuangMateri();
  alert('⚡ Berhasil memisahkan ' + hasil.length + ' bagian materi!');
};

  window.tambahBagianBab = function () {
    const b = getBabAktif();
    if (!b) return;
    b.bagian.push({ judul: 'Bagian Baru', isi: '', sub: [] });
    edTerbuka.add('bag-' + (b.bagian.length - 1));
    simpanDataMateri();
    renderRuangMateri();
  };

  window.hapusBagianBab = function (i) {
    const b = getBabAktif();
    if (!b) return;
    if (!b.bagian[i]) return;
    hapusMateriAman('Hapus Bagian?', 'Bagian <b>' + gqEsc(b.bagian[i].judul) + '</b> beserta isinya akan dihapus.', 'Bagian dihapus.', function () {
      b.bagian.splice(i, 1);
    });
  };

  window.updateBagianBab = function (i, f, v) {
    const b = getBabAktif();
    if (b && b.bagian[i]) {
      b.bagian[i][f] = v;
      simpanDataMateri();
    }
  };

  window.tambahSubBagianBab = function (i) {
    const b = getBabAktif();
    if (!b || !b.bagian[i]) return;
    b.bagian[i].sub = b.bagian[i].sub || [];
    b.bagian[i].sub.push({ judul: 'Sub-Poin Baru', isi: '' });
    edTerbuka.add('bag-' + i);
    edTerbuka.add('sub-' + i + '-' + (b.bagian[i].sub.length - 1));
    simpanDataMateri();
    renderRuangMateri();
  };

  window.hapusSubBagianBab = function (i, j) {
    const b = getBabAktif();
    if (!b || !b.bagian[i]) return;
    const sb = b.bagian[i].sub[j];
    if (!sb) return;
    hapusMateriAman('Hapus Sub-Judul?', 'Sub-judul <b>' + gqEsc(sb.judul) + '</b> akan dihapus.', 'Sub-judul dihapus.', function () {
      b.bagian[i].sub.splice(j, 1);
    });
  };

  window.tambahSubSubBab = function (i, j) {
    const b = getBabAktif();
    if (!b || !b.bagian[i] || !b.bagian[i].sub[j]) return;
    const s = b.bagian[i].sub[j];
    s.sub = s.sub || [];
    s.sub.push({ judul: 'Sub-Sub Baru', isi: '' });
    edTerbuka.add('bag-' + i);
    edTerbuka.add('sub-' + i + '-' + j);
    edTerbuka.add('ss-' + i + '-' + j + '-' + (s.sub.length - 1));
    simpanDataMateri();
    renderRuangMateri();
  };

  window.hapusSubSubBab = function (i, j, k) {
    const b = getBabAktif();
    const s = b && b.bagian[i] && b.bagian[i].sub[j];
    const ss = s && s.sub && s.sub[k];
    if (!ss) return;
    hapusMateriAman('Hapus Sub-Sub?', 'Sub-sub <b>' + gqEsc(ss.judul) + '</b> akan dihapus.', 'Sub-sub dihapus.', function () {
      s.sub.splice(k, 1);
    });
  };

  window.updateSubSubBab = function (i, j, k, f, v) {
    const b = getBabAktif();
    const s = b && b.bagian[i] && b.bagian[i].sub[j];
    if (s && s.sub && s.sub[k]) {
      s.sub[k][f] = v;
      simpanDataMateri();
    }
  };

  window.updateSubBab = function (i, j, f, v) {
    const b = getBabAktif();
    if (b && b.bagian[i] && b.bagian[i].sub[j]) {
      b.bagian[i].sub[j][f] = v;
      simpanDataMateri();
    }
  };

  window.ambilGambarBankKeBab = function () {
    const bab = getBabAktif();
    if (!bab || !window.Bank) return;
    window.Bank.pilihGambar(function (g) {
      bab.gambar = bab.gambar || {};
      bab.gambar[g.nama] = g.data;
      simpanDataMateri();
      renderRuangMateri();
    });
  };

  window.tambahGambarKeBab = function (input) {
    const nama = (document.getElementById('mat-img-name').value || '')
      .trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!nama) {
      alert('Tulis dulu nama gambarnya (tanpa spasi) sebelum pilih foto!');
      input.value = '';
      return;
    }
        if (!input.files || !input.files[0]) return;
    const bab = getBabAktif();
    if (!bab) return;
    kompresGambar(input.files[0], function (base64) {
    
      bab.gambar = bab.gambar || {};
      bab.gambar[nama] = base64;
      if (window.Bank) window.Bank.simpanGambarOtomatis(nama, base64, 'Materi: ' + bab.judul);
      simpanDataMateri();
      renderRuangMateri();
    });
  };

  window.hapusGambarBab = function (nama) {
    const bab = getBabAktif();
    if (bab && bab.gambar) {
      hapusMateriAman('Hapus Gambar?', 'Gambar <b>' + gqEsc(nama) + '</b> akan dihapus dari bab ini.', 'Gambar dihapus.', function () {
        delete bab.gambar[nama];
      });
    }
  };

  function bagikanPaketMateri(judulFile, payload) {
    const jsonStr = JSON.stringify(payload);
    const kodeTeks = 'MATERI-' + btoa(unescape(encodeURIComponent(jsonStr)));
    const pilihFile = confirm(
      'Cara membagikan "' + judulFile + '":\n\n' +
      '• OK = Unduh FILE (.materi)\n' +
      '• Batal = Salin KODE TEKS ke clipboard'
    );
    if (pilihFile) {
      if (simpanFileHP(judulFile.replace(/[^a-zA-Z0-9_-]/g, '_') + '.materi', jsonStr)) return;
      const url = URL.createObjectURL(new Blob([jsonStr], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = judulFile.replace(/[^a-zA-Z0-9_-]/g, '_') + '.materi';
      a.click();
      URL.revokeObjectURL(url);
    } else if (salinTeksHP(kodeTeks)) {
      alert('✅ Kode materi disalin! Tempel di chat WA.');
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(kodeTeks).then(function () {
        alert('✅ Kode materi disalin! Tempel di chat WA.');
      });
    } else {
      prompt('Salin kode materi di bawah ini:', kodeTeks);
    }
  }

  window.eksporMapel = function (id) {
    const m = dataMateri.find((x) => x.id === id);
    const kl = m ? dataKelas.find((k) => k.id === m.kelasId) : null;
    if (m) bagikanPaketMateri('Mapel_' + m.nama, { tipe: 'mapel', kelasNama: kl ? kl.nama : '', data: m });
  };

  window.eksporBab = function (mId, bId) {
    const m = dataMateri.find((x) => x.id === mId);
    const b = m ? m.bab.find((x) => x.id === bId) : null;
    if (b) bagikanPaketMateri('Bab_' + b.judul, {
      tipe: 'bab',
      kelasNama: (dataKelas.find((k) => k.id === m.kelasId) || {}).nama || '',
      namaMapel: m.nama,
      data: b,
      pinMapel: m.pin || ''
    });
  };

  window.toggleBoxImporMateri = function () {
    const box = document.getElementById('box-impor-materi');
    if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
  };

  function kelasTujuanImpor(payload) {
    let k = aktifKelasId ? dataKelas.find((x) => x.id === aktifKelasId) : null;
    if (!k) {
      const nama = (payload.kelasNama || 'Umum').trim() || 'Umum';
      k = dataKelas.find((x) => x.nama.toLowerCase() === nama.toLowerCase());
      if (!k) {
        k = { id: 'kls_' + Date.now(), nama: nama };
        dataKelas.push(k);
        simpanDataKelas();
      }
    }
    return k;
  }

  function simpanHasilImpor(payload) {
    if (!payload || !payload.data) throw new Error('Format salah');
    const kelas = kelasTujuanImpor(payload);
    if (payload.tipe === 'mapel') {
      const s = JSON.parse(JSON.stringify(payload.data));
      s.id = 'mpl_' + Date.now();
      s.kelasId = kelas.id;
      dataMateri.push(s);
    } else if (payload.tipe === 'bab') {
      const sb = JSON.parse(JSON.stringify(payload.data));
      sb.id = 'bab_' + Date.now();
      if (!sb.pin && payload.pinMapel) sb.pin = payload.pinMapel;
      let target = dataMateri.find((x) => x.kelasId === kelas.id && x.nama.toLowerCase() === (payload.namaMapel || '').toLowerCase());
      if (!target) {
        target = {
          id: 'mpl_' + Date.now(),
          nama: payload.namaMapel || 'Materi Impor',
          kelasId: kelas.id,
          bab: [],
          pin: payload.pinMapel || ''
        };
        dataMateri.push(target);
      }
      target.bab.push(sb);
    }
    simpanDataMateri();
    renderRuangMateri();
    alert('🎉 Materi berhasil diimpor!');
  }

  window.prosesImporKodeMateri = function () {
    try {
      let raw = (document.getElementById('input-kode-materi').value || '').trim();
      if (raw.startsWith('MATERI-')) raw = raw.slice(7);
      simpanHasilImpor(JSON.parse(decodeURIComponent(escape(atob(raw)))));
    } catch (e) {
      alert('❌ Kode materi tidak valid atau terpotong.');
    }
  };

    window.prosesImporFileMateri = function (input) {
    if (!input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        simpanHasilImpor(JSON.parse(e.target.result));
      } catch (err) {
        alert('❌ File materi rusak atau formatnya salah.');
      }
    };
    reader.readAsText(input.files[0]);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inisialisasiUI);
  } else {
    inisialisasiUI();
  }

  /* ===== TAUTAN MATERI <-> KUIS (per bagian/judul besar bab) ===== */
  var DEK_LATIHAN = 'Latihan Materi';
  var kembaliMateri = null; // asal saat kuis dimainkan/diedit dari materi
  var kembaliKuis = null;   // asal saat materi dibuka dari kuis
  function btnK(bg, fg, fn, t) { return '<button type="button" onclick="' + fn + '" style="flex:1;padding:9px 6px;border:none;border-radius:10px;background:' + bg + ';color:' + fg + ';font-weight:800;font-size:12.5px;cursor:pointer;">' + t + '</button>'; }
  function idxKuis(id) { return id ? daftarPaket.findIndex(function (p) { return p.id === id; }) : -1; }
  function simpanKuis() { tulisSimpanan('gq_paket_soal', daftarPaket); }
  function idPaket(p) { if (!p.id) p.id = 'pk_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return p.id; }
  function bagianAktif(i) { const b = getBabAktif(); return b && b.bagian ? b.bagian[i] : null; }
  function jejakMateri(i) { return { kelasId: aktifKelasId, mapelId: aktifMapelId, babId: aktifBabId, i: i }; }
  function tampilMateri() { sembunyikanSemuaLayar(); document.getElementById('gq-materi-hub').classList.add('gq-active'); renderRuangMateri(); }
  function bukaBagian(i) {
    const el = document.getElementById('bag-' + i);
    if (el && el.style.display === 'none') toggleLipatan('bag-' + i, 'arrow-bag-' + i);
    const pk = document.getElementById('kuis-bag-' + i);
    if (pk) pk.scrollIntoView({ block: 'center' });
  }
  function denganPinBab(aksi, fn) {
    const m = dataMateri.find(function (x) { return x.id === aktifMapelId; });
    jalankanDenganPin(m, aksi, function () { jalankanDenganPin(getBabAktif(), aksi, fn); });
  }
  function overlayKuis(html) {
    tutupOvKuis();
    const ov = document.createElement('div');
    ov.id = 'mk-ov';
    ov.className = 'gq-tampil-selalu';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.8);z-index:99998;overflow-y:auto;padding:5vh 14px;box-sizing:border-box;';
    ov.innerHTML = '<div style="background:#fff;color:#1e1b4b;max-width:420px;margin:0 auto;border-radius:20px;padding:16px;">' + html + '</div>';
    document.body.appendChild(ov);
    return ov;
  }
  function tutupOvKuis() { const o = document.getElementById('mk-ov'); if (o) o.remove(); }
  window.tutupOvKuis = tutupOvKuis;

  function panelKuisBagian(i, bag) {
    const p = daftarPaket[idxKuis(bag.kuisId)];
    return '<div id="kuis-bag-' + i + '" style="margin-top:12px;padding:10px;border-radius:12px;background:#ecfeff;border:1.5px dashed #0d9488;">' +
      '<div style="font-size:12.5px;font-weight:800;color:#134e4a;margin-bottom:8px;">🎯 ' + (p ? 'Latihan Kuis: ' + gqEsc(p.judul) + ' • ' + hitungGrupSoal(p) + ' soal' : 'Belum ada kuis latihan untuk bagian ini') + '</div>' +
      '<div style="display:flex;gap:6px;">' + (p
        ? btnK('#0d9488', '#fff', 'mainKuisBagian(' + i + ')', '▶ Kerjakan Kuis') + btnK('#f1f5f9', '#475569', 'kelolaKuisBagian(' + i + ')', '⚙️ Kelola')
        : btnK('#4f46e5', '#fff', 'buatKuisBagian(' + i + ')', '➕ Buat Kuis') + btnK('#e0e7ff', '#3730a3', 'hubungkanKuisBagian(' + i + ')', '🔗 Hubungkan')) +
      '</div></div>';
  }

  function tombolKembaliKuis(bab) {
    return kembaliKuis && kembaliKuis.babId === bab.id
      ? '<button type="button" class="top-nav-home" style="margin:0 0 8px 4px;" onclick="kembaliKeKuisTerakhir()">← Kembali ke Kuis</button>' : '';
  }

  // --- Materi -> Kuis (kembalinya tetap ke bagian materi yang sama) ---
  window.mainKuisBagian = function (i) {
    const bag = bagianAktif(i), x = bag ? idxKuis(bag.kuisId) : -1;
    if (x < 0) return;
    kembaliMateri = jejakMateri(i);
    sembunyikanSemuaLayar();
    pilihDanMain(x);
    window.scrollTo(0, 0);
  };

  function aturLabelKembali(dariMateri) {
    const a = document.querySelector('#gq-start .top-nav-home');
    if (a) a.textContent = dariMateri ? '← Kembali ke Materi' : '← Ganti Paket Soal';
    const b = document.querySelector('#gq-result button[onclick="bukaBeranda()"]');
    if (b) b.textContent = dariMateri ? '📖 KEMBALI KE MATERI' : '🏠 KEMBALI KE BERANDA';
  }

  const bukaBerandaAsli = window.bukaBeranda;
  window.bukaBeranda = function () {
    if (kembaliMateri) {
      const k = kembaliMateri;
      kembaliMateri = null;
      aturLabelKembali(false);
      aktifKelasId = k.kelasId; aktifMapelId = k.mapelId; aktifBabId = k.babId; modeEditBab = false;
      tampilMateri();
      bukaBagian(k.i);
      return;
    }
    /* sembunyikanSemuaLayar() mengunci #gq-home; buka lewat masukModeKuis agar tidak layar kosong */
    const kunci = document.getElementById('kunci-awal-home');
    if (kunci && kunci.textContent) { window.masukModeKuis(); return; }
    return bukaBerandaAsli.apply(this, arguments);
  };

  // --- Kuis -> Materi ---
  function cariBagianKuis(p) {
    if (!p || !p.id) return null;
    for (const m of dataMateri) for (const b of (m.bab || [])) {
      const i = (b.bagian || []).findIndex(function (g) { return g.kuisId === p.id; });
      if (i >= 0) return { m: m, b: b, i: i, g: b.bagian[i] };
    }
    return null;
  }

  function tautanStart(p) {
    let el = document.getElementById('gq-link-materi');
    const t = cariBagianKuis(p);
    if (!t) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'gq-link-materi';
      el.className = 'gq-panel';
      const h = document.querySelector('#gq-start .gq-hero');
      h.parentNode.insertBefore(el, h.nextSibling);
    }
    el.innerHTML = '<div class="gq-label">🔗 Materi Terkait</div>' +
      '<div style="font-size:13px;font-weight:700;margin-bottom:8px;">' + gqEsc(t.m.nama) + ' › ' + gqEsc(t.b.judul) + ' › ' + gqEsc(t.g.judul) + '</div>' +
      (kembaliMateri ? '' : '<button type="button" class="gq-btn gq-btn-sec" style="margin:0;" onclick="bukaMateriDariKuis(' + daftarPaket.indexOf(p) + ')">📖 Buka Materi</button>');
  }

  const pilihDanMainAsli = window.pilihDanMain;
  window.pilihDanMain = function (idx) {
    pilihDanMainAsli.apply(this, arguments);
    aturLabelKembali(!!kembaliMateri);
    tautanStart(daftarPaket[idx]);
  };

  window.bukaMateriDariKuis = function (x) {
    const p = daftarPaket[x], t = cariBagianKuis(p);
    if (!t) return;
    kembaliKuis = { paketId: p.id, babId: t.b.id };
    kembaliMateri = null;
    aktifKelasId = t.m.kelasId; aktifMapelId = t.m.id; aktifBabId = t.b.id; modeEditBab = false;
    tampilMateri();
    bukaBagian(t.i);
  };

  window.kembaliKeKuisTerakhir = function () {
    const k = kembaliKuis, x = k ? idxKuis(k.paketId) : -1;
    kembaliKuis = null;
    if (x >= 0) { dekUtamaAktif = (daftarPaket[x].mapel || 'Umum').trim(); jalurSubdekAktif = daftarPaket[x].subdek || ''; }
    masukModeKuis();
    if (x >= 0) pilihDanMain(x);
  };

  // tombol "📚 Bab" di kartu kuis (langsung dipasang saat daftar kuis dirender)
  function tautanKartuKuis() {
    document.querySelectorAll('#gq-home .beranda-actions').forEach(function (act) {
      const b = act.querySelector('button[onclick^="pilihDanMain("]');
      if (!b || act.querySelector('.btn-bab-tautan')) return;
      const x = parseInt(b.getAttribute('onclick').match(/\d+/)[0], 10);
      if (!cariBagianKuis(daftarPaket[x])) return;
      const n = document.createElement('button');
      n.type = 'button';
      n.className = 'btn-mini btn-bab-tautan';
      n.style.cssText = 'padding:8px;font-size:12px;background:#ccfbf1;color:#0f766e;border:1px solid #99f6e4;';
      n.textContent = '📚 Bab';
      n.onclick = function () { bukaMateriDariKuis(x); };
      act.insertBefore(n, b.nextSibling);
    });
  }
  const renderBerandaAsli = window.renderBeranda;
  window.renderBeranda = function () { const r = renderBerandaAsli.apply(this, arguments); tautanKartuKuis(); return r; };

  // --- Kelola / hubungkan ---
  window.kelolaKuisBagian = function (i) {
    denganPinBab('mengelola kuis bab ini', function () {
      overlayKuis('<div style="font-weight:900;font-size:16px;margin-bottom:10px;">⚙️ Kelola Kuis</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        btnK('#fef3c7', '#92400e', 'editKuisBagian(' + i + ')', '✏️ Edit Soal Kuis') +
        btnK('#e0e7ff', '#3730a3', 'pilihKuisModal(' + i + ')', '🔗 Ganti Kuis') +
        btnK('#fee2e2', '#dc2626', 'lepasKuisBagian(' + i + ')', '✂️ Lepas Tautan') +
        btnK('#f1f5f9', '#475569', 'tutupOvKuis()', 'Tutup') + '</div>');
    });
  };
  window.editKuisBagian = function (i) {
    const bag = bagianAktif(i), x = bag ? idxKuis(bag.kuisId) : -1;
    if (x < 0) return;
    tutupOvKuis();
    kembaliMateri = jejakMateri(i);
    bukaEditor(x);
  };
  window.lepasKuisBagian = function (i) {
    const bag = bagianAktif(i);
    if (!bag || !confirm('Lepas tautan kuis dari bagian ini? Kuisnya tetap ada di dek latihan.')) return;
    delete bag.kuisId;
    simpanDataMateri(); tutupOvKuis(); renderRuangMateri(); bukaBagian(i);
  };
  window.hubungkanKuisBagian = function (i) { denganPinBab('menghubungkan kuis ke bab ini', function () { pilihKuisModal(i); }); };
  window.pilihKuisModal = function (i) {
    const baris = daftarPaket.map(function (p, x) {
      return '<button type="button" data-t="' + gqEsc(((p.mapel || '') + ' ' + (p.subdek || '') + ' ' + p.judul).toLowerCase()) + '" onclick="tautkanKuisBagian(' + i + ',' + x + ')" style="display:block;width:100%;text-align:left;padding:10px;margin-top:6px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#1e1b4b;font-size:13px;font-weight:800;cursor:pointer;">📄 ' + gqEsc(p.judul) +
        '<div style="font-size:11px;font-weight:600;color:#64748b;">' + gqEsc((p.mapel || 'Umum') + (p.subdek ? ' › ' + p.subdek.replace(/\//g, ' › ') : '')) + '</div></button>';
    }).join('');
    overlayKuis('<div style="font-weight:900;font-size:16px;margin-bottom:8px;">🔗 Pilih Kuis</div>' +
      '<input id="mk-cari" placeholder="Cari kuis..." style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;">' +
      '<div id="mk-list">' + (baris || '<div style="padding:14px;color:#64748b;">Belum ada kuis.</div>') + '</div>' +
      '<div style="display:flex;margin-top:10px;">' + btnK('#f1f5f9', '#475569', 'tutupOvKuis()', 'Batal') + '</div>');
    document.getElementById('mk-cari').oninput = function () {
      const q = this.value.toLowerCase();
      document.querySelectorAll('#mk-list button').forEach(function (b) { b.style.display = b.dataset.t.indexOf(q) >= 0 ? 'block' : 'none'; });
    };
  };
  window.tautkanKuisBagian = function (i, x) {
    const bag = bagianAktif(i);
    if (!bag || !daftarPaket[x]) return;
    bag.kuisId = idPaket(daftarPaket[x]);
    simpanKuis(); simpanDataMateri(); tutupOvKuis(); renderRuangMateri(); bukaBagian(i);
  };

  // --- Buat kuis baru langsung di halaman materi ---
  function blokSoal() {
    const f = 'width:100%;box-sizing:border-box;padding:8px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:13px;margin-top:5px;';
    const inp = function (c, ph, ex) { return '<input class="' + c + '" placeholder="' + ph + '" style="' + f + (ex || '') + '">'; };
    return '<div class="mk-soal" style="border:1.5px solid #c7d2fe;border-radius:12px;padding:10px;margin-top:10px;background:#f8faff;">' +
      '<div style="display:flex;gap:6px;align-items:center;"><select class="mk-tipe" onchange="mkTipe(this)" style="padding:6px;border-radius:8px;border:1.5px solid #cbd5e1;font-size:12px;font-weight:700;"><option value="pg">Pilihan Ganda</option><option value="bs">Benar / Salah</option></select>' +
      '<button type="button" onclick="this.closest(\'.mk-soal\').remove()" style="margin-left:auto;border:none;background:#fee2e2;color:#dc2626;border-radius:8px;padding:6px 10px;font-weight:800;cursor:pointer;">🗑️</button></div>' +
      '<textarea class="mk-q" rows="2" placeholder="Tulis pertanyaan / pernyataan..." style="' + f + '"></textarea>' +
      '<div class="mk-pg">' + inp('mk-b', '✅ Jawaban benar', 'border-color:#16a34a;') + inp('mk-s', '❌ Pengecoh 1') + inp('mk-s', '❌ Pengecoh 2') + inp('mk-s', '❌ Pengecoh 3') + '</div>' +
      '<div class="mk-bs" style="display:none;"><select class="mk-kunci" style="' + f + '"><option value="B">Pernyataan ini BENAR</option><option value="S">Pernyataan ini SALAH</option></select></div></div>';
  }
  window.mkTipe = function (sel) {
    const k = sel.closest('.mk-soal');
    k.querySelector('.mk-pg').style.display = sel.value === 'pg' ? '' : 'none';
    k.querySelector('.mk-bs').style.display = sel.value === 'bs' ? '' : 'none';
  };
  window.mkTambahSoal = function () { document.getElementById('mk-soal-box').insertAdjacentHTML('beforeend', blokSoal()); };

  window.buatKuisBagian = function (i) {
    denganPinBab('membuat kuis di bab ini', function () {
      const bag = bagianAktif(i);
      if (!bag) return;
      overlayKuis('<div style="font-weight:900;font-size:16px;">➕ Kuis untuk: ' + gqEsc(bag.judul) + '</div>' +
        '<div style="font-size:12px;color:#64748b;margin:4px 0 8px;">Kuis otomatis tersimpan di dek <b>' + DEK_LATIHAN + '</b> dan tertaut ke bagian ini.</div>' +
        '<input id="mk-judul" placeholder="Judul kuis (boleh dikosongkan)" style="width:100%;box-sizing:border-box;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;">' +
        '<div id="mk-soal-box">' + blokSoal() + '</div>' +
        '<div style="display:flex;margin-top:10px;">' + btnK('#e0e7ff', '#3730a3', 'mkTambahSoal()', '➕ Tambah Soal') + '</div>' +
        '<details style="margin-top:10px;"><summary style="font-size:12.5px;font-weight:800;color:#4f46e5;cursor:pointer;">📋 Atau tempel soal dari AI / teks</summary>' +
        '<textarea id="mk-tempel" rows="5" placeholder="1. Pertanyaan&#10;A. ...&#10;B. ...&#10;C. ...&#10;D. ...&#10;Jawaban: B" style="width:100%;box-sizing:border-box;padding:8px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:13px;margin-top:6px;"></textarea></details>' +
        '<div style="display:flex;gap:8px;margin-top:12px;">' + btnK('#f1f5f9', '#475569', 'tutupOvKuis()', 'Batal') + btnK('#0d9488', '#fff', 'simpanKuisBaru(' + i + ')', '💾 Simpan Kuis') + '</div>');
    });
  };

  window.simpanKuisBaru = function (i) {
    const bag = bagianAktif(i), m = dataMateri.find(function (x) { return x.id === aktifMapelId; }), bab = getBabAktif();
    if (!bag || !m || !bab) return;
    const bersih = function (t) { return String(t || '').replace(/[|\r\n]+/g, ' ').trim(); };
    const pg = [], bs = [];
    let kurang = 0;
    document.querySelectorAll('#mk-ov .mk-soal').forEach(function (k) {
      const q = bersih(k.querySelector('.mk-q').value);
      if (!q) return;
      if (k.querySelector('.mk-tipe').value === 'bs') { bs.push(q + ' | ' + k.querySelector('.mk-kunci').value + ' | mudah'); return; }
      const b = bersih(k.querySelector('.mk-b').value);
      const s = Array.prototype.map.call(k.querySelectorAll('.mk-s'), function (e) { return bersih(e.value); }).filter(Boolean);
      if (b && s.length === 3) pg.push([q, b].concat(s, 'mudah').join(' | ')); else kurang++;
    });
    if (kurang) return alert(kurang + ' soal pilihan ganda belum lengkap. Isi jawaban benar dan 3 pengecoh, atau hapus soalnya.');
    const tempel = (document.getElementById('mk-tempel').value || '').trim();
    if (tempel && typeof konversiTeksAiKeTemplate === 'function') {
      const r = konversiTeksAiKeTemplate(tempel);
      if (r.pg) pg.push(r.pg);
      if (r.bs) bs.push(r.bs);
    }
    const jml = pg.length + bs.length;
    if (!jml) return alert('Tambahkan minimal 1 soal yang lengkap ya.');
    let judul = bersih(document.getElementById('mk-judul').value) || ('Latihan: ' + bag.judul), n = 1;
    const dasar = judul;
    while (daftarPaket.some(function (p) { return p.judul === judul; })) judul = dasar + ' (' + (++n) + ')';
    const kelas = dataKelas.find(function (k) { return k.id === aktifKelasId; });
    const p = {
      judul: judul, mapel: DEK_LATIHAN,
      subdek: [kelas ? kelas.nama : 'Umum', m.nama, bab.judul].map(function (s) { return String(s).replace(/\//g, '-'); }).join('/'),
      tugas: 'Baca materi "' + bag.judul + '" dulu, lalu kerjakan kuis ini.',
      target: Math.min(500, jml * 100), hadiah: 'Hebat! Kamu sudah memahami materi ini.',
      bank: pg.join('\n'), kompleks: '', bs: bs.join('\n')
    };
    daftarPaket.push(p);
    bag.kuisId = idPaket(p);
    simpanKuis(); simpanDataMateri(); tutupOvKuis(); renderRuangMateri(); bukaBagian(i);
  };

})();
  // =========================================================
  // 5. POLES KARTU KUIS (MENU TITIK TIGA ⋮) & LABEL FOLDER
  // =========================================================
  function polesKartuDekOtomatis() {
    const container = document.getElementById('deck-list-container');
    if (!container) return;

    container.querySelectorAll(':scope > div').forEach(function (card) {
      if (card.dataset.sudahDipoles === '1') return;
      card.dataset.sudahDipoles = '1';

      // 1. Perbaiki label "2 Soal" pada kartu folder menjadi "2 Paket"
      card.querySelectorAll('span, div').forEach(function (el) {
        if (el.children.length === 0 && /^\d+\s+Soal$/i.test(el.textContent.trim())) {
          const teksKartu = card.textContent;
          if (teksKartu.includes('Subdek') && teksKartu.includes('Kuis')) {
            el.textContent = el.textContent.trim().replace(/Soal/i, 'Paket');
          }
        }
      });

      // 2. Rampingkan 7 tombol di kartu kuis menjadi [Main] [Materi] [Piala] [⋮]
      const semuaBtn = Array.from(card.querySelectorAll('button'));
      if (semuaBtn.length >= 6) {
        const barisTombol = semuaBtn[0].parentElement;
        const tombolUtama = semuaBtn.slice(0, 3);
        const tombolKelola = semuaBtn.slice(3);

        // Buat kotak menu dropdown untuk Edit, Salin, Ekspor, Hapus
        const menuKelola = document.createElement('div');
        menuKelola.className = 'gq-menu-kelola-box';
        menuKelola.style.cssText = 'display:none;margin-top:8px;padding-top:8px;border-top:1px dashed #e2e8f0;gap:6px;justify-content:flex-end;flex-wrap:wrap;';

        const labelAksi = ['✏️ Edit', '📋 Salin', '📤 Ekspor', '🗑️ Hapus'];
        tombolKelola.forEach(function (btn, idx) {
          btn.style.flex = '1';
          btn.style.minWidth = '64px';
          btn.style.padding = '7px 8px';
          btn.style.borderRadius = '10px';
          btn.style.fontSize = '11.5px';
          btn.style.fontWeight = '800';
          if (labelAksi[idx]) btn.innerHTML = labelAksi[idx];
          menuKelola.appendChild(btn);
        });

        // Tombol Titik Tiga (⋮)
        const btnMore = document.createElement('button');
        btnMore.type = 'button';
        btnMore.innerHTML = '⋮';
        btnMore.title = 'Kelola Paket';
        btnMore.style.cssText = 'background:#f1f5f9;color:#334155;border:none;border-radius:12px;width:40px;min-width:40px;font-size:18px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;';
        btnMore.onclick = function (e) {
          e.stopPropagation();
          const buka = menuKelola.style.display === 'none';
          document.querySelectorAll('.gq-menu-kelola-box').forEach(function (m) { m.style.display = 'none'; });
          menuKelola.style.display = buka ? 'flex' : 'none';
        };

        barisTombol.appendChild(btnMore);
        card.appendChild(menuKelola);
      }
    });
  }

  // Pantau setiap kali daftar dek dirender ulang oleh script.js
  const deckObserver = new MutationObserver(function () {
    polesKartuDekOtomatis();
  });

  window.addEventListener('DOMContentLoaded', function () {
    const dc = document.getElementById('deck-list-container');
    if (dc) {
      deckObserver.observe(dc, { childList: true, subtree: true });
      polesKartuDekOtomatis();
    }
  });
