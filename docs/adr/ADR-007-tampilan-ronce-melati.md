# ADR-007 — Tampilan "ronce melati"

- Status: Diterima
- Tanggal: 9 Desember 2026

## Keputusan
- K1. Tanda khas: untaian ronce melati (SVG dibuat dari kode) yang bergoyang di sampul dan panel kiri layar lebar; terangkat saat undangan dibuka. Tidak bergerak bila `prefers-reduced-motion`.
- K2. (Diubah ADR-008: kini template bawaan `ronce-melati`, satu dari beberapa tema.) Warna: hijau pandan `#2E5B45`/`#1D3A2C`, putih melati `#FAFBF6`, aksen kunyit `#C8921A`. Huruf: Italiana (judul & nama), Manrope (teks).
- K3. Mobile-first, satu kolom ≤ 540px; ≥ 960px panel kiri tetap + kolom isi.
- K4. Semua teks isi berasal dari `public/js/config.js`; tidak ada nama/tanggal yang ditulis langsung di HTML.
