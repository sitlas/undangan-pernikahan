# Undangan pernikahan digital (Firebase)

Project Firebase: **undangan-pernikahan-9dd88**. Yang sudah disiapkan di Firebase Console:

- Web app `undangan-web`, config-nya sudah ada di `public/js/config.js`
- Cloud Firestore, lokasi Jakarta (asia-southeast2), mode produksi
- Aturan keamanan dari `firestore.rules` sudah dipublikasikan. Admin: `sitlaswb@gmail.com`
- Authentication: login Google aktif (dashboard admin hanya memakai tombol Masuk dengan Google)

## Sistem kerja (mengikuti KMxLMS)

- **Keputusan** → `docs/adr/` (ADR-001…, butir K1, K2, …). Lihat `docs/adr/README.md`.
- **Progres** → `docs/matriks-fitur.json`: setiap fitur dinilai di 6 lapisan (Desain UI, API/rute, Frontend, Backend, QA/Uji, Produksi) plus daftar keputusan yang menahan pekerjaan. Ditampilkan di halaman *Matrix Fitur Undangan*.
- **Sebelum commit fitur**: ubah kode → perbarui `docs/matriks-fitur.json` (dan ADR bila ada keputusan) → `npm run matriks` → commit.
- **CI**: setiap push/PR memvalidasi matriks dan menguji aturan Firestore di emulator; deploy hanya jalan bila lulus.
- Bedanya dengan KMxLMS: server Firebase (Hosting + Firestore + Auth), bukan Laravel di server sendiri (ADR-001).

## Isi project

| File | Fungsi |
|---|---|
| `public/index.html` | Halaman undangan: sampul dengan nama tamu, mempelai, acara, hitung mundur, RSVP, ucapan, amplop digital |
| `public/admin.html` | Dashboard admin: rekap RSVP, daftar tamu + link personal + kirim WhatsApp, kelola ucapan, unduh CSV |
| `public/js/config.js` | **Satu-satunya file yang perlu Anda ubah**: nama mempelai, orang tua, jadwal, lokasi, rekening, template WA |
| `firestore.rules` | Aturan keamanan database |
| `firebase.json` | Pengaturan Hosting & emulator |
| `.github/workflows/deploy.yml` | Uji + deploy otomatis dari GitHub |
| `docs/adr/` | Catatan keputusan (ADR) |
| `docs/matriks-fitur.json` | Matriks fitur per lapisan |
| `tools/matriks.py` | Validasi matriks + tulis meta git |
| `tests/rules.test.mjs` | Uji aturan Firestore (`npm test`, butuh Java) |
| `scripts/setup-github-deploy.sh` | Izin deploy GitHub → Firebase (sekali jalan di Cloud Shell) |

## Data di Firestore

- `rsvp`: nama, `attendance` (`hadir`/`tidak`), `pax` (jumlah orang), `guestId`, `createdAt`. Hanya admin yang bisa membaca.
- `wishes`: nama, ucapan, `createdAt`. Tampil publik di undangan, admin bisa menghapus.
- `guests`: daftar tamu (nama, no. WA, kelompok, `sentAt`). Hanya admin.

Tamu dari link personal (`?to=Nama&g=idTamu`) bisa mengubah RSVP-nya; jawabannya tertimpa, tidak dobel.

## Langkah yang tersisa

### 1. Ubah data pernikahan
Edit `public/js/config.js`: nama, orang tua, tanggal (format `2027-02-14T08:00:00+07:00`), tempat, link Google Maps, rekening.

### 2. Masuk ke dashboard
Buka `/admin`, klik **Masuk dengan Google**, pilih akun `sitlaswb@gmail.com`. Akun Google lain bisa login tapi tidak bisa membaca data.

Untuk menambah admin lain, tambahkan email-nya di fungsi `isAdmin()` pada `firestore.rules`, lalu publikasikan ulang aturan.

### 3. Deploy otomatis dari GitHub
Repo ini sudah berisi `.github/workflows/deploy.yml`:

- **Push ke `main`** → undangan live dan aturan Firestore diperbarui otomatis.
- **Pull request** → GitHub Actions membuat link pratinjau (berlaku 7 hari) dan menaruhnya di PR. Undangan live tidak berubah sampai PR di-merge.

Login ke Google Cloud memakai Workload Identity Federation, jadi **tidak ada kunci rahasia** yang disimpan di GitHub. Sekali saja, jalankan di [Google Cloud Shell](https://shell.cloud.google.com/?project=undangan-pernikahan-9dd88) dari folder repo:

```bash
bash scripts/setup-github-deploy.sh USERNAME_GITHUB/undangan-pernikahan
```

Setelah itu, buka tab **Actions** di GitHub dan jalankan "Deploy ke Firebase" (atau push perubahan apa pun).

Alamat setelah deploy:

- Undangan: https://undangan-pernikahan-9dd88.web.app
- Dashboard: https://undangan-pernikahan-9dd88.web.app/admin

Deploy manual (tanpa GitHub) tetap bisa: `firebase deploy --only hosting,firestore:rules`.

### 4. Kirim undangan
Buka dashboard > Daftar tamu > tambah tamu (satu per satu atau banyak sekaligus) > **Kirim WA**. Link personal berisi nama tamu dan otomatis tercatat saat tamu mengisi RSVP.

## Uji lokal (opsional)

```bash
firebase emulators:start
```
Buka http://localhost:5000. Saat dibuka dari localhost, halaman otomatis memakai emulator sehingga data uji tidak masuk ke database asli.

## Keamanan

- Tamu hanya bisa menambah RSVP dan ucapan; isi dan panjangnya divalidasi di `firestore.rules`.
- Daftar tamu dan rekap RSVP hanya bisa dibaca email admin.
- `apiKey` di `config.js` memang publik (bukan rahasia); keamanan data dijaga oleh aturan Firestore.
