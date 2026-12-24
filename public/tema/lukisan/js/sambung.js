/* Jembatan mesin lukisan ↔ platform SaraInvitation (ADR-015).
   Skrip biasa, dimuat setelah teks.js dan sebelum mesin, supaya mesin tetap sama dengan motion-web:
   - TEKS.applyCached : isi undangan terakhir dari perangkat ini, dipakai seketika (tanpa layar memuat)
   - TEKS.fetchLive   : menunggu platform.js membaca Firestore, lalu mesin menggambar ulang
   - window.__lukisanIsi : dipanggil mesin di akhir isi() untuk penyesuaian khusus platform */
(function () {
  'use strict';
  const D = window.DATA, root = document.documentElement;
  const KUNCI = 'lukisan:' + D.slug;
  const ambil = () => { try { return JSON.parse(localStorage.getItem(KUNCI)); } catch (e) { return null; } };

  /** Gabungkan hasil petakan() ke DATA. Objek satu tingkat (akad, resepsi, gambar) digabung, sisanya ditimpa. */
  function gabung(h) {
    if (!h || typeof h !== 'object') return;
    for (const [k, v] of Object.entries(h)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && D[k] && typeof D[k] === 'object' && !Array.isArray(D[k])) Object.assign(D[k], v);
      else D[k] = v;
    }
  }

  let selesai;
  const siap = new Promise(r => { selesai = r; });
  window.LUKISAN = {
    gabung,
    cache: ambil(),
    simpan(h) { try { localStorage.setItem(KUNCI, JSON.stringify(h)); } catch (e) { /* mode privat */ } },
    selesai: n => selesai(n)
  };

  TEKS.applyCached = () => {
    const c = window.LUKISAN.cache;
    if (!c) return 0;
    gabung(c);
    root.classList.add('termuat');
    return 1;
  };
  TEKS.fetchLive = () => siap;
  TEKS.tamuCached = () => null;            // nama tamu dari ?to= (ADR-004 platform)
  TEKS.fetchTamu = () => Promise.resolve(null);

  const semua = s => document.querySelectorAll(s);
  const tampil = (s, on) => semua(s).forEach(el => { el.style.display = on ? '' : 'none'; });

  window.__lukisanIsi = () => {
    /* satu acara: judul & jam acara kedua disembunyikan */
    tampil('[data-f="resepsiJudul"],#r-jam,[data-cid="r-jam"]', !D.satuAcara);
    if (D.satuAcara) tampil('#r-ruang,[data-cid="r-ruang"]', false);
    /* tanpa rekening: tombol kado disembunyikan */
    tampil('#bukaKado,[data-cid="bukaKado"]', D.adaKado !== false);
    /* paragraf yang isinya kosong (mis. nama orang tua belum diisi) tidak meninggalkan sorotan putih */
    semua('.ov p[data-f], .ov span[data-f]').forEach(el => {
      const kosong = D[el.dataset.f] === '';
      if (kosong) { el.style.display = 'none'; el.dataset.kosong = '1'; }
      else if (el.dataset.kosong) { el.style.display = ''; delete el.dataset.kosong; }
    });
    /* jumlah orang per konfirmasi mengikuti batas undangan (maxPax) */
    const sel = document.getElementById('f-jml'), max = D.maxPax || 4;
    if (sel && sel.options.length !== max) {
      const pilih = Math.min(max, +sel.value || 2);
      sel.replaceChildren(...Array.from({ length: max }, (_, i) => {
        const o = document.createElement('option'); o.textContent = String(i + 1); o.selected = i + 1 === pilih; return o;
      }));
    }
  };
})();
