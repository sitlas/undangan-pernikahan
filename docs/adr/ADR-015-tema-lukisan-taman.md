# ADR-015 — Tema Lukisan Taman (mesin lukisan bergerak di platform)

- Status: Diterima (memperluas ADR-008 K2 dan ADR-009 K6)
- Tanggal: 24 Desember 2026

## Konteks
Undangan Sitlas & Erwan dibuat di repo terpisah `sitlas/motion-web` (situs `sitlas-erwan.web.app`): satu lukisan cat air besar yang dijelajahi kamera saat tamu menggulir, dengan isi dari `data.js` dan Google Sheet. Pemilik ingin menjual undangan digital dan menjadikan tampilan ini salah satu tema SaraInvitation. Riset & rencana: dokumen "Tema Lukisan Bergerak untuk SaraInvitation: riset & rencana" (24 Des 2026). Pemilik memutuskan tetap di paket Firebase gratis (Spark).

Tema yang ada (ADR-008) hanya token warna, huruf, dan ornamen di atas satu halaman (`undangan.html`). Mesin lukisan adalah halaman yang sama sekali berbeda, jadi tidak bisa menjadi sekadar token.

## Keputusan
- K1. **Template dengan mesin sendiri.** `THEMES["lukisan-taman"]` di `themes.js` memakai kunci `mesin: "lukisan"` (`isLukisan(id)`). Token warnanya hanya untuk kartu pratinjau di dashboard. Id ditambahkan ke daftar `template` di `validThemeMap()` (dijaga `tests/themes.test.mjs` seperti tema lain).
- K2. **Alamat.** Halaman tema adalah `public/lukisan.html`, dilayani di `/l/{slug}` (rewrite Hosting). Link tamu tetap `/u/{slug}?to=&g=` (ADR-009 K2): `app.js` memindah ke `/l/{slug}` dengan query yang sama bila tema undangan (atau cache perangkat, atau pratinjau `?tema=`) adalah lukisan. Sebaliknya, `/l/{slug}` memindah ke `/u/{slug}` bila temanya bukan lukisan, dan menyimpan tema dokumen ke cache perangkat lebih dulu supaya tidak berputar.
- K3. **Mesin disalin, bukan dibagi.** `lukisan.html`, `tema/lukisan/js/teks.js`, `tema/lukisan/js/payload.js`, dan lukisan bawaan (`tema/lukisan/img/scene*.webp|jpg`) disalin dari motion-web commit `b0314e0`. Perubahan di mesin hanya tiga: aset & skrip memakai alamat `/tema/lukisan/…`, link peta `https://` dipakai langsung, dan kait `window.__lukisanIsi()` di akhir `isi()`. Perbaikan mesin di motion-web dibawa ke sini lewat PR tersendiri. Undangan Sitlas & Erwan tetap di `sitlas-erwan.web.app` sampai acara 30 Januari 2027.
- K4. **Isi dari Firestore.** `tema/lukisan/js/platform.js` membaca `invitations/{slug}` dengan aturan yang sama dengan `undangan.html` (aktif untuk tamu; pending/suspended hanya pemilik & superadmin yang masuk). `peta.js` (fungsi murni `petakan()`) memetakan `data` ke kunci mesin:
  - mempelai: `bride`/`groom` → p1/n1/o1 dan p2/n2/o2 (wanita selalu p1 karena tokoh di lukisan);
  - acara: dua acara pertama → akad/resepsi (jam dari `start`–`end` + `timezoneLabel`, hari & tanggal dari acara pertama); satu acara = satu jadwal; acara ketiga dst. tidak tampil;
  - rekening: `gifts` → rekening; tanpa rekening, adegan kado menjadi "Doa restu" tanpa tombol; `giftAddress`, galeri, dan video belum tampil di tema ini;
  - `closing` + `closingGreeting` → penutup; `maxPax` → pilihan jumlah tamu; `music.id` → musik dari Drive (ADR-013).
  `sambung.js` menyimpan hasil pemetaan di perangkat (`lukisan:{slug}`) sehingga kunjungan berikutnya tampil tanpa layar memuat. Kunjungan pertama menampilkan layar "Memuat undangan…" sampai data datang, atau pesan bila tidak ditemukan / belum aktif / gagal.
- K5. **Pengaturan khusus tema: `data.lukisan`** (opsional, divalidasi `validLukisan()`):
  - `gambar.utama`, `gambar.duduk`: id berkas Google Drive (ADR-013 K4) untuk lukisan pengganti. Kosong = lukisan bawaan.
  - `kamera`: daftar ≤ 10 teks `"x,y,w,h"` (titik bidikan per adegan, pecahan 0–1); nilai tidak sah diabaikan halaman.
  - `teks`: tulisan tema yang boleh diganti (ayat, sapaan, judul & teks adegan, penutup, hashtag). Daftar & batas panjang di `TEKS_KUNCI` (`peta.js`) = `validTeksLukisan()` (dijaga `tests/lukisan.test.mjs`).
  Dashboard belum punya formulir untuk `data.lukisan` (tahap 2); sampai itu superadmin mengisinya lewat Firebase Console. Tombol Simpan di tab Data mempertahankan `data.lukisan` yang sudah ada.
- K6. **Kehadiran & ucapan** ditulis ke `invitations/{slug}/rsvp|wishes` dengan bentuk yang sama dengan `undangan.html` dan motion-web (`payload.js`); tidak ada perubahan aturan RSVP/ucapan. Nama tamu dari `?to=` (ADR-004). Fitur motion-web yang bergantung pada Apps Script/Sheet (editor `/edit`, bingkai foto, foto asli, ucapan suara, nama tamu dari Sheet) **tidak** ikut di tahap ini.
- K7. **Dashboard.** Tab Tema menampilkan kartu Lukisan Taman; saat dipilih, warna khusus dan pilihan animasi disembunyikan dan tidak disimpan (tidak berlaku untuk mesin ini). "Pratinjau di undangan" membuka `/u/{slug}?tema=lukisan-taman` → `/l/{slug}?tema=lukisan-taman` tanpa menyimpan.
- K8. **Cache.** Gambar di `/tema/lukisan/img/**` disajikan `public, max-age=86400` (sama dengan motion-web); HTML & JS tetap `no-cache` (ADR-008 K8, ADR-013 K9).

## Akibat
- Lukisan bawaan menggambarkan Sitlas & Erwan. Untuk pasangan lain, lukisan pengganti (`data.lukisan.gambar`) diperlukan sebelum undangan dibagikan; ini keputusan produk di luar kode (paket "Dibuatkan").
- Dua salinan mesin (motion-web & platform) sampai motion-web dipensiunkan setelah 30 Januari 2027.
- Hari H pada hitung mundur dihitung menurut tanggal di Jakarta (sama dengan motion-web) apa pun zona acaranya.
- Tahap berikutnya: formulir `data.lukisan` di dashboard (gambar dari Drive, kamera, posisi teks, tulisan), QR per tamu, lalu fitur unggahan tamu lewat Apps Script untuk paket Dibuatkan.
