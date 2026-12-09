# ADR-005 — Deploy GitHub Actions tanpa kunci

- Status: Diterima
- Tanggal: 9 Desember 2026

## Keputusan
- K1. Kode di repo GitHub private `undangan-pernikahan`, branch utama `main`.
- K2. `.github/workflows/deploy.yml`: setiap push ke `main` → uji aturan Firestore → deploy `hosting,firestore:rules`. Deploy tidak jalan bila uji gagal.
- K3. Pull request → kanal pratinjau Hosting `pr-<nomor>` (7 hari), linknya ditulis di PR. Undangan live tidak berubah.
- K4. Login ke Google Cloud lewat Workload Identity Federation: pool `github`, provider dibatasi `assertion.repository == '<owner>/undangan-pernikahan'`, service account `github-deploy` dengan peran hosting admin, rules admin, firebase viewer, service usage. Tidak ada kunci JSON di GitHub Secrets.
- K5. Penyiapan sekali jalan: `scripts/setup-github-deploy.sh` di Cloud Shell.

## Akibat
- Repo lain (atau fork) tidak bisa men-deploy ke project ini.
- Deploy manual dari laptop/Cloud Shell tetap mungkin untuk darurat.
