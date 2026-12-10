# ADR-011 — Pilihan animasi undangan

- Status: Diterima (memperluas ADR-009 K6 dan ADR-007; K1–K3 diperluas ADR-012: animasi buatan superadmin)
- Tanggal: 10 Desember 2026

## Konteks
Setiap undangan sudah bisa memilih template dan warna (ADR-009 K6), tetapi geraknya sama untuk semua: sampul memudar, bagian muncul dengan geser naik, ornamen bergoyang. Pemilik platform ingin pasangan bisa memilih animasi sendiri: pembuka sampul, efek jatuh di latar, animasi saat menggulir, dan ornamen bergerak atau diam.

## Keputusan
- K1. **Tempat data.** Pilihan disimpan di `invitations/{slug}.theme.anim`, map opsional dengan kunci `pembuka`, `jatuh`, `gulir`, `ornamen`. Kunci yang tidak ada berarti bawaan; dokumen lama tanpa `anim` tampil seperti sebelumnya.
- K2. **Pilihan.**
  - `pembuka`: `fade` (bawaan, perilaku lama) · `amplop` · `tirai` · `tanpa`.
  - `jatuh`: `tanpa` (bawaan) · `kelopak` · `salju` · `kilau`.
  - `gulir`: `naik` (bawaan, perilaku lama) · `fade` · `zoom` · `tanpa`.
  - `ornamen`: boolean, bawaan `true` (bergoyang).
  Daftar ini tinggal di `public/js/anim.js` (`ANIM`) dan `validAnim()` di `firestore.rules`; `tests/themes.test.mjs` menjaga keduanya sama. Nilai lain ditolak aturan.
- K3. **Yang mengatur.** Pasangan memilih di tab Tema dashboard dan menyimpannya bersama template & warna; superadmin bisa mengubahnya lewat Detail. Tombol "Pratinjau di undangan" membawa pilihan lewat `?animasi=pembuka.jatuh.gulir.ornamen` tanpa menyimpan.
- K4. **Cara kerja di halaman.** Semua animasi CSS, digerakkan atribut `data-anim-*` di `<html>`. Efek jatuh adalah satu lapisan `pointer-events: none` berisi paling banyak 26 elemen, di atas isi tapi di bawah sampul, dengan sebaran tetap (bukan acak) supaya ringan dan konsisten.
- K5. **Aksesibilitas.** Bila perangkat meminta `prefers-reduced-motion: reduce`, efek jatuh disembunyikan, ornamen diam, bagian langsung tampil, dan pembuka hanya memudar singkat, apa pun pilihan pasangan (DESIGN-SPEC).

## Akibat
- `validThemeMap()` menerima kunci `anim`; uji aturan menolak nilai asing, tipe salah, dan kunci tambahan.
- Musik latar dan animasi kustom di luar daftar tidak termasuk; perlu ADR baru.
