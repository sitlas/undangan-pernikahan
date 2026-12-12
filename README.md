# Undangan Pernikahan Digital — Firebase

Undangan pernikahan digital dengan konfirmasi kehadiran (RSVP), ucapan & doa, link personal per tamu, dan dashboard admin. Halaman statis di **Firebase Hosting**, data di **Cloud Firestore** (Jakarta), login admin dengan **Google** lewat Firebase Authentication — tanpa server untuk dipelihara.

Repo ini mengikuti sistem kerja **KMxLMS (WMIND)**: ADR-first, matriks fitur per lapisan, potret status di satu berkas audit, gerbang pre-push, dan CI sebagai gerbang keras. Yang berbeda hanya servernya: Firebase, bukan Laravel di VM on-premise (ADR-001).

## Status

Berkas ini sengaja tidak memuat angka yang berubah. Satu-satunya potret status yang mengikat ada di berkas audit terbaru.

| | |
|---|---|
| **Potret status terkini** | [`docs/AUDIT-PROGRESS-2026-12-09.md`](docs/AUDIT-PROGRESS-2026-12-09.md) — fitur, ADR, gerbang CI, yang menahan, urutan kerja. **Mulai dari sini.** |
| **Progres per fitur** | [`docs/matriks/matriks-fitur.json`](docs/matriks/matriks-fitur.json), ditampilkan di halaman *Matrix Fitur Undangan* |
| **Yang menahan** | Daftar `keputusan` di matriks fitur |

## Navigasi dokumen

| Lokasi | Isi | Kapan dibaca |
|---|---|---|
| `docs/AUDIT-PROGRESS-*.md` | Status kanonik: apa yang sudah jadi, apa yang menahan, urutan kerja | Sebelum menulis kode |
| `docs/adr/` | Keputusan arsitektur; nomor bebas berikutnya di `docs/adr/README.md` | Sebelum mengubah apa pun yang bersifat arsitektural |
| `docs/matriks/` | Matriks fitur 6 lapisan + aturan pengisian | Setiap commit fitur |
| `docs/blueprint/00_FOUNDATION_AND_STACK.md` | Stack, batas modul, model data | Desain fitur baru |
| `docs/assets/DESIGN-SPEC.md` | Kontrak UI: token, komponen, state wajib | Setiap pekerjaan frontend |
| `docs/iterations/` | Closure report per iterasi | Sebelum mulai iterasi baru |
| `docs/DEPLOYMENT.md` | Git workflow, setup developer, deploy, rollback | Setup awal & setiap deploy |
| `docs/runbook/` | Prosedur operasional Firebase | Saat insiden / tugas rutin |
| `CLAUDE.md` · `.claude/` | Aturan kerja untuk AI co-pilot + harness (commands, agents, hooks) | Sebelum sesi kerja dengan AI |

**Presedensi bila dokumen berselisih:** artefak kode (`firestore.rules`, `firebase.json`, `public/js/config.js`) → ADR Diterima + DESIGN-SPEC → blueprint. Selisih = utang docs-as-code; jangan ubah keputusan tanpa ADR.

## Quick start developer

```bash
git clone git@github.com:sitlas/undangan-pernikahan.git && cd undangan-pernikahan
npm install
npm run hooks:install        # gerbang pre-push — WAJIB, lihat di bawah
npm run serve                # emulator Auth + Firestore + Hosting → http://localhost:5000
npm test                     # uji aturan Firestore (butuh Java 11+)
```

`npm run hooks:install` bukan opsional. Mengikuti KMxLMS (automation-gate #8, ADR-014), repo ini tidak memakai branch protection di GitHub, jadi hook `pre-push` adalah satu-satunya lapisan yang menolak push merah dari laptop. Ia memvalidasi matriks fitur & rujukan ADR, memeriksa sintaks JavaScript, dan memindai kunci rahasia (± 1 detik). Uji aturan Firestore tetap urusan CI.

Dibuka dari `localhost`, halaman otomatis memakai emulator — data uji tidak pernah masuk ke Firestore produksi.

Detail branch, PR, deploy, dan rollback → [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Stack aktual

| Lapisan | Teknologi | Versi |
|---|---|---|
| Hosting | Firebase Hosting (statis, `public/`, cleanUrls) | — |
| Frontend | HTML + CSS + JavaScript modul ES, tanpa build step | — |
| SDK | Firebase JS SDK dari CDN gstatic (dikunci) | 13.4.0 |
| Database | Cloud Firestore, `asia-southeast2` (Jakarta), mode produksi | — |
| Validasi & otorisasi | `firestore.rules` (ADR-002) | rules v2 |
| Auth | Firebase Authentication — Google, admin per email (ADR-003) | — |
| Uji | `node:test` + `@firebase/rules-unit-testing` di emulator | 5.x |
| CI/CD | GitHub Actions + Workload Identity Federation (tanpa kunci, ADR-005) | — |
| Paket | Spark (gratis) | — |

Rincian & rasional → [`docs/blueprint/00_FOUNDATION_AND_STACK.md`](docs/blueprint/00_FOUNDATION_AND_STACK.md).

## Infrastruktur

| Komponen | Alamat |
|---|---|
| Project Firebase | `undangan-pernikahan-9dd88` (project number 189646053407) |
| Undangan | https://undangan-pernikahan-9dd88.web.app |
| Dashboard admin | https://undangan-pernikahan-9dd88.web.app/admin |
| Firestore | `(default)` · `asia-southeast2` |
| Deploy | GitHub Actions → service account `github-deploy` via pool `github` |

Tanpa VM, Docker, atau Kubernetes — deploy = push ke `main` (ADR-005).

## Aturan kerja

Wajib dipatuhi; detail di [`CLAUDE.md`](CLAUDE.md).

1. **ADR-first** — keputusan arsitektur (data model, aturan keamanan, auth, deploy) ditulis sebelum kode.
2. **Docs-as-code** — setiap perubahan fitur memperbarui `docs/matriks/matriks-fitur.json`; setiap audit/review menghasilkan berkas yang di-commit.
3. **Jujur soal status** — QA/Uji `done` hanya bila uji otomatis lulus di CI; Produksi `done` hanya setelah dicek di web.app (ADR-006 K4–K5).
4. **Security by Design** — otorisasi di `firestore.rules`, bukan dengan menyembunyikan tombol; setiap perubahan aturan disertai uji.
5. **Code = engine, data = config** — nama, jadwal, rekening hanya di `public/js/config.js`.
6. **Tanpa kunci rahasia di repo** — deploy memakai Workload Identity; hook memblokir kunci yang ter-commit.
7. **Commit** — Conventional Commits + `refs ADR-NNN`, branch `iter-N` / `track-<nama>`, PR sebelum merge ke `main`.
