# ADR-006 — Sistem kerja: ADR + matriks fitur (mengikuti KMxLMS)

- Status: Diterima
- Tanggal: 9 Desember 2026

## Konteks
Repo KMxLMS (WMIND) melacak progres dengan ADR bernomor dan Matrix Fitur yang dinilai per lapisan, disinkron ke halaman artifact. Undangan memakai sistem yang sama; yang berbeda hanya servernya (Firebase, ADR-001).

## Keputusan
- K1. Keputusan dicatat di `docs/adr/` (format di `docs/adr/README.md`).
- K2. `docs/matriks/matriks-fitur.json` adalah sumber kebenaran progres, dengan skema yang sama seperti `wmind-fitur.json`: `meta`, `rows[]` (id, modul, tahap, fitur, kriteria, batas, rute, ref, status per lapisan, pic, catatan, updatedAt) dan `keputusan[]` (yang menahan pekerjaan).
- K3. Enam lapisan: Desain UI, API/rute (di sini: aturan Firestore & rute Hosting), Frontend, Backend (Firestore/Auth), QA/Uji, Produksi. Status: `done`, `partial`, `todo`, `blocked`, `na`. Tahap: Jalan, Sebagian, Mesin, Belum, Gugur.
- K4. QA/Uji `done` hanya bila ada uji otomatis yang lulus di CI (`tests/`); uji tiruan (mock) dihitung `partial`.
- K5. Produksi `done` hanya setelah perilaku dicek di `undangan-pernikahan-9dd88.web.app`; sebelum itu tulis "deploy belum terkonfirmasi" di `catatan`.
- K6. `tools/matriks.py` memvalidasi matriks dan menulis `meta.gitRev`, `gitSubject`, `lastSyncAt` dari git. Dijalankan sebelum commit yang mengubah fitur.
- K7. Halaman "Matrix Fitur Undangan" (artifact claude.ai) menampilkan snapshot matriks; diperbarui dari repo.

## Akibat
- Setiap commit fitur menyentuh tiga tempat: kode, `docs/matriks/matriks-fitur.json`, dan (bila ada keputusan) ADR baru.
