/* Isi bawaan tema Lukisan Taman di platform SaraInvitation (ADR-015).
   Dibuat ulang dari data.js motion-web oleh tools/salin-mesin-lukisan.py; jangan disunting langsung.
   Isi undangan yang sebenarnya datang dari Firestore (invitations/{slug}.data) lewat platform.js. */
window.DATA = {

  /* --- Undangan di platform: /l/{slug} --- */
  slug: (location.pathname.match(/^\/l\/([a-z0-9-]{3,40})\/?$/) || [])[1] || '',

  /* Google Sheet motion-web tidak dipakai di platform */
  sheetUrl: '',

  /* --- Layar pertama --- */
  kepada: 'Kepada Yth.',
  tamu: 'Bapak/Ibu/Saudara/i',            // dipakai kalau link tidak memakai ?to=Nama
  sapaan: 'Dengan hormat, kami mengundang Anda.',
  weddingOf: 'The Wedding of',

  /* --- Ayat --- */
  ayat: '"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu istri-istri dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda bagi kaum yang berpikir."',
  ayatSumber: 'QS. Ar-Rum: 21',

  /* --- Mempelai --- */
  p1: '',                            // nama panggilan mempelai wanita
  n1: '',
  o1: '',
  p2: '',                             // nama panggilan mempelai pria
  n2: '',
  o2: '',

  /* --- Tanggal --- */
  pembukaTanggal: 'Dengan penuh syukur, insya Allah akan dilaksanakan pada',
  hari: '',
  tgl: '',
  mulai: '2027-01-30T08:00:00+07:00',      // untuk hitung mundur: tahun-bulan-tanggal T jam:menit

  /* --- Akad & resepsi --- */
  akadJudul: 'Akad nikah',
  akad: { jam: '', tempat: '', alamat: '', peta: '' },
  resepsiJudul: 'Resepsi',
  resepsi: { jam: '', tempat: '', alamat: '', peta: '' },

  /* --- Galeri foto prewedding (ADR-035): adegan sesudah akad & resepsi; diisi lewat /edit → Galeri.
     Kosong semua = adegan galeri tidak tampil. --- */
  galeriJudul: 'Galeri',
  galeriTeks: 'Sepenggal kisah kami sebelum hari bahagia',
  galeri: ['', '', '', '', '', '', '', '', '', '', '', ''],

  /* --- Kado digital --- */
  kadoJudul: 'Kado digital',
  kadoTeks: 'Doa restu Anda sudah lebih dari cukup. Bila ingin memberi tanda kasih, silakan klik di bawah.',
  kadoTombol: 'Lihat rekening',
  rekening: [],

  /* --- Hitung mundur, kehadiran & ucapan --- */
  hitungMundur: 'Menuju hari bahagia',
  /* pengganti hitung mundur pada hari H dan sesudahnya (ADR-017) */
  hariH: 'Hari ini hari bahagia kami. Terima kasih atas doa dan kehadiran Anda.',
  sesudahAcara: 'Terima kasih atas doa dan kehadiran Anda di hari bahagia kami.',
  /* adegan terakhir: doa & ucapan para tamu (ADR-017) */
  dindingJudul: 'Doa & ucapan',
  twibbonTombol: '',   // tombol ke halaman bingkai foto (/twibbon); kosongkan untuk menyembunyikan
  dindingTeks: 'Dari keluarga dan sahabat untuk kedua mempelai',
  ucapanJudul: 'Kehadiran & ucapan',
  ucapanTeks: 'Konfirmasi kehadiran dan kirimkan doa untuk kedua mempelai',

  /* --- Musik latar: link MP3 (unggah lewat /edit). Kosong = tanpa musik --- */
  musik: '',

  /* --- Tampilan (ADR-014): diatur lewat /edit → Tampilan. Kosong = bawaan.
     gambar: link gambar pengganti. kamera.N: "x,y,lebar,tinggi" titik & luas bidikan adegan N (0–1 dari gambar).
     posisi.hp / posisi.laptop: "x,y" tengah kotak teks & tepi atasnya (% layar), per kotak teks. --- */
  /* gambar: utama = gambar 1 (adegan 1), duduk = gambar 2, g3–g5 = gambar 3–5 (ADR-015).
     dari.X = slot adegan mulai + 1 (2–11; 11 = galeri); '' = bawaan (gambar 2: akad & resepsi), '0' = gambar 2 tidak dipakai. */
  gambar: { utama: '', duduk: '', g3: '', g4: '', g5: '', dari: { duduk: '', g3: '', g4: '', g5: '' } },
  kamera: ['', '', '', '', '', '', '', '', '', '', ''],   // indeks = slot adegan; 10 = galeri (ADR-035)
  posisi: {
    hp: { s0: '', s0b: '', s0t: '', s1: '', s2: '', s3: '', s4: '', s5: '', s6: '', s7: '', s8: '', s8t: '', s9: '', s10: '' },
    laptop: { s0: '', s0b: '', s0t: '', s1: '', s2: '', s3: '', s4: '', s5: '', s6: '', s7: '', s8: '', s8t: '', s9: '', s10: '' }
  },

  /* --- Hashtag (ADR-016): kosong = tidak tampil. hashtagDi: 'penutup' | 'pertama' | 'keduanya' --- */
  hashtag: '',
  hashtagDi: 'penutup',

  /* --- Penutup --- */
  penutup1: 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restunya untuk pernikahan kami.',
  penutup2: 'Atas do’a & restunya,\nkami ucapkan terima kasih.'
};
