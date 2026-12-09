# Architecture Decision Records

Setiap keputusan yang mengubah cara undangan dibangun, disimpan, diamankan, atau di-deploy dicatat sebagai ADR bernomor (pola yang sama dengan repo KMxLMS).

- Nama berkas: `ADR-NNN-judul-singkat.md`, nomor tidak pernah dipakai ulang.
- Setiap butir keputusan diberi kode `K1`, `K2`, … supaya bisa dirujuk ("ADR-002 K3").
- ADR yang diganti tidak dihapus: ubah statusnya jadi `Diganti oleh ADR-NNN`.
- Setiap fitur di `docs/matriks-fitur.json` merujuk ADR-nya di kolom `ref`.

| ADR | Judul | Status |
|---|---|---|
| [ADR-001](ADR-001-firebase-sebagai-server.md) | Firebase sebagai server | Diterima |
| [ADR-002](ADR-002-model-data-dan-aturan-firestore.md) | Model data & aturan Firestore | Diterima |
| [ADR-003](ADR-003-login-admin-hanya-google.md) | Login admin hanya Google | Diterima |
| [ADR-004](ADR-004-link-tamu-personal.md) | Link tamu personal | Diterima |
| [ADR-005](ADR-005-deploy-github-actions-tanpa-kunci.md) | Deploy GitHub Actions tanpa kunci | Diterima |
| [ADR-006](ADR-006-sistem-kerja-adr-dan-matriks-fitur.md) | Sistem kerja: ADR + matriks fitur | Diterima |
| [ADR-007](ADR-007-tampilan-ronce-melati.md) | Tampilan "ronce melati" | Diterima |
