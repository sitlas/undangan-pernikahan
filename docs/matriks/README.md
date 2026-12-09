# Matriks fitur

`matriks-fitur.json` adalah sumber kebenaran progres (ADR-006), dengan skema yang sama seperti matriks KMxLMS (`wmind-fitur.json`).

## Lapisan & status

| Lapisan | Arti di proyek ini |
|---|---|
| `desain` | Tampilan sesuai DESIGN-SPEC |
| `api` | Aturan Firestore & rute Hosting |
| `fe` | `public/` |
| `be` | Firestore/Auth/CI (konfigurasi di Firebase & GitHub) |
| `uji` | `done` = uji otomatis lulus di CI; tiruan = `partial` |
| `prod` | `done` = dicek di web.app |

Status: `done` · `partial` · `todo` · `blocked` · `na`. Tahap: `Jalan` · `Sebagian` · `Mesin` · `Belum` · `Gugur`.

## Alur

1. Ubah baris fitur (status, `catatan`, `updatedAt`), atau tambah baris baru dengan `id` berikutnya di modulnya.
2. Keputusan yang menahan → tambah di `keputusan` (`terbuka` / `terjawab` / `gugur`).
3. `npm run matriks` → validasi + isi `meta.gitRev`, `gitSubject`, `lastSyncAt`.
4. Commit bersama kodenya.

`tools/matriks.py --check` dijalankan oleh hook pre-push dan CI.
