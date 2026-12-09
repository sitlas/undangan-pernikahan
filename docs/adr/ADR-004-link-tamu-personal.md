# ADR-004 — Link tamu personal

- Status: Diterima
- Tanggal: 9 Desember 2026

## Keputusan
- K1. Format link: `/?to=<nama>&g=<idTamu>`. `to` menampilkan "Kepada Yth." di sampul dan mengisi nama di formulir; `g` mengaitkan RSVP ke daftar tamu.
- K2. `idTamu` = 8 karakter acak tanpa huruf/angka yang mirip (`crypto.getRandomValues`), dibuat di dashboard.
- K3. Dashboard membuat pesan WhatsApp dari `wedding.waTemplate` (`{nama}`, `{link}`) dan mencatat `sentAt` saat tombol Kirim WA diklik.
- K4. Link tanpa parameter tetap berfungsi sebagai undangan umum.

## Akibat
- Nama di link bisa diubah tamu sendiri; tidak dianggap rahasia.
- Statistik "belum menjawab" hanya akurat untuk tamu yang dikirimi link personal.
