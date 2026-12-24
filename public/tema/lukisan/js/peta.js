// Tema Lukisan Taman (ADR-015): isi undangan platform (invitations/{slug}.data) → kunci DATA mesin lukisan.
// Fungsi murni tanpa jaringan supaya bisa diuji di Node (tests/lukisan.test.mjs).
import { driveImageUrls, driveAudioUrls, isDriveId } from "../../../js/media.js";

/** Tulisan khusus tema yang boleh diganti lewat data.lukisan.teks. Samakan dengan validTeksLukisan() di firestore.rules. */
export const TEKS_KUNCI = {
  sapaan: 300, weddingOf: 60, ayat: 2000, ayatSumber: 120, pembukaTanggal: 300,
  kadoJudul: 60, kadoTeks: 600, hitungMundur: 120, hariH: 600, sesudahAcara: 600,
  ucapanJudul: 120, ucapanTeks: 300, dindingJudul: 120, dindingTeks: 300,
  penutup1: 2000, penutup2: 2000, hashtag: 160, hashtagDi: 10,
  galeriJudul: 60, galeriTeks: 300
};
export const HASHTAG_DI = ["penutup", "pertama", "keduanya"];
export const MAKS_KAMERA = 11;   // indeks = slot adegan mesin; 10 = galeri (ADR-016)
export const MAKS_GALERI = 12;
const KAMERA_RE = /^\d*\.?\d+,\d*\.?\d+,\d*\.?\d+,\d*\.?\d+$/;

const TZ = { "+07:00": "Asia/Jakarta", "+08:00": "Asia/Makassar", "+09:00": "Asia/Jayapura" };
const tzOf = iso => TZ[(String(iso).match(/[+-]\d\d:\d\d$/) || [])[0]] || "Asia/Jakarta";
const fmt = (iso, opts) => new Intl.DateTimeFormat("id-ID", { timeZone: tzOf(iso), ...opts }).format(new Date(iso));
const jam = iso => fmt(iso, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", ".");
const teks = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const sahTanggal = iso => typeof iso === "string" && !Number.isNaN(new Date(iso).getTime());

function rentang(e, zona) {
  const a = jam(e.start), b = sahTanggal(e.end) && e.end !== e.start ? jam(e.end) : "";
  return b && b !== a ? `${a} – ${b} ${zona}` : `${a} ${zona}`;
}

function acara(e, zona) {
  return {
    jam: rentang(e, zona),
    tempat: teks(e.venue, 200),
    alamat: teks(e.address, 300),
    peta: /^https:\/\/[^\s"'<>]+$/.test(e.maps || "") ? e.maps : ""
  };
}

/**
 * Isi undangan platform → objek yang digabung ke window.DATA mesin lukisan.
 * Selalu mengembalikan semua kunci yang diatur di sini, supaya isi lama di perangkat tamu tertimpa.
 */
export function petakan(W = {}) {
  const bride = W.bride || {}, groom = W.groom || {};
  const zona = teks(W.timezoneLabel, 10) || "WIB";
  const evs = (Array.isArray(W.events) ? W.events : []).filter(e => e && sahTanggal(e.start)).slice(0, 2);
  if (!evs.length) throw new Error("Undangan belum punya acara dengan tanggal");
  const [e1, e2] = evs;
  const satuAcara = !e2;

  const rekening = (Array.isArray(W.gifts) ? W.gifts : [])
    .filter(g => g && teks(g.bank, 60) && teks(g.number, 60)).slice(0, 5)
    .map(g => ({ bank: teks(g.bank, 60), no: teks(g.number, 60), an: teks(g.holder, 80) ? `a.n. ${teks(g.holder, 80)}` : "" }));
  const adaKado = rekening.length > 0;

  const tutup = teks(W.closing, 1000), salam = teks(W.closingGreeting, 200);
  const L = W.lukisan && typeof W.lukisan === "object" ? W.lukisan : {};
  const gb = L.gambar && typeof L.gambar === "object" ? L.gambar : {};
  const gambar = id => (isDriveId(id) ? driveImageUrls(id, 2800)[0] : "");
  const kam = Array.isArray(L.kamera) ? L.kamera : [];

  const out = {
    p1: teks(bride.nick, 30), n1: teks(bride.full, 120) || teks(bride.nick, 30), o1: teks(bride.parents, 200),
    p2: teks(groom.nick, 30), n2: teks(groom.full, 120) || teks(groom.nick, 30), o2: teks(groom.parents, 200),
    hari: fmt(e1.start, { weekday: "long" }),
    tgl: fmt(e1.start, { day: "numeric", month: "long", year: "numeric" }),
    mulai: e1.start,
    akadJudul: teks(e1.name, 60),
    resepsiJudul: satuAcara ? "" : teks(e2.name, 60),
    akad: acara(e1, zona),
    resepsi: acara(satuAcara ? e1 : e2, zona),
    satuAcara,
    rekening,
    adaKado,
    kadoJudul: adaKado ? "Kado digital" : "Doa restu",
    kadoTeks: adaKado
      ? "Doa restu Anda sudah lebih dari cukup. Bila ingin memberi tanda kasih, silakan klik di bawah."
      : "Kehadiran dan doa restu Anda adalah hadiah terindah bagi kami.",
    penutup2: tutup ? (salam ? `${tutup}\n\n${salam}` : tutup) : "Atas do’a & restunya,\nkami ucapkan terima kasih.",
    maxPax: Number.isInteger(W.maxPax) ? Math.min(10, Math.max(1, W.maxPax)) : 4,
    musik: W.music && isDriveId(W.music.id) ? driveAudioUrls(W.music.id)[0] : "",
    gambar: { utama: gambar(gb.utama), duduk: gambar(gb.duduk) },
    // galeri prewedding (ADR-016): foto dashboard (data.gallery, id Drive) → link lh3; mesin menambah =w900/=w2000
    galeri: Array.from({ length: MAKS_GALERI }, (_, i) => {
      const g = Array.isArray(W.gallery) ? W.gallery.filter(x => x && isDriveId(x.id))[i] : null;
      return g ? `https://lh3.googleusercontent.com/d/${g.id}` : "";
    }),
    kamera: Array.from({ length: MAKS_KAMERA }, (_, i) => (typeof kam[i] === "string" && KAMERA_RE.test(kam[i]) ? kam[i] : ""))
  };

  const T = L.teks && typeof L.teks === "object" ? L.teks : {};
  for (const [k, max] of Object.entries(TEKS_KUNCI)) {
    if (typeof T[k] !== "string" || T[k].length > max) continue;
    if (k === "hashtagDi" && !HASHTAG_DI.includes(T[k])) continue;
    if (k === "hashtag" && /[\r\n]/.test(T[k])) continue;
    out[k] = T[k];
  }
  return out;
}
