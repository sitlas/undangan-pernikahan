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
- K7 (tambahan 9 Des 2026). **Lab tema** untuk merancang template baru, khusus superadmin:
  - Simulasi memakai halaman undangan asli di iframe `/?lab=1`; tema dikirim lewat `postMessage` (origin yang sama saja) atau `#lab=<base64url JSON>` untuk dibuka di tab baru. Mode ini tidak membaca/menulis `settings/theme`, dan formulir RSVP/ucapan diblokir supaya simulasi tidak menulis ke database produksi.
  - Lab tidak menyimpan template ke Firestore. Hasilnya kode entri `THEMES` + baris `validTheme()`; template baru tetap masuk lewat commit → PR → CI → deploy (K2 tetap berlaku). Draf hanya disimpan di `localStorage` peramban superadmin.
  - Huruf dibatasi pada daftar `FONTS` di `themes.js`, ornamen pada `melati | sakura | mutiara`.
  - Gerbang baru `tests/themes.test.mjs` (CI job quality + pre-push, tanpa emulator): setiap template valid, kontras WCAG lulus (teks 4.5:1, tanda & di sampul 3:1), dan daftar `template` di `firestore.rules` sama persis dengan kunci `THEMES`.

- K8 (tambahan 9 Des 2026). File *.js dan *.css disajikan dengan Cache-Control: no-cache (peramban selalu cek ETag ke Firebase Hosting), supaya modul ES lama dan baru tidak tercampur setelah deploy. Dengan max-age=3600, config.js lama + admin.js baru membuat dashboard kosong.

## Akibat
- Menambah template = commit ke `themes.js` + daftar `template` di `firestore.rules` + uji, dalam satu commit. Langkahnya: `docs/runbook/TAMBAH-TEMA.md`.
- Token warna di `style.css` menjadi variabel yang diisi tema; DESIGN-SPEC mencatat token per template.
