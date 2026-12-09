# Deployment

## Git workflow

- `main` = produksi. Setiap push ke `main` yang lulus CI langsung terdeploy (ADR-005).
- Kerja di branch `iter-N` (iterasi) atau `track-<nama>` (jalur paralel), lalu PR ke `main`.
- Commit: Conventional Commits + rujukan ADR, contoh `feat(rsvp): batasi pax per tamu, refs ADR-002`.
- Sebelum push: `npm run matriks` bila fitur berubah. Hook `pre-push` menolak matriks tidak valid, sintaks JS salah, dan kunci rahasia.

## Setup developer

```bash
git clone git@github.com:sitlas/undangan-pernikahan.git && cd undangan-pernikahan
npm install
npm run hooks:install
npm run serve      # http://localhost:5000 (emulator)
npm test           # butuh Java 11+
```

## Deploy

| Pemicu | Yang terjadi |
|---|---|
| Push ke `main` | CI: `quality` + `rules` → `deploy` (`hosting,firestore:rules`) |
| Pull request | CI: `quality` + `rules` → `preview` (kanal `pr-<nomor>`, 7 hari, link di PR) |
| Push ke `iter-*` | CI: `quality` + `rules` saja |

Penyiapan sekali (izin CI ke Firebase tanpa kunci): di [Cloud Shell](https://shell.cloud.google.com/?project=undangan-pernikahan-9dd88) dari folder repo, `bash tools/setup-github-deploy.sh`.

### Deploy darurat (tanpa CI)

```bash
npx firebase-tools@15 login
npx firebase-tools@15 deploy --only hosting,firestore:rules --project undangan-pernikahan-9dd88
```

Catat di `docs/iterations/` bila ini dilakukan — produksi harus tetap sama dengan `main`.

## Rollback

- **Hosting:** Firebase Console > Hosting > Release history > rilis sebelumnya > *Rollback*. Atau `git revert` lalu push ke `main`.
- **Aturan Firestore:** Console > Firestore > Rules > riwayat > pilih versi. Lalu samakan `firestore.rules` di repo lewat commit (repo tetap sumber kebenaran).
- **Data:** Firestore Spark tidak punya backup terjadwal. Sebelum perubahan besar, ekspor RSVP/ucapan/tamu dari dashboard (Unduh CSV).
