// ============================================================
//  SEMUA YANG PERLU ANDA UBAH ADA DI FILE INI
// ============================================================

// 1) Tempel firebaseConfig dari Firebase Console:
//    Project settings > General > Your apps > Web app > SDK setup and configuration > Config
export const firebaseConfig = {
  apiKey: "AIzaSyC2lUxGsYvukbR_Vz08ifCj1_FC1KqZnqE",
  authDomain: "undangan-pernikahan-9dd88.firebaseapp.com",
  projectId: "undangan-pernikahan-9dd88",
  storageBucket: "undangan-pernikahan-9dd88.firebasestorage.app",
  messagingSenderId: "189646053407",
  appId: "1:189646053407:web:191e1e2f1466bade71f52a"
};

// Superadmin platform (ADR-009 K4). Hanya untuk tampilan (konsol /super, tombol di dashboard);
// pengaman sebenarnya adalah isSuperAdmin() di firestore.rules. Samakan daftar ini dengan aturan itu.
export const roles = {
  superadmins: ["sitlaswb@gmail.com", "dataserver.bgr@gmail.com"]
};

// 2) Contoh isi undangan. Sejak ADR-009 isi undangan setiap pasangan disimpan di Firestore
//    (invitations/{slug}.data) dan diubah dari dashboard. Objek ini dipakai sebagai isi awal
//    undangan baru, simulasi Lab tema, dan impor undangan Sekar & Raka (/u/sekar-raka).
export const wedding = {
  bride: {
    nick: "Sekar",
    full: "Sekar Ayu Larasati, S.T.",
    parents: "Putri dari Bapak Hadi Santoso & Ibu Retno Wulan",
    instagram: "" // contoh: "sekar.ayu" (kosongkan jika tidak ada)
  },
  groom: {
    nick: "Raka",
    full: "Raka Pradipta, S.Ars.",
    parents: "Putra dari Bapak Budi Hartono & Ibu Sri Lestari",
    instagram: ""
  },

  // Urutan nama di sampul: "groom-first" atau "bride-first"
  order: "bride-first",

  opening: {
    greeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    text: "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami. Merupakan suatu kehormatan apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."
  },

  // Waktu dalam format ISO dengan zona waktu. +07:00 = WIB, +08:00 = WITA, +09:00 = WIT
  events: [
    {
      name: "Akad Nikah",
      start: "2027-02-14T08:00:00+07:00",
      end: "2027-02-14T10:00:00+07:00",
      venue: "Masjid Agung Al-Azhar",
      address: "Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan",
      maps: "https://maps.google.com/?q=Masjid+Agung+Al-Azhar+Jakarta"
    },
    {
      name: "Resepsi",
      start: "2027-02-14T11:00:00+07:00",
      end: "2027-02-14T14:00:00+07:00",
      venue: "Gedung Serbaguna Melati",
      address: "Jl. Melati No. 12, Kebayoran Baru, Jakarta Selatan",
      maps: "https://maps.google.com/?q=Kebayoran+Baru+Jakarta"
    }
  ],
  timezoneLabel: "WIB",

  // Batas jumlah orang per RSVP (maksimal 10, sesuai firestore.rules)
  maxPax: 4,

  // Amplop digital. Kosongkan array [] untuk menyembunyikan bagian ini.
  gifts: [
    { bank: "BCA", number: "1234567890", holder: "Sekar Ayu Larasati" },
    { bank: "Mandiri", number: "0987654321", holder: "Raka Pradipta" }
  ],
  giftAddress: "", // alamat kirim kado fisik (opsional)

  closing: "Atas kehadiran dan doa restunya, kami ucapkan terima kasih.",
  closingGreeting: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",

  // Pesan WhatsApp yang dibuat dari dashboard admin. {nama} dan {link} diganti otomatis.
  waTemplate:
    "Kepada Yth.\n*{nama}*\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami.\n\nInfo lengkap, konfirmasi kehadiran, dan ucapan:\n{link}\n\nMerupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.\n\nTerima kasih."
};
