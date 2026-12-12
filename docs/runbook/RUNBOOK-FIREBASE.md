# Runbook — Firebase

## Menyetujui pasangan baru (ADR-009)
1. Buka `/super` dengan akun superadmin → tab Pasangan → saring "Menunggu persetujuan".
2. Klik **Detail** untuk memeriksa isi undangan (nama, acara) bila perlu, lalu **Setujui**. Tamu langsung bisa membuka `/u/{slug}`.
3. Undangan bermasalah (spam, permintaan pemilik): **Nonaktifkan**. Data tetap ada; **Aktifkan lagi** untuk memulihkan.

## Pemilik kehilangan akses / ganti akun Google
1. Satu undangan terikat ke `ownerUid`. Aturan tidak mengizinkan pemindahan pemilik dari aplikasi (ADR-009 K4).
2. Sementara: superadmin bisa mengelola lewat `/admin?inv={slug}`. Pemindahan pemilik permanen = ubah `ownerUid`/`ownerEmail` dan dokumen `owners/{uid}` di Console Firestore, dicatat di catatan iterasi.

## Menambah / mencabut superadmin
Superadmin saat ini (ADR-010 K3): `sitlaswb@gmail.com`, `dataserver.bgr@gmail.com`.
1. Ubah daftar email di `isSuperAdmin()` pada `firestore.rules` + uji di `tests/rules.test.mjs`.
2. Samakan `roles.superadmins` di `public/js/config.js` (hanya tampilan; penjaganya aturan).
3. Perbarui daftar di ADR-010 K3 dan baris ini. Commit (`refs ADR-010`) → PR → merge.
4. Superadmin masuk lewat tombol Google yang sama di `/admin` atau `/super`; tanpa undangan sendiri ia langsung dialihkan ke `/super`.

## Undangan contoh Sekar & Raka (sekali, setelah deploy ADR-010)
1. Buka `/super` dengan akun superadmin → tab Migrasi → **Impor sekarang**. Membuat `/u/sekar-raka` sebagai undangan contoh aktif tanpa pemilik (`demo: true`) dan menyalin RSVP, ucapan, tamu dari koleksi lama.
2. Tombol "Lihat contoh" di halaman utama dan link lama `/?to=&g=` menuju `/u/sekar-raka`. Koleksi lama tidak dihapus.
3. Isi contoh diubah lewat `/super` → Detail Sekar & Raka (semua superadmin bisa).

## Menambah animasi (ADR-012)
1. Buka `/super` → tab **Lab animasi** → **Animasi baru**.
2. Pilih jenis (efek jatuh, pembuka sampul, animasi gulir), isi nama yang dilihat pasangan, atur gerak sambil menonton simulasi; **Putar ulang** untuk mengulang dari sampul.
3. **Simpan draf** untuk dicoba dulu (tidak terlihat pasangan), atau **Simpan & terbitkan** supaya langsung muncul di tab Tema pasangan.
4. **Tarik ke draf** / **Hapus** bila bermasalah: undangan yang memakainya otomatis kembali ke animasi bawaan.

## Menyalakan unggah ke Google Drive (sekali, ADR-013)
Dilakukan pemilik platform di Google Cloud Console, proyek `undangan-pernikahan-9dd88`:
1. **APIs & Services → Library → Google Drive API → Enable.**
2. **Google Auth Platform → Data access → Add or remove scopes →** centang `.../auth/drive.file` → Save.
3. **Branding:** isi Application home page `https://undangan-pernikahan-9dd88.web.app/` dan Privacy policy `https://undangan-pernikahan-9dd88.web.app/privasi`; domain resmi `undangan-pernikahan-9dd88.web.app`; email dukungan.
4. **Audience → Publish app** (status *In production*). Selama masih *Testing*, hanya akun di daftar Test users yang bisa memberi izin Drive. `drive.file` tidak sensitif, jadi tidak perlu audit keamanan; Google mungkin meminta verifikasi merek (nama + logo) bila logo diunggah.
5. Uji: masuk `/admin` dengan akun pasangan → tab Data → Unggah foto. Bila muncul "Google Drive API belum diaktifkan", ulangi langkah 1.

## Foto atau musik tidak tampil di undangan (ADR-013)
1. Buka berkasnya di Google Drive pasangan → Bagikan → pastikan "Siapa saja yang memiliki link" = Pelihat.
2. Berkas yang dihapus dari Drive tidak bisa dipulihkan dari platform; unggah ulang dari dashboard.
3. Bila semua undangan kehilangan foto bersamaan, kemungkinan alamat Drive berubah (ADR-013 K4): perbaiki `driveImageUrls`/`driveAudioUrls` di `public/js/media.js`. Data tidak perlu diubah.

## Fitur baru belum tampil setelah deploy
1. Sejak ADR-013 K9 semua halaman dikirim `Cache-Control: no-cache`; muat ulang biasa sudah cukup.
2. Bila masih lama, cek CI deploy di GitHub Actions sudah hijau, lalu buka halaman di jendela penyamaran.
3. Galeri, video, dan tombol musik memang tersembunyi sampai pasangan menambah media dan menyimpan data undangan.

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
