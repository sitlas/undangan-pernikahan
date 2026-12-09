# Audit progres — 9 Desember 2026

Potret status kanonik. Angka di berkas lain (README, slide) tidak mengikat.

## Ringkasan

- **26 fitur** di matriks (25 dalam lingkup, 1 gugur): 20 sudah jalan, 3 sebagian, 2 belum.
- **7 ADR** diterima (ADR-001…ADR-007). Nomor bebas berikutnya: **ADR-008**.
- **Gerbang CI:** belum pernah jalan — repo baru dibuat; run pertama terjadi saat push pertama.
- **Produksi:** project Firebase, Firestore (Jakarta), aturan keamanan, dan login Google **sudah ada dan dicek di Console**. Deploy Hosting dijalankan dari Cloud Shell 9 Des tetapi **belum terkonfirmasi** di web.app.

## Yang sudah berjalan

| Area | Bukti |
|---|---|
| Project `undangan-pernikahan-9dd88`, Firestore `asia-southeast2`, mode produksi | Firebase Console, 9 Des |
| Aturan keamanan (ADR-002/003) dipublikasikan | Console > Firestore > Rules, 11.21 WIB |
| Login Google (+ Email/Password, tidak dipakai) | Console > Authentication > Sign-in method |
| Halaman undangan & dashboard | Diuji Playwright dengan Firebase tiruan, iPhone 13 & 1440 px |

## Yang menahan

| ID | Keputusan / akses | Menahan | Menunggu |
|---|---|---|---|
| K-01 | Data pernikahan asli | 2.4, isi 1.2–1.5 | DSI |
| K-02 | Repo GitHub + push pertama | 4.4, 4.5, 4.8 | push dari Cloud Shell / laptop |
| K-03 | Service account `github-deploy` (Workload Identity) | 4.4, 4.5 | persetujuan DSI |
| K-04 | Konfirmasi deploy 9 Des di web.app | Produksi semua fitur halaman | cek web.app |
| K-06 | Matikan provider Email/Password | — | DSI |

## Utang terbuka

- Uji aturan Firestore (`tests/rules.test.mjs`, 8 uji) **belum pernah dijalankan** — emulator tidak bisa diunduh di lingkungan pembuatnya. Run pertama di CI.
- Belum ada uji end-to-end terhadap Firestore asli/emulator untuk halaman undangan.
- Tanpa App Check: spam lewat link umum masih mungkin (ADR-002, akibat).
- Sinkron terjadwal halaman Matrix Fitur belum aktif (fitur 4.8).

## Urutan kerja yang disarankan

1. Push pertama ke `sitlas/undangan-pernikahan` (K-02) → lihat CI `quality` + `rules`.
2. Jalankan `tools/setup-github-deploy.sh` di Cloud Shell (K-03) → CI `deploy` hijau.
3. Cek web.app (K-04) → naikkan `prod` di matriks.
4. Isi `public/js/config.js` dengan data asli (K-01) → PR → pratinjau → merge.
5. Nyalakan sinkron matriks terjadwal (4.8).
