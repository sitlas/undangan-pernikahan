# ADR-001 — Firebase sebagai server

- Status: Diterima
- Tanggal: 9 Desember 2026

## Konteks
KMxLMS (WMIND) berjalan di server sendiri (Laravel + nginx). Undangan pernikahan adalah situs kecil, trafiknya melonjak beberapa hari saja, dan tidak boleh mati saat tamu membuka link dari WhatsApp. Tidak ada tim yang memelihara server.

## Keputusan
- K1. Server memakai Firebase, project `undangan-pernikahan-9dd88`, paket Spark (gratis).
- K2. Halaman statis di Firebase Hosting (`public/`), tanpa build step: HTML, CSS, JS modul ES murni, Firebase JS SDK dari CDN gstatic (versi dikunci, 13.4.0).
- K3. Data di Cloud Firestore, lokasi `asia-southeast2` (Jakarta), mode produksi (semua ditolak kecuali yang diizinkan `firestore.rules`).
- K4. Login lewat Firebase Authentication.
- K5. Analytics, Gemini in Firebase, dan Google Developer Program dimatikan.

## Akibat
- Tidak ada server untuk dipatch; biaya nol selama di bawah kuota Spark.
- Logika bisnis yang di KMxLMS ada di backend Laravel, di sini dipindah ke `firestore.rules` (validasi) dan ke browser (tampilan). Karena itu aturan Firestore wajib diuji (lihat ADR-006 K4).
- Lokasi Firestore tidak bisa dipindah setelah dibuat.
