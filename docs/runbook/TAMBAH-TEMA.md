# Runbook — Menambah tema undangan

Dasar: ADR-008 (K2, K7). Template tema ada di kode (`public/js/themes.js`), bukan di database. Tema baru masuk lewat commit → PR → CI → deploy, lalu superadmin bisa memilihnya di tab **Tema**.

## Cara cepat: Lab tema (disarankan)

1. Masuk dashboard (`/admin.html`) dengan akun superadmin → tab **Lab tema**.
2. **Titik awal:** pilih template yang paling mirip → *Mulai dari template ini*.
3. **Nama tema:** isi nama (mis. *Pantai Senja*). ID terisi otomatis (`pantai-senja`); boleh diubah, huruf kecil/angka/tanda `-`.
4. **Warna:** pilih 3 warna dasar (utama, aksen, latar) → *Turunkan warna lain otomatis*. Setel token satu per satu di *Semua warna (12 token)* bila perlu. Kode HEX bisa ditempel langsung.
5. **Huruf & ornamen:** pilih huruf judul, huruf teks, bentuk untaian, dan warna ornamen.
6. **Simulasi:** lihat hasilnya di undangan asli di sebelah kanan. Ganti *Sampul / Isi / RSVP* dan *HP / Laptop*. *Buka di tab baru* menghasilkan link simulasi yang bisa dikirim ke mempelai untuk dimintai pendapat (link itu tidak menyimpan apa pun).
7. **Keterbacaan warna:** semua baris harus ✓. Bila ada ✗, klik *Perbaiki kontras otomatis* atau setel warnanya.
8. **Tambahkan ke undangan:** ikuti 4 langkah di kartu bawah:
   - *Salin kode tema* → tempel di dalam `THEMES` pada `public/js/themes.js` (sebelum `};` penutup).
   - *Salin baris aturan* → ganti baris `d.template in [...]` di `validTheme()` pada `firestore.rules`.
   - Jalankan `npm run test:tema`.
   - Matriks + commit + PR (di bawah).

Draf di Lab tersimpan di peramban yang sama, jadi bisa dilanjutkan nanti.

## Commit & rilis

```bash
git checkout -b track-tema-pantai-senja origin/main
# tempel kode tema + baris aturan
npm run test:tema                      # struktur, kontras, rules == THEMES
# docs/matriks/matriks-fitur.json: catat di baris 5.1 (atau baris baru) dengan prod "todo"
# docs/assets/DESIGN-SPEC.md: tambah kolom token tema baru
npm run matriks
git commit -am "feat(tema): tambah tema Pantai Senja, refs ADR-008"
git push -u origin HEAD                # gerbang pre-push ikut menjalankan uji tema
```

Buka PR ke `main`. CI menjalankan uji aturan + uji tema dan membuat kanal pratinjau `pr-<nomor>`; cek `https://…--pr-<nomor>-….web.app/?tema=pantai-senja`. Setelah merge, CI men-deploy; pilih tema di tab **Tema** → *Simpan tema*. Ubah `prod` di matriks jadi `done` setelah dicek di web.app.

## Cara manual (tanpa Lab)

Salin satu entri di `THEMES`, ubah `id` (sama dengan kuncinya), `name`, `desc`, 12 token, `fonts`, dan `ornament`. Lalu ubah `firestore.rules` dan jalankan `npm run test:tema`. Pesan gagal uji menyebut apa yang salah, termasuk baris aturan yang benar.

| Bagian | Isi | Batas |
|---|---|---|
| `id` | `pantai-senja` | huruf kecil, angka, `-`, 3–31 karakter |
| `tokens` | 12 warna HEX `#RRGGBB` | arti tiap token: `TOKEN_INFO` di `themes.js` |
| `fonts.display`, `fonts.body` | nama huruf | hanya yang ada di `FONTS`; huruf lain = tambah ke `FONTS` dulu |
| `ornament.shape` | `melati`, `sakura`, `mutiara` | bentuk baru = ubah `bud()` dan `drawRonce()` di `app.js` + ADR |
| `ornament.*` | 4 warna HEX | benang, kuncup, tepi kuncup, putik |

## Kontras minimum (dijaga uji)

| Pasangan | Minimum |
|---|---|
| Teks utama / sekunder di latar, teks di panel lembut | 4.5 : 1 |
| Teks tombol di warna utama (`bg` di `primary`) | 4.5 : 1 |
| Teks & teks sekunder di sampul (`onCover*` di `primaryDark`) | 4.5 : 1 |
| Teks tombol Buka undangan (`accentInk` di `accent`) | 4.5 : 1 |
| Tanda & di sampul (`accent` di `primaryDark`) | 3 : 1 |

## Menghapus tema

1. Pastikan tema itu tidak sedang aktif (tab **Tema**). Bila aktif, ganti dulu ke tema lain dan simpan.
2. Hapus entri di `THEMES` dan id-nya di `firestore.rules`, jalankan `npm run test:tema`, commit, PR.
3. Bila `settings/theme` masih menunjuk id yang dihapus, undangan otomatis memakai tema bawaan (ADR-008 K4).
