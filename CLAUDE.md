# CLAUDE.md — Undangan Pernikahan Digital (Firebase)

**SaraInvitation** — platform undangan pernikahan digital multi-pasangan (ADR-009, ADR-010): halaman platform `/`, undangan `/u/{slug}`, dashboard pasangan `/admin`, konsol superadmin `/super`. Server = **Firebase** (Hosting + Firestore + Auth). Sistem kerja meniru **KMxLMS/WMIND**: ADR-first, matriks fitur 6 lapisan, audit sebagai potret status, gerbang pre-push + CI.

## Sumber kebenaran (BACA SEBELUM KERJA)

1. `docs/AUDIT-PROGRESS-<tanggal terbaru>.md` — status kanonik dan urutan kerja.
2. `docs/adr/README.md` — indeks ADR + nomor bebas berikutnya.
3. `docs/matriks/matriks-fitur.json` — progres per fitur × lapisan, plus `keputusan` yang menahan.
4. `docs/blueprint/00_FOUNDATION_AND_STACK.md` — stack, batas modul, model data.
5. `docs/assets/DESIGN-SPEC.md` — kontrak UI.

Presedensi: kode (`firestore.rules`, `firebase.json`, `public/js/config.js`) → ADR Diterima + DESIGN-SPEC → blueprint.

## Aturan keras

- **ADR-first.** Perubahan model data, aturan keamanan, auth, atau deploy → tulis ADR dulu (`/create-adr`). Nomor tidak pernah dipakai ulang; `git fetch` sebelum mengklaim nomor.
- **Aturan Firestore = backend.** Setiap perubahan `firestore.rules` wajib disertai uji di `tests/rules.test.mjs` di commit yang sama.
- **Matriks jujur.** `uji: done` hanya bila uji otomatis lulus di CI; uji tiruan = `partial`. `prod: done` hanya setelah dicek di https://undangan-pernikahan-9dd88.web.app; sebelumnya tulis "deploy belum terkonfirmasi" di `catatan`.
- **Data undangan di Firestore** (ADR-009). Isi tiap pasangan di `invitations/{slug}.data`, diubah dari dashboard. `config.js` hanya `firebaseConfig`, `roles`, dan contoh isi awal.
- **Tanpa rahasia.** Tidak ada kunci service account, token, atau kata sandi di repo. Deploy lewat Workload Identity (ADR-005). `apiKey` Firebase web memang publik.
- **Data produksi.** Jangan menghapus koleksi `rsvp`, `wishes`, `guests` di produksi tanpa ekspor terverifikasi dan persetujuan pemilik.
- **Uji lokal pakai emulator.** `localhost` otomatis tersambung ke emulator (`public/js/firebase.js`).

## Alur satu perubahan

1. Branch `iter-N` atau `track-<nama>` dari `main`.
2. Kode → uji → `docs/matriks/matriks-fitur.json` (+ ADR bila ada keputusan).
3. `npm run matriks` (validasi + meta git) → commit Conventional Commits + `refs ADR-NNN`.
4. Push (gerbang pre-push) → PR → CI hijau + pratinjau → merge ke `main` → CI deploy. Jangan push langsung ke `main`; GitHub tidak menahannya (ADR-014, sama dengan KMxLMS).
5. Cek web.app → ubah `prod` di matriks jadi `done` → commit.

## Harness `.claude/`

- Commands: `/start-iteration`, `/create-adr`, `/close-iteration`, `/verify-deploy`, `/check-drift`.
- Agents: `adr-guardian`, `qa-reviewer`, `security-reviewer`.
- Hooks: `vibe-guard.sh` (blokir perintah destruktif & kunci rahasia), `secret-scan.sh`.
