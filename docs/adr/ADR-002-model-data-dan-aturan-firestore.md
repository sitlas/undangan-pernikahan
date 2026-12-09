# ADR-002 — Model data & aturan Firestore

- Status: Diterima
- Tanggal: 9 Desember 2026

## Keputusan
- K1. Tiga koleksi:
  - `rsvp` — `name`, `attendance` (`hadir`|`tidak`), `pax`, `guestId?`, `note?`, `createdAt`.
  - `wishes` — `name`, `message`, `createdAt`.
  - `guests` — `name`, `phone`, `group`, `createdAt`, `sentAt?`.
- K2. Tamu tanpa login boleh **membuat** RSVP dan ucapan, dan **membaca** ucapan. Mereka tidak bisa membaca RSVP orang lain atau daftar tamu.
- K3. Validasi di aturan, bukan di browser: kunci yang diizinkan (`hasOnly`), panjang teks (nama ≤ 60, ucapan ≤ 500), `pax` 1–10 bila hadir dan 0 bila tidak, `createdAt == request.time`.
- K4. RSVP dari link personal disimpan dengan id `g_<guestId>` dan boleh ditimpa (tamu berubah pikiran, tidak dobel). RSVP tanpa link memakai id acak dan tidak bisa diubah.
- K5. Admin (`isAdmin()`) membaca semua dan menghapus RSVP/ucapan; daftar email admin ada di `firestore.rules`.

## Akibat
- Spam tetap mungkin lewat link umum; dibatasi jeda 20 detik di browser. Bila perlu, tambahkan App Check (ADR baru).
- Setiap perubahan bentuk data wajib mengubah aturan dan ujinya di commit yang sama.
