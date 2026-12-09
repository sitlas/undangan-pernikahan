# DESIGN-SPEC — Undangan (v1.0, LOCKED)

Ubah hanya lewat ADR (ADR-007 adalah dasarnya).

## Token

| Token | Nilai | Pakai |
|---|---|---|
| `--melati` | `#FAFBF6` | Latar isi |
| `--kembang` | `#E8EEE5` | Panel lembut |
| `--pandan` | `#2E5B45` | Warna utama, tombol |
| `--pandan-gelap` | `#1D3A2C` | Sampul, panel kiri |
| `--daun` | `#15241C` | Teks |
| `--abu` | `#56665C` | Teks sekunder |
| `--kunyit` | `#C8921A` | Aksen (tombol Buka undangan, "&", fokus) |
| `--garis` | `#D3DCCF` | Garis & border |
| Huruf judul | Italiana | Nama, judul bagian |
| Huruf teks | Manrope 400–700 | Semua teks lain |

## Komponen

Sampul · Ronce melati (SVG dari kode) · Kartu acara · Hitung mundur · Formulir RSVP (pilihan hadir/tidak, jumlah) · Formulir ucapan + daftar · Kartu rekening + Salin · Kartu login admin · Ubin ringkasan · Tab · Tabel · Pil status · Toast.

## State wajib

| Komponen | Memuat | Kosong | Galat | Selesai |
|---|---|---|---|---|
| RSVP | "Mengirim konfirmasi…" | — | "Konfirmasi belum terkirim. Periksa koneksi internet, lalu coba lagi." | Kartu terima kasih + Ubah jawaban (link personal) |
| Ucapan | "Mengirim ucapan…" | "Belum ada ucapan. Jadilah yang pertama…" | "Ucapan belum bisa dimuat…" | "Ucapan terkirim…" |
| Dashboard | — | Teks ajakan per tab | Banner "belum terdaftar sebagai admin" | Toast tindakan |

## Aturan

- Mobile-first ≤ 540 px; ≥ 960 px panel kiri tetap.
- Target sentuh ≥ 44 px, input 16 px, fokus terlihat (kunyit).
- `prefers-reduced-motion`: ronce diam, tanpa reveal.
- Teks isi hanya dari `config.js` (ADR-007 K4).
