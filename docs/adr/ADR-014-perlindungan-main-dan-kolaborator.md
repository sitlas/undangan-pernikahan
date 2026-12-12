# ADR-014 — Perlindungan branch `main` dan kolaborator (mengikuti KMxLMS)

- Status: Diterima (melengkapi ADR-005 dan ADR-006)
- Tanggal: 12 Desember 2026

## Konteks
Repo kini dikerjakan lebih dari satu orang: R1 (`dataserverbgr`) menjadi collaborator, dan aplikasi GitHub **Claude** dipasang agar Claude milik R1 bisa ikut membangun. Di repo pribadi GitHub, setiap collaborator mendapat hak tulis penuh, termasuk push langsung ke `main`, dan setiap push ke `main` langsung terdeploy ke produksi (ADR-005).

KMxLMS (`vibe_ecc_toolkit/rules/automation-gate.md` butir 8) menyusun dua lapis gerbang: (1) di server, branch protection / required status check pada PR ke `main`; (2) cadangan di laptop, hook `pre-push` ber-`core.hooksPath` yang menolak push bila gerbang lokal gagal. Repo KMxLMS private di plan Free, jadi GitHub menolak lapis 1 (`403 Upgrade to GitHub Pro or make this repository public`, KMxLMS PR #66) dan yang dipakai hanya lapis 2.

Repo undangan saat ini publik, sehingga lapis 1 sebenarnya tersedia. Ruleset `main` sempat dipasang pada 12 Desember 2026, lalu dihapus atas keputusan pemilik.

## Keputusan
- K1. **Samakan persis dengan KMxLMS: tanpa ruleset/branch protection di GitHub.** Gerbang yang menolak push adalah hook `pre-push` (`npm run hooks:install`), wajib untuk setiap orang yang clone repo, ditambah CI pada PR.
- K2. **Push langsung ke `main` dilarang oleh aturan kerja, bukan oleh GitHub.** Semua perubahan lewat branch `iter-N`/`track-<nama>` → PR → CI hijau → merge (`CLAUDE.md`). Ini berlaku juga untuk Claude.
- K3. **Aplikasi GitHub Claude dipasang di akun pemilik repo (`sitlas`), hanya untuk repo ini** ("Only select repositories"). Aplikasi yang dipasang di akun collaborator tidak menjangkau repo milik akun lain.
- K4. Jalan darurat `git push --no-verify` tetap ada (sama seperti KMxLMS) dan hanya dipakai bila hook rusak, dengan alasan dicatat di PR.

## Akibat
- GitHub tidak menahan push merah atau push langsung ke `main`; yang menahan hanya hook di laptop yang sudah memasangnya dan disiplin alur PR. `core.hooksPath` tidak ikut ter-clone, karena itu langkah pasang hook wajib di Quick start.
- CI tetap berjalan pada setiap PR dan push ke `main`, tetapi bukan syarat merge yang ditegakkan GitHub.
- Bila kelak ingin lapis 1, cukup buat ruleset di Settings → Rules (wajib PR, check `Matriks, ADR & sintaks` dan `Uji aturan Firestore (ADR-002)`, blok force push) dan ganti ADR ini.
