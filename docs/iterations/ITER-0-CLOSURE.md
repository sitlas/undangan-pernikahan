# ITER-0 — Closure report (9 Desember 2026)

## Target
Fondasi undangan di Firebase + sistem kerja KMxLMS.

## Hasil vs target

| Target | Hasil |
|---|---|
| Project Firebase, Firestore Jakarta, aturan, auth | Selesai, dicek di Console |
| Halaman undangan + dashboard | Selesai; diuji dengan Firebase tiruan |
| Login admin | Google saja (ADR-003), email/password gugur |
| Deploy | Cloud Shell 9 Des dijalankan, belum terkonfirmasi; CI + Workload Identity disiapkan |
| Sistem kerja | ADR-001…007, matriks 26 fitur, audit, pre-push, CI, halaman Matrix Fitur |

## Keputusan implementasi
- Validasi pindah ke `firestore.rules` karena tidak ada backend (ADR-001/002).
- RSVP link personal ber-id `g_<guestId>` agar bisa diubah tanpa dobel (ADR-002 K4).
- Workload Identity dipilih daripada kunci JSON di GitHub Secrets (ADR-005).

## Bug & temuan
- Panel login admin tetap tampil setelah login karena `.login{display:grid}` mengalahkan atribut `hidden` → diperbaiki dengan `[hidden]{display:none!important}`.
- Ronce di layar lebar terpotong karena `preserveAspectRatio="slice"` → SVG kini dibuat sesuai ukuran kotak dan digambar ulang saat lebar berubah.
- Emulator Firestore & CDN gstatic tidak bisa diunduh di lingkungan pembuat → uji UI memakai Firebase tiruan; uji aturan menunggu CI.

## Lanjut ke ITER-1
Lihat "Urutan kerja" di `docs/AUDIT-PROGRESS-2026-12-09.md`.
