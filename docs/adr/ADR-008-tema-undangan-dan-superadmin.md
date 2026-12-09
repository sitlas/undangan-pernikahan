# ADR-008 — Tema undangan & peran superadmin

- Status: Diterima (mengubah ADR-003 K2, ADR-007 K2)
- Tanggal: 9 Desember 2026

## Konteks
Tampilan undangan terkunci di satu tema (ronce melati, ADR-007). Pemilik ingin tema bisa diganti dari dashboard tanpa mengubah kode, dan hanya oleh orang tertentu.

## Keputusan
- K1. Peran baru **superadmin**: email Google di `isSuperAdmin()` pada `firestore.rules` (`sitlaswb@gmail.com`) dengan `email_verified == true`. Superadmin juga admin. Admin biasa tetap bisa mengelola tamu, RSVP, dan ucapan, tetapi tidak bisa mengganti tema.
- K2. Template tema didefinisikan di kode (`public/js/themes.js`), bukan di database: `ronce-melati` (bawaan), `sakura-biru`, `malam-emas`. Setiap template menetapkan token warna, pasangan huruf Google Fonts, dan bentuk ornamen untaian (melati, sakura, mutiara).
- K3. Tema aktif disimpan di dokumen Firestore `settings/theme`: `template`, `colors?` (`utama`, `aksen`, `latar`, hex `#RRGGBB`), `updatedAt` (waktu server), `updatedBy` (email penulis). Semua orang boleh membaca; hanya superadmin yang boleh menulis, dan aturan menolak template di luar daftar, warna bukan hex, atau `updatedBy` yang bukan email penulis.
- K4. Halaman undangan menerapkan tema dari cache perangkat lebih dulu (tanpa kedip), lalu dari Firestore. Bila dokumen belum ada atau gagal dibaca, tema bawaan dipakai.
- K5. Pratinjau tanpa menyimpan: `/?tema=<id>` menerapkan template itu hanya di layar pembuka link; tidak menulis apa pun.
- K6. Dashboard menampilkan tab **Tema** hanya untuk superadmin. Menyembunyikan tab bukan pengamannya; aturan Firestore yang menolak penulisan.

## Akibat
- Menambah template = commit ke `themes.js` + daftar `template` di `firestore.rules` + uji, dalam satu commit.
- Token warna di `style.css` menjadi variabel yang diisi tema; DESIGN-SPEC mencatat token per template.
