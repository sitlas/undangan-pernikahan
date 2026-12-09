# 00 — Foundation & Stack

## Batas modul

| Modul | Berkas | Tanggung jawab |
|---|---|---|
| Halaman tamu | `public/index.html`, `public/js/app.js`, `public/css/style.css` | Sampul, mempelai, acara, hitung mundur, RSVP, ucapan, tanda kasih |
| Dashboard admin | `public/admin.html`, `public/js/admin.js`, `public/css/admin.css` | Login Google, ringkasan, daftar tamu, link & WA, rekap, moderasi, CSV |
| Konfigurasi | `public/js/config.js` | Semua data pernikahan + `firebaseConfig` + `roles.superadmins` |
| Tema | `public/js/themes.js` | Template tema (token, font, ornamen), validasi, kontras, `applyTheme` (ADR-008) |
| Lab tema | `public/js/lab-tema.js` | Simulasi & pembuat kode tema baru, dimuat saat tab Lab tema dibuka (ADR-008 K7) |
| Koneksi Firebase | `public/js/firebase.js` | Inisialisasi SDK; emulator otomatis di localhost |
| Aturan | `firestore.rules` | Validasi & otorisasi (pengganti backend, ADR-001/002) |

Modul tidak saling impor kecuali lewat `firebase.js`, `config.js`, dan `themes.js`.

## Model data (ADR-002)

```
rsvp/{auto | g_<guestId>}   name, attendance(hadir|tidak), pax, guestId?, note?, createdAt
wishes/{auto}               name, message, createdAt
guests/{guestId}            name, phone, group, createdAt, sentAt?
settings/theme              template, colors?{utama,aksen,latar}, updatedAt, updatedBy   (ADR-008)
```

| Koleksi | Tamu (tanpa login) | Admin (email di `isAdmin()`) |
|---|---|---|
| `rsvp` | create (validasi); update hanya `g_<guestId>` | read, delete |
| `wishes` | read, create (validasi) | read, delete |
| `guests` | — | read, write |
| `settings/theme` | read | read; write hanya superadmin (`isSuperAdmin()`, email terverifikasi) |

## Stack & rasional

- **Firebase Hosting** — CDN global, HTTPS otomatis, rollback satu klik; cocok untuk lonjakan trafik singkat.
- **Tanpa build step** — tidak ada Node di jalur produksi; SDK dikunci versinya di URL CDN.
- **Firestore Jakarta** — latensi rendah untuk tamu di Indonesia; `onSnapshot` untuk ucapan & dashboard real-time.
- **Auth Google** — tanpa kata sandi untuk dikelola (ADR-003).
- **Workload Identity** — CI deploy tanpa kunci JSON (ADR-005).
