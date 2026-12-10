# ADR-012 — Animasi buatan superadmin

- Status: Diterima (memperluas ADR-011 K1–K3)
- Tanggal: 10 Desember 2026

## Konteks
ADR-011 memberi pasangan daftar animasi tetap yang ditanam di kode. Pemilik platform ingin superadmin bisa menambah animasi baru (efek jatuh, pembuka sampul, animasi gulir) langsung dari konsol, tanpa PR dan deploy, dan pasangan bisa langsung memilihnya.

## Keputusan
- K1. **Pustaka di Firestore.** Animasi baru disimpan di `animations/{id}` dengan `id` = `k-` + huruf kecil/angka/`-` (2–30). Awalan `k-` mencegah tabrakan dengan nama bawaan ADR-011. Isi: `kind` (`jatuh` | `pembuka` | `gulir`), `name`, `status` (`draft` | `terbit`), `params`, `createdBy/createdAt/updatedBy/updatedAt`.
- K2. **Parameter, bukan kode.** Superadmin tidak menulis CSS/JS. Setiap jenis punya parameter berbatas:
  - `jatuh`: `bentuk` (kelopak/hati/bintang/bulat/daun/kilau), `warna` (`aksen` | `utama` | `#RRGGBB`), `jumlah` 6–40, `ukuran` 6–28 px, `kecepatan` 5–25 detik, `kilau` bool, `putar` bool.
  - `pembuka`: `gaya` (geser/memudar/membesar/mengecil/putar), `arah` (atas/bawah/kiri/kanan), `durasi` 300–2500 ms.
  - `gulir`: `arah` (bawah/atas/kiri/kanan/tetap), `jarak` 0–80 px, `skala` 80–110 %, `durasi` 200–1500 ms.
  Daftar & rentang tinggal di `KUSTOM` (`public/js/anim.js`) dan `validJatuh/validPembuka/validGulir` (`firestore.rules`); `tests/themes.test.mjs` menjaga keduanya sama. Halaman membangun CSS hanya dari parameter yang sudah dibersihkan ulang (`cleanParams`), jadi dokumen tidak bisa menyisipkan gaya sembarang.
- K3. **Hak akses.** Hanya superadmin yang membuat, mengubah, dan menghapus; `kind` tidak bisa diganti setelah dibuat. Animasi `terbit` dibaca siapa saja (halaman tamu, dashboard); `draft` hanya superadmin.
- K4. **Dipakai pasangan.** `theme.anim.pembuka|jatuh|gulir` boleh berisi id `k-…` bila dokumennya ada, `terbit`, dan `kind`-nya cocok (diperiksa aturan saat menyimpan). Dashboard menampilkan animasi terbit di bawah judul "Dari pengelola".
- K5. **Lab animasi** di konsol `/super`: rancang, putar ulang simulasi di undangan contoh (`?lab=1`, lewat `postMessage`, tidak menyimpan apa pun), lalu Simpan draf / Terbitkan / Tarik / Hapus.
- K6. **Bila animasi ditarik atau dihapus**, undangan yang memakainya otomatis kembali ke animasi bawaan untuk jenis itu (halaman tamu tidak bisa membaca dokumennya). Pilihan di dokumen undangan tidak diubah.
- K7. Aksesibilitas ADR-011 K5 tetap: CSS animasi kustom dibungkus `prefers-reduced-motion: no-preference`, efek jatuh disembunyikan saat gerak minimal.

## Akibat
- Halaman tamu membaca paling banyak 3 dokumen animasi tambahan bila undangan memakai animasi kustom.
- Menyimpan tema dengan animasi kustom memakai sampai 3 `get()` tambahan di aturan (masih di bawah batas 10).
- Bentuk/gerak di luar parameter ini tetap butuh kode + ADR baru.
