# Runbook — Firebase

## Menyetujui pasangan baru (ADR-009)
1. Buka `/super` dengan akun superadmin → tab Pasangan → saring "Menunggu persetujuan".
2. Klik **Detail** untuk memeriksa isi undangan (nama, acara) bila perlu, lalu **Setujui**. Tamu langsung bisa membuka `/u/{slug}`.
3. Undangan bermasalah (spam, permintaan pemilik): **Nonaktifkan**. Data tetap ada; **Aktifkan lagi** untuk memulihkan.

## Pemilik kehilangan akses / ganti akun Google
1. Satu undangan terikat ke `ownerUid`. Aturan tidak mengizinkan pemindahan pemilik dari aplikasi (ADR-009 K4).
2. Sementara: superadmin bisa mengelola lewat `/admin?inv={slug}`. Pemindahan pemilik permanen = ubah `ownerUid`/`ownerEmail` dan dokumen `owners/{uid}` di Console Firestore, dicatat di catatan iterasi.

## Menambah superadmin
1. Tambahkan email di `isSuperAdmin()` pada `firestore.rules` + uji di `tests/rules.test.mjs`.
2. Samakan `roles.superadmins` di `public/js/config.js` (hanya tampilan; penjaganya aturan).
3. Commit (`refs ADR-009`) → PR → merge.

## Migrasi undangan lama (sekali, setelah deploy ADR-009)
1. Buka `/super` → tab Migrasi → **Impor sekarang**. Membuat `/u/sekar-raka` (aktif) dan menyalin RSVP, ucapan, tamu dari koleksi lama.
2. Link lama `/?to=&g=` otomatis dialihkan ke `/u/sekar-raka`. Koleksi lama tidak dihapus.

## Tema tampil salah atau rusak
1. Dashboard pasangan tab Tema → pilih Ronce Melati → klik Bawaan di semua warna → Simpan.
2. Tamu yang masih melihat tema lama cukup memuat ulang (tema tersimpan di perangkat lalu diperbarui dari dokumen undangan).

## Tamu melapor tidak bisa mengirim RSVP
1. Minta link yang dipakai. Parameter `g` hanya huruf, angka, `_`, `-` (≤ 40).
2. Cek Console > Firestore > Rules > *Rules Playground* dengan data yang sama.
3. Bila RSVP umum terkirim dua kali: hapus salah satu di dashboard tab RSVP.

## Spam ucapan
1. Hapus dari dashboard tab Ucapan.
2. Bila berulang: tulis ADR baru untuk App Check (reCAPTCHA Enterprise) sebelum mengaktifkannya.

## Kuota Spark
- Console > Usage. Batas harian Firestore: 50 rb baca, 20 rb tulis, 20 rb hapus.
- Daftar ucapan memakai `limit(100)`; dashboard membaca semua dokumen undangan itu saat dibuka.
- Konsol `/super` menjalankan 4 agregasi per undangan saat dibuka (1 baca per 1000 dokumen per agregasi). Ratusan undangan → pertimbangkan cache angka (ADR baru).

## Ekspor data sebelum perubahan besar
Dashboard → Unduh CSV di tab Daftar tamu, RSVP, dan Ucapan. Simpan di luar repo (berisi data pribadi).
