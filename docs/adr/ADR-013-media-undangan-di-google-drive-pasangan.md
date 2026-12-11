# ADR-013 — Media undangan di Google Drive pasangan

- Status: Diterima
- Tanggal: 11 Desember 2026

## Konteks
Pemilik platform ingin undangan punya musik latar, galeri foto, dan video, seperti layanan undangan lain. Firebase Storage sekarang hanya tersedia di paket Blaze (berbayar). Pemilik memilih penyimpanan gratis: Google Drive.

Pilihan yang ditimbang:
1. Firebase Storage: rapi dan resmi, tetapi butuh paket Blaze dan kartu pembayaran.
2. Drive milik platform (satu akun): semua kuota dan tanggung jawab berkas ada di satu akun, butuh service account atau token tersimpan.
3. **Drive milik tiap pasangan**: pasangan mengunggah dari dashboard ke Drive-nya sendiri. Gratis, kuota tersebar, platform tidak menyimpan berkas.

## Keputusan
- K1. **Drive pasangan, cakupan `drive.file`.** Dashboard meminta izin `https://www.googleapis.com/auth/drive.file` lewat `reauthenticateWithPopup` Firebase Auth (akun Google yang sama dengan dashboard). Cakupan ini hanya memberi akses ke berkas yang dibuat aplikasi, bukan isi Drive lain, dan termasuk cakupan tidak sensitif di Google.
- K2. **Token hanya di memori tab.** Token akses tidak disimpan di Firestore, `localStorage`, atau server. Berlaku ±50 menit; setelah itu dashboard meminta izin lagi.
- K3. **Satu folder per undangan.** Berkas masuk ke folder `SaraInvitation – {slug}` di Drive pasangan, lalu diberi izin `reader` untuk `anyone` (siapa saja yang punya link) supaya tamu bisa melihat. Foto dikecilkan di browser (sisi terpanjang 1600 px, JPEG 82%) sebelum diunggah.
- K4. **Yang disimpan hanya id.** `data.gallery` = daftar `{id, caption}` (maks. 12, keterangan ≤ 80 karakter), `data.music` = `{id, name}`, `data.video` = id YouTube 11 karakter. Aturan Firestore menolak URL utuh atau kunci lain. Halaman membangun alamat tampil dari id dengan cadangan berurutan:
  - gambar: `lh3.googleusercontent.com/d/{id}=w{lebar}` → `drive.google.com/thumbnail?id={id}&sz=w{lebar}`
  - musik: `drive.usercontent.google.com/download?id={id}&export=download` → `drive.google.com/uc?export=download&id={id}`
  Alamat ini **tidak dijamin Google** dan bisa berubah atau dibatasi saat lalu lintas tinggi. Karena hanya id yang disimpan, perbaikan cukup di `public/js/media.js` tanpa migrasi data. Bila semua alamat gagal, foto dihilangkan dari galeri dan tombol musik disembunyikan; undangan tetap jalan.
- K5. **Tempel link sebagai cadangan.** Pasangan juga bisa menempel link berbagi Drive (berkas yang sudah ada). Id diambil dari link; pasangan sendiri yang memastikan aksesnya "siapa saja yang memiliki link".
- K6. **Video lewat YouTube.** Video tidak diunggah ke Drive (pemutar Drive tidak stabil untuk tamu banyak). Halaman tamu menampilkan gambar sampul dan baru memuat `youtube-nocookie.com/embed/{id}` setelah tamu menekan putar.
- K7. **Musik mulai saat "Buka undangan".** Klik itu dihitung sebagai izin putar oleh browser. Tombol musik melayang untuk jeda/putar; musik dijeda saat tab disembunyikan dan saat video diputar.
- K8. **Persiapan Google Cloud (sekali, oleh pemilik platform):** aktifkan Google Drive API di proyek `undangan-pernikahan-9dd88`, tambahkan cakupan `drive.file` di layar izin OAuth, isi tautan kebijakan privasi `/privasi`, lalu ubah status aplikasi ke *In production*. Sebelum itu, hanya akun uji di layar izin yang bisa mengunggah.
- K9. **Halaman HTML tidak di-cache lama.** Bagian baru halaman tamu (`#galeri`, `#video`, tombol musik) ada di HTML, sedangkan JS selalu segar (`no-cache`). Semua respons Hosting (`source: "**"`) diberi `Cache-Control: no-cache` supaya HTML dan JS selalu sepasang; browser tetap memakai ETag sehingga yang diunduh ulang hanya berkas yang berubah. Sebelumnya HTML memakai bawaan Firebase `max-age=3600`.

## Akibat
- Tidak ada biaya penyimpanan untuk platform. Kuota memakai Drive gratis pasangan (15 GB bersama Gmail).
- Bila pasangan menghapus berkas atau mencabut berbagi di Drive, media hilang dari undangan. Dashboard menandai foto yang tidak bisa dimuat.
- Ketergantungan pada alamat Drive tidak resmi (K4). Bila Google menutupnya, pilihan pindah: Firebase Storage (Blaze) atau layanan gambar lain, dengan id tetap sebagai kunci.
- Halaman tamu memuat gambar dan audio dari domain Google; tidak ada cookie pihak ketiga sebelum tamu memutar video.
- Muncul kewajiban kebijakan privasi (`/privasi`) yang menjelaskan penggunaan data Google API (Limited Use).
