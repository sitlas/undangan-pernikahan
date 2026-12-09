---
description: Tulis ADR baru sebelum perubahan arsitektural
---
1. `git fetch --all`, baca `docs/adr/README.md`, klaim **nomor bebas berikutnya** dan perbarui baris itu.
2. Buat `docs/adr/ADR-NNN-judul-singkat.md` dengan bagian: Status, Tanggal, Konteks, Keputusan (butir K1, K2, …), Akibat.
3. Bila menggantikan ADR lama: ubah status ADR lama jadi `Diganti oleh ADR-NNN`, jangan hapus.
4. Tambah baris di tabel indeks `docs/adr/README.md`.
5. Rujuk ADR baru di kolom `ref` fitur terkait di `docs/matriks/matriks-fitur.json`, lalu `npm run matriks`.
Topik: $ARGUMENTS
