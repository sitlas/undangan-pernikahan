# Runbook — Firebase

## Menambah admin
1. Tambahkan email Google di `isAdmin()` pada `firestore.rules`.
2. Tambahkan uji di `tests/rules.test.mjs` bila perlu.
3. Commit (`refs ADR-003`) → PR → merge. CI men-deploy aturan.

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
