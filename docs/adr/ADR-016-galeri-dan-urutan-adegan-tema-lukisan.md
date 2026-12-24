# ADR-016 — Galeri, urutan adegan, dan kotak rekening di tema Lukisan Taman

- Status: Diterima (memperluas ADR-015 K3–K5)
- Tanggal: 24 Desember 2026

## Konteks
Mesin lukisan di motion-web berubah lewat ADR-035 motion-web: adegan galeri prewedding sesudah akad & resepsi,
dinding doa & ucapan sebelum penutup, nomor adegan menjadi slot tetap dengan urutan terpisah, dan kotak rekening
yang mengunci halaman. Pemilik meminta tema Lukisan Taman di platform ikut berubah.

## Keputusan
- K1. **Salin ulang dengan alat.** `tools/salin-mesin-lukisan.py <motion-web>` membuat ulang `lukisan.html`,
  `tema/lukisan/js/bawaan.js`, `teks.js`, dan `payload.js` dari motion-web dengan penyesuaian platform ADR-015 K3.
  Alat berhenti bila bagian mesin yang disesuaikan berubah, supaya penyesuaian diperiksa ulang. Salinan kali ini
  dari motion-web PR #29 (ADR-035).
- K2. **Galeri dari dashboard.** `data.gallery` (id Drive, ADR-013 K4, maks. 12, urutan dari tab Data) dipetakan
  ke `DATA.galeri` sebagai link `lh3.googleusercontent.com/d/{id}`; mesin meminta ukuran `=w900` (baris foto) dan
  `=w2000` (foto besar). Galeri kosong = adegan galeri dilewati. Keterangan foto belum ditampilkan.
- K3. **Pengaturan tema.** `data.lukisan.kamera` boleh 11 nilai (indeks = slot adegan; 10 = galeri).
  `data.lukisan.teks` menerima `galeriJudul` (≤ 60) dan `galeriTeks` (≤ 300). Daftar & batas tetap dijaga
  `tests/lukisan.test.mjs` terhadap `validTeksLukisan()`.

## Akibat
- Undangan yang sudah memakai tema ini otomatis mendapat urutan baru dan kotak rekening yang terkunci;
  galeri tampil begitu pasangan mengisi foto di tab Data.
- Perubahan mesin berikutnya cukup: ubah di motion-web, jalankan alat salin, uji, PR.
