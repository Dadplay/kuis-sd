function gqEsc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function gqKonfirmasi(ikon, judul, pesan, tombolOk, callback) {
  var lama = document.getElementById('gq-hapus-modal'); if (lama) lama.remove();
  var ov = document.createElement('div');
  ov.id = 'gq-hapus-modal'; ov.className = 'gq-tampil-selalu';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.82);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.innerHTML =
    '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:350px;border-radius:22px;padding:20px;text-align:center;">' +
    '<div style="font-size:34px;margin-bottom:6px;">' + ikon + '</div>' +
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:6px;">' + judul + '</div>' +
    '<div style="font-size:13px;color:#64748b;margin-bottom:16px;line-height:1.4;">' + pesan + '</div>' +
    '<div style="display:flex;gap:8px;">' +
    '<button type="button" data-k="batal" style="flex:1;padding:12px;border:none;border-radius:12px;background:#f1f5f9;color:#475569;font-weight:800;font-size:14px;">Batal</button>' +
    '<button type="button" data-k="ok" style="flex:1;padding:12px;border:none;border-radius:12px;background:#dc2626;color:#fff;font-weight:800;font-size:14px;">' + tombolOk + '</button>' +
    '</div></div>';
  document.body.appendChild(ov);
  ov.querySelector('[data-k=batal]').onclick = function () { ov.remove(); };
  ov.querySelector('[data-k=ok]').onclick = function () { ov.remove(); callback(); };
}
var _gqTimerUndo = null;
function gqToastUndo(pesan, pulihkan) {
  var lama = document.getElementById('gq-undo-toast'); if (lama) lama.remove();
  clearTimeout(_gqTimerUndo);
  var t = document.createElement('div');
  t.id = 'gq-undo-toast'; t.className = 'gq-tampil-selalu';
  t.style.cssText = 'position:fixed;left:12px;right:12px;bottom:96px;max-width:496px;margin:0 auto;background:#1e1b4b;color:#fff;padding:12px 14px;border-radius:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;font-weight:700;z-index:99998;box-shadow:0 8px 22px rgba(0,0,0,0.4);';
  t.innerHTML = '<span>' + pesan + '</span><button type="button" style="background:#fbbf24;color:#451a03;border:none;padding:8px 14px;border-radius:10px;font-weight:900;font-size:13px;">↩ Urungkan</button>';
  document.body.appendChild(t);
  t.querySelector('button').onclick = function () { clearTimeout(_gqTimerUndo); t.remove(); pulihkan(); };
  _gqTimerUndo = setTimeout(function () { t.remove(); }, 7000);
}
function gqHapusAman(o) {
  gqKonfirmasi(o.ikon || '🗑️', o.judul, o.pesan, 'Hapus', function () {
    o.aksi();
    gqToastUndo(o.sukses || 'Dihapus.', o.pulihkan);
  });
}
function simpanFileHP(nama, isi) {
  if (window.AndroidBridge && AndroidBridge.simpanFile) { AndroidBridge.simpanFile(nama, isi); return true; }
  return false;
}
function salinTeksHP(teks) {
  if (window.AndroidBridge && AndroidBridge.salinTeks) { AndroidBridge.salinTeks(teks); return true; }
  return false;
}
var PAKET_DEFAULT = [
  {
    judul: 'IPAS Ekosistem',
    mapel: 'IPAS Kelas 5',
    tugas: 'Cari jawaban di buku IPAS halaman 20 sampai 30.',
    target: 600,
    hadiah: 'Tunjukkan layar hasil ke Bu Guru untuk jadi ketua kelompok besok.',
    bank: [
      'Hewan pemakan tumbuhan disebut | Herbivora | Karnivora | Omnivora | Insektivora | mudah | hewan',
      'Proses tumbuhan membuat makanan disebut | Fotosintesis | Respirasi | Evaporasi | Kondensasi | mudah',
      'Ibu kota Sumatera Barat adalah | Padang | Bukittinggi | Pariaman | Payakumbuh | mudah',
      'Hasil [a] x [b] adalah | [a*b] | [a*b+a] | [a*b-b] | [a*b+10] | sedang | | a=3..9; b=3..9',
      'Organisme yang menguraikan sisa makhluk hidup disebut | Dekomposer | Produsen | Konsumen | Predator | sedang'
    ].join('\n'),
    kompleks: 'Dua contoh hewan herbivora adalah | Sapi | Kambing | Harimau | Elang | mudah',
    bs: 'Matahari adalah sumber energi utama di bumi | B | mudah'
  }
];

var dbKuis = null;

function bukaDBKuis(callback) {
  try {
    if (!window.indexedDB) {
      if (callback) callback();
      return;
    }
    var req = indexedDB.open('BankKuisSD_DB', 1);
    req.onupgradeneeded = function(e) {
      var db = e.target.result;
      if (!db.objectStoreNames.contains('penyimpanan')) {
        db.createObjectStore('penyimpanan');
      }
    };
    req.onsuccess = function(e) {
      dbKuis = e.target.result;
      if (callback) callback();
    };
    req.onerror = function() {
      if (callback) callback();
    };
  } catch (e) {
    dbKuis = null;
    if (callback) callback();
  }
}

function bacaSimpanan(kunci, bawaan) {
  try {
    var data = localStorage.getItem(kunci);
    return data ? JSON.parse(data) : bawaan;
  } catch (e) {
    return bawaan;
  }
}

function tulisSimpanan(kunci, nilai) {
  // 1. Simpan ke IndexedDB (kapasitas unlimited ratusan MB)
  if (dbKuis) {
    try {
      var tx = dbKuis.transaction('penyimpanan', 'readwrite');
      tx.objectStore('penyimpanan').put(nilai, kunci);
    } catch (e) {}
  }
  // 2. Tetap coba cadangkan ke localStorage jika ukuran masih di bawah 5MB
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch (e) {}
}

var daftarPaket = bacaSimpanan('gq_paket_soal', PAKET_DEFAULT);

bukaDBKuis(function() {
  if (!dbKuis) return;
  try {
    var tx = dbKuis.transaction('penyimpanan', 'readonly');
    var req = tx.objectStore('penyimpanan').get('gq_paket_soal');
    req.onsuccess = function() {
      if (req.result && Array.isArray(req.result) && req.result.length > 0) {
        daftarPaket = req.result;
        renderBeranda();
      } else if (daftarPaket && daftarPaket.length > 0) {
        // Migrasi otomatis soal lama ke gudang IndexedDB
        tulisSimpanan('gq_paket_soal', daftarPaket);
      }
    };
  } catch (e) {}
});
var indexAktif = 0;
try { indexAktif = parseInt(sessionStorage.getItem('gq_paket_aktif') || '0', 10); } catch (e) {}
if (!daftarPaket[indexAktif]) indexAktif = 0;

var paketTerpilih = daftarPaket[indexAktif];

var CONFIG = {
  judul: paketTerpilih.judul,
  mapel: paketTerpilih.mapel,
  tugas: paketTerpilih.tugas,
  target: paketTerpilih.target || 500,
  jumlah: 0,
  waktu: '',
  mode: '',
  kilat: '',
  hadiah: paketTerpilih.hadiah || 'Hebat! Terus semangat belajar!',
  gambar: {},
  bank: paketTerpilih.bank || '',
  kompleks: paketTerpilih.kompleks || '',
  bs: paketTerpilih.bs || ''
};

var sedangEditIndex = -1;
var sementaraSoalList = [];

function tampilkanLayar(idLayar) {
  document.querySelectorAll('.gq-screen').forEach(function(el) {
    el.classList.remove('gq-active');
    el.style.display = '';
  });
  var target = document.getElementById(idLayar);
  if (target) {
    target.classList.add('gq-active');
  }
}
function hitungGrupSoal(p) {
  var total = 0;
  var grupUnik = {};
  function cekBaris(teks, idxGrup) {
    if (!teks) return;
    teks.trim().split('\n').forEach(function(baris) {
      baris = baris.trim();
      if (!baris || baris.startsWith('#')) return;
      var kol = baris.split('|');
      var namaGrup = (kol[idxGrup] || '').trim();
      if (namaGrup) {
        /* normalisasi sama persis dengan mesin kuis (slug), jadi "Grup 1" dan "grup1" dihitung satu paket */
        namaGrup = namaGrup.toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 40);
        if (!grupUnik[namaGrup]) { grupUnik[namaGrup] = true; total++; }
      } else {
        total++;
      }
    });
  }
  cekBaris(p.bank, 6);
  cekBaris(p.kompleks, 6);
  cekBaris(p.bs, 3);
  return total;
}

var dekUtamaAktif = null;

function bukaFolderDek(namaDek) {
  dekUtamaAktif = namaDek;
  renderBeranda();
  window.scrollTo(0, 0);
}

function tutupFolderDek() {
  dekUtamaAktif = null;
  renderBeranda();
  window.scrollTo(0, 0);
}

function mainkanSemuaSubdek(namaDek) {
  var gabungan = {
    judul: 'Semua Materi: ' + namaDek,
    mapel: namaDek,
    tugas: 'Latihan gabungan seluruh subdek ' + namaDek,
    target: 800,
    hadiah: 'Luar biasa! Kamu menguasai seluruh bab!',
    bank: '', kompleks: '', bs: ''
  };
  daftarPaket.forEach(function(p) {
    if ((p.mapel || 'Umum').trim() === namaDek) {
      if (p.bank) gabungan.bank += (gabungan.bank ? '\n' : '') + p.bank;
      if (p.kompleks) gabungan.kompleks += (gabungan.kompleks ? '\n' : '') + p.kompleks;
      if (p.bs) gabungan.bs += (gabungan.bs ? '\n' : '') + p.bs;
    }
  });
  if (window.muatPaketBaruKeMesin) {
    tampilkanLayar('gq-start');
    window.muatPaketBaruKeMesin(gabungan);
  }
}

function bacaStatistik() {
  return bacaSimpanan('gq_statistik_siswa', {});
}

function resetStatistikSiswa() {
  var snap = bacaSimpanan('gq_statistik_siswa', {});
  gqHapusAman({
    judul: 'Hapus Semua Statistik?', pesan: 'Semua catatan skor dan statistik belajar di perangkat ini akan dihapus.', sukses: 'Statistik dihapus.',
    aksi: function () { tulisSimpanan('gq_statistik_siswa', {}); renderBeranda(); },
    pulihkan: function () { tulisSimpanan('gq_statistik_siswa', snap); renderBeranda(); }
  });
}

function renderBeranda() {
  var box = document.getElementById('deck-list-container');
  var btnBack = document.getElementById('btn-back-folder');
  if (!box) return;
  box.innerHTML = '';
  var stats = bacaStatistik();

  if (dekUtamaAktif === null) {
    if (btnBack) btnBack.style.display = 'none';
    var kelompok = {};
    var urutanDek = [];

    daftarPaket.forEach(function(p) {
      var namaDek = (p.mapel || 'Umum').trim();
      if (!kelompok[namaDek]) {
        kelompok[namaDek] = { subdek: 0, totalSoal: 0, sudahMain: 0, totalSkor: 0 };
        urutanDek.push(namaDek);
      }
      kelompok[namaDek].subdek++;
      kelompok[namaDek].totalSoal += hitungGrupSoal(p);
      var st = stats[p.judul];
      if (st && st.main > 0) {
        kelompok[namaDek].sudahMain++;
        kelompok[namaDek].totalSkor += st.best;
      }
    });

    urutanDek.forEach(function(namaDek) {
      var info = kelompok[namaDek];
      var amanNama = namaDek.replace(/'/g, "\\'");
      box.innerHTML +=
        '<div class="beranda-card">' +
          '<div class="beranda-title">📁 ' + namaDek + '</div>' +
          '<div class="beranda-sub" style="margin-bottom:6px;">' + info.subdek + ' Subdek • ' + info.totalSoal + ' Soal</div>' +
          '<div style="background:#f1f5f9; padding:8px 10px; border-radius:10px; font-size:12px; color:#334155; margin-bottom:12px; font-weight:600;">' +
            '📊 Progres: <b>' + info.sudahMain + '/' + info.subdek + ' Subdek</b> • Total Rekor: <b>' + info.totalSkor + '</b>' +
          '</div>' +
          '<div class="beranda-actions">' +
            '<button type="button" class="btn-mini btn-play-deck" onclick="bukaFolderDek(\'' + amanNama + '\')">📂 Buka Subdek</button>' +
            '<button type="button" class="btn-mini btn-edit-deck" onclick="mainkanSemuaSubdek(\'' + amanNama + '\')">🔥 Main Semua</button>' +
          '</div>' +
        '</div>';
    });
    return;
  }

  if (btnBack) {
    btnBack.style.display = 'block';
    btnBack.innerText = '← Semua Dek Utama  /  📁 ' + dekUtamaAktif;
  }

  var adaSubdek = false;
  daftarPaket.forEach(function(p, idx) {
    if ((p.mapel || 'Umum').trim() !== dekUtamaAktif) return;
    adaSubdek = true;
    var jmlSoal = hitungGrupSoal(p);
    var st = stats[p.judul] || { best: 0, main: 0 };
    var lulus = st.best >= (p.target || 500) && st.main > 0;
    var infoStat = st.main > 0
      ? (lulus ? '✅ Lulus Target' : '🎯 Target: ' + (p.target || 500)) + ' • 🏆 Rekor: <b>' + st.best + '</b> • 🎮 ' + st.main + 'x'
      : '🆕 Belum pernah dimainkan (Target: ' + (p.target || 500) + ')';

    box.innerHTML +=
      '<div class="beranda-card">' +
        '<div class="beranda-title">📄 ' + p.judul + '</div>' +
        '<div class="beranda-sub" style="margin-bottom:6px;">' + jmlSoal + ' Soal</div>' +
        '<div style="background:' + (lulus ? '#dcfce7' : '#f8fafc') + '; color:' + (lulus ? '#166534' : '#475569') + '; padding:7px 10px; border-radius:10px; font-size:12px; margin-bottom:12px;">' +
          infoStat +
        '</div>' +
                                   '<div class="beranda-actions">' +
              '<button type="button" class="btn-mini btn-play-deck" onclick="pilihDanMain(' + idx + ')">▶ Mainkan</button>' +
              '<button type="button" class="btn-mini btn-materi-deck" style="background:#e0e7ff;color:#312e81;border:1px solid #c7d2fe;" onclick="bukaModalMateri(' + idx + ')">📖 Materi</button>' +
              '<button type="button" class="btn-mini btn-edit-deck" onclick="bukaEditor(' + idx + ')">✏️ Edit</button>' +

          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.35;" onclick="duplikatPaket(' + idx + ')" title="Duplikat">📋</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.35;" onclick="bagikanPaket(' + idx + ')" title="Salin Kode">📤</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.35;" onclick="unduhFilePaket(' + idx + ')" title="Unduh File .kuis">💾</button>' +
          (daftarPaket.length > 1 ? '<button type="button" class="btn-mini btn-del-deck" onclick="hapusPaket(' + idx + ')">🗑️</button>' : '') +
        '</div>' +
      '</div>';
  });

  if (!adaSubdek) {
    tutupFolderDek();
  }
}

setInterval(function() {
  var layarHasil = document.getElementById('gq-result');
  if (layarHasil && layarHasil.classList.contains('gq-active') && subdekSedangMain) {
    var skorEl = document.getElementById('gq-res-score');
    var skorAkhir = skorEl ? parseInt(skorEl.innerText, 10) || 0 : 0;
    var stats = bacaStatistik();
    if (!stats[subdekSedangMain]) {
      stats[subdekSedangMain] = { best: 0, main: 0 };
    }
    stats[subdekSedangMain].main += 1;
    if (skorAkhir > stats[subdekSedangMain].best) {
      stats[subdekSedangMain].best = skorAkhir;
    }
    tulisSimpanan('gq_statistik_siswa', stats);
    subdekSedangMain = '';
  }
}, 1000);

function bagikanPaket(idx) {
  var p = daftarPaket[idx];
  var jsonStr = JSON.stringify(p);
  var kode = 'KUIS-' + btoa(unescape(encodeURIComponent(jsonStr)));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(kode).then(function() {
      alert('Kode dek "' + p.judul + '" berhasil disalin! Silakan tempel (Paste) dan kirim ke WhatsApp murid.');
    }).catch(function() {
      prompt('Salin semua kode dek di bawah ini:', kode);
    });
  } else {
    prompt('Salin semua kode dek di bawah ini:', kode);
  }
}

function bukaModalImpor() {
  document.getElementById('box-impor-dek').style.display = 'block';
  document.getElementById('input-kode-dek').value = '';
}

function tutupModalImpor() {
  document.getElementById('box-impor-dek').style.display = 'none';
}

function prosesImporDek() {
  var teks = document.getElementById('input-kode-dek').value.trim();
  if (!teks.startsWith('KUIS-')) {
    alert('Format kode tidak valid! Pastikan kode diawali dengan tulisan KUIS-');
    return;
  }
  try {
    var base64 = teks.slice(5);
    var jsonStr = decodeURIComponent(escape(atob(base64)));
    var paketBaru = JSON.parse(jsonStr);
    if (!paketBaru.judul) throw new Error('Data tidak lengkap');
    daftarPaket.push(paketBaru);
    tulisSimpanan('gq_paket_soal', daftarPaket);
    tutupModalImpor();
    renderBeranda();
    alert('Berhasil! Dek "' + paketBaru.judul + '" sudah ditambahkan ke Beranda.');
  } catch (e) {
    alert('Gagal membaca kode dek. Pastikan seluruh teks kode tersalin tanpa terpotong.');
  }
}
function unduhFilePaket(idx) {
  var p = daftarPaket[idx];
  var namaFile = (p.judul || 'paket_kuis').replace(/[^a-zA-Z0-9_-]/g, '_') + '.kuis';
  var isiFile = JSON.stringify(p, null, 2);
  if (simpanFileHP(namaFile, isiFile)) return;
  var blob = new Blob([isiFile], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = namaFile;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  alert('File "' + namaFile + '" sedang diunduh! Cek folder Download HP untuk dikirim lewat WhatsApp.');
}

function prosesImporFile(input) {
  if (!input.files || !input.files[0]) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var teks = e.target.result.trim();
      var paketBaru = null;
      if (teks.startsWith('KUIS-')) {
        paketBaru = JSON.parse(decodeURIComponent(escape(atob(teks.slice(5)))));
      } else {
        paketBaru = JSON.parse(teks);
      }
      if (!paketBaru || !paketBaru.judul) throw new Error('Format tidak dikenali');
      daftarPaket.push(paketBaru);
      tulisSimpanan('gq_paket_soal', daftarPaket);
      input.value = '';
      tutupModalImpor();
      renderBeranda();
      alert('Berhasil! Dek "' + paketBaru.judul + '" beserta seluruh gambarnya telah diimpor!');
    } catch (err) {
      alert('Gagal membaca file. Pastikan file berakhiran .kuis atau .json yang valid.');
      input.value = '';
    }
  };
  reader.readAsText(input.files[0]);
}
function bukaBeranda() {
  renderBeranda();
  tampilkanLayar('gq-home');
}

var subdekSedangMain = '';

function pilihDanMain(idx) {
  var p = daftarPaket[idx];
  subdekSedangMain = p.judul;
  if (window.muatPaketBaruKeMesin) {
    tampilkanLayar('gq-start');
    window.muatPaketBaruKeMesin(p);
  }
}

function buatPaketBaru() {
  var mapelDefault = dekUtamaAktif || 'IPAS Kelas 4';
  daftarPaket.push({
    judul: 'Subdek Baru ' + (daftarPaket.length + 1),
    mapel: mapelDefault,
    tugas: 'Kerjakan dengan teliti ya!',
    target: 500,
    hadiah: 'Selamat! Kamu hebat!',
    bank: '1 + 1 adalah | 2 | 3 | 4 | 5 | mudah',
    kompleks: '',
    bs: ''
  });
  tulisSimpanan('gq_paket_soal', daftarPaket);
  bukaEditor(daftarPaket.length - 1);
}

/* saat dek/kuis terkunci dihapus, salinan soalnya di Bank Soal ikut dibuang (agar kunci jawaban tidak terbuka dan memori lega) */
function bankCabut(list) {
  try { return (window.Bank && window.Bank.cabutSoalTerkunci) ? window.Bank.cabutSoalTerkunci(list) : []; } catch (e) { return []; }
}
function hapusPaket(idx) {
  if (confirm('Hapus paket soal "' + daftarPaket[idx].judul + '"?')) {
    daftarPaket.splice(idx, 1);
    tulisSimpanan('gq_paket_soal', daftarPaket);
    renderBeranda();
  }
}

var sementaraGambar = {};

function duplikatPaket(idx) {
  var asli = daftarPaket[idx];
  var salinan = JSON.parse(JSON.stringify(asli));
  salinan.judul = asli.judul + ' (Salinan)';
  delete salinan.id;
  daftarPaket.push(salinan);
  tulisSimpanan('gq_paket_soal', daftarPaket);
  renderBeranda();
  alert('Berhasil menyalin subdek "' + asli.judul + '"!');
}

function renderDaftarGambarEditor() {
  var box = document.getElementById('ed-img-list');
  if (!box) return;
  box.innerHTML = '';
  Object.keys(sementaraGambar).forEach(function(nama) {
    box.innerHTML +=
      '<div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:10px; padding:6px; text-align:center; width:90px;">' +
        '<img src="' + sementaraGambar[nama] + '" style="width:76px; height:55px; object-fit:cover; border-radius:6px; display:block; margin:0 auto 4px;">' +
        '<div style="font-size:11px; font-weight:700; color:#312e81; word-break:break-all;">@' + nama + '</div>' +
        '<button type="button" style="margin-top:4px; background:#fee2e2; color:#dc2626; border:none; border-radius:6px; padding:2px 6px; font-size:10px; font-weight:700; cursor:pointer;" onclick="hapusGambarEditor(\'' + nama + '\')">Hapus</button>' +
      '</div>';
  });
}

function tambahGambarKePaket(input) {
  var namaInput = document.getElementById('ed-img-name');
  var nama = namaInput.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!nama) {
    alert('Tulis dulu nama singkat gambarnya (contoh: kucing) sebelum memilih foto!');
    input.value = '';
    return;
  }
  if (!input.files || !input.files[0]) return;

  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      // Kompres gambar otomatis agar ukuran file ringan & kode KUIS-... tidak terlalu panjang
            var canvas = document.createElement('canvas');
      var maxW = 1200;
      var scale = img.width > maxW ? (maxW / img.width) : 1;
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      sementaraGambar[nama] = canvas.toDataURL('image/webp', 0.92);
      if (window.Bank) window.Bank.simpanGambarOtomatis(nama, sementaraGambar[nama], 'Kuis');
      namaInput.value = '';
      input.value = '';
      renderDaftarGambarEditor();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(input.files[0]);
}

function hapusGambarEditor(nama) {
  var snap = JSON.stringify(sementaraGambar);
  gqHapusAman({
    judul: 'Hapus Gambar?', pesan: 'Gambar <b>' + gqEsc(nama) + '</b> akan dihapus dari kuis ini.', sukses: 'Gambar dihapus.',
    aksi: function () { delete sementaraGambar[nama]; renderDaftarGambarEditor(); },
    pulihkan: function () { sementaraGambar = JSON.parse(snap); renderDaftarGambarEditor(); }
  });
}

function bukaEditor(idx) {
  sedangEditIndex = idx;
  var p = daftarPaket[idx] || { judul: 'Kuis Baru ' + (daftarPaket.length + 1), mapel: dekUtamaAktif || 'Umum', tugas: 'Kerjakan dengan teliti!', target: 500, hadiah: 'Selamat!', bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah' };
  document.getElementById('ed-judul').value = p.judul || '';
  document.getElementById('ed-mapel').value = p.mapel || '';
  document.getElementById('ed-tugas').value = p.tugas || '';
  document.getElementById('ed-target').value = p.target || 500;
  document.getElementById('ed-hadiah').value = p.hadiah || '';
  document.getElementById('ed-jumlah').value = p.jumlah || 0;
  document.getElementById('ed-waktu').value = p.waktu || '';
  document.getElementById('ed-mode').value = p.mode || '';
  document.getElementById('ed-bank').value = p.bank || '';
  document.getElementById('ed-kompleks').value = p.kompleks || '';
  document.getElementById('ed-bs').value = p.bs || '';
    sementaraGambar = p.gambar ? JSON.parse(JSON.stringify(p.gambar)) : {};
  renderDaftarGambarEditor();
  sementaraMateri = Array.isArray(p.materi) ? JSON.parse(JSON.stringify(p.materi)) : [];
  _edMatBuka = {};
  if (document.getElementById('ed-materi-raw')) document.getElementById('ed-materi-raw').value = '';
  renderEditorMateri();
  tampilkanLayar('gq-editor');
  window.scrollTo(0, 0);
}

function simpanSemuaEdit() {
  var bankVal = document.getElementById('ed-bank').value.trim();
  var kompVal = document.getElementById('ed-kompleks').value.trim();
  var bsVal = document.getElementById('ed-bs').value.trim();

  if (!bankVal && !kompVal && !bsVal) {
    alert('Minimal isi salah satu jenis soal (Pilihan Ganda, Kompleks, atau Benar/Salah)!');
    return;
  }
if (!daftarPaket[sedangEditIndex]) daftarPaket[sedangEditIndex] = { subdek: subdekFolderAktif || '' };

  daftarPaket[sedangEditIndex].judul = document.getElementById('ed-judul').value.trim() || 'Kuis Belajar';
  daftarPaket[sedangEditIndex].mapel = document.getElementById('ed-mapel').value.trim();
  daftarPaket[sedangEditIndex].tugas = document.getElementById('ed-tugas').value.trim();
  daftarPaket[sedangEditIndex].target = parseInt(document.getElementById('ed-target').value, 10) || 500;
  daftarPaket[sedangEditIndex].hadiah = document.getElementById('ed-hadiah').value.trim();
  daftarPaket[sedangEditIndex].jumlah = parseInt(document.getElementById('ed-jumlah').value, 10) || 0;
  daftarPaket[sedangEditIndex].waktu = document.getElementById('ed-waktu').value;
  daftarPaket[sedangEditIndex].mode = document.getElementById('ed-mode').value;
  daftarPaket[sedangEditIndex].gambar = sementaraGambar;
  daftarPaket[sedangEditIndex].bank = bankVal;
  daftarPaket[sedangEditIndex].kompleks = kompVal;
    daftarPaket[sedangEditIndex].bs = bsVal;
  daftarPaket[sedangEditIndex].materi = sementaraMateri || [];

  tulisSimpanan('gq_paket_soal', daftarPaket);
  alert('Paket soal berhasil disimpan!');
  bukaBeranda();
}
var sementaraMateri = [];

function salinPromptMateriAI() {
  var topik = (document.getElementById('ed-judul') || {}).value || 'Materi Pelajaran SD';
  var promptTeks =
    'Buatkan ringkasan materi pelajaran SD yang mudah dipahami anak-anak tentang topik: "' + topik + '".\n' +
    'Gunakan struktur penomoran bertingkat PERSIS seperti format berikut tanpa tanda bintang (**) atau simbol markdown:\n\n' +
    'A. Judul Bagian Utama Pertama\n' +
    'Penjelasan singkat bagian utama.\n' +
    '1. Sub-Judul Pertama\n' +
    'Penjelasan sub-judul pertama.\n' +
    'a) Poin rincian pertama\n' +
    'b) Poin rincian kedua\n' +
    '1) Sub-poin jika ada\n' +
    '2. Sub-Judul Kedua\n' +
    'Penjelasan sub-judul kedua.\n\n' +
    'B. Judul Bagian Utama Kedua\n' +
    'Dan seterusnya.';

  if (window.PromptAI) return PromptAI.buka('materi', 'Ringkasan Materi AI', promptTeks);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(promptTeks).then(function() {
      alert('✅ Prompt Materi AI berhasil disalin! Silakan tempel ke ChatGPT / Gemini.');
    }).catch(function() {
      prompt('Salin teks prompt di bawah ini:', promptTeks);
    });
  } else {
    prompt('Salin teks prompt di bawah ini:', promptTeks);
  }
}

function prosesPemisahMateriOtomatis() {
  var rawEl = document.getElementById('ed-materi-raw');
  var teks = rawEl ? rawEl.value.trim() : '';
  if (!teks) {
    alert('Tempelkan dulu teks materi dari AI di kotak atas!');
    return;
  }

  var barisList = teks.split(/\r?\n/);
  var hasilBab = [];
  var babAktif = null;
  var subAktif = null;
  var subSubAktif = null;

  barisList.forEach(function(b) {
    var line = b.trim();
    if (!line) return;

    // Deteksi Level 1: A. Judul Bab
    if (/^[A-Z]\.\s+/.test(line)) {
      babAktif = { judul: line, isi: '', gambar: '', sub: [] };
      hasilBab.push(babAktif);
      subAktif = null;
      subSubAktif = null;
    }
    // Deteksi Level 3: a. Sub-Sub (contoh / materi kecil)
    else if (/^[a-z]\.\s+/.test(line) && subAktif) {
      subSubAktif = { judul: line, isi: '' };
      subAktif.sub = subAktif.sub || [];
      subAktif.sub.push(subSubAktif);
    }
    // Deteksi Level 2: 1. Sub-Judul
    else if (/^\d+\.\s+/.test(line)) {
      if (!babAktif) {
        babAktif = { judul: 'A. Materi Utama', isi: '', gambar: '', sub: [] };
        hasilBab.push(babAktif);
      }
      subAktif = { judul: line, isi: '', gambar: '' };
      subSubAktif = null;
      babAktif.sub.push(subAktif);
    }
    // Deteksi Level 3 & 4: a) atau 1)
    else if (/^([a-z]|\d+)\)\s+/.test(line)) {
      var barisRapi = '• ' + line;
      if (subSubAktif) {
        subSubAktif.isi += (subSubAktif.isi ? '\n' : '') + barisRapi;
      } else if (subAktif) {
        subAktif.isi += (subAktif.isi ? '\n' : '') + barisRapi;
      } else if (babAktif) {
        babAktif.isi += (babAktif.isi ? '\n' : '') + barisRapi;
      }
    }
    // Teks isi biasa
    else {
      if (!babAktif) {
        babAktif = { judul: 'A. Pendahuluan', isi: '', gambar: '', sub: [] };
        hasilBab.push(babAktif);
      }
      if (subSubAktif) {
        subSubAktif.isi += (subSubAktif.isi ? '\n' : '') + line;
      } else if (subAktif) {
        subAktif.isi += (subAktif.isi ? '\n' : '') + line;
      } else {
        babAktif.isi += (babAktif.isi ? '\n' : '') + line;
      }
    }
  });

  if (hasilBab.length === 0) {
    alert('Format tidak dikenali. Pastikan menggunakan awalan A., B., atau 1., 2.');
    return;
  }

  if (sementaraMateri.length > 0 && !confirm('Ganti daftar materi yang sudah ada dengan hasil pemisahan baru? (Klik Batal untuk menambahkan ke bawah)')) {
    sementaraMateri = sementaraMateri.concat(hasilBab);
  } else {
    sementaraMateri = hasilBab;
  }

  rawEl.value = '';
  renderEditorMateri();
  alert('✅ Berhasil memisahkan ' + hasilBab.length + ' bagian materi utama!');
}

function tambahBabMateriManual() {
  var huruf = String.fromCharCode(65 + (sementaraMateri.length % 26));
  sementaraMateri.push({
    judul: huruf + '. Judul Bagian Baru',
    isi: '',
    gambar: '',
    sub: []
  });
  _edMatBuka['b' + (sementaraMateri.length - 1)] = true;
  renderEditorMateri();
}

function tambahSubMateriManual(babIdx) {
  if (!sementaraMateri[babIdx].sub) sementaraMateri[babIdx].sub = [];
  var no = sementaraMateri[babIdx].sub.length + 1;
  sementaraMateri[babIdx].sub.push({
    judul: no + '. Sub-Materi Baru',
    isi: '',
    gambar: ''
  });
  _edMatBuka['b' + babIdx] = true;
  _edMatBuka['s' + babIdx + '_' + (sementaraMateri[babIdx].sub.length - 1)] = true;
  renderEditorMateri();
}

function tambahSubSubMateri(babIdx, subIdx) {
  var sb = sementaraMateri[babIdx] && sementaraMateri[babIdx].sub[subIdx]; if (!sb) return;
  sb.sub = sb.sub || [];
  sb.sub.push({ judul: 'Sub-Sub Baru', isi: '' });
  _edMatBuka['b' + babIdx] = true;
  _edMatBuka['s' + babIdx + '_' + subIdx] = true;
  _edMatBuka['ss' + babIdx + '_' + subIdx + '_' + (sb.sub.length - 1)] = true;
  renderEditorMateri();
}

function hapusSubSubMateri(babIdx, subIdx, k) {
  var sb = sementaraMateri[babIdx] && sementaraMateri[babIdx].sub[subIdx];
  var ss = sb && sb.sub && sb.sub[k]; if (!ss) return;
  var snap = JSON.stringify(sementaraMateri);
  gqHapusAman({
    judul: 'Hapus Sub-Sub?', pesan: 'Sub-sub <b>' + gqEsc(ss.judul) + '</b> akan dihapus.', sukses: 'Sub-sub dihapus.',
    aksi: function () { sb.sub.splice(k, 1); renderEditorMateri(); },
    pulihkan: function () { sementaraMateri = JSON.parse(snap); renderEditorMateri(); }
  });
}

function hapusBabMateri(babIdx) {
  var b = sementaraMateri[babIdx]; if (!b) return;
  var snap = JSON.stringify(sementaraMateri);
  gqHapusAman({
    judul: 'Hapus Bab?', pesan: 'Bab <b>' + gqEsc(b.judul) + '</b> beserta isinya akan dihapus.', sukses: 'Bab dihapus.',
    aksi: function () { sementaraMateri.splice(babIdx, 1); renderEditorMateri(); },
    pulihkan: function () { sementaraMateri = JSON.parse(snap); renderEditorMateri(); }
  });
}

function hapusSubMateri(babIdx, subIdx) {
  var sb = sementaraMateri[babIdx] && sementaraMateri[babIdx].sub[subIdx]; if (!sb) return;
  var snap = JSON.stringify(sementaraMateri);
  gqHapusAman({
    judul: 'Hapus Sub-Judul?', pesan: 'Sub-judul <b>' + gqEsc(sb.judul) + '</b> akan dihapus.', sukses: 'Sub-judul dihapus.',
    aksi: function () { sementaraMateri[babIdx].sub.splice(subIdx, 1); renderEditorMateri(); },
    pulihkan: function () { sementaraMateri = JSON.parse(snap); renderEditorMateri(); }
  });
}

function ambilGambarBankMateri(babIdx, subIdx) {
  if (!window.Bank) return;
  window.Bank.pilihGambar(function(g) {
    if (subIdx === null) { sementaraMateri[babIdx].gambar = g.data; }
    else { sementaraMateri[babIdx].sub[subIdx].gambar = g.data; }
    _edMatBuka['b' + babIdx] = true;
    if (subIdx !== null) _edMatBuka['s' + babIdx + '_' + subIdx] = true;
    renderEditorMateri();
  });
}

function pilihGambarMateri(inputEl, babIdx, subIdx) {
  var file = inputEl.files && inputEl.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      var maxW = 720;
      var scale = img.width > maxW ? maxW / img.width : 1;
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      var dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      if (window.Bank) {
        var itm = subIdx === null ? sementaraMateri[babIdx] : sementaraMateri[babIdx].sub[subIdx];
        window.Bank.simpanGambarOtomatis('materi_' + String((itm && itm.judul) || 'gambar').toLowerCase().replace(/[^a-z0-9_]+/g, '_').slice(0, 24), dataUrl, 'Materi kuis');
      }
      if (subIdx === null) {
        sementaraMateri[babIdx].gambar = dataUrl;
      } else {
        sementaraMateri[babIdx].sub[subIdx].gambar = dataUrl;
      }
      renderEditorMateri();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function hapusGambarMateri(babIdx, subIdx) {
  var snap = JSON.stringify(sementaraMateri);
  gqHapusAman({
    judul: 'Hapus Gambar?', pesan: 'Gambar ini akan dihapus dari materi.', sukses: 'Gambar dihapus.',
    aksi: function () { _hapusGambarMateriLangsung(babIdx, subIdx); },
    pulihkan: function () { sementaraMateri = JSON.parse(snap); renderEditorMateri(); }
  });
}
function _hapusGambarMateriLangsung(babIdx, subIdx) {
  if (subIdx === null) {
    sementaraMateri[babIdx].gambar = '';
  } else {
    sementaraMateri[babIdx].sub[subIdx].gambar = '';
  }
  renderEditorMateri();
}

var _edMatBuka = {};
function toggleEdMat(key) {
  var el = document.getElementById('edm-' + key), ar = document.getElementById('edm-arr-' + key);
  if (!el) return;
  var buka = el.style.display === 'none';
  el.style.display = buka ? 'block' : 'none';
  if (ar) ar.textContent = buka ? '▼' : '▶';
  _edMatBuka[key] = buka;
}
function toggleSemuaEdMat() {
  var bodies = document.querySelectorAll('[data-edmbody]'), adaTutup = false;
  bodies.forEach(function(b) { if (b.style.display === 'none') adaTutup = true; });
  bodies.forEach(function(b) {
    var key = b.id.slice(4);
    b.style.display = adaTutup ? 'block' : 'none';
    var ar = document.getElementById('edm-arr-' + key); if (ar) ar.textContent = adaTutup ? '▼' : '▶';
    _edMatBuka[key] = adaTutup;
  });
  var tb = document.getElementById('btn-semua-edm'); if (tb) tb.textContent = adaTutup ? '⬆️ Tutup Semua' : '⬇️ Buka Semua';
}
function setJudulEdMat(key, v, cadangan) {
  var e = document.getElementById('edm-jdl-' + key); if (e) e.textContent = v || cadangan;
}
function renderEditorMateri() {
  var wadah = document.getElementById('ed-materi-list');
  if (!wadah) return;
  if (!sementaraMateri || sementaraMateri.length === 0) {
    wadah.innerHTML = '<div style="text-align:center;font-size:11px;color:#94a3b8;padding:8px;">Belum ada bilah materi. Gunakan tombol di atas untuk membuat.</div>';
    return;
  }

  var html = '<button type="button" id="btn-semua-edm" onclick="toggleSemuaEdMat()" style="width:100%;margin-bottom:10px;padding:8px;border:1.5px solid #c7d2fe;border-radius:10px;background:#eef2ff;color:#312e81;font-weight:800;font-size:12px;">⬇️ Buka Semua</button>';
  sementaraMateri.forEach(function(bab, i) {
    var subHtml = '';
    (bab.sub || []).forEach(function(s, j) {
      var prevSubImg = s.gambar
        ? '<div style="margin-top:6px;position:relative;display:inline-block;"><img src="' + s.gambar + '" style="max-height:90px;border-radius:8px;border:1px solid #cbd5e1;"><button type="button" onclick="hapusGambarMateri(' + i + ',' + j + ')" style="position:absolute;top:-6px;right:-6px;background:#ef4444;color:#fff;border:none;border-radius:999px;width:20px;height:20px;font-size:11px;font-weight:900;">✕</button></div>'
        : '';
      var kS = 's' + i + '_' + j, bukaS = !!_edMatBuka[kS];
      var ssEd = (s.sub || []).map(function(ss, k) {
        var kk = 'ss' + i + '_' + j + '_' + k, bukaK = !!_edMatBuka[kk];
        return '<div style="margin-top:6px;background:#ecfeff;border-left:3px solid #0d9488;border-radius:8px;overflow:hidden;">' +
          '<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;">' +
            '<div onclick="toggleEdMat(\'' + kk + '\')" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;cursor:pointer;">' +
              '<span id="edm-arr-' + kk + '" style="color:#0d9488;font-size:11px;">' + (bukaK ? '▼' : '▶') + '</span>' +
              '<span id="edm-jdl-' + kk + '" style="font-size:11.5px;font-weight:800;color:#115e59;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(ss.judul || 'Sub-Sub ' + (k + 1)) + '</span>' +
            '</div>' +
            '<button type="button" onclick="hapusSubSubMateri(' + i + ',' + j + ',' + k + ')" style="background:#fee2e2;color:#b91c1c;border:none;border-radius:8px;padding:3px 8px;font-weight:800;">🗑️</button>' +
          '</div>' +
          '<div id="edm-' + kk + '" data-edmbody="1" style="display:' + (bukaK ? 'block' : 'none') + ';padding:0 8px 8px;">' +
            '<input type="text" class="ed-input" style="font-weight:700;font-size:12px;padding:6px 8px;margin-bottom:6px;" value="' + gqEsc(ss.judul) + '" placeholder="Judul sub-sub (mis: Contoh)" oninput="sementaraMateri[' + i + '].sub[' + j + '].sub[' + k + '].judul=this.value;setJudulEdMat(\'' + kk + '\',this.value,\'Sub-Sub ' + (k + 1) + '\')">' +
            '<textarea class="ed-input" rows="2" style="font-size:12px;padding:6px 8px;" placeholder="Isi materi kecil / contoh..." oninput="sementaraMateri[' + i + '].sub[' + j + '].sub[' + k + '].isi=this.value">' + gqEsc(ss.isi) + '</textarea>' +
          '</div>' +
        '</div>';
      }).join('');
      subHtml +=
        '<div style="margin-top:8px;margin-left:10px;background:#f1f5f9;border-left:3px solid #6366f1;border-radius:8px;overflow:hidden;">' +
          '<div style="display:flex;align-items:center;gap:6px;padding:7px 8px;">' +
            '<div onclick="toggleEdMat(\'' + kS + '\')" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;cursor:pointer;">' +
              '<span id="edm-arr-' + kS + '" style="color:#6366f1;font-size:11px;">' + (bukaS ? '▼' : '▶') + '</span>' +
              '<span id="edm-jdl-' + kS + '" style="font-size:12px;font-weight:800;color:#312e81;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(s.judul || 'Sub-Materi ' + (j + 1)) + '</span>' +
            '</div>' +
            '<button type="button" onclick="hapusSubMateri(' + i + ',' + j + ')" style="background:#fee2e2;color:#b91c1c;border:none;border-radius:8px;padding:4px 8px;font-weight:800;">🗑️</button>' +
          '</div>' +
          '<div id="edm-' + kS + '" data-edmbody="1" style="display:' + (bukaS ? 'block' : 'none') + ';padding:0 8px 8px;">' +
            '<input type="text" class="ed-input" style="font-weight:700;font-size:12px;padding:6px 8px;margin-bottom:6px;" value="' + gqEsc(s.judul) + '" oninput="sementaraMateri[' + i + '].sub[' + j + '].judul=this.value;setJudulEdMat(\'' + kS + '\',this.value,\'Sub-Materi ' + (j + 1) + '\')">' +
            '<textarea class="ed-input" rows="2" style="font-size:12px;padding:6px 8px;" placeholder="Isi sub-materi..." oninput="sementaraMateri[' + i + '].sub[' + j + '].isi=this.value">' + gqEsc(s.isi) + '</textarea>' +
            '<div style="margin-top:4px;display:flex;align-items:center;gap:8px;">' +
              '<label style="background:#e0e7ff;color:#312e81;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">🖼️ Gambar Sub<input type="file" accept="image/*" style="display:none;" onchange="pilihGambarMateri(this,' + i + ',' + j + ')"></label>' +
              '<button type="button" onclick="ambilGambarBankMateri(' + i + ',' + j + ')" style="background:#fce7f3;color:#9d174d;border:none;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:800;cursor:pointer;">🖼️ Dari Bank</button>' +
              prevSubImg +
            '</div>' +
            ssEd +
            '<button type="button" onclick="tambahSubSubMateri(' + i + ',' + j + ')" style="margin-top:8px;background:#ccfbf1;color:#115e59;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">➕ Tambah Sub-Sub (contoh / materi kecil)</button>' +
          '</div>' +
        '</div>';
    });

    var prevBabImg = bab.gambar
      ? '<div style="margin-top:6px;position:relative;display:inline-block;"><img src="' + bab.gambar + '" style="max-height:100px;border-radius:8px;border:1px solid #cbd5e1;"><button type="button" onclick="hapusGambarMateri(' + i + ',null)" style="position:absolute;top:-6px;right:-6px;background:#ef4444;color:#fff;border:none;border-radius:999px;width:20px;height:20px;font-size:11px;font-weight:900;">✕</button></div>'
      : '';

    var kB = 'b' + i, bukaB = !!_edMatBuka[kB];
    html +=
      '<div style="background:#fff;border:1.5px solid #cbd5e1;border-radius:12px;margin-bottom:10px;overflow:hidden;">' +
        '<div style="display:flex;align-items:center;gap:6px;padding:10px;background:#eef2ff;">' +
          '<div onclick="toggleEdMat(\'' + kB + '\')" style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;cursor:pointer;">' +
            '<span id="edm-arr-' + kB + '" style="color:#312e81;font-size:12px;">' + (bukaB ? '▼' : '▶') + '</span>' +
            '<span id="edm-jdl-' + kB + '" style="font-size:13px;font-weight:900;color:#312e81;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + gqEsc(bab.judul || 'Bagian ' + (i + 1)) + '</span>' +
            '<span style="font-size:11px;color:#64748b;white-space:nowrap;">' + (bab.sub || []).length + ' sub</span>' +
          '</div>' +
          '<button type="button" onclick="hapusBabMateri(' + i + ')" style="background:#fee2e2;color:#b91c1c;border:none;border-radius:8px;padding:5px 10px;font-weight:800;">🗑️</button>' +
        '</div>' +
        '<div id="edm-' + kB + '" data-edmbody="1" style="display:' + (bukaB ? 'block' : 'none') + ';padding:10px;">' +
          '<input type="text" class="ed-input" style="font-weight:800;font-size:13px;margin-bottom:6px;" value="' + gqEsc(bab.judul) + '" oninput="sementaraMateri[' + i + '].judul=this.value;setJudulEdMat(\'' + kB + '\',this.value,\'Bagian ' + (i + 1) + '\')">' +
          '<textarea class="ed-input" rows="2" style="font-size:12px;" placeholder="Penjelasan bagian utama (opsional)..." oninput="sementaraMateri[' + i + '].isi=this.value">' + gqEsc(bab.isi) + '</textarea>' +
          '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">' +
            '<label style="background:#e0e7ff;color:#312e81;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;">🖼️ Tambah Gambar<input type="file" accept="image/*" style="display:none;" onchange="pilihGambarMateri(this,' + i + ',null)"></label>' +
            '<button type="button" onclick="ambilGambarBankMateri(' + i + ',null)" style="background:#fce7f3;color:#9d174d;border:none;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:800;cursor:pointer;">🖼️ Dari Bank</button>' +
            '<button type="button" onclick="tambahSubMateriManual(' + i + ')" style="background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;">+ Sub-Bab (1.)</button>' +
          '</div>' +
          prevBabImg +
          subHtml +
        '</div>' +
      '</div>';
  });

  wadah.innerHTML = html;
}

function bukaModalMateriAktif() {
  var idx = 0;
  try { idx = parseInt(sessionStorage.getItem('gq_paket_aktif') || '0', 10); } catch (e) {}
  if (!daftarPaket[idx]) idx = 0;
  bukaModalMateri(idx);
}

function bukaModalMateri(idx) {
  var p = daftarPaket[idx];
  if (!p) return;
  var lama = document.getElementById('gq-modal-materi');
  if (lama) lama.remove();

  var daftarBab = Array.isArray(p.materi) ? p.materi : [];
  var isiHtml = '';

  if (daftarBab.length === 0) {
    isiHtml = '<div style="text-align:center;padding:30px 16px;color:#64748b;font-size:14px;">📭 Belum ada materi yang ditambahkan untuk kuis ini.</div>';
  } else {
    daftarBab.forEach(function(bab, i) {
      var subHtml = '';
      if (Array.isArray(bab.sub) && bab.sub.length > 0) {
        bab.sub.forEach(function(s, j) {
          var subImg = s.gambar ? '<img src="' + s.gambar + '" style="width:100%;max-height:220px;object-fit:contain;border-radius:10px;margin-top:8px;background:#f8fafc;border:1px solid #e2e8f0;">' : '';
          var teksRapi = (s.isi || '').replace(/\n/g, '<br>');
          var ssRead = (s.sub || []).map(function(ss, k) {
            return '<div style="margin-top:8px;border:1px solid #99f6e4;border-radius:10px;background:#f0fdfa;overflow:hidden;">' +
              '<button type="button" onclick="toggleBilahMateri(this)" style="width:100%;text-align:left;padding:8px 10px;background:#ccfbf1;border:none;font-weight:800;font-size:12px;color:#115e59;display:flex;align-items:center;gap:8px;"><span class="panah-mat" style="display:inline-block;transition:transform 0.2s;">▶</span><span>' + gqEsc(ss.judul || 'Sub-Sub ' + (k + 1)) + '</span></button>' +
              '<div class="isi-mat" style="display:none;padding:8px 10px;font-size:12.5px;line-height:1.6;color:#1e293b;">' + gqEsc(ss.isi || '').replace(/\n/g, '<br>') + '</div>' +
            '</div>';
          }).join('');
          subHtml +=
            '<div style="margin-top:8px;border:1px solid #e0e7ff;border-radius:12px;background:#f8fafc;overflow:hidden;">' +
              '<button type="button" onclick="toggleBilahMateri(this)" style="width:100%;text-align:left;padding:10px 12px;background:#eef2ff;border:none;font-weight:800;font-size:13px;color:#312e81;display:flex;align-items:center;gap:8px;cursor:pointer;">' +
                '<span class="panah-mat" style="display:inline-block;transition:transform 0.2s;">▶</span>' +
                '<span>' + (s.judul || 'Sub-Materi ' + (j + 1)) + '</span>' +
              '</button>' +
              '<div class="isi-mat" style="display:none;padding:10px 12px;font-size:13px;line-height:1.6;color:#1e293b;">' +
                teksRapi + subImg + ssRead +
              '</div>' +
            '</div>';
        });
      }

      var babImg = bab.gambar ? '<img src="' + bab.gambar + '" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px;margin-top:10px;background:#f8fafc;border:1px solid #e2e8f0;">' : '';
      var babTeks = (bab.isi || '').replace(/\n/g, '<br>');

      isiHtml +=
        '<div style="margin-bottom:10px;border:2px solid #c7d2fe;border-radius:16px;background:#fff;overflow:hidden;box-shadow:0 3px 10px rgba(49,46,129,0.06);">' +
          '<button type="button" onclick="toggleBilahMateri(this)" style="width:100%;text-align:left;padding:13px 14px;background:linear-gradient(135deg,#eef2ff,#e0e7ff);border:none;font-weight:900;font-size:14px;color:#1e1b4b;display:flex;align-items:center;gap:10px;cursor:pointer;">' +
            '<span class="panah-mat" style="display:inline-block;transition:transform 0.2s;color:#4f46e5;">▶</span>' +
            '<span>' + (bab.judul || 'Bagian ' + (i + 1)) + '</span>' +
          '</button>' +
          '<div class="isi-mat" style="display:none;padding:12px 14px;font-size:13.5px;line-height:1.65;color:#334155;">' +
            (babTeks ? '<div>' + babTeks + '</div>' : '') +
            babImg +
            subHtml +
          '</div>' +
        '</div>';
    });
  }

  var ov = document.createElement('div');
  ov.id = 'gq-modal-materi';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.78);backdrop-filter:blur(4px);z-index:99998;display:flex;align-items:center;justify-content:center;padding:14px;';
  ov.innerHTML =
    '<div style="width:100%;max-width:460px;max-height:86vh;background:#f8fafc;border-radius:24px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
      '<div style="padding:16px 18px;background:linear-gradient(135deg,#312e81,#4338ca);color:#fff;display:flex;align-items:center;justify-content:space-between;">' +
        '<div>' +
          '<div style="font-size:11px;opacity:0.85;font-weight:700;">📖 MATERI BELAJAR</div>' +
          '<div style="font-size:16px;font-weight:900;">' + (p.judul || 'Materi Kuis') + '</div>' +
        '</div>' +
        '<button type="button" onclick="document.getElementById(\'gq-modal-materi\').remove()" style="background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:999px;width:34px;height:34px;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '</div>' +
      '<div style="padding:14px;overflow-y:auto;flex:1;">' + isiHtml + '</div>' +
      '<div style="padding:12px 16px;background:#fff;border-top:1px solid #e2e8f0;">' +
        '<button type="button" class="gq-btn gq-btn-main" style="margin:0;" onclick="document.getElementById(\'gq-modal-materi\').remove()">✅ SELESAI MEMBACA</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(ov);
}

function toggleBilahMateri(btn) {
  var isi = btn.nextElementSibling;
  var panah = btn.querySelector('.panah-mat');
  var terbuka = isi.style.display === 'block';
  isi.style.display = terbuka ? 'none' : 'block';
  if (panah) panah.style.transform = terbuka ? 'rotate(0deg)' : 'rotate(90deg)';
}

window.addEventListener('DOMContentLoaded', function() {
  renderBeranda();
  var autoStart = false;
  try {
    if (sessionStorage.getItem('gq_auto_start') === '1') {
      sessionStorage.removeItem('gq_auto_start');
      autoStart = true;
    }
  } catch (e) {}
  tampilkanLayar(autoStart ? 'gq-start' : 'gq-home');
});


/* =====================================================
   MESIN KUIS (JANGAN DIUBAH, KECUALI ANGKA DI BARIS ATAS)
   ===================================================== */
(function () {
  'use strict';

  var MIN_T = 8;
  var MAX_T = 60;
  var FACTOR = 0.8;
  var REM_ROUNDS = 1;
  var AWAY_MIN = 3;
  var GUESS_MIN = 1.5;
  var GUESS_FRAC = 0.1;
  var KILAT_PENALTI = 3;
  var XP_PER_LV = 300;

  function str(x) { return (x === undefined || x === null) ? '' : String(x); }
  var C = window.CONFIG || {};
  var CFG = {
    judul: str(C.judul) || 'Kuis Belajar',
    mapel: str(C.mapel),
    tugas: str(C.tugas),
    target: parseInt(C.target, 10) || 0,
    jumlah: parseInt(C.jumlah, 10) || 0,
    waktu: str(C.waktu).toLowerCase(),
    mode: str(C.mode).toLowerCase(),
    kilat: str(C.kilat).toLowerCase(),
    hadiah: str(C.hadiah),
    gambar: C.gambar || {},
    bank: str(C.bank),
    kompleks: str(C.kompleks),
    bs: str(C.bs)
  };

  var KEYP = 'gq1_';
  var mem = {};
  var storageOK = true;
  var bank = [];
  var imgs = {};
  var unitMap = {};
  var unitName = {};
  var unitKey = {};
  var unitTotal = 0;
  var skipped = 0;
  var hasLevel = false;
  var S = { count: 10, time: 20, level: 'all', kilat: false, cbt: false, kTime: 60 };
  var G = null;
  var R = null;
  var endArmed = false;
  var endTimer = null;
  var toastTimer = null;
  var hiddenAt = 0;
  var SCREENS = ['gq-start', 'gq-play', 'gq-result', 'gq-report'];
  var fixedCount = 0;
  var fixedTime = 0;
  var fixedAuto = false;
  var kilatLock = 'none';
  var cbtLock = false;
  var examMode = false;
  var giftText = '';
  var fontLevel = 0;
  var soundOn = true;
  var actx = null;

  var STK = [
    { e: '🌟', n: 'Bintang', t: 0 }, { e: '🚀', n: 'Roket', t: 0 }, { e: '🦊', n: 'Rubah', t: 0 },
    { e: '🐼', n: 'Panda', t: 0 }, { e: '🐯', n: 'Harimau', t: 0 }, { e: '🦄', n: 'Unicorn', t: 0 },
    { e: '🐙', n: 'Gurita', t: 0 }, { e: '🦋', n: 'Kupu-kupu', t: 0 }, { e: '🐬', n: 'Lumba-lumba', t: 0 },
    { e: '🌈', n: 'Pelangi', t: 0 }, { e: '🍀', n: 'Semanggi', t: 0 }, { e: '🎈', n: 'Balon', t: 0 },
    { e: '🏅', n: 'Medali', t: 1 }, { e: '🎯', n: 'Tepat Sasaran', t: 1 }, { e: '💎', n: 'Berlian', t: 1 },
    { e: '🔥', n: 'Api Semangat', t: 1 }, { e: '🦉', n: 'Burung Hantu Bijak', t: 1 }, { e: '🐲', n: 'Naga', t: 1 },
    { e: '👑', n: 'Mahkota', t: 2 }, { e: '🏆', n: 'Piala', t: 2 }
  ];
  var TIER_NAME = ['Biasa', 'Langka', 'Legendaris'];
  var FS_NAME = ['Normal', 'Besar', 'Sangat besar'];
  var LV_NAME = ['Pemula', 'Penjelajah', 'Petualang', 'Pendekar', 'Jagoan', 'Pakar', 'Bintang', 'Legenda'];

  /* ---------- Util ---------- */
  function $(id) { return document.getElementById(id); }
  function setText(id, t) {
    var e = $(id);
    if (e) { e.textContent = t; }
  }
  function trim(s) { return String(s).replace(/^\s+|\s+$/g, ''); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function retrig(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').substring(0, 40);
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function fmtDate(d) {
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtDay(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmtDur(s) {
    s = Math.round(s);
    if (s < 60) { return s + ' dtk'; }
    return Math.floor(s / 60) + ' mnt ' + (s % 60) + ' dtk';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function mkCode(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
    var c = Math.abs(h).toString(36).toUpperCase();
    while (c.length < 5) { c = '0' + c; }
    return c.substring(0, 5);
  }
  function hideBlock(id, hide) {
    var el = $(id);
    if (!el) { return; }
    el.style.display = hide ? 'none' : '';
    var p = el.previousElementSibling;
    if (p && p.className && String(p.className).indexOf('gq-sublabel') >= 0) {
      p.style.display = hide ? 'none' : '';
    }
  }

  /* ---------- Penyimpanan ---------- */
  function sget(k) {
    try {
      return window.localStorage.getItem(k);
    } catch (e) {
      storageOK = false;
      return mem.hasOwnProperty(k) ? mem[k] : null;
    }
  }
  function sset(k, v) {
    try {
      window.localStorage.setItem(k, v);
      return true;
    } catch (e) {
      storageOK = false;
      mem[k] = v;
      return false;
    }
  }
  function titleKey() { return KEYP + slug(G ? G.title : CFG.judul); }

  function bumpAttempt(name, judul) {
    var key = KEYP + 'att_' + slug(judul) + '_' + slug(name);
    var o = null;
    try { o = JSON.parse(sget(key) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o.n !== 'number') { o = { n: 0, d: '', t: 0 }; }
    var today = fmtDay(new Date());
    if (o.d !== today) { o.d = today; o.t = 0; }
    o.n++;
    o.t++;
    sset(key, JSON.stringify(o));
    return o;
  }

  function mastKey(name, judul) { return KEYP + 'mst_' + slug(judul) + '_' + slug(name); }
  function loadMast(key) {
    var o = null;
    try { o = JSON.parse(sget(key) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') { o = {}; }
    if (!o.t || typeof o.t !== 'object') { o.t = {}; }
    if (!o.h || typeof o.h.length !== 'number') { o.h = []; }
    return o;
  }
  function xpKey(name) { return KEYP + 'xp_' + slug(name); }
  function lvInfo(xp) {
    var lv = 1 + Math.floor(xp / XP_PER_LV);
    var into = xp % XP_PER_LV;
    return {
      lv: lv,
      name: LV_NAME[Math.min(lv, LV_NAME.length) - 1],
      pct: Math.round(into * 100 / XP_PER_LV),
      need: XP_PER_LV - into
    };
  }

  /* ---------- Suara ---------- */
  function ensureCtx() {
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { return null; }
        actx = new AC();
      }
      if (actx.state === 'suspended' && actx.resume) { actx.resume(); }
      return actx;
    } catch (e) {
      return null;
    }
  }

  function tone(f, t0, dur, type, vol, f2) {
    var c = ensureCtx();
    if (!c) { return; }
    try {
      var o = c.createOscillator();
      var g = c.createGain();
      var t = c.currentTime + t0;
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (f2) { o.frequency.exponentialRampToValueAtTime(f2, t + dur); }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch (e) { }
  }

  function sfx(name) {
    if (!soundOn) { return; }
    if (G && G.exam && name !== 'tap' && name !== 'pick') { return; }
    if (name === 'tap') {
      tone(700, 0, 0.06, 'sine', 0.12, 520);
    } else if (name === 'pick') {
      tone(880, 0, 0.08, 'sine', 0.15, 1180);
    } else if (name === 'rem') {
      tone(392, 0, 0.16, 'triangle', 0.2);
      tone(523, 0.16, 0.16, 'triangle', 0.2);
      tone(659, 0.32, 0.28, 'triangle', 0.2);
    } else if (name === 'gift') {
      tone(784, 0, 0.12, 'triangle', 0.22);
      tone(988, 0.1, 0.12, 'triangle', 0.22);
      tone(1319, 0.2, 0.12, 'triangle', 0.22);
      tone(1568, 0.3, 0.4, 'triangle', 0.22);
    } else if (name === 'right') {
      tone(523, 0, 0.16, 'triangle', 0.22);
      tone(659, 0.08, 0.16, 'triangle', 0.22);
      tone(784, 0.16, 0.16, 'triangle', 0.22);
      tone(1047, 0.24, 0.3, 'triangle', 0.22);
    } else if (name === 'wrong') {
      tone(330, 0, 0.18, 'triangle', 0.22, 300);
      tone(247, 0.17, 0.3, 'triangle', 0.22, 200);
    } else if (name === 'timeout') {
      tone(240, 0, 0.35, 'sine', 0.2, 120);
    } else if (name === 'combo') {
      tone(988, 0.35, 0.12, 'sine', 0.16);
      tone(1319, 0.43, 0.12, 'sine', 0.16);
      tone(1760, 0.51, 0.25, 'sine', 0.16);
    } else if (name === 'win') {
      tone(523, 0, 0.14, 'triangle', 0.22);
      tone(659, 0.12, 0.14, 'triangle', 0.22);
      tone(784, 0.24, 0.14, 'triangle', 0.22);
      tone(1047, 0.36, 0.14, 'triangle', 0.22);
      tone(1319, 0.5, 0.4, 'triangle', 0.22);
    } else if (name === 'end') {
      tone(440, 0, 0.18, 'triangle', 0.2);
      tone(349, 0.18, 0.3, 'triangle', 0.2);
    }
  }

  /* ---------- Waktu otomatis ---------- */
  function countVowels(s) {
    var t = String(s).replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/gi, ' ');
    var m = t.match(/[aiueoAIUEO]/g);
    return m ? m.length : 0;
  }

  function autoTime(q) {
    var v = countVowels(q.q);
    if (q.t === 'pg') {
      v += countVowels(q.a) + countVowels(q.w[0]) + countVowels(q.w[1]) + countVowels(q.w[2]);
    } else if (q.t === 'kx') {
      v += countVowels(q.c[0]) + countVowels(q.c[1]) + countVowels(q.w[0]) + countVowels(q.w[1]);
    }
    return Math.max(MIN_T, Math.min(MAX_T, Math.round(v * FACTOR)));
  }

  /* ---------- Bank soal ---------- */
  function norm(s) { return String(s).replace(/\s+/g, ' ').toLowerCase(); }

  function decode(s) {
    return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }

  function distinct(a) {
    for (var i = 0; i < a.length; i++) {
      for (var j = i + 1; j < a.length; j++) {
        if (norm(a[i]) === norm(a[j])) { return false; }
      }
    }
    return true;
  }

  function ev(expr, vars) {
    var e = expr.replace(/[a-z]/g, function (m) {
      if (!vars.hasOwnProperty(m)) { throw new Error('var'); }
      return '(' + vars[m] + ')';
    });
    if (!/^[0-9+\-*\/().%<>=!\s]*$/.test(e)) { throw new Error('char'); }
    return Function('return (' + e + ');')();
  }

  function fmtNum(v) {
    if (typeof v !== 'number' || !isFinite(v)) { throw new Error('num'); }
    return String(Math.round(v * 100) / 100).replace('.', ',');
  }

  function subst(s, vars) {
    return s.replace(/\[([^\]]+)\]/g, function (m, x) { return fmtNum(ev(decode(x), vars)); });
  }

  function parseVars(s) {
    s = trim(decode(s || ''));
    if (!s) { return null; }
    var parts = s.split(';');
    var def = { names: [], v: {}, c: [] };
    for (var i = 0; i < parts.length; i++) {
      var part = trim(parts[i]);
      if (!part) { continue; }
      var m = part.match(/^([a-z])\s*=\s*(-?\d+)\s*\.\.\s*(-?\d+)$/);
      if (m) {
        var lo = parseInt(m[2], 10);
        var hi = parseInt(m[3], 10);
        if (hi < lo) { var tmp = lo; lo = hi; hi = tmp; }
        def.names.push(m[1]);
        def.v[m[1]] = { lo: lo, hi: hi };
        continue;
      }
      m = part.match(/^([a-z])\s*=\s*(-?\d+(?:\s*,\s*-?\d+)*)$/);
      if (m) {
        var arr = m[2].split(',');
        for (var k = 0; k < arr.length; k++) { arr[k] = parseInt(arr[k], 10); }
        def.names.push(m[1]);
        def.v[m[1]] = { list: arr };
        continue;
      }
      def.c.push(part);
    }
    return def.names.length ? def : null;
  }

  function pickVars(def) {
    var o = {};
    for (var i = 0; i < def.names.length; i++) {
      var n = def.names[i];
      var d = def.v[n];
      o[n] = d.list ? d.list[Math.floor(Math.random() * d.list.length)]
                    : d.lo + Math.floor(Math.random() * (d.hi - d.lo + 1));
    }
    return o;
  }

  function parseTF(s) {
    var x = trim(decode(s || ''));
    if (/^\[.+\]$/.test(x)) { return { expr: x.substring(1, x.length - 1) }; }
    var l = x.toLowerCase();
    if (l === 'b' || l === 'benar' || l === 'true' || l === 't') { return { v: true }; }
    if (l === 's' || l === 'salah' || l === 'false' || l === 'f') { return { v: false }; }
    return null;
  }

  function inst(it) {
    var tries = it.def ? 60 : 1;
    for (var t = 0; t < tries; t++) {
      var vars = it.def ? pickVars(it.def) : {};
      try {
        var ok = true;
        if (it.def) {
          for (var c = 0; c < it.def.c.length; c++) {
            if (!ev(it.def.c[c], vars)) { ok = false; break; }
          }
        }
        if (!ok) { continue; }
        var f = function (x) { return it.def ? subst(x, vars) : x; };
        var q = f(it.q);
        if (it.t === 'bs') {
          var tv = it.ansE ? !!ev(decode(it.ansE), vars) : it.ansV;
          return { t: 'bs', q: q, ans: tv, lv: it.lv };
        }
        if (it.t === 'kx') {
          var cc = [f(it.c[0]), f(it.c[1])];
          var ww = [f(it.w[0]), f(it.w[1])];
          if (!distinct(cc.concat(ww))) { continue; }
          return { t: 'kx', q: q, c: cc, w: ww, lv: it.lv };
        }
        var a = f(it.a);
        var w = [f(it.w[0]), f(it.w[1]), f(it.w[2])];
        if (!distinct([a, w[0], w[1], w[2]])) { continue; }
        return { t: 'pg', q: q, a: a, w: w, lv: it.lv };
      } catch (e) { }
    }
    return null;
  }

  function parseImages() {
    for (var k in CFG.gambar) {
      if (CFG.gambar.hasOwnProperty(k)) {
        var key = String(k).toLowerCase().replace(/[^a-z0-9_\-]/g, '');
        if (key && CFG.gambar[k]) { imgs[key] = String(CFG.gambar[k]); }
      }
    }
    if (window.Bank) {
      var bm = window.Bank.gambarPeta();
      for (var bk in bm) { var bkey = String(bk).toLowerCase().replace(/[^a-z0-9_\-]/g, ''); if (bkey && !imgs[bkey]) imgs[bkey] = String(bm[bk]); }
    }
  }

  function assignUnit(gslug, gname) {
    if (gslug && unitMap[gslug]) { return unitMap[gslug]; }
    unitTotal++;
    if (gslug) {
      unitMap[gslug] = unitTotal;
      unitName[unitTotal] = gname;
    }
    return unitTotal;
  }

  function parseField(text, type) {
    var raw = str(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var lines = raw.split(/\r?\n/);
    var seen = {};
    for (var i = 0; i < lines.length; i++) {
      var ln = trim(lines[i]);
      if (!ln || ln.charAt(0) === '#') { continue; }
      var p = ln.split('|');
      for (var k = 0; k < p.length; k++) { p[k] = trim(p[k]); }
      var gname = trim(p[type === 'bs' ? 3 : 6] || '');
      var imgName = '';
      var mm = p[0].match(/@([A-Za-z0-9_\-]+)/);
      if (mm) {
        imgName = mm[1].toLowerCase();
        p[0] = trim(p[0].replace(mm[0], ' '));
      }
      var it = null;
      var li = 5;
      if (type === 'bs') {
        if (p.length < 2 || !p[0] || !p[1]) { skipped++; continue; }
        var tf = parseTF(p[1]);
        if (!tf) { skipped++; continue; }
        it = { t: 'bs', q: p[0], ansV: tf.v, ansE: tf.expr || '' };
        li = 2;
      } else {
        if (p.length < 5 || !p[0] || !p[1] || !p[2] || !p[3] || !p[4]) { skipped++; continue; }
        if (type === 'kx') { it = { t: 'kx', q: p[0], c: [p[1], p[2]], w: [p[3], p[4]] }; }
        else { it = { t: 'pg', q: p[0], a: p[1], w: [p[2], p[3], p[4]] }; }
      }
      if (imgName) {
        if (!imgs[imgName]) { skipped++; continue; }
        it.img = imgs[imgName];
      }
      var tl = (p[li] || '').toLowerCase();
      var lv = 0;
      if (tl === '1' || tl === 'mudah') { lv = 1; }
      else if (tl === '2' || tl === 'sedang') { lv = 2; }
      else if (tl === '3' || tl === 'sulit') { lv = 3; }
      it.lv = lv;
      it.g = slug(gname);
      it.gn = gname;
      it.def = parseVars(p[li + 2] || '');
      if (!inst(it)) { skipped++; continue; }
      if (!it.def) {
        var key = type + '|' + norm(p[0]) + '|' + norm(p[1]) + '|' + norm(p[2] || '') + '|' + imgName;
        if (seen[key]) { continue; }
        seen[key] = 1;
      }
      /* Baris sudah valid: baru sekarang dibuatkan nomor soal, supaya tidak ada nomor hantu
         dari baris rusak / duplikat di laporan "Hasil per soal". */
      var uno = assignUnit(slug(gname), gname);
      if (!unitKey[uno]) {
        var gs = slug(gname);
        unitKey[uno] = gs ? ('g_' + gs) : ('q_' + mkCode(type + norm(p[0])));
      }
      it.u = uno;
      if (lv) { hasLevel = true; }
      bank.push(it);
    }
  }

  function parseBank() {
      bank = []; unitMap = {}; unitName = {}; unitKey = {}; unitTotal = 0; skipped = 0; hasLevel = false;
    parseImages();
    parseField(CFG.bank, 'pg');
    parseField(CFG.kompleks, 'kx');
    parseField(CFG.bs, 'bs');
  }

  function units() {
    var map = {};
    var out = [];
    for (var i = 0; i < bank.length; i++) {
      var it = bank[i];
      if (!(S.level === 'all' || it.lv === 0 || String(it.lv) === S.level)) { continue; }
      if (it.g) {
        var key = 'g_' + it.g;
        if (!map[key]) { map[key] = []; out.push(map[key]); }
        map[key].push(it);
      } else {
        out.push([it]);
      }
    }
    return out;
  }

  /* ---------- Pengaturan ---------- */
  function chips(id, items, sel, onPick) {
    var box = $(id);
    box.innerHTML = '';
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gq-chip' + (String(it.v) === String(sel) ? ' gq-chip-on' : '');
        b.textContent = it.l;
        b.addEventListener('click', function () { onPick(it.v); });
        box.appendChild(b);
      })(items[i]);
    }
  }

  function renderKilat() {
    var box = $('gq-kilat-box');
    if (!box) { return; }
    if (kilatLock === 'off') { S.kilat = false; }
    if (cbtLock) {
      S.cbt = true; S.kilat = false;
      $('gq-mode-chips').innerHTML = '<b>Mode CBT</b>';
    } else if (kilatLock === 'on') {
      S.cbt = false;
      $('gq-mode-chips').innerHTML = '<b>⚡ Mode Kilat</b>';
      $('gq-ktime-chips').innerHTML = '<b>' + S.kTime + ' detik</b>';
    } else {
      var md = [{ v: 'normal', l: 'Normal' }];
      if (kilatLock !== 'off') { md.push({ v: 'kilat', l: '⚡ Kilat' }); }
      md.push({ v: 'cbt', l: 'CBT' });
      chips('gq-mode-chips', md, S.kilat ? 'kilat' : (S.cbt ? 'cbt' : 'normal'),
        function (v) { S.kilat = (v === 'kilat'); S.cbt = (v === 'cbt'); refreshSettings(); });
      chips('gq-ktime-chips', [{ v: 30, l: '30 dtk' }, { v: 60, l: '60 dtk' }, { v: 90, l: '90 dtk' }, { v: 120, l: '120 dtk' }],
        S.kTime, function (v) { S.kTime = v; refreshSettings(); });
    }
    $('gq-ktime-row').style.display = S.kilat ? '' : 'none';
    hideBlock('gq-count-chips', S.kilat);
    hideBlock('gq-time-chips', S.kilat);
  }

  function refreshSettings() {
    renderKilat();
    var n = units().length;
    var base = [5, 10, 15, 20, 30];
    var items = [];
    var i;
    for (i = 0; i < base.length; i++) {
      if (base[i] < n) { items.push({ v: base[i], l: String(base[i]) }); }
    }
    if (n > 0) { items.push({ v: n, l: 'Semua (' + n + ')' }); }
    if (n > 0) {
      var pick = items[0].v;
      for (i = 0; i < items.length; i++) {
        if (items[i].v <= S.count) { pick = items[i].v; }
      }
      S.count = pick;
    }
    chips('gq-count-chips', items, S.count, function (v) { S.count = v; refreshSettings(); });
    chips('gq-time-chips', [
      { v: 'auto', l: 'Otomatis' }, { v: 10, l: '10 dtk' }, { v: 15, l: '15 dtk' }, { v: 20, l: '20 dtk' }, { v: 30, l: '30 dtk' }
    ], S.time, function (v) { S.time = v; refreshSettings(); });
    $('gq-level-row').style.display = hasLevel ? 'block' : 'none';
    chips('gq-level-chips', [
      { v: 'all', l: 'Semua' }, { v: '1', l: 'Mudah' }, { v: '2', l: 'Sedang' }, { v: '3', l: 'Sulit' }
    ], S.level, function (v) { S.level = v; refreshSettings(); });
    var lockMsg = '';
    if (fixedCount > 0 && n > 0) {
      S.count = Math.min(fixedCount, n);
      $('gq-count-chips').innerHTML = '<b>' + S.count + ' soal</b>';
      lockMsg = ' Jumlah soal ditetapkan guru.';
    }
    if (fixedAuto) {
      S.time = 'auto';
      $('gq-time-chips').innerHTML = '<b>Otomatis</b>';
      lockMsg += ' Waktu ditetapkan guru.';
    } else if (fixedTime > 0) {
      S.time = fixedTime;
      $('gq-time-chips').innerHTML = '<b>' + S.time + ' detik</b>';
      lockMsg += ' Waktu ditetapkan guru.';
    }
    if (S.cbt) {
      lockMsg += ' Mode CBT: bebas pindah soal, bisa tandai ragu-ragu. Waktu total = jumlah soal × waktu tiap soal.';
    } else if (S.kilat) {
      lockMsg += ' ⚡ Mode kilat: jawab sebanyak mungkin dalam ' + S.kTime + ' detik. Jawaban salah mengurangi ' + KILAT_PENALTI + ' detik.';
    } else if (S.time === 'auto') {
      lockMsg += ' Waktu otomatis: tergantung panjang soal dan pilihan.';
    }
    if (examMode) {
      lockMsg += ' 📝 Mode ujian: tanpa feedback benar/salah dan tanpa remedial.';
    }
    setText('gq-pool-info', n + ' soal unik tersedia untuk pilihan ini.' + lockMsg);
    var w = '';
    if (n === 0) { w = 'Belum ada soal yang valid. Periksa bagian CONFIG di script.js.'; }
    else if (skipped > 0) { w = skipped + ' baris soal tidak valid dan diabaikan.'; }
    setText('gq-warn', w);
    $('gq-btn-start').disabled = (n === 0);
    setText('gq-storage-note', storageOK ? '' : 'Penyimpanan perangkat tidak tersedia. Skor terbaik, riwayat, koleksi, level, dan jumlah percobaan tidak akan tersimpan.');
    var best = parseInt(sget(titleKey() + '_best'), 10) || 0;
    setText('gq-best-start', best > 0 ? '🏆 Skor terbaikmu: ' + best : '');
  }

  /* ---------- Layar ---------- */
  function show(id) {
    for (var i = 0; i < SCREENS.length; i++) {
      $(SCREENS[i]).classList.remove('gq-active');
    }
    $(id).classList.add('gq-active');
    try { window.scrollTo(0, 0); } catch (e) { }
  }

  function toast(t) {
    var el = $('gq-toast');
    el.textContent = t;
    el.classList.add('gq-toast-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('gq-toast-on'); }, 2600);
  }

  /* ---------- Pencatat keluar aplikasi ---------- */
  function onHide() {
    if (hiddenAt || !G || G.done) { return; }
    hiddenAt = Date.now();
  }

  function onShow() {
    if (!hiddenAt) { return; }
    var away = (Date.now() - hiddenAt) / 1000;
    hiddenAt = 0;
    if (!G || G.done) { return; }
    if (away >= AWAY_MIN) {
      G.outN++;
      G.outT += away;
      toast('Kamu sempat keluar dari kuis (' + fmtDur(away) + '). Tetap fokus ya!');
    }
  }

  /* ---------- Timer ---------- */
  function clearTimers() {
    if (!G) { return; }
    if (G.timerId) { clearInterval(G.timerId); G.timerId = null; }
    if (G.nextId) { clearTimeout(G.nextId); G.nextId = null; }
    if (G.scId) { clearInterval(G.scId); G.scId = null; }
  }

  function timerUI(left) {
    var tot = (G.kilat || G.cbt) ? G.kTotal : G.qt;
    var pct = Math.max(0, Math.min(100, left / tot * 100));
    var f = $('gq-timer-fill');
    f.style.width = pct + '%';
    f.className = 'gq-timer-fill' + (pct <= 25 ? ' gq-danger-t' : (pct <= 50 ? ' gq-warn-t' : ''));
    var s = Math.ceil(Math.max(0, left));
    setText('gq-timer-text', G.cbt ? Math.floor(s / 60) + ':' + pad(s % 60) : String(s));
  }

  function kilatLeft() {
    return Math.max(0, (G.kEnd - Date.now()) / 1000);
  }

  function tick() {
    if (!G) { return; }
    if (G.kilat || G.cbt) {
      if (G.done) { return; }
      var kl = (G.kEnd - Date.now()) / 1000;
      if (kl <= 0) {
        timerUI(0);
        if (G.cbt) { cbtSubmit(); } else { endKilat(); }
        return;
      }
      timerUI(kl);
      return;
    }
    if (G.locked) { return; }
    var left = G.qt - (Date.now() - G.t0) / 1000;
    if (left <= 0) {
      timerUI(0);
      onTimeout();
      return;
    }
    timerUI(left);
  }

  function startTimer() {
    if (G.timerId) { clearInterval(G.timerId); }
    G.t0 = Date.now();
    timerUI((G.kilat || G.cbt) ? kilatLeft() : G.qt);
    G.timerId = setInterval(tick, 100);
  }

  function stopTimer() {
    if (G.timerId) { clearInterval(G.timerId); G.timerId = null; }
  }

function stopTimer() {
  if (G.timerId) { clearInterval(G.timerId); }
  G.timerId = null;
}

function hentikanSemuaTimer() {
  /* Hentikan & buang sesi kuis yang sedang berjalan sepenuhnya */
  if (G) {
    clearTimers();
    G.done = true;
    G.locked = true;
  }
  G = null;
  hiddenAt = 0;
  try { disarmEnd(); } catch (e) { }
  var cf = document.getElementById('gq-confetti');
  if (cf) { cf.innerHTML = ''; }
  if (typeof _bersihG4 === 'function') {
    _bersihG4();
  }
}
/* Dibuka ke global supaya menu Pause / navigasi lain bisa memanggilnya */
window.hentikanSemuaTimer = hentikanSemuaTimer;

/* Pengaman: kuis tidak mungkin berjalan di layar Identitas / Beranda.
   Kalau masih ada sesi menggantung di sana, buang. */
setInterval(function () {
  if (!G || G.done) { return; }
  var st = document.getElementById('gq-start');
  var hm = document.getElementById('gq-home');
  var diIdentitas = st && st.classList.contains('gq-active');
  var diBeranda = hm && hm.classList.contains('gq-active');
  if (diIdentitas || diBeranda) { hentikanSemuaTimer(); }
}, 400);

  function endKilat() {
    if (!G || G.done) { return; }
    G.locked = true;
    stopTimer();
    finish(false);
  }

  /* ---------- Skor ---------- */
  function calc(left, streak) {
    var base = 100;
    var spd = Math.round(50 * left / G.qt);
    var stk = streak >= 2 ? Math.min((streak - 1) * 10, 50) : 0;
    var mult = streak >= 10 ? 2 : (streak >= 5 ? 1.5 : (streak >= 3 ? 1.25 : 1));
    var cmb = Math.round((base + spd) * (mult - 1));
    return { base: base, spd: spd, stk: stk, cmb: cmb, mult: mult, total: base + spd + stk + cmb };
  }

  function animateScore(from, to) {
    var i = 0;
    var steps = 14;
    if (G.scId) { clearInterval(G.scId); }
    G.scId = setInterval(function () {
      i++;
      setText('gq-score', String(Math.round(from + (to - from) * i / steps)));
      if (i >= steps) { clearInterval(G.scId); G.scId = null; }
    }, 30);
  }

  function hud(lastBonus, mult) {
    setText('gq-correct', String(G.correct));
    setText('gq-streak', String(G.streak));
    setText('gq-bonus', '+' + lastBonus);
    var c = $('gq-combo');
    c.textContent = 'x' + mult;
    if (mult > 1) { c.classList.add('gq-on'); retrig(c, 'gq-on'); }
    else { c.classList.remove('gq-on'); }
  }

  function curQ() { return G.phase === 'rem' ? G.remList[G.remIdx] : G.list[G.idx]; }
  function curNo() { return G.phase === 'rem' ? G.remIdx : G.idx; }
  function curTotal() { return G.phase === 'rem' ? G.remList.length : G.total; }

  function progress(n) {
    var tot = curTotal();
    $('gq-progress-fill').style.width = (tot ? n / tot * 100 : 0) + '%';
  }

  function burst() {
    var box = $('gq-burst');
    box.innerHTML = '';
    var em = ['⭐', '✨', '🌟', '⭐', '✨', '🌟', '⭐', '✨'];
    for (var i = 0; i < em.length; i++) {
      var s = document.createElement('i');
      var ang = (Math.PI * 2 * i) / em.length;
      var d = 60 + Math.random() * 40;
      s.textContent = em[i];
      s.style.setProperty('--dx', Math.round(Math.cos(ang) * d) + 'px');
      s.style.setProperty('--dy', Math.round(Math.sin(ang) * d) + 'px');
      box.appendChild(s);
    }
  }

  function feedback(text, cls, detail) {
    var t = $('gq-fb-text');
    t.textContent = text;
    t.className = 'gq-fb-text ' + cls;
    setText('gq-breakdown', detail || '');
  }

  function scheduleNext(ms) {
    G.nextId = setTimeout(function () {
      G.nextId = null;
      if (G.phase === 'rem') { G.remIdx++; } else { G.idx++; }
      showQuestion();
    }, ms);
  }

  /* ---------- Remedial otomatis ---------- */
  function makeRemList(refs) {
    var out = [];
    for (var i = 0; i < refs.length; i++) {
      var ref = refs[i];
      var cands = [];
      for (var j = 0; j < ref.grp.length; j++) {
        if (ref.grp[j] !== ref.src || ref.grp.length === 1) { cands.push(ref.grp[j]); }
      }
      var src = cands[Math.floor(Math.random() * cands.length)];
      var made = inst(src);
      if (!made) { src = ref.src; made = inst(src); }
      if (!made) { continue; }
      made.u = src.u;
      made.gn = src.gn;
      made.img = src.img || '';
      made.src = src;
      made.grp = ref.grp;
      made.root = ref.root;
      out.push(made);
    }
    return shuffle(out);
  }

  function beginRemedial() {
    if (REM_ROUNDS < 1 || G.exam || G.kilat) { return false; }
    var refs = [];
    for (var i = 0; i < G.miss.length; i++) {
      var m = G.miss[i];
      if ((m.why === 'salah' || m.why === 'tidak terjawab') && m.ref) { refs.push(m.ref); }
    }
    if (!refs.length) { return false; }
    G.remTotal = refs.length;
    G.remRound = 0;
    startRemRound(refs);
    return true;
  }

  function startRemRound(refs) {
    G.remRound++;
    G.remList = makeRemList(refs);
    G.remIdx = 0;
    G.remStill = [];
    G.phase = 'rem';
    if (!G.remList.length) { finish(false); return; }
    showRemIntro();
  }

  function showRemIntro() {
    G.locked = true;
    stopTimer();
    var n = G.remList.length;
    $('gq-qtext').innerHTML = '<div class="gq-rem-intro">🔁 Waktunya remedial!<span>Ulangi ' + n +
      ' soal yang tadi belum tepat. Tidak ada skor tambahan, tetapi wajib dikerjakan.</span></div>';
    for (var i = 0; i < 4; i++) {
      var b = $('gq-opt-' + i);
      b.className = 'gq-opt gq-hide';
      b.disabled = true;
    }
    var ok = $('gq-btn-ok');
    if (ok) { ok.style.display = 'none'; }
    var tp = $('gq-qtype');
    if (tp) {
      tp.textContent = '🔁 REMEDIAL';
      tp.className = 'gq-qtype gq-qt-rem';
    }
    var qc = document.querySelector('#gq-play .gq-qcard');
    if (qc) { qc.className = 'gq-qcard gq-qc-rem'; }
    setText('gq-qno', '🔁 Remedial');
    $('gq-progress-fill').style.width = '0%';
    setText('gq-timer-text', '–');
    $('gq-timer-fill').style.width = '100%';
    $('gq-timer-fill').className = 'gq-timer-fill';
    $('gq-fb-text').textContent = '';
    $('gq-fb-text').className = 'gq-fb-text';
    setText('gq-breakdown', '');
    sfx('rem');
    G.nextId = setTimeout(function () {
      G.nextId = null;
      showQuestion();
    }, 2800);
  }

  function endRemRound() {
    var still = G.remStill;
    G.remStill = [];
    if (still.length && G.remRound < REM_ROUNDS) {
      startRemRound(still);
      return;
    }
    finish(false);
  }

  /* ---------- Alur soal ---------- */
  var TYPE_LABEL = { pg: '☝️ Pilih 1 jawaban', kx: '✌️ Pilih 2 jawaban', bs: '⚖️ Benar atau Salah?' };

  function addImg(host, src) {
    var box = document.createElement('div');
    box.className = 'gq-imgbox';
    var im = document.createElement('img');
    im.alt = 'Gambar soal';
    im.onerror = function () { box.style.display = 'none'; };
    im.src = src;
    box.appendChild(im);
    host.insertBefore(box, host.firstChild);
  }

  function showQuestion() {
    if (!G || G.done) { return; }
    clearTimers();
    var rem = (G.phase === 'rem');
    if (G.kilat && !rem && Date.now() >= G.kEnd) { endKilat(); return; }
    if (!rem && G.idx >= G.total) {
      if (beginRemedial()) { return; }
      finish(false);
      return;
    }
    if (rem && G.remIdx >= G.remList.length) { endRemRound(); return; }
    var q = curQ();
    G.locked = false;
    G.ct = q.t;
    G.sel = [];
    G.qt = (G.time === 'auto') ? autoTime(q) : G.time;
    var opts = optsOf(q);
    G.cur = opts;
    if (rem) { setText('gq-qno', '🔁 ' + (G.remIdx + 1) + '/' + G.remList.length); }
    else if (G.kilat) { setText('gq-qno', '⚡ ' + (G.idx + 1)); }
    else { setText('gq-qno', (G.idx + 1) + '/' + G.total); }
    progress(curNo());
    drawQ(q, opts, rem);
    var ok = $('gq-btn-ok');
    if (ok) {
      ok.style.display = (q.t === 'kx') ? 'block' : 'none';
      ok.disabled = true;
      ok.textContent = 'Pilih 2 jawaban (0/2)';
    }
    $('gq-fb-text').textContent = '';
    $('gq-fb-text').className = 'gq-fb-text';
    setText('gq-breakdown', '');
    $('gq-banner').classList.remove('gq-show');
    startTimer();
  }

  function optsOf(q) {
    if (q.t === 'bs') { return [{ h: 'BENAR', ok: q.ans === true }, { h: 'SALAH', ok: q.ans === false }]; }
    if (q.t === 'kx') { return shuffle([{ h: q.c[0], ok: true }, { h: q.c[1], ok: true }, { h: q.w[0], ok: false }, { h: q.w[1], ok: false }]); }
    return shuffle([{ h: q.a, ok: true }, { h: q.w[0], ok: false }, { h: q.w[1], ok: false }, { h: q.w[2], ok: false }]);
  }

  function drawQ(q, opts, rem) {
    var qtEl = $('gq-qtext');
    qtEl.innerHTML = q.q;
    if (q.img) { addImg(qtEl, q.img); }
    var tp = $('gq-qtype');
    if (tp) {
      tp.textContent = (rem ? '🔁 Remedial · ' : '') + TYPE_LABEL[q.t];
      tp.className = 'gq-qtype ' + (rem ? 'gq-qt-rem' : 'gq-qt-' + q.t);
    }
    var qc = document.querySelector('#gq-play .gq-qcard');
    if (qc) { qc.className = 'gq-qcard gq-qc-' + (rem ? 'rem' : q.t); }
    for (var i = 0; i < 4; i++) {
      var b = $('gq-opt-' + i);
      var cls = 'gq-opt';
      if (i >= opts.length) { cls += ' gq-hide'; }
      else if (q.t === 'bs') { cls += (i === 0 ? ' gq-opt-t' : ' gq-opt-f'); }
      b.className = cls;
      b.disabled = false;
      b.querySelector('.gq-letter').textContent = (q.t === 'bs') ? (i === 0 ? '✔' : '✖') : 'ABCD'.charAt(i);
      b.querySelector('.gq-otext').innerHTML = (i < opts.length) ? opts[i].h : '';
    }
  }

  function lockOptions(list, cls) {
    for (var i = 0; i < 4; i++) {
      var b = $('gq-opt-' + i);
      b.disabled = true;
      b.classList.remove('gq-sel');
      if (list.indexOf(i) >= 0) { b.classList.add(cls); }
      else { b.classList.add('gq-dim'); }
    }
  }

  function toggleSel(i) {
    if (!G || G.locked) { return; }
    var k = G.sel.indexOf(i);
    if (k >= 0) {
      G.sel.splice(k, 1);
      sfx('tap');
    } else {
      if (G.sel.length >= 2) { G.sel.shift(); }
      G.sel.push(i);
      sfx('pick');
    }
    for (var j = 0; j < 4; j++) {
      var b = $('gq-opt-' + j);
      if (G.sel.indexOf(j) >= 0) { b.classList.add('gq-sel'); }
      else { b.classList.remove('gq-sel'); }
    }
    var ok = $('gq-btn-ok');
    if (ok) {
      ok.disabled = (G.sel.length !== 2);
      ok.textContent = (G.sel.length === 2) ? 'JAWAB ✔' : 'Pilih 2 jawaban (' + G.sel.length + '/2)';
    }
  }

  function choose(i) {
    if (!G || G.done || G.locked) { return; }
    if (G.cbt) { cbtPick(i); return; }
    if (G.ct === 'kx') { toggleSel(i); return; }
    resolve(G.cur[i].ok, [i]);
  }

  function confirmKx() {
    if (!G || G.done || G.locked || G.ct !== 'kx' || G.sel.length !== 2) { return; }
    var ok = G.cur[G.sel[0]].ok && G.cur[G.sel[1]].ok;
    resolve(ok, G.sel.slice());
  }

  function addMiss(why) {
    var q = G.list[G.idx];
    G.miss.push({ n: G.idx + 1, u: q.u, gn: q.gn || '', why: why, ref: q });
  }

  function resolveRem(isOk, chosen, el) {
    var q = curQ();
    G.remTime += el;
    if (isOk) {
      G.fixed[q.u] = true;
      lockOptions(chosen, 'gq-right');
      burst();
      sfx('right');
      feedback('Bagus!', 'gq-ok', 'Remedial: tanpa skor tambahan');
    } else {
      G.remStill.push(q);
      lockOptions(chosen, 'gq-wrong');
      sfx('wrong');
      feedback('Coba pelajari lagi!', 'gq-bad', 'Remedial: tanpa skor tambahan');
    }
    progress(curNo() + 1);
    scheduleNext(1300);
  }

  function resolve(isOk, chosen) {
    G.locked = true;
    stopTimer();
    var okb = $('gq-btn-ok');
    if (okb) { okb.style.display = 'none'; }
    var el = G.kilat ? (Date.now() - G.t0) / 1000 : Math.min(G.qt, (Date.now() - G.t0) / 1000);
    if (G.phase === 'rem') { resolveRem(isOk, chosen, el); return; }
    var left = Math.max(0, G.qt - el);
    var qm = curQ();
    G.tAns += el;
    G.tAll += el;
    G.answered++;
    G.rAll += Math.min(1.5, el / G.qt);
    if (el < Math.max(GUESS_MIN, G.qt * GUESS_FRAC)) {
      G.guess++;
      G.guessU.push(qm.u);
    }
    var delay = 1300;
    if (isOk) {
      G.res[qm.u] = 'B';
      G.correct++;
      G.streak++;
      if (G.streak > G.maxStreak) { G.maxStreak = G.streak; }
      var c = calc(left, G.streak);
      var before = G.score;
      G.score += c.total;
      G.spd += c.spd;
      G.stk += c.stk;
      G.cmb += c.cmb;
      G.tCor += el;
      G.rCor += Math.min(1, el / G.qt);
      if (left / G.qt >= 0.7) { G.fast++; }
      if (!G.exam) {
        lockOptions(chosen, 'gq-right');
        burst();
        sfx('right');
        var fl = $('gq-float');
        fl.textContent = '+' + c.total;
        retrig(fl, 'gq-pop');
        animateScore(before, G.score);
        hud(c.total, c.mult);
        feedback(left / G.qt >= 0.5 ? 'Excellent!' : 'Good Job!', 'gq-ok',
          c.base + ' dasar + ' + c.spd + ' cepat + ' + c.stk + ' streak + ' + c.cmb + ' combo');
        var msg = { 2: 'Nice Streak!', 3: 'Great Combo!', 5: 'Super Streak!', 10: 'Perfect Champion!' }[G.streak];
        if (msg) {
          var bn = $('gq-banner');
          bn.textContent = '🔥 ' + msg;
          retrig(bn, 'gq-show');
          sfx('combo');
          delay = 1800;
        }
      }
    } else {
      G.res[qm.u] = 'S';
      G.wrong++;
      G.streak = 0;
      addMiss('salah');
      if (G.kilat) { G.kEnd -= KILAT_PENALTI * 1000; }
      if (!G.exam) {
        lockOptions(chosen, 'gq-wrong');
        sfx('wrong');
        hud(0, 1);
        feedback(G.wrong % 2 === 1 ? 'Try Again!' : 'Keep Learning!', 'gq-bad',
          'Streak kembali ke 0' + (G.kilat ? ' · -' + KILAT_PENALTI + ' detik' : ''));
      }
    }
    if (G.exam) {
      lockOptions(chosen, 'gq-picked');
      feedback('Jawaban tersimpan ✓', 'gq-neutral', '');
      sfx('pick');
      delay = 800;
    }
    if (G.kilat) {
      delay = Math.min(delay, 700);
      timerUI(kilatLeft());
    }
    progress(G.idx + 1);
    scheduleNext(delay);
  }

  function onTimeout() {
    if (!G || G.done || G.locked) { return; }
    G.locked = true;
    stopTimer();
    var okb = $('gq-btn-ok');
    if (okb) { okb.style.display = 'none'; }
    if (G.phase === 'rem') {
      G.remTime += G.qt;
      G.remStill.push(curQ());
      lockOptions([], '');
      sfx('timeout');
      feedback('Waktu habis!', 'gq-bad', 'Remedial: tanpa skor tambahan');
      progress(curNo() + 1);
      scheduleNext(1300);
      return;
    }
    G.un++;
    G.tAll += G.qt;
    G.rAll += 1;
    G.streak = 0;
    G.res[curQ().u] = 'T';
    addMiss('tidak terjawab');
    lockOptions([], '');
    sfx('timeout');
    if (G.exam) {
      feedback('Waktu habis', 'gq-neutral', '');
    } else {
      hud(0, 1);
      feedback('Keep Learning!', 'gq-bad', 'Waktu habis, tidak ada poin');
    }
    progress(G.idx + 1);
    scheduleNext(1300);
  }

  /* ---------- Mode CBT: grid nomor, sebelumnya/berikutnya, ragu-ragu, satu waktu total ---------- */
  function cbtBuild() {
    var play = $('gq-play'), nav = $('gq-cbt-nav');
    if (!nav) {
      nav = document.createElement('div');
      nav.id = 'gq-cbt-nav';
      nav.innerHTML = '<div class="cbt-in"><div class="cbt-head"><b>Nomor Soal</b><button type="button" class="cbt-x">Tutup</button></div>' +
        '<div id="cbt-grid" class="cbt-grid"></div>' +
        '<div class="cbt-leg"><span><i class="cbt-k-a"></i>Dijawab</span><span><i class="cbt-k-r"></i>Ragu</span><span><i></i>Kosong</span></div></div>';
      play.appendChild(nav);
      var bar = document.createElement('div');
      bar.id = 'gq-cbt-bar';
      bar.innerHTML = '<button type="button" id="cbt-prev">‹ Sebelumnya</button><button type="button" id="cbt-ragu">Ragu-ragu</button>' +
        '<button type="button" id="cbt-list">Nomor <span id="cbt-list-n"></span></button><button type="button" id="cbt-next">Berikutnya ›</button>';
      play.insertBefore(bar, $('gq-fb'));
      $('cbt-prev').onclick = function () { cbtGo(G.idx - 1); };
      $('cbt-next').onclick = function () { if (G.idx < G.total - 1) { cbtGo(G.idx + 1); } else { onEnd(); } };
      $('cbt-ragu').onclick = function () { G.ans[G.idx].r = !G.ans[G.idx].r; cbtPaint(); };
      $('cbt-list').onclick = function () { nav.classList.add('cbt-open'); };
      nav.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-i]');
        if (b) { cbtGo(+b.dataset.i); }
        if (b || e.target === nav || e.target.className === 'cbt-x') { nav.classList.remove('cbt-open'); }
      });
    }
    var h = '';
    for (var i = 0; i < G.total; i++) { h += '<button type="button" data-i="' + i + '">' + (i + 1) + '</button>'; }
    $('cbt-grid').innerHTML = h;
  }

  function cbtGo(i) {
    if (!G || G.done || i < 0 || i >= G.total) { return; }
    G.idx = i;
    G.ct = G.list[i].t;
    G.cur = G.ans[i].o;
    G.locked = false;
    disarmEnd();
    setText('gq-qno', (i + 1) + '/' + G.total);
    drawQ(G.list[i], G.cur, false);
    cbtPaint();
  }

  function cbtDone(i) { return G.ans[i].s.length >= (G.list[i].t === 'kx' ? 2 : 1); }

  function cbtPaint() {
    var a = G.ans[G.idx], n = 0, bs = $('cbt-grid').children, i;
    for (i = 0; i < 4; i++) { $('gq-opt-' + i).classList.toggle('gq-picked', a.s.indexOf(i) >= 0); }
    for (i = 0; i < G.total; i++) {
      if (cbtDone(i)) { n++; }
      bs[i].className = (cbtDone(i) ? 'cbt-a' : '') + (G.ans[i].r ? ' cbt-r' : '') + (i === G.idx ? ' cbt-cur' : '');
    }
    $('cbt-ragu').classList.toggle('on', a.r);
    $('cbt-prev').disabled = (G.idx === 0);
    setText('cbt-next', G.idx === G.total - 1 ? 'Selesai' : 'Berikutnya ›');
    setText('cbt-list-n', n + '/' + G.total);
  }

  function cbtPick(i) {
    var a = G.ans[G.idx], k = a.s.indexOf(i);
    if (G.ct === 'kx') {
      if (k >= 0) { a.s.splice(k, 1); } else { if (a.s.length >= 2) { a.s.shift(); } a.s.push(i); }
    } else { a.s = (k >= 0) ? [] : [i]; }
    sfx('pick');
    cbtPaint();
  }

  function cbtSubmit() {
    if (!G || G.done) { return; }
    stopTimer();
    G.locked = true;
    var el = (Math.min(Date.now(), G.kEnd) - G.kStart) / 1000, fr = Math.min(1, el / G.kTotal);
    for (var i = 0; i < G.total; i++) {
      var q = G.list[i], a = G.ans[i];
      if (!cbtDone(i)) {
        G.un++; G.res[q.u] = 'T';
        G.miss.push({ n: i + 1, u: q.u, gn: q.gn || '', why: 'tidak terjawab', ref: q });
      } else if (a.s.every(function (k) { return a.o[k].ok; })) {
        G.correct++; G.score += 100; G.res[q.u] = 'B';
      } else {
        G.wrong++; G.res[q.u] = 'S';
        G.miss.push({ n: i + 1, u: q.u, gn: q.gn || '', why: 'salah', ref: q });
      }
    }
    G.answered = G.correct + G.wrong;
    G.tAns = G.tAll = el;
    G.rAll = G.answered * fr;
    G.rCor = G.correct * fr;
    $('gq-play').classList.remove('gq-cbt');
    finish(false);
  }

  /* ---------- Mulai ---------- */
  function startGame() {
    var name = trim($('gq-name').value);
    if (!name) {
      setText('gq-warn', 'Isi nama dulu ya.');
      try { $('gq-name').focus(); } catch (e) { }
      return;
    }
    var u = units();
    if (!u.length) { return; }
    var kelas = trim($('gq-kelas').value);
    var judul = CFG.judul;
    sset(KEYP + 'name', name);
    sset(KEYP + 'kelas', kelas);
    var att = bumpAttempt(name, judul);
    if (G) { clearTimers(); }
    var n = S.kilat ? u.length : Math.min(S.count, u.length);
    var list = [];
    var order = shuffle(u.slice());
    /* Ingatan varian terakhir per siswa & kuis: soal satu grup tidak mengulang varian yang sama
       dengan percobaan sebelumnya (mencegah testing effect). */
    var lvKey = KEYP + 'lv_' + mkCode(norm(name) + '|' + judul);
    var lvMap = {};
    try { lvMap = JSON.parse(sget(lvKey) || '{}') || {}; } catch (e) { lvMap = {}; }
    var lvUbah = false;
    for (var q = 0; q < order.length && list.length < n; q++) {
      var vs = order[q];
      var uk = unitKey[vs[0].u];
      var cands = vs.slice();
      if (cands.length > 1 && uk && lvMap[uk]) {
        var bukanTerakhir = cands.filter(function (x) { return mkCode(norm(x.q)) !== lvMap[uk]; });
        if (bukanTerakhir.length) { cands = bukanTerakhir; }
      }
      cands = shuffle(cands.slice());
      var src = null;
      var made = null;
      for (var ci = 0; ci < cands.length && !made; ci++) {
        src = cands[ci];
        made = inst(src);
      }
      if (made) {
        made.u = src.u;
        made.gn = src.gn;
        made.img = src.img || '';
        made.src = src;
        made.grp = vs;
        made.root = made;
        list.push(made);
        if (vs.length > 1 && uk) { lvMap[uk] = mkCode(norm(src.q)); lvUbah = true; }
      }
    }
    if (lvUbah) { sset(lvKey, JSON.stringify(lvMap)); }
    n = list.length;
    if (!n) { return; }
    G = {
      title: judul, name: name, kelas: kelas, list: list, idx: 0, total: n,
      time: S.kilat ? 'auto' : S.time, qt: 20, ct: 'pg', sel: [],
      exam: examMode, kilat: S.kilat, cbt: S.cbt && !S.kilat, ans: [], kTotal: S.kTime, kStart: 0, kEnd: 0,
      score: 0, correct: 0, wrong: 0, un: 0, answered: 0, streak: 0, maxStreak: 0,
      spd: 0, stk: 0, cmb: 0, tAns: 0, tAll: 0, tCor: 0, rCor: 0, rAll: 0, fast: 0, miss: [], res: {},
      guess: 0, guessU: [],
      phase: 'main', remList: [], remIdx: 0, remRound: 0, remStill: [], remTotal: 0, remTime: 0, fixed: {},
      outN: 0, outT: 0, att: att.n, attT: att.t,
      locked: true, done: false, cur: null, timerId: null, nextId: null, scId: null, t0: 0
    };
    if (G.kilat) {
      G.kStart = Date.now();
      G.kEnd = G.kStart + G.kTotal * 1000;
    }
    if (G.cbt) {
      G.kTotal = 0;
      for (var k = 0; k < n; k++) {
        G.ans.push({ o: optsOf(list[k]), s: [], r: false });
        G.kTotal += (G.time === 'auto') ? autoTime(list[k]) : G.time;
      }
      G.kStart = Date.now();
      G.kEnd = G.kStart + G.kTotal * 1000;
    }
    $('gq-play').classList.toggle('gq-cbt', G.cbt);
    hiddenAt = 0;
    setText('gq-score', '0');
    hud(0, 1);
    disarmEnd();
    show('gq-play');
    if (G.cbt) { cbtBuild(); cbtGo(0); startTimer(); } else { showQuestion(); }
  }

  /* ---------- Analisis kemampuan ---------- */
  function topicOf(u) { return unitName[u] ? decode(unitName[u]) : ''; }

  function buildAnalysis() {
    var an = { prof: '', prevAvg: null, delta: 0, all: 0, allN: 0, weak: [], strong: [], gain: 0, xp: 0, lv: null, lvUp: false };
    var mk = mastKey(G.name, G.title);
    var M = loadMast(mk);
    var i;
    var u;
    if (M.h.length) {
      var sum = 0;
      for (i = 0; i < M.h.length; i++) { sum += M.h[i]; }
      an.prevAvg = Math.round(sum / M.h.length);
      an.delta = R.acc - an.prevAvg;
    }
    if (G.answered > 0) {
      var skipU = {};
      for (i = 0; i < G.miss.length; i++) {
        if (G.miss[i].why === 'tidak dikerjakan') { skipU[G.miss[i].u] = true; }
      }
      for (u = 1; u <= unitTotal; u++) {
        var s = G.res[u];
        if (!s || skipU[u] || !unitKey[u]) { continue; }
        var t = M.t[unitKey[u]] || [0, 0];
        t[0]++;
        if (s === 'B') { t[1]++; }
        M.t[unitKey[u]] = t;
      }
      M.h.push(R.acc);
      if (M.h.length > 10) { M.h = M.h.slice(M.h.length - 10); }
      sset(mk, JSON.stringify(M));
    }
    if (G.answered >= 3) {
      var ratio = G.rAll / G.answered;
      var fastish = ratio <= 0.45;
      var good = R.acc >= 75;
      an.prof = good ? (fastish ? 'Cepat dan tepat' : 'Teliti dan hati-hati')
                     : (fastish ? 'Terburu-buru, perlu lebih teliti' : 'Perlu penguatan materi');
      if (R.guessFlag) { an.prof += ' (waspada menebak)'; }
    } else {
      an.prof = 'Data belum cukup';
    }
    var items = [];
    var sa = 0;
    var sc = 0;
    for (u = 1; u <= unitTotal; u++) {
      var rec = M.t[unitKey[u]];
      if (!rec || !rec[0]) { continue; }
      items.push({ u: u, label: topicOf(u) || ('Soal ' + u), pct: Math.round(rec[1] * 100 / rec[0]), a: rec[0] });
      sa += rec[0];
      sc += rec[1];
    }
    an.allN = sa;
    an.all = sa ? Math.round(sc * 100 / sa) : 0;
    var asc = items.slice().sort(function (x, y) { return (x.pct - y.pct) || (y.a - x.a); });
    var desc = items.slice().sort(function (x, y) { return (y.pct - x.pct) || (y.a - x.a); });
    an.weak = asc.filter(function (x) { return x.pct < 70; }).slice(0, 3);
    an.strong = desc.filter(function (x) { return x.pct >= 70; }).slice(0, 3);
    if (!G.exam && G.answered > 0) {
      var xk = xpKey(G.name);
      var xo = null;
      try { xo = JSON.parse(sget(xk) || 'null'); } catch (e) { xo = null; }
      var oldXp = (xo && typeof xo.xp === 'number') ? xo.xp : 0;
      var gain = Math.round(G.score / 10) + (R.hit ? 20 : 0);
      var newXp = oldXp + gain;
      sset(xk, JSON.stringify({ xp: newXp }));
      an.gain = gain;
      an.xp = newXp;
      an.lv = lvInfo(newXp);
      an.lvUp = lvInfo(oldXp).lv < an.lv.lv;
    }
    return an;
  }

  function mastRows(list) {
    var h = '';
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      var c = x.pct >= 80 ? 'gq-mb-g' : (x.pct >= 50 ? 'gq-mb-o' : 'gq-mb-r');
      h += '<div class="gq-mrow"><span class="gq-ml">' + esc(x.label) + '</span><div class="gq-mbar"><div class="gq-mfill ' + c +
        '" style="width:' + x.pct + '%"></div></div><b>' + x.pct + '%</b></div>';
    }
    return h;
  }

  function renderSkill() {
    var g = $('gq-skill');
    if (!g) { return; }
    var an = R.an;
    if (R.exam || !an || !R.answered) { g.style.display = 'none'; return; }
    g.style.display = 'block';
    var h = '<div class="gq-label">📊 Peta Kemampuanmu</div>';
    if (an.lv) {
      h += '<div class="gq-lv"><b>Level ' + an.lv.lv + ' · ' + esc(an.lv.name) + '</b><span>+' + an.gain + ' XP</span></div>';
      h += '<div class="gq-xpbar"><div class="gq-xpfill" style="width:' + an.lv.pct + '%"></div></div>';
      h += '<div class="gq-xpnote">' + (an.lvUp ? '🎉 Naik level! ' : '') + 'Tinggal ' + an.lv.need + ' XP lagi menuju Level ' + (an.lv.lv + 1) + '</div>';
    }
    if (an.prevAvg !== null) {
      h += '<div class="gq-trend">' +
        (an.delta > 0 ? '📈 Akurasi naik ' + an.delta + ' poin' : (an.delta < 0 ? '📉 Akurasi turun ' + (-an.delta) + ' poin' : '➡️ Akurasi sama')) +
        ' dari rata-rata sebelumnya (' + an.prevAvg + '%)</div>';
    }
    h += '<div class="gq-prof">🧭 Profil sesi ini: ' + esc(an.prof) + '</div>';
    if (an.strong.length) { h += '<div class="gq-mast-t">💪 Terkuat</div>' + mastRows(an.strong); }
    if (an.weak.length) { h += '<div class="gq-mast-t">🌱 Perlu dilatih</div>' + mastRows(an.weak); }
    g.innerHTML = h;
    if (an.lvUp) { sfx('gift'); }
  }

  /* ---------- Akhir sesi ---------- */
  function finish(early) {
    if (!G || G.done) { return; }
    G.done = true;
    clearTimers();
    var okb = $('gq-btn-ok');
    if (okb) { okb.style.display = 'none'; }
    if (G.kilat) {
      G.total = G.answered;
      G.tAll = (Math.min(Date.now(), G.kEnd) - G.kStart) / 1000;
    }
    if (early && G.phase === 'main') {
      if (!G.kilat && !G.locked && G.t0) { G.tAll += Math.min(G.qt, (Date.now() - G.t0) / 1000); }
      for (var mi = (G.locked ? G.idx + 1 : G.idx); mi < G.total; mi++) {
        var mq = G.list[mi];
        G.res[mq.u] = 'T';
        G.miss.push({ n: mi + 1, u: mq.u, gn: mq.gn || '', why: 'tidak dikerjakan' });
      }
    } else if (early && G.phase === 'rem') {
      if (!G.locked && G.t0) { G.remTime += Math.min(G.qt, (Date.now() - G.t0) / 1000); }
    }
    var rem = G.total - (G.correct + G.wrong + G.un);
    if (rem > 0) { G.un += rem; }
    var acc = G.total ? Math.round(G.correct * 100 / G.total) : 0;
    var avg = G.answered ? G.tAns / G.answered : 0;
    var ratioC = G.correct ? G.rCor / G.correct : 1;
    var key = titleKey();
    var bkey = key + (G.kilat ? '_bestk' : (G.cbt ? '_bestc' : '_best'));
    var best = parseInt(sget(bkey), 10) || 0;
    var record = !G.exam && G.score > best && G.score > 0;
    if (record) { sset(bkey, String(G.score)); }
    var hist = [];
    try { hist = JSON.parse(sget(key + '_hist') || '[]'); } catch (e) { hist = []; }
    if (!hist || !hist.push) { hist = []; }
     // Hitung Nilai Asli (0-100) berdasarkan bobot tiap jenis soal
  var poinMaks = 0, poinSiswa = 0;
  var daftarSoalMain = Array.isArray(G.list) ? G.list : [];
  daftarSoalMain.forEach(function(itemSoal) {
    var jenis = (itemSoal.tipe || itemSoal.jenis || 'pg').toLowerCase();
    var bobot = (jenis === 'bs') ? 2 : ((jenis === 'pgk' || jenis === 'game' || jenis === 'jodoh' || jenis === 'susun' || jenis === 'urut') ? 3 : 1);
    poinMaks += bobot;
    var jawabUser = G.res ? G.res[itemSoal.u] : null;
    if (jawabUser === 'C' || jawabUser === true || jawabUser === 1 || itemSoal._benar === true) {
      poinSiswa += bobot;
    }
  });
  // Jika tipe soal campuran dari mode game tidak memakai G.res['C'], gunakan perbandingan akurasi berbobot
  if (poinSiswa === 0 && G.correct > 0 && poinMaks > 0) {
    poinSiswa = Math.round((G.correct / (G.total || 1)) * poinMaks);
  }
  var nilaiAsli = poinMaks > 0 ? Math.round((poinSiswa / poinMaks) * 100) : acc;
  var kelasSiswa = ((document.getElementById('gq-kelas') || {}).value || '').trim();

    var now = new Date();
      hist.push({ d: fmtDate(now), n: G.name, kls: kelasSiswa, s: G.score, na: nilaiAsli, c: G.correct, w: G.wrong, u: G.un, acc: acc });

    if (hist.length > 30) { hist = hist.slice(hist.length - 30); }
    sset(key + '_hist', JSON.stringify(hist));

    var target = CFG.target;
    var ach = [];
    if (G.correct >= 3 && ratioC <= 0.4) { ach.push('⚡ Speed Master'); }
    if (G.maxStreak >= 5) { ach.push('🔥 Perfect Streak'); }
    if (!early && G.un === 0 && G.total >= 5) { ach.push('🎯 Focus Champion'); }
    if (G.fast >= 3) { ach.push('💡 Quick Thinker'); }
    if (acc >= 80 && G.answered >= 5) { ach.push('⭐ Accuracy Star'); }
    if (hist.length >= 3) { ach.push('📚 Consistent Learner'); }
    if (G.kilat && G.correct >= 8) { ach.push('🌩️ Kilat Master'); }
    var gelar = 'Pejuang Belajar';
    if (G.total > 0 && G.correct === G.total) { gelar = 'Perfect Champion'; }
    else if (acc >= 85) { gelar = 'Bintang Kelas'; }
    else if (acc >= 70) { gelar = 'Pelajar Hebat'; }
    else if (acc >= 50) { gelar = 'Pelajar Rajin'; }

    var remFixed = 0;
    for (var fk in G.fixed) { if (G.fixed.hasOwnProperty(fk)) { remFixed++; } }
    var gu = G.guessU.slice();
    gu.sort(function (a, b) { return a - b; });

    R = {
      name: G.name, kelas: G.kelas, title: G.title, date: fmtDate(now), score: G.score, grade: nilaiAsli,
      best: best, record: record, target: target, hit: target > 0 && G.score >= target,
      correct: G.correct, wrong: G.wrong, un: G.un, total: G.total, acc: acc, avg: avg, dur: G.tAll,
      spd: G.spd, stk: G.stk, cmb: G.cmb, maxStreak: G.maxStreak, gelar: gelar,
      ach: ach, early: early, res: G.res, fixed: G.fixed,
      remTotal: G.remTotal, remFixed: remFixed, remTime: G.remTime,
      att: storageOK ? G.att : 0, attT: G.attT, outN: G.outN, outT: G.outT,
      exam: G.exam, kilat: G.kilat, kTotal: G.kTotal,
      answered: G.answered, guess: G.guess, guessU: gu,
      guessFlag: (G.guess >= 3 && G.guess >= Math.ceil(G.answered * 0.3)),
      gift: null, an: null
    };
    // Catat hasil setelah seluruh komponen kuis (termasuk game non-PG) selesai memperbarui layar hasil.
    (function (hasil, dataSesi) {
      if (dataSesi.campuran) { return; }
      setTimeout(function () {
        try {
          var el = function (id) { return document.getElementById(id); };
          var ambilAngka = function (id, fallback) { var x = el(id); var n = x ? parseFloat(String(x.textContent || '').replace(/[^0-9.,-]/g, '').replace(',', '.')) : NaN; return isFinite(n) ? n : fallback; };
          var skorFinal = ambilAngka('gq-res-score', hasil.score);
          var benarFinal = ambilAngka('gq-res-correct', hasil.correct);
          var salahFinal = ambilAngka('gq-res-wrong', hasil.wrong);
          var kosongFinal = ambilAngka('gq-res-un', hasil.un);
          var akurasiFinal = ambilAngka('gq-res-acc', hasil.acc);
          var nilaiFinal = hasil.grade;
          var boxNilai = el('gq-box-nilai-asli');
          if (boxNilai) {
            var angkaNilai = boxNilai.querySelector('div:last-child');
            var nv = parseFloat(angkaNilai ? angkaNilai.textContent : boxNilai.textContent);
            if (isFinite(nv)) nilaiFinal = nv;
          }
          var waktuFinal = hasil.dur;
          var rataFinal = hasil.avg;
          if (el('gq-res-avg')) { var av = parseFloat(el('gq-res-avg').textContent); if (isFinite(av)) rataFinal = av; }
          var tiles = document.querySelectorAll('#gq-result .gq-tile');
          for (var ti = 0; ti < tiles.length; ti++) {
            var label = (tiles[ti].querySelector('.gq-tile-k') || {}).textContent || '';
            if (/Total waktu/i.test(label)) {
              var tx = (tiles[ti].querySelector('.gq-tile-v') || {}).textContent || '';
              var mm = tx.match(/(?:(\d+)\s*menit)?\s*(\d+)\s*dtk/i);
              if (mm) waktuFinal = (parseInt(mm[1] || '0', 10) * 60) + parseInt(mm[2], 10);
            }
          }
          window.simpanHasilSemuaSiswa({
            nama: dataSesi.nama, kelas: dataSesi.kelas, mapel: dataSesi.mapel, subdek: dataSesi.subdek,
            judul: dataSesi.judul, skor: Math.round(skorFinal), nilai: Math.round(nilaiFinal),
            benar: Math.round(benarFinal), salah: Math.round(salahFinal), kosong: Math.round(kosongFinal),
            total: Math.max(0, Math.round(benarFinal + salahFinal + kosongFinal)), akurasi: Math.round(akurasiFinal),
            durasi: Math.round(waktuFinal), rataWaktu: Number(rataFinal) || 0,
            mode: dataSesi.mode, tanggal: Date.now()
          });
        } catch (e) { console.warn('Catatan statistik siswa gagal disimpan:', e); }
      }, 1200);
    })(R, (function () {
      var pkg = (typeof _G4 !== 'undefined' && _G4 && _G4.paket) ? _G4.paket : null;
      if (!pkg && typeof daftarPaket !== 'undefined' && Array.isArray(daftarPaket)) {
        for (var pi = 0; pi < daftarPaket.length; pi++) if (daftarPaket[pi] && daftarPaket[pi].judul === G.title) { pkg = daftarPaket[pi]; break; }
      }
      var nama = String(G.name || ((document.getElementById('gq-name') || {}).value) || '').replace(/\s+/g, ' ').trim();
      var kelas = String(G.kelas || kelasSiswa || ((document.getElementById('gq-kelas') || {}).value) || '').trim();
      /* Kuis campuran: setelah bagian PG masih ada game Non-PG. Nilai akhir (PG + Non-PG) dicatat
         oleh pencatat Non-PG saat layar hasil akhir muncul, jadi di sini jangan dicatat dulu. */
      var campuran = !!(typeof _G4 !== 'undefined' && _G4 && _G4.paket && Array.isArray(_G4.antrean) && _G4.antrean.length > 0 && _G4.idx < _G4.antrean.length);
      return { campuran: campuran, nama: nama, kelas: kelas, mapel: (pkg && pkg.mapel) || CFG.mapel || 'Umum', subdek: (pkg && pkg.subdek) || '', judul: G.title || (pkg && pkg.judul) || 'Kuis', mode: G.exam ? 'Ujian' : (G.kilat ? 'Kilat' : (G.cbt ? 'CBT' : 'Latihan')) };
    })());
    R.an = buildAnalysis();
    try { if (window.kirimKeAnalisis) { window.kirimKeAnalisis({ nama: R.name, kelas: R.kelas, judul: R.title, tgl: R.date, skor: R.score, acc: R.acc, h: rekapHeader(), l: rekapLine(), t: reportText() }); } } catch (e) { }
    renderResult();
    if (early || G.exam) { buildReport(); show('gq-report'); }
    else { show('gq-result'); }
    if (!G.exam) {
      if (acc >= 70 || record) { confetti(); sfx('win'); }
      else { sfx('end'); }
    }
  }

  function targetText() {
    if (!R.target) { return ''; }
    return R.hit ? 'Target ' + R.target + ' tercapai ✅' : 'Target ' + R.target + ' belum tercapai';
  }

  function badges(boxId) {
    var box = $(boxId);
    box.innerHTML = '';
    if (!R.ach.length) {
      var n = document.createElement('span');
      n.className = 'gq-badge gq-badge-none';
      n.textContent = 'Belum ada penghargaan. Coba lagi!';
      box.appendChild(n);
      return;
    }
    for (var i = 0; i < R.ach.length; i++) {
      var s = document.createElement('span');
      s.className = 'gq-badge';
      s.textContent = R.ach[i];
      box.appendChild(s);
    }
  }

  function renderResult() {
    setText('gq-res-title', R.gelar);
    setText('gq-res-score', String(R.score));
    setText('gq-res-record', R.record ? '🏆 Rekor baru! Sebelumnya: ' + R.best : 'Skor terbaik: ' + R.best);
    setText('gq-res-target', targetText());
    setText('gq-res-correct', String(R.correct));
    setText('gq-res-wrong', String(R.wrong));
    setText('gq-res-un', String(R.un));
    setText('gq-res-acc', R.acc + '%');
    setText('gq-res-avg', R.avg.toFixed(1) + ' dtk');
    setText('gq-res-total', fmtDur(R.dur));
    setText('gq-res-streak', String(R.maxStreak));
    setText('gq-res-spd', String(R.spd));
    setText('gq-res-stkb', String(R.stk));
    setText('gq-res-cmb', String(R.cmb));
    badges('gq-res-ach');
    renderSkill();
    renderGift();
  }

  function confetti() {
    var box = $('gq-confetti');
    var cols = ['#f43f5e', '#fbbf24', '#22c55e', '#38bdf8', '#a78bfa', '#fb923c'];
    box.innerHTML = '';
    for (var i = 0; i < 36; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = cols[i % cols.length];
      s.style.animationDelay = (Math.random() * 0.8) + 's';
      s.style.animationDuration = (2 + Math.random() * 1.5) + 's';
      box.appendChild(s);
    }
    setTimeout(function () { box.innerHTML = ''; }, 4800);
  }

  /* ---------- Kotak Hadiah ---------- */
  function giftEligible() {
    return R.target > 0 ? (R.score >= R.target) : (R.acc >= 70);
  }

  function giftTier() {
    if (R.total >= 5 && R.correct === R.total) { return 2; }
    if (R.acc >= 90) { return 1; }
    return 0;
  }

  function renderGift() {
    var g = $('gq-gift');
    if (!g) { return; }
    R.gift = null;
    if (R.exam) { g.style.display = 'none'; return; }
    g.style.display = 'block';
    if (!giftEligible()) {
      var msg = R.target > 0
        ? 'Kurang ' + (R.target - R.score) + ' poin lagi untuk membuka kotak hadiah. Ayo coba lagi!'
        : 'Capai akurasi 70% untuk membuka kotak hadiah. Ayo coba lagi!';
      g.innerHTML = '<div class="gq-label">🎁 Kotak Hadiah</div><div class="gq-gift-lock">🔒</div><div class="gq-task gq-center">' + msg + '</div>';
      return;
    }
    g.innerHTML = '<div class="gq-label">🎁 Kotak Hadiah</div>' +
      '<button id="gq-gift-box" type="button" class="gq-gift-box">🎁</button>' +
      '<div class="gq-task gq-center">Ketuk kotak untuk membuka hadiahmu!</div>';
    $('gq-gift-box').addEventListener('click', openGift);
  }

  function openGift() {
    if (!R || R.gift || R.exam) { return; }
    var g = $('gq-gift');
    var tier = giftTier();
    var key = KEYP + 'stk_' + slug(R.name);
    var col = [];
    try { col = JSON.parse(sget(key) || '[]'); } catch (e) { col = []; }
    if (!col || typeof col.length !== 'number') { col = []; }
    var nc = [];
    var i;
    for (i = 0; i < STK.length; i++) { nc.push(col[i] ? col[i] : 0); }
    col = nc;
    var pool = [];
    var un = [];
    for (i = 0; i < STK.length; i++) {
      if (STK[i].t === tier) {
        pool.push(i);
        if (!col[i]) { un.push(i); }
      }
    }
    var from = un.length ? un : pool;
    var idx = from[Math.floor(Math.random() * from.length)];
    var isNew = !col[idx];
    col[idx]++;
    sset(key, JSON.stringify(col));
    var got = 0;
    for (i = 0; i < STK.length; i++) { if (col[i]) { got++; } }
    var st = STK[idx];
    var code = mkCode(R.name + R.date + R.score);
    R.gift = { e: st.e, n: st.n, tier: tier, code: code };
    var h = '<div class="gq-label">🎁 Hadiahmu!</div>';
    h += '<div class="gq-gift-card gq-tier-' + tier + '"><div class="gq-gift-e">' + st.e + '</div>' +
      '<div class="gq-gift-n">' + esc(st.n) + '</div>' +
      '<div class="gq-gift-t">Stiker ' + TIER_NAME[tier] + (isNew ? ' · BARU!' : ' · sudah punya, jadi x' + col[idx]) + '</div>';
    if (giftText) {
      h += '<div class="gq-gift-msg">🎓 Hadiah dari guru:<br>' + esc(giftText) + '</div>';
    }
    h += '<div class="gq-gift-meta">' + esc(R.name) + ' · ' + esc(R.date) + ' · kode ' + code + '</div></div>';
    h += '<div class="gq-gift-col">Koleksi stikermu: ' + got + '/' + STK.length + '</div><div class="gq-gift-grid">';
    for (i = 0; i < STK.length; i++) {
      h += '<span class="gq-gift-slot' + (col[i] ? ' gq-own' : '') + '">' + (col[i] ? STK[i].e : '❔') + '</span>';
    }
    h += '</div>';
    g.innerHTML = h;
    sfx('gift');
confetti();
  }

  /* ---------- Laporan ---------- */
  function row(k, v) { return '<div class="gq-rrow"><span>' + k + '</span><b>' + v + '</b></div>'; }

  function modeText() {
    return (R.exam ? 'Ujian' : 'Latihan') + (R.kilat ? ' · Kilat ' + R.kTotal + ' dtk' : '');
  }

  function failList() {
    var out = [];
    for (var u = 1; u <= unitTotal; u++) {
      var s = R.res[u];
      if (s === 'S' || s === 'T') { out.push({ u: u, s: s, fix: !!R.fixed[u] }); }
    }
    return out;
  }

  function attText() {
    return R.att ? (R.att + ' (hari ini: ' + R.attT + ')') : 'tidak tercatat';
  }

  function outText() {
    return R.outN ? (R.outN + ' kali (' + fmtDur(R.outT) + ')') : 'tidak pernah';
  }

  function remText() {
    return R.remFixed + ' dari ' + R.remTotal + ' benar (' + fmtDur(R.remTime) + ')';
  }

  function guessText() {
    var s = R.guess + ' dari ' + R.answered + ' soal';
    if (R.guessFlag) { s += ' ⚠️ indikasi menebak'; }
    return s;
  }

  function masteryText() {
    return R.an.allN ? (R.an.all + '% dari ' + R.an.allN + ' jawaban') : 'belum ada data';
  }

  function weakText() {
    var a = [];
    for (var i = 0; i < R.an.weak.length; i++) { a.push(R.an.weak[i].label + ' (' + R.an.weak[i].pct + '%)'); }
    return a.join(', ');
  }

  function gridHtml() {
    var h = '<div class="gq-sqs">';
    for (var u = 1; u <= unitTotal; u++) {
      var s = R.res[u];
      var c = 'gq-sq-n';
      if (s === 'B') { c = 'gq-sq-b'; }
      else if (s === 'S' || s === 'T') { c = R.fixed[u] ? 'gq-sq-f' : 'gq-sq-s'; }
      h += '<span class="gq-sq ' + c + '">' + u + '</span>';
    }
    return h + '</div>';
  }

  function missHtml() {
    if (!unitTotal) { return ''; }
    var f = failList();
    var h = '<div class="gq-miss"><div class="gq-miss-t">🧩 Hasil per soal (urut sesuai penulisan)</div>' + gridHtml();
    h += '<div class="gq-leg">🟩 benar · 🟥 salah/tidak terjawab · 🟨 benar setelah remedial · ⬜ tidak muncul</div>';
    if (!f.length) {
      h += '<div class="gq-miss-ok">🎉 Semua soal yang muncul dijawab benar.</div>';
    } else {
      h += '<div class="gq-miss-t gq-miss-t2">📌 Perlu diperbaiki</div>';
      var tl = [];
      var seen = {};
      for (var i = 0; i < f.length; i++) {
        var x = f[i];
        var tp = topicOf(x.u);
        h += '<div class="gq-miss-row"><span>Soal ' + x.u + (tp ? ' · topik: ' + esc(tp) : '') + '</span><b>' +
          (x.s === 'T' ? 'tidak terjawab' : 'salah') + (x.fix ? ' → benar di remedial' : '') + '</b></div>';
        if (tp && !seen[tp]) { seen[tp] = 1; tl.push(tp); }
      }
      if (tl.length) { h += '<div class="gq-miss-g">Topik yang perlu diulang: ' + esc(tl.join(', ')) + '</div>'; }
    }
    if (R.an && R.an.weak.length) {
      h += '<div class="gq-miss-g">Topik terlemah (akumulasi semua percobaan): ' + esc(weakText()) + '</div>';
    }
    return h + '</div>';
  }

  function missText() {
    var a = [];
    var u;
    var s;
    for (u = 1; u <= unitTotal; u++) {
      s = R.res[u];
      a.push(u + ':' + (s === 'B' ? 'B' : (s === 'S' ? 'S' : (s === 'T' ? 'T' : '-'))));
    }
    var out = 'Hasil per soal (B=benar, S=salah, T=tidak terjawab, -=tidak muncul): ' + a.join(' ');
    var f = failList();
    if (!f.length) { return out + '\nSoal yang perlu diperbaiki: tidak ada'; }
    var b = [];
    var tl = [];
    var seen = {};
    for (var i = 0; i < f.length; i++) {
      var tp = topicOf(f[i].u);
      b.push('Soal ' + f[i].u + (tp ? ' (topik ' + tp + ')' : '') + ' ' + (f[i].s === 'T' ? 'tidak terjawab' : 'salah') + (f[i].fix ? ', benar di remedial' : ''));
      if (tp && !seen[tp]) { seen[tp] = 1; tl.push(tp); }
    }
    out += '\nSoal yang perlu diperbaiki: ' + b.join('; ');
    if (tl.length) { out += '\nTopik yang perlu diulang: ' + tl.join(', '); }
    return out;
  }

  function reportText() {
    var t = [];
    t.push('LAPORAN KUIS: ' + R.title);
    t.push('Nama: ' + R.name + (R.kelas ? ' (Kelas ' + R.kelas + ')' : ''));
    t.push('Tanggal: ' + R.date);
    t.push('Mode: ' + modeText());
    t.push('Percobaan ke-: ' + attText());
    t.push('Skor: ' + R.score + (R.target ? ' | ' + targetText() : ''));
    t.push('Benar: ' + R.correct + ' | Salah: ' + R.wrong + ' | Tidak terjawab: ' + R.un);
    t.push('Akurasi: ' + R.acc + '%' + (R.kilat ? ' | Soal terjawab: ' + R.answered : ''));
    t.push('Total waktu mengerjakan: ' + fmtDur(R.dur) + ' | Rata-rata per soal: ' + R.avg.toFixed(1) + ' dtk');
    t.push('Keluar aplikasi: ' + outText());
    if (R.answered) {
      t.push('Jawaban sangat cepat: ' + guessText() + (R.guessU.length ? ' (soal ' + R.guessU.join(', ') + ')' : ''));
    }
    if (R.remTotal) { t.push('Remedial: ' + remText()); }
    t.push('Bonus kecepatan: ' + R.spd + ' | Bonus streak: ' + R.stk + ' | Bonus combo: ' + R.cmb);
    t.push('Streak tertinggi: ' + R.maxStreak);
    t.push('Profil sesi: ' + R.an.prof);
    t.push('Penguasaan kumulatif: ' + masteryText());
    if (R.an.weak.length) { t.push('Topik terlemah (akumulasi): ' + weakText()); }
    if (R.an.lv) { t.push('Level: ' + R.an.lv.lv + ' (' + R.an.lv.name + '), ' + R.an.xp + ' XP'); }
    t.push(missText());
    t.push('Gelar: ' + R.gelar);
    t.push('Penghargaan: ' + (R.ach.length ? R.ach.join(', ') : '-'));
    if (R.gift) { t.push('Hadiah: ' + R.gift.e + ' ' + R.gift.n + ' (stiker ' + TIER_NAME[R.gift.tier] + '), kode ' + R.gift.code); }
    if (R.early) { t.push('Catatan: sesi diakhiri lebih awal.'); }
        t.push('Kode verifikasi: ' + (window.gqKode ? window.gqKode(R.title, R.date, rekapLine()) : '-'));
    return t.join('\n');
  }

  function rekapHeader() {
    var h = ['Nama', 'Kelas', 'Skor', 'Benar', 'Salah', 'Tidak terjawab', 'Akurasi (%)', 'Total waktu (dtk)',
      'Percobaan ke-', 'Keluar app (kali)', 'Keluar app (dtk)', 'Remedial benar', 'Remedial total',
      'Mode', 'Jawaban cepat', 'Indikasi menebak (1=ya)'];
    for (var u = 1; u <= unitTotal; u++) { h.push('Soal ' + u); }
    h.push('Profil sesi', 'Penguasaan kumulatif (%)', 'Level');
    return h.join('\t');
  }

  function rekapLine() {
    var v = [R.name, R.kelas, R.score, R.correct, R.wrong, R.un, R.acc, Math.round(R.dur),
      R.att ? R.att : '', R.outN, Math.round(R.outT), R.remFixed, R.remTotal,
      modeText(), R.guess, R.guessFlag ? 1 : 0];
    for (var u = 1; u <= unitTotal; u++) {
      var s = R.res[u];
      v.push(s === 'B' ? 1 : ((s === 'S' || s === 'T') ? 0 : ''));
    }
    v.push(R.an.prof, R.an.allN ? R.an.all : '', R.an.lv ? R.an.lv.lv : '');
    return v.join('\t');
  }

  function buildReport() {
    setText('gq-rep-title', R.title);
    setText('gq-rep-name', R.name + (R.kelas ? ' • Kelas ' + R.kelas : ''));
    setText('gq-rep-date', R.date);
    setText('gq-rep-score', String(R.score));
    setText('gq-rep-target', targetText());
    var rows = row('Mode', esc(modeText())) + row('Percobaan ke-', attText()) +
      row('Jawaban benar', R.correct) + row('Jawaban salah', R.wrong) + row('Tidak terjawab', R.un) +
      row('Akurasi', R.acc + '%');
    if (R.kilat) { rows += row('Soal terjawab', R.answered); }
    rows += row('Total waktu mengerjakan', fmtDur(R.dur)) +
      row('Rata-rata per soal', R.avg.toFixed(1) + ' dtk') +
      row('Keluar aplikasi', outText());
    if (R.answered) { rows += row('Jawaban sangat cepat', guessText()); }
    if (R.remTotal) { rows += row('Remedial', remText()); }
    rows += row('Profil sesi', esc(R.an.prof)) + row('Penguasaan kumulatif', esc(masteryText()));
    if (R.an.lv) { rows += row('Level', R.an.lv.lv + ' · ' + esc(R.an.lv.name) + ' (' + R.an.xp + ' XP)'); }
    rows += row('Bonus kecepatan', R.spd) + row('Bonus streak', R.stk) + row('Bonus combo', R.cmb) +
      row('Streak tertinggi', R.maxStreak);
    if (R.gift) { rows += row('Hadiah', R.gift.e + ' ' + esc(R.gift.n)); }
    $('gq-rep-stats').innerHTML = rows;
    var mb = $('gq-rep-miss');
    if (!mb) {
      mb = document.createElement('div');
      mb.id = 'gq-rep-miss';
      var st = $('gq-rep-stats');
      st.parentNode.insertBefore(mb, st.nextSibling);
    }
    mb.innerHTML = missHtml();
    setText('gq-rep-gelar', '🎓 ' + R.gelar);
    badges('gq-rep-ach');
    $('gq-report-text').value = reportText();
  }

  function legacyCopy(txt, okMsg) {
    var ok = false;
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.left = '-1000px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, 999999);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? okMsg : 'Gagal menyalin. Tahan teks di kotak laporan, lalu pilih Salin');
  }

  function copyText(txt, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(
          function () { toast(okMsg); },
          function () { legacyCopy(txt, okMsg); }
        );
        return;
      }
    } catch (e) { }
    legacyCopy(txt, okMsg);
  }

  function copyReport() {
    if (!R) { return; }
    var txt = reportText();
    $('gq-report-text').value = txt;
    copyText(txt, 'Laporan disalin');
  }

  function copyRekap() {
    if (!R) { return; }
    copyText(rekapLine(), 'Rekap Excel disalin');
  }

  function copyHeader() {
    if (!R) { return; }
    copyText(rekapHeader(), 'Header Excel disalin');
  }

  function shareReport() {
    if (!R) { return; }
    try {
      if (navigator.share) {
        navigator.share({ title: 'Laporan Kuis ' + R.title, text: reportText() }).catch(function () { });
        return;
      }
    } catch (e) { }
    copyReport();
  }

  /* ---------- Tombol LIHAT JAWABAN (dua ketukan) ---------- */
  function disarmEnd() {
    endArmed = false;
    clearTimeout(endTimer);
    setText('gq-btn-end', G && G.cbt ? 'SELESAI' : 'LIHAT JAWABAN');
    if (G && G.cbt && G.idx === G.total - 1) { setText('cbt-next', 'Selesai'); }
  }

  function onEnd() {
    if (!G || G.done) { return; }
    if (!endArmed) {
      endArmed = true;
      var t = 'YAKIN? KETUK LAGI';
      if (G.cbt) {
        var kosong = 0, ragu = 0;
        for (var i = 0; i < G.total; i++) { if (!cbtDone(i)) { kosong++; } if (G.ans[i].r) { ragu++; } }
        t = (kosong ? kosong + ' kosong · ' : '') + (ragu ? ragu + ' ragu · ' : '') + 'KETUK LAGI';
        if (G.idx === G.total - 1) { setText('cbt-next', 'Yakin? Ketuk lagi'); }
      }
      setText('gq-btn-end', t);
      endTimer = setTimeout(disarmEnd, 3000);
      return;
    }
    disarmEnd();
    if (G.cbt) { cbtSubmit(); } else { finish(true); }
  }

  function toStart() {
    if (G) { clearTimers(); }
    G = null;
    $('gq-confetti').innerHTML = '';
    disarmEnd();
    show('gq-start');
    refreshSettings();
  }

  /* ---------- Ukuran huruf ---------- */
  function applyFont(n) {
    var app = $('gq-app');
    app.classList.remove('gq-fs-1');
    app.classList.remove('gq-fs-2');
    if (n > 0) { app.classList.add('gq-fs-' + n); }
  }

  /* ---------- Tombol suara, huruf, dan elemen tambahan ---------- */
  function initExtras() {
    soundOn = (sget(KEYP + 'snd') !== '0');
    fontLevel = parseInt(sget(KEYP + 'fs'), 10) || 0;
    if (fontLevel < 0 || fontLevel > 2) { fontLevel = 0; }
    applyFont(fontLevel);

    var pi = $('gq-pool-info');
    if (pi && pi.parentNode) {
      var kbx = document.createElement('div');
      kbx.id = 'gq-kilat-box';
      kbx.innerHTML = '<div class="gq-sublabel">Mode permainan</div><div id="gq-mode-chips" class="gq-chips"></div>' +
        '<div id="gq-ktime-row"><div class="gq-sublabel">Waktu kilat</div><div id="gq-ktime-chips" class="gq-chips"></div></div>';
      pi.parentNode.insertBefore(kbx, pi);
    }

    var ref = $('gq-storage-note');
    if (ref && ref.parentNode) {
      var sb = document.createElement('button');
      sb.type = 'button';
      sb.id = 'gq-btn-snd';
      sb.style.marginTop = '12px';
      sb.style.marginRight = '8px';
      var label = function () {
        sb.textContent = soundOn ? '🔊 Suara: Nyala' : '🔇 Suara: Mati';
        sb.className = 'gq-chip' + (soundOn ? ' gq-chip-on' : '');
      };
      label();
      ref.parentNode.insertBefore(sb, ref);
      sb.addEventListener('click', function () {
        soundOn = !soundOn;
        sset(KEYP + 'snd', soundOn ? '1' : '0');
        label();
        sfx('tap');
      });

      var fsb = document.createElement('button');
      fsb.type = 'button';
      fsb.id = 'gq-btn-fs';
      fsb.style.marginTop = '12px';
      var flabel = function () {
        fsb.textContent = '🔠 Huruf: ' + FS_NAME[fontLevel];
        fsb.className = 'gq-chip' + (fontLevel > 0 ? ' gq-chip-on' : '');
      };
      flabel();
      ref.parentNode.insertBefore(fsb, ref);
      fsb.addEventListener('click', function () {
        fontLevel = (fontLevel + 1) % 3;
        sset(KEYP + 'fs', String(fontLevel));
        applyFont(fontLevel);
        flabel();
      });
    }

    var fb = $('gq-fb');
    if (fb && fb.parentNode) {
      var ok = document.createElement('button');
      ok.type = 'button';
      ok.id = 'gq-btn-ok';
      ok.className = 'gq-btn gq-btn-main';
      ok.style.display = 'none';
      ok.textContent = 'Pilih 2 jawaban (0/2)';
      fb.parentNode.insertBefore(ok, fb);
      ok.addEventListener('click', confirmKx);
    }

    var qc = document.querySelector('#gq-play .gq-qcard');
    if (qc && qc.parentNode) {
      var tp = document.createElement('div');
      tp.id = 'gq-qtype';
      tp.className = 'gq-qtype';
      qc.parentNode.insertBefore(tp, qc);
    }

    var grid = document.querySelector('#gq-result .gq-grid');
    if (grid) {
      var tl = document.createElement('div');
      tl.className = 'gq-tile gq-t-blue gq-wide';
      tl.innerHTML = '<span class="gq-tile-v" id="gq-res-total">0</span><span class="gq-tile-k">Total waktu mengerjakan</span>';
      grid.appendChild(tl);
    }

    var rb = $('gq-btn-report');
    if (rb && rb.parentNode) {
      var sk = document.createElement('div');
      sk.id = 'gq-skill';
      sk.className = 'gq-panel gq-skill';
      sk.style.display = 'none';
      rb.parentNode.insertBefore(sk, rb);
      var gf = document.createElement('div');
      gf.id = 'gq-gift';
      gf.className = 'gq-panel gq-gift';
      gf.style.display = 'none';
      rb.parentNode.insertBefore(gf, rb);
    }

    var cp = $('gq-btn-copy');
    if (cp && cp.parentNode) {
      var rk = document.createElement('button');
      rk.type = 'button';
      rk.id = 'gq-btn-rekap';
      rk.className = 'gq-btn gq-btn-main';
      rk.textContent = 'SALIN REKAP EXCEL 📊';
      cp.parentNode.insertBefore(rk, cp);
      rk.addEventListener('click', copyRekap);
      var hd = document.createElement('button');
      hd.type = 'button';
      hd.id = 'gq-btn-header';
      hd.className = 'gq-btn gq-btn-sec gq-btn-small';
      hd.textContent = 'Salin header kolom Excel (sekali saja)';
      cp.parentNode.insertBefore(hd, cp);
      hd.addEventListener('click', copyHeader);
    }

    var app = $('gq-app');
    app.addEventListener('click', function (e) {
      ensureCtx();
      var t = e.target;
      while (t && t !== app) {
        if (t.tagName === 'BUTTON') {
          if (!t.id || (t.id.indexOf('gq-opt-') !== 0 && t.id !== 'gq-btn-ok' && t.id !== 'gq-gift-box')) { sfx('tap'); }
          return;
        }
        t = t.parentNode;
      }
    }, true);

    refreshSettings();
  }

  /* ---------- Init ---------- */
  function init() {
    if (!$('gq-app')) { return; }
    examMode = (CFG.mode === 'ujian');
    cbtLock = (CFG.mode === 'cbt');
    giftText = CFG.hadiah;
    if (examMode) { $('gq-app').classList.add('gq-exam'); }
    var kv = CFG.kilat;
    if (kv === 'tidak' || kv === 'off' || kv === 'normal') {
      kilatLock = 'off';
    } else {
      var kn = parseInt(kv, 10);
      if (kn > 0) {
        kilatLock = 'on';
        S.kilat = true;
        S.kTime = Math.max(15, Math.min(600, kn));
      }
    }
    try { document.title = CFG.judul; } catch (e) { }
    setText('gq-title', CFG.judul);
    setText('gq-mapel', CFG.mapel + (examMode ? (CFG.mapel ? ' · ' : '') + '📝 MODE UJIAN' : ''));
    setText('gq-task', CFG.tugas || 'Jawab soal secepat dan seteliti mungkin. Cari jawabannya dari buku atau catatanmu.');
    setText('gq-target-label', CFG.target > 0 ? '🎯 Target skor: ' + CFG.target : '');
    $('gq-name').value = sget(KEYP + 'name') || '';
    $('gq-kelas').value = sget(KEYP + 'kelas') || '';
    fixedCount = CFG.jumlah;
    var wt = CFG.waktu;
    if (wt === 'auto' || wt === 'otomatis') { fixedAuto = true; S.time = 'auto'; }
    else { fixedTime = parseInt(wt, 10) || 0; }
    if (fixedTime > 0) { S.time = fixedTime; }
    if (fixedCount > 0) { S.count = fixedCount; }
    parseBank();
    refreshSettings();
        window.muatPaketBaruKeMesin = function(p) { CFG.judul = p.judul; CFG.mapel = p.mapel; CFG.tugas = p.tugas; CFG.target = p.target || 500; CFG.hadiah = p.hadiah || ''; CFG.jumlah = parseInt(p.jumlah, 10) || 0; CFG.waktu = str(p.waktu).toLowerCase(); CFG.mode = str(p.mode).toLowerCase(); CFG.gambar = p.gambar || {}; CFG.bank = p.bank || ''; CFG.kompleks = p.kompleks || ''; CFG.bs = p.bs || ''; fixedCount = CFG.jumlah > 0 ? CFG.jumlah : 0; fixedAuto = CFG.waktu === 'auto'; fixedTime = (!fixedAuto && parseInt(CFG.waktu, 10) > 0) ? parseInt(CFG.waktu, 10) : 0; examMode = CFG.mode === 'ujian'; cbtLock = CFG.mode === 'cbt'; setText('gq-title', CFG.judul); setText('gq-mapel', CFG.mapel); setText('gq-task', CFG.tugas); parseBank(); refreshSettings(); show('gq-start'); };
    $('gq-btn-start').addEventListener('click', startGame);
    $('gq-btn-end').addEventListener('click', onEnd);
    for (var i = 0; i < 4; i++) {
      (function (n) {
        $('gq-opt-' + n).addEventListener('click', function () { choose(n); });
      })(i);
    }
    $('gq-btn-report').addEventListener('click', function () {
      if (R) { buildReport(); show('gq-report'); }
    });
    $('gq-btn-back').addEventListener('click', function () { show('gq-result'); });
    $('gq-btn-again').addEventListener('click', toStart);
    $('gq-btn-again2').addEventListener('click', toStart);
    $('gq-btn-share').addEventListener('click', shareReport);
    $('gq-btn-copy').addEventListener('click', copyReport);
    initExtras();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { onHide(); } else { onShow(); }
    });
    window.addEventListener('pagehide', onHide);
    window.addEventListener('pageshow', onShow);
  }

  init();
})();

// =========================================================
// UPDATE v2.0 - TAHAP 1 (BAGIAN 1: NAVIGASI & UNDO)
// =========================================================
var metaDekUtama = bacaSimpanan('gq_meta_dek', {});
var riwayatHapusSementara = null;
var timerUndoHapus = null;

function simpanMetaDek() {
  tulisSimpanan('gq_meta_dek', metaDekUtama);
}

function dorongRiwayatLayar(stateObj) {
  try {
    if (window.history && window.history.pushState) {
      window.history.pushState(stateObj, '');
    }
  } catch (e) {}
}

// Kunci halaman dasar saat pertama kali dibuka agar tidak langsung keluar aplikasi
window.addEventListener('load', function() {
  dorongRiwayatLayar({ layar: 'root' });
  dorongRiwayatLayar({ layar: 'home' });
});

window.addEventListener('popstate', function(e) {
  var layarAktif = document.querySelector('.gq-screen.gq-active');
  var idLayar = layarAktif ? layarAktif.id : 'gq-home';

  if (idLayar === 'gq-editor' || idLayar === 'gq-start') {
    bukaBeranda();
    dorongRiwayatLayar({ layar: 'home' });
  } else if (idLayar === 'gq-home' && dekUtamaAktif !== null) {
    tutupFolderDek();
    dorongRiwayatLayar({ layar: 'home' });
  } else if (idLayar === 'gq-bank-soal' && window.Bank && window.Bank.naikSatu && window.Bank.naikSatu()) {
    dorongRiwayatLayar({ layar: 'home' });
  } else {
    // Tahan agar tombol Back tidak menutup file HTML secara tidak sengaja
    dorongRiwayatLayar({ layar: 'home' });
  }
});

bukaFolderDek = function(namaDek) {
  dekUtamaAktif = namaDek;
  dorongRiwayatLayar({ layar: 'folder', dek: namaDek });
  renderBeranda();
  window.scrollTo(0, 0);
};

function tampilkanToastUndo(pesan, dataCadangan) {
  riwayatHapusSementara = dataCadangan;
  if (timerUndoHapus) clearTimeout(timerUndoHapus);
  var lama = document.getElementById('toast-undo-box');
  if (lama) lama.remove();

  var box = document.createElement('div');
  box.id = 'toast-undo-box';
  box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:105px;max-width:496px;margin:0 auto;background:#1e1b4b;color:#fff;padding:12px 16px;border-radius:16px;z-index:99999;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 10px 25px rgba(0,0,0,0.45);font-size:13px;font-weight:700;';
  box.innerHTML = '<span>' + pesan + '</span><button type="button" id="btn-aksi-undo" style="background:#fbbf24;color:#451a03;border:none;padding:7px 14px;border-radius:10px;font-weight:900;font-size:12px;cursor:pointer;">↩️ Urungkan</button>';
  document.body.appendChild(box);

  document.getElementById('btn-aksi-undo').onclick = function() {
    if (!riwayatHapusSementara) return;
    daftarPaket = riwayatHapusSementara.paket;
    metaDekUtama = riwayatHapusSementara.meta;
    try { if (riwayatHapusSementara.soalBank && window.Bank && window.Bank.pulihkanSoal) window.Bank.pulihkanSoal(riwayatHapusSementara.soalBank); } catch (e) {}
    tulisSimpanan('gq_paket_soal', daftarPaket);
    simpanMetaDek();
    riwayatHapusSementara = null;
    clearTimeout(timerUndoHapus);
    box.remove();
    renderBeranda();
  };

  timerUndoHapus = setTimeout(function() {
    riwayatHapusSementara = null;
    if (box) box.remove();
  }, 6000);
}
// =========================================================
// TAHAP 1 (BAGIAN 2: KELOLA DEK UTAMA & PINDAH SUBDEK)
// =========================================================
function bukaFormDekUtama(mode, namaLama) {
  var lama = document.getElementById('modal-apk-overlay');
  if (lama) lama.remove();
  var metaLama = (namaLama && metaDekUtama[namaLama]) ? metaDekUtama[namaLama] : { deskripsi: '' };

  var overlay = document.createElement('div');
  overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';

  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:420px;border-radius:20px;padding:18px;box-shadow:0 15px 35px rgba(0,0,0,0.4);';
  kotak.innerHTML =
    '<div style="font-size:18px;font-weight:800;color:#312e81;margin-bottom:10px;">' + (mode === 'edit' ? '✏️ Edit Dek Utama' : '📁 Buat Dek Utama Baru') + '</div>' +
    '<label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Nama Dek Utama</label>' +
    '<input id="inp-dek-nama" type="text" value="' + (namaLama || '') + '" placeholder="Contoh: Matematika Kelas 5" style="width:100%;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;box-sizing:border-box;margin-bottom:10px;">' +
    '<label style="display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Deskripsi Singkat</label>' +
    '<textarea id="inp-dek-desk" rows="2" placeholder="Contoh: Kumpulan soal latihan" style="width:100%;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:13px;box-sizing:border-box;margin-bottom:12px;">' + (metaLama.deskripsi || '') + '</textarea>' +
    '<div style="display:flex;gap:8px;"><button type="button" id="btn-simpan-dek" style="flex:1;padding:11px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">💾 Simpan</button><button type="button" id="btn-batal-dek" style="flex:0.6;padding:11px;border:none;border-radius:12px;background:#e2e8f0;color:#334155;font-weight:800;font-size:13px;cursor:pointer;">Batal</button></div>';

  overlay.appendChild(kotak);
  document.body.appendChild(overlay);

  document.getElementById('btn-batal-dek').onclick = function() { overlay.remove(); };
  document.getElementById('btn-simpan-dek').onclick = function() {
    var namaBaru = document.getElementById('inp-dek-nama').value.trim();
    var deskBaru = document.getElementById('inp-dek-desk').value.trim();
    if (!namaBaru) return;
    if (mode === 'edit' && namaLama) {
      daftarPaket.forEach(function(p) { if ((p.mapel || 'Umum').trim() === namaLama) p.mapel = namaBaru; });
      if (namaLama !== namaBaru) delete metaDekUtama[namaLama];
      metaDekUtama[namaBaru] = { deskripsi: deskBaru };
    } else {
      metaDekUtama[namaBaru] = { deskripsi: deskBaru };
      daftarPaket.push({ judul: 'Latihan 1 - ' + namaBaru, mapel: namaBaru, tugas: deskBaru || 'Kerjakan dengan teliti!', target: 500, hadiah: 'Hebat! Terus belajar!', bank: 'Contoh soal: 2 + 3 adalah | 5 | 4 | 6 | 7 | mudah', kompleks: '', bs: '' });
    }
    tulisSimpanan('gq_paket_soal', daftarPaket);
    simpanMetaDek();
    overlay.remove();
    renderBeranda();
  };
}

function hapusDekUtama(namaDek) {
  var sisa = daftarPaket.filter(function(p) { return (p.mapel || 'Umum').trim() !== namaDek; });
  if (sisa.length === 0) { tampilkanModalApk('⚠️ Tidak Bisa Dihapus', 'Minimal harus ada 1 Dek Utama tersisa.', null, null, null); return; }
  tampilkanModalApk('🗑️ Hapus Dek Utama?', 'Seluruh subdek di dalam <b>"' + namaDek + '"</b> akan dihapus.', null, null, function() {
    var soalBank = bankCabut(daftarPaket.filter(function(p) { return (p.mapel || 'Umum').trim() === namaDek; }));
    var cadangan = { paket: JSON.parse(JSON.stringify(daftarPaket)), meta: JSON.parse(JSON.stringify(metaDekUtama)), soalBank: soalBank };
    daftarPaket = sisa;
    delete metaDekUtama[namaDek];
    tulisSimpanan('gq_paket_soal', daftarPaket);
    simpanMetaDek();
    renderBeranda();
    tampilkanToastUndo('🗑️ Dek "' + namaDek + '" dihapus.', cadangan);
  });
}

function ubahSubdekKeDekUtama(idx) {
  var p = daftarPaket[idx];
  if (!p) return;
  p.mapel = p.judul;
  tulisSimpanan('gq_paket_soal', daftarPaket);
  dekUtamaAktif = null;
  renderBeranda();
  tampilkanToastUndo('⭐ "' + p.judul + '" dijadikan Dek Utama!', { paket: JSON.parse(JSON.stringify(daftarPaket)), meta: JSON.parse(JSON.stringify(metaDekUtama)) });
}
// =========================================================
// TAHAP 1 (BAGIAN 3: TAMPILAN BERANDA RINGKAS & MODAL APK)
// =========================================================
renderBeranda = function() {
  var box = document.getElementById('deck-list-container');
  var btnBack = document.getElementById('btn-back-folder');
  if (!box) return;
  box.innerHTML = '';
  var stats = bacaStatistik();

  var btnBuatUtama = document.querySelector('#gq-home .gq-btn-main');
  if (btnBuatUtama) {
    if (dekUtamaAktif === null) {
      btnBuatUtama.innerText = '➕ BUAT DEK UTAMA BARU';
      btnBuatUtama.onclick = function() { bukaFormDekUtama('baru', ''); };
    } else {
      btnBuatUtama.innerText = '➕ TAMBAH SUBDEK / KUIS BARU';
      btnBuatUtama.onclick = function() { buatPaketBaru(); };
    }
  }

  if (dekUtamaAktif === null) {
    if (btnBack) btnBack.style.display = 'none';
    var kelompok = {}, urutanDek = [];
    daftarPaket.forEach(function(p) {
      var namaDek = (p.mapel || 'Umum').trim();
      if (!kelompok[namaDek]) { kelompok[namaDek] = { subdek: 0, totalSoal: 0, sudahMain: 0, totalSkor: 0 }; urutanDek.push(namaDek); }
      kelompok[namaDek].subdek++;
      kelompok[namaDek].totalSoal += hitungGrupSoal(p);
      var st = stats[p.judul];
      if (st && st.main > 0) { kelompok[namaDek].sudahMain++; kelompok[namaDek].totalSkor += st.best; }
    });

    urutanDek.forEach(function(namaDek) {
      var info = kelompok[namaDek], amanNama = namaDek.replace(/'/g, "\\'"), meta = metaDekUtama[namaDek] || {};
      var deskHtml = meta.deskripsi ? '<div style="font-size:12px;color:#64748b;margin-bottom:8px;">' + meta.deskripsi + '</div>' : '';
      box.innerHTML +=
        '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="background:#eef2ff;color:#4338ca;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">📊 ' + info.sudahMain + '/' + info.subdek + ' Subdek • 🏆 ' + info.totalSkor + '</span>' +
            '<span style="font-size:11px;font-weight:700;color:#64748b;">' + info.totalSoal + ' Soal</span>' +
          '</div>' +
          '<div class="beranda-title" style="font-size:16px;margin-bottom:2px;">📁 ' + namaDek + '</div>' + deskHtml +
          '<div class="beranda-actions" style="margin-top:8px;">' +
            '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="bukaFolderDek(\'' + amanNama + '\')">📂 Buka</button>' +
            '<button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="mainkanSemuaSubdek(\'' + amanNama + '\')">🔥 Semua</button>' +
            '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="bukaFormDekUtama(\'edit\', \'' + amanNama + '\')">✏️</button>' +
            '<button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusDekUtama(\'' + amanNama + '\')">🗑️</button>' +
          '</div>' +
        '</div>';
    });
    return;
  }

  if (btnBack) { btnBack.style.display = 'block'; btnBack.innerText = '← Semua Dek Utama  /  📁 ' + dekUtamaAktif; }
  var adaSubdek = false;
  daftarPaket.forEach(function(p, idx) {
    if ((p.mapel || 'Umum').trim() !== dekUtamaAktif) return;
    adaSubdek = true;
    var jmlSoal = hitungGrupSoal(p), st = stats[p.judul] || { best: 0, main: 0 };
    var lulus = st.best >= (p.target || 500) && st.main > 0;
    var badgeStat = st.main > 0 ? (lulus ? '✅ Lulus' : '🎯 ' + (p.target || 500)) + ' • 🏆 ' + st.best + ' • 🎮 ' + st.main + 'x' : '🆕 Baru • 🎯 Target ' + (p.target || 500);
    box.innerHTML +=
      '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<span style="background:' + (lulus ? '#dcfce7' : '#f1f5f9') + ';color:' + (lulus ? '#166534' : '#475569') + ';font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">' + badgeStat + '</span>' +
          '<span style="font-size:11px;font-weight:700;color:#64748b;">' + jmlSoal + ' Soal</span>' +
        '</div>' +
        '<div class="beranda-title" style="font-size:16px;margin-bottom:8px;">📄 ' + p.judul + '</div>' +
        '<div class="beranda-actions">' +
          '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="pilihDanMain(' + idx + ')">▶ Main</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="bukaEditor(' + idx + ')">✏️</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="ubahSubdekKeDekUtama(' + idx + ')" title="Jadikan Dek Utama">⭐</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="duplikatPaket(' + idx + ')">📋</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="bagikanPaket(' + idx + ')">📤</button>' +
          '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="unduhFilePaket(' + idx + ')">💾</button>' +
          '<button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusPaket(' + idx + ')">🗑️</button>' +
        '</div>' +
      '</div>';
  });
  if (!adaSubdek) tutupFolderDek();
};

hapusPaket = function(idx) {
  if (daftarPaket.length <= 1) { tampilkanModalApk('⚠️ Tidak Bisa Dihapus', 'Minimal harus ada 1 subdek tersisa.', null, null, null); return; }
  var p = daftarPaket[idx];
  if (!p) return;
  tampilkanModalApk('🗑️ Hapus Subdek?', 'Yakin ingin menghapus <b>"' + p.judul + '"</b>?', null, null, function() {
    var soalBank = bankCabut([p]);
    var cadangan = { paket: JSON.parse(JSON.stringify(daftarPaket)), meta: JSON.parse(JSON.stringify(metaDekUtama)), soalBank: soalBank };
    daftarPaket.splice(idx, 1);
    tulisSimpanan('gq_paket_soal', daftarPaket);
    renderBeranda();
    tampilkanToastUndo('🗑️ "' + p.judul + '" dihapus.', cadangan);
  });
};

renderBeranda();
// =========================================================
// UPDATE v2.0 - TAHAP 2 (BAGIAN 1: KUNCI PIN & PROFIL SISWA)
// =========================================================
var dekTerbukaSesiIni = {};

function cekDekTerkunci(namaDek) {
  var meta = metaDekUtama[namaDek];
  if (!meta || !meta.pin) return false;
  return !dekTerbukaSesiIni[namaDek];
}

function kelolaKunciDek(namaDek) {
  var meta = metaDekUtama[namaDek] || { deskripsi: '' };
  var sedangTerkunci = cekDekTerkunci(namaDek);
  var sudahPunyaPin = !!meta.pin;

  var lama = document.getElementById('modal-apk-overlay');
  if (lama) lama.remove();
  var overlay = document.createElement('div');
  overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';

  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:380px;border-radius:20px;padding:18px;box-shadow:0 15px 35px rgba(0,0,0,0.4);text-align:center;';

  var judul = !sudahPunyaPin ? '🔒 Pasang Kunci PIN Dek' : (sedangTerkunci ? '🔓 Buka Kunci Dek' : '⚙️ Pengaturan Kunci Dek');
  var ket = !sudahPunyaPin
    ? 'Buat PIN (4 angka) agar siswa tidak bisa melihat kunci jawaban atau mengedit soal di dek <b>"' + namaDek + '"</b>:'
    : (sedangTerkunci ? 'Masukkan PIN untuk membuka akses Edit & pengaturan dek <b>"' + namaDek + '"</b>:' : 'Dek <b>"' + namaDek + '"</b> sedang terbuka sementara. Masukkan PIN jika ingin menghapus kunci:');

  kotak.innerHTML =
    '<div style="font-size:18px;font-weight:800;color:#312e81;margin-bottom:8px;">' + judul + '</div>' +
    '<div style="font-size:12px;color:#475569;margin-bottom:12px;">' + ket + '</div>' +
    '<input id="inp-pin-dek" type="password" inputmode="numeric" maxlength="6" placeholder="Masukkan PIN (misal: 1234)" style="width:100%;padding:12px;border:2px solid #c7d2fe;border-radius:12px;font-size:18px;text-align:center;letter-spacing:4px;box-sizing:border-box;margin-bottom:10px;">' +
    '<div id="pin-err-msg" style="color:#dc2626;font-size:12px;font-weight:700;margin-bottom:8px;"></div>' +
    '<div style="display:flex;gap:8px;">' +
      '<button type="button" id="btn-pin-ok" style="flex:1;padding:11px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">' + (!sudahPunyaPin ? '🔒 Kunci Sekarang' : (sedangTerkunci ? '🔓 Buka Kunci' : '🗑️ Hapus Kunci')) + '</button>' +
      '<button type="button" id="btn-pin-batal" style="flex:0.6;padding:11px;border:none;border-radius:12px;background:#e2e8f0;color:#334155;font-weight:800;font-size:13px;cursor:pointer;">Batal</button>' +
    '</div>';

  overlay.appendChild(kotak);
  document.body.appendChild(overlay);
  document.getElementById('btn-pin-batal').onclick = function() { overlay.remove(); };
  document.getElementById('btn-pin-ok').onclick = function() {
    var val = document.getElementById('inp-pin-dek').value.trim();
    if (!val) { document.getElementById('pin-err-msg').innerText = 'PIN tidak boleh kosong!'; return; }
    if (!sudahPunyaPin) {
      meta.pin = val; metaDekUtama[namaDek] = meta; simpanMetaDek();
      delete dekTerbukaSesiIni[namaDek]; overlay.remove(); renderBeranda();
    } else if (val === meta.pin) {
      if (sedangTerkunci) { dekTerbukaSesiIni[namaDek] = true; }
      else { delete meta.pin; metaDekUtama[namaDek] = meta; simpanMetaDek(); delete dekTerbukaSesiIni[namaDek]; }
      overlay.remove(); renderBeranda();
    } else {
      document.getElementById('pin-err-msg').innerText = '❌ PIN Salah! Coba lagi.';
    }
  };
}
// =========================================================
// TAHAP 2 (BAGIAN 2: IKON PROFIL POJOK KIRI ATAS & RAPOR SISWA)
// =========================================================
function pasangTombolProfilAtas() {
  var homeSec = document.getElementById('gq-home');
  if (!homeSec || document.getElementById('btn-profil-siswa')) return;

  var stats = bacaStatistik();
  var totalSkor = 0;
  Object.keys(stats).forEach(function(k) { totalSkor += (stats[k].best || 0); });
  var level = Math.floor(totalSkor / 500) + 1;

  var btn = document.createElement('button');
  btn.id = 'btn-profil-siswa';
  btn.type = 'button';
  btn.style.cssText = 'position:absolute;top:10px;left:10px;z-index:20;background:rgba(255,255,255,0.2);color:#fff;border:1.5px solid rgba(255,255,255,0.5);padding:6px 12px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;backdrop-filter:blur(4px);';
  btn.innerHTML = '🧑‍🎓 Lv.' + level;
  btn.onclick = bukaModalProfilSiswa;
  homeSec.appendChild(btn);
}

function perbaruiBadgeProfilAtas() {
  pasangTombolProfilAtas();
  var btn = document.getElementById('btn-profil-siswa');
  if (!btn) return;
  var stats = bacaStatistik();
  var totalSkor = 0;
  Object.keys(stats).forEach(function(k) { totalSkor += (stats[k].best || 0); });
  var level = Math.floor(totalSkor / 500) + 1;
  btn.innerHTML = '🧑‍🎓 Lv.' + level;
}

function bukaModalProfilSiswa() {
  var stats = bacaStatistik();
  var totalSkor = 0, totalMain = 0, daftarRapor = '';
  Object.keys(stats).forEach(function(judul) {
    var s = stats[judul];
    if (s && s.main > 0) {
      totalSkor += (s.best || 0);
      totalMain += (s.main || 0);
      daftarRapor += '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #e2e8f0;font-size:12px;"><span>📄 ' + judul + ' (' + s.main + 'x)</span><b style="color:#4338ca;">🏆 ' + s.best + '</b></div>';
    }
  });

  var level = Math.floor(totalSkor / 500) + 1;
  var sisaXp = totalSkor % 500;
  var persenXp = Math.round((sisaXp / 500) * 100);
  var gelar = level >= 10 ? '👑 Maha Guru' : (level >= 6 ? '🌟 Bintang Kelas' : (level >= 3 ? '🚀 Pejuang Ilmu' : '🌱 Pelajar Pemula'));

  var lama = document.getElementById('modal-apk-overlay');
  if (lama) lama.remove();
  var overlay = document.createElement('div');
  overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';

  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:420px;border-radius:20px;padding:18px;box-shadow:0 15px 35px rgba(0,0,0,0.4);max-height:85vh;overflow-y:auto;';
  kotak.innerHTML =
    '<div style="text-align:center;margin-bottom:12px;">' +
      '<div style="font-size:40px;">🧑‍🎓</div>' +
      '<div style="font-size:18px;font-weight:900;color:#312e81;">Profil & Rapor Belajar</div>' +
      '<div style="display:inline-block;background:#fef3c7;color:#92400e;font-size:12px;font-weight:800;padding:4px 12px;border-radius:999px;margin-top:4px;">Level ' + level + ' • ' + gelar + '</div>' +
    '</div>' +
    '<div style="background:#f1f5f9;padding:10px;border-radius:12px;margin-bottom:12px;">' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#475569;margin-bottom:4px;"><span>Progres ke Level ' + (level + 1) + '</span><span>' + sisaXp + ' / 500 XP</span></div>' +
      '<div style="height:10px;background:#cbd5e1;border-radius:999px;overflow:hidden;"><div style="width:' + persenXp + '%;height:100%;background:linear-gradient(90deg,#4f46e5,#ec4899);"></div></div>' +
      '<div style="display:flex;justify-content:space-around;margin-top:10px;text-align:center;">' +
        '<div><div style="font-size:16px;font-weight:900;color:#4338ca;">' + totalSkor + '</div><div style="font-size:11px;color:#64748b;">Total Rekor</div></div>' +
        '<div><div style="font-size:16px;font-weight:900;color:#0d9488;">' + totalMain + 'x</div><div style="font-size:11px;color:#64748b;">Total Main</div></div>' +
      '</div>' +
    '</div>' +
    '<div style="font-size:13px;font-weight:800;color:#312e81;margin-bottom:6px;">📊 Riwayat Nilai Per Kuis:</div>' +
    '<div style="max-height:160px;overflow-y:auto;margin-bottom:12px;">' + (daftarRapor || '<div style="font-size:12px;color:#64748b;text-align:center;padding:12px;">Belum ada kuis yang dimainkan.</div>') + '</div>' +
    '<button type="button" id="btn-tutup-profil" style="width:100%;padding:11px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">Tutup Profil</button>';

  overlay.appendChild(kotak);
  document.body.appendChild(overlay);
  document.getElementById('btn-tutup-profil').onclick = function() { overlay.remove(); };
}
// =========================================================
// TAHAP 2 (BAGIAN 3: INTEGRASI KUNCI PIN KE DEK & SUBDEK)
// =========================================================
renderBeranda = function() {
  perbaruiBadgeProfilAtas();
  var box = document.getElementById('deck-list-container');
  var btnBack = document.getElementById('btn-back-folder');
  if (!box) return;
  box.innerHTML = '';
  var stats = bacaStatistik();

  var btnBuatUtama = document.querySelector('#gq-home .gq-btn-main');
  if (btnBuatUtama) {
    if (dekUtamaAktif === null) {
      btnBuatUtama.style.display = 'block';
      btnBuatUtama.innerText = '➕ BUAT DEK UTAMA BARU';
      btnBuatUtama.onclick = function() { bukaFormDekUtama('baru', ''); };
    } else if (cekDekTerkunci(dekUtamaAktif)) {
      btnBuatUtama.style.display = 'none';
    } else {
      btnBuatUtama.style.display = 'block';
      btnBuatUtama.innerText = '➕ TAMBAH SUBDEK / KUIS BARU';
      btnBuatUtama.onclick = function() { buatPaketBaru(); };
    }
  }

  if (dekUtamaAktif === null) {
    if (btnBack) btnBack.style.display = 'none';
    var kelompok = {}, urutanDek = [];
    daftarPaket.forEach(function(p) {
      var namaDek = (p.mapel || 'Umum').trim();
      if (!kelompok[namaDek]) { kelompok[namaDek] = { subdek: 0, totalSoal: 0, sudahMain: 0, totalSkor: 0 }; urutanDek.push(namaDek); }
      kelompok[namaDek].subdek++;
      kelompok[namaDek].totalSoal += hitungGrupSoal(p);
      var st = stats[p.judul];
      if (st && st.main > 0) { kelompok[namaDek].sudahMain++; kelompok[namaDek].totalSkor += st.best; }
    });

    urutanDek.forEach(function(namaDek) {
      var info = kelompok[namaDek], amanNama = namaDek.replace(/'/g, "\\'"), meta = metaDekUtama[namaDek] || {};
      var terkunci = cekDekTerkunci(namaDek), punyaPin = !!meta.pin;
      var ikonKunci = terkunci ? '🔒' : (punyaPin ? '🔓' : '🔑');
      var deskHtml = meta.deskripsi ? '<div style="font-size:12px;color:#64748b;margin-bottom:8px;">' + meta.deskripsi + '</div>' : '';

      var tombolKelola = terkunci ?
        '<button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusDekUtama(\'' + amanNama + '\')">🗑️</button>' :
        '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="bukaFormDekUtama(\'edit\', \'' + amanNama + '\')">✏️</button>' +
        '<button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusDekUtama(\'' + amanNama + '\')">🗑️</button>';

      box.innerHTML +=
        '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;' + (terkunci ? 'border:2px solid #fbbf24;' : '') + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="background:#eef2ff;color:#4338ca;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">📊 ' + info.sudahMain + '/' + info.subdek + ' • 🏆 ' + info.totalSkor + '</span>' +
            '<span style="font-size:11px;font-weight:700;color:#64748b;">' + (terkunci ? '🔒 Terkunci • ' : '') + info.totalSoal + ' Soal</span>' +
          '</div>' +
          '<div class="beranda-title" style="font-size:16px;margin-bottom:2px;">📁 ' + namaDek + '</div>' + deskHtml +
          '<div class="beranda-actions" style="margin-top:8px;">' +
            '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="bukaFolderDek(\'' + amanNama + '\')">📂 Buka</button>' +
            '<button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="mainkanSemuaSubdek(\'' + amanNama + '\')">🔥 Semua</button>' +
            '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="kelolaKunciDek(\'' + amanNama + '\')" title="Kunci / Buka PIN">' + ikonKunci + '</button>' +
            tombolKelola +
          '</div>' +
        '</div>';
    });
    return;
  }

  var dekIniTerkunci = cekDekTerkunci(dekUtamaAktif);
  if (btnBack) { btnBack.style.display = 'block'; btnBack.innerText = '← Semua Dek Utama  /  📁 ' + dekUtamaAktif + (dekIniTerkunci ? ' 🔒' : ''); }
  var adaSubdek = false;
  daftarPaket.forEach(function(p, idx) {
    if ((p.mapel || 'Umum').trim() !== dekUtamaAktif) return;
    adaSubdek = true;
    var jmlSoal = hitungGrupSoal(p), st = stats[p.judul] || { best: 0, main: 0 };
    var lulus = st.best >= (p.target || 500) && st.main > 0;
    var badgeStat = st.main > 0 ? (lulus ? '✅ Lulus' : '🎯 ' + (p.target || 500)) + ' • 🏆 ' + st.best + ' • 🎮 ' + st.main + 'x' : '🆕 Baru • 🎯 Target ' + (p.target || 500);

    var aksiSubdek = dekIniTerkunci
      ? '<button type="button" class="btn-mini btn-play-deck" style="padding:9px;font-size:13px;" onclick="pilihDanMain(' + idx + ')">▶ Mulai Kerjakan Kuis</button>'
      : '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="pilihDanMain(' + idx + ')">▶ Main</button>' +
        '<button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="bukaEditor(' + idx + ')">✏️</button>' +
        '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="ubahSubdekKeDekUtama(' + idx + ')">⭐</button>' +
        '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="duplikatPaket(' + idx + ')">📋</button>' +
        '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="bagikanPaket(' + idx + ')">📤</button>' +
        '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="unduhFilePaket(' + idx + ')">💾</button>' +
        '<button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusPaket(' + idx + ')">🗑️</button>';

    box.innerHTML +=
      '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<span style="background:' + (lulus ? '#dcfce7' : '#f1f5f9') + ';color:' + (lulus ? '#166534' : '#475569') + ';font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">' + badgeStat + '</span>' +
          '<span style="font-size:11px;font-weight:700;color:#64748b;">' + jmlSoal + ' Soal</span>' +
        '</div>' +
        '<div class="beranda-title" style="font-size:16px;margin-bottom:8px;">📄 ' + p.judul + '</div>' +
        '<div class="beranda-actions">' + aksiSubdek + '</div>' +
      '</div>';
  });
  if (!adaSubdek) tutupFolderDek();
};

renderBeranda();
// =========================================================
// PERBAIKAN MODAL APK + STRUKTUR FOLDER BERTINGKAT (BAGIAN A)
// =========================================================
var subdekFolderAktif = null;

function tampilkanModalApk(judul, pesan, isiTeks, namaFile, aksiKonfirmasi) {
  var lama = document.getElementById('modal-apk-overlay');
  if (lama) lama.remove();
  var overlay = document.createElement('div');
  overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:420px;border-radius:20px;padding:18px;box-shadow:0 15px 35px rgba(0,0,0,0.4);';
  var html = '<div style="font-size:18px;font-weight:800;color:#312e81;margin-bottom:8px;">' + judul + '</div>';
  if (pesan) html += '<div style="font-size:13px;color:#475569;margin-bottom:12px;">' + pesan + '</div>';
  if (isiTeks) {
    html += '<textarea id="modal-apk-teks" readonly style="width:100%;height:100px;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:12px;box-sizing:border-box;margin-bottom:10px;">' + isiTeks + '</textarea>';
    html += '<button type="button" id="btn-apk-copy" style="width:100%;padding:11px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:800;font-size:13px;margin-bottom:8px;">📋 Salin Otomatis</button>';
  }
  if (namaFile) html += '<a id="btn-apk-dl" style="display:block;text-align:center;padding:12px;border-radius:12px;background:#16a34a;color:#fff;font-weight:800;font-size:14px;text-decoration:none;margin-bottom:8px;">💾 Mulai Unduh (' + namaFile.nama + ')</a>';
  html += '<div style="display:flex;gap:8px;">';
  if (aksiKonfirmasi) html += '<button type="button" id="btn-apk-ya" style="flex:1;padding:11px;border:none;border-radius:12px;background:#dc2626;color:#fff;font-weight:800;font-size:13px;">🗑️ Ya, Hapus</button>';
  html += '<button type="button" id="btn-apk-tutup" style="flex:1;padding:11px;border:none;border-radius:12px;background:#e2e8f0;color:#334155;font-weight:800;font-size:13px;">Tutup</button></div>';
  kotak.innerHTML = html;
  overlay.appendChild(kotak);
  document.body.appendChild(overlay);
  document.getElementById('btn-apk-tutup').onclick = function() { overlay.remove(); };
  if (isiTeks) {
    document.getElementById('btn-apk-copy').onclick = function() {
      var a = document.getElementById('modal-apk-teks'); a.focus(); a.select(); a.setSelectionRange(0, 999999);
      try { document.execCommand('copy'); } catch (e) {}
      salinTeksHP(a.value);
      this.innerText = '✅ Berhasil Disalin!'; this.style.background = '#16a34a';
    };
  }
  if (namaFile) {
    var dl = document.getElementById('btn-apk-dl');
    dl.setAttribute('href', 'data:application/octet-stream;charset=utf-8,' + encodeURIComponent(namaFile.isi));
    dl.setAttribute('download', namaFile.nama);
    dl.onclick = function(e) { if (simpanFileHP(namaFile.nama, namaFile.isi)) e.preventDefault(); };
  }
  if (aksiKonfirmasi) document.getElementById('btn-apk-ya').onclick = function() { overlay.remove(); aksiKonfirmasi(); };
}

bagikanPaket = function(idx) {
  var p = daftarPaket[idx]; if (!p) return;
  var kode = 'KUIS-' + btoa(unescape(encodeURIComponent(JSON.stringify(p))));
  tampilkanModalApk('📤 Bagikan Kode Kuis', 'Tekan Salin Otomatis di bawah:', kode, null, null);
};

unduhFilePaket = function(idx) {
  var p = daftarPaket[idx]; if (!p) return;
  var namaFile = (p.judul || 'paket_kuis').replace(/[^a-zA-Z0-9_-]/g, '_') + '.kuis';
  tampilkanModalApk('💾 Unduh File Kuis', 'Ketuk tombol hijau untuk menyimpan file:', null, { nama: namaFile, isi: JSON.stringify(p, null, 2) }, null);
};

function bukaSubdekFolder(namaSub) { subdekFolderAktif = namaSub; renderBeranda(); window.scrollTo(0, 0); }
tutupFolderDek = function() {
  if (subdekFolderAktif !== null) { subdekFolderAktif = null; renderBeranda(); return; }
  dekUtamaAktif = null; renderBeranda(); window.scrollTo(0, 0);
};
// =========================================================
// BAGIAN B: SUBDEK FOLDER DI ATAS & KUIS DI BAWAH
// =========================================================
function buatSubdekFolderBaru() {
  var lama = document.getElementById('modal-apk-overlay'); if (lama) lama.remove();
  var overlay = document.createElement('div'); overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:380px;border-radius:20px;padding:18px;';
  kotak.innerHTML =
    '<div style="font-size:17px;font-weight:800;color:#312e81;margin-bottom:8px;">📁 Buat Subdek (Folder) Baru</div>' +
    '<input id="inp-sub-nama" type="text" placeholder="Contoh: Bab 1 Ekosistem" style="width:100%;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;box-sizing:border-box;margin-bottom:12px;">' +
    '<div style="display:flex;gap:8px;"><button type="button" id="btn-ok-sub" style="flex:1;padding:10px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:800;">Buat Folder</button><button type="button" id="btn-btl-sub" style="flex:0.6;padding:10px;border:none;border-radius:12px;background:#e2e8f0;color:#334155;font-weight:800;">Batal</button></div>';
  overlay.appendChild(kotak); document.body.appendChild(overlay);
  document.getElementById('btn-btl-sub').onclick = function() { overlay.remove(); };
  document.getElementById('btn-ok-sub').onclick = function() {
    var nama = document.getElementById('inp-sub-nama').value.trim(); if (!nama) return;
    daftarPaket.push({ judul: 'Kuis 1 - ' + nama, mapel: dekUtamaAktif, subdek: nama, tugas: 'Kerjakan dengan teliti!', target: 500, hadiah: 'Hebat!', bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah', kompleks: '', bs: '' });
    tulisSimpanan('gq_paket_soal', daftarPaket); overlay.remove(); renderBeranda();
  };
}

buatPaketBaru = function() { bukaEditor(daftarPaket.length); };

var _renderBerandaAsli2 = renderBeranda;
renderBeranda = function() {
  if (dekUtamaAktif === null) { subdekFolderAktif = null; _renderBerandaAsli2(); return; }
  perbaruiBadgeProfilAtas();
  var box = document.getElementById('deck-list-container'), btnBack = document.getElementById('btn-back-folder');
  if (!box) return; box.innerHTML = '';
  var stats = bacaStatistik(), terkunci = cekDekTerkunci(dekUtamaAktif);

  var btnUtama = document.querySelector('#gq-home .gq-btn-main');
  var btnSub = document.getElementById('btn-tambah-folder-subdek');
  if (!btnSub && btnUtama) {
    btnSub = document.createElement('button'); btnSub.id = 'btn-tambah-folder-subdek'; btnSub.type = 'button';
    btnSub.className = 'gq-btn gq-btn-sec'; btnSub.style.marginBottom = '10px';
    btnUtama.parentNode.insertBefore(btnSub, btnUtama);
  }
  if (btnUtama) { btnUtama.style.display = terkunci ? 'none' : 'block'; btnUtama.innerText = '➕ TAMBAH KUIS'; btnUtama.onclick = buatPaketBaru; }
  if (btnSub) {
    btnSub.style.display = (!terkunci && subdekFolderAktif === null) ? 'block' : 'none';
    btnSub.innerText = '📁 BUAT SUBDEK (FOLDER)'; btnSub.onclick = buatSubdekFolderBaru;
  }

  if (btnBack) {
    btnBack.style.display = 'block';
    btnBack.innerText = subdekFolderAktif ? ('← ' + dekUtamaAktif + '  /  📂 ' + subdekFolderAktif) : ('← Semua Dek Utama  /  📁 ' + dekUtamaAktif + (terkunci ? ' 🔒' : ''));
  }

  // 1. Tampilkan Daftar Subdek (Folder) di Bagian Atas
  if (subdekFolderAktif === null) {
    var mapSub = {}, listSub = [];
    daftarPaket.forEach(function(p) {
      if ((p.mapel || 'Umum').trim() === dekUtamaAktif && p.subdek) {
        if (!mapSub[p.subdek]) { mapSub[p.subdek] = 0; listSub.push(p.subdek); }
        mapSub[p.subdek]++;
      }
    });
    listSub.forEach(function(ns) {
      var aman = ns.replace(/'/g, "\\'");
      box.innerHTML += '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;border-left:5px solid #4f46e5;"><div style="display:flex;justify-content:space-between;align-items:center;"><div class="beranda-title" style="font-size:15px;margin:0;">📂 ' + ns + '</div><button type="button" class="btn-mini btn-play-deck" style="flex:0 0 auto;padding:7px 14px;font-size:12px;" onclick="bukaSubdekFolder(\'' + aman + '\')">Buka (' + mapSub[ns] + ' Kuis)</button></div></div>';
    });
  }

  // 2. Tampilkan Daftar Kuis di Bagian Bawah
  daftarPaket.forEach(function(p, idx) {
    if ((p.mapel || 'Umum').trim() !== dekUtamaAktif) return;
    if ((p.subdek || '') !== (subdekFolderAktif || '')) return;
    var jml = hitungGrupSoal(p), st = stats[p.judul] || { best: 0, main: 0 }, lulus = st.best >= (p.target || 500) && st.main > 0;
    var badge = st.main > 0 ? (lulus ? '✅ Lulus' : '🎯 ' + (p.target || 500)) + ' • 🏆 ' + st.best : '🆕 Baru • 🎯 ' + (p.target || 500);
    var aksi = terkunci
      ? '<button type="button" class="btn-mini btn-play-deck" style="padding:9px;font-size:13px;" onclick="pilihDanMain(' + idx + ')">▶ Mulai Kuis</button>'
      : '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="pilihDanMain(' + idx + ')">▶ Main</button><button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="bukaEditor(' + idx + ')">✏️</button><button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="duplikatPaket(' + idx + ')">📋</button><button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="bagikanPaket(' + idx + ')">📤</button><button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusPaket(' + idx + ')">🗑️</button>';
    box.innerHTML += '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;"><div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span style="background:' + (lulus ? '#dcfce7' : '#f1f5f9') + ';color:' + (lulus ? '#166534' : '#475569') + ';font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">' + badge + '</span><span style="font-size:11px;font-weight:700;color:#64748b;">' + jml + ' Soal</span></div><div class="beranda-title" style="font-size:16px;margin-bottom:8px;">📄 ' + p.judul + '</div><div class="beranda-actions">' + aksi + '</div></div>';
  });
};

renderBeranda();
// =========================================================
// UPDATE FOLDER BERSARANG TAK TERBATAS (BAGIAN 1)
// =========================================================
var jalurSubdekAktif = '';

function bukaSubdekBersarang(namaBaru) {
  jalurSubdekAktif = jalurSubdekAktif ? (jalurSubdekAktif + '/' + namaBaru) : namaBaru;
  renderBeranda();
  window.scrollTo(0, 0);
}

tutupFolderDek = function() {
  if (jalurSubdekAktif !== '') {
    var bagian = jalurSubdekAktif.split('/');
    bagian.pop();
    jalurSubdekAktif = bagian.join('/');
    renderBeranda();
    return;
  }
  dekUtamaAktif = null;
  renderBeranda();
  window.scrollTo(0, 0);
};

function kelolaSubdekFolder(mode, namaSubLama) {
  var lama = document.getElementById('modal-apk-overlay'); if (lama) lama.remove();
  var overlay = document.createElement('div'); overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:380px;border-radius:20px;padding:18px;';
  kotak.innerHTML =
    '<div style="font-size:17px;font-weight:800;color:#312e81;margin-bottom:8px;">' + (mode === 'edit' ? '✏️ Ubah Nama Subdek' : '📁 Buat Subdek Baru') + '</div>' +
    '<input id="inp-sub-nama" type="text" value="' + (namaSubLama || '') + '" placeholder="Nama folder subdek..." style="width:100%;padding:10px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;box-sizing:border-box;margin-bottom:12px;">' +
    '<div style="display:flex;gap:8px;"><button type="button" id="btn-ok-sub" style="flex:1;padding:10px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-weight:800;">Simpan</button><button type="button" id="btn-btl-sub" style="flex:0.6;padding:10px;border:none;border-radius:12px;background:#e2e8f0;color:#334155;font-weight:800;">Batal</button></div>';
  overlay.appendChild(kotak); document.body.appendChild(overlay);
  document.getElementById('btn-btl-sub').onclick = function() { overlay.remove(); };
  document.getElementById('btn-ok-sub').onclick = function() {
    var nama = document.getElementById('inp-sub-nama').value.replace(/\//g, '-').trim();
    if (!nama) return;
    var prefixLama = jalurSubdekAktif ? (jalurSubdekAktif + '/' + namaSubLama) : namaSubLama;
    var prefixBaru = jalurSubdekAktif ? (jalurSubdekAktif + '/' + nama) : nama;
    if (mode === 'edit' && namaSubLama) {
      daftarPaket.forEach(function(p) {
        if ((p.mapel || 'Umum').trim() === dekUtamaAktif && p.subdek) {
          if (p.subdek === prefixLama) p.subdek = prefixBaru;
          else if (p.subdek.indexOf(prefixLama + '/') === 0) p.subdek = prefixBaru + p.subdek.slice(prefixLama.length);
        }
      });
    } else {
      daftarPaket.push({ judul: 'Kuis 1 - ' + nama, mapel: dekUtamaAktif, subdek: prefixBaru, tugas: 'Kerjakan dengan teliti!', target: 500, hadiah: 'Hebat!', bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah', kompleks: '', bs: '' });
    }
    tulisSimpanan('gq_paket_soal', daftarPaket); overlay.remove(); renderBeranda();
  };
}
// =========================================================
// UPDATE FOLDER BERSARANG TAK TERBATAS (BAGIAN 2)
// =========================================================
function mainkanSemuaDalamSubdek(prefixSub) {
  var gab = { judul: 'Gabungan: ' + prefixSub.split('/').pop(), mapel: dekUtamaAktif, tugas: 'Latihan gabungan subdek', target: 800, hadiah: 'Luar biasa!', bank: '', kompleks: '', bs: '' };
  daftarPaket.forEach(function(p) {
    if ((p.mapel || 'Umum').trim() === dekUtamaAktif && (p.subdek === prefixSub || (p.subdek && p.subdek.indexOf(prefixSub + '/') === 0))) {
      if (p.bank) gab.bank += (gab.bank ? '\n' : '') + p.bank;
      if (p.kompleks) gab.kompleks += (gab.kompleks ? '\n' : '') + p.kompleks;
      if (p.bs) gab.bs += (gab.bs ? '\n' : '') + p.bs;
    }
  });
  if (window.muatPaketBaruKeMesin) { tampilkanLayar('gq-start'); window.muatPaketBaruKeMesin(gab); }
}

function hapusSubdekFolder(namaSub) {
  var prefix = jalurSubdekAktif ? (jalurSubdekAktif + '/' + namaSub) : namaSub;
  var sisa = daftarPaket.filter(function(p) {
    return !((p.mapel || 'Umum').trim() === dekUtamaAktif && (p.subdek === prefix || (p.subdek && p.subdek.indexOf(prefix + '/') === 0)));
  });
  if (sisa.length === 0) { tampilkanModalApk('⚠️ Tidak Bisa Dihapus', 'Minimal harus ada 1 kuis tersisa di aplikasi.', null, null, null); return; }
  tampilkanModalApk('🗑️ Hapus Subdek?', 'Seluruh folder dan kuis di dalam <b>"' + namaSub + '"</b> akan dihapus.', null, null, function() {
    var soalBank = bankCabut(daftarPaket.filter(function(p) { return sisa.indexOf(p) < 0; }));
    var cadangan = { paket: JSON.parse(JSON.stringify(daftarPaket)), meta: JSON.parse(JSON.stringify(metaDekUtama)), soalBank: soalBank };
    daftarPaket = sisa; tulisSimpanan('gq_paket_soal', daftarPaket); renderBeranda();
    tampilkanToastUndo('🗑️ Subdek "' + namaSub + '" dihapus.', cadangan);
  });
}

buatPaketBaru = function() {
  daftarPaket.push({ judul: 'Kuis Baru ' + (daftarPaket.length + 1), mapel: dekUtamaAktif || 'Umum', subdek: jalurSubdekAktif, tugas: 'Kerjakan dengan teliti!', target: 500, hadiah: 'Selamat!', bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah', kompleks: '', bs: '' });
  tulisSimpanan('gq_paket_soal', daftarPaket); bukaEditor(daftarPaket.length - 1);
};

renderBeranda = function() {
  if (dekUtamaAktif === null) { jalurSubdekAktif = ''; _renderBerandaAsli2(); return; }
  perbaruiBadgeProfilAtas();
  var box = document.getElementById('deck-list-container'), btnBack = document.getElementById('btn-back-folder');
  if (!box) return; box.innerHTML = '';
  var stats = bacaStatistik(), terkunci = cekDekTerkunci(dekUtamaAktif);

  var btnUtama = document.querySelector('#gq-home .gq-btn-main'), btnSub = document.getElementById('btn-tambah-folder-subdek');
  if (btnUtama) { btnUtama.style.display = terkunci ? 'none' : 'block'; btnUtama.innerText = '➕ TAMBAH KUIS'; btnUtama.onclick = buatPaketBaru; }
  if (btnSub) { btnSub.style.display = terkunci ? 'none' : 'block'; btnSub.innerText = '📁 BUAT SUBDEK (FOLDER)'; btnSub.onclick = function() { kelolaSubdekFolder('baru', ''); }; }
  if (btnBack) { btnBack.style.display = 'block'; btnBack.innerText = '← ' + dekUtamaAktif + (jalurSubdekAktif ? ' / ' + jalurSubdekAktif.replace(/\//g, ' / ') : '') + (terkunci ? ' 🔒' : ''); }

  // 1. Kumpulkan Subdek (Folder) di level saat ini (tampil paling atas dengan gaya kartu Dek Utama)
  var mapSub = {}, urutanSub = [];
  daftarPaket.forEach(function(p) {
    if ((p.mapel || 'Umum').trim() !== dekUtamaAktif || !p.subdek) return;
    if (jalurSubdekAktif && p.subdek.indexOf(jalurSubdekAktif + '/') !== 0) return;
    if (!jalurSubdekAktif && p.subdek === '') return;
    var sisaJalur = jalurSubdekAktif ? p.subdek.slice(jalurSubdekAktif.length + 1) : p.subdek;
    if (!sisaJalur) return;
    var segmen = sisaJalur.split('/');
    var namaAnak = segmen[0];
    if (!mapSub[namaAnak]) { mapSub[namaAnak] = { subFolder: {}, jmlKuis: 0, jmlSoal: 0 }; urutanSub.push(namaAnak); }
    if (segmen.length > 1) mapSub[namaAnak].subFolder[segmen[1]] = true;
    mapSub[namaAnak].jmlKuis++;
    mapSub[namaAnak].jmlSoal += hitungGrupSoal(p);
  });

  urutanSub.forEach(function(namaSub) {
    var info = mapSub[namaSub], aman = namaSub.replace(/'/g, "\\'"), jmlSub = Object.keys(info.subFolder).length;
    var prefixPenuh = (jalurSubdekAktif ? (jalurSubdekAktif + '/' + namaSub) : namaSub).replace(/'/g, "\\'");
    var aksiSub = terkunci ? '<button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusSubdekFolder(\'' + aman + '\')">🗑️</button>' : '<button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="kelolaSubdekFolder(\'edit\', \'' + aman + '\')">✏️</button><button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusSubdekFolder(\'' + aman + '\')">🗑️</button>';
    box.innerHTML +=
      '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;border-left:5px solid #4f46e5;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<span style="background:#eef2ff;color:#4338ca;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">📁 ' + jmlSub + ' Subdek • 📄 ' + info.jmlKuis + ' Kuis</span>' +
          '<span style="font-size:11px;font-weight:700;color:#64748b;">' + info.jmlSoal + ' Soal</span>' +
        '</div>' +
        '<div class="beranda-title" style="font-size:16px;margin-bottom:6px;">📂 ' + namaSub + '</div>' +
        '<div class="beranda-actions"><button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="bukaSubdekBersarang(\'' + aman + '\')">📂 Buka</button><button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="mainkanSemuaDalamSubdek(\'' + prefixPenuh + '\')">🔥 Semua</button>' + aksiSub + '</div>' +
      '</div>';
  });

  // 2. Tampilkan Kuis-kuis yang berada langsung di level folder ini di bagian bawah
  daftarPaket.forEach(function(p, idx) {
    if ((p.mapel || 'Umum').trim() !== dekUtamaAktif || (p.subdek || '') !== jalurSubdekAktif) return;
    var jml = hitungGrupSoal(p), st = stats[p.judul] || { best: 0, main: 0 }, lulus = st.best >= (p.target || 500) && st.main > 0;
    var badge = st.main > 0 ? (lulus ? '✅ Lulus' : '🎯 ' + (p.target || 500)) + ' • 🏆 ' + st.best : '🆕 Baru • 🎯 ' + (p.target || 500);
                            var aksi = terkunci
              ? '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="pilihDanMain(' + idx + ')">▶ Mulai Kuis</button><button type="button" class="btn-mini btn-materi-deck" style="padding:8px;font-size:12px;background:#e0e7ff;color:#312e81;border:1px solid #c7d2fe;" onclick="bukaModalMateri(' + idx + ')">📖 Materi</button><button type="button" class="btn-mini" style="flex:0.32;padding:8px;font-size:12px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;" onclick="bukaModalRiwayatKuis(' + idx + ')">🏆</button><button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusPaket(' + idx + ')">🗑️</button>'
              : '<button type="button" class="btn-mini btn-play-deck" style="padding:8px;font-size:12px;" onclick="pilihDanMain(' + idx + ')">▶ Main</button><button type="button" class="btn-mini btn-materi-deck" style="padding:8px;font-size:12px;background:#e0e7ff;color:#312e81;border:1px solid #c7d2fe;" onclick="bukaModalMateri(' + idx + ')">📖 Materi</button><button type="button" class="btn-mini" style="flex:0.32;padding:8px;font-size:12px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;" onclick="bukaModalRiwayatKuis(' + idx + ')">🏆</button><button type="button" class="btn-mini btn-edit-deck" style="padding:8px;font-size:12px;" onclick="bukaEditor(' + idx + ')">✏️</button><button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="duplikatPaket(' + idx + ')">📋</button><button type="button" class="btn-mini btn-edit-deck" style="flex:0.32;padding:8px;" onclick="bagikanPaket(' + idx + ')">📤</button><button type="button" class="btn-mini btn-del-deck" style="flex:0.32;padding:8px;" onclick="hapusPaket(' + idx + ')">🗑️</button>';

    box.innerHTML += '<div class="beranda-card" style="padding:12px 14px;margin-bottom:10px;border-radius:16px;"><div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span style="background:' + (lulus ? '#dcfce7' : '#f1f5f9') + ';color:' + (lulus ? '#166534' : '#475569') + ';font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;">' + badge + '</span><span style="font-size:11px;font-weight:700;color:#64748b;">' + jml + ' Soal</span></div><div class="beranda-title" style="font-size:16px;margin-bottom:8px;">📄 ' + p.judul + '</div><div class="beranda-actions">' + aksi + '</div></div>';
  });
};

renderBeranda();
(function pasangTombolMateriIdentitas() {
  var inpKelas = document.getElementById('gq-kelas');
  if (!inpKelas || document.getElementById('btn-materi-identitas')) return;
  var panelIdentitas = inpKelas.closest('.gq-panel');
  if (panelIdentitas) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-materi-identitas';
    btn.className = 'gq-btn gq-btn-sec';
    btn.style.cssText = 'margin-top:10px;margin-bottom:0;background:#e0e7ff;color:#312e81;border:2px solid #c7d2fe;font-weight:800;';
    btn.innerHTML = '📖 BACA MATERI PELAJARAN';
    btn.onclick = function() {
      var idxAktif = typeof indexAktif !== 'undefined' ? indexAktif : 0;
      bukaModalMateri(idxAktif);
    };
    panelIdentitas.appendChild(btn);
  }
})();

// =========================================================
// FIX TOMBOL BUAT SUBDEK FOLDER BERSARANG
// =========================================================
(function() {
  var _rvLama = renderBeranda;
  renderBeranda = function() {
    var btnUtama = document.querySelector('#gq-home .gq-btn-main');
    if (btnUtama && !document.getElementById('btn-tambah-folder-subdek')) {
      var b = document.createElement('button');
      b.id = 'btn-tambah-folder-subdek'; b.type = 'button';
      b.className = 'gq-btn gq-btn-sec'; b.style.marginBottom = '10px';
      btnUtama.parentNode.insertBefore(b, btnUtama);
    }
    _rvLama();
  };
  renderBeranda();
})();
// =========================================================
// UPDATE v2.0 - TAHAP 3 (BAGIAN 1: MESIN PEMISAH SOAL AI)
// =========================================================
function konversiTeksAiKeTemplate(teksMentah) {
  var hasilPG = [], hasilBS = [];
  var blokSoal = teksMentah.replace(/\r/g, '').split(/\n\s*\n+/);

  blokSoal.forEach(function(blok) {
    var baris = blok.split('\n').map(function(b) { return b.trim(); }).filter(Boolean);
    if (baris.length < 2) return;

    var tanya = baris[0].replace(/^(\d+[\.\)]\s*|Soal\s*\d+[:\.\)]\s*)/i, '').trim();
    var opsi = [], kunciHuruf = '', kunciTeks = '';

    for (var i = 1; i < baris.length; i++) {
      var b = baris[i];
      var cekKunci = b.match(/^(?:Jawaban|Kunci|Ans|Answer)\s*[:\-]\s*(.+)$/i);
      if (cekKunci) {
        var val = cekKunci[1].trim();
        if (/^[A-Da-d][\.\)]?$/.test(val)) kunciHuruf = val[0].toUpperCase();
        else kunciTeks = val;
        continue;
      }
      var cekOpsi = b.match(/^(\*?)([A-Da-d])[\.\)]\s*(.+)$/);
      if (cekOpsi) {
        var isStar = cekOpsi[1] === '*' || /\*$/.test(cekOpsi[3]);
        var isiOpsi = cekOpsi[3].replace(/\*+$/g, '').trim();
        if (isStar) kunciHuruf = cekOpsi[2].toUpperCase();
        opsi.push({ huruf: cekOpsi[2].toUpperCase(), teks: isiOpsi });
      }
    }

    if (opsi.length >= 2) {
      var benar = '', salah = [];
      opsi.forEach(function(o) {
        if ((kunciHuruf && o.huruf === kunciHuruf) || (kunciTeks && o.teks.toLowerCase() === kunciTeks.toLowerCase())) {
          benar = o.teks;
        } else {
          salah.push(o.teks);
        }
      });
      if (!benar && opsi.length > 0) { benar = opsi[0].teks; salah = opsi.slice(1).map(function(x) { return x.teks; }); }
      while (salah.length < 3) salah.push('-');
      hasilPG.push(tanya + ' | ' + benar + ' | ' + salah[0] + ' | ' + salah[1] + ' | ' + salah[2] + ' | mudah');
    } else if (/^(B|S|Benar|Salah)$/i.test(kunciTeks)) {
      var bsVal = /^B/i.test(kunciTeks) ? 'B' : 'S';
      hasilBS.push(tanya + ' | ' + bsVal + ' | mudah');
    }
  });

  return { pg: hasilPG.join('\n'), bs: hasilBS.join('\n'), jmlPG: hasilPG.length, jmlBS: hasilBS.length };
}
// =========================================================
// UPDATE v2.0 - TAHAP 3 (BAGIAN 2: KOTAK AI PARSER DI EDITOR)
// =========================================================
function pasangKotakAiDiEditor() {
  var editorSec = document.getElementById('gq-editor');
  var bankArea = document.getElementById('ed-bank');
  if (!editorSec || !bankArea || document.getElementById('panel-ai-parser')) return;

  var panelPg = bankArea.closest('.gq-panel');
  if (!panelPg) return;

  var panelAi = document.createElement('div');
  panelAi.id = 'panel-ai-parser';
  panelAi.className = 'gq-panel';
  panelAi.style.cssText = 'color:#1e1b4b;border:2px solid #818cf8;background:#eef2ff;';
  panelAi.innerHTML =
    '<div class="gq-label" style="color:#3730a3;">🪄 Pemisah Soal Otomatis dari AI</div>' +
    '<div style="font-size:11px;color:#475569;margin-bottom:8px;">Tempel soal dari ChatGPT/Gemini (format 1. Tanya, A/B/C/D, Jawaban: B), lalu klik tombol proses:</div>' +
    '<textarea id="ed-ai-mentah" class="ed-input" rows="5" placeholder="1. Hewan pemakan daging disebut...\nA. Herbivora\nB. Karnivora\nC. Omnivora\nD. Insektivora\nJawaban: B"></textarea>' +
    '<div style="display:flex;gap:8px;margin-top:8px;">' +
      '<button type="button" id="btn-proses-ai" class="btn-mini btn-play-deck" style="padding:10px;font-size:12px;">⚡ Ubah ke Format Kuis</button>' +
      '<button type="button" id="btn-salin-prompt-ai" class="btn-mini btn-edit-deck" style="flex:0.7;padding:10px;font-size:12px;">📋 Salin Perintah AI</button>' +
    '</div>' +
    '<div id="ai-parser-status" style="font-size:12px;font-weight:700;color:#166534;margin-top:6px;"></div>';

  panelPg.parentNode.insertBefore(panelAi, panelPg);

  document.getElementById('btn-proses-ai').onclick = function() {
    var mentah = document.getElementById('ed-ai-mentah').value.trim();
    var stEl = document.getElementById('ai-parser-status');
    if (!mentah) { stEl.style.color = '#dc2626'; stEl.innerText = '⚠️ Tempelkan teks soal dari AI terlebih dahulu!'; return; }

    var hasil = konversiTeksAiKeTemplate(mentah);
    if (hasil.jmlPG === 0 && hasil.jmlBS === 0) {
      stEl.style.color = '#dc2626';
      stEl.innerText = '❌ Format tidak terbaca. Pastikan ada A/B/C/D dan baris "Jawaban: A/B/C/D".';
      return;
    }
    if (hasil.pg) {
      var lamaPg = bankArea.value.trim();
      bankArea.value = lamaPg ? (lamaPg + '\n' + hasil.pg) : hasil.pg;
    }
    var bsArea = document.getElementById('ed-bs');
    if (hasil.bs && bsArea) {
      var lamaBs = bsArea.value.trim();
      bsArea.value = lamaBs ? (lamaBs + '\n' + hasil.bs) : hasil.bs;
    }
    document.getElementById('ed-ai-mentah').value = '';
    stEl.style.color = '#166534';
    stEl.innerText = '✅ Berhasil memasukkan ' + hasil.jmlPG + ' PG & ' + hasil.jmlBS + ' Benar/Salah! Jangan lupa klik Simpan Paket.';
  };

  document.getElementById('btn-salin-prompt-ai').onclick = function() {
    var contohPrompt = 'Buatkan soal pilihan ganda SD tentang [TOPIK] dalam bentuk soal variasi: 5 konsep, tiap konsep 3 versi (total 15 soal). Format wajib per soal:\n1. Pertanyaan\nA. Pilihan 1\nB. Pilihan 2\nC. Pilihan 3\nD. Pilihan 4\nJawaban: B\nGrup: nama-konsep\nAturan Grup: 3 versi dari konsep yang sama memakai nama grup yang sama persis; konsep berbeda memakai nama grup berbeda (huruf kecil, tanpa spasi, tanpa tanda |). Penomoran berurutan sampai 15. Beri jarak 1 baris kosong antar soal.';
    if (window.PromptAI) PromptAI.buka('impor_pg', 'Soal PG Variasi (Impor Cepat)', contohPrompt);
    else tampilkanModalApk('📋 Perintah (Prompt) untuk AI', 'Salin perintah ini lalu kirim ke ChatGPT atau Gemini:', contohPrompt, null, null);
  };
}

var _bukaEditorAsli = bukaEditor;
bukaEditor = function(idx) {
  _bukaEditorAsli(idx);
  pasangKotakAiDiEditor();
};
pasangKotakAiDiEditor = function() {
  var lama = document.getElementById('panel-ai-parser');
  if (lama) lama.remove();

  // Pastikan juga jalan sedikit tertunda agar kotak PG Kompleks yang dibuat dinamis pasti terdeteksi
  setTimeout(function() {
    var daftarTarget = [
      { idArea: 'ed-bank', tipe: 'pg' },
      { idArea: 'ed-kompleks',  tipe: 'pgk' },
      { idArea: 'ed-bs',   tipe: 'bs' }
    ];

    daftarTarget.forEach(function(item) {
      var area = document.getElementById(item.idArea);
      if (!area) return;
      var barId = 'bar-ai-' + item.tipe;
      var barLama = document.getElementById(barId);
      if (barLama) barLama.remove();

      var bar = document.createElement('div');
      bar.id = barId;
      bar.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;margin-top:4px;';
      bar.innerHTML =
        '<button type="button" onclick="salinPromptPerTipe(\'' + item.tipe + '\')" style="flex:1;background:#e0e7ff;color:#312e81;border:1.5px solid #c7d2fe;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button>' +
        '<button type="button" onclick="bukaHalamanPemisahSoal(\'' + item.tipe + '\')" style="flex:1.2;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;border:none;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">🪄 Pisahkan & Pilih Soal</button>';
      area.parentNode.insertBefore(bar, area);
    });
  }, 150);
};

function salinPromptPerTipe(tipe) {
  var topik = (document.getElementById('ed-judul') || {}).value || 'Materi Pelajaran SD';
  var teksPrompt = '';

  var penjelasanVariasi =
    'Soal dibuat dalam bentuk SOAL VARIASI: ada 5 konsep soal berbeda, dan setiap konsep ditulis dalam 3 versi variasi (total 15 soal).\n' +
    'Satu konsep = tujuan belajar dan tingkat kesulitan yang sama, tetapi kalimat, angka, konteks, dan pilihan jawabannya berbeda, supaya siswa tidak sekadar menghafal jawaban. Aplikasi hanya akan menampilkan SATU versi dari tiap konsep.\n';
  var aturanGrup =
    'Setelah baris kunci, tulis satu baris: Grup: nama-konsep\n' +
    '   - Ketiga versi dari konsep yang sama WAJIB memakai nama grup yang SAMA PERSIS.\n' +
    '   - Konsep yang berbeda WAJIB memakai nama grup yang BERBEDA (contoh: pecahan-1, pecahan-2, pecahan-3).\n' +
    '   - Nama grup pendek, huruf kecil, tanpa spasi, tanpa tanda |.\n';

  if (tipe === 'pg') {
    teksPrompt =
      'Buatkan soal Pilihan Ganda SD tentang "' + topik + '" dengan bahasa yang mudah dipahami siswa.\n' +
      penjelasanVariasi + '\n' +
      'ATURAN WAJIB:\n' +
      '1. Penomoran 1. 2. 3. dst berurutan sampai 15 (jangan mengulang dari 1).\n' +
      '2. Pilihan jawaban wajib A. B. C. D. (masing-masing di baris baru). Hanya SATU jawaban yang benar, dan huruf kuncinya jangan selalu sama.\n' +
      '3. Tulis kunci jawaban dengan format: Jawaban: B\n' +
      '4. ' + aturanGrup +
      '5. Beri jarak 1 baris kosong antar soal.\n' +
      '6. JANGAN gunakan tanda bintang (**), huruf tebal, tanda |, atau penjelasan tambahan.\n\n' +
      'Contoh format wajib (2 versi dari konsep yang sama):\n' +
      '1. Ibu membeli 3 kantong apel, tiap kantong berisi 4 apel. Berapa semua apel Ibu?\n' +
      'A. 7\n' +
      'B. 12\n' +
      'C. 10\n' +
      'D. 14\n' +
      'Jawaban: B\n' +
      'Grup: perkalian-1\n\n' +
      '2. Ayah menata 5 baris kursi, tiap baris ada 3 kursi. Berapa semua kursi?\n' +
      'A. 8\n' +
      'B. 18\n' +
      'C. 15\n' +
      'D. 12\n' +
      'Jawaban: C\n' +
      'Grup: perkalian-1';
  } else if (tipe === 'pgk') {
    teksPrompt =
      'Buatkan soal Pilihan Ganda Kompleks SD tentang "' + topik + '" (setiap soal WAJIB memiliki TEPAT 2 jawaban benar dan 2 jawaban salah).\n' +
      penjelasanVariasi + '\n' +
      'ATURAN WAJIB:\n' +
      '1. Penomoran 1. 2. 3. dst berurutan sampai 15 (jangan mengulang dari 1).\n' +
      '2. Pilihan jawaban wajib A. B. C. D. (masing-masing di baris baru).\n' +
      '3. Tulis 2 kunci jawaban benar dengan format: Jawaban: A, C\n' +
      '4. ' + aturanGrup +
      '5. Beri jarak 1 baris kosong antar soal.\n' +
      '6. JANGAN gunakan tanda bintang (**), huruf tebal, tanda |, atau penjelasan tambahan.\n\n' +
      'Contoh format wajib (2 versi dari konsep yang sama):\n' +
      '1. Manakah dua hewan yang termasuk herbivora?\n' +
      'A. Sapi\n' +
      'B. Harimau\n' +
      'C. Kambing\n' +
      'D. Elang\n' +
      'Jawaban: A, C\n' +
      'Grup: herbivora-1\n\n' +
      '2. Pilih dua hewan pemakan tumbuhan!\n' +
      'A. Singa\n' +
      'B. Kelinci\n' +
      'C. Kerbau\n' +
      'D. Buaya\n' +
      'Jawaban: B, C\n' +
      'Grup: herbivora-1';
  } else if (tipe === 'bs') {
    teksPrompt =
      'Buatkan soal Benar atau Salah (B/S) SD tentang "' + topik + '".\n' +
      'Soal dibuat dalam bentuk SOAL VARIASI: ada 5 konsep pernyataan berbeda, dan setiap konsep ditulis dalam 3 versi variasi (total 15 soal). Versi dalam satu konsep menguji ide yang sama dengan kalimat atau contoh berbeda, dan sebaiknya ada campuran Benar dan Salah. Aplikasi hanya akan menampilkan SATU versi dari tiap konsep.\n\n' +
      'ATURAN WAJIB:\n' +
      '1. Penomoran 1. 2. 3. dst berurutan sampai 15 (jangan mengulang dari 1).\n' +
      '2. Tuliskan pernyataan singkat yang jelas benar atau salahnya.\n' +
      '3. Tulis kunci di baris berikutnya dengan format: Jawaban: Benar atau Jawaban: Salah\n' +
      '4. ' + aturanGrup +
      '5. Beri jarak 1 baris kosong antar soal.\n' +
      '6. JANGAN gunakan tanda bintang (**), huruf tebal, tanda |, atau penjelasan tambahan.\n\n' +
      'Contoh format wajib (2 versi dari konsep yang sama):\n' +
      '1. Matahari terbit dari arah timur.\n' +
      'Jawaban: Benar\n' +
      'Grup: arah-matahari\n\n' +
      '2. Matahari tenggelam di arah timur.\n' +
      'Jawaban: Salah\n' +
      'Grup: arah-matahari';
  }

  if (window.PromptAI) return PromptAI.buka('tipe_' + tipe, 'Soal ' + ({ pg: 'Pilihan Ganda', pgk: 'PG Kompleks', bs: 'Benar / Salah' }[tipe] || tipe), teksPrompt);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(teksPrompt).then(function() {
      alert('✅ Prompt AI berhasil disalin! Silakan tempel ke ChatGPT / Gemini.');
    }).catch(function() {
      prompt('Salin teks prompt di bawah ini:', teksPrompt);
    });
  } else {
    prompt('Salin teks prompt di bawah ini:', teksPrompt);
  }
  }
  var _hasilPisahSementara = [];

function bukaHalamanPemisahSoal(tipe) {
  var lama = document.getElementById('gq-page-pemisah-ai');
  if (lama) lama.remove();
  _hasilPisahSementara = [];

  var namaJenis = tipe === 'pg' ? '1. Pilihan Ganda Biasa' : (tipe === 'pgk' ? '2. Pilihan Ganda Kompleks (2 Jawaban)' : '3. Benar atau Salah (B/S)');
  var page = document.createElement('div');
  page.id = 'gq-page-pemisah-ai';
  page.style.cssText = 'position:fixed;inset:0;background:#f8fafc;z-index:99997;display:flex;flex-direction:column;overflow:hidden;';
  page.innerHTML =
    '<div style="padding:14px 16px;background:linear-gradient(135deg,#312e81,#4338ca);color:#fff;display:flex;align-items:center;justify-content:space-between;">' +
      '<div>' +
        '<div style="font-size:11px;opacity:0.85;font-weight:700;">🪄 PEMISAH & PEMILIH SOAL AI</div>' +
        '<div style="font-size:15px;font-weight:900;">' + namaJenis + '</div>' +
      '</div>' +
      '<button type="button" onclick="document.getElementById(\'gq-page-pemisah-ai\').remove()" style="background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:800;cursor:pointer;">← Kembali</button>' +
    '</div>' +
    '<div style="padding:14px;overflow-y:auto;flex:1;">' +
      '<div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:16px;padding:12px;margin-bottom:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<span style="font-size:12px;font-weight:800;color:#1e1b4b;">1. Tempel Hasil Soal dari AI:</span>' +
          '<button type="button" onclick="salinPromptPerTipe(\'' + tipe + '\')" style="background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt</button>' +
        '</div>' +
        '<textarea id="ai-mentah-khusus" class="ed-input" rows="6" placeholder="Tempel soal bernomor (1. 2. 3.) dari AI di sini..."></textarea>' +
        '<button type="button" onclick="prosesPisahPerNomor(\'' + tipe + '\')" class="gq-btn gq-btn-main" style="margin-top:10px;margin-bottom:0;padding:11px;font-size:13px;">⚡ PISAHKAN SOAL PER NOMOR</button>' +
      '</div>' +
      '<div id="ai-hasil-pilih-wrap" style="display:none;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span id="ai-info-jumlah" style="font-size:13px;font-weight:900;color:#1e1b4b;"></span>' +
          '<button type="button" onclick="toggleCentangSemuaAi()" style="background:#e0e7ff;color:#312e81;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">☑️ Pilih / Batal Semua</button>' +
        '</div>' +
        '<div id="ai-daftar-checkbox"></div>' +
      '<div style="background:#eef2ff;border:1.5px solid #c7d2fe;border-radius:12px;padding:10px;margin-top:8px;">' +
  '<div style="font-size:11.5px;font-weight:800;color:#312e81;margin-bottom:4px;">🏷️ Nama Grup Variasi Soal (Opsional)</div>' +
  '<div style=\"font-size:10.5px;color:#64748b;margin-bottom:5px;line-height:1.35;\">Soal yang sudah punya baris <b>Grup:</b> dari AI memakai nama itu otomatis. Kotak ini hanya untuk soal yang belum punya grup. Soal satu grup = 1 paket, aplikasi hanya mengambil salah satunya.</div>' +
  '<input type="text" id="ai-input-grup" class="ed-input" style="font-size:12px;padding:7px 10px;" placeholder="Kosongkan jika bukan soal variasi (misal: Grup1)">' +
'</div>' +

      '</div>' +
    '</div>' +
    '<div id="ai-footer-masukkan" style="display:none;padding:12px 16px;background:#fff;border-top:1px solid #e2e8f0;">' +
      '<button type="button" onclick="masukkanSoalTerpilihKeKuis(\'' + tipe + '\')" class="gq-btn gq-btn-main" style="margin:0;background:linear-gradient(135deg,#059669,#10b981);">✅ MASUKKAN SOAL TERPILIH KE KUIS</button>' +
    '</div>';

  document.body.appendChild(page);
}
function prosesPisahPerNomor(tipe) {
  var teks = (document.getElementById('ai-mentah-khusus') || {}).value || '';
  teks = teks.replace(/\r/g, '').trim();
  if (!teks) {
    alert('Tempelkan dulu soal dari AI di kotak atas!');
    return;
  }

  var potongan = teks.split(/\n(?=\d+[\.\)]\s+)/);
  _hasilPisahSementara = [];

  potongan.forEach(function(blok) {
    var baris = blok.split('\n').map(function(b) { return b.trim(); }).filter(Boolean);
    if (baris.length < 2) return;

    var jmlSebelum = _hasilPisahSementara.length;
    var grupBlok = '';
    baris = baris.filter(function(b, bi) {
      if (bi === 0) return true;
      var mg = b.match(/^(?:Grup|Group)\s*[:\-]\s*(.+)$/i);
      if (mg) { grupBlok = mg[1].replace(/\|/g, '').trim().substring(0, 40); return false; }
      return true;
    });
    baris = baris.map(function(b) { return b.replace(/\|/g, '/'); });
    var matchNo = baris[0].match(/^(\d+[\.\)])/);
    var nomorAsli = matchNo ? matchNo[1] : '•';
    var tanya = baris[0].replace(/^\d+[\.\)]\s*/, '').trim();

    if (tipe === 'pg') {
      var opsi = [], kunciHuruf = '';
      for (var i = 1; i < baris.length; i++) {
        var b = baris[i];
        var mKunci = b.match(/^(?:Jawaban|Kunci|Answer)\s*[:\-]\s*([A-Da-d])/i);
        if (mKunci) { kunciHuruf = mKunci[1].toUpperCase(); continue; }
        var mOpsi = b.match(/^([A-Da-d])[\.\)]\s*(.+)$/);
        if (mOpsi) opsi.push({ huruf: mOpsi[1].toUpperCase(), teks: mOpsi[2].trim() });
      }
      if (opsi.length >= 2) {
        var benar = opsi.find(function(o) { return o.huruf === kunciHuruf; }) || opsi[0];
        var salah = opsi.filter(function(o) { return o.huruf !== benar.huruf; }).map(function(o) { return o.teks; });
        while (salah.length < 3) salah.push('-');
        var tpl = tanya + ' | ' + benar.teks + ' | ' + salah[0] + ' | ' + salah[1] + ' | ' + salah[2] + ' | mudah';
        _hasilPisahSementara.push({ no: nomorAsli, tanya: tanya, kunci: benar.huruf + '. ' + benar.teks, template: tpl, dipilih: true });
      }
    } else if (tipe === 'pgk') {
      var opsiK = [], kunciList = [];
      for (var j = 1; j < baris.length; j++) {
        var bk = baris[j];
        var mKunciK = bk.match(/^(?:Jawaban|Kunci|Answer)\s*[:\-]\s*(.+)$/i);
        if (mKunciK) {
          kunciList = mKunciK[1].toUpperCase().replace(/[^A-D]/g, '').split('');
          continue;
        }
        var mOpsiK = bk.match(/^([A-Da-d])[\.\)]\s*(.+)$/);
        if (mOpsiK) opsiK.push({ huruf: mOpsiK[1].toUpperCase(), teks: mOpsiK[2].trim() });
      }
      if (opsiK.length >= 4 && kunciList.length >= 2) {
        var benarArr = opsiK.filter(function(o) { return kunciList.indexOf(o.huruf) !== -1; });
        var salahArr = opsiK.filter(function(o) { return kunciList.indexOf(o.huruf) === -1; });
        if (benarArr.length >= 2 && salahArr.length >= 2) {
          var tplK = tanya + ' | ' + benarArr[0].teks + ' | ' + benarArr[1].teks + ' | ' + salahArr[0].teks + ' | ' + salahArr[1].teks + ' | sedang';
          _hasilPisahSementara.push({ no: nomorAsli, tanya: tanya, kunci: kunciList.join(', '), template: tplK, dipilih: true });
        }
      }
    } else if (tipe === 'bs') {
      var kunciBS = '';
      for (var k = 1; k < baris.length; k++) {
        var mBS = baris[k].match(/^(?:Jawaban|Kunci|Answer)\s*[:\-]\s*(Benar|Salah|B|S)/i);
        if (mBS) {
          var v = mBS[1].toUpperCase();
          kunciBS = (v === 'BENAR' || v === 'B') ? 'Benar' : 'Salah';
        }
      }
      if (kunciBS) {
        var tplBS = tanya + ' | ' + kunciBS + ' | mudah';
        _hasilPisahSementara.push({ no: nomorAsli, tanya: tanya, kunci: kunciBS, template: tplBS, dipilih: true });
      }
    }
    for (var gi = jmlSebelum; gi < _hasilPisahSementara.length; gi++) {
      _hasilPisahSementara[gi].grup = grupBlok;
    }
  });

  if (_hasilPisahSementara.length === 0) {
    alert('⚠️ Soal tidak terbaca. Pastikan nomor soal diawali angka titik (1. 2. 3.) dan format kunci sesuai Prompt AI.');
    return;
  }

  document.getElementById('ai-hasil-pilih-wrap').style.display = 'block';
  document.getElementById('ai-footer-masukkan').style.display = 'block';
  renderDaftarCheckboxAi();
}

function renderDaftarCheckboxAi() {
  var wadah = document.getElementById('ai-daftar-checkbox');
  var info = document.getElementById('ai-info-jumlah');
  var jmlPilih = _hasilPisahSementara.filter(function(x) { return x.dipilih; }).length;
  info.innerText = 'Ditemukan ' + _hasilPisahSementara.length + ' Soal (' + jmlPilih + ' dipilih)';

  var html = '';
  _hasilPisahSementara.forEach(function(item, idx) {
    var bg = item.dipilih ? '#eef2ff' : '#fff';
    var brd = item.dipilih ? '#6366f1' : '#cbd5e1';
    html +=
      '<label style="display:flex;align-items:flex-start;gap:10px;background:' + bg + ';border:2px solid ' + brd + ';border-radius:14px;padding:11px;margin-bottom:8px;cursor:pointer;">' +
        '<input type="checkbox" ' + (item.dipilih ? 'checked' : '') + ' onchange="_hasilPisahSementara[' + idx + '].dipilih=this.checked;renderDaftarCheckboxAi();" style="width:20px;height:20px;margin-top:2px;accent-color:#4f46e5;">' +
        '<div style="flex:1;font-size:12.5px;color:#1e293b;">' +
          '<div style="font-weight:800;margin-bottom:3px;">' + item.no + ' ' + item.tanya + '</div>' +
          '<div style="font-size:11px;font-weight:700;color:#059669;">Kunci: ' + item.kunci + '</div>' +
          (item.grup ? '<div style="font-size:11px;font-weight:800;color:#4338ca;">🏷️ Grup: ' + item.grup + '</div>' : '') +
        '</div>' +
      '</label>';
  });
  wadah.innerHTML = html;
}

function toggleCentangSemuaAi() {
  var semuaSudah = _hasilPisahSementara.every(function(x) { return x.dipilih; });
  _hasilPisahSementara.forEach(function(x) { x.dipilih = !semuaSudah; });
  renderDaftarCheckboxAi();
}

function masukkanSoalTerpilihKeKuis(tipe) {
  var terpilih = _hasilPisahSementara.filter(function(x) { return x.dipilih; });
  if (terpilih.length === 0) {
    alert('Centang minimal 1 soal terlebih dahulu!');
    return;
  }

  var idTarget = tipe === 'pg' ? 'ed-bank' : (tipe === 'pgk' ? 'ed-kompleks' : 'ed-bs');
  var area = document.getElementById(idTarget);
  if (!area) {
    alert('⚠️ Kotak isian soal tidak ditemukan. Tutup halaman ini, lalu buka lagi dari editor kuis.');
    return;
  }

  var grupVal = ((document.getElementById('ai-input-grup') || {}).value || '').trim().replace(/\|/g, '');
  var gabungan = terpilih.map(function(x) {
    /* Grup dari baris "Grup:" milik AI dipakai dulu; kotak grup manual untuk soal yang belum punya grup. */
    var g = String(x.grup || grupVal || '').replace(/\|/g, '').trim();
    return g ? (x.template + ' | ' + g) : x.template;
  }).join('\n');

  var isiLama = area.value.trim();
  area.value = isiLama ? (isiLama + '\n' + gabungan) : gabungan;
  try { area.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}

  document.getElementById('gq-page-pemisah-ai').remove();
  alert('✅ Berhasil memasukkan ' + terpilih.length + ' soal terpilih! Jangan lupa tekan SIMPAN PAKET SOAL.');
}

// =========================================================
// FIX MESIN PEMISAH SOAL AI (TAHAP 3)
// =========================================================
konversiTeksAiKeTemplate = function(teksMentah) {
  var hasilPG = [], hasilBS = [];
  var blokSoal = teksMentah.replace(/\r/g, '').split(/\n\s*\n+/);

  blokSoal.forEach(function(blok) {
    var baris = blok.split('\n').map(function(b) { return b.trim(); }).filter(Boolean);
    if (baris.length < 2) return;

    var tanya = baris.shift().replace(/^(\d+[\.\)]\s*|Soal\s*\d+[:\.\)]\s*)/i, '').trim();
    var opsi = [], kunciHuruf = '', kunciTeks = '';

    baris.forEach(function(b) {
      if (/^(?:Jawaban|Kunci|Ans|Answer)\s*[:\-]/i.test(b)) {
        var val = b.replace(/^(?:Jawaban|Kunci|Ans|Answer)\s*[:\-]\s*/i, '').trim();
        if (/^[A-Da-d][\.\)]?$/.test(val)) kunciHuruf = val.charAt(0).toUpperCase();
        else kunciTeks = val;
      } else if (/^\*?[A-Da-d][\.\)]\s*/.test(b)) {
        var isStar = b.charAt(0) === '*' || /\*$/.test(b);
        var huruf = b.replace(/^\*?([A-Da-d])[\.\)]\s*.+$/, '$1').toUpperCase();
        var isiOpsi = b.replace(/^\*?[A-Da-d][\.\)]\s*/, '').replace(/\*+$/g, '').trim();
        if (isStar) kunciHuruf = huruf;
        opsi.push({ huruf: huruf, teks: isiOpsi });
      }
    });

    if (opsi.length >= 2) {
      var benar = '', salah = [];
      opsi.forEach(function(o) {
        if ((kunciHuruf && o.huruf === kunciHuruf) || (kunciTeks && o.teks.toLowerCase() === kunciTeks.toLowerCase())) {
          benar = o.teks;
        } else {
          salah.push(o.teks);
        }
      });
      if (!benar && opsi.length > 0) {
        benar = opsi.shift().teks;
        salah = opsi.map(function(x) { return x.teks; });
      }
      salah = salah.slice(0, 3);
      while (salah.length < 3) salah.push('-');
      hasilPG.push(tanya + ' | ' + benar + ' | ' + salah.join(' | ') + ' | mudah');
    } else if (/^(B|S|Benar|Salah)$/i.test(kunciTeks)) {
      hasilBS.push(tanya + ' | ' + (/^B/i.test(kunciTeks) ? 'B' : 'S') + ' | mudah');
    }
  });

  return { pg: hasilPG.join('\n'), bs: hasilBS.join('\n'), jmlPG: hasilPG.length, jmlBS: hasilBS.length };
};
// =========================================================
// UPDATE v2.0 - TAHAP 4 (BAGIAN 1: MENU TIPE KUIS & ACCORDION EDITOR)
// =========================================================
var PROMPT_AI_GAME = {
  kalimat: 'Buatkan 10 soal menyusun kalimat SD tentang [TOPIK]. Format wajib per baris:\nKalimat benar lengkap | kata_pengecoh1, kata_pengecoh2 | mudah\nContoh:\nIbu pergi ke pasar pagi ini | tidur, bola | mudah',
  jodoh: 'Buatkan 5 paket soal menjodohkan SD (masing-masing 4 pasangan) tentang [TOPIK]. Format wajib per baris:\nKiri1=Kanan1 ; Kiri2=Kanan2 ; Kiri3=Kanan3 ; Kiri4=Kanan4 | mudah\nContoh:\nSapi=Herbivora ; Harimau=Karnivora ; Ayam=Omnivora ; Katak=Amfibi | mudah',
  urut: 'Buatkan 8 soal mengurutkan langkah/kejadian SD tentang [TOPIK]. Format wajib per baris:\nPerintah soal | Langkah 1 | Langkah 2 | Langkah 3 | Langkah 4 | mudah\nContoh:\nUrutkan metamorfosis kupu-kupu | Telur | Ulat | Kepompong | Kupu-kupu | mudah'
};

function bukaMenuPilihTipeKuis() {
  var lama = document.getElementById('modal-apk-overlay'); if (lama) lama.remove();
  var overlay = document.createElement('div'); overlay.id = 'modal-apk-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
  var kotak = document.createElement('div');
  kotak.style.cssText = 'background:#fff;color:#1e1b4b;width:100%;max-width:400px;border-radius:20px;padding:18px;box-shadow:0 15px 35px rgba(0,0,0,0.4);';

  var daftarTipe = [
    { id: 'umum', ikon: '📚', nama: 'Kuis Umum (PG, Kompleks, B/S)', warna: '#4f46e5' },
    { id: 'kalimat', ikon: '🧩', nama: 'Menyusun Kalimat', warna: '#0d9488' },
    { id: 'jodoh', ikon: '🔗', nama: 'Menjodohkan Pasangan', warna: '#d97706' },
    { id: 'urut', ikon: '🔢', nama: 'Mengurutkan Proses / Kejadian', warna: '#7c3aed' },
    { id: 'campur', ikon: '🌈', nama: 'Kuis Campuran (Semua Tipe)', warna: '#334155' }
  ];

  var html = '<div style="font-size:17px;font-weight:800;color:#312e81;margin-bottom:4px;">➕ Pilih Jenis Kuis Baru</div><div style="font-size:12px;color:#64748b;margin-bottom:12px;">Kotak soal yang dipilih akan terbuka otomatis di Editor:</div>';
  daftarTipe.forEach(function(t) {
    html += '<button type="button" class="btn-pilih-tipe-kuis" data-tipe="' + t.id + '" style="display:flex;align-items:center;gap:10px;width:100%;padding:11px 14px;margin-bottom:8px;border:none;border-radius:12px;background:' + t.warna + ';color:#fff;font-weight:800;font-size:13px;text-align:left;cursor:pointer;"><span style="font-size:18px;">' + t.ikon + '</span><span>' + t.nama + '</span></button>';
  });
  html += '<button type="button" id="btn-btl-tipe" style="width:100%;padding:10px;border:none;border-radius:12px;background:#e2e8f0;color:#334155;font-weight:800;font-size:13px;margin-top:4px;">Batal</button>';

  kotak.innerHTML = html; overlay.appendChild(kotak); document.body.appendChild(overlay);
  document.getElementById('btn-btl-tipe').onclick = function() { overlay.remove(); };
  kotak.querySelectorAll('.btn-pilih-tipe-kuis').forEach(function(btn) {
    btn.onclick = function() {
      var tipe = this.getAttribute('data-tipe');
      overlay.remove();
      daftarPaket.push({
        judul: 'Kuis Baru ' + (daftarPaket.length + 1), mapel: dekUtamaAktif || 'Umum', subdek: jalurSubdekAktif || '',
        tipeFokus: tipe, tugas: 'Kerjakan dengan teliti!', target: 500, hadiah: 'Hebat!',
        bank: tipe === 'umum' || tipe === 'campur' ? '1 + 1 = | 2 | 3 | 4 | 5 | mudah' : '',
        kompleks: '', bs: '',
        kalimat: tipe === 'kalimat' ? 'Ibu pergi ke pasar pagi ini | tidur, bola | mudah' : '',
        jodoh: tipe === 'jodoh' ? 'Sapi=Herbivora ; Harimau=Karnivora ; Ayam=Omnivora | mudah' : '',
        urut: tipe === 'urut' ? 'Urutkan metamorfosis kupu-kupu | Telur | Ulat | Kepompong | Kupu-kupu | mudah' : ''
      });
      tulisSimpanan('gq_paket_soal', daftarPaket);
      bukaEditor(daftarPaket.length - 1);
    };
  });
}

buatPaketBaru = bukaMenuPilihTipeKuis;
// =========================================================
// TAHAP 4 (BAGIAN 2: KOTAK LIPAT ACCORDION & AI TIAP GAME)
// =========================================================
function ubahPanelJadiLipat(panel, judulBaru, bukaAwal) {
  if (!panel || panel.dataset.lipatReady) return;
  panel.dataset.lipatReady = '1';
  var isiLama = Array.prototype.slice.call(panel.children);
  var bodyDiv = document.createElement('div');
  bodyDiv.className = 'acc-body-box';
  bodyDiv.style.display = bukaAwal ? 'block' : 'none';
  bodyDiv.style.marginTop = '8px';

  var headBtn = document.createElement('div');
  headBtn.style.cssText = 'display:flex;justify-content:space-between;align-items:center;cursor:pointer;font-weight:800;font-size:14px;color:#312e81;';
  headBtn.innerHTML = '<span>' + judulBaru + '</span><span class="acc-arrow">' + (bukaAwal ? '▲' : '▼') + '</span>';

  isiLama.forEach(function(el) {
    if (el.classList && el.classList.contains('gq-label')) el.remove();
    else bodyDiv.appendChild(el);
  });
  panel.innerHTML = '';
  panel.appendChild(headBtn);
  panel.appendChild(bodyDiv);

  headBtn.onclick = function() {
    var buka = bodyDiv.style.display === 'none';
    bodyDiv.style.display = buka ? 'block' : 'none';
    headBtn.querySelector('.acc-arrow').innerText = buka ? '▲' : '▼';
  };
}

function pasangEditor4GameBaru(idx) {
  var p = daftarPaket[idx] || {};
  var fokus = p.tipeFokus || 'umum';
  var edSec = document.getElementById('gq-editor');
  var btnSimpan = edSec ? edSec.querySelector('.gq-btn-main') : null;
  if (!edSec || !btnSimpan) return;

  // Lipat panel PG, PGK, B/S yang sudah ada agar ringkas
  var pPg = document.getElementById('ed-bank') && document.getElementById('ed-bank').closest('.gq-panel');
  var pKx = document.getElementById('ed-kompleks') && document.getElementById('ed-kompleks').closest('.gq-panel');
  var pBs = document.getElementById('ed-bs') && document.getElementById('ed-bs').closest('.gq-panel');
  ubahPanelJadiLipat(pPg, '1️⃣ Pilihan Ganda', fokus === 'umum' || fokus === 'campur' || !!p.bank);
  ubahPanelJadiLipat(pKx, '2️⃣ Pilihan Ganda Kompleks', fokus === 'campur' || !!p.kompleks);
  ubahPanelJadiLipat(pBs, '3️⃣ Benar atau Salah (B/S)', fokus === 'campur' || !!p.bs);

  ['ed-judul', 'ed-mode'].forEach(function(id, i) {
    var el = document.getElementById(id), pn = el && el.closest('.gq-panel');
    if (!pn || pn.querySelector('#ed-bank, #ed-kompleks, #ed-bs')) return;
    var lb = Array.prototype.filter.call(pn.children, function(c) { return c.classList.contains('gq-label'); })[0];
    ubahPanelJadiLipat(pn, lb ? lb.textContent : (i ? '📝 Pengaturan Ujian' : '⚙️ Pengaturan Paket'), true);
    var bd = pn.querySelector('.acc-body-box'), ar = pn.querySelector('.acc-arrow');
    if (bd && ar) { bd.style.display = 'block'; ar.innerText = '▲'; }
  });

  var daftarGame = [
    { key: 'kalimat', no: '4️⃣', judul: 'Menyusun Kalimat', ph: 'Ibu pergi ke pasar | tidur, bola | mudah', ket: 'Format: Kalimat benar | pengecoh1, pengecoh2 | tingkat' },
    { key: 'jodoh', no: '5️⃣', judul: 'Menjodohkan Pasangan', ph: 'Sapi=Herbivora ; Harimau=Karnivora ; Ayam=Omnivora | mudah', ket: 'Format: Kiri1=Kanan1 ; Kiri2=Kanan2 ; Kiri3=Kanan3 | tingkat' },
    { key: 'urut', no: '6️⃣', judul: 'Mengurutkan Proses', ph: 'Urutkan siklus kupu-kupu | Telur | Ulat | Kepompong | Kupu-kupu | mudah', ket: 'Format: Perintah | Langkah 1 | Langkah 2 | Langkah 3 | tingkat' }
  ];

  daftarGame.forEach(function(g) {
    var boxId = 'panel-game-' + g.key;
    var lama = document.getElementById(boxId);
    if (lama) lama.remove();

    var buka = (fokus === g.key || fokus === 'campur' || !!(p[g.key] && p[g.key].trim()));
    var pnl = document.createElement('div');
    pnl.id = boxId; pnl.className = 'gq-panel'; pnl.style.color = '#1e1b4b';
    pnl.innerHTML =
      '<div class="gq-label">' + g.no + ' ' + g.judul + '</div>' +
      '<div style="background:#eef2ff;padding:8px;border-radius:10px;margin-bottom:8px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
          '<span style="font-size:11px;font-weight:800;color:#3730a3;">🪄 Tempel Hasil AI (' + g.judul + ')</span>' +
          '<button type="button" class="btn-prompt-game" data-g="' + g.key + '" style="background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:4px 8px;font-size:10px;font-weight:800;">📋 Salin Prompt AI</button>' +
        '</div>' +
        '<div style="font-size:10.5px;color:#475569;">' + g.ket + '</div>' +
      '</div>' +
      '<textarea id="ed-game-' + g.key + '" class="ed-input" rows="4" placeholder="' + g.ph + '">' + (p[g.key] || '') + '</textarea>';

    btnSimpan.parentNode.insertBefore(pnl, btnSimpan);
    ubahPanelJadiLipat(pnl, g.no + ' ' + g.judul, buka);
  });

  edSec.querySelectorAll('.btn-prompt-game').forEach(function(b) {
    b.onclick = function() {
      var k = this.getAttribute('data-g');
      var nm = { kalimat: 'Menyusun Kalimat', jodoh: 'Menjodohkan', urut: 'Mengurutkan' }[k] || k;
      if (window.PromptAI) PromptAI.buka('kuis_' + k, 'Kuis ' + nm, PROMPT_AI_GAME[k]);
      else tampilkanModalApk('📋 Prompt AI: ' + k.toUpperCase(), 'Salin perintah ini dan kirim ke ChatGPT / Gemini:', PROMPT_AI_GAME[k], null, null);
    };
  });
}

var _bukaEditorAsli2 = bukaEditor;
bukaEditor = function(idx) {
  _bukaEditorAsli2(idx);
  pasangEditor4GameBaru(idx);
};

var _simpanSemuaEditAsli = simpanSemuaEdit;
simpanSemuaEdit = function() {
  _simpanSemuaEditAsli();
  var idx = sedangEditIndex >= 0 ? sedangEditIndex : (daftarPaket.length - 1);
  if (daftarPaket[idx]) {
    ['kalimat', 'jodoh', 'urut'].forEach(function(k) {
      var el = document.getElementById('ed-game-' + k);
      if (el) daftarPaket[idx][k] = el.value.trim();
    });
    tulisSimpanan('gq_paket_soal', daftarPaket);
    renderBeranda();
  }
};
// TAHAP 4 (BAGIAN 3 & 4 TERPADU: 4 GAME MENYATU DALAM LAYAR KUIS UTAMA)
// =========================================================================
var _hitungGrupAsli = hitungGrupSoal;
hitungGrupSoal = function(p) {
  var total = _hitungGrupAsli(p);
  ['kalimat', 'jodoh', 'urut'].forEach(function(k) {
    if (!p[k]) return;
    p[k].trim().split('\n').forEach(function(b) {
      b = b.trim();
      if (b && !b.startsWith('#')) total++;
    });
  });
  return total;
};

function kumpulkanSoal4Game(paket) {
  var list = [];
  if (paket.kalimat) {
    paket.kalimat.trim().split('\n').forEach(function(b) {
      b = b.trim();
      if (!b || b.startsWith('#')) return;
      var kol = b.split('|').map(function(x) { return x.trim(); });
      if (kol[0]) {
        var pengecoh = kol[1] ? kol[1].split(',').map(function(x) { return x.trim(); }).filter(Boolean) : [];
        list.push({ tipe: 'kalimat', kalimat: kol[0], pengecoh: pengecoh });
      }
    });
  }
  if (paket.jodoh) {
    paket.jodoh.trim().split('\n').forEach(function(b) {
      b = b.trim();
      if (!b || b.startsWith('#')) return;
      var kol = b.split('|')[0] || '';
      var pasang = kol.split(';').map(function(x) {
        var kv = x.split('=');
        return kv.length >= 2 ? { kiri: kv[0].trim(), kanan: kv[1].trim() } : null;
      }).filter(Boolean);
      if (pasang.length >= 2) list.push({ tipe: 'jodoh', pasang: pasang });
    });
  }
  if (paket.urut) {
    paket.urut.trim().split('\n').forEach(function(b) {
      b = b.trim();
      if (!b || b.startsWith('#')) return;
      var kol = b.split('|').map(function(x) { return x.trim(); }).filter(Boolean);
      if (kol.length >= 4) {
        var akhir = kol[kol.length - 1].toLowerCase();
        var langkah = (akhir === 'mudah' || akhir === 'sedang' || akhir === 'sulit') ? kol.slice(1, -1) : kol.slice(1);
        if (langkah.length >= 3) list.push({ tipe: 'urut', perintah: kol[0], langkah: langkah });
      }
    });
  }
  return list.sort(function() { return Math.random() - 0.5; });
}
// BAGIAN 3A: PENGATUR SESI, FIX NOMOR SOAL & MENU PAUSE
var _G4 = {
  antrean: [], paket: null, total: 0, pgCount: 0, idx: 0,
  timer: null, sisa: 20, maks: 20, jeda: false,
  skorPg: 0, benarPg: 0, salahPg: 0,
  skor: 0, benar: 0, salah: 0, spd: 0, stk: 0, cmb: 0
};

function _bersihG4() {
  if (_G4.timer) { clearInterval(_G4.timer); _G4.timer = null; }
  _G4.jeda = false;
  var a = document.getElementById('gq-game-arena');
  if (a) a.remove();
  var o = document.getElementById('gq-options');
  if (o) o.style.display = '';
  var b = document.getElementById('gq-btn-ok');
  if (b) b.style.display = '';
}

function _bukaMenuPause() {
  if (document.getElementById('gq-pause-modal')) return;
  // Timer dibiarkan tetap berjalan (tidak ada jeda) agar anti-curang
  var ov = document.createElement('div');
  ov.id = 'gq-pause-modal';
  ov.className = 'gq-tampil-selalu'; /* jangan ikut tersembunyi oleh kunci awal halaman */
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.innerHTML =
    '<div style="width:100%;max-width:360px;background:#fff;color:#1e1b4b;border-radius:24px;padding:22px;text-align:center;box-shadow:0 20px 40px rgba(0,0,0,0.4);">' +
      '<div style="font-size:42px;margin-bottom:4px;">⚙️</div>' +
      '<div style="font-size:21px;font-weight:900;color:#312e81;margin-bottom:4px;">Menu Kuis</div>' +
      '<div style="font-size:13px;color:#64748b;margin-bottom:16px;">Waktu tetap berjalan! Pilih tindakan di bawah:</div>' +
      '<button type="button" id="pz-lanjut" class="gq-btn gq-btn-main" style="margin-bottom:10px;">▶️ LANJUTKAN KUIS</button>' +
      '<button type="button" id="pz-identitas" class="gq-btn gq-btn-sec" style="margin-bottom:10px;border:2px solid #e0e7ff;">🧑‍🎓 KE LAYAR IDENTITAS</button>' +
      '<button type="button" id="pz-beranda" class="gq-btn gq-btn-sec" style="margin-bottom:0;background:#fee2e2;color:#b91c1c;">🏠 KE BERANDA UTAMA</button>' +
    '</div>';
  document.body.appendChild(ov);

  document.getElementById('pz-lanjut').onclick = function() {
    ov.remove();
  };

  document.getElementById('pz-identitas').onclick = function() {
    ov.remove();
    _bersihG4();
    _G4.antrean = [];
    if (typeof hentikanSemuaTimer === 'function') hentikanSemuaTimer();
    tampilkanLayar('gq-start');
  };

  document.getElementById('pz-beranda').onclick = function() {
    ov.remove();
    _bersihG4();
    _G4.antrean = [];
    if (typeof hentikanSemuaTimer === 'function') hentikanSemuaTimer();
    bukaBeranda();
  };
}

function _pasangTombolPause() {
  var topbar = document.querySelector('#gq-play .gq-topbar');
  if (!topbar || document.getElementById('gq-btn-pause')) return;
  var btn = document.createElement('button');
  btn.id = 'gq-btn-pause';
  btn.type = 'button';
  btn.innerHTML = 'II';
  btn.title = 'Jeda Kuis';
  btn.style.cssText = 'background:rgba(255,255,255,0.95);color:#4338ca;border:none;border-radius:999px;width:36px;height:36px;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 3px 8px rgba(0,0,0,0.18);margin-right:6px;';
  btn.onclick = _bukaMenuPause;
  topbar.insertBefore(btn, topbar.firstChild);
}
_pasangTombolPause();
// POTONGAN 2: ANTI-7/12, TRANSISI PG KE NON-PG & RINCIAN LAPORAN
var _pilihMainLama = pilihDanMain;
pilihDanMain = function(idx) {
  _bersihG4();
  _pasangTombolPause();
  var p = daftarPaket[idx];
  if (!p) return;
  _G4.paket = p;
  _G4.antrean = kumpulkanSoal4Game(p);
  _G4.idx = 0; _G4.pgCount = 0; _G4.total = _G4.antrean.length;
  _G4.skorPg = 0; _G4.benarPg = 0; _G4.salahPg = 0;
  _G4.skor = 0; _G4.benar = 0; _G4.salah = 0;
  _G4.spd = 0; _G4.stk = 0; _G4.cmb = 0;

  var rBox = document.getElementById('gq-rincian-kelompok');
  if (rBox) rBox.remove();
  var rRep = document.getElementById('gq-rep-rincian');
  if (rRep) rRep.remove();

  var adaPg = !!(p.bank && p.bank.trim()) || !!(p.kompleks && p.kompleks.trim()) || !!(p.bs && p.bs.trim());
  if (!adaPg && _G4.antrean.length > 0) {
    tampilkanLayar('gq-play');
    ['gq-score','gq-correct','gq-streak'].forEach(function(id){ document.getElementById(id).innerText = '0'; });
    document.getElementById('gq-bonus').innerText = '+0';
    document.getElementById('gq-combo').innerText = 'x1';
    _jalankanG4();
    return;
  }
  _pilihMainLama(idx);
};

/* Sinkronkan nomor soal PG secara akurat tanpa terpicu ganda */
var _obsQno = new MutationObserver(function() {
  var q = document.getElementById('gq-qno');
  if (!q || _G4.antrean.length === 0 || q.dataset.g4Lock) return;
  /* Jangan ubah jika sedang berada di sesi game Non-PG */
  if (document.getElementById('gq-game-arena')) return;

  var m = q.innerText.trim().match(/^(\d+)\/(\d+)$/);
  if (m) {
    var cur = parseInt(m[1], 10);
    var totAsli = parseInt(m[2], 10);
    if (_G4.pgCount === 0 && totAsli > 0) _G4.pgCount = totAsli;
    if (_G4.pgCount > 0 && cur <= _G4.pgCount) {
      _G4.total = _G4.pgCount + _G4.antrean.length;
      q.dataset.g4Lock = '1';
      q.innerText = cur + '/' + _G4.total;
      var pr = document.getElementById('gq-progress-fill');
      if (pr) pr.style.width = Math.round((cur / _G4.total) * 100) + '%';
      setTimeout(function() { delete q.dataset.g4Lock; }, 30);
    }
  }
});
if (document.getElementById('gq-qno')) _obsQno.observe(document.getElementById('gq-qno'), { childList: true, characterData: true, subtree: true });

/* Cegah layar hasil muncul sebelum Non-PG selesai, lalu tampilkan rincian PG vs Non-PG */
var _obsRes = new MutationObserver(function() {
  var r = document.getElementById('gq-result');
  var rep = document.getElementById('gq-report');
  var aktifR = r && r.classList.contains('gq-active');
  var aktifRep = rep && rep.classList.contains('gq-active');
  if (!aktifR && !aktifRep) return;

  if (_G4.antrean.length > 0 && _G4.idx < _G4.antrean.length) {
        if (_G4.pgCount > 0 && _G4.idx === 0) {
      var skorTeks = (document.getElementById('gq-res-score') || {}).innerText || '';
      var repSkor = (document.getElementById('gq-rep-score') || {}).innerText || '';
      _G4.skorPg = parseInt(skorTeks, 10) || parseInt(repSkor, 10) || 0;
      _G4.benarPg = parseInt((document.getElementById('gq-res-correct') || {}).innerText, 10) || 0;
      _G4.salahPg = parseInt((document.getElementById('gq-res-wrong') || {}).innerText, 10) || 0;
    }
    if (r) r.classList.remove('gq-active');
    if (rep) rep.classList.remove('gq-active');
    document.getElementById('gq-confetti').innerHTML = '';
    tampilkanLayar('gq-play');
    _jalankanG4();
    return;
  }

  if (_G4.skor > 0 || _G4.benar > 0 || _G4.salah > 0) {
    var elS = document.getElementById('gq-res-score'), elC = document.getElementById('gq-res-correct'),
        elW = document.getElementById('gq-res-wrong'), elU = document.getElementById('gq-res-un'),
        elA = document.getElementById('gq-res-acc');
    var uTot = _G4.pgCount > 0 ? (parseInt(elU.innerText, 10) || 0) : 0;
    var sTot = _G4.skorPg + _G4.skor;
    var bTot = _G4.benarPg + _G4.benar;
    var wTot = _G4.salahPg + _G4.salah;
    var all = bTot + wTot + uTot;

    elS.innerText = sTot; elC.innerText = bTot; elW.innerText = wTot; elU.innerText = uTot;
    elA.innerText = (all > 0 ? Math.round((bTot / all) * 100) : 0) + '%';
    document.getElementById('gq-res-spd').innerText = (parseInt(document.getElementById('gq-res-spd').innerText, 10) || 0) + _G4.spd;
    document.getElementById('gq-res-stkb').innerText = (parseInt(document.getElementById('gq-res-stkb').innerText, 10) || 0) + _G4.stk;
    document.getElementById('gq-res-cmb').innerText = (parseInt(document.getElementById('gq-res-cmb').innerText, 10) || 0) + _G4.cmb;

    /* Tampilkan Kartu Rincian Kelompok PG vs Non-PG untuk Guru */
    var htmlRincian =
      '<div style="font-weight:900;font-size:14px;color:#312e81;margin-bottom:8px;">📊 Rincian Nilai per Kelompok Soal</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left;">' +
        '<div style="background:#eef2ff;padding:10px;border-radius:14px;">' +
          '<div style="font-size:11px;font-weight:800;color:#4338ca;">1️⃣ KELOMPOK PG</div>' +
          '<div style="font-size:20px;font-weight:900;color:#1e1b4b;">' + _G4.skorPg + ' <span style="font-size:11px;font-weight:700;">poin</span></div>' +
          '<div style="font-size:12px;color:#475569;">Benar: <b>' + _G4.benarPg + '</b> • Salah: <b>' + _G4.salahPg + '</b></div>' +
        '</div>' +
        '<div style="background:#fef3c7;padding:10px;border-radius:14px;">' +
          '<div style="font-size:11px;font-weight:800;color:#b45309;">2️⃣ NON-PG (GAME)</div>' +
          '<div style="font-size:20px;font-weight:900;color:#78350f;">' + _G4.skor + ' <span style="font-size:11px;font-weight:700;">poin</span></div>' +
          '<div style="font-size:12px;color:#78350f;">Tuntas: <b>' + _G4.benar + '</b> • Gagal: <b>' + _G4.salah + '</b></div>' +
        '</div>' +
      '</div>';

    var panelAch = r.querySelector('.gq-panel');
    if (panelAch && !document.getElementById('gq-rincian-kelompok')) {
      var box = document.createElement('div');
      box.id = 'gq-rincian-kelompok';
      box.className = 'gq-panel';
      box.innerHTML = htmlRincian;
      panelAch.parentNode.insertBefore(box, panelAch);
    }

    var repStats = document.getElementById('gq-rep-stats');
    if (repStats && !document.getElementById('gq-rep-rincian')) {
      var rDiv = document.createElement('div');
      rDiv.id = 'gq-rep-rincian';
      rDiv.style.margin = '10px 0';
      rDiv.innerHTML = htmlRincian;
      repStats.parentNode.insertBefore(rDiv, repStats.nextSibling);
    }

    if (_G4.paket) {
      var st = bacaStatistik();
      if (!st[_G4.paket.judul]) st[_G4.paket.judul] = { best: 0, main: 0 };
      if (_G4.pgCount === 0) st[_G4.paket.judul].main += 1;
      if (sTot > st[_G4.paket.judul].best) st[_G4.paket.judul].best = sTot;
      tulisSimpanan('gq_statistik_siswa', st);
    }
    _G4.skor = 0; _G4.benar = 0; _G4.salah = 0;
  }
});
if (document.getElementById('gq-result')) _obsRes.observe(document.getElementById('gq-result'), { attributes: true, attributeFilter: ['class'] });
// POTONGAN 3A: TIMER PAUSE-AWARE, EFEK BINTANG & MENJODOHKAN
(function() {
  var st = document.createElement('style');
  st.textContent =
    '.gq-game-arena { margin-top: 6px; }' +
    '.gq-jodoh-grid { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 10px !important; }' +
    '.gq-jodoh-col { display: flex !important; flex-direction: column !important; gap: 10px !important; }' +
    '.gq-jodoh-btn {' +
      'width: 100% !important; min-height: 62px !important; padding: 12px 10px !important; border-radius: 18px !important;' +
      'border: 3px solid transparent !important; background: #fff !important; color: #1e1b4b !important;' +
      'font-size: 15px !important; font-weight: 800 !important; text-align: center !important;' +
      'display: flex !important; align-items: center !important; justify-content: center !important;' +
      'box-shadow: 0 6px 14px rgba(30, 27, 75, 0.22) !important; cursor: pointer !important; transition: transform .12s, background .2s !important;' +
    '}' +
    '.gq-jodoh-btn.gq-j-sel { background: #6d28d9 !important; color: #fff !important; border-color: #fde047 !important; transform: scale(1.02); }' +
    '.gq-jodoh-btn.gq-j-ok { background: #22c55e !important; color: #fff !important; border-color: #bbf7d0 !important; opacity: 0.92 !important; }' +
    '.gq-jodoh-btn.gq-j-err { background: #fb923c !important; color: #fff !important; border-color: #fed7aa !important; animation: gq-shake 0.45s ease !important; }';
  document.head.appendChild(st);
})();

function _acakG4(a) { return a.slice().sort(function() { return Math.random() - 0.5; }); }

function _timerG4(detik, onHabis) {
  if (_G4.timer) clearInterval(_G4.timer);
  _G4.maks = detik || 25;
  var sisaMs = _G4.maks * 1000, durasiMs = sisaMs, lastTick = Date.now();
  var f = document.getElementById('gq-timer-fill'), t = document.getElementById('gq-timer-text');
  if (f) { f.style.width = '100%'; f.className = 'gq-timer-fill'; }
  if (t) t.innerText = _G4.maks;

  _G4.timer = setInterval(function() {
    var now = Date.now();
    if (_G4.jeda) { lastTick = now; return; }
    sisaMs = Math.max(0, sisaMs - (now - lastTick));
    lastTick = now;
    _G4.sisa = sisaMs / 1000;
    if (t) t.innerText = Math.ceil(_G4.sisa);
    if (f) {
      var p = (sisaMs / durasiMs) * 100;
      f.style.width = p + '%';
      f.className = 'gq-timer-fill' + (p <= 25 ? ' gq-danger-t' : (p <= 50 ? ' gq-warn-t' : ''));
    }
    if (sisaMs <= 0) { clearInterval(_G4.timer); _G4.timer = null; onHabis(); }
  }, 50);
}

function _efekMenangG4(poin) {
  var fl = document.getElementById('gq-float');
  if (fl) { fl.innerText = '+' + poin; fl.classList.remove('gq-pop'); void fl.offsetWidth; fl.classList.add('gq-pop'); }
  var br = document.getElementById('gq-burst');
  if (br) {
    br.innerHTML = '';
    var ikon = ['⭐', '✨', '🌟', '💫', '🎉'];
    for (var i = 0; i < 10; i++) {
      var el = document.createElement('i'); el.innerText = ikon[i % ikon.length];
      var sudut = (Math.PI * 2 * i) / 10, jarak = 55 + Math.random() * 45;
      el.style.setProperty('--dx', Math.round(Math.cos(sudut) * jarak) + 'px');
      el.style.setProperty('--dy', Math.round(Math.sin(sudut) * jarak) + 'px');
      br.appendChild(el);
    }
  }
}

function _selesaiSoalG4(ok, pesan) {
  if (_G4.timer) { clearInterval(_G4.timer); _G4.timer = null; }
  var eSc = document.getElementById('gq-score'), eCr = document.getElementById('gq-correct'),
      eSt = document.getElementById('gq-streak'), eBn = document.getElementById('gq-bonus'),
      eCm = document.getElementById('gq-combo'), eFb = document.getElementById('gq-fb-text'),
      eBr = document.getElementById('gq-breakdown');
  var scLama = parseInt(eSc.innerText, 10) || 0, cr = parseInt(eCr.innerText, 10) || 0, st = parseInt(eSt.innerText, 10) || 0;

  if (ok) {
    if (window._sfxG4) window._sfxG4.menang();
    st++;
    var mult = st >= 5 ? 3 : (st >= 3 ? 2 : 1);
    var pSpd = Math.round((_G4.sisa / _G4.maks) * 50), pStk = st > 1 ? st * 10 : 0, pCmb = (100 * mult) - 100;
    var tot = 100 + pSpd + pStk + pCmb;
    _G4.skor += tot; _G4.benar++; _G4.spd += pSpd; _G4.stk += pStk; _G4.cmb += pCmb;
    _efekMenangG4(tot);
    var hit = 0, iv = setInterval(function() {
      hit++; eSc.innerText = Math.round(scLama + (tot * (hit / 12)));
      if (hit >= 12) { eSc.innerText = scLama + tot; clearInterval(iv); }
    }, 25);
    eCr.innerText = cr + 1; eSt.innerText = st; eBn.innerText = '+' + tot; eCm.innerText = 'x' + mult;
    if (eFb) { eFb.className = 'gq-fb-text gq-ok'; eFb.innerText = pesan || 'Excellent!'; }
    if (eBr) eBr.innerText = '100 dasar + ' + pSpd + ' cepat + ' + pStk + ' streak + ' + pCmb + ' combo';
  } else {
    if (window._sfxG4) window._sfxG4.salah();
    _G4.salah++; eSt.innerText = '0'; eBn.innerText = '+0'; eCm.innerText = 'x1';
    if (eFb) { eFb.className = 'gq-fb-text gq-bad'; eFb.innerText = pesan || 'Belum Tepat!'; }
    if (eBr) eBr.innerText = '';
  }

  setTimeout(function() {
    if (eFb) eFb.innerText = ''; if (eBr) eBr.innerText = '';
    if (!_G4.antrean.length) return; /* sesi sudah ditinggalkan lewat menu Pause */
    _G4.idx++;
    if (_G4.idx < _G4.antrean.length) _jalankanG4();
    else { _bersihG4(); tampilkanLayar('gq-result'); }
  }, 1300);
}
// POTONGAN 3B-A: RENDER JODOH & KALIMAT
function _jalankanG4() {
  _bersihG4();
  _pasangTombolPause();
  var q = _G4.antrean[_G4.idx];
  if (!q) return;

  var no = _G4.pgCount + _G4.idx + 1;
  var qno = document.getElementById('gq-qno');
  if (qno) qno.innerText = no + '/' + _G4.total;
  var pr = document.getElementById('gq-progress-fill');
  if (pr) pr.style.width = Math.round((no / _G4.total) * 100) + '%';

  var qtype = document.querySelector('#gq-play .gq-qtype');
  if (qtype) {
    qtype.className = 'gq-qtype gq-qt-rem';
    qtype.innerText = q.tipe === 'jodoh' ? '🔗 Pasangkan kiri & kanan' : (q.tipe === 'kalimat' ? '🧩 Susun kalimat' : (q.tipe === 'urut' ? '🔢 Urutkan langkah' : '🃏 Cocokkan kartu'));
  }

  var opt = document.getElementById('gq-options');
  if (opt) opt.style.display = 'none';
  var bOk = document.getElementById('gq-btn-ok');
  if (bOk) bOk.style.display = 'none';
  var bEnd = document.getElementById('gq-btn-end');
  if (bEnd) bEnd.onclick = function() { _selesaiSoalG4(false, 'Soal dilewati'); };

  var qt = document.getElementById('gq-qtext');
  var arena = document.createElement('div');
  arena.id = 'gq-game-arena'; arena.className = 'gq-game-arena';
  opt.parentNode.insertBefore(arena, opt.nextSibling);

  if (q.tipe === 'jodoh') {
    if (qt) qt.innerHTML = 'Ketuk kiri lalu pilih pasangannya di kanan';
    var kiri = q.pasang.map(function(x, i) { return { id: i, t: x.kiri }; });
    var kanan = _acakG4(q.pasang.map(function(x, i) { return { id: i, t: x.kanan }; }));
    var sel = null, okMap = {}, errId = null;

    function gambarJodoh() {
      var hK = kiri.map(function(x) {
        var c = 'gq-jodoh-btn' + (okMap[x.id] ? ' gq-j-ok' : (sel === x.id ? ' gq-j-sel' : ''));
        return '<button type="button" class="' + c + '" data-k="' + x.id + '" ' + (okMap[x.id] ? 'disabled' : '') + '>' + x.t + '</button>';
      }).join('');
      var hN = kanan.map(function(x) {
        var c = 'gq-jodoh-btn' + (okMap[x.id] ? ' gq-j-ok' : (errId === x.id ? ' gq-j-err' : ''));
        return '<button type="button" class="' + c + '" data-n="' + x.id + '" ' + (okMap[x.id] ? 'disabled' : '') + '>' + x.t + '</button>';
      }).join('');
      arena.innerHTML = '<div class="gq-jodoh-grid"><div class="gq-jodoh-col">' + hK + '</div><div class="gq-jodoh-col">' + hN + '</div></div>';
      arena.querySelectorAll('[data-k]').forEach(function(b) {
        b.onclick = function() { if (!_G4.jeda) { sel = parseInt(this.getAttribute('data-k'), 10); errId = null; gambarJodoh(); } };
      });
      arena.querySelectorAll('[data-n]').forEach(function(b) {
        b.onclick = function() {
          if (_G4.jeda || sel === null) return;
          var id = parseInt(this.getAttribute('data-n'), 10);
          if (sel === id) {
            okMap[id] = true; sel = null; gambarJodoh();
            if (Object.keys(okMap).length === q.pasang.length) _selesaiSoalG4(true, 'Semua Pasangan Cocok! 🎉');
          } else {
            errId = id; sel = null; gambarJodoh();
            setTimeout(function() { errId = null; gambarJodoh(); }, 500);
          }
        };
      });
    }
    gambarJodoh();
    _timerG4(30, function() { _selesaiSoalG4(false, 'Waktu habis!'); });
  } else {
    _jalankanG4Sub(q, qt, arena);
  }
}
// POTONGAN 3B-B: KALIMAT, URUT, SUARA & PENUTUP AMAN
function _jalankanG4Sub(q, qt, arena) {
  if (q.tipe === 'kalimat') {
    if (qt) qt.innerHTML = 'Susun kata menjadi kalimat yang benar';
    var kata = _acakG4(q.kalimat.split(/\s+/).concat(q.pengecoh || [])), susun = [];
    function gambarKal() {
      var h = susun.length ? susun.map(function(i, p) {
        return '<button type="button" class="gq-kata-chip gq-k-picked" data-p="' + p + '">' + kata[i] + '</button>';
      }).join('') : '<span style="color:#94a3b8;font-size:13px;font-weight:700;padding:8px;">Ketuk kata di bawah...</span>';
      var pl = kata.map(function(t, i) {
        return '<button type="button" class="gq-kata-chip" data-i="' + i + '" ' + (susun.indexOf(i) >= 0 ? 'disabled' : '') + '>' + t + '</button>';
      }).join('');
      arena.innerHTML = '<div class="gq-kalimat-box">' + h + '</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' + pl + '</div>' +
        '<div style="display:flex;gap:8px;"><button type="button" id="gq-kr" class="gq-btn gq-btn-sec" style="flex:0.45;margin:0;padding:12px;">Ulang</button>' +
        '<button type="button" id="gq-kc" class="gq-btn gq-btn-main" style="flex:1;margin:0;padding:12px;">PERIKSA ✔</button></div>';
      arena.querySelectorAll('[data-i]').forEach(function(b) { b.onclick = function() { if (!_G4.jeda) { susun.push(parseInt(this.getAttribute('data-i'), 10)); gambarKal(); } }; });
      arena.querySelectorAll('[data-p]').forEach(function(b) { b.onclick = function() { if (!_G4.jeda) { susun.splice(parseInt(this.getAttribute('data-p'), 10), 1); gambarKal(); } }; });
      document.getElementById('gq-kr').onclick = function() { if (!_G4.jeda) { susun = []; gambarKal(); } };
      document.getElementById('gq-kc').onclick = function() {
        if (_G4.jeda) return;
        var j = susun.map(function(i) { return kata[i]; }).join(' ');
        _selesaiSoalG4(j.toLowerCase() === q.kalimat.toLowerCase(), j.toLowerCase() === q.kalimat.toLowerCase() ? 'Kalimat Tepat! 🎉' : 'Benar: ' + q.kalimat);
      };
    }
    gambarKal(); _timerG4(30, function() { _selesaiSoalG4(false, 'Waktu habis!'); });
  } else if (q.tipe === 'urut') {
    if (qt) qt.innerHTML = '🔢 ' + q.perintah;
    var data = _acakG4(q.langkah.map(function(t, i) { return { asli: i, teks: t }; })), user = [];
    function gambarUrut() {
      arena.innerHTML = data.map(function(d, i) {
        var pos = user.indexOf(i), on = pos >= 0;
        return '<button type="button" class="gq-urut-btn ' + (on ? 'gq-u-on' : '') + '" data-u="' + i + '">' +
          (on ? '<span class="gq-urut-num">' + (pos + 1) + '</span>' : '') + '<span>' + d.teks + '</span></button>';
      }).join('') + '<button type="button" id="gq-ur" class="gq-btn gq-btn-sec" style="margin-top:6px;padding:12px;">🔄 Ulangi Urutan</button>';
      arena.querySelectorAll('[data-u]').forEach(function(b) {
        b.onclick = function() {
          if (_G4.jeda) return;
          var idxItem = parseInt(this.getAttribute('data-u'), 10);
          if (user.indexOf(idxItem) >= 0) return;
          user.push(idxItem); gambarUrut();
          if (user.length === data.length) {
            var ok = user.every(function(k, p) { return data[k].asli === p; });
            _selesaiSoalG4(ok, ok ? 'Urutan Sempurna! 🎉' : 'Urutan belum tepat!');
          }
        };
      });
      document.getElementById('gq-ur').onclick = function() { if (!_G4.jeda) { user = []; gambarUrut(); } };
    }
    gambarUrut(); _timerG4(30, function() { _selesaiSoalG4(false, 'Waktu habis!'); });
  }
}

(function() {
  var ctxAudio = null;
  function bunyi(frek, tipe, durasi, tunda, vol) {
    var btnS = Array.prototype.slice.call(document.querySelectorAll('#gq-start button')).find(function(b) { return /Suara:/i.test(b.innerText); });
    if (btnS && /Mati/i.test(btnS.innerText)) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctxAudio) ctxAudio = new AC();
      if (ctxAudio.state === 'suspended') ctxAudio.resume();
      var osc = ctxAudio.createOscillator(), gain = ctxAudio.createGain();
      osc.type = tipe || 'sine'; osc.frequency.value = frek;
      var mulai = ctxAudio.currentTime + (tunda || 0);
      gain.gain.setValueAtTime(vol || 0.15, mulai);
      gain.gain.exponentialRampToValueAtTime(0.001, mulai + durasi);
      osc.connect(gain); gain.connect(ctxAudio.destination);
      osc.start(mulai); osc.stop(mulai + durasi);
    } catch (e) {}
  }
  window._sfxG4 = {
    klik: function() { bunyi(520, 'sine', 0.08, 0, 0.12); },
    cocok: function() { bunyi(587, 'triangle', 0.12, 0, 0.16); bunyi(880, 'triangle', 0.18, 0.09, 0.16); },
    salah: function() { bunyi(190, 'sawtooth', 0.16, 0, 0.12); bunyi(150, 'sawtooth', 0.2, 0.12, 0.12); },
    menang: function() { bunyi(523, 'triangle', 0.12, 0, 0.18); bunyi(659, 'triangle', 0.12, 0.1, 0.18); bunyi(784, 'triangle', 0.12, 0.2, 0.18); bunyi(1046, 'triangle', 0.28, 0.3, 0.2); }
  };
  document.addEventListener('click', function(e) {
    var arena = document.getElementById('gq-game-arena');
    if (!arena || !arena.contains(e.target)) return;
    var btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    window._sfxG4.klik();
    setTimeout(function() {
      if (arena.querySelector('.gq-j-err')) window._sfxG4.salah();
      else if (btn.classList.contains('gq-j-ok')) window._sfxG4.cocok();
    }, 40);
  }, true);
})();

buatPaketBaru = function() { bukaEditor(daftarPaket.length); };
var _beFinal = bukaEditor;
bukaEditor = function(idx) {
  var baru = !daftarPaket[idx];
  if (baru) daftarPaket[idx] = { judul: 'Kuis Baru ' + (idx + 1), mapel: dekUtamaAktif || 'Umum', subdek: (typeof subdekFolderAktif !== 'undefined' ? subdekFolderAktif : ''), tugas: 'Kerjakan dengan teliti!', target: 500, hadiah: 'Selamat!', bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah', kompleks: '', bs: '' };
  _beFinal(idx);
  if (baru) daftarPaket.length = idx;
};
var _seFinal = simpanSemuaEdit;
simpanSemuaEdit = function() {
  var baru = !daftarPaket[sedangEditIndex];
  if (baru) daftarPaket[sedangEditIndex] = { subdek: (typeof subdekFolderAktif !== 'undefined' ? subdekFolderAktif : '') };
  _seFinal();
  if (baru && !daftarPaket[sedangEditIndex].judul) daftarPaket.length = sedangEditIndex;
};
renderBeranda();
// ===== FIX: ULANGI PERMAINAN MEMUAT ULANG SEMUA SOAL PG + NON-PG =====
function _resetUlangiG4() {
  if (!_G4 || !_G4.paket) return;
  _bersihG4();
  _G4.antrean = kumpulkanSoal4Game(_G4.paket);
  _G4.idx = 0; _G4.pgCount = 0; _G4.total = _G4.antrean.length;
  _G4.skorPg = 0; _G4.benarPg = 0; _G4.salahPg = 0;
  _G4.skor = 0; _G4.benar = 0; _G4.salah = 0;
  _G4.spd = 0; _G4.stk = 0; _G4.cmb = 0;

  var rBox = document.getElementById('gq-rincian-kelompok');
  if (rBox) rBox.remove();
  var rRep = document.getElementById('gq-rep-rincian');
  if (rRep) rRep.remove();

  var adaPg = !!(_G4.paket.bank && _G4.paket.bank.trim()) || !!(_G4.paket.kompleks && _G4.paket.kompleks.trim()) || !!(_G4.paket.bs && _G4.paket.bs.trim());
  if (!adaPg && _G4.antrean.length > 0) {
    setTimeout(function() {
      tampilkanLayar('gq-play');
      ['gq-score','gq-correct','gq-streak'].forEach(function(id){ document.getElementById(id).innerText = '0'; });
      document.getElementById('gq-bonus').innerText = '+0';
      document.getElementById('gq-combo').innerText = 'x1';
      _jalankanG4();
    }, 30);
  }
}

['gq-btn-again', 'gq-btn-again2'].forEach(function(id) {
  var btn = document.getElementById(id);
  if (btn) btn.addEventListener('click', _resetUlangiG4, true);
});
// ===== PATCH FINAL: CSS GAME & SYNC LAYAR IDENTITAS =====
(function() {
  /* 1. Suntikkan ulang CSS lengkap untuk Susun Kalimat & Urutkan */
  var st = document.createElement('style');
  st.textContent =
    '.gq-kalimat-box { min-height: 60px !important; background: rgba(255,255,255,0.96) !important; border: 3px dashed #c7d2fe !important; border-radius: 18px !important; padding: 10px !important; display: flex !important; flex-wrap: wrap !important; gap: 8px !important; margin-bottom: 12px !important; }' +
    '.gq-kata-chip { background: #fff !important; color: #1e1b4b !important; border: 2px solid #c7d2fe !important; border-radius: 14px !important; padding: 10px 14px !important; font-size: 15px !important; font-weight: 800 !important; box-shadow: 0 4px 10px rgba(30,27,75,0.18) !important; cursor: pointer !important; }' +
    '.gq-kata-chip.gq-k-picked { background: #6d28d9 !important; color: #fff !important; border-color: #fde047 !important; }' +
    '.gq-kata-chip:disabled { opacity: 0.35 !important; }' +
    '.gq-urut-btn { width: 100% !important; min-height: 56px !important; padding: 12px 16px !important; margin-bottom: 10px !important; border-radius: 18px !important; border: 3px solid transparent !important; background: #fff !important; color: #1e1b4b !important; font-size: 15.5px !important; font-weight: 800 !important; text-align: left !important; display: flex !important; align-items: center !important; gap: 12px !important; box-shadow: 0 6px 14px rgba(30,27,75,0.22) !important; cursor: pointer !important; }' +
    '.gq-urut-btn.gq-u-on { background: #6d28d9 !important; color: #fff !important; border-color: #fde047 !important; }' +
    '.gq-urut-num { width: 32px !important; height: 32px !important; border-radius: 50% !important; background: #fde047 !important; color: #451a03 !important; font-weight: 900 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; flex-shrink: 0 !important; }';
  document.head.appendChild(st);

  /* 2. Wrapper sub-game */
  var _subLama = _jalankanG4Sub;
  _jalankanG4Sub = function(q, qt, arena) {
    _subLama(q, qt, arena);
  };

  /* 3. Sinkronkan jumlah soal di Layar Identitas (#gq-start) kapan pun layar dibuka */
  function sinkronLayarIdentitas() {
    var start = document.getElementById('gq-start');
    if (!start || !start.classList.contains('gq-active')) return;
    var p = _G4.paket || (typeof daftarPaket !== 'undefined' && daftarPaket[indexAktif]);
    if (!p) return;
    var jmlG4 = kumpulkanSoal4Game(p).length;
    if (jmlG4 <= 0) return;

    document.querySelectorAll('#gq-count-chips .gq-chip').forEach(function(ch) {
      var m = ch.innerText.match(/Semua\s*\((\d+)\)/i);
      if (m && !ch.dataset.g4Fixed) {
        ch.dataset.g4Fixed = '1';
        ch.innerText = 'Semua (' + (parseInt(m[1], 10) + jmlG4) + ')';
      }
    });
    var info = document.getElementById('gq-pool-info');
    if (info && !info.dataset.g4Fixed) {
      var m2 = info.innerText.match(/^(\d+)\s+soal unik/i);
      if (m2) {
        info.dataset.g4Fixed = '1';
        info.innerText = info.innerText.replace(/^\d+/, String(parseInt(m2[1], 10) + jmlG4));
      }
    }
  }
  setInterval(sinkronLayarIdentitas, 300);

  /* 4. Pastikan tombol MULAI ▶ selalu mengisi ulang antrean Non-PG (termasuk setelah kembali dari Pause) */
  var btnStart = document.getElementById('gq-btn-start');
  if (btnStart) {
    btnStart.addEventListener('click', function() {
      var p = _G4.paket || (typeof daftarPaket !== 'undefined' && daftarPaket[indexAktif]);
      if (!p) return;
      _G4.paket = p;
      _G4.antrean = kumpulkanSoal4Game(p);
      _G4.idx = 0; _G4.pgCount = 0; _G4.total = _G4.antrean.length;
      _G4.skorPg = 0; _G4.benarPg = 0; _G4.salahPg = 0;
      _G4.skor = 0; _G4.benar = 0; _G4.salah = 0;
      _G4.spd = 0; _G4.stk = 0; _G4.cmb = 0;
      var rBox = document.getElementById('gq-rincian-kelompok');
      if (rBox) rBox.remove();
      var rRep = document.getElementById('gq-rep-rincian');
      if (rRep) rRep.remove();
    }, true);
  }
})();
// ===== FIX FINAL: ERROR STATS, WAKTU TOTAL, TARGET & LAPORAN LENGKAP =====
(function() {
  /* 1. Catat total waktu & streak tertinggi selama bermain Non-PG */
  var _durasiNonPg = 0;
  var _maxStreakNonPg = 0;
  var _mulaiSoalNonPg = 0;

  var _jalankanAsli = _jalankanG4;
  _jalankanG4 = function() {
    _mulaiSoalNonPg = Date.now();
    _jalankanAsli();
  };

  var _selesaiAsli = _selesaiSoalG4;
  _selesaiSoalG4 = function(ok, pesan) {
    if (_mulaiSoalNonPg > 0) {
      _durasiNonPg += Math.max(1, (Date.now() - _mulaiSoalNonPg) / 1000);
      _mulaiSoalNonPg = 0;
    }
    var stNow = parseInt((document.getElementById('gq-streak') || {}).innerText, 10) || 0;
    if (ok && (stNow + 1) > _maxStreakNonPg) _maxStreakNonPg = stNow + 1;
    _selesaiAsli(ok, pesan);
  };

  /* Reset pencatat waktu saat mulai / ulangi permainan */
  ['gq-btn-start', 'gq-btn-again', 'gq-btn-again2'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', function() { _durasiNonPg = 0; _maxStreakNonPg = 0; }, true);
  });

  /* 2. Perbaiki error 'stats is not defined', waktu total, target & skor terbaik */
  setInterval(function() {
    var res = document.getElementById('gq-result');
    if (!res || !res.classList.contains('gq-active')) return;
    if (res.dataset.g4Synced) return;
    if (_G4.benar === 0 && _G4.salah === 0 && _G4.skor === 0 && _durasiNonPg === 0) return;
    res.dataset.g4Synced = '1';

    var sTot = parseInt((document.getElementById('gq-res-score') || {}).innerText, 10) || 0;
    var bTot = parseInt((document.getElementById('gq-res-correct') || {}).innerText, 10) || 0;
    var wTot = parseInt((document.getElementById('gq-res-wrong') || {}).innerText, 10) || 0;
    var uTot = parseInt((document.getElementById('gq-res-un') || {}).innerText, 10) || 0;
    var jmlKerja = Math.max(1, bTot + wTot);

    /* Perbarui Streak Tertinggi */
    var elStk = document.getElementById('gq-res-streak');
    if (elStk) {
      var stkPg = parseInt(elStk.innerText, 10) || 0;
      elStk.innerText = Math.max(stkPg, _maxStreakNonPg);
    }

    /* Perbarui Total Waktu Mengerjakan & Rata-rata Waktu */
    var waktuPg = 0;
    res.querySelectorAll('.gq-tile').forEach(function(tile) {
      var k = (tile.querySelector('.gq-tile-k') || {}).innerText || '';
      var vEl = tile.querySelector('.gq-tile-v');
      if (/Total waktu/i.test(k) && vEl) {
        waktuPg = parseFloat(vEl.innerText) || 0;
        var totWkt = Math.round(waktuPg + _durasiNonPg);
        vEl.innerText = totWkt + ' dtk';
      }
    });
    var elAvg = document.getElementById('gq-res-avg');
    if (elAvg) {
      var avgBaru = ((waktuPg + _durasiNonPg) / jmlKerja).toFixed(1);
      elAvg.innerText = avgBaru + ' dtk';
    }

    /* Perbarui Skor Terbaik & Status Target */
    var targetSkor = (_G4.paket && _G4.paket.target) ? Number(_G4.paket.target) : 500;
    var elRec = document.getElementById('gq-res-record');
    var elTgt = document.getElementById('gq-res-target');
    if (_G4.paket) {
      var st = bacaStatistik();
      if (!st[_G4.paket.judul]) st[_G4.paket.judul] = { best: 0, main: 0 };
      if (_G4.pgCount === 0) st[_G4.paket.judul].main += 1;
      if (sTot > st[_G4.paket.judul].best) st[_G4.paket.judul].best = sTot;
      tulisSimpanan('gq_statistik_siswa', st);
      if (typeof perbaruiBadgeProfilAtas === 'function') perbaruiBadgeProfilAtas();
      if (elRec) elRec.innerText = (sTot >= st[_G4.paket.judul].best ? '🏆 Rekor baru! Skor terbaik: ' : 'Skor terbaik: ') + st[_G4.paket.judul].best;
    }
    if (elTgt) {
      elTgt.innerText = sTot >= targetSkor
        ? '🎯 Target ' + targetSkor + ' TERCAPAI! (+' + (sTot - targetSkor) + ')'
        : 'Target ' + targetSkor + ' belum tercapai';
    }
  }, 200);

  /* Hapus penanda sync saat keluar dari layar hasil */
  ['gq-btn-again', 'gq-btn-again2', 'gq-btn-start'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', function() {
      var res = document.getElementById('gq-result');
      if (res) delete res.dataset.g4Synced;
    }, true);
  });

  /* 3. Selaraskan Kartu Laporan & Teks Salinan Laporan saat tombol BUAT LAPORAN diklik */
  var btnRep = document.getElementById('gq-btn-report');
  if (btnRep) {
    btnRep.addEventListener('click', function() {
      setTimeout(function() {
        var sTot = document.getElementById('gq-res-score').innerText;
        var bTot = document.getElementById('gq-res-correct').innerText;
        var wTot = document.getElementById('gq-res-wrong').innerText;
        var uTot = document.getElementById('gq-res-un').innerText;
        var accTot = document.getElementById('gq-res-acc').innerText;
        var avgTot = document.getElementById('gq-res-avg').innerText;
        var stkTot = document.getElementById('gq-res-streak').innerText;
        var spdTot = document.getElementById('gq-res-spd').innerText;
        var stkbTot = document.getElementById('gq-res-stkb').innerText;
        var cmbTot = document.getElementById('gq-res-cmb').innerText;
        var tgtTxt = document.getElementById('gq-res-target').innerText;

        var totWktTxt = '1 dtk';
        document.querySelectorAll('#gq-result .gq-tile').forEach(function(t) {
          if (/Total waktu/i.test((t.querySelector('.gq-tile-k') || {}).innerText || '')) {
            totWktTxt = (t.querySelector('.gq-tile-v') || {}).innerText || totWktTxt;
          }
        });

        var rSc = document.getElementById('gq-rep-score');
        var rTg = document.getElementById('gq-rep-target');
        if (rSc) rSc.innerText = sTot;
        if (rTg && tgtTxt) rTg.innerText = tgtTxt;

        document.querySelectorAll('#gq-rep-stats .gq-rrow').forEach(function(row) {
          var lbl = (row.querySelector('span') || {}).innerText || '';
          var val = row.querySelector('b');
          if (!val) return;
          if (/Jawaban benar/i.test(lbl)) val.innerText = bTot;
          else if (/Jawaban salah/i.test(lbl)) val.innerText = wTot;
          else if (/Tidak terjawab/i.test(lbl)) val.innerText = uTot;
          else if (/Akurasi/i.test(lbl)) val.innerText = accTot;
          else if (/Total waktu/i.test(lbl)) val.innerText = totWktTxt;
          else if (/Rata-rata/i.test(lbl)) val.innerText = avgTot;
          else if (/Bonus kecepatan/i.test(lbl)) val.innerText = spdTot;
          else if (/Bonus streak/i.test(lbl)) val.innerText = stkbTot;
          else if (/Bonus combo/i.test(lbl)) val.innerText = cmbTot;
          else if (/Streak tertinggi/i.test(lbl)) val.innerText = stkTot;
        });

        /* Tambahkan ringkasan PG vs Non-PG ke teks laporan yang siap disalin/dibagikan */
        var repTxt = document.getElementById('gq-report-text');
        if (repTxt && !/Rincian Kelompok/i.test(repTxt.value)) {
          repTxt.value +=
            '\n\n📊 Rincian Kelompok Soal:' +
            '\n• Kelompok PG: ' + _G4.skorPg + ' poin (Benar ' + _G4.benarPg + ', Salah ' + _G4.salahPg + ')' +
            '\n• Non-PG (Game): ' + _G4.skor + ' poin (Tuntas ' + _G4.benar + ', Gagal ' + _G4.salah + ')' +
            '\n• Total Skor Gabungan: ' + sTot + ' poin (' + accTot + ')';
        }
      }, 60);
    });
  }
})();
// ===== TAMBAH KOTAK NOMOR HASIL PER SOAL UNTUK NON-PG DI LAPORAN =====
(function() {
  var _riwayatNonPg = [];
  var _selesaiLama = _selesaiSoalG4;
  _selesaiSoalG4 = function(ok, pesan) {
    _riwayatNonPg.push(!!ok);
    _selesaiLama(ok, pesan);
  };

  ['gq-btn-start', 'gq-btn-again', 'gq-btn-again2'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', function() { _riwayatNonPg = []; }, true);
  });

  var btnRep = document.getElementById('gq-btn-report');
  if (btnRep) {
    btnRep.addEventListener('click', function() {
      setTimeout(function() {
        var sqsBox = document.querySelector('#gq-report-card .gq-sqs');
        if (!sqsBox || sqsBox.dataset.g4Added || _riwayatNonPg.length === 0) return;
        sqsBox.dataset.g4Added = '1';

        var nomorMulai = sqsBox.querySelectorAll('.gq-sq').length;
        var adaSalah = false;
        _riwayatNonPg.forEach(function(isOk, i) {
          if (!isOk) adaSalah = true;
          var sq = document.createElement('div');
          sq.className = 'gq-sq ' + (isOk ? 'gq-sq-b' : 'gq-sq-s');
          sq.innerText = String(nomorMulai + i + 1);
          sqsBox.appendChild(sq);
        });

        /* Perbarui keterangan di bawah kotak nomor jika ada soal Non-PG yang salah */
        var pesanOk = document.querySelector('#gq-report-card .gq-miss-ok');
        if (pesanOk && adaSalah) {
          pesanOk.className = 'gq-miss-g';
          pesanOk.innerText = '📌 Periksa kembali nomor berwarna merah untuk dipelajari lagi.';
        }

        /* Perbarui tulisan "Jawaban sangat cepat" agar mencerminkan total soal */
        var totSoal = nomorMulai + _riwayatNonPg.length;
        document.querySelectorAll('#gq-rep-stats .gq-rrow').forEach(function(row) {
          var lbl = (row.querySelector('span') || {}).innerText || '';
          var val = row.querySelector('b');
          if (/Jawaban sangat cepat/i.test(lbl) && val) {
            val.innerText = val.innerText.replace(/dari\s+\d+\s+soal/i, 'dari ' + totSoal + ' soal');
          }
        });
      }, 90);
    });
  }
})();
// ===== RAPOR BELAJAR PROFESIONAL PER MAPEL (BAGIAN 1: PEREKAM NILAI) =====
(function() {
  function simpanRincianRapor() {
    var res = document.getElementById('gq-result');
    if (!res || !res.classList.contains('gq-active') || res.dataset.raporSaved) return;
    res.dataset.raporSaved = '1';

    var judul = (typeof CONFIG !== 'undefined' && CONFIG.judul) ? CONFIG.judul : 'Kuis Belajar';
    var mapel = (typeof CONFIG !== 'undefined' && CONFIG.mapel) ? CONFIG.mapel : 'Umum';
    if (typeof _G4 !== 'undefined' && _G4.paket) {
      judul = _G4.paket.judul || judul;
      mapel = _G4.paket.mapel || mapel;
    }

    var elC = document.getElementById('gq-res-correct');
    var elW = document.getElementById('gq-res-wrong');
    var elU = document.getElementById('gq-res-un');
    var elS = document.getElementById('gq-res-score');
    var b = elC ? (parseInt(elC.innerText, 10) || 0) : 0;
    var w = elW ? (parseInt(elW.innerText, 10) || 0) : 0;
    var u = elU ? (parseInt(elU.innerText, 10) || 0) : 0;
    var totSoal = Math.max(1, b + w + u);
    var nilai100 = Math.round((b / totSoal) * 100);
    var skorPoin = elS ? (parseInt(elS.innerText, 10) || 0) : 0;

    var namaEl = document.getElementById('gq-name');
    var kelasEl = document.getElementById('gq-kelas');
    var nama = (namaEl && namaEl.value.trim()) ? namaEl.value.trim() : '';
    var kelas = (kelasEl && kelasEl.value.trim()) ? kelasEl.value.trim() : '';

    var rapor = bacaSimpanan('gq_rapor_mapel', { siswa: '', kelas: '', data: {} });
    if (nama) rapor.siswa = nama;
    if (kelas) rapor.kelas = kelas;
    if (!rapor.data[judul]) {
      rapor.data[judul] = { mapel: mapel, nilaiBest: 0, nilaiTerakhir: 0, skorBest: 0, main: 0, tgl: '' };
    }
    var item = rapor.data[judul];
    item.mapel = mapel;
    item.main += 1;
    item.nilaiTerakhir = nilai100;
    if (nilai100 > item.nilaiBest) item.nilaiBest = nilai100;
    if (skorPoin > item.skorBest) item.skorBest = skorPoin;
    var d = new Date();
    item.tgl = d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();

    tulisSimpanan('gq_rapor_mapel', rapor);
  }

  setInterval(simpanRincianRapor, 450);

  ['gq-btn-start', 'gq-btn-again', 'gq-btn-again2'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', function() {
      var res = document.getElementById('gq-result');
      if (res) delete res.dataset.raporSaved;
    }, true);
  });
})();
// ===== RAPOR BELAJAR PROFESIONAL PER MAPEL (BAGIAN 2: TAMPILAN RAPOR) =====
(function() {
  function predikatNilai(n) {
    if (n >= 90) return { huruf: 'A', ket: 'Sangat Baik', bg: '#dcfce7', col: '#166534' };
    if (n >= 80) return { huruf: 'B', ket: 'Baik', bg: '#dbeafe', col: '#1e40af' };
    if (n >= 70) return { huruf: 'C', ket: 'Cukup', bg: '#fef3c7', col: '#92400e' };
    return { huruf: 'D', ket: 'Perlu Bimbingan', bg: '#fee2e2', col: '#991b1b' };
  }

  function bangunHtmlRaporMapel() {
    var rapor = bacaSimpanan('gq_rapor_mapel', { siswa: '', kelas: '', data: {} });
    var statsLama = bacaStatistik();
    var kelompok = {};

    /* Gabungkan data paket yang ada dengan riwayat rapor */
    (typeof daftarPaket !== 'undefined' ? daftarPaket : []).forEach(function(p) {
      var m = (p.mapel || 'Umum').trim();
      var r = rapor.data[p.judul];
      var s = statsLama[p.judul];
      if (!r && (!s || s.main === 0)) return;
      if (!kelompok[m]) kelompok[m] = [];
      kelompok[m].push({
        judul: p.judul,
        nilai: r ? r.nilaiBest : (s && s.main > 0 ? 80 : 0),
        skor: r ? r.skorBest : (s ? s.best : 0),
        main: r ? r.main : (s ? s.main : 0),
        tgl: (r && r.tgl) ? r.tgl : '-'
      });
    });

    var daftarMapel = Object.keys(kelompok);
    var namaSiswa = rapor.siswa || 'Siswa SD';
    var kelasSiswa = rapor.kelas ? (' • Kelas ' + rapor.kelas) : '';

    var html =
      '<div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;margin-bottom:12px;text-align:left;">' +
        '<div style="font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase;">Identitas Peserta Didik</div>' +
        '<div style="font-size:15px;font-weight:900;color:#1e1b4b;">🧑‍🎓 ' + namaSiswa + kelasSiswa + '</div>' +
      '</div>';

    if (daftarMapel.length === 0) {
      html += '<div style="font-size:13px;color:#64748b;padding:12px;">Belum ada nilai terekam. Mainkan minimal 1 kuis untuk melihat rapor per mata pelajaran.</div>';
      return { html: html, teks: '' };
    }

    var teksSalin = '📘 *RAPOR BELAJAR DIGITAL*\nNama: ' + namaSiswa + kelasSiswa + '\n';

    daftarMapel.forEach(function(m) {
      var list = kelompok[m];
      var sumNilai = 0;
      list.forEach(function(it) { sumNilai += it.nilai; });
      var rata = Math.round(sumNilai / list.length);
      var pr = predikatNilai(rata);

      teksSalin += '\n📚 *' + m + '* (Rata-rata: ' + rata + ' / Predikat ' + pr.huruf + ')\n';

      html +=
        '<div style="border:2px solid #e0e7ff;border-radius:16px;padding:11px;margin-bottom:10px;text-align:left;background:#fff;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px dashed #e2e8f0;padding-bottom:7px;margin-bottom:8px;">' +
            '<div>' +
              '<div style="font-size:14px;font-weight:900;color:#312e81;">📚 ' + m + '</div>' +
              '<div style="font-size:11px;color:#64748b;">' + list.length + ' Materi Dikerjakan</div>' +
            '</div>' +
            '<div style="text-align:right;">' +
              '<span style="background:' + pr.bg + ';color:' + pr.col + ';font-weight:900;font-size:12px;padding:4px 9px;border-radius:999px;">Nilai ' + rata + ' (' + pr.huruf + ')</span>' +
            '</div>' +
          '</div>';

      list.forEach(function(it) {
        var tuntas = it.nilai >= 70;
        teksSalin += '• ' + it.judul + ': Nilai ' + it.nilai + ' (' + (tuntas ? 'Tuntas' : 'Latihan') + ') | Skor ' + it.skor + '\n';
        html +=
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;">' +
            '<div style="padding-right:6px;">' +
              '<div style="font-weight:800;color:#1e1b4b;">' + it.judul + '</div>' +
              '<div style="font-size:11px;color:#64748b;">' + it.main + 'x main • Tgl: ' + it.tgl + ' • 🏆 ' + it.skor + '</div>' +
            '</div>' +
            '<div style="text-align:right;flex-shrink:0;">' +
              '<div style="font-size:15px;font-weight:900;color:' + (tuntas ? '#16a34a' : '#dc2626') + ';">' + it.nilai + '</div>' +
              '<span style="font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;background:' + (tuntas ? '#dcfce7' : '#fee2e2') + ';color:' + (tuntas ? '#166534' : '#991b1b') + ';">' + (tuntas ? '✅ Tuntas' : '⚠️ Latihan') + '</span>' +
            '</div>' +
          '</div>';
      });

      html += '</div>';
    });

    html +=
      '<button type="button" id="btn-salin-rapor-guru" style="width:100%;padding:12px;border:none;border-radius:14px;background:#0d9488;color:#fff;font-weight:800;font-size:13.5px;margin-top:4px;margin-bottom:8px;cursor:pointer;">📋 SALIN REKAP RAPOR UNTUK GURU</button>';

    return { html: html, teks: teksSalin };
  }

  /* Pantau saat modal Profil & Rapor Belajar dibuka, lalu sisipkan tampilan Rapor per Mapel */
  function _injeksiRaporProfil() {
    var modalTeks = Array.prototype.slice.call(document.querySelectorAll('div')).find(function(el) {
      return el.children.length === 0 && /Riwayat Nilai Per Kuis:/i.test(el.textContent || '');
    });
    if (!modalTeks || modalTeks.dataset.raporInjected) return;
    modalTeks.dataset.raporInjected = '1';

    var wadah = modalTeks.parentNode;
    /* Sembunyikan daftar datar lama di bawah judul "Riwayat Nilai Per Kuis:" */
    var mulaiSembunyi = false;
    Array.prototype.slice.call(wadah.children).forEach(function(ch) {
      if (ch === modalTeks) { mulaiSembunyi = true; ch.style.display = 'none'; return; }
      if (mulaiSembunyi && ch.tagName !== 'BUTTON') ch.style.display = 'none';
    });

    var hasil = bangunHtmlRaporMapel();
    var boxRapor = document.createElement('div');
    boxRapor.id = 'box-rapor-profesional';
    boxRapor.style.cssText = 'max-height:310px;overflow-y:auto;padding-right:2px;margin-top:8px;';
    boxRapor.innerHTML = hasil.html;

    var btnTutup = wadah.querySelector('button');
    if (btnTutup) wadah.insertBefore(boxRapor, btnTutup);
    else wadah.appendChild(boxRapor);

    var btnSalin = document.getElementById('btn-salin-rapor-guru');
    if (btnSalin) {
      btnSalin.onclick = function() {
        if (navigator.clipboard && hasil.teks) {
          navigator.clipboard.writeText(hasil.teks).then(function() {
            btnSalin.innerText = '✅ REKAP RAPOR TERSALIN!';
            setTimeout(function() { btnSalin.innerText = '📋 SALIN REKAP RAPOR UNTUK GURU'; }, 2000);
          });
        }
      };
    }
  }
  var _tObsProfil = null;
  var obsProfil = new MutationObserver(function() {
    if (_tObsProfil) return;
    _tObsProfil = setTimeout(function() { _tObsProfil = null; _injeksiRaporProfil(); }, 250);
  });
  obsProfil.observe(document.body, { childList: true, subtree: true });
})();
// ===== MODERN MOBILE UI: STICKY BOTTOM BAR & RAPOR HEADER (BAGIAN 1) =====
(function() {
  var st = document.createElement('style');
  st.textContent =
    /* Beri ruang napas di bawah beranda agar kartu terakhir tidak tertutup bottom bar */
    '#gq-home { padding-bottom: 86px !important; }' +

    /* Sembunyikan 3 tombol raksasa lama di bawah #gq-home */
    '#gq-home > .gq-btn-main, #gq-home > .gq-btn-sec { display: none !important; }' +

    /* Bilah Navigasi Bawah Melayang (Sticky Bottom Bar) */
    '#gq-bottom-nav {' +
      'position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 900;' +
      'max-width: 496px; margin: 0 auto;' +
      'background: rgba(255, 255, 255, 0.96); backdrop-filter: blur(12px);' +
      'border-radius: 22px; padding: 8px; display: none; gap: 8px;' +
      'box-shadow: 0 12px 30px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(255,255,255,0.6);' +
    '}' +
    '#gq-bottom-nav.show { display: flex; }' +
    '.gq-bnav-item {' +
      'flex: 1; border: none; border-radius: 16px; padding: 9px 4px;' +
      'display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;' +
      'font-size: 11.5px; font-weight: 800; cursor: pointer; transition: transform .12s;' +
    '}' +
    '.gq-bnav-item:active { transform: scale(0.95); }' +
    '.gq-bnav-pri { background: linear-gradient(135deg, #fbbf24, #f97316); color: #451a03; box-shadow: 0 4px 12px rgba(249, 115, 22, 0.35); }' +
    '.gq-bnav-sec { background: #eef2ff; color: #4338ca; }' +
    '.gq-bnav-ico { font-size: 18px; line-height: 1; }' +

    /* Tombol Cepat Rapor Guru di Pojok Kanan Atas */
    '#gq-btn-rapor-top {' +
      'position: absolute; top: 8px; right: 4px; z-index: 20;' +
      'background: rgba(255, 255, 255, 0.95); color: #312e81; border: none;' +
      'border-radius: 999px; padding: 7px 13px; font-size: 12.5px; font-weight: 900;' +
      'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22); cursor: pointer;' +
      'display: inline-flex; align-items: center; gap: 5px;' +
    '}' +
    '#gq-btn-rapor-top:active { transform: scale(0.96); }' +

    /* Perapian kartu beranda agar lebih lega */
    '#gq-home .beranda-card { border-radius: 20px; padding: 15px; margin-bottom: 12px; }' +
    '#gq-home .beranda-actions { gap: 7px; align-items: center; }' +
    '#gq-home .beranda-actions .btn-mini { min-height: 40px; border-radius: 13px; }';
  document.head.appendChild(st);
})();
// ===== FIX MUNCULKAN BOTTOM BAR & TOMBOL RAPOR =====
(function() {
  if (!document.getElementById('gq-bottom-nav')) {
    var nav = document.createElement('div');
    nav.id = 'gq-bottom-nav';
    nav.className = 'show';
    nav.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:496px;margin:0 auto;background:rgba(255,255,255,0.97);border-radius:22px;padding:8px;display:flex;gap:8px;box-shadow:0 12px 30px rgba(15,23,42,0.35);';
    nav.innerHTML =
      '<button type="button" id="bnav-subdek" class="gq-bnav-item gq-bnav-sec"><span class="gq-bnav-ico">📁</span><span>Subdek</span></button>' +
      '<button type="button" id="bnav-dek" class="gq-bnav-item gq-bnav-pri"><span class="gq-bnav-ico">➕</span><span>Dek/Kuis</span></button>' +
      '<button type="button" id="bnav-impor" class="gq-bnav-item gq-bnav-sec"><span class="gq-bnav-ico">📥</span><span>Impor</span></button>';
    document.body.appendChild(nav);

    document.getElementById('bnav-dek').onclick = function() {
      var b = document.querySelector('#gq-home > .gq-btn-main');
      if (b) b.click(); else if (typeof buatPaketBaru === 'function') buatPaketBaru();
    };
    document.getElementById('bnav-subdek').onclick = function() {
      var b = Array.prototype.slice.call(document.querySelectorAll('#gq-home button')).find(function(x) { return /SUBDEK/i.test(x.innerText || ''); });
      if (b) b.click(); else if (typeof buatPaketBaru === 'function') buatPaketBaru();
    };
    document.getElementById('bnav-impor').onclick = function() {
      if (typeof bukaModalImpor === 'function') {
        bukaModalImpor();
        setTimeout(function() { var bx = document.getElementById('box-impor-dek'); if (bx) bx.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
      }
    };
  }

  var home = document.getElementById('gq-home');
  if (home && !document.getElementById('gq-btn-rapor-top')) {
    home.style.position = 'relative';
    var br = document.createElement('button');
    br.id = 'gq-btn-rapor-top';
    br.type = 'button';
    br.innerHTML = '📊 Rapor';
    br.style.cssText = 'position:absolute;top:11px;right:4px;z-index:50;background:#fff;color:#312e81;border:none;border-radius:999px;padding:7px 13px;font-size:12.5px;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,0.22);cursor:pointer;';
    br.onclick = function() {
      var lv = Array.prototype.slice.call(home.querySelectorAll('*')).find(function(el) { return el.children.length === 0 && /^Lv\.\d+/i.test((el.textContent || '').trim()); });
      if (lv && lv.parentNode) lv.parentNode.click();
    };
    home.appendChild(br);
  }

  setInterval(function() {
    var h = document.getElementById('gq-home');
    var n = document.getElementById('gq-bottom-nav');
    if (n && h) n.style.display = h.classList.contains('gq-active') ? 'flex' : 'none';
  }, 200);
})();
// ===== FIX KLIK TOMBOL RAPOR KANAN ATAS =====
(function() {
  var btnRap = document.getElementById('gq-btn-rapor-top');
  if (!btnRap) return;
  btnRap.style.zIndex = '999';
  btnRap.onclick = function(e) {
    if (e) e.stopPropagation();
    var home = document.getElementById('gq-home');
    if (!home) return;
    /* Cari elemen lencana Lv.X dan klik langsung elemen tersebut beserta induknya */
    var targetLv = Array.prototype.slice.call(home.querySelectorAll('*')).find(function(el) {
      return el.id !== 'gq-btn-rapor-top' && el.children.length === 0 && /Lv\.\d+/i.test((el.textContent || '').trim());
    });
    if (targetLv) {
      targetLv.click();
      if (targetLv.parentElement) targetLv.parentElement.click();
    } else if (typeof bukaModalProfil === 'function') {
      bukaModalProfil();
    }
  };
})();
// ===== FIX TOMBOL SUBDEK DI BILAH BAWAH AGAR SELALU BUAT FOLDER =====
(function() {
  var btnSub = document.getElementById('bnav-subdek');
  if (!btnSub) return;

  btnSub.onclick = function(e) {
    if (e) e.stopPropagation();

    /* 1. Cari tombol buat folder subdek asli jika sudah ada di layar */
    var tombolAsli = Array.prototype.slice.call(document.querySelectorAll('#gq-home button')).find(function(b) {
      return !b.closest('#gq-bottom-nav') && /BUAT SUBDEK|FOLDER/i.test(b.innerText || '');
    });
    if (tombolAsli) {
      tombolAsli.click();
      return;
    }

    /* 2. Panggil fungsi pembuka modal folder jika tersedia di mesin */
    if (typeof bukaModalBuatSubdek === 'function') {
      bukaModalBuatSubdek();
      return;
    }

    /* 3. Jendela cepat buat folder subdek (berfungsi di luar maupun di dalam dek) */
    var dekTujuan = (typeof dekUtamaAktif !== 'undefined' && dekUtamaAktif)
      ? dekUtamaAktif
      : prompt('Masukkan Nama Dek Utama / Mata Pelajaran (contoh: IPAS Kelas 5):', 'IPAS Kelas 5');
    if (!dekTujuan || !dekTujuan.trim()) return;

    var namaFolder = prompt('Masukkan Nama Folder Subdek Baru di dalam "' + dekTujuan.trim() + '":', '');
    if (!namaFolder || !namaFolder.trim()) return;

    daftarPaket.push({
      judul: 'Kuis ' + namaFolder.trim(),
      mapel: dekTujuan.trim(),
      subdek: namaFolder.trim(),
      tugas: 'Kerjakan dengan teliti!',
      target: 500,
      hadiah: 'Selamat!',
      bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah',
      kompleks: '',
      bs: ''
    });
    tulisSimpanan('gq_paket_soal', daftarPaket);
    dekUtamaAktif = dekTujuan.trim();
    if (typeof subdekFolderAktif !== 'undefined') subdekFolderAktif = namaFolder.trim();
    renderBeranda();
  };
})();
// ===== GANTI DIALOG PROMPT BURIK DENGAN MODAL MODERN YANG CANTIK =====
(function() {
  var btnSub = document.getElementById('bnav-subdek');
  if (!btnSub) return;

  function bukaModalSubdekModern(dekAwal) {
    var lama = document.getElementById('gq-modal-subdek-modern');
    if (lama) lama.remove();

    var ov = document.createElement('div');
    ov.id = 'gq-modal-subdek-modern';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(5px);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;animation:gq-fadein .2s ease;';

    var butuhPilihDek = !dekAwal;
    var daftarDekAda = [];
    if (typeof daftarPaket !== 'undefined') {
      daftarPaket.forEach(function(p) {
        var m = (p.mapel || 'Umum').trim();
        if (daftarDekAda.indexOf(m) < 0) daftarDekAda.push(m);
      });
    }

    var inputDekHtml = butuhPilihDek
      ? '<label class="ed-label" style="margin-top:0;">Pilih / Ketik Nama Mata Pelajaran (Dek Utama)</label>' +
        '<input id="md-sub-dek" class="gq-input" type="text" list="list-dek-ada" placeholder="Contoh: IPAS Kelas 5" value="' + (daftarDekAda || 'IPAS Kelas 5') + '">' +
        '<datalist id="list-dek-ada">' + daftarDekAda.map(function(d) { return '<option value="' + d + '">'; }).join('') + '</datalist>'
      : '<div style="background:#eef2ff;color:#312e81;padding:8px 12px;border-radius:12px;font-size:13px;font-weight:800;margin-bottom:10px;">📁 Di dalam Dek: ' + dekAwal + '</div>';

    ov.innerHTML =
      '<div style="width:100%;max-width:380px;background:#fff;color:#1e1b4b;border-radius:24px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">' +
          '<div style="font-size:32px;line-height:1;">📂</div>' +
          '<div>' +
            '<div style="font-size:18px;font-weight:900;color:#312e81;">Buat Folder Subdek</div>' +
            '<div style="font-size:12px;color:#64748b;">Kelompokkan kuis per bab atau tema</div>' +
          '</div>' +
        '</div>' +
        inputDekHtml +
        '<label class="ed-label">Nama Folder Subdek Baru</label>' +
        '<input id="md-sub-nama" class="gq-input" type="text" placeholder="Contoh: Bab 1 Ekosistem" autocomplete="off">' +
        '<div id="md-sub-err" style="color:#dc2626;font-size:12px;font-weight:700;margin-bottom:8px;display:none;"></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px;">' +
          '<button type="button" id="md-sub-batal" class="btn-mini btn-edit-deck" style="padding:12px;font-size:14px;">Batal</button>' +
          '<button type="button" id="md-sub-simpan" class="btn-mini btn-play-deck" style="padding:12px;font-size:14px;background:linear-gradient(135deg,#6d28d9,#4f46e5);">✅ Buat Folder</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    var inpNama = document.getElementById('md-sub-nama');
    if (inpNama) inpNama.focus();

    document.getElementById('md-sub-batal').onclick = function() { ov.remove(); };
    ov.onclick = function(e) { if (e.target === ov) ov.remove(); };

    document.getElementById('md-sub-simpan').onclick = function() {
      var dekFinal = butuhPilihDek ? (document.getElementById('md-sub-dek').value || '').trim() : dekAwal;
      var folderFinal = (inpNama.value || '').trim();
      var errEl = document.getElementById('md-sub-err');

      if (!dekFinal || !folderFinal) {
        errEl.innerText = '⚠️ Nama mata pelajaran dan nama folder wajib diisi!';
        errEl.style.display = 'block';
        return;
      }

      daftarPaket.push({
        judul: 'Kuis ' + folderFinal,
        mapel: dekFinal,
        subdek: folderFinal,
        tugas: 'Kerjakan dengan teliti!',
        target: 500,
        hadiah: 'Selamat!',
        bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah',
        kompleks: '',
        bs: ''
      });
      tulisSimpanan('gq_paket_soal', daftarPaket);
      dekUtamaAktif = dekFinal;
      if (typeof subdekFolderAktif !== 'undefined') subdekFolderAktif = folderFinal;
      ov.remove();
      renderBeranda();
    };
  }

  btnSub.onclick = function(e) {
    if (e) e.stopPropagation();
    var dekSekarang = (typeof dekUtamaAktif !== 'undefined' && dekUtamaAktif) ? dekUtamaAktif : '';
    bukaModalSubdekModern(dekSekarang);
  };
})();
// ===== FIX TAMPILAN TUMPUK PADA MODAL BUAT FOLDER SUBDEK =====
(function() {
  var btnSub = document.getElementById('bnav-subdek');
  if (!btnSub) return;

  function bukaModalSubdekBersih(dekAwal) {
    var lama = document.getElementById('gq-modal-subdek-modern');
    if (lama) lama.remove();

    var ov = document.createElement('div');
    ov.id = 'gq-modal-subdek-modern';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(5px);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;';

    var butuhPilihDek = !dekAwal;
    var daftarDekAda = [];
    if (typeof daftarPaket !== 'undefined') {
      daftarPaket.forEach(function(p) {
        var m = (p.mapel || 'Umum').trim();
        if (daftarDekAda.indexOf(m) < 0) daftarDekAda.push(m);
      });
    }
    if (daftarDekAda.length === 0) daftarDekAda.push('IPAS Kelas 5');

    var inputDekHtml = butuhPilihDek
      ? '<label class="ed-label" style="margin-top:0;margin-bottom:6px;display:block;">Pilih Mata Pelajaran (Dek Utama)</label>' +
        '<select id="md-sub-select" class="gq-input" style="margin-bottom:8px;">' +
          daftarDekAda.map(function(d) { return '<option value="' + d + '">' + d + '</option>'; }).join('') +
          '<option value="__BARU__">➕ Ketik Mata Pelajaran Baru...</option>' +
        '</select>' +
        '<input id="md-sub-dek-baru" class="gq-input" type="text" placeholder="Tulis nama mapel baru..." style="display:none;margin-bottom:10px;">'
      : '<div style="background:#eef2ff;color:#312e81;padding:9px 12px;border-radius:12px;font-size:13px;font-weight:800;margin-bottom:12px;">📁 Di dalam Dek: ' + dekAwal + '</div>';

    ov.innerHTML =
      '<div style="width:100%;max-width:380px;background:#fff;color:#1e1b4b;border-radius:24px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">' +
          '<div style="font-size:32px;line-height:1;">📂</div>' +
          '<div>' +
            '<div style="font-size:18px;font-weight:900;color:#312e81;">Buat Folder Subdek</div>' +
            '<div style="font-size:12px;color:#64748b;">Kelompokkan kuis per bab atau tema</div>' +
          '</div>' +
        '</div>' +
        inputDekHtml +
        '<label class="ed-label" style="margin-top:4px;margin-bottom:6px;display:block;">Nama Folder Subdek Baru</label>' +
        '<input id="md-sub-nama" class="gq-input" type="text" placeholder="Contoh: Bab 1 Ekosistem" autocomplete="off">' +
        '<div id="md-sub-err" style="color:#dc2626;font-size:12px;font-weight:700;margin-bottom:8px;display:none;"></div>' +
        '<div style="display:flex;gap:8px;margin-top:10px;">' +
          '<button type="button" id="md-sub-batal" class="btn-mini btn-edit-deck" style="padding:12px;font-size:14px;">Batal</button>' +
          '<button type="button" id="md-sub-simpan" class="btn-mini btn-play-deck" style="padding:12px;font-size:14px;background:linear-gradient(135deg,#6d28d9,#4f46e5);">✅ Buat Folder</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);

    var selEl = document.getElementById('md-sub-select');
    var inpBaru = document.getElementById('md-sub-dek-baru');
    if (selEl && inpBaru) {
      selEl.onchange = function() {
        inpBaru.style.display = (selEl.value === '__BARU__') ? 'block' : 'none';
        if (selEl.value === '__BARU__') inpBaru.focus();
      };
    }

    document.getElementById('md-sub-batal').onclick = function() { ov.remove(); };
    ov.onclick = function(e) { if (e.target === ov) ov.remove(); };

    document.getElementById('md-sub-simpan').onclick = function() {
      var dekFinal = dekAwal;
      if (butuhPilihDek && selEl) {
        dekFinal = (selEl.value === '__BARU__') ? (inpBaru.value || '').trim() : selEl.value.trim();
      }
      var folderFinal = (document.getElementById('md-sub-nama').value || '').trim();
      var errEl = document.getElementById('md-sub-err');

      if (!dekFinal || !folderFinal) {
        errEl.innerText = '⚠️ Nama mata pelajaran dan nama folder wajib diisi!';
        errEl.style.display = 'block';
        return;
      }

      daftarPaket.push({
        judul: 'Kuis ' + folderFinal,
        mapel: dekFinal,
        subdek: folderFinal,
        tugas: 'Kerjakan dengan teliti!',
        target: 500,
        hadiah: 'Selamat!',
        bank: '1 + 1 = | 2 | 3 | 4 | 5 | mudah',
        kompleks: '',
        bs: ''
      });
      tulisSimpanan('gq_paket_soal', daftarPaket);
      dekUtamaAktif = dekFinal;
      if (typeof subdekFolderAktif !== 'undefined') subdekFolderAktif = folderFinal;
      ov.remove();
      renderBeranda();
    };
  }

  btnSub.onclick = function(e) {
    if (e) e.stopPropagation();
    var dekSekarang = (typeof dekUtamaAktif !== 'undefined' && dekUtamaAktif) ? dekUtamaAktif : '';
    bukaModalSubdekBersih(dekSekarang);
  };
})();
// ===== EKSPOR 1 DEK UTUH BESERTA STATUS KUNCI (BAGIAN 1) =====
function eksporSatuDekUtuh(namaDek) {
  var isiDek = daftarPaket.filter(function(p) {
    return (p.mapel || 'Umum').trim() === namaDek;
  });
  if (isiDek.length === 0) {
    alert('Dek masih kosong!');
    return;
  }

  /* Ambil status kunci dek dari penyimpanan lokal jika ada */
  var dataKunci = {};
  try {
    ['gq_kunci_dek', 'gq_locked_decks', 'gq_dek_terkunci'].forEach(function(k) {
      var raw = localStorage.getItem(k);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed[namaDek]) dataKunci[k] = parsed[namaDek];
      }
    });
  } catch (e) {}

  /* Cek apakah ada kuis di dalam dek yang memakai mode ujian / kunci */
  var adaKunci = Object.keys(dataKunci).length > 0 || isiDek.some(function(p) {
    return p.mode === 'ujian' || p.terkunci === true || !!p.pinKunci;
  });

  var paketBundel = {
    tipeBundel: 'DEK_UTUH_V1',
    namaDek: namaDek,
    terkunci: adaKunci,
    metaKunci: dataKunci,
    daftarKuis: isiDek
  };

  var jsonStr = JSON.stringify(paketBundel);
  var kodeTeks = 'DEK-' + btoa(unescape(encodeURIComponent(jsonStr)));

  /* Tampilkan jendela pilihan: Unduh File .kuis atau Salin Kode Teks */
  var lama = document.getElementById('gq-modal-ekspor-dek');
  if (lama) lama.remove();

  var ov = document.createElement('div');
  ov.id = 'gq-modal-ekspor-dek';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(5px);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.innerHTML =
    '<div style="width:100%;max-width:380px;background:#fff;color:#1e1b4b;border-radius:24px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
      '<div style="font-size:18px;font-weight:900;color:#312e81;margin-bottom:4px;">📤 Ekspor Dek: ' + namaDek + '</div>' +
      '<div style="font-size:12.5px;color:#64748b;margin-bottom:12px;">' +
        'Berisi <b>' + isiDek.length + ' kuis/subdek</b> • Status: ' +
        (adaKunci ? '<b style="color:#dc2626;">🔒 Terkunci (Aman untuk Murid)</b>' : '<b style="color:#16a34a;">🔓 Terbuka</b>') +
      '</div>' +
      '<button type="button" id="eks-dek-file" class="gq-btn gq-btn-main" style="margin-bottom:10px;padding:13px;font-size:14.5px;">💾 UNDUH FILE (.KUIS)</button>' +
      '<button type="button" id="eks-dek-kode" class="gq-btn gq-btn-sec" style="margin-bottom:10px;padding:13px;font-size:14.5px;border:2px solid #c7d2fe;">📋 SALIN KODE TEKS (DEK-...)</button>' +
      '<button type="button" id="eks-dek-tutup" class="btn-mini btn-edit-deck" style="width:100%;padding:11px;">Tutup</button>' +
    '</div>';
  document.body.appendChild(ov);

  document.getElementById('eks-dek-tutup').onclick = function() { ov.remove(); };
  ov.onclick = function(e) { if (e.target === ov) ov.remove(); };

  document.getElementById('eks-dek-file').onclick = function() {
    if (simpanFileHP('DEK_' + namaDek.replace(/[^a-z0-9]/gi, '_') + '.kuis', jsonStr)) { ov.remove(); return; }
    var blob = new Blob([jsonStr], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'DEK_' + namaDek.replace(/[^a-z0-9]/gi, '_') + '.kuis';
    a.click();
    ov.remove();
  };

  document.getElementById('eks-dek-kode').onclick = function() {
    if (salinTeksHP(kodeTeks)) { alert('✅ Kode 1 Dek Utuh berhasil disalin! Tempelkan ke WhatsApp untuk dibagikan.'); ov.remove(); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(kodeTeks).then(function() {
        alert('✅ Kode 1 Dek Utuh berhasil disalin! Tempelkan ke WhatsApp untuk dibagikan ke murid.');
        ov.remove();
      });
    }
  };
}
// ===== EKSPOR 1 DEK UTUH BESERTA STATUS KUNCI (BAGIAN 2) =====
(function() {
  /* 1. Pasang tombol 📤 di sebelah tombol kunci (🔑) pada kartu Dek Utama */
  function pasangTombolEksporDek() {
    if (typeof dekUtamaAktif !== 'undefined' && dekUtamaAktif !== null) return;
    document.querySelectorAll('#deck-list-container .beranda-card').forEach(function(card) {
      var act = card.querySelector('.beranda-actions');
      if (!act || act.querySelector('.btn-ekspor-dek-utuh')) return;
      var titleEl = card.querySelector('.beranda-title');
      if (!titleEl) return;
      var namaDek = titleEl.innerText.replace(/^📁\s*/, '').trim();

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-mini btn-edit-deck btn-ekspor-dek-utuh';
      btn.title = 'Ekspor 1 Dek Utuh';
      btn.innerHTML = '📤';
      btn.style.cssText = 'flex:0.35;background:#e0e7ff;color:#3730a3;';
      btn.onclick = function(e) {
        if (e) e.stopPropagation();
        eksporSatuDekUtuh(namaDek);
      };

      var btnDel = act.querySelector('.btn-del-deck');
      if (btnDel) act.insertBefore(btn, btnDel);
      else act.appendChild(btn);
    });
  }

  var obsDek = new MutationObserver(pasangTombolEksporDek);
  var boxDek = document.getElementById('deck-list-container');
  if (boxDek) obsDek.observe(boxDek, { childList: true, subtree: true });
  pasangTombolEksporDek();

  /* 2. Fungsi pembantu untuk menerapkan hasil impor 1 Dek Utuh + Status Kuncinya */
  function terapkanBundelDek(bundel) {
    if (!bundel || bundel.tipeBundel !== 'DEK_UTUH_V1' || !Array.isArray(bundel.daftarKuis)) return false;
    var namaDek = bundel.namaDek || 'Dek Impor';

    /* Hapus duplikat lama di dek yang sama agar terbarui bersih, atau tambahkan */
    bundel.daftarKuis.forEach(function(kuis) {
      kuis.mapel = namaDek;
      if (bundel.terkunci) {
        kuis.mode = 'ujian';
        kuis.terkunci = true;
      }
      daftarPaket.push(kuis);
    });

    /* Terapkan kembali kunci dek jika dek asal dalam kondisi terkunci */
    if (bundel.terkunci) {
      try {
        ['gq_kunci_dek', 'gq_locked_decks', 'gq_dek_terkunci'].forEach(function(k) {
          var raw = localStorage.getItem(k);
          var obj = raw ? JSON.parse(raw) : {};
          if (bundel.metaKunci && bundel.metaKunci[k]) {
            obj[namaDek] = bundel.metaKunci[k];
          } else {
            obj[namaDek] = true;
          }
          localStorage.setItem(k, JSON.stringify(obj));
        });
      } catch (e) {}
    }

    tulisSimpanan('gq_paket_soal', daftarPaket);
    if (typeof tutupModalImpor === 'function') tutupModalImpor();
    renderBeranda();
    alert('✅ Dek "' + namaDek + '" (' + bundel.daftarKuis.length + ' kuis) berhasil diimpor!' + (bundel.terkunci ? '\n🔒 Status: Terkunci (Mode Ujian)' : ''));
    return true;
  }

  /* 3. Hubungkan ke tombol Impor Kode Teks & Impor File */
  var _imporKodeLama = typeof prosesImporDek === 'function' ? prosesImporDek : null;
  prosesImporDek = function() {
    var inp = document.getElementById('input-kode-dek');
    var teks = inp ? inp.value.trim() : '';
    if (teks.indexOf('DEK-') === 0) {
      try {
        var json = decodeURIComponent(escape(atob(teks.slice(4))));
        var data = JSON.parse(json);
        if (terapkanBundelDek(data)) { inp.value = ''; return; }
      } catch (e) {
        alert('❌ Kode Dek tidak valid atau terpotong!');
        return;
      }
    }
    if (_imporKodeLama) _imporKodeLama();
  };

  var _imporFileLama = typeof prosesImporFile === 'function' ? prosesImporFile : null;
  prosesImporFile = function(inputEl) {
    var file = inputEl && inputEl.files && inputEl.files[0];
    if (file) {
      var reader = new FileReader();
      reader.onload = function(ev) {
        try {
          var parsed = JSON.parse(ev.target.result);
          if (terapkanBundelDek(parsed)) { inputEl.value = ''; return; }
        } catch (err) {}
        if (_imporFileLama) _imporFileLama(inputEl);
      };
      reader.readAsText(file);
      return;
    }
    if (_imporFileLama) _imporFileLama(inputEl);
  };
})();
// ===== RAPATKAN IKON EKSPOR DEK & TAMBAH SHARE LANGSUNG KE WHATSAPP (AMAN UNTUK APK) =====
(function() {
  var st = document.createElement('style');
  st.textContent =
    '.btn-ekspor-dek-utuh { flex: 0 0 42px !important; width: 42px !important; max-width: 42px !important; padding: 0 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; }';
  document.head.appendChild(st);

  /* Tambahkan tombol Share Native Android / WhatsApp di modal Ekspor Dek */
  var _eksporLama = eksporSatuDekUtuh;
  eksporSatuDekUtuh = function(namaDek) {
    _eksporLama(namaDek);
    var modal = document.getElementById('gq-modal-ekspor-dek');
    var btnKode = document.getElementById('eks-dek-kode');
    if (!modal || !btnKode || document.getElementById('eks-dek-share')) return;

    var isiDek = daftarPaket.filter(function(p) { return (p.mapel || 'Umum').trim() === namaDek; });
    var dataKunci = {};
    try {
      ['gq_kunci_dek', 'gq_locked_decks', 'gq_dek_terkunci'].forEach(function(k) {
        var raw = localStorage.getItem(k);
        if (raw) { var parsed = JSON.parse(raw); if (parsed && parsed[namaDek]) dataKunci[k] = parsed[namaDek]; }
      });
    } catch (e) {}
    var adaKunci = Object.keys(dataKunci).length > 0 || isiDek.some(function(p) { return p.mode === 'ujian' || p.terkunci === true || !!p.pinKunci; });
    var kodeTeks = 'DEK-' + btoa(unescape(encodeURIComponent(JSON.stringify({
      tipeBundel: 'DEK_UTUH_V1', namaDek: namaDek, terkunci: adaKunci, metaKunci: dataKunci, daftarKuis: isiDek
    }))));

    var btnShare = document.createElement('button');
    btnShare.id = 'eks-dek-share';
    btnShare.type = 'button';
    btnShare.className = 'gq-btn gq-btn-main';
    btnShare.style.cssText = 'margin-bottom:10px;padding:13px;font-size:14.5px;background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;';
    btnShare.innerHTML = '📲 KIRIM LANGSUNG KE WHATSAPP / SHARE';
    btnKode.parentNode.insertBefore(btnShare, btnKode);

    btnShare.onclick = function() {
      var pesan = '📚 *Paket Kuis SD: ' + namaDek + '*\nSalin seluruh kode di bawah ini lalu tempel di menu *Impor* aplikasi Bank Kuis SD:\n\n' + kodeTeks;
      if (navigator.share) {
        navigator.share({ title: 'Paket Kuis: ' + namaDek, text: pesan }).catch(function() {});
      } else {
        window.open('https://whatsapp.com' + encodeURIComponent(pesan), '_blank');
      }
    };
  };
})();
// ===== FIX DETEKSI STATUS KUNCI SAAT EKSPOR DEK UTUH =====
(function() {
  function cekApakahDekTerkunci(namaDek, isiDek) {
    /* 1. Cek langsung pada kartu Dek di layar beranda */
    var kartuCocok = Array.prototype.slice.call(document.querySelectorAll('#deck-list-container .beranda-card')).find(function(card) {
      var t = card.querySelector('.beranda-title');
      return t && t.innerText.replace(/^📁\s*/, '').trim() === namaDek;
    });
    if (kartuCocok && /Terkunci/i.test(kartuCocok.innerText || '')) return true;

    /* 2. Cek seluruh isi localStorage yang mengandung nama dek dan kata kunci/lock/pin */
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        var val = localStorage.getItem(key) || '';
        if (/kunci|lock|pin|ujian/i.test(key) && val.indexOf(namaDek) !== -1) return true;
      }
    } catch (e) {}

    /* 3. Cek properti di dalam masing-masing kuis */
    return isiDek.some(function(p) {
      return p.mode === 'ujian' || p.terkunci === true || !!p.pinKunci || !!p.kunci;
    });
  }

  function ambilSemuaMetaKunci(namaDek) {
    var meta = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (/kunci|lock|pin/i.test(key)) {
          meta[key] = localStorage.getItem(key);
        }
      }
    } catch (e) {}
    return meta;
  }

  eksporSatuDekUtuh = function(namaDek) {
    var isiDek = daftarPaket.filter(function(p) { return (p.mapel || 'Umum').trim() === namaDek; });
    if (isiDek.length === 0) { alert('Dek masih kosong!'); return; }

    var adaKunci = cekApakahDekTerkunci(namaDek, isiDek);
    var metaKunci = ambilSemuaMetaKunci(namaDek);

    var paketBundel = {
      tipeBundel: 'DEK_UTUH_V1',
      namaDek: namaDek,
      terkunci: adaKunci,
      metaKunci: metaKunci,
      daftarKuis: isiDek
    };

    var jsonStr = JSON.stringify(paketBundel);
    var kodeTeks = 'DEK-' + btoa(unescape(encodeURIComponent(jsonStr)));

    var lama = document.getElementById('gq-modal-ekspor-dek');
    if (lama) lama.remove();

    var ov = document.createElement('div');
    ov.id = 'gq-modal-ekspor-dek';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.75);backdrop-filter:blur(5px);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML =
      '<div style="width:100%;max-width:380px;background:#fff;color:#1e1b4b;border-radius:24px;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
        '<div style="font-size:18px;font-weight:900;color:#312e81;margin-bottom:4px;">📤 Ekspor Dek: ' + namaDek + '</div>' +
        '<div style="font-size:12.5px;color:#64748b;margin-bottom:14px;">' +
          'Berisi <b>' + isiDek.length + ' kuis/subdek</b> • Status: ' +
          (adaKunci ? '<b style="color:#dc2626;">🔒 Terkunci (Aman untuk Murid)</b>' : '<b style="color:#16a34a;">🔓 Terbuka</b>') +
        '</div>' +
        '<button type="button" id="eks-dek-file" class="gq-btn gq-btn-main" style="margin-bottom:10px;padding:13px;font-size:14.5px;">💾 UNDUH FILE (.KUIS)</button>' +
        '<button type="button" id="eks-dek-share" class="gq-btn gq-btn-main" style="margin-bottom:10px;padding:13px;font-size:14.5px;background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;">📲 KIRIM LANGSUNG KE WHATSAPP / SHARE</button>' +
        '<button type="button" id="eks-dek-kode" class="gq-btn gq-btn-sec" style="margin-bottom:10px;padding:13px;font-size:14.5px;border:2px solid #c7d2fe;">📋 SALIN KODE TEKS (DEK-...)</button>' +
        '<button type="button" id="eks-dek-tutup" class="btn-mini btn-edit-deck" style="width:100%;padding:11px;">Tutup</button>' +
      '</div>';
    document.body.appendChild(ov);

    document.getElementById('eks-dek-tutup').onclick = function() { ov.remove(); };
    ov.onclick = function(e) { if (e.target === ov) ov.remove(); };

    document.getElementById('eks-dek-file').onclick = function() {
      if (simpanFileHP('DEK_' + namaDek.replace(/[^a-z0-9]/gi, '_') + '.kuis', jsonStr)) { ov.remove(); return; }
      var blob = new Blob([jsonStr], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'DEK_' + namaDek.replace(/[^a-z0-9]/gi, '_') + '.kuis';
      a.click();
      ov.remove();
    };

    document.getElementById('eks-dek-share').onclick = function() {
      var pesan = '📚 *Paket Kuis SD: ' + namaDek + '*\nSalin seluruh kode di bawah ini lalu tempel di menu *Impor* aplikasi Bank Kuis SD:\n\n' + kodeTeks;
      if (navigator.share) {
        navigator.share({ title: 'Paket Kuis: ' + namaDek, text: pesan }).catch(function() {});
      } else {
        window.open('https://whatsapp.com' + encodeURIComponent(pesan), '_blank');
      }
    };

    document.getElementById('eks-dek-kode').onclick = function() {
      if (salinTeksHP(kodeTeks)) { alert('✅ Kode 1 Dek Utuh berhasil disalin! Tempelkan ke WhatsApp untuk dibagikan.'); ov.remove(); return; }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(kodeTeks).then(function() {
          alert('✅ Kode 1 Dek Utuh berhasil disalin!' + (adaKunci ? '\n🔒 Status Terkunci ikut terbawa.' : ''));
          ov.remove();
        });
      }
    };
  };
})();
// ===== FIX TOMBOL SHARE AMAN UNTUK WEBVIEW & SKETCHWARE PRO =====
document.addEventListener('click', function(e) {
  var btn = e.target && e.target.closest('#eks-dek-share');
  if (!btn) return;
  e.stopImmediatePropagation();

  var btnKode = document.getElementById('eks-dek-kode');
  if (btnKode) btnKode.click();

  if (navigator.share) {
    navigator.share({
      title: 'Paket Kuis SD',
      text: '📚 Paket Kuis SD sudah disalin ke papan klip! Silakan tempel (Paste) kodenya di WhatsApp.'
    }).catch(function() {});
  } else {
    alert('✅ Kode Paket Dek (DEK-...) sudah otomatis tersalin!\n\nSekarang silakan buka aplikasi WhatsApp dan tekan Tempel (Paste) di kolom chat.');
  }
}, true);
// ===== PISAHKAN BILAH BAWAH DENGAN EFEK DARK GLASS & JARAK SCROLL LEGA =====
(function() {
  var st = document.createElement('style');
  st.textContent =
    '#gq-home { padding-bottom: 125px !important; }' +
    '#gq-bottom-nav {' +
      'background: rgba(30, 27, 75, 0.94) !important;' +
      'border: 1.5px solid rgba(255, 255, 255, 0.25) !important;' +
      'box-shadow: 0 14px 34px rgba(0, 0, 0, 0.55) !important;' +
    '}' +
    '#gq-bottom-nav .gq-bnav-sec {' +
      'background: rgba(255, 255, 255, 0.14) !important;' +
      'color: #fff !important;' +
    '}';
  document.head.appendChild(st);
})();
// ===== HALAMAN RAPOR & STATISTIK LENGKAP (BAGIAN 1: PEREKAM DATA) =====
(function() {
  function rekamStatistikLengkap() {
    var res = document.getElementById('gq-result');
    if (!res || !res.classList.contains('gq-active') || res.dataset.statFullSaved) return;
    res.dataset.statFullSaved = '1';

    var judul = (typeof CONFIG !== 'undefined' && CONFIG.judul) ? CONFIG.judul : 'Kuis Belajar';
    var mapel = (typeof CONFIG !== 'undefined' && CONFIG.mapel) ? CONFIG.mapel : 'Umum';
    if (typeof _G4 !== 'undefined' && _G4.paket) {
      judul = _G4.paket.judul || judul;
      mapel = _G4.paket.mapel || mapel;
    }

    var b = parseInt((document.getElementById('gq-res-correct') || {}).innerText, 10) || 0;
    var w = parseInt((document.getElementById('gq-res-wrong') || {}).innerText, 10) || 0;
    var u = parseInt((document.getElementById('gq-res-un') || {}).innerText, 10) || 0;
    var skor = parseInt((document.getElementById('gq-res-score') || {}).innerText, 10) || 0;
    var totSoal = Math.max(1, b + w + u);
    var nilai100 = Math.round((b / totSoal) * 100);

    var waktuDtk = 0;
    res.querySelectorAll('.gq-tile').forEach(function(tile) {
      var k = (tile.querySelector('.gq-tile-k') || {}).innerText || '';
      var v = (tile.querySelector('.gq-tile-v') || {}).innerText || '';
      if (/Total waktu/i.test(k)) waktuDtk = parseFloat(v) || 0;
    });
    if (waktuDtk <= 0) {
      var avg = parseFloat((document.getElementById('gq-res-avg') || {}).innerText) || 2;
      waktuDtk = Math.round(avg * (b + w));
    }

    var nama = ((document.getElementById('gq-name') || {}).value || '').trim();
    var kelas = ((document.getElementById('gq-kelas') || {}).value || '').trim();

    var db = bacaSimpanan('gq_rapor_lengkap_v2', {
      siswa: '', kelas: '', totalWaktu: 0, totalBenar: 0, totalSoal: 0, totalSesi: 0, kuis: {}
    });
    if (nama) db.siswa = nama;
    if (kelas) db.kelas = kelas;
    db.totalWaktu += Math.round(waktuDtk);
    db.totalBenar += b;
    db.totalSoal += totSoal;
    db.totalSesi += 1;

    if (!db.kuis[judul]) {
      db.kuis[judul] = { mapel: mapel, nilaiBest: 0, nilaiLast: 0, skorBest: 0, main: 0, waktuTotal: 0, tgl: '' };
    }
    var it = db.kuis[judul];
    it.mapel = mapel;
    it.main += 1;
    it.nilaiLast = nilai100;
    it.waktuTotal += Math.round(waktuDtk);
    if (nilai100 > it.nilaiBest) it.nilaiBest = nilai100;
    if (skor > it.skorBest) it.skorBest = skor;
    var d = new Date();
    it.tgl = d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();

    tulisSimpanan('gq_rapor_lengkap_v2', db);
  }

  setInterval(rekamStatistikLengkap, 450);

  ['gq-btn-start', 'gq-btn-again', 'gq-btn-again2'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', function() {
      var res = document.getElementById('gq-result');
      if (res) delete res.dataset.statFullSaved;
    }, true);
  });
})();
// ===== HALAMAN RAPOR & STATISTIK LENGKAP (BAGIAN 2A: LAYAR PENUH) =====
(function() {
  /* Hapus modal rapor lama jika sempat muncul & alihkan tombol Rapor ke layar penuh */
  var btnRap = document.getElementById('gq-btn-rapor-top');
  if (btnRap) {
    btnRap.onclick = function(e) {
      if (e) e.stopPropagation();
      bukaHalamanRaporLengkap();
    };
  }

  function formatDurasi(detik) {
    if (!detik || detik <= 0) return '0 dtk';
    if (detik < 60) return detik + ' dtk';
    var mnt = Math.floor(detik / 60);
    var sisa = detik % 60;
    return mnt + ' mnt ' + (sisa > 0 ? sisa + ' dtk' : '');
  }

  function predikat(n) {
    if (n >= 90) return { h: 'A', k: 'Sangat Baik', bg: '#dcfce7', c: '#166534' };
    if (n >= 80) return { h: 'B', k: 'Baik', bg: '#dbeafe', c: '#1e40af' };
    if (n >= 70) return { h: 'C', k: 'Cukup (KKM)', bg: '#fef3c7', c: '#92400e' };
    return { h: 'D', k: 'Perlu Latihan', bg: '#fee2e2', c: '#991b1b' };
  }

  window.bukaHalamanRaporLengkap = function() {
    var app = document.getElementById('gq-app');
    if (!app) return;

    var sec = document.getElementById('gq-rapor-screen');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'gq-rapor-screen';
      sec.className = 'gq-screen';
      app.appendChild(sec);
    }

    var db = bacaSimpanan('gq_rapor_lengkap_v2', {
      siswa: '', kelas: '', totalWaktu: 0, totalBenar: 0, totalSoal: 0, totalSesi: 0, kuis: {}
    });
    var raporLama = bacaSimpanan('gq_rapor_mapel', { siswa: '', kelas: '', data: {} });
    var statsLama = bacaStatistik();

    var nama = db.siswa || raporLama.siswa || 'Peserta Didik';
    var kelas = db.kelas || raporLama.kelas || '';

    /* Gabungkan riwayat agar data sebelum pembaruan tetap terbaca */
    var daftarSemua = (typeof daftarPaket !== 'undefined' ? daftarPaket : []);
    var perMapel = {};
    var sumNilaiSemua = 0, jmlKuisDikerjakan = 0, totalSkorGlobal = 0;

    daftarSemua.forEach(function(p) {
      var m = (p.mapel || 'Umum').trim();
      if (!perMapel[m]) perMapel[m] = { items: [], totalPaket: 0, selesai: 0, sumNilai: 0 };
      perMapel[m].totalPaket++;

      var kNow = db.kuis[p.judul];
      var kOld = raporLama.data[p.judul];
      var sOld = statsLama[p.judul];

      var main = kNow ? kNow.main : (kOld ? kOld.main : (sOld ? sOld.main : 0));
      var nilaiBest = kNow ? kNow.nilaiBest : (kOld ? kOld.nilaiBest : (main > 0 ? 75 : 0));
      var nilaiLast = kNow ? kNow.nilaiLast : (kOld ? kOld.nilaiTerakhir : nilaiBest);
      var skorBest = kNow ? kNow.skorBest : (kOld ? kOld.skorBest : (sOld ? sOld.best : 0));
      var waktu = kNow ? kNow.waktuTotal : 0;
      var tgl = (kNow && kNow.tgl) ? kNow.tgl : ((kOld && kOld.tgl) ? kOld.tgl : '-');

      if (main > 0) {
        perMapel[m].selesai++;
        perMapel[m].sumNilai += nilaiBest;
        sumNilaiSemua += nilaiBest;
        jmlKuisDikerjakan++;
        totalSkorGlobal += skorBest;
      }

      perMapel[m].items.push({
        judul: p.judul, main: main, nilaiBest: nilaiBest, nilaiLast: nilaiLast,
        skorBest: skorBest, waktu: waktu, tgl: tgl
      });
    });

    var rataGlobal = jmlKuisDikerjakan > 0 ? Math.round(sumNilaiSemua / jmlKuisDikerjakan) : 0;
    var akurasiGlobal = db.totalSoal > 0 ? Math.round((db.totalBenar / db.totalSoal) * 100) : rataGlobal;
    var prGlobal = predikat(rataGlobal);

    sec.innerHTML =
      '<button type="button" class="top-nav-home" onclick="bukaBeranda()">← Kembali ke Beranda</button>' +
      '<div class="gq-hero" style="padding-top:4px;">' +
        '<div class="gq-logo">📊</div>' +
        '<h1 class="gq-h1">Rapor & Statistik Belajar</h1>' +
        '<div class="gq-sub">🧑‍🎓 <b>' + nama + '</b>' + (kelas ? ' • Kelas ' + kelas : '') + '</div>' +
      '</div>' +

      /* 4 Kartu Ringkasan Global */
      '<div class="gq-grid" style="margin-bottom:12px;">' +
        '<div class="gq-tile gq-t-blue"><span class="gq-tile-v">' + rataGlobal + ' (' + prGlobal.h + ')</span><span class="gq-tile-k">Rata-rata Nilai</span></div>' +
        '<div class="gq-tile gq-t-green"><span class="gq-tile-v">' + akurasiGlobal + '%</span><span class="gq-tile-k">Akurasi Jawaban</span></div>' +
        '<div class="gq-tile gq-t-teal"><span class="gq-tile-v">' + formatDurasi(db.totalWaktu) + '</span><span class="gq-tile-k">Total Waktu Belajar</span></div>' +
        '<div class="gq-tile gq-t-purple"><span class="gq-tile-v">' + totalSkorGlobal + '</span><span class="gq-tile-k">Akumulasi Rekor</span></div>' +
      '</div>' +
      '<div id="rapor-body-detail"></div>';

    tampilkanLayar('gq-rapor-screen');
    window.scrollTo(0, 0);
    _isiDetailRaporAnki(perMapel, nama, kelas, rataGlobal, akurasiGlobal, formatDurasi(db.totalWaktu), predikat);
  };
})();
// ===== HALAMAN RAPOR & STATISTIK LENGKAP (BAGIAN 2B: DETAIL ANKI & GURU) =====
function _isiDetailRaporAnki(perMapel, nama, kelas, rataGlobal, akurasiGlobal, waktuGlobalStr, predikatFn) {
  var wadah = document.getElementById('rapor-body-detail');
  if (!wadah) return;

  var daftarMapel = Object.keys(perMapel);
  var sekarang = Date.now();
  var tigaHariMs = 3 * 24 * 60 * 60 * 1000;

  var teksWa =
    '📘 *LAPORAN RAPOR & STATISTIK BELAJAR*\n' +
    'Nama: ' + nama + (kelas ? ' (Kelas ' + kelas + ')' : '') + '\n' +
    'Rata-rata Nilai: ' + rataGlobal + ' | Akurasi: ' + akurasiGlobal + '%\n' +
    'Total Waktu Belajar: ' + waktuGlobalStr + '\n';

  var html = '';

  if (daftarMapel.length === 0) {
    html += '<div class="gq-panel" style="text-align:center;color:#64748b;">Belum ada paket soal di aplikasi.</div>';
  } else {
    daftarMapel.forEach(function(m) {
      var grp = perMapel[m];
      var penguasaanPct = grp.totalPaket > 0 ? Math.round(grp.sumNilai / grp.totalPaket) : 0;
      var rataMapel = grp.selesai > 0 ? Math.round(grp.sumNilai / grp.selesai) : 0;
      var pr = predikatFn(rataMapel);
      var warnaBar = penguasaanPct >= 90 ? '#22c55e' : (penguasaanPct >= 70 ? '#f59e0b' : '#f43f5e');

      teksWa += '\n📚 *' + m + '* — Penguasaan: ' + penguasaanPct + '% (Rata-rata: ' + rataMapel + ' / ' + pr.h + ')\n';

      html +=
        '<div class="gq-panel" style="color:#1e1b4b;padding:15px;margin-bottom:12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">' +
            '<div>' +
              '<div style="font-size:16px;font-weight:900;color:#312e81;">📚 ' + m + '</div>' +
              '<div style="font-size:12px;color:#64748b;">Selesai: <b>' + grp.selesai + '/' + grp.totalPaket + ' materi</b></div>' +
            '</div>' +
            '<span style="background:' + (grp.selesai > 0 ? pr.bg : '#f1f5f9') + ';color:' + (grp.selesai > 0 ? pr.c : '#475569') + ';font-weight:900;font-size:12px;padding:4px 10px;border-radius:999px;">' +
              (grp.selesai > 0 ? ('Nilai ' + rataMapel + ' (' + pr.h + ')') : 'Belum Mulai') +
            '</span>' +
          '</div>' +

          /* Bilah Penguasaan Ala Anki */
          '<div style="background:#f8fafc;padding:9px 10px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:10px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;color:#475569;margin-bottom:5px;">' +
              '<span>Tingkat Penguasaan Dek</span><span style="color:#1e1b4b;">' + penguasaanPct + '%</span>' +
            '</div>' +
            '<div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;">' +
              '<div style="height:100%;width:' + penguasaanPct + '%;background:' + warnaBar + ';border-radius:999px;"></div>' +
            '</div>' +
          '</div>';

      /* Daftar Rincian Tiap Kuis / Subdek di Dalam Mapel */
      grp.items.forEach(function(it) {
        var badge = '';
        if (it.main === 0) {
          badge = '<span style="background:#f1f5f9;color:#64748b;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;">🆕 Belum</span>';
        } else {
          var lewat3Hari = false;
          if (it.tgl && it.tgl !== '-') {
            var b = it.tgl.split('/');
            if (b.length === 3) {
              var tMs = new Date(b, b - 1, b).getTime();
              if (!isNaN(tMs) && (sekarang - tMs) > tigaHariMs) lewat3Hari = true;
            }
          }
          if (it.nilaiBest < 70) {
            badge = '<span style="background:#fee2e2;color:#b91c1c;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;">⏰ Ulang (<70)</span>';
          } else if (lewat3Hari) {
            badge = '<span style="background:#fef3c7;color:#92400e;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;">⏰ Review</span>';
          } else {
            badge = '<span style="background:#dcfce7;color:#166534;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;">✅ Mantap</span>';
          }
          teksWa += '• ' + it.judul + ': Nilai ' + it.nilaiBest + ' (' + it.main + 'x, Tgl ' + it.tgl + ')\n';
        }

        html +=
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;">' +
            '<div style="padding-right:8px;">' +
              '<div style="font-size:13.5px;font-weight:800;color:#1e1b4b;">' + it.judul + '</div>' +
              '<div style="font-size:11px;color:#64748b;margin-top:2px;">' +
                (it.main > 0 ? (it.main + 'x latihan • Tgl: ' + it.tgl + ' • 🏆 ' + it.skorBest) : 'Belum pernah dikerjakan') +
              '</div>' +
            '</div>' +
            '<div style="text-align:right;flex-shrink:0;">' +
              (it.main > 0 ? '<div style="font-size:16px;font-weight:900;color:' + (it.nilaiBest >= 70 ? '#16a34a' : '#dc2626') + ';">' + it.nilaiBest + '</div>' : '') +
              badge +
            '</div>' +
          '</div>';
      });

      html += '</div>';
    });
  }

  html +=
    '<button type="button" id="btn-rapor-salin-wa" class="gq-btn gq-btn-main" style="margin-bottom:10px;">📋 SALIN REKAP RAPOR UNTUK GURU / WA</button>' +
    '<button type="button" id="btn-rapor-reset-all" class="gq-btn gq-btn-sec" style="background:#fee2e2;color:#b91c1c;margin-bottom:14px;">🗑️ RESET SEMUA STATISTIK BELAJAR</button>';

  wadah.innerHTML = html;

  var btnSalin = document.getElementById('btn-rapor-salin-wa');
  if (btnSalin) {
    btnSalin.onclick = function() {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(teksWa).then(function() {
          alert('✅ Rekap Rapor & Statistik berhasil disalin! Siap ditempel ke WhatsApp.');
        });
      }
    };
  }

  var btnReset = document.getElementById('btn-rapor-reset-all');
  if (btnReset) {
    btnReset.onclick = function() {
      var sn1 = bacaSimpanan('gq_rapor_lengkap_v2', null), sn2 = bacaSimpanan('gq_rapor_mapel', null), sn3 = bacaSimpanan('gq_statistik_siswa', {});
      gqHapusAman({
        judul: 'Reset Semua Rapor?', pesan: 'Seluruh riwayat nilai, waktu belajar, dan statistik siswa akan dihapus.', sukses: 'Rapor direset.',
        aksi: function () {
          tulisSimpanan('gq_rapor_lengkap_v2', { siswa: '', kelas: '', totalWaktu: 0, totalBenar: 0, totalSoal: 0, totalSesi: 0, kuis: {} });
          tulisSimpanan('gq_rapor_mapel', { siswa: '', kelas: '', data: {} });
          tulisSimpanan('gq_statistik_siswa', {});
          bukaHalamanRaporLengkap();
          renderBeranda();
        },
        pulihkan: function () {
          if (sn1) tulisSimpanan('gq_rapor_lengkap_v2', sn1);
          if (sn2) tulisSimpanan('gq_rapor_mapel', sn2);
          tulisSimpanan('gq_statistik_siswa', sn3);
          bukaHalamanRaporLengkap();
          renderBeranda();
        }
      });
    };
  }
}
// ===== FIX PENCATAT TOTAL WAKTU BELAJAR REAL-TIME =====
(function() {
  var waktuMulaiSesi = 0;

  /* Catat waktu tepat saat layar permainan (#gq-play) dimulai */
  setInterval(function() {
    var play = document.getElementById('gq-play');
    var res = document.getElementById('gq-result');
    if (play && play.classList.contains('gq-active')) {
      if (waktuMulaiSesi === 0) waktuMulaiSesi = Date.now();
    } else if (res && res.classList.contains('gq-active')) {
      if (waktuMulaiSesi > 0 && !res.dataset.waktuFixed) {
        res.dataset.waktuFixed = '1';
        var durasiReal = Math.max(1, Math.round((Date.now() - waktuMulaiSesi) / 1000));
        waktuMulaiSesi = 0;

        setTimeout(function() {
          var db = bacaSimpanan('gq_rapor_lengkap_v2', {
            siswa: '', kelas: '', totalWaktu: 0, totalBenar: 0, totalSoal: 0, totalSesi: 0, kuis: {}
          });
          db.totalWaktu = (db.totalWaktu || 0) + durasiReal;

          var judul = (typeof _G4 !== 'undefined' && _G4.paket && _G4.paket.judul)
            ? _G4.paket.judul
            : ((typeof CONFIG !== 'undefined' && CONFIG.judul) ? CONFIG.judul : '');
          if (judul && db.kuis[judul]) {
            db.kuis[judul].waktuTotal = (db.kuis[judul].waktuTotal || 0) + durasiReal;
          }
          tulisSimpanan('gq_rapor_lengkap_v2', db);
        }, 800);
      }
    } else {
      waktuMulaiSesi = 0;
      if (res) delete res.dataset.waktuFixed;
    }
  }, 300);
})();
// === OVERRIDE PEMISAH AI TERPISAH (PG, PGK, BS) ===
setInterval(function() {
  if (!document.getElementById('gq-editor') || !document.getElementById('gq-editor').classList.contains('gq-active')) return;
  var lama = document.getElementById('panel-ai-parser');
  if (lama) lama.remove();

  [
    { idArea: 'ed-bank', tipe: 'pg' },
    { idArea: 'ed-kompleks',  tipe: 'pgk' },
    { idArea: 'ed-bs',   tipe: 'bs' }
  ].forEach(function(item) {
    var area = document.getElementById(item.idArea);
    if (!area || document.getElementById('bar-ai-' + item.tipe)) return;
    var bar = document.createElement('div');
    bar.id = 'bar-ai-' + item.tipe;
    bar.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;margin-top:4px;';
    bar.innerHTML =
      '<button type="button" onclick="salinPromptPerTipe(\'' + item.tipe + '\')" style="flex:1;background:#e0e7ff;color:#312e81;border:1.5px solid #c7d2fe;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button>' +
      '<button type="button" onclick="bukaHalamanPemisahSoal(\'' + item.tipe + '\')" style="flex:1.2;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;border:none;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">🪄 Pisahkan & Pilih Soal</button>';
    area.parentNode.insertBefore(bar, area);
  });
}, 400);
// === HALAMAN KHUSUS EDITOR MATERI + DETEKSI TOMBOL AI PG KOMPLEKS ===
function bukaHalamanEditorMateri() {
  var lama = document.getElementById('gq-page-editor-materi');
  if (lama) lama.remove();

  var page = document.createElement('div');
  page.id = 'gq-page-editor-materi';
  page.style.cssText = 'position:fixed;inset:0;background:#f8fafc;z-index:99997;display:flex;flex-direction:column;overflow:hidden;';
  page.innerHTML =
    '<div style="padding:14px 16px;background:linear-gradient(135deg,#312e81,#4338ca);color:#fff;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 12px rgba(0,0,0,0.15);">' +
      '<div>' +
        '<div style="font-size:11px;opacity:0.85;font-weight:700;">📖 EDITOR MATERI PELAJARAN</div>' +
        '<div style="font-size:15px;font-weight:900;">Susun Bab & Sub-Materi</div>' +
      '</div>' +
      '<button type="button" onclick="tutupHalamanEditorMateri()" style="background:#10b981;color:#fff;border:none;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:800;cursor:pointer;">✅ Selesai</button>' +
    '</div>' +
    '<div style="padding:14px;overflow-y:auto;flex:1;">' +
      '<div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:16px;padding:12px;margin-bottom:12px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">' +
          '<span style="font-size:12px;font-weight:800;color:#1e1b4b;">Tempel Materi dari AI (A. / 1. / a)):</span>' +
          '<button type="button" onclick="salinPromptMateriAI()" style="background:#4338ca;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button>' +
        '</div>' +
        '<textarea id="ed-materi-raw" class="ed-input" rows="4" placeholder="Tempel teks materi dari AI di sini..."></textarea>' +
        '<div style="display:flex;gap:8px;margin-top:8px;">' +
          '<button type="button" onclick="prosesPemisahMateriOtomatis()" style="flex:1;background:#10b981;color:#fff;border:none;border-radius:10px;padding:10px;font-size:12px;font-weight:800;cursor:pointer;">⚡ Pisahkan Otomatis</button>' +
          '<button type="button" onclick="tambahBabMateriManual()" style="background:#e0e7ff;color:#312e81;border:none;border-radius:10px;padding:10px 12px;font-size:12px;font-weight:800;cursor:pointer;">+ Bab Manual</button>' +
        '</div>' +
      '</div>' +
      '<div id="ed-materi-list"></div>' +
    '</div>';

  document.body.appendChild(page);
  renderEditorMateri();
}

function tutupHalamanEditorMateri() {
  var p = document.getElementById('gq-page-editor-materi');
  if (p) p.remove();
  var info = document.getElementById('info-jumlah-bab-materi');
  if (info) {
    var jml = (sementaraMateri || []).length;
    info.innerText = jml > 0 ? ('Tersimpan ' + jml + ' bab materi utama') : 'Klik tombol untuk kelola bab & sub-materi';
  }
}

setInterval(function() {
  var ed = document.getElementById('gq-editor');
  if (!ed || !ed.classList.contains('gq-active')) return;
  if (document.getElementById('bar-ai-pgk')) return;

  var semuaTextarea = ed.querySelectorAll('textarea');
  for (var i = 0; i < semuaTextarea.length; i++) {
    var ta = semuaTextarea[i];
    if ((ta.placeholder || '').indexOf('PG Kompleks') !== -1) {
      if (!ta.id) ta.id = 'ed-kompleks';
      var bar = document.createElement('div');
      bar.id = 'bar-ai-pgk';
      bar.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;margin-top:4px;';
      bar.innerHTML =
        '<button type="button" onclick="salinPromptPerTipe(\'pgk\')" style="flex:1;background:#e0e7ff;color:#312e81;border:1.5px solid #c7d2fe;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">📋 Salin Prompt AI</button>' +
        '<button type="button" onclick="bukaHalamanPemisahSoal(\'pgk\')" style="flex:1.2;background:linear-gradient(135deg,#4f46e5,#6366f1);color:#fff;border:none;border-radius:10px;padding:8px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">🪄 Pisahkan & Pilih Soal</button>';
      ta.parentNode.insertBefore(bar, ta);
      break;
    }
  }
}, 400);
// === RIWAYAT SKOR IDENTITAS & TAMPILAN NILAI ASLI ===
function bukaModalRiwayatKuis(idx) {
  var p = daftarPaket[idx];
  if (!p) return;
  var lama = document.getElementById('gq-modal-riwayat');
  if (lama) lama.remove();

  var judulKuis = p.judul || 'Kuis';
  var keyHist = 'gq_' + judulKuis.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_hist';
    var uid = dapatkanIdUnikKuis(idx);
  var keyHist = 'gq_hist_uid_' + uid;
  var listHist = [];
  try { listHist = JSON.parse(localStorage.getItem(keyHist) || '[]'); } catch (e) {}

  var urut = listHist.slice().sort(function(a, b) {
    var naA = (a.na !== undefined) ? a.na : (a.acc || 0);
    var naB = (b.na !== undefined) ? b.na : (b.acc || 0);
    if (naB !== naA) return naB - naA;
    return (b.s || 0) - (a.s || 0);
  });

  var barisHtml = '';
  if (urut.length === 0) {
    barisHtml = '<div style="text-align:center;padding:28px 14px;color:#64748b;font-size:13.5px;">📭 Belum ada riwayat skor siswa untuk kuis ini.</div>';
  } else {
    urut.forEach(function(item, no) {
      var medali = no === 0 ? '🥇' : (no === 1 ? '🥈' : (no === 2 ? '🥉' : '#' + (no + 1)));
      var nilaiMurni = (item.na !== undefined) ? item.na : (item.acc || 0);
      var klsTag = item.kls ? ' <span style="background:#e0e7ff;color:#3730a3;padding:2px 6px;border-radius:6px;font-size:10px;">' + item.kls + '</span>' : '';
      barisHtml +=
        '<div style="display:flex;align-items:center;justify-content:space-between;background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;margin-bottom:8px;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<div style="font-size:18px;font-weight:900;min-width:28px;text-align:center;">' + medali + '</div>' +
            '<div>' +
              '<div style="font-size:13.5px;font-weight:800;color:#1e293b;">' + (item.n || 'Siswa') + klsTag + '</div>' +
              '<div style="font-size:10.5px;color:#64748b;">Benar: ' + (item.c || 0) + ' • ' + (item.d || '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:right;">' +
            '<div style="font-size:15px;font-weight:900;color:#059669;">Nilai: ' + nilaiMurni + '</div>' +
            '<div style="font-size:11px;font-weight:700;color:#d97706;">Skor: ' + (item.s || 0) + '</div>' +
          '</div>' +
        '</div>';
    });
  }

  var terkunci = (typeof isModeKunciAktif === 'function' && isModeKunciAktif()) || (localStorage.getItem('gq_kunci_aktif') === '1');
  var tombolReset = terkunci ? '' : '<button type="button" onclick="hapusRiwayatKuisIni(\'' + keyHist + '\',' + idx + ')" style="background:#fee2e2;color:#b91c1c;border:none;border-radius:10px;padding:10px;font-size:12px;font-weight:800;cursor:pointer;flex:0.45;">🗑️ Reset</button>';

  var ov = document.createElement('div');
  ov.id = 'gq-modal-riwayat';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.78);backdrop-filter:blur(4px);z-index:99998;display:flex;align-items:center;justify-content:center;padding:14px;';
  ov.innerHTML =
    '<div style="width:100%;max-width:440px;max-height:85vh;background:#f8fafc;border-radius:24px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
      '<div style="padding:16px 18px;background:linear-gradient(135deg,#b45309,#d97706);color:#fff;display:flex;align-items:center;justify-content:space-between;">' +
        '<div>' +
          '<div style="font-size:11px;opacity:0.9;font-weight:700;">🏆 PAPAN PERINGKAT & NILAI</div>' +
          '<div style="font-size:16px;font-weight:900;">' + judulKuis + '</div>' +
        '</div>' +
        '<button type="button" onclick="document.getElementById(\'gq-modal-riwayat\').remove()" style="background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:999px;width:34px;height:34px;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      '</div>' +
      '<div style="padding:14px;overflow-y:auto;flex:1;">' + barisHtml + '</div>' +
      '<div style="padding:12px 16px;background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:8px;">' +
        tombolReset +
        '<button type="button" class="gq-btn gq-btn-main" style="margin:0;flex:1;" onclick="document.getElementById(\'gq-modal-riwayat\').remove()">TUTUP</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(ov);
}

function hapusRiwayatKuisIni(keyHist, idx) {
  var snap = null; try { snap = localStorage.getItem(keyHist); } catch (e) {}
  gqHapusAman({
    judul: 'Hapus Riwayat Nilai?', pesan: 'Semua riwayat nilai siswa pada kuis ini akan dihapus.', sukses: 'Riwayat dihapus.',
    aksi: function () { try { localStorage.removeItem(keyHist); } catch (e) {} bukaModalRiwayatKuis(idx); },
    pulihkan: function () { try { if (snap !== null) localStorage.setItem(keyHist, snap); } catch (e) {} bukaModalRiwayatKuis(idx); }
  });
}
// === HUBUNGKAN MATERI LAYAR IDENTITAS DENGAN KUIS YANG DIPILIH ===
var _pilihDanMainAsli = typeof pilihDanMain === 'function' ? pilihDanMain : null;
pilihDanMain = function(idx) {
  window._idxKuisDipilih = idx;
  if (_pilihDanMainAsli) _pilihDanMainAsli(idx);
};

var btnMatIdentitas = document.getElementById('btn-materi-identitas');
if (btnMatIdentitas) {
  btnMatIdentitas.onclick = function() {
    var idxBenar = (window._idxKuisDipilih !== undefined) ? window._idxKuisDipilih : 0;
    bukaModalMateri(idxBenar);
  };
}
// === RIWAYAT SKOR UNIK PER KUIS (TUNGGAL, NAMA AKURAT & BOBOT NILAI ASLI) ===
function dapatkanIdUnikKuis(idx) {
  var p = daftarPaket[idx];
  if (!p) return 'kuis_0';
  if (!p.uid) {
    p.uid = 'k_' + (p.judul || 'kuis').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) + '_' + idx;
    if (typeof tulisSimpanan === 'function') tulisSimpanan('gq_paket_soal', daftarPaket);
  }
  return p.uid;
}

// Tangkap Nama & Kelas dari semua kotak input di layar identitas (#gq-start)
document.addEventListener('input', function(e) {
  if (!e.target) return;
  var layarStart = document.getElementById('gq-start');
  if (e.target.id === 'gq-kelas') {
    window._kelasSiswaAktif = e.target.value.trim();
  } else if (layarStart && layarStart.contains(e.target) && e.target.tagName === 'INPUT' && e.target.type === 'text') {
    window._namaSiswaAktif = e.target.value.trim();
  }
});

// Pantau layar hasil (gq-result) dengan kunci jeda 5 detik agar mustahil tercatat 2x
var _sudahCatatSesiIni = false;
var _waktuTerakhirCatat = 0;

setInterval(function() {
  var layarHasil = document.getElementById('gq-result');
    if (!layarHasil || !layarHasil.classList.contains('gq-active')) {
    var layarMain = document.getElementById('gq-play');
    var layarStart = document.getElementById('gq-start');
    if ((layarMain && layarMain.classList.contains('gq-active')) || (layarStart && layarStart.classList.contains('gq-active'))) {
      _sudahCatatSesiIni = false;
    }
    return;
  }
  if (_sudahCatatSesiIni) return;


  _sudahCatatSesiIni = true;
  _waktuTerakhirCatat = Date.now();

  setTimeout(function() {
    try {
      var idxMain = (window._idxKuisDipilih !== undefined) ? window._idxKuisDipilih : 0;
      var uid = dapatkanIdUnikKuis(idxMain);
      var keyUnik = 'gq_hist_uid_' + uid;
      var lama = JSON.parse(localStorage.getItem(keyUnik) || '[]');

      // Cari nama siswa dari ketikan, input pertama di #gq-start, atau penyimpanan nama terakhir
      var namaSiswa = window._namaSiswaAktif || '';
      if (!namaSiswa) {
        var inpNama = document.querySelector('#gq-start input[type="text"]');
        if (inpNama && inpNama.id !== 'gq-kelas') namaSiswa = inpNama.value.trim();
      }
      if (!namaSiswa) {
        namaSiswa = (localStorage.getItem('gq_last_name') || localStorage.getItem('gq_player_name') || '').trim();
      }
      if (!namaSiswa) namaSiswa = 'Siswa';

      var klsSiswa = window._kelasSiswaAktif || ((document.getElementById('gq-kelas') || {}).value || '').trim();

      // Baca angka langsung dari elemen kotak layar hasil
      var teksHasil = (layarHasil.innerText || '').replace(/\r/g, '');
      var barisList = teksHasil.split('\n').map(function(s) { return s.trim(); }).filter(Boolean);

      var skorGame = 0, jmlBenar = 0, nilaiAsli = 0;
      for (var i = 0; i < barisList.length; i++) {
        var b = barisList[i];
        if (/^Skor terbaik/i.test(b) && i > 0 && /^\d+$/.test(barisList[i - 1])) {
          skorGame = parseInt(barisList[i - 1], 10);
        }
        if (/^Benar$/i.test(b) && i > 0 && /^\d+$/.test(barisList[i - 1])) {
          jmlBenar = parseInt(barisList[i - 1], 10);
        }
        if (/^Akurasi$/i.test(b) && i > 0 && /^(\d+)%$/.test(barisList[i - 1])) {
          nilaiAsli = parseInt(barisList[i - 1], 10);
        }
      }

      // Hitung bobot nilai asli (PG=1, B/S=2, PGK/Menjodohkan/Susun/Urut=3) jika data soal tersedia
      if (typeof G !== 'undefined' && Array.isArray(G.list) && G.list.length > 0) {
        var poinMaks = 0, poinSiswa = 0;
        G.list.forEach(function(item) {
          var jenis = (item.tipe || item.jenis || 'pg').toLowerCase();
          var bobot = (jenis === 'bs') ? 2 : ((jenis === 'pgk' || jenis === 'game' || jenis === 'jodoh' || jenis === 'menjodohkan' || jenis === 'susun' || jenis === 'urut') ? 3 : 1);
          poinMaks += bobot;
          var jwb = (G.res && item.u !== undefined) ? G.res[item.u] : null;
          if (jwb === 'C' || jwb === true || jwb === 1 || item._benar === true) {
            poinSiswa += bobot;
          }
        });
        if (poinMaks > 0 && poinSiswa > 0) {
          nilaiAsli = Math.round((poinSiswa / poinMaks) * 100);
        }
      }

      // Tampilkan kotak hijau Nilai Murni Ujian (Skala 0-100) di layar hasil
      var boxNilaiLama = document.getElementById('gq-box-nilai-asli');
      if (boxNilaiLama) boxNilaiLama.remove();
      var kotakSkorUtama = layarHasil.querySelector('.gq-panel, div');
      if (kotakSkorUtama) {
        var badgeNilai = document.createElement('div');
        badgeNilai.id = 'gq-box-nilai-asli';
        badgeNilai.style.cssText = 'background:linear-gradient(135deg,#059669,#10b981);color:#fff;border-radius:16px;padding:12px 16px;margin:10px 0;text-align:center;box-shadow:0 6px 16px rgba(16,185,129,0.25);';
        badgeNilai.innerHTML =
          '<div style="font-size:11px;font-weight:800;letter-spacing:0.5px;opacity:0.9;">📝 NILAI MURNI UJIAN (SKALA 0–100)</div>' +
          '<div style="font-size:28px;font-weight:900;line-height:1.2;">' + nilaiAsli + '</div>';
        kotakSkorUtama.parentNode.insertBefore(badgeNilai, kotakSkorUtama.nextSibling);
      }

      lama.push({
        d: new Date().toLocaleDateString('id-ID'),
        n: namaSiswa,
        kls: klsSiswa,
        s: skorGame,
        na: nilaiAsli,
        c: jmlBenar
      });
      localStorage.setItem(keyUnik, JSON.stringify(lama.slice(-50)));
    } catch (e) {}
  }, 350);
}, 500);
// ===== TAB BAR BERSIH TOTAL + TOMBOL SIMPAN ERGONOMIS DI EDITOR =====
(function() {
  var st = document.createElement('style');
  st.textContent = 
    /* Beri ruang bawah pada Beranda dan Editor agar tidak ada yang tertutup */
    '#gq-home, #gq-editor { padding-bottom: 95px !important; } ' +

    /* Sembunyikan HANYA bar lama Menu Utama | Buka Materi */
    '#gq-thumb-nav { display: none !important; } ' +

    /* Sembunyikan tab bar jika BUKAN di layar Beranda (#gq-home) atau saat keyboard muncul */
    'body:not(:has(#gq-home.gq-active)) .gq-dock-asli, ' +
    'body:has(input:not([type=file]):focus) .gq-dock-asli, ' +
    'body:has(textarea:focus) .gq-dock-asli { ' +
    '  transform: translateY(150%) !important; ' +
    '  pointer-events: none !important; ' +
    '  opacity: 0 !important; ' +
    '} ' +

    /* Jadikan tombol SIMPAN PAKET SOAL melayang ergonomis di bawah saat di Editor */
    '#gq-editor button[onclick*="simpanSemuaEdit"] { ' +
    '  position: fixed !important; ' +
    '  bottom: calc(14px + env(safe-area-inset-bottom)) !important; ' +
    '  left: 16px !important; ' +
    '  right: 16px !important; ' +
    '  width: calc(100% - 32px) !important; ' +
    '  z-index: 9997 !important; ' +
    '  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.4) !important; ' +
    '  margin: 0 !important; ' +
    '} ' +
    /* Sembunyikan tombol Simpan melayang saat keyboard muncul agar tidak menutupi kolom ketik */
    'body:has(input:not([type=file]):focus) #gq-editor button[onclick*="simpanSemuaEdit"], ' +
    'body:has(textarea:focus) #gq-editor button[onclick*="simpanSemuaEdit"] { ' +
    '  transform: translateY(150%) !important; ' +
    '  pointer-events: none !important; ' +
    '} ' +

    /* Desain Tab Bar Beranda */
    '.gq-dock-asli { ' +
    '  position: fixed !important; ' +
    '  bottom: 0 !important; ' +
    '  left: 0 !important; ' +
    '  right: 0 !important; ' +
    '  width: 100% !important; ' +
    '  margin: 0 !important; ' +
    '  background: rgba(24, 21, 66, 0.96) !important; ' +
    '  backdrop-filter: blur(12px) !important; ' +
    '  border-top: 1px solid rgba(255, 255, 255, 0.15) !important; ' +
    '  border-radius: 22px 22px 0 0 !important; ' +
    '  padding: 8px 6px calc(8px + env(safe-area-inset-bottom)) 6px !important; ' +
    '  display: flex !important; ' +
    '  align-items: center !important; ' +
    '  justify-content: space-around !important; ' +
    '  box-shadow: 0 -6px 25px rgba(0, 0, 0, 0.35) !important; ' +
    '  box-sizing: border-box !important; ' +
    '  transition: transform 0.2s ease, opacity 0.2s ease !important; ' +
    '} ' +
    'html body div.gq-dock-asli > button:not(.btn-plus-asli) { ' +
    '  flex: 1 !important; ' +
    '  background: transparent !important; ' +
    '  border: none !important; ' +
    '  box-shadow: none !important; ' +
    '  color: rgba(255, 255, 255, 0.9) !important; ' +
    '  font-size: 10px !important; ' +
    '  font-weight: 700 !important; ' +
    '  padding: 4px 0 !important; ' +
    '  min-width: 0 !important; ' +
    '  display: flex !important; ' +
    '  flex-direction: column !important; ' +
    '  align-items: center !important; ' +
    '  justify-content: center !important; ' +
    '  gap: 3px !important; ' +
    '} ' +
    'html body div.gq-dock-asli > button:not(.btn-plus-asli) > span:first-child { font-size: 18px !important; line-height: 1.1 !important; } ' +
    '.gq-dock-asli > button.btn-plus-asli { ' +
    '  flex: 0 0 52px !important; ' +
    '  width: 52px !important; ' +
    '  height: 52px !important; ' +
    '  border-radius: 50% !important; ' +
    '  background: linear-gradient(135deg, #f59e0b, #ea580c) !important; ' +
    '  border: 3px solid rgba(24, 21, 66, 0.96) !important; ' +
    '  color: #ffffff !important; ' +
    '  margin-top: -22px !important; ' +
    '  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.45) !important; ' +
    '  display: flex !important; ' +
    '  align-items: center !important; ' +
    '  justify-content: center !important; ' +
    '  padding: 0 !important; ' +
    '}';
  document.head.appendChild(st);

  var pasangDock = setInterval(function() {
    var navMateri = document.getElementById('gq-thumb-nav');
    var semuaDiv = document.querySelectorAll('body > div');
    var barKuis = null;

    for (var i = 0; i < semuaDiv.length; i++) {
      var divIni = semuaDiv.item(i);
      if (divIni.id !== 'gq-thumb-nav' && divIni.id !== 'gq-app' && divIni.textContent.includes('Subdek') && divIni.textContent.includes('Impor')) {
        barKuis = divIni;
        break;
      }
    }

    if (barKuis && navMateri) {
      clearInterval(pasangDock);
      barKuis.classList.add('gq-dock-asli');

      if (!document.getElementById('btn-asli-utama')) {
        var btnsAsli = barKuis.querySelectorAll('button');
        var btnsMateri = navMateri.querySelectorAll('button');

        if (btnsAsli.length >= 3) {
          var btnSubdek = btnsAsli.item(0);
          var btnPlus = btnsAsli.item(1);
          var btnImpor = btnsAsli.item(2);

          btnSubdek.removeAttribute('class');
          btnSubdek.removeAttribute('style');
          btnSubdek.innerHTML = '<span>📁</span><span>Subdek</span>';

          btnPlus.className = 'btn-plus-asli';
          btnPlus.removeAttribute('style');
          btnPlus.innerHTML = '<span style="font-size:28px;font-weight:800;line-height:1;">+</span>';

          btnImpor.removeAttribute('class');
          btnImpor.removeAttribute('style');
          btnImpor.innerHTML = '<span>📥</span><span>Impor</span>';
        }

        if (btnsMateri.length >= 2 && btnsAsli.length >= 1) {
          var bUtama = document.createElement('button');
          bUtama.id = 'btn-asli-utama';
          bUtama.type = 'button';
          bUtama.innerHTML = '<span>🏠</span><span>Utama</span>';
          bUtama.onclick = function() { btnsMateri.item(0).click(); };

          var bMateri = document.createElement('button');
          bMateri.id = 'btn-asli-materi';
          bMateri.type = 'button';
          bMateri.innerHTML = '<span>📖</span><span>Materi</span>';
          bMateri.onclick = function() { btnsMateri.item(1).click(); };

          barKuis.insertBefore(bUtama, btnsAsli.item(0));
          barKuis.appendChild(bMateri);
        }
      }
    }
  }, 50);
})();

/* =====================================================================
   DRAFT KUIS + STATISTIK SEMUA SISWA (offline, satu perangkat)
   ===================================================================== */
(function () {
  'use strict';
  var KEY_STAT = 'gq_statistik_semua_siswa_v1';
  var KEY_DRAFT_KUIS = 'gq_quiz_editor_draft_v1';
  var timerDraft = null;
  var filterStat = { mapel: '', subdek: '' };

  function bacaStat() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY_STAT) || 'null');
      return d && Array.isArray(d.siswa) ? d : { versi: 1, siswa: [] };
    } catch (e) { return { versi: 1, siswa: [] }; }
  }
  function tulisStat(d) {
    try {
      if (typeof tulisSimpanan === 'function') tulisSimpanan(KEY_STAT, d);
      else localStorage.setItem(KEY_STAT, JSON.stringify(d));
      return true;
    } catch (e) { console.warn('Statistik siswa tidak dapat disimpan.', e); return false; }
  }
  function normNama(n) { return String(n || '').normalize ? String(n || '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase() : String(n || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function escStat(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function durasiTeks(s) {
    s = Math.max(0, Math.round(Number(s) || 0));
    if (s < 60) return s + ' dtk';
    return Math.floor(s / 60) + ' mnt ' + (s % 60) + ' dtk';
  }
  function jalurSubdek(sub) { return String(sub || '').replace(/^\/+|\/+$/g, '').replace(/\s*\/\s*/g, '/'); }
  function cocokSubdek(actual, target) {
    actual = jalurSubdek(actual); target = jalurSubdek(target);
    return !target || actual === target || actual.indexOf(target + '/') === 0;
  }

  window.simpanHasilSemuaSiswa = function (data) {
    var nama = String(data && data.nama || '').replace(/\s+/g, ' ').trim();
    var key = normNama(nama);
    if (!key) return false; // jangan gabungkan siswa tanpa nama ke akun umum palsu
    var db = bacaStat(), siswa = db.siswa.filter(function (x) { return x && x.key === key; })[0];
    if (!siswa) {
      siswa = { key: key, nama: nama, kelas: data.kelas || '', pertama: Date.now(), terakhir: Date.now(), jumlah: 0, sesi: [] };
      db.siswa.push(siswa);
    }
    siswa.kelas = data.kelas || siswa.kelas || '';
    siswa.terakhir = Number(data.tanggal) || Date.now();
    siswa.jumlah = (siswa.jumlah || 0) + 1;
    siswa.sesi = Array.isArray(siswa.sesi) ? siswa.sesi : [];
    siswa.sesi.push({
      id: 'ss' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      tanggal: Number(data.tanggal) || Date.now(), mapel: data.mapel || 'Umum', subdek: jalurSubdek(data.subdek),
      judul: data.judul || 'Kuis', mode: data.mode || 'Latihan', skor: Number(data.skor) || 0,
      nilai: Math.max(0, Math.min(100, Number(data.nilai) || 0)), benar: Number(data.benar) || 0,
      salah: Number(data.salah) || 0, kosong: Number(data.kosong) || 0, total: Number(data.total) || 0,
      akurasi: Number(data.akurasi) || 0, durasi: Number(data.durasi) || 0, rataWaktu: Number(data.rataWaktu) || 0
    });
    if (siswa.sesi.length > 200) siswa.sesi = siswa.sesi.slice(-200);
    db.siswa.sort(function (a, b) { return (a.nama || '').localeCompare(b.nama || '', 'id', { sensitivity: 'base' }); });
    var ok = tulisStat(db);
    if (ok && document.getElementById('gq-statistik-semua-siswa') && document.getElementById('gq-statistik-semua-siswa').classList.contains('gq-active')) window.renderStatistikSemuaSiswa();
    return ok;
  };

  function buatLayarStat() {
    var el = document.getElementById('gq-statistik-semua-siswa');
    if (el) return el;
    var app = document.getElementById('gq-app');
    if (!app) return null;
    el = document.createElement('section'); el.id = 'gq-statistik-semua-siswa'; el.className = 'gq-screen';
    el.style.cssText = 'padding:12px 8px 120px;box-sizing:border-box;max-width:100%;';
    app.appendChild(el); return el;
  }
  function hitungSesi(db) {
    var semua = [];
    db.siswa.forEach(function (s) {
      (s.sesi || []).forEach(function (r) {
        if (filterStat.mapel && r.mapel !== filterStat.mapel) return;
        if (filterStat.subdek && !cocokSubdek(r.subdek, filterStat.subdek)) return;
        semua.push({ siswa: s, sesi: r });
      });
    });
    return semua;
  }
  function opsiFilter(db) {
    var mapel = {}, sub = {};
    db.siswa.forEach(function (s) { (s.sesi || []).forEach(function (r) { if (r.mapel) mapel[r.mapel] = 1; if (filterStat.mapel && r.mapel === filterStat.mapel && r.subdek) sub[r.subdek] = 1; }); });
    var m = Object.keys(mapel).sort(function (a,b) { return a.localeCompare(b, 'id', {numeric:true}); });
    var d = Object.keys(sub).sort(function (a,b) { return a.localeCompare(b, 'id', {numeric:true}); });
    return { mapel: m, sub: d };
  }
  window.renderStatistikSemuaSiswa = function () {
    var el = buatLayarStat(); if (!el) return;
    var db = bacaStat(), filters = opsiFilter(db), rows = hitungSesi(db), siswaMap = {};
    rows.forEach(function (x) { (siswaMap[x.siswa.key] = siswaMap[x.siswa.key] || { siswa:x.siswa, sesi:[] }).sesi.push(x.sesi); });
    var perSiswa = Object.keys(siswaMap).map(function (k) {
      var o = siswaMap[k], nilai = o.sesi.reduce(function (a,r) { return a + (Number(r.nilai)||0); }, 0);
      var skor = o.sesi.reduce(function (a,r) { return a + (Number(r.skor)||0); }, 0);
      return { siswa:o.siswa, sesi:o.sesi, rata: o.sesi.length ? nilai / o.sesi.length : 0, skorRata:o.sesi.length ? skor/o.sesi.length : 0 };
    });
    var totalSesi = rows.length, totalNilai = rows.reduce(function (a,x) { return a + (Number(x.sesi.nilai)||0); }, 0);
    var totalWaktu = rows.reduce(function (a,x) { return a + (Number(x.sesi.durasi)||0); }, 0);
    perSiswa.sort(function (a,b) { return b.rata - a.rata || b.sesi.length - a.sesi.length || a.siswa.nama.localeCompare(b.siswa.nama); });
    var optionHtml = '<option value="">Semua Dek Utama</option>' + filters.mapel.map(function (m) { return '<option value="' + escStat(m) + '" ' + (m === filterStat.mapel ? 'selected' : '') + '>' + escStat(m) + '</option>'; }).join('');
    var subHtml = '<option value="">Semua Subdek</option>' + filters.sub.map(function (m) { return '<option value="' + escStat(m) + '" ' + (m === filterStat.subdek ? 'selected' : '') + '>' + escStat(m.replace(/\//g, ' › ')) + ' (termasuk turunannya)</option>'; }).join('');
    var rankHtml = perSiswa.slice(0, 10).map(function (x, i) {
      return '<div style="display:flex;align-items:center;gap:9px;background:#fff;border-radius:12px;padding:10px;margin-bottom:6px;color:#1e1b4b;"><span style="font-size:18px;font-weight:900;width:28px;text-align:center;color:' + (i===0?'#d97706':i===1?'#64748b':i===2?'#b45309':'#6366f1') + ';">' + (i+1) + '</span><div style="flex:1;min-width:0;"><div style="font-weight:900;font-size:13px;">' + escStat(x.siswa.nama) + '</div><div style="font-size:10.5px;color:#64748b;">' + escStat(x.siswa.kelas || 'Kelas tidak diisi') + ' • ' + x.sesi.length + ' kali bermain</div></div><div style="text-align:right;"><div style="font-weight:900;font-size:17px;color:#059669;">' + x.rata.toFixed(1) + '</div><div style="font-size:10px;color:#64748b;">rata-rata nilai</div></div></div>';
    }).join('') || '<div style="color:#e0e7ff;font-size:12px;padding:12px;text-align:center;">Belum ada hasil kuis pada filter ini.</div>';
    var detailHtml = perSiswa.map(function (x) {
      var sesiHtml = x.sesi.slice().sort(function (a,b) { return b.tanggal-a.tanggal; }).map(function (r) {
        return '<div style="border-top:1px solid #e2e8f0;padding:8px 0;font-size:11px;color:#475569;line-height:1.5;"><b>' + escStat(r.judul) + '</b> • ' + escStat(new Date(r.tanggal).toLocaleString('id-ID')) + '<br>📁 ' + escStat(r.mapel) + (r.subdek ? ' › ' + escStat(r.subdek.replace(/\//g,' › ')) : '') + '<br>🏆 Skor <b>' + r.skor + '</b> • 📝 Nilai <b>' + r.nilai + '</b> • ✅ ' + r.benar + ' • ❌ ' + r.salah + ' • Belum dijawab ' + r.kosong + '<br>⏱️ ' + durasiTeks(r.durasi) + ' • Akurasi ' + r.akurasi + '% • Rata-rata ' + Number(r.rataWaktu||0).toFixed(1) + ' dtk</div>';
      }).join('');
      return '<details style="background:#fff;color:#1e1b4b;border-radius:14px;margin-bottom:8px;padding:10px 12px;"><summary style="cursor:pointer;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:900;"><span style="flex:1;">👤 ' + escStat(x.siswa.nama) + '<small style="display:block;color:#64748b;font-weight:600;margin-top:2px;">' + escStat(x.siswa.kelas || 'Kelas tidak diisi') + ' • ' + x.sesi.length + ' sesi • Nilai rata-rata ' + x.rata.toFixed(1) + '</small></span><span style="color:#64748b;">▾</span></summary><div style="margin-top:8px;">' + sesiHtml + '<button type="button" data-hapus-siswa="' + escStat(x.siswa.key) + '" style="width:100%;min-height:42px;border:0;border-radius:10px;background:#fee2e2;color:#b91c1c;font-weight:800;margin-top:8px;">🗑️ Hapus seluruh statistik siswa ini</button></div></details>';
    }).join('') || '<div style="background:rgba(255,255,255,.1);border-radius:14px;padding:18px;color:#e0e7ff;text-align:center;font-size:12px;">Belum ada data untuk filter ini. Statistik akan muncul setelah siswa menyelesaikan kuis.</div>';
    el.innerHTML = '<button type="button" class="top-nav-home" style="width:100%;text-align:left;" onclick="bukaPilihanLatihan()">← Kembali ke Latihan</button>' +
      '<div style="color:#fff;margin:4px 4px 12px;"><div style="font-size:23px;font-weight:900;">📊 Statistik Semua Siswa</div><div style="font-size:11.5px;opacity:.88;">Riwayat lokal dari semua nama yang pernah menyelesaikan kuis di perangkat ini.</div></div>' +
      '<div style="background:#fff;border-radius:16px;padding:12px;margin-bottom:10px;color:#1e1b4b;"><label style="font-size:11px;font-weight:800;display:block;margin-bottom:4px;">Filter Dek Utama</label><select id="stat-filter-mapel" class="ed-input">' + optionHtml + '</select><label style="font-size:11px;font-weight:800;display:block;margin:8px 0 4px;">Filter Subdek (pilih dek utama dulu)</label><select id="stat-filter-subdek" class="ed-input">' + subHtml + '</select><div style="font-size:10.5px;color:#64748b;margin-top:6px;">Dek utama menghitung seluruh subdek di dalamnya. Subdek mencakup dirinya dan semua subdek turunannya.</div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px;">' +
      '<div style="background:#e0e7ff;color:#312e81;border-radius:14px;padding:12px;"><div style="font-size:10px;font-weight:800;">SISWA</div><div style="font-size:25px;font-weight:900;">' + perSiswa.length + '</div></div>' +
      '<div style="background:#d1fae5;color:#065f46;border-radius:14px;padding:12px;"><div style="font-size:10px;font-weight:800;">TOTAL SESI</div><div style="font-size:25px;font-weight:900;">' + totalSesi + '</div></div>' +
      '<div style="background:#fef3c7;color:#92400e;border-radius:14px;padding:12px;"><div style="font-size:10px;font-weight:800;">RATA-RATA NILAI</div><div style="font-size:25px;font-weight:900;">' + (totalSesi ? (totalNilai/totalSesi).toFixed(1) : '–') + '</div></div>' +
      '<div style="background:#fce7f3;color:#9d174d;border-radius:14px;padding:12px;"><div style="font-size:10px;font-weight:800;">TOTAL WAKTU</div><div style="font-size:20px;font-weight:900;">' + durasiTeks(totalWaktu) + '</div></div></div>' +
      '<div style="color:#fff;font-size:15px;font-weight:900;margin:12px 4px 8px;">🏆 Leaderboard Offline • 10 Teratas</div>' + rankHtml +
      '<div style="color:#fff;font-size:15px;font-weight:900;margin:16px 4px 8px;">👥 Riwayat Tiap Siswa</div>' + detailHtml +
      '<div style="background:rgba(255,255,255,.1);border-radius:12px;padding:10px;color:#e0e7ff;font-size:10.5px;line-height:1.45;margin-top:10px;">Catatan: pencatatan rinci dimulai setelah pembaruan ini. Riwayat lama yang hanya tersimpan sebagai ringkasan satu pemain tidak dapat dipisahkan kembali menjadi data masing-masing siswa.</div>';
    var mSel = el.querySelector('#stat-filter-mapel'), sSel = el.querySelector('#stat-filter-subdek');
    mSel.onchange = function () { filterStat.mapel = this.value; filterStat.subdek = ''; window.renderStatistikSemuaSiswa(); };
    sSel.onchange = function () { filterStat.subdek = this.value; window.renderStatistikSemuaSiswa(); };
    el.querySelectorAll('[data-hapus-siswa]').forEach(function (b) { b.onclick = function () { window.hapusStatistikSiswa(b.getAttribute('data-hapus-siswa')); }; });
  };
  window.hapusStatistikSiswa = function (key) {
    var db = bacaStat(), s = db.siswa.filter(function (x) { return x.key === key; })[0];
    if (!s) return;
    if (!confirm('Hapus seluruh statistik milik ' + s.nama + '? Data ini tidak dapat dikembalikan.')) return;
    db.siswa = db.siswa.filter(function (x) { return x.key !== key; }); tulisStat(db); window.renderStatistikSemuaSiswa();
  };
  window.bukaStatistikSemuaSiswa = function () {
    var el = buatLayarStat(); if (!el) return;
    if (typeof tampilkanLayar === 'function') tampilkanLayar('gq-statistik-semua-siswa');
    else { document.querySelectorAll('.gq-screen').forEach(function (x) { x.classList.remove('gq-active'); }); el.classList.add('gq-active'); }
    window.renderStatistikSemuaSiswa(); window.scrollTo(0,0);
  };

  /* --------- Draft otomatis untuk editor kuis --------- */
  function ambilEditor() { return document.getElementById('gq-editor'); }
  function simpanDraftKuis() {
    var ed = ambilEditor(); if (!ed || !ed.classList.contains('gq-active')) return;
    var values = {};
    ed.querySelectorAll('input[id],textarea[id],select[id]').forEach(function (x) { if (x.type !== 'file') values[x.id] = x.value; });
    var idx = typeof sedangEditIndex !== 'undefined' ? sedangEditIndex : -1;
    var d = { index: idx, values: values, updatedAt: Date.now() };
    try {
      if (typeof sementaraGambar !== 'undefined') d.gambar = JSON.parse(JSON.stringify(sementaraGambar));
      if (typeof sementaraMateri !== 'undefined') d.materi = JSON.parse(JSON.stringify(sementaraMateri));
    } catch (e) {}
    try { localStorage.setItem(KEY_DRAFT_KUIS, JSON.stringify(d)); } catch (e) {}
    var badge = document.getElementById('gq-quiz-draft-note');
    if (badge) badge.textContent = '💾 Draft otomatis tersimpan • ' + new Date(d.updatedAt).toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' });
  }
  function pasangDraftEditor() {
    var ed = ambilEditor(); if (!ed || ed.dataset.draftHook === '1') return;
    ed.dataset.draftHook = '1';
    ed.addEventListener('input', function () { clearTimeout(timerDraft); timerDraft = setTimeout(simpanDraftKuis, 350); });
    ed.addEventListener('change', function () { clearTimeout(timerDraft); timerDraft = setTimeout(simpanDraftKuis, 180); });
    var btn = ed.querySelector('#gq-quiz-draft-note');
    if (!btn) {
      var note = document.createElement('div'); note.id = 'gq-quiz-draft-note';
      note.style.cssText = 'background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:12px;padding:9px 11px;font-size:11px;margin:0 0 10px;';
      note.textContent = '💾 Draft kuis tersimpan otomatis selama kamu mengedit.';
      ed.insertBefore(note, ed.firstChild);
    }
  }
  function pulihkanDraftKuis(index) {
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY_DRAFT_KUIS) || 'null'); } catch (e) {}
    if (!d || Number(d.index) !== Number(index)) return;
    if (!confirm('Ada draft kuis yang tersimpan pada ' + new Date(d.updatedAt || Date.now()).toLocaleString('id-ID') + '. Pulihkan isi draft?')) return;
    var ed = ambilEditor(); if (!ed) return;
    Object.keys(d.values || {}).forEach(function (id) { var x = document.getElementById(id); if (x && ed.contains(x)) x.value = d.values[id]; });
    try {
      if (d.gambar && typeof sementaraGambar !== 'undefined') sementaraGambar = d.gambar;
      if (d.materi && typeof sementaraMateri !== 'undefined') sementaraMateri = d.materi;
      if (typeof renderDaftarGambarEditor === 'function') renderDaftarGambarEditor();
      if (typeof renderEditorMateri === 'function') renderEditorMateri();
    } catch (e) {}
    var badge = document.getElementById('gq-quiz-draft-note'); if (badge) badge.textContent = '✅ Draft terakhir berhasil dipulihkan. Perubahan berikutnya tersimpan otomatis.';
  }
  var bukaEditorAsliDraft = window.bukaEditor;
  if (typeof bukaEditorAsliDraft === 'function') {
    window.bukaEditor = function (idx) {
      var hasil = bukaEditorAsliDraft.apply(this, arguments);
      setTimeout(function () { pasangDraftEditor(); pulihkanDraftKuis(idx); }, 80);
      return hasil;
    };
  }
  var simpanKuisAsliDraft = window.simpanSemuaEdit;
  if (typeof simpanKuisAsliDraft === 'function') {
    window.simpanSemuaEdit = function () {
      var hasil = simpanKuisAsliDraft.apply(this, arguments);
      setTimeout(function () {
        var ed = ambilEditor();
        if (!ed || !ed.classList.contains('gq-active')) { try { localStorage.removeItem(KEY_DRAFT_KUIS); } catch (e) {} }
      }, 50);
      return hasil;
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasangDraftEditor);
  else setTimeout(pasangDraftEditor, 0);
})();



/* =====================================================================
   PENCATAT TAMBAHAN UNTUK KUIS YANG HANYA BERISI GAME NON-PG
   Jalur ini melewati finish() utama, sehingga dicatat saat layar hasil muncul.
   ===================================================================== */
(function () {
  'use strict';
  var pending = null;
  var timerCapture = null;

  function ambilTeks(id) {
    var el = document.getElementById(id);
    return el ? String(el.textContent || '').trim() : '';
  }
  function ambilAngka(id, fallback) {
    var t = ambilTeks(id).replace(/,/g, '.');
    var m = t.match(/-?\d+(?:\.\d+)?/);
    var n = m ? parseFloat(m[0]) : NaN;
    return isFinite(n) ? n : (Number(fallback) || 0);
  }
  function ambilDurasi(fallback) {
    var tiles = document.querySelectorAll('#gq-result .gq-tile');
    for (var i = 0; i < tiles.length; i++) {
      var label = (tiles[i].querySelector('.gq-tile-k') || {}).textContent || '';
      if (!/Total waktu/i.test(label)) continue;
      var teks = (tiles[i].querySelector('.gq-tile-v') || {}).textContent || '';
      var m = teks.match(/(?:(\d+)\s*(?:menit|mnt|min))?\s*(\d+(?:[.,]\d+)?)\s*(?:dtk|detik|s)?/i);
      if (m) return (parseInt(m[1] || '0', 10) * 60) + (parseFloat(String(m[2]).replace(',', '.')) || 0);
    }
    return Number(fallback) || 0;
  }
  function ambilIdentitas() {
    var namaInput = document.getElementById('gq-name');
    var kelasInput = document.getElementById('gq-kelas');
    var nama = String((namaInput && namaInput.value) || window._namaSiswaAktif || '').replace(/\s+/g, ' ').trim();
    var kelas = String((kelasInput && kelasInput.value) || window._kelasSiswaAktif || '').trim();
    try {
      if (!nama) nama = String(localStorage.getItem('gq1_name') || localStorage.getItem('gq_last_name') || localStorage.getItem('gq_player_name') || '').trim();
      if (!kelas) kelas = String(localStorage.getItem('gq1_kelas') || '').trim();
    } catch (e) {}
    return { nama: nama, kelas: kelas };
  }
  function resetPenanda() {
    pending = null;
    if (timerCapture) { clearTimeout(timerCapture); timerCapture = null; }
    var res = document.getElementById('gq-result');
    if (res) delete res.dataset.statG4Recorded;
  }

  /* Menangkap soal terakhir pada saat nilai Non-PG masih tersedia. */
  if (typeof window._selesaiSoalG4 === 'function') {
    var selesaiG4AsliStat = window._selesaiSoalG4;
    window._selesaiSoalG4 = function (ok, pesan) {
      var g = window._G4;
      if (g && g.paket && Array.isArray(g.antrean) && g.antrean.length > 0 && Number(g.idx) >= g.antrean.length - 1) {
        pending = { paket: g.paket, dibuat: Date.now() };
      }
      return selesaiG4AsliStat.apply(this, arguments);
    };
  }

  /* Reset token setiap kuis baru, termasuk ketika fungsi dipanggil langsung. */
  if (typeof window.pilihDanMain === 'function') {
    var pilihDanMainAsliStat = window.pilihDanMain;
    window.pilihDanMain = function () {
      resetPenanda();
      return pilihDanMainAsliStat.apply(this, arguments);
    };
  }
  ['gq-btn-start', 'gq-btn-again', 'gq-btn-again2'].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', resetPenanda, true);
  });

  var layar = document.getElementById('gq-result');
  if (!layar || !window.MutationObserver) return;
  var observer = new MutationObserver(function () {
    if (!layar.classList.contains('gq-active') || !pending || layar.dataset.statG4Recorded === '1') return;
    if (timerCapture) clearTimeout(timerCapture);
    var sesi = pending;
    timerCapture = setTimeout(function () {
      timerCapture = null;
      if (layar.dataset.statG4Recorded === '1' || !layar.classList.contains('gq-active')) return;
      var g = window._G4;
      /* Pastikan sesi Non-PG (murni atau campuran dengan PG) sudah selesai. */
      if (!g || !Array.isArray(g.antrean) || !g.antrean.length || Number(g.idx) < g.antrean.length) return;
      if (layar.dataset.g4Synced !== '1') return; // tunggu sinkronisasi skor dan waktu

      var identitas = ambilIdentitas();
      if (!identitas.nama) {
        layar.dataset.statG4Recorded = '1';
        console.warn('Statistik tidak dicatat karena nama siswa kosong.');
        return;
      }
      var benar = Math.round(ambilAngka('gq-res-correct', 0));
      var salah = Math.round(ambilAngka('gq-res-wrong', 0));
      var kosong = Math.round(ambilAngka('gq-res-un', 0));
      var total = Math.max(0, benar + salah + kosong);
      var akurasiTeks = ambilTeks('gq-res-acc');
      var akurasi = parseFloat(akurasiTeks.replace(',', '.'));
      if (!isFinite(akurasi)) akurasi = total ? (benar / total) * 100 : 0;
      var durasi = ambilDurasi(0);
      var rataWaktu = parseFloat(ambilTeks('gq-res-avg').replace(',', '.'));
      if (!isFinite(rataWaktu)) rataWaktu = total ? durasi / total : 0;
      var pkg = sesi.paket || g.paket || {};
      var modePaket = String(pkg.mode || '').toLowerCase();

      var ok = typeof window.simpanHasilSemuaSiswa === 'function' && window.simpanHasilSemuaSiswa({
        nama: identitas.nama, kelas: identitas.kelas,
        mapel: pkg.mapel || 'Umum', subdek: pkg.subdek || '', judul: pkg.judul || 'Kuis',
        mode: modePaket === 'ujian' ? 'Ujian' : 'Latihan',
        skor: Math.round(ambilAngka('gq-res-score', 0)),
        nilai: Math.round(akurasi), benar: benar, salah: salah, kosong: kosong, total: total,
        akurasi: Math.round(akurasi), durasi: Math.round(durasi), rataWaktu: Number(rataWaktu) || 0,
        tanggal: Date.now()
      });
      if (ok) layar.dataset.statG4Recorded = '1';
    }, 1250);
  });
  observer.observe(layar, { attributes: true, attributeFilter: ['class'] });
})();
/* ===== BAGIAN 1: DASAR & HASIL PEMISAH AI PENUH ===== */
(function () {
  if (window._UP_INIT) return;
  window._UP_INIT = true;

  var st = document.createElement('style');
  st.textContent =
    '.up-modal-ov{position:fixed;inset:0;background:rgba(15,23,42,.82);z-index:100005;display:flex;align-items:center;justify-content:center;padding:16px;}' +
    '.up-modal-box{background:#fff;color:#1e1b4b;width:100%;max-width:440px;max-height:88vh;overflow-y:auto;border-radius:22px;padding:18px;box-sizing:border-box;box-shadow:0 20px 45px rgba(0,0,0,.4);}' +
    '.up-btn{border:none;border-radius:12px;padding:11px 14px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;}' +
    '.up-in{width:100%;box-sizing:border-box;padding:11px 12px;border:2px solid #c7d2fe;border-radius:12px;font-size:14px;font-family:inherit;background:#fff;color:#1e1b4b;margin-bottom:10px;}' +
    '.up-bar-massal{position:sticky;top:6px;z-index:50;background:#1e1b4b;color:#fff;border-radius:16px;padding:10px 12px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 8px 20px rgba(0,0,0,.35);}' +
    '.up-cek-wrap{display:inline-flex;align-items:center;justify-content:center;min-width:34px;min-height:34px;margin-right:6px;cursor:pointer;}' +
    '.up-cek-wrap input{width:21px;height:21px;accent-color:#dc2626;cursor:pointer;}';
  document.head.appendChild(st);

  window.escU = function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  window.normU = function (s) {
    return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  };
  window.tutupModalU = function () {
    var m = document.getElementById('up-modal-root');
    if (m) m.remove();
  };
  window.bukaModalU = function (html) {
    window.tutupModalU();
    var ov = document.createElement('div');
    ov.id = 'up-modal-root';
    ov.className = 'up-modal-ov gq-tampil-selalu';
    ov.innerHTML = '<div class="up-modal-box">' + html + '</div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) window.tutupModalU(); });
    document.body.appendChild(ov);
    return ov;
  };

  /* Tampilkan seluruh teks soal pada hasil pemisah AI (tanpa terpotong ...) */
  var obsPemisah = new MutationObserver(function () {
    ['bp-list', 'ai-daftar-checkbox'].forEach(function (idList) {
      var box = document.getElementById(idList);
      if (box && !box.dataset.fullTextApplied) {
        box.dataset.fullTextApplied = '1';
        box.querySelectorAll('label > div').forEach(function (d) {
          d.style.whiteSpace = 'normal';
          d.style.overflow = 'visible';
          d.style.textOverflow = 'clip';
        });
      }
    });
  });
  obsPemisah.observe(document.body, { childList: true, subtree: true });
})();
/* ===== BAGIAN 2: PINDAH KUIS, SUBDEK & BANK SOAL ===== */
window.bukaModalPindahKuis = function (idxPaket) {
  var p = daftarPaket[idxPaket];
  if (!p) return;
  var mapelSet = {};
  daftarPaket.forEach(function (x) { var m = (x.mapel || 'Umum').trim(); if (m) mapelSet[m] = true; });
  var listMapel = Object.keys(mapelSet).sort();

  var ov = bukaModalU(
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:4px;">📦 Pindahkan Kuis</div>' +
    '<div style="font-size:12.5px;color:#64748b;margin-bottom:12px;">Kuis: <b>' + escU(p.judul) + '</b></div>' +
    '<label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Dek Utama Tujuan</label>' +
    '<select id="up-pindah-mapel" class="up-in">' +
      listMapel.map(function (m) { return '<option value="' + escU(m) + '"' + (m === (p.mapel || 'Umum').trim() ? ' selected' : '') + '>' + escU(m) + '</option>'; }).join('') +
      '<option value="__BARU__">➕ Buat Dek Utama Baru...</option>' +
    '</select>' +
    '<input id="up-pindah-mapel-baru" class="up-in" placeholder="Nama Dek Utama baru..." style="display:none;">' +
    '<label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Subdek / Folder Tujuan (opsional)</label>' +
    '<select id="up-pindah-subdek" class="up-in"></select>' +
    '<input id="up-pindah-subdek-baru" class="up-in" placeholder="Contoh: Bab 1/Subbab A" style="display:none;">' +
    '<div style="display:flex;gap:8px;margin-top:6px;">' +
      '<button type="button" id="up-pindah-batal" class="up-btn" style="flex:1;background:#f1f5f9;color:#475569;">Batal</button>' +
      '<button type="button" id="up-pindah-ok" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">📦 Pindahkan</button>' +
    '</div>'
  );

  var selMapel = ov.querySelector('#up-pindah-mapel'), inpMapelBaru = ov.querySelector('#up-pindah-mapel-baru');
  var selSub = ov.querySelector('#up-pindah-subdek'), inpSubBaru = ov.querySelector('#up-pindah-subdek-baru');

  function isiOpsiSubdek() {
    var targetMapel = selMapel.value, subs = {};
    daftarPaket.forEach(function (x) { if ((x.mapel || 'Umum').trim() === targetMapel && x.subdek) subs[x.subdek] = true; });
    selSub.innerHTML =
      '<option value="">— Langsung di dalam Dek Utama —</option>' +
      Object.keys(subs).sort().map(function (s) { return '<option value="' + escU(s) + '"' + (s === (p.subdek || '') ? ' selected' : '') + '>📂 ' + escU(s.replace(/\//g, ' › ')) + '</option>'; }).join('') +
      '<option value="__SUB_BARU__">➕ Ketik Jalur Subdek Baru...</option>';
  }
  isiOpsiSubdek();

  selMapel.onchange = function () { inpMapelBaru.style.display = selMapel.value === '__BARU__' ? 'block' : 'none'; isiOpsiSubdek(); };
  selSub.onchange = function () { inpSubBaru.style.display = selSub.value === '__SUB_BARU__' ? 'block' : 'none'; };
  ov.querySelector('#up-pindah-batal').onclick = tutupModalU;
  ov.querySelector('#up-pindah-ok').onclick = function () {
    var mFinal = selMapel.value === '__BARU__' ? inpMapelBaru.value.trim() : selMapel.value.trim();
    var sFinal = selSub.value === '__SUB_BARU__' ? inpSubBaru.value.replace(/^\/+|\/+$/g, '').trim() : selSub.value;
    if (!mFinal) { alert('Nama Dek Utama wajib diisi.'); return; }
    p.mapel = mFinal; p.subdek = sFinal;
    if (typeof tulisSimpanan === 'function') tulisSimpanan('gq_paket_soal', daftarPaket);
    tutupModalU();
    if (typeof renderBeranda === 'function') renderBeranda();
  };
};

window.bukaModalPindahSubdek = function (namaSub) {
  var prefixAsal = (typeof jalurSubdekAktif !== 'undefined' && jalurSubdekAktif) ? (jalurSubdekAktif + '/' + namaSub) : namaSub;
  var mapelAsal = dekUtamaAktif, mapelSet = {};
  daftarPaket.forEach(function (x) { var m = (x.mapel || 'Umum').trim(); if (m) mapelSet[m] = true; });

  var ov = bukaModalU(
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:4px;">📦 Pindahkan Folder Subdek</div>' +
    '<div style="font-size:12.5px;color:#64748b;margin-bottom:12px;">Folder: <b>' + escU(namaSub) + '</b></div>' +
    '<label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Dek Utama Tujuan</label>' +
    '<select id="up-psub-mapel" class="up-in">' +
      Object.keys(mapelSet).sort().map(function (m) { return '<option value="' + escU(m) + '"' + (m === mapelAsal ? ' selected' : '') + '>' + escU(m) + '</option>'; }).join('') +
    '</select>' +
    '<label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Induk Subdek Tujuan (opsional)</label>' +
    '<select id="up-psub-induk" class="up-in"></select>' +
    '<div style="display:flex;gap:8px;margin-top:6px;">' +
      '<button type="button" id="up-psub-batal" class="up-btn" style="flex:1;background:#f1f5f9;color:#475569;">Batal</button>' +
      '<button type="button" id="up-psub-ok" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">📦 Pindahkan</button>' +
    '</div>'
  );

  var selM = ov.querySelector('#up-psub-mapel'), selI = ov.querySelector('#up-psub-induk');
  function isiInduk() {
    var mTuj = selM.value, subs = {};
    daftarPaket.forEach(function (x) {
      if ((x.mapel || 'Umum').trim() === mTuj && x.subdek) {
        if (mTuj === mapelAsal && (x.subdek === prefixAsal || x.subdek.indexOf(prefixAsal + '/') === 0)) return;
        subs[x.subdek] = true;
      }
    });
    selI.innerHTML = '<option value="">— Tingkat Atas Dek Utama —</option>' +
      Object.keys(subs).sort().map(function (s) { return '<option value="' + escU(s) + '">📂 ' + escU(s.replace(/\//g, ' › ')) + '</option>'; }).join('');
  }
  isiInduk();
  selM.onchange = isiInduk;
  ov.querySelector('#up-psub-batal').onclick = tutupModalU;
  ov.querySelector('#up-psub-ok').onclick = function () {
    var mTuj = selM.value, indukBaru = selI.value;
    var prefixBaru = indukBaru ? (indukBaru + '/' + namaSub) : namaSub;
    daftarPaket.forEach(function (p) {
      if ((p.mapel || 'Umum').trim() === mapelAsal && p.subdek) {
        if (p.subdek === prefixAsal) { p.mapel = mTuj; p.subdek = prefixBaru; }
        else if (p.subdek.indexOf(prefixAsal + '/') === 0) { p.mapel = mTuj; p.subdek = prefixBaru + p.subdek.slice(prefixAsal.length); }
      }
    });
    if (typeof tulisSimpanan === 'function') tulisSimpanan('gq_paket_soal', daftarPaket);
    tutupModalU();
    if (typeof renderBeranda === 'function') renderBeranda();
  };
};

window.bukaModalPindahDekBankSoal = function () {
  var bankDek = [];
  try { bankDek = JSON.parse(localStorage.getItem('gq_bank_soal_dek_v1') || '[]'); } catch (e) {}
  if (!bankDek.length) { alert('Belum ada folder buatan sendiri di Bank Soal.'); return; }

  var ov = bukaModalU(
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:6px;">📦 Pindahkan Folder Bank Soal</div>' +
    '<label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Folder yang Dipindah</label>' +
    '<select id="up-bs-asal" class="up-in">' + bankDek.map(function (d) { return '<option value="' + escU(d.id) + '">' + escU(d.nama) + '</option>'; }).join('') + '</select>' +
    '<label style="display:block;font-size:12px;font-weight:800;margin-bottom:4px;">Pindahkan ke Dalam</label>' +
    '<select id="up-bs-tujuan" class="up-in"><option value="">⬆️ Tingkat Atas (Folder Utama)</option>' + bankDek.map(function (d) { return '<option value="' + escU(d.id) + '">' + escU(d.nama) + '</option>'; }).join('') + '</select>' +
    '<div style="display:flex;gap:8px;margin-top:6px;">' +
      '<button type="button" id="up-bs-batal" class="up-btn" style="flex:1;background:#f1f5f9;color:#475569;">Batal</button>' +
      '<button type="button" id="up-bs-ok" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">📦 Pindahkan</button>' +
    '</div>'
  );
  ov.querySelector('#up-bs-batal').onclick = tutupModalU;
  ov.querySelector('#up-bs-ok').onclick = function () {
    var asalId = ov.querySelector('#up-bs-asal').value, tujuanId = ov.querySelector('#up-bs-tujuan').value;
    if (asalId === tujuanId) { alert('Folder tidak bisa dipindahkan ke dalam dirinya sendiri.'); return; }
    var cek = tujuanId, aman = 0;
    while (cek && aman++ < 30) {
      if (cek === asalId) { alert('Tidak bisa memindahkan folder ke dalam sub-foldernya sendiri.'); return; }
      var obj = bankDek.filter(function (x) { return x.id === cek; });
      cek = obj ? obj.parentId : '';
    }
    bankDek.forEach(function (d) { if (d.id === asalId) d.parentId = tujuanId || ''; });
    localStorage.setItem('gq_bank_soal_dek_v1', JSON.stringify(bankDek));
    tutupModalU();
    alert('✅ Folder Bank Soal berhasil dipindahkan!');
    location.reload();
  };
};
/* ===== BAGIAN 3A: PILIH BANYAK HAPUS KUIS ===== */
var modeHapusMassalKuis = false;
var pilihHapusKuis = {};

function renderKontrolHapusMassalKuis() {
  var home = document.getElementById('gq-home');
  var container = document.getElementById('deck-list-container');
  if (!home || !container) return;

  var bar = document.getElementById('up-bar-hapus-kuis');
  if (!modeHapusMassalKuis) {
    if (bar) bar.remove();
    var searchWrap = home.querySelector('input[oninput*="filterDekCepat"]');
    if (searchWrap && searchWrap.parentNode && !document.getElementById('up-btn-toggle-massal-kuis')) {
      var btnT = document.createElement('button');
      btnT.id = 'up-btn-toggle-massal-kuis';
      btnT.type = 'button';
      btnT.textContent = '☑️ Pilih Banyak untuk Hapus';
      btnT.style.cssText = 'margin-top:8px;width:100%;padding:8px;border:1px solid rgba(255,255,255,.35);border-radius:10px;background:rgba(255,255,255,.15);color:#fff;font-size:12px;font-weight:800;cursor:pointer;';
      btnT.onclick = function () {
        modeHapusMassalKuis = true;
        pilihHapusKuis = {};
        if (typeof renderBeranda === 'function') renderBeranda();
      };
      searchWrap.parentNode.parentNode.appendChild(btnT);
    }
    return;
  }

  var jml = Object.keys(pilihHapusKuis).filter(function (k) { return pilihHapusKuis[k]; }).length;
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'up-bar-hapus-kuis';
    bar.className = 'up-bar-massal';
    container.parentNode.insertBefore(bar, container);
  }
  bar.innerHTML =
    '<div style="font-size:12.5px;font-weight:800;">☑️ ' + jml + ' dipilih</div>' +
    '<div style="display:flex;gap:6px;">' +
      '<button type="button" id="up-kuis-all" class="up-btn" style="padding:7px 10px;font-size:11.5px;background:#e0e7ff;color:#312e81;">Semua</button>' +
      '<button type="button" id="up-kuis-del" class="up-btn" style="padding:7px 10px;font-size:11.5px;background:#dc2626;color:#fff;">🗑️ Hapus</button>' +
      '<button type="button" id="up-kuis-batal" class="up-btn" style="padding:7px 10px;font-size:11.5px;background:rgba(255,255,255,.2);color:#fff;">✕</button>' +
    '</div>';

  bar.querySelector('#up-kuis-all').onclick = function () {
    var semua = container.querySelectorAll('.up-cek-kuis-item');
    var ada = Array.prototype.some.call(semua, function (c) { return !c.checked; });
    semua.forEach(function (c) { c.checked = ada; pilihHapusKuis[c.getAttribute('data-key')] = ada; });
    renderKontrolHapusMassalKuis();
  };
  bar.querySelector('#up-kuis-batal').onclick = function () {
    modeHapusMassalKuis = false;
    pilihHapusKuis = {};
    if (typeof renderBeranda === 'function') renderBeranda();
  };
  bar.querySelector('#up-kuis-del').onclick = function () {
    var keys = Object.keys(pilihHapusKuis).filter(function (k) { return pilihHapusKuis[k]; });
    if (!keys.length) { alert('Centang minimal 1 item dulu.'); return; }
    if (!confirm('Hapus ' + keys.length + ' item terpilih beserta isinya?')) return;
    var sisa = daftarPaket.filter(function (p, idx) {
      var m = (p.mapel || 'Umum').trim();
      if (keys.indexOf('DEK:' + m) >= 0) return false;
      if (p.subdek) {
        for (var i = 0; i < keys.length; i++) {
          if (keys[i].indexOf('SUB:') === 0) {
            var pref = keys[i].slice(4);
            if (m === dekUtamaAktif && (p.subdek === pref || p.subdek.indexOf(pref + '/') === 0)) return false;
          }
        }
      }
      if (keys.indexOf('KUIS:' + idx) >= 0) return false;
      return true;
    });
    if (!sisa.length) { alert('Minimal harus menyisakan 1 kuis di aplikasi.'); return; }
    daftarPaket = sisa;
    if (typeof tulisSimpanan === 'function') tulisSimpanan('gq_paket_soal', daftarPaket);
    modeHapusMassalKuis = false;
    pilihHapusKuis = {};
    if (typeof renderBeranda === 'function') renderBeranda();
  };
}
/* ===== BAGIAN 3B: PILIH BANYAK HAPUS FLASHCARD ===== */
window.bukaModalHapusBanyakFlashcard = function () {
  var catatan = JSON.parse(localStorage.getItem('gq_fc_catatan_v1') || '[]');
  var kartuFc = JSON.parse(localStorage.getItem('gq_fc_kartu_v1') || '[]');
  if (!catatan.length) { alert('Belum ada kartu flashcard.'); return; }

  var ov = bukaModalU(
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:6px;">🗑️ Hapus Banyak Kartu</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
      '<span style="font-size:12px;color:#64748b;">Centang kartu yang akan dihapus:</span>' +
      '<button type="button" id="up-fc-all" class="up-btn" style="padding:5px 10px;font-size:11px;background:#e0e7ff;color:#312e81;">Pilih Semua</button>' +
    '</div>' +
    '<div id="up-fc-list" style="max-height:50vh;overflow-y:auto;margin-bottom:10px;">' +
      catatan.map(function (c) {
        return '<label style="display:flex;align-items:flex-start;gap:8px;padding:8px;border:1.5px solid #e2e8f0;border-radius:10px;margin-bottom:6px;font-size:12.5px;">' +
          '<input type="checkbox" value="' + escU(c.id) + '" style="width:19px;height:19px;margin-top:2px;accent-color:#dc2626;">' +
          '<div style="flex:1;"><b>' + escU(c.d) + '</b><div style="color:#64748b;font-size:11px;">' + escU(c.b) + '</div></div>' +
        '</label>';
      }).join('') +
    '</div>' +
    '<div style="display:flex;gap:8px;">' +
      '<button type="button" id="up-fc-batal" class="up-btn" style="flex:1;background:#f1f5f9;color:#475569;">Batal</button>' +
      '<button type="button" id="up-fc-del" class="up-btn" style="flex:1;background:#dc2626;color:#fff;">🗑️ Hapus Terpilih</button>' +
    '</div>'
  );

  ov.querySelector('#up-fc-all').onclick = function () {
    var boxes = ov.querySelectorAll('#up-fc-list input[type=checkbox]');
    var ada = Array.prototype.some.call(boxes, function (b) { return !b.checked; });
    boxes.forEach(function (b) { b.checked = ada; });
  };
  ov.querySelector('#up-fc-batal').onclick = tutupModalU;
  ov.querySelector('#up-fc-del').onclick = function () {
    var ids = {};
    ov.querySelectorAll('#up-fc-list input:checked').forEach(function (b) { ids[b.value] = true; });
    if (!Object.keys(ids).length) { alert('Pilih minimal 1 kartu.'); return; }
    catatan = catatan.filter(function (c) { return !ids[c.id]; });
    kartuFc = kartuFc.filter(function (k) { return !ids[k.nid]; });
    localStorage.setItem('gq_fc_catatan_v1', JSON.stringify(catatan));
    localStorage.setItem('gq_fc_kartu_v1', JSON.stringify(kartuFc));
    tutupModalU();
    if (window.Flashcard && window.Flashcard.keFlashcard) window.Flashcard.keFlashcard();
  };
};
/* ===== BAGIAN 3C: PEMASANG TOMBOL PINDAH & HAPUS MASSAL ===== */
window.polesKartuTambahan = function () {
  var dc = document.getElementById('deck-list-container');
  if (dc) {
    renderKontrolHapusMassalKuis();
    dc.querySelectorAll(':scope > .beranda-card').forEach(function (card) {
      var titleEl = card.querySelector('.beranda-title');
      var actEl = card.querySelector('.beranda-actions');
      if (!titleEl || !actEl) return;
      var teksJudul = titleEl.textContent.trim();
      var itemKey = '';

      if (teksJudul.indexOf('📁') === 0) {
        itemKey = 'DEK:' + teksJudul.replace(/^📁\s*/, '').trim();
      } else if (teksJudul.indexOf('📂') === 0) {
        var subNama = teksJudul.replace(/^📂\s*/, '').trim();
        var pref = (typeof jalurSubdekAktif !== 'undefined' && jalurSubdekAktif) ? (jalurSubdekAktif + '/' + subNama) : subNama;
        itemKey = 'SUB:' + pref;
        if (!actEl.querySelector('.up-btn-pindah-sub')) {
          var bp = document.createElement('button');
          bp.type = 'button';
          bp.className = 'btn-mini btn-edit-deck up-btn-pindah-sub';
          bp.style.cssText = 'flex:0.35;padding:8px;';
          bp.textContent = '📦';
          bp.onclick = function (e) { e.stopPropagation(); window.bukaModalPindahSubdek(subNama); };
          actEl.appendChild(bp);
        }
      } else if (teksJudul.indexOf('📄') === 0) {
        var playBtn = actEl.querySelector('button[onclick*="pilihDanMain("]');
        var mIdx = playBtn ? playBtn.getAttribute('onclick').match(/pilihDanMain\((\d+)\)/) : null;
        if (mIdx) {
          var idxP = parseInt(mIdx[1], 10);
          itemKey = 'KUIS:' + idxP;
          var menuBox = card.querySelector('.gq-menu-kelola-box') || actEl;
          if (!card.querySelector('.up-btn-pindah-kuis')) {
            var bpk = document.createElement('button');
            bpk.type = 'button';
            bpk.className = 'btn-mini btn-edit-deck up-btn-pindah-kuis';
            bpk.style.cssText = 'flex:1;min-width:64px;padding:7px 8px;border-radius:10px;font-size:11.5px;font-weight:800;';
            bpk.textContent = '📦 Pindah';
            bpk.onclick = function (e) { e.stopPropagation(); window.bukaModalPindahKuis(idxP); };
            menuBox.appendChild(bpk);
          }
        }
      }

      var oldCek = titleEl.querySelector('.up-cek-wrap');
      if (modeHapusMassalKuis && itemKey) {
        if (!oldCek) {
          var lbl = document.createElement('label');
          lbl.className = 'up-cek-wrap';
          lbl.onclick = function (e) { e.stopPropagation(); };
          lbl.innerHTML = '<input type="checkbox" class="up-cek-kuis-item" data-key="' + escU(itemKey) + '"' + (pilihHapusKuis[itemKey] ? ' checked' : '') + '>';
          lbl.querySelector('input').onchange = function () { pilihHapusKuis[itemKey] = this.checked; renderKontrolHapusMassalKuis(); };
          titleEl.insertBefore(lbl, titleEl.firstChild);
        }
      } else if (oldCek) {
        oldCek.remove();
      }
    });
  }

  var bankScreen = document.getElementById('gq-bank-soal');
  if (bankScreen && bankScreen.classList.contains('gq-active')) {
    var barPilih = document.getElementById('bk-bar-pilih');
    if (barPilih && barPilih.innerHTML && !barPilih.querySelector('#up-bk-hapus-massal')) {
      var wrapBtn = barPilih.querySelector('div[style*="flex-wrap"]');
      if (wrapBtn) {
        var bDel = document.createElement('button');
        bDel.id = 'up-bk-hapus-massal';
        bDel.type = 'button';
        bDel.textContent = '🗑️ Hapus Terpilih';
        bDel.style.cssText = 'min-height:44px;border:none;border-radius:10px;padding:0 12px;font-size:12px;font-weight:800;background:#dc2626;color:#fff;';
        bDel.onclick = function () {
          var checked = bankScreen.querySelectorAll('#bk-daftar-soal input[type=checkbox]:checked');
          if (!checked.length) { alert('Centang soal yang ingin dihapus dulu.'); return; }
          if (!confirm('Hapus ' + checked.length + ' soal terpilih?')) return;
          var hapusIds = {};
          checked.forEach(function (c) { var m = (c.getAttribute('onchange') || '').match(/centang\('([^']+)'/); if (m) hapusIds[m[1]] = true; });
          var arrSoal = JSON.parse(localStorage.getItem('gq_bank_soal_v1') || '[]');
          localStorage.setItem('gq_bank_soal_v1', JSON.stringify(arrSoal.filter(function (s) { return !hapusIds[s.id]; })));
          location.reload();
        };
        wrapBtn.appendChild(bDel);
      }
    }
  }

  var fcDetail = document.getElementById('gq-fc-detail');
  if (fcDetail && fcDetail.classList.contains('gq-active')) {
    var fcInfo = document.getElementById('fc-info-daftar');
    if (fcInfo && !document.getElementById('up-fc-massal-btn')) {
      var bFc = document.createElement('button');
      bFc.id = 'up-fc-massal-btn';
      bFc.type = 'button';
      bFc.textContent = '☑️ Pilih & Hapus Banyak Kartu';
      bFc.style.cssText = 'width:100%;min-height:42px;margin-bottom:8px;border:none;border-radius:12px;background:rgba(254,226,226,.95);color:#b91c1c;font-weight:800;font-size:12.5px;cursor:pointer;';
      bFc.onclick = window.bukaModalHapusBanyakFlashcard;
      fcInfo.parentNode.insertBefore(bFc, fcInfo);
    }
  }
};
/* ===== BAGIAN 4A: ANGGOTA KELAS & PEREKAM ===== */
var K_ANGGOTA = 'gq_anggota_kelas_v1';
var K_FC_ANGGOTA_LOG = 'gq_fc_anggota_log_v1';
var K_SISWA_AKTIF = 'gq_siswa_aktif_v1';

function bacaAnggota() {
  try {
    var d = JSON.parse(localStorage.getItem(K_ANGGOTA) || 'null');
    return d && Array.isArray(d.kelas) ? d : { kelas: [] };
  } catch (e) { return { kelas: [] }; }
}
function simpanAnggota(d) { localStorage.setItem(K_ANGGOTA, JSON.stringify(d)); }
function bacaSiswaAktif() {
  try { return JSON.parse(localStorage.getItem(K_SISWA_AKTIF) || 'null'); } catch (e) { return null; }
}
function setSiswaAktif(obj) {
  if (obj) localStorage.setItem(K_SISWA_AKTIF, JSON.stringify(obj));
  else localStorage.removeItem(K_SISWA_AKTIF);
}

/* Rekam otomatis setiap kartu Flashcard yang dipelajari siswa */
if (window.Flashcard && typeof window.Flashcard.nilai === 'function') {
  var _fcNilaiAsli = window.Flashcard.nilai;
  window.Flashcard.nilai = function (r) {
    var aktif = bacaSiswaAktif();
    var res = _fcNilaiAsli.apply(this, arguments);
    if (aktif && aktif.nama) {
      try {
        var logs = JSON.parse(localStorage.getItem(K_FC_ANGGOTA_LOG) || '[]');
        logs.push({ namaKey: normU(aktif.nama), nama: aktif.nama, kelas: aktif.kelas || '', r: r, t: Date.now() });
        if (logs.length > 5000) logs = logs.slice(-5000);
        localStorage.setItem(K_FC_ANGGOTA_LOG, JSON.stringify(logs));
      } catch (e) {}
    }
    return res;
  };
}

window.bukaLayarAnggotaKelas = function () {
  var app = document.getElementById('gq-app');
  if (!app) return;
  var sec = document.getElementById('gq-anggota-kelas-screen');
  if (!sec) {
    sec = document.createElement('section');
    sec.id = 'gq-anggota-kelas-screen';
    sec.className = 'gq-screen';
    sec.style.cssText = 'padding:12px 8px 120px;box-sizing:border-box;';
    app.appendChild(sec);
  }
  if (typeof tampilkanLayar === 'function') tampilkanLayar('gq-anggota-kelas-screen');
  renderLayarAnggotaKelas();
};

function renderLayarAnggotaKelas() {
  var sec = document.getElementById('gq-anggota-kelas-screen');
  if (!sec) return;
  var db = bacaAnggota(), total = 0;
  db.kelas.forEach(function (k) { total += (k.siswa || []).length; });
  var kelasHtml = db.kelas.length === 0
    ? '<div class="gq-panel ak-nol">Belum ada kelas terdaftar. Tekan <b>Tambah Kelas</b> untuk mulai.</div>'
    : '<div class="ak-grid">' + db.kelas.map(function (k, kIdx) {
        var sis = k.siswa || [];
        return '<div class="gq-panel ak-kelas"><div class="ak-head"><div><b>🏫 ' + escU(k.nama) + '</b><span>' + sis.length + ' siswa</span></div>' +
          '<div class="ak-aksi"><button type="button" onclick="bukaLeaderboardKelas(' + kIdx + ')">🏆 Peringkat</button>' +
          '<button type="button" class="pri" onclick="tambahSiswaKeKelas(' + kIdx + ')">+ Siswa</button>' +
          '<button type="button" class="del" title="Hapus kelas" onclick="hapusKelasAnggota(' + kIdx + ')">🗑️</button></div></div>' +
          (sis.length ? sis.map(function (s, sIdx) {
            return '<div class="ak-siswa"><i>' + escU(String(s.nama).charAt(0).toUpperCase()) + '</i>' +
              '<div onclick="bukaRaporAnggotaSiswa(\'' + escU(s.nama) + '\',\'' + escU(k.nama) + '\')" class="ak-buka"><b>' + escU(s.nama) + '</b><span>Lihat rapor kuis &amp; flashcard ›</span></div>' +
              '<button type="button" class="del" title="Hapus siswa" onclick="hapusAnggotaSiswa(' + kIdx + ',' + sIdx + ')">🗑️</button></div>';
          }).join('') : '<div class="ak-kosong">Belum ada siswa.</div>') + '</div>';
      }).join('') + '</div>';
  sec.innerHTML =
    '<button type="button" class="top-nav-home" onclick="bukaBeranda()">← Kembali ke Kuis</button>' +
    '<div class="ak-top"><div class="ak-ico">👨‍👩‍👧‍👦</div><div class="ak-judul"><b>Anggota Kelas</b><span>Rapor terpadu Kuis &amp; Flashcard per siswa</span></div>' +
    '<button type="button" class="ak-tambah" onclick="tambahKelasAnggotaBaru()">➕ Tambah Kelas</button></div>' +
    '<div class="ak-stat"><div><b>' + db.kelas.length + '</b><span>Kelas</span></div><div><b>' + total + '</b><span>Siswa</span></div></div>' +
    kelasHtml;
}

window.tambahKelasAnggotaBaru = function () {
  var ov = bukaModalU(
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:8px;">🏫 Buat Kelas & Daftar Siswa</div>' +
    '<label style="font-size:12px;font-weight:800;display:block;margin-bottom:4px;">Nama Kelas</label>' +
    '<input id="up-ak-kelas" class="up-in" placeholder="Contoh: Kelas 5A">' +
    '<label style="font-size:12px;font-weight:800;display:block;margin-bottom:4px;">Daftar Nama Siswa (satu nama per baris)</label>' +
    '<textarea id="up-ak-siswa" class="up-in" rows="6" placeholder="Ahmad Dani\nBudi Santoso\nCitra Lestari"></textarea>' +
    '<div style="display:flex;gap:8px;"><button type="button" id="up-ak-batal" class="up-btn" style="flex:1;background:#f1f5f9;color:#475569;">Batal</button><button type="button" id="up-ak-ok" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">Simpan</button></div>'
  );
  ov.querySelector('#up-ak-batal').onclick = tutupModalU;
  ov.querySelector('#up-ak-ok').onclick = function () {
    var namaKls = ov.querySelector('#up-ak-kelas').value.trim();
    if (!namaKls) { alert('Nama kelas wajib diisi.'); return; }
    var daftarNama = ov.querySelector('#up-ak-siswa').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var db = bacaAnggota();
    db.kelas.push({ id: 'ak_' + Date.now(), nama: namaKls, siswa: daftarNama.map(function (n) { return { nama: n }; }) });
    simpanAnggota(db);
    tutupModalU();
    renderLayarAnggotaKelas();
  };
};

window.tambahSiswaKeKelas = function (kIdx) {
  var db = bacaAnggota(), k = db.kelas[kIdx];
  if (!k) return;
  var ov = bukaModalU(
    '<div style="font-size:17px;font-weight:900;color:#312e81;margin-bottom:6px;">➕ Tambah Siswa ke ' + escU(k.nama) + '</div>' +
    '<textarea id="up-ak-add" class="up-in" rows="5" placeholder="Satu nama per baris..."></textarea>' +
    '<div style="display:flex;gap:8px;"><button type="button" id="up-ak-add-batal" class="up-btn" style="flex:1;background:#f1f5f9;color:#475569;">Batal</button><button type="button" id="up-ak-add-ok" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">Tambahkan</button></div>'
  );
  ov.querySelector('#up-ak-add-batal').onclick = tutupModalU;
  ov.querySelector('#up-ak-add-ok').onclick = function () {
    ov.querySelector('#up-ak-add').value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (n) {
      if (!k.siswa.some(function (x) { return normU(x.nama) === normU(n); })) k.siswa.push({ nama: n });
    });
    simpanAnggota(db);
    tutupModalU();
    renderLayarAnggotaKelas();
  };
};

window.hapusAnggotaSiswa = function (kIdx, sIdx) {
  var db = bacaAnggota();
  if (db.kelas[kIdx]) { db.kelas[kIdx].siswa.splice(sIdx, 1); simpanAnggota(db); renderLayarAnggotaKelas(); }
};
window.hapusKelasAnggota = function (kIdx) {
  if (confirm('Hapus kelas ini?')) { var db = bacaAnggota(); db.kelas.splice(kIdx, 1); simpanAnggota(db); renderLayarAnggotaKelas(); }
};
/* ===== BAGIAN 4B: RAPOR 2 TAB & DROPDOWN SISWA ===== */
window.bukaRaporAnggotaSiswa = function (namaSiswa, namaKelas) {
  var key = normU(namaSiswa);
  var statKuis = { siswa: [] };
  try { statKuis = JSON.parse(localStorage.getItem('gq_statistik_semua_siswa_v1') || '{"siswa":[]}'); } catch (e) {}
  var dataSiswaKuis = (statKuis.siswa || []).filter(function (x) { return x.key === key; });
  var sesiKuis = dataSiswaKuis ? (dataSiswaKuis.sesi || []) : [];

  var fcLogs = [];
  try { fcLogs = JSON.parse(localStorage.getItem(K_FC_ANGGOTA_LOG) || '[]'); } catch (e) {}
  var sesiFc = fcLogs.filter(function (x) { return x.namaKey === key; });

  var rataNilaiKuis = sesiKuis.length ? (sesiKuis.reduce(function (a, b) { return a + (Number(b.nilai) || 0); }, 0) / sesiKuis.length).toFixed(1) : '–';
  var totalSkorKuis = sesiKuis.reduce(function (a, b) { return a + (Number(b.skor) || 0); }, 0);
  var fcTotal = sesiFc.length;
  var fcLagi = sesiFc.filter(function (x) { return x.r === 1; }).length;
  var fcBaikMudah = sesiFc.filter(function (x) { return x.r >= 3; }).length;
  var fcAkurasi = fcTotal ? Math.round((fcBaikMudah / fcTotal) * 100) + '%' : '–';

  var htmlKuis = sesiKuis.length === 0
    ? '<div style="text-align:center;color:#64748b;padding:18px;font-size:13px;">Belum ada riwayat kuis untuk <b>' + escU(namaSiswa) + '</b>.</div>'
    : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;"><div style="background:#eef2ff;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#4338ca;">RATA-RATA NILAI</div><div style="font-size:22px;font-weight:900;">' + rataNilaiKuis + '</div></div><div style="background:#fef3c7;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#b45309;">TOTAL MAIN</div><div style="font-size:22px;font-weight:900;">' + sesiKuis.length + 'x</div></div></div>' +
      sesiKuis.slice().reverse().map(function (r) {
        return '<div style="border-bottom:1px solid #e2e8f0;padding:8px 0;font-size:12px;"><b>' + escU(r.judul) + '</b> (' + escU(r.mapel) + ')<br>Nilai: <b style="color:#059669;">' + r.nilai + '</b> • Skor: <b>' + r.skor + '</b> • Benar: ' + r.benar + '/' + r.total + '</div>';
      }).join('');

  var htmlFc = fcTotal === 0
    ? '<div style="text-align:center;color:#64748b;padding:18px;font-size:13px;">Belum ada riwayat Flashcard untuk <b>' + escU(namaSiswa) + '</b>.</div>'
    : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;"><div style="background:#ccfbf1;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#0f766e;">KARTU DIULAS</div><div style="font-size:22px;font-weight:900;">' + fcTotal + '</div></div><div style="background:#dcfce7;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#166534;">PENGUASAAN</div><div style="font-size:22px;font-weight:900;">' + fcAkurasi + '</div></div></div>' +
      '<div style="background:#f8fafc;border-radius:12px;padding:10px;font-size:12.5px;line-height:1.6;">✅ Baik / Mudah: <b>' + fcBaikMudah + ' kartu</b><br>🔁 Perlu Diulang: <b>' + fcLagi + ' kartu</b></div>';

  var ov = bukaModalU(
    '<div style="text-align:center;margin-bottom:10px;"><div style="font-size:32px;">🧑‍🎓</div><div style="font-size:18px;font-weight:900;color:#312e81;">' + escU(namaSiswa) + '</div><div style="font-size:12px;color:#64748b;">' + escU(namaKelas) + ' • Skor Kuis: ' + totalSkorKuis + '</div></div>' +
    '<div style="display:flex;gap:6px;margin-bottom:12px;"><button type="button" id="up-tab-kuis" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">🎯 Statistik Kuis</button><button type="button" id="up-tab-fc" class="up-btn" style="flex:1;background:#e0e7ff;color:#312e81;">🃏 Statistik Flashcard</button></div>' +
    '<div id="up-pane-kuis">' + htmlKuis + '</div><div id="up-pane-fc" style="display:none;">' + htmlFc + '</div>' +
    '<button type="button" id="up-rapor-tutup" class="up-btn" style="width:100%;margin-top:12px;background:#f1f5f9;color:#475569;">Tutup</button>'
  );

  var tKuis = ov.querySelector('#up-tab-kuis'), tFc = ov.querySelector('#up-tab-fc');
  var pKuis = ov.querySelector('#up-pane-kuis'), pFc = ov.querySelector('#up-pane-fc');
  tKuis.onclick = function () { pKuis.style.display = 'block'; pFc.style.display = 'none'; tKuis.style.background = '#4f46e5'; tKuis.style.color = '#fff'; tFc.style.background = '#e0e7ff'; tFc.style.color = '#312e81'; };
  tFc.onclick = function () { pKuis.style.display = 'none'; pFc.style.display = 'block'; tFc.style.background = '#0d9488'; tFc.style.color = '#fff'; tKuis.style.background = '#e0e7ff'; tKuis.style.color = '#312e81'; };
  ov.querySelector('#up-rapor-tutup').onclick = tutupModalU;
};

function sinkronDropdownAnggota() {
  var db = bacaAnggota();
  var opsiSiswa = '<option value="">— Pilih dari Anggota Kelas (atau ketik manual) —</option>';
  db.kelas.forEach(function (k) {
    if (!k.siswa || !k.siswa.length) return;
    opsiSiswa += '<optgroup label="🏫 ' + escU(k.nama) + '">' +
      k.siswa.map(function (s) { return '<option value="' + escU(s.nama + '||' + k.nama) + '">' + escU(s.nama) + ' (' + escU(k.nama) + ')</option>'; }).join('') +
    '</optgroup>';
  });

  var inpNama = document.getElementById('gq-name'), inpKelas = document.getElementById('gq-kelas');
  if (inpNama && !document.getElementById('up-dd-anggota-kuis')) {
    var sel = document.createElement('select');
    sel.id = 'up-dd-anggota-kuis';
    sel.className = 'gq-input';
    sel.style.cssText = 'margin-bottom:8px;background:#eef2ff;font-weight:700;color:#312e81;';
    sel.innerHTML = opsiSiswa;
    sel.onchange = function () {
      if (!sel.value) return;
      var bagian = sel.value.split('||');
      inpNama.value = bagian || '';
      if (inpKelas) inpKelas.value = bagian || '';
      window._namaSiswaAktif = inpNama.value;
      window._kelasSiswaAktif = bagian || '';
      setSiswaAktif({ nama: inpNama.value, kelas: bagian || '' });
    };
    inpNama.parentNode.insertBefore(sel, inpNama);
  }

  var home = document.getElementById('gq-home');
  if (home && !document.getElementById('up-btn-anggota-home')) {
    var btnAk = document.createElement('button');
    btnAk.id = 'up-btn-anggota-home';
    btnAk.type = 'button';
    btnAk.innerHTML = '👨‍👩‍👧‍👦 Anggota';
    btnAk.style.cssText = 'position:absolute;top:11px;left:92px;z-index:50;background:rgba(255,255,255,.92);color:#312e81;border:none;border-radius:999px;padding:7px 12px;font-size:12px;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,.22);cursor:pointer;';
    btnAk.onclick = window.bukaLayarAnggotaKelas;
    home.appendChild(btnAk);
  }

  var fcDek = document.getElementById('gq-fc-dek');
  if (fcDek && fcDek.classList.contains('gq-active') && !document.getElementById('up-dd-anggota-fc')) {
    var aktif = bacaSiswaAktif();
    var boxFc = document.createElement('div');
    boxFc.id = 'up-dd-anggota-fc';
    boxFc.style.cssText = 'background:rgba(255,255,255,.16);border-radius:14px;padding:8px 10px;margin-bottom:10px;';
    boxFc.innerHTML = '<div style="font-size:11px;font-weight:800;color:#e0e7ff;margin-bottom:4px;">🧑‍🎓 Siswa yang Sedang Belajar Flashcard:</div><select id="up-sel-fc-siswa" style="width:100%;padding:9px 10px;border-radius:10px;border:none;font-weight:800;font-size:13px;color:#1e1b4b;">' + opsiSiswa + '</select>';
    var kepala = fcDek.querySelector('div');
    if (kepala && kepala.nextSibling) fcDek.insertBefore(boxFc, kepala.nextSibling);
    var selFc = boxFc.querySelector('#up-sel-fc-siswa');
    if (aktif && aktif.nama) selFc.value = aktif.nama + '||' + (aktif.kelas || '');
    selFc.onchange = function () {
      if (!selFc.value) { setSiswaAktif(null); return; }
      var p = selFc.value.split('||');
      setSiswaAktif({ nama: p, kelas: p || '' });
    };
  }
}

setInterval(function () {
  if (typeof window.polesKartuTambahan === 'function') window.polesKartuTambahan();
  sinkronDropdownAnggota();
}, 400);
/* ===== PERBAIKAN ANGGOTA KELAS (NAMA & RAPOR KUIS + FLASHCARD) ===== */
(function () {
  function normFix(s) {
    return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function escFix(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 1. Perbaiki Dropdown Kuis & Flashcard agar Nama dan Kelas terpisah benar */
  setInterval(function () {
    var selKuis = document.getElementById('up-dd-anggota-kuis');
    if (selKuis && !selKuis.dataset.fix1) {
      selKuis.dataset.fix1 = '1';
      selKuis.onchange = function () {
        var inpNama = document.getElementById('gq-name');
        var inpKelas = document.getElementById('gq-kelas');
        if (!selKuis.value) return;
        var p = selKuis.value.split('||');
        var nama = p[0] || '';
        var kelas = p[1] || '';
        if (inpNama) inpNama.value = nama;
        if (inpKelas) inpKelas.value = kelas;
        window._namaSiswaAktif = nama;
        window._kelasSiswaAktif = kelas;
        localStorage.setItem('gq_siswa_aktif_v1', JSON.stringify({ nama: nama, kelas: kelas }));
      };
    }

    var selFc = document.getElementById('up-sel-fc-siswa');
    if (selFc && !selFc.dataset.fix1) {
      selFc.dataset.fix1 = '1';
      selFc.onchange = function () {
        if (!selFc.value) {
          localStorage.removeItem('gq_siswa_aktif_v1');
          return;
        }
        var p = selFc.value.split('||');
        localStorage.setItem('gq_siswa_aktif_v1', JSON.stringify({ nama: p[0] || '', kelas: p[1] || '' }));
      };
    }
  }, 300);

  /* 2. Tangkap klik tombol Lagi / Sulit / Baik / Mudah di layar Flashcard */
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest('#gq-fc-belajar button');
    if (!btn) return;
    var oc = btn.getAttribute('onclick') || '';
    var m = oc.match(/Flashcard\.nilai\((\d)\)/);
    if (!m) return;

    var aktif = null;
    try { aktif = JSON.parse(localStorage.getItem('gq_siswa_aktif_v1') || 'null'); } catch (err) {}
    if (!aktif || !aktif.nama) return;

    try {
      var logs = JSON.parse(localStorage.getItem('gq_fc_anggota_log_v1') || '[]');
      logs.push({
        namaKey: normFix(aktif.nama),
        nama: aktif.nama,
        kelas: aktif.kelas || '',
        r: parseInt(m[1], 10),
        t: Date.now()
      });
      if (logs.length > 5000) logs = logs.slice(-5000);
      localStorage.setItem('gq_fc_anggota_log_v1', JSON.stringify(logs));
    } catch (err) {}
  }, true);

  /* 3. Perbaiki pembacaan data Rapor Kuis & Flashcard per Anggota */
  window.bukaRaporAnggotaSiswa = function (namaSiswa, namaKelas) {
    var key = normFix(namaSiswa);
    var statKuis = { siswa: [] };
    try { statKuis = JSON.parse(localStorage.getItem('gq_statistik_semua_siswa_v1') || '{"siswa":[]}'); } catch (e) {}

    /* Cari data siswa (termasuk jika sebelumnya sempat tercatat sebagai "Nama,Kelas") */
    var sesiKuis = [];
    (statKuis.siswa || []).forEach(function (x) {
      if (x && (x.key === key || x.key.indexOf(key + ',') === 0)) {
        sesiKuis = sesiKuis.concat(x.sesi || []);
      }
    });

    var fcLogs = [];
    try { fcLogs = JSON.parse(localStorage.getItem('gq_fc_anggota_log_v1') || '[]'); } catch (e) {}
    var sesiFc = fcLogs.filter(function (x) { return x && x.namaKey === key; });

    var rataNilai = sesiKuis.length
      ? (sesiKuis.reduce(function (a, b) { return a + (Number(b.nilai) || 0); }, 0) / sesiKuis.length).toFixed(1)
      : '–';
    var totalSkor = sesiKuis.reduce(function (a, b) { return a + (Number(b.skor) || 0); }, 0);

    var fcTotal = sesiFc.length;
    var fcLagi = sesiFc.filter(function (x) { return x.r === 1; }).length;
    var fcBaik = sesiFc.filter(function (x) { return x.r >= 3; }).length;
    var fcPct = fcTotal ? Math.round((fcBaik / fcTotal) * 100) + '%' : '–';

    var htmlKuis = sesiKuis.length === 0
      ? '<div style="text-align:center;color:#64748b;padding:18px;font-size:13px;">Belum ada riwayat kuis untuk <b>' + escFix(namaSiswa) + '</b>.</div>'
      : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
          '<div style="background:#eef2ff;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#4338ca;">RATA-RATA NILAI</div><div style="font-size:22px;font-weight:900;">' + rataNilai + '</div></div>' +
          '<div style="background:#fef3c7;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#b45309;">TOTAL MAIN</div><div style="font-size:22px;font-weight:900;">' + sesiKuis.length + 'x</div></div>' +
        '</div>' +
        sesiKuis.slice().reverse().map(function (r) {
          return '<div style="border-bottom:1px solid #e2e8f0;padding:8px 0;font-size:12px;">' +
            '<b>' + escFix(r.judul) + '</b> (' + escFix(r.mapel) + ')<br>' +
            'Nilai: <b style="color:#059669;">' + r.nilai + '</b> • Skor: <b>' + r.skor + '</b> • Benar: ' + r.benar + '/' + r.total +
          '</div>';
        }).join('');

    var htmlFc = fcTotal === 0
      ? '<div style="text-align:center;color:#64748b;padding:18px;font-size:13px;">Belum ada riwayat Flashcard untuk <b>' + escFix(namaSiswa) + '</b>.<br><small>Pilih nama siswa di menu atas layar Flashcard sebelum mulai belajar.</small></div>'
      : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
          '<div style="background:#ccfbf1;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#0f766e;">KARTU DIULAS</div><div style="font-size:22px;font-weight:900;">' + fcTotal + '</div></div>' +
          '<div style="background:#dcfce7;padding:10px;border-radius:12px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#166534;">PENGUASAAN</div><div style="font-size:22px;font-weight:900;">' + fcPct + '</div></div>' +
        '</div>' +
        '<div style="background:#f8fafc;border-radius:12px;padding:10px;font-size:12.5px;line-height:1.6;">' +
          '✅ Jawaban Baik / Mudah: <b>' + fcBaik + ' kartu</b><br>' +
          '🔁 Perlu Diulang (Lagi): <b>' + fcLagi + ' kartu</b>' +
        '</div>';

    var ov = bukaModalU(
      '<div style="text-align:center;margin-bottom:10px;">' +
        '<div style="font-size:32px;">🧑‍🎓</div>' +
        '<div style="font-size:18px;font-weight:900;color:#312e81;">' + escFix(namaSiswa) + '</div>' +
        '<div style="font-size:12px;color:#64748b;">' + escFix(namaKelas) + ' • Skor Kuis: ' + totalSkor + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:12px;">' +
        '<button type="button" id="up-tab-kuis" class="up-btn" style="flex:1;background:#4f46e5;color:#fff;">🎯 Statistik Kuis</button>' +
        '<button type="button" id="up-tab-fc" class="up-btn" style="flex:1;background:#e0e7ff;color:#312e81;">🃏 Statistik Flashcard</button>' +
      '</div>' +
      '<div id="up-pane-kuis">' + htmlKuis + '</div>' +
      '<div id="up-pane-fc" style="display:none;">' + htmlFc + '</div>' +
      '<button type="button" id="up-rapor-tutup" class="up-btn" style="width:100%;margin-top:12px;background:#f1f5f9;color:#475569;">Tutup</button>'
    );

    var tKuis = ov.querySelector('#up-tab-kuis'), tFc = ov.querySelector('#up-tab-fc');
    var pKuis = ov.querySelector('#up-pane-kuis'), pFc = ov.querySelector('#up-pane-fc');
    tKuis.onclick = function () { pKuis.style.display = 'block'; pFc.style.display = 'none'; tKuis.style.background = '#4f46e5'; tKuis.style.color = '#fff'; tFc.style.background = '#e0e7ff'; tFc.style.color = '#312e81'; };
    tFc.onclick = function () { pKuis.style.display = 'none'; pFc.style.display = 'block'; tFc.style.background = '#0d9488'; tFc.style.color = '#fff'; tKuis.style.background = '#e0e7ff'; tKuis.style.color = '#312e81'; };
    ov.querySelector('#up-rapor-tutup').onclick = tutupModalU;
  };
})();
/* ===== PERAPIAN POSISI TOMBOL ANGGOTA & HEADER ===== */
setInterval(function () {
  var home = document.getElementById('gq-home');
  var btnAk = document.getElementById('up-btn-anggota-home');
  if (!home || !btnAk || btnAk.dataset.rapih) return;

  var dashTitle = Array.prototype.slice.call(home.querySelectorAll('div')).find(function (el) {
    return el.children.length === 0 && /Arena Latihan Kuis/i.test(el.textContent || '');
  });

  if (dashTitle && dashTitle.parentNode) {
    btnAk.dataset.rapih = '1';
    btnAk.style.cssText =
      'background:#fbbf24;color:#451a03;border:none;border-radius:999px;' +
      'padding:6px 12px;font-size:12px;font-weight:900;cursor:pointer;' +
      'box-shadow:0 3px 10px rgba(0,0,0,0.2);flex-shrink:0;';

    var baris = document.createElement('div');
    baris.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    dashTitle.parentNode.insertBefore(baris, dashTitle);
    baris.appendChild(dashTitle);
    baris.appendChild(btnAk);
  }
}, 300);
/* ===== DIALOG KONFIRMASI SEBELUM HAPUS ANGGOTA & KELAS ===== */
(function () {
  var K_ANGGOTA = 'gq_anggota_kelas_v1';

  function bukaDialogKonfirmasi(judul, pesan, onYa) {
    var lama = document.getElementById('up-konfirm-hapus-ak');
    if (lama) lama.remove();

    var ov = document.createElement('div');
    ov.id = 'up-konfirm-hapus-ak';
    ov.style.cssText =
      'position:fixed;inset:0;background:rgba(15,23,42,0.82);z-index:100020;' +
      'display:flex;align-items:center;justify-content:center;padding:16px;';

    ov.innerHTML =
      '<div style="background:#fff;color:#1e1b4b;width:100%;max-width:340px;border-radius:22px;padding:20px;text-align:center;box-shadow:0 20px 45px rgba(0,0,0,0.4);">' +
        '<div style="font-size:38px;margin-bottom:6px;">⚠️</div>' +
        '<div style="font-size:18px;font-weight:900;color:#312e81;margin-bottom:6px;">' + judul + '</div>' +
        '<div style="font-size:13px;color:#475569;line-height:1.45;margin-bottom:16px;">' + pesan + '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" id="up-kh-batal" style="flex:1;padding:12px;border:none;border-radius:12px;background:#f1f5f9;color:#475569;font-weight:800;font-size:14px;cursor:pointer;">Batal</button>' +
          '<button type="button" id="up-kh-ya" style="flex:1;padding:12px;border:none;border-radius:12px;background:#dc2626;color:#fff;font-weight:800;font-size:14px;cursor:pointer;">Ya, Hapus</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    ov.querySelector('#up-kh-batal').onclick = function () { ov.remove(); };
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    ov.querySelector('#up-kh-ya').onclick = function () {
      ov.remove();
      onYa();
    };
  }

  function simpanDanRefresh(db) {
    localStorage.setItem(K_ANGGOTA, JSON.stringify(db));
    if (typeof window.bukaLayarAnggotaKelas === 'function') {
      window.bukaLayarAnggotaKelas();
    }
  }

  window.hapusAnggotaSiswa = function (kIdx, sIdx) {
    var db = { kelas: [] };
    try { db = JSON.parse(localStorage.getItem(K_ANGGOTA) || '{"kelas":[]}'); } catch (e) {}
    var k = db.kelas && db.kelas[kIdx];
    var s = k && k.siswa && k.siswa[sIdx];
    if (!s) return;

    bukaDialogKonfirmasi(
      'Hapus Anggota Kelas?',
      'Yakin ingin menghapus <b>' + escU(s.nama) + '</b> dari <b>' + escU(k.nama) + '</b>?',
      function () {
        db.kelas[kIdx].siswa.splice(sIdx, 1);
        simpanDanRefresh(db);
      }
    );
  };

  window.hapusKelasAnggota = function (kIdx) {
    var db = { kelas: [] };
    try { db = JSON.parse(localStorage.getItem(K_ANGGOTA) || '{"kelas":[]}'); } catch (e) {}
    var k = db.kelas && db.kelas[kIdx];
    if (!k) return;

    bukaDialogKonfirmasi(
      'Hapus Kelas?',
      'Kelas <b>' + escU(k.nama) + '</b> beserta <b>' + (k.siswa || []).length + ' siswa</b> di dalamnya akan dihapus. Lanjutkan?',
      function () {
        db.kelas.splice(kIdx, 1);
        simpanDanRefresh(db);
      }
    );
  };
})();
/* ===== BAGIAN A: MESIN STATISTIK LENGKAP ANGGOTA KELAS ===== */
window._AK_STAT = {
  norm: function (s) {
    return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  },
  esc: function (t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  },
  durasi: function (detik) {
    var s = Math.max(0, Math.round(Number(detik) || 0));
    if (s < 60) return s + ' dtk';
    var m = Math.floor(s / 60), sisa = s % 60;
    return m + ' mnt' + (sisa ? ' ' + sisa + ' dtk' : '');
  },
  predikat: function (n) {
    if (n >= 90) return { h: 'A', k: 'Sangat Baik', bg: '#dcfce7', c: '#166534' };
    if (n >= 80) return { h: 'B', k: 'Baik', bg: '#dbeafe', c: '#1e40af' };
    if (n >= 70) return { h: 'C', k: 'Cukup', bg: '#fef3c7', c: '#92400e' };
    return { h: 'D', k: 'Perlu Bimbingan', bg: '#fee2e2', c: '#991b1b' };
  },
  ambilSemuaData: function () {
    var statKuis = { siswa: [] }, fcLogs = [], anggota = { kelas: [] };
    try { statKuis = JSON.parse(localStorage.getItem('gq_statistik_semua_siswa_v1') || '{"siswa":[]}'); } catch (e) {}
    try { fcLogs = JSON.parse(localStorage.getItem('gq_fc_anggota_log_v1') || '[]'); } catch (e) {}
    try { anggota = JSON.parse(localStorage.getItem('gq_anggota_kelas_v1') || '{"kelas":[]}'); } catch (e) {}
    return { kuis: statKuis.siswa || [], fc: fcLogs, anggota: anggota.kelas || [] };
  },
  daftarDekDanSubdek: function (sesiList) {
    var mapelMap = {}, subMap = {};
    (typeof daftarPaket !== 'undefined' ? daftarPaket : []).forEach(function (p) {
      var m = (p.mapel || 'Umum').trim();
      if (m) mapelMap[m] = true;
      if (m && p.subdek) {
        subMap[m] = subMap[m] || {};
        subMap[m][p.subdek] = true;
      }
    });
    (sesiList || []).forEach(function (r) {
      if (r.mapel) mapelMap[r.mapel] = true;
      if (r.mapel && r.subdek) {
        subMap[r.mapel] = subMap[r.mapel] || {};
        subMap[r.mapel][r.subdek] = true;
      }
    });
    return { mapel: Object.keys(mapelMap).sort(), sub: subMap };
  },
  hitungSiswa: function (namaSiswa, filterMapel, filterSubdek) {
    var db = this.ambilSemuaData();
    var key = this.norm(namaSiswa);
    var semuaSesi = [];
    db.kuis.forEach(function (x) {
      if (x && (x.key === key || x.key.indexOf(key + ',') === 0)) {
        semuaSesi = semuaSesi.concat(x.sesi || []);
      }
    });

    var sesiTersaring = semuaSesi.filter(function (r) {
      if (filterMapel && (r.mapel || 'Umum') !== filterMapel) return false;
      if (filterSubdek) {
        var sub = String(r.subdek || '');
        if (sub !== filterSubdek && sub.indexOf(filterSubdek + '/') !== 0) return false;
      }
      return true;
    });

    var jmlSesi = sesiTersaring.length;
    var sumNilai = 0, sumSkor = 0, sumBenar = 0, sumTotal = 0, sumDurasi = 0, sumRataWkt = 0;
    sesiTersaring.forEach(function (r) {
      sumNilai += Number(r.nilai) || 0;
      sumSkor += Number(r.skor) || 0;
      sumBenar += Number(r.benar) || 0;
      sumTotal += Number(r.total) || 0;
      sumDurasi += Number(r.durasi) || 0;
      sumRataWkt += Number(r.rataWaktu) || 0;
    });

    var rataNilai = jmlSesi ? (sumNilai / jmlSesi) : 0;
    var akurasi = sumTotal ? Math.round((sumBenar / sumTotal) * 100) : (jmlSesi ? Math.round(rataNilai) : 0);
    var kecepatan = jmlSesi ? (sumRataWkt / jmlSesi) : 0;

    var sesiFc = db.fc.filter(function (x) { return x && x.namaKey === key; });
    var fcTotal = sesiFc.length;
    var fcLagi = sesiFc.filter(function (x) { return x.r === 1; }).length;
    var fcSulit = sesiFc.filter(function (x) { return x.r === 2; }).length;
    var fcBaik = sesiFc.filter(function (x) { return x.r === 3; }).length;
    var fcMudah = sesiFc.filter(function (x) { return x.r === 4; }).length;
    var fcKuasai = fcTotal ? Math.round(((fcBaik + fcMudah) / fcTotal) * 100) : 0;

    return {
      semuaSesi: semuaSesi,
      sesi: sesiTersaring,
      jmlSesi: jmlSesi,
      rataNilai: rataNilai,
      totalSkor: sumSkor,
      akurasi: akurasi,
      totalDurasi: sumDurasi,
      kecepatan: kecepatan,
      fc: { total: fcTotal, lagi: fcLagi, sulit: fcSulit, baik: fcBaik, mudah: fcMudah, kuasai: fcKuasai, logs: sesiFc }
    };
  }
};
/* ===== BAGIAN B: LEADERBOARD KELAS ALA EXCEL ===== */
(function () {
  var S = window._AK_STAT;
  var stateLb = { kIdx: 0, mapel: '', subdek: '', sortBy: 'nilai', arah: 'desc' };

  window.bukaLeaderboardKelas = function (kIdx) {
    stateLb.kIdx = kIdx;
    stateLb.mapel = '';
    stateLb.subdek = '';
    stateLb.sortBy = 'nilai';
    stateLb.arah = 'desc';
    renderLeaderboardModal();
  };

  function renderLeaderboardModal() {
    var db = S.ambilSemuaData();
    var k = db.anggota[stateLb.kIdx];
    if (!k) return;

    var struktur = S.daftarDekDanSubdek([]);
    var subsAktif = (stateLb.mapel && struktur.sub[stateLb.mapel]) ? Object.keys(struktur.sub[stateLb.mapel]).sort() : [];

    var barisSiswa = (k.siswa || []).map(function (s) {
      var st = S.hitungSiswa(s.nama, stateLb.mapel, stateLb.subdek);
      return { nama: s.nama, st: st };
    });

    /* Urutkan ala Excel */
    var pengali = stateLb.arah === 'asc' ? 1 : -1;
    barisSiswa.sort(function (a, b) {
      var va = 0, vb = 0;
      if (stateLb.sortBy === 'nilai') { va = a.st.rataNilai; vb = b.st.rataNilai; }
      else if (stateLb.sortBy === 'skor') { va = a.st.totalSkor; vb = b.st.totalSkor; }
      else if (stateLb.sortBy === 'akurasi') { va = a.st.akurasi; vb = b.st.akurasi; }
      else if (stateLb.sortBy === 'cepat') {
        va = a.st.jmlSesi ? a.st.kecepatan : 999999;
        vb = b.st.jmlSesi ? b.st.kecepatan : 999999;
      } else if (stateLb.sortBy === 'fc') { va = a.st.fc.total; vb = b.st.fc.total; }
      else if (stateLb.sortBy === 'nama') { return a.nama.localeCompare(b.nama, 'id') * pengali; }
      if (va !== vb) return (va - vb) * pengali;
      return a.nama.localeCompare(b.nama, 'id');
    });

    var listHtml = barisSiswa.length === 0
      ? '<div style="text-align:center;color:#64748b;padding:18px;">Belum ada siswa di kelas ini.</div>'
      : barisSiswa.map(function (item, i) {
          var st = item.st;
          var medali = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : '#' + (i + 1)));
          var nilaiTampil = st.jmlSesi ? st.rataNilai.toFixed(1) : '–';
          var subInfo = 'Skor: <b>' + st.totalSkor + '</b> • Akurasi: <b>' + st.akurasi + '%</b> • ' +
            (st.jmlSesi ? st.kecepatan.toFixed(1) + ' dtk/soal' : 'Belum kuis') +
            ' • 🃏 ' + st.fc.total + ' kartu';
          return '<div onclick="bukaRaporAnggotaSiswa(\'' + S.esc(item.nama) + '\',\'' + S.esc(k.nama) + '\')" ' +
            'style="display:flex;align-items:center;gap:10px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px;margin-bottom:7px;cursor:pointer;">' +
            '<div style="font-size:17px;font-weight:900;min-width:30px;text-align:center;color:#4338ca;">' + medali + '</div>' +
            '<div style="flex:1;min-width:0;">' +
              '<div style="font-weight:900;font-size:13.5px;color:#1e1b4b;">' + S.esc(item.nama) + '</div>' +
              '<div style="font-size:11px;color:#64748b;line-height:1.4;">' + subInfo + '</div>' +
            '</div>' +
            '<div style="text-align:right;flex-shrink:0;">' +
              '<div style="font-size:17px;font-weight:900;color:#059669;">' + nilaiTampil + '</div>' +
              '<div style="font-size:10px;color:#64748b;font-weight:700;">Nilai</div>' +
            '</div>' +
          '</div>';
        }).join('');

    var ov = bukaModalU(
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<div><div style="font-size:17px;font-weight:900;color:#312e81;">🏆 Leaderboard ' + S.esc(k.nama) + '</div>' +
        '<div style="font-size:11px;color:#64748b;">Ketuk nama siswa untuk membuka rapor detail</div></div>' +
      '</div>' +
      '<div style="background:#eef2ff;padding:10px;border-radius:14px;margin-bottom:10px;">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">' +
          '<select id="lb-f-mapel" class="up-in" style="margin:0;padding:8px;font-size:12px;">' +
            '<option value="">Semua Dek Utama</option>' +
            struktur.mapel.map(function (m) { return '<option value="' + S.esc(m) + '"' + (m === stateLb.mapel ? ' selected' : '') + '>' + S.esc(m) + '</option>'; }).join('') +
          '</select>' +
          '<select id="lb-f-sub" class="up-in" style="margin:0;padding:8px;font-size:12px;">' +
            '<option value="">Semua Subdek</option>' +
            subsAktif.map(function (sb) { return '<option value="' + S.esc(sb) + '"' + (sb === stateLb.subdek ? ' selected' : '') + '>' + S.esc(sb.replace(/\//g, ' › ')) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div style="display:flex;gap:6px;">' +
          '<select id="lb-sort-by" class="up-in" style="margin:0;padding:8px;font-size:12px;flex:1;">' +
            '<option value="nilai"' + (stateLb.sortBy === 'nilai' ? ' selected' : '') + '>Urut: Rata-rata Nilai</option>' +
            '<option value="skor"' + (stateLb.sortBy === 'skor' ? ' selected' : '') + '>Urut: Total Skor Poin</option>' +
            '<option value="akurasi"' + (stateLb.sortBy === 'akurasi' ? ' selected' : '') + '>Urut: Akurasi (%)</option>' +
            '<option value="cepat"' + (stateLb.sortBy === 'cepat' ? ' selected' : '') + '>Urut: Waktu per Soal (dtk)</option>' +
            '<option value="fc"' + (stateLb.sortBy === 'fc' ? ' selected' : '') + '>Urut: Kartu Flashcard</option>' +
            '<option value="nama"' + (stateLb.sortBy === 'nama' ? ' selected' : '') + '>Urut: Nama Abjad (A-Z)</option>' +
          '</select>' +
          '<button type="button" id="lb-arah-btn" class="up-btn" style="padding:8px 12px;font-size:12px;background:#4f46e5;color:#fff;">' +
            (stateLb.arah === 'desc' ? '⬇️ Tinggi→Rendah' : '⬆️ Rendah→Tinggi') +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div style="max-height:48vh;overflow-y:auto;">' + listHtml + '</div>' +
      '<button type="button" id="lb-tutup" class="up-btn" style="width:100%;margin-top:10px;background:#f1f5f9;color:#475569;">Tutup</button>'
    );

    ov.querySelector('#lb-f-mapel').onchange = function () { stateLb.mapel = this.value; stateLb.subdek = ''; renderLeaderboardModal(); };
    ov.querySelector('#lb-f-sub').onchange = function () { stateLb.subdek = this.value; renderLeaderboardModal(); };
    ov.querySelector('#lb-sort-by').onchange = function () {
      stateLb.sortBy = this.value;
      stateLb.arah = (this.value === 'cepat' || this.value === 'nama') ? 'asc' : 'desc';
      renderLeaderboardModal();
    };
    ov.querySelector('#lb-arah-btn').onclick = function () { stateLb.arah = stateLb.arah === 'desc' ? 'asc' : 'desc'; renderLeaderboardModal(); };
    ov.querySelector('#lb-tutup').onclick = tutupModalU;
  }
})();
/* ===== BAGIAN C: RAPOR DETAIL PER ANGGOTA KELAS ===== */
(function () {
  var S = window._AK_STAT;
  var stateRapor = { nama: '', kelas: '', mapel: '', subdek: '', tab: 'kuis' };

  window.bukaRaporAnggotaSiswa = function (namaSiswa, namaKelas) {
    stateRapor = { nama: namaSiswa, kelas: namaKelas, mapel: '', subdek: '', tab: 'kuis' };
    renderRaporDetail();
  };

  function renderRaporDetail() {
    var nama = stateRapor.nama, kelas = stateRapor.kelas;
    var st = S.hitungSiswa(nama, stateRapor.mapel, stateRapor.subdek);
    var struktur = S.daftarDekDanSubdek(st.semuaSesi);
    var subsAktif = (stateRapor.mapel && struktur.sub[stateRapor.mapel]) ? Object.keys(struktur.sub[stateRapor.mapel]).sort() : [];
    var pr = S.predikat(Math.round(st.rataNilai));

    /* Kelompokkan hasil per Dek Utama */
    var perDek = {};
    st.sesi.forEach(function (r) {
      var m = r.mapel || 'Umum';
      if (!perDek[m]) perDek[m] = { nama: m, sumNilai: 0, count: 0, list: [] };
      perDek[m].sumNilai += Number(r.nilai) || 0;
      perDek[m].count++;
      perDek[m].list.push(r);
    });

    var dekCardsHtml = Object.keys(perDek).sort().map(function (m) {
      var g = perDek[m];
      var rata = Math.round(g.sumNilai / g.count);
      var warna = rata >= 85 ? '#22c55e' : (rata >= 70 ? '#f59e0b' : '#ef4444');
      var rincianSub = g.list.slice().reverse().map(function (r) {
        var jalur = r.subdek ? ('📂 ' + S.esc(r.subdek.replace(/\//g, ' › ')) + ' › ') : '';
        var tgl = r.tanggal ? new Date(r.tanggal).toLocaleDateString('id-ID') : '';
        return '<div style="border-top:1px solid #f1f5f9;padding:6px 0;font-size:11.5px;display:flex;justify-content:space-between;gap:6px;">' +
          '<div style="min-width:0;">' +
            '<div style="font-weight:800;color:#1e1b4b;">' + S.esc(r.judul) + '</div>' +
            '<div style="color:#64748b;font-size:10.5px;">' + jalur + tgl + ' • Benar ' + r.benar + '/' + r.total + ' (' + S.durasi(r.durasi) + ')</div>' +
          '</div>' +
          '<div style="text-align:right;flex-shrink:0;">' +
            '<div style="font-weight:900;color:' + (r.nilai >= 70 ? '#059669' : '#dc2626') + ';">Nilai ' + r.nilai + '</div>' +
            '<div style="font-size:10px;color:#d97706;font-weight:700;">Skor ' + r.skor + '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      return '<div style="border:1.5px solid #e0e7ff;border-radius:14px;padding:10px;margin-bottom:8px;background:#fff;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
          '<b style="font-size:13px;color:#312e81;">📁 ' + S.esc(m) + '</b>' +
          '<span style="font-size:12px;font-weight:900;color:' + warna + ';">Rata-rata: ' + rata + '</span>' +
        '</div>' +
        '<div style="height:7px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:6px;">' +
          '<div style="height:100%;width:' + rata + '%;background:' + warna + ';"></div>' +
        '</div>' +
        rincianSub +
      '</div>';
    }).join('');

    var htmlKuis = st.jmlSesi === 0
      ? '<div style="text-align:center;color:#64748b;padding:18px;font-size:13px;">Belum ada data kuis pada filter ini.</div>'
      : '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;text-align:center;">' +
          '<div style="background:#eef2ff;padding:8px 4px;border-radius:12px;"><div style="font-size:10px;font-weight:800;color:#4338ca;">NILAI RATA2</div><div style="font-size:18px;font-weight:900;">' + st.rataNilai.toFixed(1) + '</div><div style="font-size:10px;font-weight:800;color:' + pr.c + ';">Predikat ' + pr.h + '</div></div>' +
          '<div style="background:#dcfce7;padding:8px 4px;border-radius:12px;"><div style="font-size:10px;font-weight:800;color:#166534;">AKURASI</div><div style="font-size:18px;font-weight:900;">' + st.akurasi + '%</div><div style="font-size:10px;color:#166534;">' + st.jmlSesi + 'x main</div></div>' +
          '<div style="background:#fef3c7;padding:8px 4px;border-radius:12px;"><div style="font-size:10px;font-weight:800;color:#92400e;">WAKTU & SKOR</div><div style="font-size:14px;font-weight:900;">' + S.durasi(st.totalDurasi) + '</div><div style="font-size:10px;color:#92400e;">' + st.totalSkor + ' poin</div></div>' +
        '</div>' +
        '<div style="max-height:36vh;overflow-y:auto;">' + dekCardsHtml + '</div>';

    var fc = st.fc;
    var htmlFc = fc.total === 0
      ? '<div style="text-align:center;color:#64748b;padding:18px;font-size:13px;">Belum ada aktivitas Flashcard untuk siswa ini.</div>'
      : '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;text-align:center;">' +
          '<div style="background:#ccfbf1;padding:10px;border-radius:12px;"><div style="font-size:10.5px;font-weight:800;color:#0f766e;">TOTAL DIULAS</div><div style="font-size:22px;font-weight:900;">' + fc.total + '</div></div>' +
          '<div style="background:#dcfce7;padding:10px;border-radius:12px;"><div style="font-size:10.5px;font-weight:800;color:#166534;">TINGKAT HAFAL</div><div style="font-size:22px;font-weight:900;">' + fc.kuasai + '%</div></div>' +
        '</div>' +
        '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px;font-size:12.5px;line-height:1.8;">' +
          '🔵 <b>Mudah:</b> ' + fc.mudah + ' kartu<br>' +
          '🟢 <b>Baik:</b> ' + fc.baik + ' kartu<br>' +
          '🟠 <b>Sulit:</b> ' + fc.sulit + ' kartu<br>' +
          '🔴 <b>Lagi (Perlu diulang):</b> ' + fc.lagi + ' kartu' +
        '</div>';

    var ov = bukaModalU(
      '<div style="text-align:center;margin-bottom:8px;">' +
        '<div style="font-size:18px;font-weight:900;color:#312e81;">🧑‍🎓 ' + S.esc(nama) + '</div>' +
        '<div style="font-size:11.5px;color:#64748b;">Kelas ' + S.esc(kelas) + '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;">' +
        '<select id="rp-f-mapel" class="up-in" style="margin:0;padding:8px;font-size:12px;">' +
          '<option value="">Semua Dek Utama</option>' +
          struktur.mapel.map(function (m) { return '<option value="' + S.esc(m) + '"' + (m === stateRapor.mapel ? ' selected' : '') + '>' + S.esc(m) + '</option>'; }).join('') +
        '</select>' +
        '<select id="rp-f-sub" class="up-in" style="margin:0;padding:8px;font-size:12px;">' +
          '<option value="">Semua Subdek</option>' +
          subsAktif.map(function (sb) { return '<option value="' + S.esc(sb) + '"' + (sb === stateRapor.subdek ? ' selected' : '') + '>' + S.esc(sb.replace(/\//g, ' › ')) + '</option>'; }).join('') +
        '</select>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
        '<button type="button" id="rp-tab-k" class="up-btn" style="flex:1;padding:9px;background:' + (stateRapor.tab === 'kuis' ? '#4f46e5;color:#fff' : '#e0e7ff;color:#312e81') + ';">🎯 Statistik Kuis</button>' +
        '<button type="button" id="rp-tab-f" class="up-btn" style="flex:1;padding:9px;background:' + (stateRapor.tab === 'fc' ? '#0d9488;color:#fff' : '#e0e7ff;color:#312e81') + ';">🃏 Flashcard</button>' +
      '</div>' +
      (stateRapor.tab === 'kuis' ? htmlKuis : htmlFc) +
      '<div style="display:flex;gap:8px;margin-top:12px;">' +
        '<button type="button" id="rp-salin" class="up-btn" style="flex:1;background:#0d9488;color:#fff;">📋 Salin WA</button>' +
        '<button type="button" id="rp-tutup" class="up-btn" style="flex:0.7;background:#f1f5f9;color:#475569;">Tutup</button>' +
      '</div>'
    );

    ov.querySelector('#rp-f-mapel').onchange = function () { stateRapor.mapel = this.value; stateRapor.subdek = ''; renderRaporDetail(); };
    ov.querySelector('#rp-f-sub').onchange = function () { stateRapor.subdek = this.value; renderRaporDetail(); };
    ov.querySelector('#rp-tab-k').onclick = function () { stateRapor.tab = 'kuis'; renderRaporDetail(); };
    ov.querySelector('#rp-tab-f').onclick = function () { stateRapor.tab = 'fc'; renderRaporDetail(); };
    ov.querySelector('#rp-tutup').onclick = tutupModalU;
    ov.querySelector('#rp-salin').onclick = function () {
      var teks = '📘 *RAPOR BELAJAR SISWA*\nNama: ' + nama + ' (Kelas ' + kelas + ')\n' +
        (stateRapor.mapel ? 'Filter: ' + stateRapor.mapel + (stateRapor.subdek ? ' › ' + stateRapor.subdek : '') + '\n' : '') +
        '• Rata-rata Nilai Kuis: ' + (st.jmlSesi ? st.rataNilai.toFixed(1) + ' (Predikat ' + pr.h + ')' : '-') + '\n' +
        '• Akurasi: ' + st.akurasi + '% | Total Skor: ' + st.totalSkor + '\n' +
        '• Flashcard: ' + fc.total + ' kartu diulas (Penguasaan ' + fc.kuasai + '%)';
      if (typeof salinTeksHP === 'function' && salinTeksHP(teks)) { alert('✅ Rapor disalin!'); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(teks).then(function () { alert('✅ Rapor disalin ke papan klip!'); });
    };
  }
})();

/* ===== PERBAIKAN: SARAN ANGGOTA KELAS SAAT MENGETIK NAMA (LAYAR IDENTITAS) ===== */
(function () {
  var KEY_ANGGOTA = 'gq_anggota_kelas_v1';
  var KEY_AKTIF = 'gq_siswa_aktif_v1';
  function norm(t) { return String(t || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function semuaSiswa() {
    var out = [];
    try {
      var d = JSON.parse(localStorage.getItem(KEY_ANGGOTA) || 'null');
      ((d && d.kelas) || []).forEach(function (k) {
        (k.siswa || []).forEach(function (s) { out.push({ nama: s.nama, kelas: k.nama }); });
      });
    } catch (e) { }
    return out;
  }
  function pilih(item) {
    var inpNama = document.getElementById('gq-name');
    var inpKelas = document.getElementById('gq-kelas');
    if (inpNama) inpNama.value = item.nama;
    if (inpKelas) inpKelas.value = item.kelas;
    window._namaSiswaAktif = item.nama;
    window._kelasSiswaAktif = item.kelas;
    try { localStorage.setItem(KEY_AKTIF, JSON.stringify({ nama: item.nama, kelas: item.kelas })); } catch (e) { }
    var sel = document.getElementById('up-dd-anggota-kuis');
    if (sel) sel.value = item.nama + '||' + item.kelas;
    sembunyi();
  }
  var kotak = null;
  function sembunyi() { if (kotak) kotak.style.display = 'none'; }
  function pastikanKotak(inp) {
    if (kotak && kotak.parentNode) return kotak;
    var induk = inp.parentNode;
    if (window.getComputedStyle(induk).position === 'static') induk.style.position = 'relative';
    kotak = document.createElement('div');
    kotak.id = 'gq-saran-anggota';
    kotak.style.cssText = 'display:none;position:absolute;z-index:60;background:#fff;border:2px solid #c7d2fe;border-radius:14px;box-shadow:0 10px 24px rgba(30,27,75,.28);max-height:210px;overflow-y:auto;-webkit-overflow-scrolling:touch;';
    induk.appendChild(kotak);
    return kotak;
  }
  function tampilkan() {
    var inp = document.getElementById('gq-name');
    if (!inp) return;
    var q = norm(inp.value);
    var daftar = semuaSiswa().filter(function (x) { return !q || norm(x.nama).indexOf(q) !== -1; });
    /* kalau yang diketik sudah persis sama dengan satu anggota, tutup saja */
    if (daftar.length === 1 && norm(daftar[0].nama) === q) { sembunyi(); return; }
    if (!daftar.length) { sembunyi(); return; }
    var box = pastikanKotak(inp);
    box.style.left = inp.offsetLeft + 'px';
    box.style.top = (inp.offsetTop + inp.offsetHeight + 2) + 'px';
    box.style.width = inp.offsetWidth + 'px';
    box.innerHTML = '';
    daftar.slice(0, 20).forEach(function (item) {
      var row = document.createElement('div');
      row.style.cssText = 'padding:10px 12px;font-size:14px;font-weight:700;color:#312e81;border-bottom:1px solid #eef2ff;cursor:pointer;display:flex;justify-content:space-between;gap:8px;';
      row.innerHTML = '<span>' + esc(item.nama) + '</span><span style="font-size:12px;color:#6366f1;">' + esc(item.kelas) + '</span>';
      var ambil = function (ev) { ev.preventDefault(); pilih(item); };
      row.addEventListener('mousedown', ambil);
      row.addEventListener('touchstart', ambil, { passive: false });
      box.appendChild(row);
    });
    box.style.display = 'block';
  }
  function pasang() {
    var inp = document.getElementById('gq-name');
    if (!inp || inp.dataset.saranAnggota) return;
    inp.dataset.saranAnggota = '1';
    inp.addEventListener('focus', tampilkan);
    inp.addEventListener('input', tampilkan);
    inp.addEventListener('blur', function () { setTimeout(sembunyi, 200); });
  }

  /* Dropdown "Pilih dari Anggota Kelas" tadinya hanya dibuat sekali, jadi anggota yang
     ditambahkan sesudahnya tidak pernah muncul. Sekarang isinya disegarkan otomatis. */
  var sigTerakhir = null;
  function segarkanDropdown() {
    var sel = document.getElementById('up-dd-anggota-kuis');
    if (!sel) return;
    var data = semuaSiswa();
    var sig = JSON.stringify(data);
    if (sig === sigTerakhir && sel.dataset.sinkron === '1') return;
    sigTerakhir = sig;
    var nilaiLama = sel.value;
    var html = '<option value="">— Pilih dari Anggota Kelas (atau ketik manual) —</option>';
    var perKelas = {}, urut = [];
    data.forEach(function (x) {
      if (!perKelas[x.kelas]) { perKelas[x.kelas] = []; urut.push(x.kelas); }
      perKelas[x.kelas].push(x);
    });
    urut.forEach(function (kn) {
      html += '<optgroup label="🏫 ' + esc(kn) + '">' + perKelas[kn].map(function (x) {
        return '<option value="' + esc(x.nama + '||' + x.kelas) + '">' + esc(x.nama) + ' (' + esc(x.kelas) + ')</option>';
      }).join('') + '</optgroup>';
    });
    sel.innerHTML = html;
    sel.dataset.sinkron = '1';
    if (nilaiLama) sel.value = nilaiLama;
  }

  setInterval(function () { pasang(); segarkanDropdown(); }, 400);
})();


/* =========================================================
   DAD • PENGATURAN TAMPILAN (MODE TERANG / GELAP)
   Terintegrasi ke laci ⚙️ Pengaturan yang sudah ada di bahasa.js.
   Preferensi memakai kunci tersendiri dan tidak menyentuh data kuis.
   ========================================================= */
(function () {
  'use strict';
  var KEY_TEMA = 'gq_tema_tampilan';
  var percobaan = 0;

  function bacaTema() {
    try { return localStorage.getItem(KEY_TEMA) === 'dark' ? 'dark' : 'light'; }
    catch (e) { return 'light'; }
  }

  function perbaruiPilihanTema(tema) {
    var area = document.getElementById('gq-theme-settings');
    if (!area) return;
    var tombol = area.querySelectorAll('[data-gq-tema]');
    for (var i = 0; i < tombol.length; i++) {
      var aktif = tombol[i].getAttribute('data-gq-tema') === tema;
      tombol[i].setAttribute('aria-pressed', aktif ? 'true' : 'false');
      tombol[i].classList.toggle('st-tema-on', aktif);
    }
    var status = area.querySelector('.gq-theme-status');
    if (status) status.textContent = tema === 'dark' ? 'Mode gelap sedang digunakan' : 'Mode terang sedang digunakan';
  }

  function terapkanTema(tema, simpan) {
    tema = tema === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', tema);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', tema === 'dark' ? '#0b1220' : '#312e81');
    if (simpan !== false) {
      try { localStorage.setItem(KEY_TEMA, tema); } catch (e) {}
    }
    perbaruiPilihanTema(tema);
    return tema;
  }

  function pasangPilihanTema() {
    var laci = document.querySelector('#gq-setelan .st-laci');
    if (!laci) {
      if (percobaan++ < 40) setTimeout(pasangPilihanTema, 100);
      return;
    }
    if (document.getElementById('gq-theme-settings')) {
      perbaruiPilihanTema(bacaTema());
      return;
    }

    var bagian = document.createElement('section');
    bagian.id = 'gq-theme-settings';
    bagian.className = 'st-tema';
    bagian.innerHTML =
      '<div class="st-label">🎨 Tampilan aplikasi</div>' +
      '<div class="st-tema-pilihan">' +
        '<button type="button" class="st-tema-btn" data-gq-tema="light" aria-pressed="false">☀️ Terang</button>' +
        '<button type="button" class="st-tema-btn" data-gq-tema="dark" aria-pressed="false">🌙 Gelap</button>' +
      '</div>' +
      '<div class="st-hint gq-theme-status" aria-live="polite"></div>';
    laci.appendChild(bagian);

    bagian.addEventListener('click', function (e) {
      var tombol = e.target.closest('[data-gq-tema]');
      if (!tombol) return;
      terapkanTema(tombol.getAttribute('data-gq-tema'), true);
    });
    perbaruiPilihanTema(bacaTema());
  }

  function mulaiPengaturanTema() {
    terapkanTema(bacaTema(), false);
    pasangPilihanTema();
  }

  window.gqAturTema = terapkanTema;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mulaiPengaturanTema, { once: true });
  } else {
    mulaiPengaturanTema();
  }
})();

/* =====================================================================
   PROFIL PEMILIK (menu ⚙️ Pengaturan) + TUKAR POSISI TOMBOL BERANDA KUIS
   - Tombol "Lv / Profil & Rapor Belajar" dipindah ke Pengaturan, namanya jadi "Profil"
   - Profil = pemilik utama, otomatis terhubung ke Anggota Kelas (ditandai ⭐ Saya)
   - Beranda kuis: Rapor pindah ke kiri atas, Anggota ke kanan atas
   ===================================================================== */
(function () {
  const KP = 'gq_profil_pemilik_v1', $ = id => document.getElementById(id);
  const AV = ['🧑‍🎓', '👦', '👧', '🦊', '🐼', '🦁', '🐯', '🦉', '🚀', '⚽', '🎨', '🌟'];
  const bacaP = () => { try { return JSON.parse(localStorage.getItem(KP)) || {}; } catch (e) { return {}; } };
  const simpanP = p => localStorage.setItem(KP, JSON.stringify(p));
  const dn = t => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5);
  const rata = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
  const bacaJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };

  /* ---------- CSS: tukar posisi + animasi sederhana ---------- */
  const st = document.createElement('style');
  st.textContent =
    '#btn-profil-siswa{display:none!important}' +
    '.pf-bar{height:9px;background:#e2e8f0;border-radius:99px;overflow:hidden}' +
    '.pf-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#4f46e5,#ec4899);transition:width .7s cubic-bezier(.2,.8,.2,1)}' +
    '.pf-av{font-size:22px;width:40px;height:40px;flex:none;border:2px solid #e2e8f0;border-radius:12px;background:#fff;padding:0}' +
    '.pf-av.on{border-color:#4f46e5;background:#eef2ff;animation:pf-pop .25s ease-out}' +
    '.pf-lc{border-radius:12px;padding:8px 2px;text-align:center;font-size:10.5px;font-weight:800;background:#f1f5f9;color:#94a3b8;filter:grayscale(1);opacity:.7}' +
    '.pf-lc.ok{background:#fef3c7;color:#92400e;filter:none;opacity:1;animation:pf-in .3s ease-out backwards}' +
    '.pf-tag{background:#fef3c7;color:#92400e;font-size:10px;font-weight:900;padding:2px 7px;border-radius:999px;margin-left:4px}' +
    '@keyframes pf-pop{50%{transform:scale(1.18)}}@keyframes pf-in{from{opacity:0;transform:translateY(8px)}}' +
    '@media(prefers-reduced-motion:reduce){.pf-bar i,.pf-av.on,.pf-lc{animation:none;transition:none}}' +
    /* Mode gelap: teks profil lebih terang & kotak terang jadi gelap */
    (() => { const M = 'html[data-theme="dark"] .up-modal-box:has(#pf-avbesar) ';
      return M + 'div[style*="color:#312e81"]{color:#c4b5fd!important}' +
        M + 'div[style*="color:#475569"],' + M + 'div[style*="color:#64748b"]{color:#cbd5e1!important}' +
        M + 'div[style*="background:#f8fafc"],' + M + 'div[style*="background:#f1f5f9"],' + M + 'div[style*="background:#eef2ff"],' +
        M + 'div[style*="background:#dcfce7"],' + M + 'div[style*="background:#ccfbf1"],' + M + '.pf-lc{background:#101b2d!important;color:#e5eaf4!important;border:1px solid #2d3c55}' +
        M + 'div[style*="background:#fef3c7"]:not([style*="color:#92400e"]){background:#101b2d!important;color:#e5eaf4!important;border:1px solid #2d3c55}' +
        M + '.pf-lc.ok{background:#fef3c7!important;color:#92400e!important}' + M + '.pf-lc{color:#94a3b8!important}' +
        M + '.pf-bar{background:#2d3c55}' + M + '.pf-av{background:#101b2d;border-color:#3b4b66}' + M + '.pf-av.on{background:#493477;border-color:#a78bfa}' +
        M + 'b[style*="color:#059669"]{color:#34d399!important}' + M + 'div[style*="border-bottom:1px solid #e2e8f0"]{border-bottom-color:#2d3c55!important}' +
        'html[data-theme="dark"] #st-btn-profil{background:#202d46!important;border-color:#465875!important;color:#e5eaf4!important}' +
        'html[data-theme="dark"] #st-profil-sub{color:#aebbd0!important}'; })();
  document.head.appendChild(st);
  pasangTombolProfilAtas = function () {};
  const lamaBtn = $('btn-profil-siswa'); if (lamaBtn) lamaBtn.remove();

  /* ---------- Hitung statistik pemilik ---------- */
  function hitung(p) {
    const k = normU(p.nama); let s = [];
    bacaJ('gq_statistik_semua_siswa_v1', { siswa: [] }).siswa.forEach(x => { if (k && x && (x.key === k || x.key.indexOf(k + ',') === 0)) s = s.concat(x.sesi || []); });
    const fc = k ? bacaJ('gq_fc_anggota_log_v1', []).filter(x => x && x.namaKey === k) : [];
    const best = {}; s.forEach(r => { best[r.judul] = Math.max(best[r.judul] || 0, r.skor || 0); });
    const xp = Object.values(best).reduce((a, b) => a + b, 0);
    const D = [...new Set(s.map(r => dn(r.tanggal)))].sort((a, b) => a - b);
    let maks = 0, run = 0, streak = 0, x = dn(Date.now());
    D.forEach((v, i) => { run = i && v === D[i - 1] + 1 ? run + 1 : 1; maks = Math.max(maks, run); });
    if (!D.includes(x)) x--;
    while (D.includes(x)) { streak++; x--; }
    const sen = new Date(); sen.setHours(0, 0, 0, 0); sen.setDate(sen.getDate() - (sen.getDay() + 6) % 7);
    const mp = {}; s.forEach(r => { (mp[r.mapel || 'Umum'] = mp[r.mapel || 'Umum'] || []).push(r.nilai || 0); });
    const mapel = Object.keys(mp).map(m => ({ m, n: rata(mp[m]) })).sort((a, b) => b.n - a.n);
    return { s, fc, xp, lv: Math.floor(xp / 500) + 1, rata: rata(s.map(r => r.nilai || 0)), streak, maks, mapel,
      minggu: s.filter(r => r.tanggal >= sen.getTime()).length, sempurna: s.some(r => r.nilai >= 100) };
  }
  const gelarLv = lv => lv >= 10 ? '👑 Maha Guru' : lv >= 6 ? '🌟 Bintang Kelas' : lv >= 3 ? '🚀 Pejuang Ilmu' : '🌱 Pelajar Pemula';

  /* ---------- Hubungkan profil ke Anggota Kelas + jadikan siswa aktif ---------- */
  function hubungkan(p) {
    const db = bacaAnggota(), nk = normU(p.kelas), nm = normU(p.nama); let lama = null;
    db.kelas.forEach(k => (k.siswa || []).forEach(s => { if (s.pemilik) lama = { k, s }; }));
    if (lama && !(normU(lama.k.nama) === nk && normU(lama.s.nama) === nm)) { lama.k.siswa = lama.k.siswa.filter(s => s !== lama.s); lama = null; }
    if (!lama) {
      let k = db.kelas.find(x => normU(x.nama) === nk);
      if (!k) { k = { id: 'ak_' + Date.now(), nama: p.kelas, siswa: [] }; db.kelas.unshift(k); }
      let s = k.siswa.find(x => normU(x.nama) === nm);
      if (!s) { s = { nama: p.nama }; k.siswa.unshift(s); }
      s.pemilik = true;
    }
    simpanAnggota(db);
  }
  function aktifkan(p) {
    setSiswaAktif({ nama: p.nama, kelas: p.kelas });
    window._namaSiswaAktif = p.nama; window._kelasSiswaAktif = p.kelas;
    if ($('gq-name')) $('gq-name').value = p.nama;
    if ($('gq-kelas')) $('gq-kelas').value = p.kelas;
  }

  /* ---------- Modal Profil ---------- */
  window.bukaProfil = function () {
    const p = bacaP(); if (p.nama) hubungkan(p);
    const h = hitung(p), gelar = gelarLv(h.lv), sisa = h.xp % 500;
    let av = p.avatar || AV[0], tgt = p.target || 5;
    const kt = (a, b, c) => `<div style="background:${c};border-radius:12px;padding:8px 2px;text-align:center"><div style="font-size:17px;font-weight:900">${a}</div><div style="font-size:10px;color:#475569;font-weight:700">${b}</div></div>`;
    const jd = t => `<div style="font-size:13px;font-weight:900;color:#312e81;margin:14px 0 6px">${t}</div>`;
    const lc = [['🥇', 'Kuis Pertama', h.s.length >= 1], ['🔟', 'Rajin Main', h.s.length >= 10], ['💯', 'Nilai Sempurna', h.sempurna],
      ['🔥', '3 Hari Beruntun', h.maks >= 3], ['🃏', '50 Kartu Diulas', h.fc.length >= 50], ['🎯', 'Rata-rata ≥ 80', h.s.length >= 5 && h.rata >= 80]];

    const form =
      `<div style="background:#f8fafc;border-radius:14px;padding:12px;margin-top:12px">
        <div style="font-size:13px;font-weight:900;color:#312e81;margin-bottom:8px">✏️ Data Pemilik Profil</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <input id="pf-nama" class="up-in" placeholder="Nama kamu" maxlength="40" value="${escU(p.nama || '')}" style="margin:0">
          <input id="pf-kelas" class="up-in" placeholder="Kelas (mis. 5A)" maxlength="30" value="${escU(p.kelas === 'Kelas Saya' ? '' : p.kelas || '')}" style="margin:0">
        </div>
        <input id="pf-sekolah" class="up-in" placeholder="Sekolah (opsional)" maxlength="60" value="${escU(p.sekolah || '')}" style="margin:8px 0">
        <div style="display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px">${AV.map(a => `<button type="button" class="pf-av${a === av ? ' on' : ''}">${a}</button>`).join('')}</div>
        <div style="font-size:11px;color:#64748b;line-height:1.4;margin-bottom:8px">Profil ini terhubung otomatis ke <b>Anggota Kelas</b> (ditandai ⭐ Saya) dan dipakai sebagai siswa aktif saat kuis & flashcard.</div>
        <button type="button" id="pf-simpan" class="up-btn" style="width:100%;background:#4f46e5;color:#fff">💾 Simpan Profil</button>
      </div>`;

    const stat =
      `<div style="background:#f1f5f9;border-radius:14px;padding:10px;margin-top:12px">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#475569;margin-bottom:5px"><span>Level ${h.lv} → ${h.lv + 1}</span><span>${sisa} / 500 XP</span></div>
        <div class="pf-bar"><i data-w="${Math.round(sisa / 5)}"></i></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px">
        ${kt(h.s.length + 'x', 'Main', '#eef2ff')}${kt(h.s.length ? h.rata : '–', 'Rata nilai', '#dcfce7')}${kt(h.streak + '🔥', 'Hari beruntun', '#fef3c7')}${kt(h.fc.length, 'Kartu', '#ccfbf1')}
      </div>
      ${jd('🎯 Target Mingguan')}
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <div id="pf-tlabel" style="flex:1;font-size:12px;font-weight:800;color:#475569"></div>
        <button type="button" id="pf-tm" class="up-btn" style="padding:4px 12px;background:#e0e7ff;color:#312e81">−</button>
        <button type="button" id="pf-tp" class="up-btn" style="padding:4px 12px;background:#e0e7ff;color:#312e81">+</button>
      </div>
      <div class="pf-bar"><i id="pf-tbar" data-w="0"></i></div>
      ${jd('🏅 Lencana')}
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${lc.map((l, i) => `<div class="pf-lc${l[2] ? ' ok' : ''}" style="animation-delay:${i * 60}ms"><div style="font-size:22px">${l[0]}</div>${l[1]}</div>`).join('')}</div>
      ${h.mapel.length ? jd('📚 Per Mata Pelajaran') + `<div style="font-size:12px;line-height:1.7;background:#f8fafc;border-radius:12px;padding:10px">🏆 Terkuat: <b>${escU(h.mapel[0].m)}</b> (${h.mapel[0].n})` +
        (h.mapel.length > 1 ? `<br>📌 Perlu latihan: <b>${escU(h.mapel[h.mapel.length - 1].m)}</b> (${h.mapel[h.mapel.length - 1].n})` : '') + '</div>' : ''}
      ${h.s.length ? jd('🕘 Riwayat Kuis Terbaru') + h.s.slice(-5).reverse().map(r => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:6px 0;border-bottom:1px solid #e2e8f0"><span>📄 ${escU(r.judul)}</span><b style="color:#059669">${r.nilai}</b></div>`).join('') : ''}`;

    const ov = bukaModalU(
      `<div style="text-align:center"><div id="pf-avbesar" style="font-size:44px">${av}</div>
        <div style="font-size:18px;font-weight:900;color:#312e81">${p.nama ? escU(p.nama) : 'Profil Saya'}</div>
        <div style="font-size:12px;color:#64748b">${escU([p.kelas, p.sekolah].filter(Boolean).join(' • '))}</div>
        <div style="display:inline-block;background:#fef3c7;color:#92400e;font-size:12px;font-weight:800;padding:4px 12px;border-radius:999px;margin-top:4px">Level ${h.lv} • ${gelar}</div></div>` +
      (p.nama ? stat + form : form + stat) +
      `<div style="display:flex;gap:8px;margin-top:14px">
        <button type="button" id="pf-rapor" class="up-btn" style="flex:1;background:#0d9488;color:#fff"${p.nama ? '' : ' disabled'}>📊 Rapor Saya</button>
        <button type="button" id="pf-salin" class="up-btn" style="flex:1;background:#e0e7ff;color:#312e81">📋 Salin</button>
      </div>
      <button type="button" id="pf-tutup" class="up-btn" style="width:100%;margin-top:8px;background:#f1f5f9;color:#475569">Tutup</button>`);

    const q = s => ov.querySelector(s);
    const segarTarget = () => { q('#pf-tlabel').textContent = `Minggu ini: ${h.minggu} / ${tgt} kuis`; q('#pf-tbar').dataset.w = Math.min(100, Math.round(h.minggu / tgt * 100)); q('#pf-tbar').style.width = q('#pf-tbar').dataset.w + '%'; };
    segarTarget();
    setTimeout(() => ov.querySelectorAll('.pf-bar i').forEach(i => { i.style.width = i.dataset.w + '%'; }), 60);
    const ubahTarget = d => { tgt = Math.max(1, Math.min(50, tgt + d)); simpanP(Object.assign(bacaP(), { target: tgt })); segarTarget(); };
    q('#pf-tm').onclick = () => ubahTarget(-1); q('#pf-tp').onclick = () => ubahTarget(1);
    ov.querySelectorAll('.pf-av').forEach(b => b.onclick = () => {
      ov.querySelectorAll('.pf-av').forEach(x => x.classList.remove('on')); b.classList.add('on'); av = b.textContent; q('#pf-avbesar').textContent = av;
    });
    q('#pf-simpan').onclick = function () {
      const nama = q('#pf-nama').value.replace(/\s+/g, ' ').trim();
      if (!nama) { alert('Nama wajib diisi.'); return; }
      const n = { nama, kelas: q('#pf-kelas').value.trim() || 'Kelas Saya', sekolah: q('#pf-sekolah').value.trim(), avatar: av, target: tgt };
      simpanP(n); hubungkan(n); aktifkan(n); segarkanMenu();
      this.textContent = '✅ Tersimpan'; setTimeout(window.bukaProfil, 500);
    };
    q('#pf-rapor').onclick = () => bukaRaporAnggotaSiswa(p.nama, p.kelas);
    q('#pf-salin').onclick = function () {
      const t = `📘 PROFIL BELAJAR\nNama: ${p.nama || '-'} (${[p.kelas, p.sekolah].filter(Boolean).join(', ') || '-'})\nLevel ${h.lv} • ${gelar} • ${h.xp} XP\nKuis dimainkan: ${h.s.length} • Rata-rata nilai: ${h.rata}\nHari beruntun: ${h.streak} • Kartu diulas: ${h.fc.length}\nTarget minggu ini: ${h.minggu}/${tgt}` + (h.mapel[0] ? `\nMapel terkuat: ${h.mapel[0].m} (${h.mapel[0].n})` : '');
      navigator.clipboard.writeText(t).then(() => { this.textContent = '✅ Tersalin'; }, () => alert(t));
    };
    q('#pf-tutup').onclick = tutupModalU;
  };

  /* ---------- Menu "Profil" paling atas di laci Pengaturan ---------- */
  function segarkanMenu() {
    const p = bacaP(), sub = $('st-profil-sub'); if (!sub) return;
    $('st-profil-av').textContent = p.avatar || AV[0];
    sub.textContent = p.nama ? p.nama + ' • Lv.' + hitung(p).lv : 'Atur nama & kelas kamu';
  }
  const pasang = setInterval(() => {
    const laci = document.querySelector('#gq-setelan .st-laci'), kepala = laci && laci.querySelector('.st-kepala');
    if (!kepala) return;
    clearInterval(pasang);
    kepala.insertAdjacentHTML('afterend',
      '<button type="button" id="st-btn-profil" style="width:100%;display:flex;align-items:center;gap:10px;padding:12px 14px;margin-bottom:14px;border:2px solid #c7d2fe;border-radius:14px;background:linear-gradient(135deg,#eef2ff,#fdf2f8);color:#312e81;font-family:inherit;font-weight:800;font-size:14px;text-align:left;cursor:pointer">' +
      '<span id="st-profil-av" style="font-size:26px"></span><span style="flex:1;line-height:1.25">👤 Profil<br><small id="st-profil-sub" style="font-weight:600;color:#64748b"></small></span><b>›</b></button>');
    $('st-btn-profil').onclick = () => { window.tutupPengaturan(); setTimeout(window.bukaProfil, 320); };
    const buka0 = window.bukaPengaturan;
    window.bukaPengaturan = function () { segarkanMenu(); buka0(); };
    segarkanMenu();
  }, 300);

  /* ---------- Anggota Kelas: tandai pemilik ⭐ & jangan bisa dihapus ---------- */
  const render0 = renderLayarAnggotaKelas;
  renderLayarAnggotaKelas = function () {
    render0();
    const ps = document.querySelectorAll('#gq-anggota-kelas-screen .gq-panel');
    bacaAnggota().kelas.forEach((k, i) => (k.siswa || []).forEach((s, j) => {
      const row = s.pemilik && ps[i] && ps[i].querySelectorAll('div[onclick^="bukaRaporAnggotaSiswa"]')[j];
      if (!row) return;
      row.firstElementChild.insertAdjacentHTML('beforeend', '<span class="pf-tag">⭐ Saya</span>');
      if (row.nextElementSibling) row.nextElementSibling.remove();
    }));
  };

  /* ---------- Isi otomatis nama di layar identitas kuis ---------- */
  setInterval(() => {
    const p = bacaP(), n = $('gq-name'), k = $('gq-kelas');
    if (!p.nama || !n || n.value || n.dataset.pf) return;
    n.dataset.pf = 1; n.value = p.nama; if (k && !k.value) k.value = p.kelas;
  }, 500);
})();

/* =====================================================================
   REMAKE HEADER BERANDA KUIS: baris Rapor | label | Anggota, baris aksi
   (Pilihan Latihan + Pilih Banyak), dek naik ke atas, tampilan gelap baru
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const st = document.createElement('style');
  st.textContent =
    '#pf-card{padding:12px!important}' +
    '#pf-top{display:flex;align-items:center;gap:8px;margin-bottom:10px}' +
    '#pf-top>div{order:1;flex:1;position:static!important;text-align:center;font-size:12px!important;font-weight:900;letter-spacing:1.2px;color:#fff;opacity:.9}' +
    '#pf-top .pf-chip{position:static!important;width:auto!important;margin:0!important;flex:none;display:inline-flex;align-items:center;gap:5px;padding:7px 13px!important;border-radius:999px!important;font-size:12px!important;font-weight:900!important;border:1px solid rgba(255,255,255,.3)!important;background:rgba(255,255,255,.18)!important;color:#fff!important;box-shadow:none!important;cursor:pointer}' +
    '#pf-top #gq-btn-rapor-top{order:0}' +
    '#pf-top #up-btn-anggota-home{order:2;background:linear-gradient(135deg,#fbbf24,#f97316)!important;color:#451a03!important;border:none!important;box-shadow:0 4px 12px rgba(249,115,22,.35)!important}' +
    '#pf-card div:has(>input){transition:box-shadow .2s}#pf-card div:has(>input):focus-within{box-shadow:0 0 0 2px #a78bfa}' +
    '#pf-aksi{display:flex;gap:8px;margin:0 0 12px}' +
    '#pf-aksi>*{flex:1!important;width:auto!important;margin:0!important;min-height:44px;display:flex!important;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;padding:8px 10px!important;border-radius:14px!important;font-family:inherit;font-size:12.5px!important;font-weight:800!important;text-align:center!important;background:rgba(255,255,255,.14)!important;color:#fff!important;border:1px solid rgba(255,255,255,.25)!important;cursor:pointer}' +
    '#deck-list-container>div{animation:pf-in .3s ease-out backwards}' +
    '#deck-list-container>div:nth-child(2){animation-delay:.04s}#deck-list-container>div:nth-child(3){animation-delay:.08s}#deck-list-container>div:nth-child(n+4){animation-delay:.12s}' +
    'html[data-theme="dark"] #pf-card{background:linear-gradient(135deg,rgba(67,56,202,.45),rgba(109,40,217,.28))!important;border:1px solid rgba(167,139,250,.35)!important;box-shadow:0 10px 28px rgba(0,0,0,.35)!important}' +
    'html[data-theme="dark"] #pf-card div:has(>input){background:rgba(8,13,26,.55)!important;border:1px solid #2d3c55}' +
    'html[data-theme="dark"] #pf-top #gq-btn-rapor-top,html[data-theme="dark"] #pf-aksi>*{background:#172338!important;border-color:#2d3c55!important;color:#dbe4f5!important}' +
    'html[data-theme="dark"] #gq-home .beranda-card{background:linear-gradient(145deg,#1a2842,#131d33)!important;border:1px solid #2d3c55!important;border-left:4px solid #8b5cf6!important}' +
    '@media(prefers-reduced-motion:reduce){#deck-list-container>div{animation:none}}';
  document.head.appendChild(st);

  setInterval(() => {
    const home = $('gq-home'), inp = home && home.querySelector('input[oninput*="filterDekCepat"]');
    const card = inp && inp.closest('div[style*="position:relative"]'); if (!card) return;
    card.id = 'pf-card';
    let top = $('pf-top');
    if (!top) {
      top = document.createElement('div'); top.id = 'pf-top';
      const lbl = card.firstElementChild;
      card.insertBefore(top, lbl);
      if (lbl && /BANK KUIS SD/.test(lbl.textContent)) top.appendChild(lbl);
    }
    [$('gq-btn-rapor-top'), $('up-btn-anggota-home')].forEach(b => {
      if (b && b.parentNode !== top) { b.classList.add('pf-chip'); b.dataset.rapih = 1; top.appendChild(b); }
    });
    let aksi = $('pf-aksi');
    if (!aksi) {
      const back = [...home.querySelectorAll('button')].find(b => /Pilihan Latihan/.test(b.textContent));
      if (!back) return;
      aksi = document.createElement('div'); aksi.id = 'pf-aksi';
      back.parentNode.insertBefore(aksi, back); aksi.appendChild(back);
    }
    const mb = $('up-btn-toggle-massal-kuis');
    if (mb && mb.parentNode !== aksi) { mb.textContent = '☑️ Pilih Banyak'; aksi.appendChild(mb); }
  }, 300);
})();

// =========================================================
// PROMPT AI KUSTOM : pustaka prompt buatan pengguna untuk semua fitur "Salin Prompt AI"
// Pemakaian: PromptAI.buka(kunciFitur, namaFitur, teksBawaan)
// =========================================================
(function() {
  var KEY = 'gq_prompt_kustom_v1', C = null, D = { item: [], aktif: {} }, tm = 0, tb = 0;
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function muat() { var d = bacaSimpanan(KEY, null); D = d && Array.isArray(d.item) ? d : { item: [], aktif: {} }; D.aktif = D.aktif || {}; }
  function simpan() { tulisSimpanan(KEY, D); }
  function cari(id) { return D.item.filter(function(x) { return x.id === id; })[0] || null; }
  function toast(m) { var e = $('pai-toast'); if (!e) return; e.textContent = m; e.style.opacity = 1; clearTimeout(tm); tm = setTimeout(function() { e.style.opacity = 0; }, 2400); }
  function salin(t) {
    var ok = function() { toast('✅ Prompt tersalin. Tempel ke ChatGPT / Gemini.'); };
    if (typeof salinTeksHP === 'function' && salinTeksHP(t)) return ok();
    try { navigator.clipboard.writeText(t).then(ok, function() { prompt('Salin teks ini:', t); }); } catch (e) { prompt('Salin teks ini:', t); }
  }
  function ambil() {
    if ($('pai-topik')) C.topik = $('pai-topik').value;
    if ($('pai-teks') && C.sel) C.teks = $('pai-teks').value;
    if ($('pai-nama')) C.nama2 = $('pai-nama').value;
  }
  function buat(teks, nama, k, fn) {
    var it = { id: 'pk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nama: nama, teks: teks, k: k, fn: fn };
    D.item.push(it); D.aktif[k] = it.id; simpan(); return it;
  }
  function chip(id, t) { return '<button type="button" class="pai-chip' + (C.sel === id ? ' on' : '') + '" data-a="pilih" data-id="' + id + '">' + t + '</button>'; }
  function render() {
    var ov = $('gq-pai-ov'); if (!ov) return;
    var sh = ov.firstChild, sy = sh.scrollTop;
    var mine = D.item.filter(function(x) { return x.k === C.k; }), lain = D.item.filter(function(x) { return x.k !== C.k; });
    var kus = C.sel ? cari(C.sel) : null, ak = (D.aktif[C.k] || '') === C.sel, akItem = cari(D.aktif[C.k]);
    sh.innerHTML =
      '<div class="pai-head"><div style="font-size:28px;">🪄</div><div style="flex:1;min-width:0;"><div style="font-size:11px;font-weight:800;opacity:.85;letter-spacing:1px;">PROMPT AI</div><div style="font-size:16px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(C.nama) + '</div></div><button type="button" class="pai-x" data-a="x">✕</button></div>' +
      '<div class="pai-body"><label class="pai-lbl">Pilih prompt</label><div class="pai-chips">' + chip('', '📌 Bawaan') + mine.map(function(x) { return chip(x.id, '✏️ ' + esc(x.nama)); }).join('') + '</div>' +
      '<div class="pai-note">' + (ak ? '⭐ Ini prompt utama untuk fitur ini.' : 'Prompt utama sekarang: <b>' + (akItem ? esc(akItem.nama) : 'Bawaan') + '</b>') + '</div>' +
      (kus ? '<label class="pai-lbl">Nama prompt</label><input id="pai-nama" class="pai-in" maxlength="40" value="' + esc(C.nama2 != null ? C.nama2 : kus.nama) + '">' : '') +
      '<label class="pai-lbl">Isi prompt' + (kus ? '' : ' <small>(bawaan, tidak bisa diubah)</small>') + '</label><textarea id="pai-teks" class="pai-in" ' + (kus ? '' : 'readonly') + '>' + esc(C.teks) + '</textarea>' +
      '<label class="pai-lbl">Topik <small>(opsional, mengganti tulisan [TOPIK])</small></label><input id="pai-topik" class="pai-in" placeholder="Contoh: Siklus air" value="' + esc(C.topik) + '">' +
      '<button type="button" class="pai-big" data-a="salin">📋 Salin Prompt</button>' +
      '<div class="pai-row">' + (kus ? '<button type="button" class="pai-sm" data-a="simpan">💾 Simpan</button>' : '<button type="button" class="pai-sm" data-a="baru">✏️ Buat Versi Saya</button>') +
      '<button type="button" class="pai-sm' + (ak ? ' on' : '') + '" data-a="utama">' + (ak ? '⭐ Utama' : '☆ Jadikan Utama') + '</button>' +
      (kus ? '<button type="button" class="pai-sm del" data-a="hapus" style="flex:0 0 52px;">🗑️</button>' : '') + '</div>' +
      (lain.length ? '<details class="pai-det"><summary>📚 Prompt dari fitur lain (' + lain.length + ')</summary>' + lain.map(function(x) { return '<div class="pai-oth"><div style="min-width:0;"><b>' + esc(x.nama) + '</b><small>' + esc(x.fn || '') + '</small></div><button type="button" data-a="pakai" data-id="' + x.id + '">Pakai di sini</button></div>'; }).join('') + '</details>' : '') +
      '</div>';
    sh.scrollTop = sy;
  }
  function aksi(e) {
    var b = e.target.closest ? e.target.closest('[data-a]') : null; if (!b || !C) return;
    var a = b.getAttribute('data-a'), id = b.getAttribute('data-id') || '', kus = C.sel ? cari(C.sel) : null;
    if (a === 'x') { var o = $('gq-pai-ov'); if (o) o.remove(); C = null; return; }
    ambil();
    if (a === 'pilih') { C.sel = id; C.teks = id ? cari(id).teks : C.def; C.nama2 = null; render(); }
    else if (a === 'salin') { var t = $('pai-teks').value; if (C.topik.trim()) t = t.replace(/\[TOPIK\]|\[TULIS TOPIK DI SINI\]/g, C.topik.trim()); salin(t); }
    else if (a === 'baru') { var n = buat(C.teks, 'Prompt saya ' + (D.item.filter(function(x) { return x.k === C.k; }).length + 1), C.k, C.nama); C.sel = n.id; C.nama2 = null; render(); toast('✅ Versi kamu dibuat & jadi prompt utama. Ubah isinya lalu Simpan.'); }
    else if (a === 'simpan' && kus) {
      if (!C.teks.trim()) { toast('⚠️ Isi prompt tidak boleh kosong.'); return; }
      kus.teks = C.teks; kus.nama = (C.nama2 || '').trim().slice(0, 40) || kus.nama; C.nama2 = null; simpan(); render(); toast('💾 Tersimpan.');
    }
    else if (a === 'utama') { if (C.sel) D.aktif[C.k] = C.sel; else delete D.aktif[C.k]; simpan(); render(); toast(C.sel ? '⭐ Prompt ini jadi utama.' : '⭐ Kembali memakai prompt bawaan.'); }
    else if (a === 'hapus' && kus) {
      if (!confirm('Hapus prompt "' + kus.nama + '"?')) return;
      D.item = D.item.filter(function(x) { return x.id !== kus.id; }); if (D.aktif[C.k] === kus.id) delete D.aktif[C.k];
      C.sel = ''; C.teks = C.def; simpan(); render(); toast('🗑️ Prompt dihapus.');
    }
    else if (a === 'pakai') { var src = cari(id); if (!src) return; var n2 = buat(src.teks, src.nama, C.k, C.nama); C.sel = n2.id; C.teks = n2.teks; C.nama2 = null; render(); toast('✅ Disalin ke fitur ini & dijadikan utama.'); }
  }
  window.PromptAI = {
    buka: function(k, nama, def) {
      var ov = $('gq-pai-ov');
      if (ov && C && C.k === k && Date.now() - tb < 800) return;
      muat();
      var a = cari(D.aktif[k]);
      C = { k: k, nama: nama, def: String(def || ''), sel: a && a.k === k ? a.id : '', topik: '', nama2: null };
      C.teks = C.sel ? a.teks : C.def;
      if (ov) ov.remove();
      tb = Date.now();
      ov = document.createElement('div'); ov.id = 'gq-pai-ov'; ov.className = 'gq-tampil-selalu';
      ov.onclick = function(e) { if (Date.now() - tb < 350) return; if (e.target === ov) { ov.remove(); C = null; } else aksi(e); };
      ov.innerHTML = '<div class="pai-sheet"></div><div id="pai-toast" class="pai-toast"></div>';
      document.body.appendChild(ov); render();
    }
  };
})();
