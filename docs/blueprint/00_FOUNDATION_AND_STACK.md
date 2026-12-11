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

Modul tidak saling impor kecuali lewat `firebase.js`, `config.js`, `themes.js`, `ronce.js`, `editor.js`, dan `media.js`. `drive.js` (unggah ke Google Drive, ADR-013) hanya dimuat dashboard saat pasangan mengunggah.

## Model data (ADR-009)

```
invitations/{slug}                 ownerUid?, ownerEmail?, demo? (undangan contoh tanpa pemilik, ADR-010), status(pending|active|suspended),
                                   data{bride,groom,order,opening,events[],timezoneLabel,maxPax,gifts[],giftAddress,closing,closingGreeting,waTemplate,
                                        gallery?[{id,caption}]≤12, music?{id,name}, video? (ADR-013: id Drive/YouTube saja)},
                                   theme{template, colors?{utama,aksen,latar}, anim?{pembuka,jatuh,gulir,ornamen} (ADR-011)}, createdAt, updatedAt, reviewedBy?, reviewedAt?
animations/{k-…}                   kind(jatuh|pembuka|gulir), name, status(draft|terbit), params{…}, createdBy, createdAt, updatedBy, updatedAt (ADR-012)
invitations/{slug}/rsvp/{auto | g_<guestId>}   name, attendance(hadir|tidak), pax, guestId?, note?, createdAt
invitations/{slug}/wishes/{auto}               name, message, createdAt
invitations/{slug}/guests/{guestId}            name, phone, group, createdAt, sentAt?
owners/{uid}                       slug, createdAt          (satu akun = satu undangan)
rsvp | wishes | guests | settings  data lama sebelum ADR-009: hanya-baca superadmin
```

| Data | Tamu (tanpa login) | Pemilik undangan | Superadmin (`isSuperAdmin()`) |
|---|---|---|---|
| `invitations/{slug}` | get bila `active` | get; create (pending, + `owners`); update `data`/`theme` | get, list, create, update status, delete |
| `…/rsvp` | create/update `g_` bila `active` (validasi) | read, delete | semua |
| `…/wishes` | read, create bila `active` | read, delete | semua |
| `…/guests` | — | read, write | read, write |

## Halaman

| Rute | Berkas | Isi |
|---|---|---|
| `/` | `index.html` | Halaman platform; link lama `/?to=&g=` dialihkan ke `/u/sekar-raka` |
| `/u/{slug}` | `undangan.html` + `app.js` (rewrite Hosting) | Undangan satu pasangan |
| `/admin` | `admin.html` + `admin.js` + `editor.js` | Buat undangan, data undangan, tamu, RSVP, ucapan, tema; `?inv=slug` untuk superadmin |
| `/super` | `super.html` + `super.js` + `lab-tema.js` | Konsol superadmin: pantau, setujui, nonaktifkan, Lab tema, migrasi |

## Stack & rasional

- **Firebase Hosting** — CDN global, HTTPS otomatis, rollback satu klik; cocok untuk lonjakan trafik singkat.
- **Tanpa build step** — tidak ada Node di jalur produksi; SDK dikunci versinya di URL CDN.
- **Firestore Jakarta** — latensi rendah untuk tamu di Indonesia; `onSnapshot` untuk ucapan & dashboard real-time.
- **Auth Google** — tanpa kata sandi untuk dikelola (ADR-003).
- **Workload Identity** — CI deploy tanpa kunci JSON (ADR-005).
