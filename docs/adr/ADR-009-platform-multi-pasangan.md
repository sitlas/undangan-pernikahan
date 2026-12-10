# ADR-009 — Platform multi-pasangan & konsol superadmin

- Status: Diterima (mengganti ADR-002 K1–K3 untuk data baru; mengubah ADR-003, ADR-004 K1, ADR-008 K1/K3). K4 dan K7 diubah ADR-010: superadmin bukan pemilik, Sekar & Raka jadi undangan contoh.
- Tanggal: 10 Desember 2026

## Konteks
Sistem sampai ADR-008 melayani satu pasangan per proyek Firebase: data pernikahan di `config.js`, koleksi `rsvp`/`wishes`/`guests` di akar database. Pemilik ingin orang lain bisa membuat undangan sendiri di situs yang sama, dan ia sebagai superadmin bisa memantau semua pasangan.

## Keputusan
- K1. **Satu aplikasi, banyak undangan.** Setiap undangan adalah dokumen `invitations/{slug}`; tamu, RSVP, dan ucapan menjadi subkoleksi `invitations/{slug}/guests|rsvp|wishes`. Isi undangan (mempelai, acara, rekening, template WA) pindah dari `config.js` ke field `data` dokumen itu, dengan bentuk yang sama seperti objek `wedding` lama.
- K2. **Alamat** undangan: `/u/{slug}` (Hosting rewrite ke `undangan.html`). `slug` = huruf kecil, angka, tanda `-`, 3–40 karakter, unik karena menjadi id dokumen. Link tamu personal menjadi `/u/{slug}?to=&g=` (ADR-004 tetap berlaku di dalam slug).
- K3. **Pendaftaran mandiri dengan persetujuan.** Siapa pun yang masuk dengan Google (email terverifikasi) boleh membuat satu undangan. Undangan baru berstatus `pending`; superadmin mengubahnya ke `active` atau `suspended`. Satu akun = satu undangan, dijaga dokumen `owners/{uid}` yang dibuat dalam batch yang sama (aturan memeriksa keduanya dengan `getAfter`).
- K4. **Peran.**
  - *Pemilik* (`ownerUid`): mengubah `data`, `theme`, dan mengelola tamu/RSVP/ucapan undangannya sendiri, termasuk saat masih `pending`. Tidak bisa mengubah `status`, `ownerUid`, `ownerEmail`.
  - *Superadmin* (`isSuperAdmin()`, email terverifikasi, daftar di `firestore.rules` + `roles.superadmins`): membaca dan mengelola semua undangan, menyetujui/menangguhkan, menghapus, dan mengimpor data.
  - *Tamu*: membaca undangan `active`, mengirim RSVP & ucapan dengan validasi ADR-002 yang sama.
- K5. **Konsol superadmin** di `/super`: daftar semua undangan (status, pemilik, tanggal acara, jumlah tamu, RSVP hadir/total, orang hadir, ucapan, terakhir diubah), filter & cari, tombol setujui/tangguhkan/aktifkan lagi, buka dashboard pasangan (`/admin?inv={slug}`), dan Lab tema (ADR-008 K7). Angka dihitung dengan agregasi Firestore (`count`, `sum`) di peramban superadmin; tidak ada Cloud Functions.
- K6. **Tema per undangan.** Field `theme` (`template`, `colors?`) di dokumen undangan, diatur pemilik dari dashboard. Superadmin mengelola *pustaka* template (kode + Lab tema). Dokumen `settings/theme` (ADR-008 K3) tidak dipakai lagi.
- K7. **Migrasi.** Undangan Sekar & Raka dipindah ke `/u/sekar-raka` lewat tombol impor di konsol superadmin (data dari `config.js`, tema dari `settings/theme`, salinan koleksi akar `rsvp`/`wishes`/`guests`). Halaman `/` menjadi halaman platform; link lama `/?to=&g=` dialihkan ke `/u/sekar-raka?...`. Koleksi akar menjadi hanya-baca untuk superadmin dan tidak menerima tulisan baru.
- K8. **Privasi.** Superadmin bisa membuka detail tamu setiap pasangan untuk bantuan dan pemantauan; ini disebut di halaman pendaftaran. Data tamu tidak pernah bisa dibaca publik.

## Akibat
- `config.js` hanya berisi `firebaseConfig`, `roles`, dan contoh `wedding` (dipakai sebagai isi awal undangan baru dan simulasi Lab tema).
- Aturan Firestore memakai `get()` ke dokumen undangan untuk otorisasi subkoleksi (maks. 1 baca tambahan per permintaan).
- Biaya baca naik sebanding jumlah undangan yang dipantau; untuk ratusan undangan, angka konsol perlu dicache (ADR baru).
- Subdomain per pasangan dan pembayaran di luar cakupan.
