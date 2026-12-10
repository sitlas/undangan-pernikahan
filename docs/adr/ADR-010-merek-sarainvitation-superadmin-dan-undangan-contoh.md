# ADR-010 — Merek SaraInvitation, dua superadmin, dan undangan contoh

- Status: Diterima (mengubah ADR-009 K4 dan K7; ADR-007 tetap berlaku untuk tema undangan Ronce Melati)
- Tanggal: 10 Desember 2026

## Konteks
Setelah ADR-009 tayang, pemilik menetapkan nama platform **SaraInvitation**, menunjuk dua akun pengelola, dan menegaskan bahwa akun pengelola murni superadmin, bukan pemilik undangan pasangan. Tombol migrasi ADR-009 K7 menjadikan superadmin pemilik `/u/sekar-raka` dan membuat `owners/{uid}` untuknya, sehingga akun itu tidak bisa lagi dibedakan dari pasangan biasa. Mockup halaman pembuka disetujui di canvas desain "SaraInvitation — halaman pembuka" dengan tema visual "Sutra Biru".

## Keputusan
- K1. **Merek.** Platform bernama SaraInvitation. Halaman `/`, layar masuk `/admin`, dan konsol `/super` memakai merek ini. Halaman undangan `/u/{slug}` tetap milik pasangan dan tidak memasang merek platform.
- K2. **Tampilan platform "Sutra Biru".** Halaman platform dan layar masuk memakai gambar sutra biru (`public/img/sutra-biru.webp`), panel kaca buram untuk teks, warna dasar `#f4f7fa`, tinta `#1c2b38`, aksen `#3d6a8c`, tombol `#233a4d`, huruf judul Cormorant Garamond dan isi Manrope. Tampilan ini terpisah dari pustaka tema undangan (ADR-008); `platform.css` berdiri sendiri dan tidak memakai token `style.css`.
- K3. **Superadmin.** Daftar superadmin di `isSuperAdmin()` dan `roles.superadmins`: `sitlaswb@gmail.com` dan `dataserver.bgr@gmail.com`, keduanya wajib `email_verified`. Email pengelola tidak ditampilkan di halaman publik.
- K4. **Superadmin bukan pemilik.** Superadmin tanpa undangan sendiri yang membuka `/admin` dialihkan ke `/super`. Superadmin tetap bisa membuka undangan mana pun lewat `/admin?inv={slug}` (ADR-009 K5).
- K5. **Undangan contoh.** Dokumen undangan boleh bertanda `demo: true` dan tidak punya `ownerUid`/`ownerEmail`. Hanya superadmin yang bisa membuatnya; tanda `demo` dan ketiadaan pemilik tidak bisa diubah setelah dibuat; tidak ada akun yang bisa mengklaimnya lewat `owners/{uid}`. Undangan contoh dikelola semua superadmin dan menerima RSVP/ucapan seperti undangan aktif lain.
- K6. **Migrasi Sekar & Raka (mengganti ADR-009 K7 bagian pemilik).** Tombol di tab Migrasi membuat `/u/sekar-raka` sebagai undangan contoh (`demo: true`, `status: active`, tanpa `owners/{uid}`), lalu menyalin koleksi akar lama seperti sebelumnya. Tombol "Lihat contoh" di halaman utama menuju undangan ini.

## Akibat
- Aturan Firestore membaca `ownerUid` dengan `.get('ownerUid', null)` supaya undangan tanpa pemilik tidak membuat evaluasi aturan gagal.
- Konsol menampilkan "Contoh (tanpa pemilik)" di kolom Pemilik; dashboard menampilkan pemberitahuan undangan contoh.
- Selama migrasi belum dijalankan, "Lihat contoh" menampilkan "Undangan tidak ditemukan".
- Menambah atau mencabut superadmin tetap lewat PR yang mengubah aturan + `config.js` + uji (RUNBOOK-FIREBASE).
