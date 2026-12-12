# DESIGN-SPEC — Undangan (v1.0, LOCKED)

Ubah hanya lewat ADR (ADR-007 adalah dasarnya).

## Token

Nilai token berasal dari template aktif di `public/js/themes.js` (ADR-008). Superadmin boleh mengganti `utama`, `aksen`, `latar` dengan HEX; token lain ikut template.

| Token CSS | Ronce Melati (bawaan) | Sakura Biru | Malam Emas | Pakai |
|---|---|---|---|---|
| `--bg` | `#FAFBF6` | `#FFFFFF` | `#F7F5F2` | Latar isi (`latar`) |
| `--soft` | `#E8EEE5` | `#EEF3FF` | `#EFE6E2` | Panel lembut |
| `--primary` | `#2E5B45` | `#2F5BEA` | `#6B1E3A` | Warna utama, tombol (`utama`) |
| `--primary-dark` | `#1D3A2C` | `#13235B` | `#2A0E18` | Sampul, panel kiri |
| `--cover-hi` | `#2A5340` | `#1E3A8A` | `#4A1426` | Kilau atas sampul |
| `--ink` | `#15241C` | `#0F1A3D` | `#23121A` | Teks |
| `--muted` | `#56665C` | `#4A5785` | `#6A5560` | Teks sekunder |
| `--accent` | `#C8921A` | `#F25C9A` | `#D4A946` | Aksen: Buka undangan, "&", fokus (`aksen`) |
| `--line` | `#D3DCCF` | `#D6E0FA` | `#E4D9D1` | Garis & border |
| Huruf judul | Italiana | Bodoni Moda | Cinzel | Nama, judul bagian |
| Huruf teks | Manrope | Plus Jakarta Sans | Lora | Semua teks lain |
| Ornamen | Ronce melati | Ronce sakura | Untaian mutiara | Sampul & panel kiri |

Template baru: rancang di dashboard > Lab tema, lalu ikuti `docs/runbook/TAMBAH-TEMA.md`. Setiap template wajib lulus kontras WCAG (teks 4.5:1, tanda & di sampul 3:1); `tests/themes.test.mjs` menjaganya.

## Komponen

Sampul · Ronce melati (SVG dari kode) · Kartu acara · Hitung mundur · Formulir RSVP (pilihan hadir/tidak, jumlah) · Formulir ucapan + daftar · Galeri + penampil foto · Video (sampul, muat saat diputar) · Tombol musik melayang · Kartu rekening + Salin · Kartu login admin · Ubin ringkasan · Tab · Tabel · Pil status · Toast.

## State wajib

| Komponen | Memuat | Kosong | Galat | Selesai |
|---|---|---|---|---|
| RSVP | "Mengirim konfirmasi…" | — | "Konfirmasi belum terkirim. Periksa koneksi internet, lalu coba lagi." | Kartu terima kasih + Ubah jawaban (link personal) |
| Ucapan | "Mengirim ucapan…" | "Belum ada ucapan. Jadilah yang pertama…" | "Ucapan belum bisa dimuat…" | "Ucapan terkirim…" |
| Galeri/musik (ADR-013) | Gambar latar `--soft` | Bagian disembunyikan | Foto yang gagal dihilangkan; tombol musik disembunyikan | — |
| Unggah ke Drive | "Mengunggah foto 1/3 ke Google Drive…" | "Belum ada musik latar." | Pesan Indonesia per sebab (izin ditutup, pop-up diblokir, Drive penuh, API belum aktif) | "… tersimpan di Google Drive Anda. Klik Simpan data undangan." |
| Dashboard | — | Teks ajakan per tab | Banner "belum terdaftar sebagai admin" | Toast tindakan |

## Aturan

- Mobile-first ≤ 540 px; ≥ 960 px panel kiri tetap.
- Target sentuh ≥ 44 px, input 16 px, fokus terlihat (kunyit).
- `prefers-reduced-motion`: ronce diam, tanpa reveal, efek jatuh disembunyikan, pembuka hanya memudar singkat, apa pun pilihan animasi pasangan (ADR-011 K5).
- Teks isi hanya dari `config.js` (ADR-007 K4).

## Halaman platform SaraInvitation (ADR-010)

Berlaku untuk `/`, layar masuk `/admin` dan `/super`, serta seluruh konsol superadmin `/super` (token tema di `body.super-page`); tidak untuk dashboard pasangan dan halaman undangan pasangan.

| Token | Nilai |
|---|---|
| Latar | `#f4f7fa`, pita `#e3ebf1` |
| Tinta / isi / redup | `#1c2b38` / `#3f5263` / `#556777` |
| Aksen | `#3d6a8c` |
| Tombol utama | `#233a4d`, teks putih |
| Garis | `#cfdae3` |
| Huruf | Cormorant Garamond (judul, merek), Manrope (isi) |
| Gambar | `public/img/sutra-biru.webp` sebagai latar pembuka & layar masuk |

Teks di atas gambar selalu di panel kaca `rgba(244,247,250,.8)` + blur. Mockup acuan: canvas "SaraInvitation — halaman pembuka" (artboard Beranda desktop, Masuk, Beranda ponsel).

## Pilihan animasi undangan (ADR-011)

| Pilihan | Nilai | Bawaan |
|---|---|---|
| Pembuka sampul | Memudar lembut · Amplop terbuka · Tirai tersingkap · Tanpa animasi | Memudar lembut |
| Efek jatuh di latar | Tidak ada · Kelopak bunga · Salju · Kilau | Tidak ada |
| Saat menggulir | Geser naik · Memudar · Membesar pelan · Langsung tampil | Geser naik |
| Ornamen sampul | Bergoyang / diam | Bergoyang |

Warna efek jatuh mengikuti token tema (kelopak & kilau dari `--accent`, salju dari `--primary`). Lapisan efek jatuh selalu `pointer-events: none` dan tidak menutupi tombol.

### Animasi buatan superadmin (ADR-012)

Dibuat di Lab animasi `/super`, tampil di tab Tema pasangan di bawah "Dari pengelola". Hanya parameter berbatas (lihat ADR-012 K2), tidak ada CSS bebas. Bentuk efek jatuh: kelopak, hati, bintang, bulat, daun, kilau; warna ikut tema (aksen/utama) atau HEX khusus.

## Galeri, musik & video (ADR-013)

- Urutan bagian tamu: Pembuka · Mempelai · Acara · **Galeri** · **Video** · RSVP · Ucapan · Tanda kasih · Penutup. Bagian kosong tidak tampil.
- Galeri: kisi 2 kolom, sudut `--radius − 4px`; bila jumlah foto ganjil, foto pertama melebar 16:10. Klik membuka penampil layar penuh (`<dialog>`): panah ‹ ›, tombol tutup, geser kiri/kanan di HP, tombol panah keyboard, Esc, klik di luar foto. Fokus ke tombol tutup saat dibuka.
- Video: rasio 16:9, gambar sampul YouTube + tombol putar warna aksen; iframe `youtube-nocookie` baru dimuat setelah diklik.
- Musik: tombol bulat 48 px di kanan bawah, muncul setelah sampul dibuka. Menyala = latar utama; dijeda = garis tepi + garis miring. Ikon berputar pelan saat menyala (diam bila gerak minimal). Naik 52 px bila ada pil pratinjau.
- Dashboard: bagian "Galeri, musik & video" di tab Data, di atas Tanda kasih. Kisi foto dengan keterangan, ← → Hapus; tombol unggah utama + kolom tempel link sebagai cadangan.
