# Runbook — Firebase

## Menambah admin
1. Tambahkan email Google di `isAdmin()` pada `firestore.rules`.
2. Tambahkan uji di `tests/rules.test.mjs` bila perlu.
3. Commit (`refs ADR-003`) → PR → merge. CI men-deploy aturan.

## Menambah superadmin (pengganti tema)
1. Tambahkan email di `isSuperAdmin()` **dan** `isAdmin()` pada `firestore.rules`.
2. Samakan `roles.superadmins` di `public/js/config.js` (hanya untuk menampilkan tab Tema; penjaganya tetap aturan).
3. Commit (`refs ADR-008`) → PR → merge.

## Tema tampil salah atau rusak
1. Buka dashboard tab Tema → pilih Ronce Melati → klik Bawaan di semua warna → Simpan.
2. Tamu yang masih melihat tema lama cukup memuat ulang (tema tersimpan di perangkat lalu diperbarui dari Firestore).

## Tamu melapor tidak bisa mengirim RSVP
1. Minta link yang dipakai. Parameter `g` hanya huruf, angka, `_`, `-` (≤ 40).
2. Cek Console > Firestore > Rules > *Rules Playground* dengan data yang sama.
3. Bila RSVP umum terkirim dua kali: hapus salah satu di dashboard tab RSVP.

## Spam ucapan
1. Hapus dari dashboard tab Ucapan.
2. Bila berulang: tulis ADR baru untuk App Check (reCAPTCHA Enterprise) sebelum mengaktifkannya.

## Kuota Spark
- Console > Usage. Batas harian Firestore: 50 rb baca, 20 rb tulis, 20 rb hapus.
- Daftar ucapan memakai `limit(100)`; dashboard membaca semua dokumen saat dibuka.

## Ekspor data sebelum perubahan besar
Dashboard → Unduh CSV di tab Daftar tamu, RSVP, dan Ucapan. Simpan di luar repo (berisi data pribadi).
