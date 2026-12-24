# Index ADR — Undangan Pernikahan

**16 berkas ADR · 16 nomor** · terakhir diperbarui **2026-12-24** · **Nomor bebas berikutnya ADR-017** (jalankan `git fetch` sebelum mengklaim nomor).

Setiap keputusan yang mengubah cara undangan dibangun, disimpan, diamankan, atau di-deploy dicatat sebagai ADR bernomor (pola yang sama dengan repo KMxLMS).

- Nama berkas: `ADR-NNN-judul-singkat.md`, nomor tidak pernah dipakai ulang.
- Setiap butir keputusan diberi kode `K1`, `K2`, … supaya bisa dirujuk ("ADR-002 K3").
- ADR yang diganti tidak dihapus: ubah statusnya jadi `Diganti oleh ADR-NNN`.
- Setiap fitur di `docs/matriks/matriks-fitur.json` merujuk ADR-nya di kolom `ref`.

| ADR | Judul | Status |
|---|---|---|
| [ADR-001](ADR-001-firebase-sebagai-server.md) | Firebase sebagai server | Diterima |
| [ADR-002](ADR-002-model-data-dan-aturan-firestore.md) | Model data & aturan Firestore | Diterima (K1–K3 diganti ADR-009) |
| [ADR-003](ADR-003-login-admin-hanya-google.md) | Login admin hanya Google | Diterima |
| [ADR-004](ADR-004-link-tamu-personal.md) | Link tamu personal | Diterima |
| [ADR-005](ADR-005-deploy-github-actions-tanpa-kunci.md) | Deploy GitHub Actions tanpa kunci | Diterima |
| [ADR-006](ADR-006-sistem-kerja-adr-dan-matriks-fitur.md) | Sistem kerja: ADR + matriks fitur | Diterima |
| [ADR-007](ADR-007-tampilan-ronce-melati.md) | Tampilan "ronce melati" | Diterima (K2 diubah ADR-008) |
| [ADR-008](ADR-008-tema-undangan-dan-superadmin.md) | Tema undangan & peran superadmin | Diterima (K1/K3 diubah ADR-009; K2 diperluas ADR-015) |
| [ADR-009](ADR-009-platform-multi-pasangan.md) | Platform multi-pasangan & konsol superadmin | Diterima (K4/K7 diubah ADR-010) |
| [ADR-010](ADR-010-merek-sarainvitation-superadmin-dan-undangan-contoh.md) | Merek SaraInvitation, dua superadmin, undangan contoh | Diterima |
| [ADR-011](ADR-011-pilihan-animasi-undangan.md) | Pilihan animasi undangan | Diterima (diperluas ADR-012) |
| [ADR-012](ADR-012-animasi-buatan-superadmin.md) | Animasi buatan superadmin | Diterima |
| [ADR-013](ADR-013-media-undangan-di-google-drive-pasangan.md) | Media undangan di Google Drive pasangan | Diterima |
| [ADR-014](ADR-014-perlindungan-main-dan-kolaborator.md) | Perlindungan branch `main` dan kolaborator (mengikuti KMxLMS) | Diterima |
| [ADR-015](ADR-015-tema-lukisan-taman.md) | Tema Lukisan Taman (mesin lukisan bergerak di platform) | Diterima (diperluas ADR-016) |
| [ADR-016](ADR-016-galeri-dan-urutan-adegan-tema-lukisan.md) | Galeri, urutan adegan, dan kotak rekening di tema Lukisan Taman | Diterima |
