// Uji aturan Firestore — platform multi-pasangan (ADR-009, ADR-002, ADR-008).
// Dijalankan oleh `npm test` di emulator.
import { test, before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment, assertSucceeds, assertFails
} from "@firebase/rules-unit-testing";
import {
  doc, setDoc, getDoc, getDocs, addDoc, deleteDoc, updateDoc, collection, query, where,
  serverTimestamp, writeBatch
} from "firebase/firestore";

const SUPER = "sitlaswb@gmail.com";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-undangan",
    firestore: { rules: readFileSync("firestore.rules", "utf8") }
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

// ---------- Konteks ----------
const tamu = () => env.unauthenticatedContext().firestore();
const superadmin = () => env.authenticatedContext("su", { email: SUPER, email_verified: true }).firestore();
const superBelumVerifikasi = () => env.authenticatedContext("su2", { email: SUPER, email_verified: false }).firestore();
const andi = () => env.authenticatedContext("uid-andi", { email: "andi@contoh.com", email_verified: true }).firestore();
const budi = () => env.authenticatedContext("uid-budi", { email: "budi@contoh.com", email_verified: true }).firestore();
const belumVerifikasi = () => env.authenticatedContext("uid-x", { email: "x@contoh.com", email_verified: false }).firestore();

// ---------- Data ----------
const data = (o = {}) => ({
  bride: { nick: "Sinta", full: "Sinta", parents: "", instagram: "" },
  groom: { nick: "Andi", full: "Andi", parents: "", instagram: "" },
  order: "bride-first",
  events: [{ name: "Akad", start: "2027-05-01T08:00:00+07:00", end: "2027-05-01T10:00:00+07:00", venue: "Masjid", address: "Jl. A", maps: "" }],
  maxPax: 4,
  gifts: [],
  ...o
});
const theme = (o = {}) => ({ template: "ronce-melati", ...o });

// Undangan baru dari pendaftaran mandiri (batch undangan + owners/{uid}).
function daftar(db, uid, email, slug, over = {}) {
  const b = writeBatch(db);
  b.set(doc(db, "invitations", slug), {
    ownerUid: uid, ownerEmail: email, status: "pending",
    data: data(), theme: theme(),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over
  });
  b.set(doc(db, "owners", uid), { slug, createdAt: serverTimestamp() });
  return b.commit();
}

// Siapkan undangan langsung di database (melewati aturan).
async function seed(slug, status = "active", ownerUid = "uid-andi") {
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(doc(db, "invitations", slug), {
      ownerUid, ownerEmail: "andi@contoh.com", status, data: data(), theme: theme(),
      createdAt: new Date(), updatedAt: new Date()
    });
    await setDoc(doc(db, "owners", ownerUid), { slug, createdAt: new Date() });
  });
}

const rsvp = (o = {}) => ({ name: "Budi", attendance: "hadir", pax: 2, createdAt: serverTimestamp(), ...o });
const wish = (o = {}) => ({ name: "Budi", message: "Selamat!", createdAt: serverTimestamp(), ...o });

// ---------- Pendaftaran ----------
test("daftar: akun Google terverifikasi bisa membuat undangan pending", async () => {
  await assertSucceeds(daftar(andi(), "uid-andi", "andi@contoh.com", "andi-sinta"));
});

test("daftar: tidak bisa langsung active, pakai uid/email orang lain, atau slug tidak valid", async () => {
  await assertFails(daftar(andi(), "uid-andi", "andi@contoh.com", "andi-sinta", { status: "active" }));
  await assertFails(daftar(andi(), "uid-budi", "budi@contoh.com", "andi-sinta"));
  await assertFails(daftar(andi(), "uid-andi", "andi@contoh.com", "Andi Sinta"));
  await assertFails(daftar(andi(), "uid-andi", "andi@contoh.com", "ab"));
  await assertFails(daftar(belumVerifikasi(), "uid-x", "x@contoh.com", "x-y-z"));
  await assertFails(daftar(tamu(), "uid-andi", "andi@contoh.com", "andi-sinta"));
});

test("daftar: satu akun hanya satu undangan, slug yang sudah dipakai ditolak", async () => {
  await assertSucceeds(daftar(andi(), "uid-andi", "andi@contoh.com", "andi-sinta"));
  await assertFails(daftar(andi(), "uid-andi", "andi@contoh.com", "andi-sinta-2"));
  await assertFails(daftar(budi(), "uid-budi", "budi@contoh.com", "andi-sinta"));
});

test("daftar: undangan tanpa penanda owners, atau data tidak lengkap, ditolak", async () => {
  const db = andi();
  await assertFails(setDoc(doc(db, "invitations", "andi-sinta"), {
    ownerUid: "uid-andi", ownerEmail: "andi@contoh.com", status: "pending",
    data: data(), theme: theme(), createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
  await assertFails(daftar(db, "uid-andi", "andi@contoh.com", "andi-sinta", { data: { bride: { nick: "S" } } }));
  await assertFails(daftar(db, "uid-andi", "andi@contoh.com", "andi-sinta", { theme: { template: "liar" } }));
  await assertFails(daftar(db, "uid-andi", "andi@contoh.com", "andi-sinta", { reviewedBy: "aku" }));
});

// ---------- Membaca undangan ----------
test("baca: tamu hanya membaca undangan active", async () => {
  await seed("aktif", "active");
  await seed("tunggu", "pending", "uid-budi");
  await assertSucceeds(getDoc(doc(tamu(), "invitations", "aktif")));
  await assertFails(getDoc(doc(tamu(), "invitations", "tunggu")));
});

test("baca: pemilik membaca undangan pending miliknya; orang lain tidak", async () => {
  await seed("tunggu", "pending", "uid-andi");
  await assertSucceeds(getDoc(doc(andi(), "invitations", "tunggu")));
  await assertFails(getDoc(doc(budi(), "invitations", "tunggu")));
  await assertSucceeds(getDoc(doc(andi(), "owners", "uid-andi")));
  await assertFails(getDoc(doc(budi(), "owners", "uid-andi")));
});

test("baca: hanya superadmin terverifikasi yang bisa melihat daftar semua undangan", async () => {
  await seed("aktif", "active");
  await assertSucceeds(getDocs(collection(superadmin(), "invitations")));
  await assertFails(getDocs(collection(andi(), "invitations")));
  await assertFails(getDocs(collection(tamu(), "invitations")));
  await assertFails(getDocs(collection(superBelumVerifikasi(), "invitations")));
});

// ---------- Mengubah undangan ----------
test("ubah: pemilik bisa mengubah isi & tema, tidak bisa mengubah status/pemilik", async () => {
  await seed("andi-sinta", "pending", "uid-andi");
  const r = doc(andi(), "invitations", "andi-sinta");
  await assertSucceeds(updateDoc(r, { data: data({ maxPax: 6 }), updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(r, { theme: theme({ template: "sakura-biru", colors: { aksen: "#FF0066" } }), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(r, { status: "active", updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(r, { ownerUid: "uid-budi", updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(r, { data: data({ maxPax: 50 }), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(r, { theme: theme({ colors: { utama: "biru" } }), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(budi(), "invitations", "andi-sinta"), { data: data(), updatedAt: serverTimestamp() }));
});

test("ubah: superadmin bisa menyetujui, menangguhkan, dan menghapus; tidak bisa memindah pemilik", async () => {
  await seed("andi-sinta", "pending", "uid-andi");
  const r = doc(superadmin(), "invitations", "andi-sinta");
  await assertSucceeds(updateDoc(r, { status: "active", reviewedBy: SUPER, reviewedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(r, { status: "suspended" }));
  await assertFails(updateDoc(r, { status: "dihapus" }));
  await assertFails(updateDoc(r, { ownerUid: "uid-budi" }));
  await assertSucceeds(deleteDoc(r));
  await seed("lagi", "active");
  await assertFails(deleteDoc(doc(andi(), "invitations", "lagi")));
});

test("ubah: superadmin bisa membuat undangan langsung (impor)", async () => {
  await assertSucceeds(setDoc(doc(superadmin(), "invitations", "sekar-raka"), {
    ownerUid: "su", ownerEmail: SUPER, status: "active", data: data(), theme: theme(),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  }));
});

// ---------- Superadmin kedua & undangan contoh (ADR-010) ----------
const superKedua = () => env.authenticatedContext("su-b", { email: "dataserver.bgr@gmail.com", email_verified: true }).firestore();

test("superadmin kedua (dataserver.bgr) punya hak yang sama", async () => {
  await seed("andi-sinta", "pending", "uid-andi");
  await assertSucceeds(getDocs(collection(superKedua(), "invitations")));
  await assertSucceeds(updateDoc(doc(superKedua(), "invitations", "andi-sinta"), { status: "active" }));
  await assertSucceeds(getDocs(collection(superKedua(), "rsvp")));
  const palsu = env.authenticatedContext("x", { email: "dataserver.bgr@gmail.com", email_verified: false }).firestore();
  await assertFails(getDocs(collection(palsu, "invitations")));
  // email tanpa titik adalah akun lain di Firebase Auth: bukan superadmin
  const tanpaTitik = env.authenticatedContext("y", { email: "dataserverbgr@gmail.com", email_verified: true }).firestore();
  await assertFails(getDocs(collection(tanpaTitik, "invitations")));
});

test("undangan contoh: dibuat superadmin tanpa pemilik, tetap bisa dikelola superadmin", async () => {
  const isi = { status: "active", demo: true, data: data(), theme: theme(),
    createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  // demo tidak boleh punya pemilik
  await assertFails(setDoc(doc(superadmin(), "invitations", "sekar-raka"), { ...isi, ownerUid: "su", ownerEmail: SUPER }));
  await assertFails(setDoc(doc(andi(), "invitations", "sekar-raka"), isi));
  await assertSucceeds(setDoc(doc(superadmin(), "invitations", "sekar-raka"), isi));

  const r = doc(superKedua(), "invitations", "sekar-raka");
  await assertSucceeds(updateDoc(r, { data: data({ maxPax: 2 }), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(r, { ownerUid: "uid-andi" }));
  await assertFails(updateDoc(r, { demo: false }));
  await assertSucceeds(getDoc(doc(tamu(), "invitations", "sekar-raka")));
  await assertFails(updateDoc(doc(andi(), "invitations", "sekar-raka"), { data: data(), updatedAt: serverTimestamp() }));
  await assertFails(getDoc(doc(andi(), "invitations", "sekar-raka", "guests", "x")));
  // tidak ada yang bisa mengklaim undangan contoh lewat owners/{uid}
  await assertFails(setDoc(doc(andi(), "owners", "uid-andi"), { slug: "sekar-raka", createdAt: serverTimestamp() }));
  // tamu tetap bisa RSVP & ucapan di undangan contoh yang aktif
  await assertSucceeds(addDoc(collection(tamu(), "invitations", "sekar-raka", "rsvp"), rsvp()));
  await assertSucceeds(addDoc(collection(tamu(), "invitations", "sekar-raka", "wishes"), wish()));
});

// ---------- Pilihan animasi (ADR-011) ----------
test("tema: pemilik bisa menyimpan pilihan animasi yang valid; nilai asing ditolak", async () => {
  await seed("andi-sinta", "active", "uid-andi");
  const r = doc(andi(), "invitations", "andi-sinta");
  const simpan = anim => updateDoc(r, { theme: theme({ anim }), updatedAt: serverTimestamp() });
  await assertSucceeds(simpan({ pembuka: "amplop", jatuh: "kelopak", gulir: "zoom", ornamen: false }));
  await assertSucceeds(simpan({ jatuh: "salju" }));
  await assertSucceeds(simpan({}));
  await assertFails(simpan({ pembuka: "meledak" }));
  await assertFails(simpan({ jatuh: "hujan" }));
  await assertFails(simpan({ gulir: "putar" }));
  await assertFails(simpan({ ornamen: "ya" }));
  await assertFails(simpan({ musik: "lagu.mp3" }));
  await assertFails(simpan("amplop"));
  await assertFails(updateDoc(doc(budi(), "invitations", "andi-sinta"), { theme: theme({ anim: { jatuh: "kilau" } }), updatedAt: serverTimestamp() }));
});

// ---------- Animasi buatan superadmin (ADR-012) ----------
const animDoc = (o = {}) => ({
  kind: "jatuh", name: "Hati merah", status: "terbit",
  params: { bentuk: "hati", warna: "#D04A6A", jumlah: 18, ukuran: 14, kecepatan: 12, kilau: false, putar: true },
  createdBy: SUPER, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...o
});

test("animasi kustom: hanya superadmin yang membuat/mengubah/menghapus, dengan parameter valid", async () => {
  const r = db => doc(db, "animations", "k-hati-merah");
  await assertSucceeds(setDoc(r(superadmin()), animDoc()));
  await assertSucceeds(setDoc(doc(superKedua(), "animations", "k-buka-geser"),
    animDoc({ kind: "pembuka", name: "Geser kiri", params: { gaya: "geser", arah: "kiri", durasi: 900 } })));
  await assertSucceeds(setDoc(doc(superadmin(), "animations", "k-masuk-kanan"),
    animDoc({ kind: "gulir", name: "Dari kanan", status: "draft", params: { arah: "kanan", jarak: 40, skala: 95, durasi: 700 } })));
  await assertFails(setDoc(r(andi()), animDoc()));
  await assertFails(setDoc(doc(superadmin(), "animations", "hati"), animDoc()));          // tanpa awalan k-
  await assertFails(setDoc(doc(superadmin(), "animations", "k-x1"), animDoc({ params: { ...animDoc().params, jumlah: 500 } })));
  await assertFails(setDoc(doc(superadmin(), "animations", "k-x2"), animDoc({ params: { ...animDoc().params, warna: "red" } })));
  await assertFails(setDoc(doc(superadmin(), "animations", "k-x3"), animDoc({ params: { ...animDoc().params, css: "x" } })));
  await assertFails(setDoc(doc(superadmin(), "animations", "k-x4"), animDoc({ kind: "musik" })));
  await assertFails(setDoc(doc(superadmin(), "animations", "k-x5"), animDoc({ kind: "pembuka" })));   // parameter jenis lain
  // jenis tidak bisa diganti; status bisa
  await assertFails(updateDoc(r(superadmin()), { kind: "gulir", params: { arah: "kanan", jarak: 40, skala: 95, durasi: 700 }, updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(r(superadmin()), { status: "draft", updatedAt: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(superadmin(), "animations", "k-masuk-kanan")));
  await assertFails(deleteDoc(r(andi())));
});

test("animasi kustom: yang terbit dibaca publik, draf hanya superadmin", async () => {
  await env.withSecurityRulesDisabled(async c => {
    await setDoc(doc(c.firestore(), "animations", "k-terbit"), animDoc({ createdAt: new Date(), updatedAt: new Date() }));
    await setDoc(doc(c.firestore(), "animations", "k-draf"), animDoc({ status: "draft", createdAt: new Date(), updatedAt: new Date() }));
  });
  await assertSucceeds(getDoc(doc(tamu(), "animations", "k-terbit")));
  await assertFails(getDoc(doc(tamu(), "animations", "k-draf")));
  await assertSucceeds(getDoc(doc(superadmin(), "animations", "k-draf")));
  await assertSucceeds(getDocs(query(collection(andi(), "animations"), where("status", "==", "terbit"))));
  await assertFails(getDocs(collection(andi(), "animations")));
  await assertSucceeds(getDocs(collection(superadmin(), "animations")));
});

test("tema: pasangan boleh memilih animasi kustom yang terbit dan jenisnya cocok", async () => {
  await seed("andi-sinta", "active", "uid-andi");
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    await setDoc(doc(db, "animations", "k-hati"), animDoc({ createdAt: new Date(), updatedAt: new Date() }));
    await setDoc(doc(db, "animations", "k-draf"), animDoc({ status: "draft", createdAt: new Date(), updatedAt: new Date() }));
    await setDoc(doc(db, "animations", "k-buka"), animDoc({ kind: "pembuka", params: { gaya: "putar", arah: "kanan", durasi: 1200 }, createdAt: new Date(), updatedAt: new Date() }));
  });
  const r = doc(andi(), "invitations", "andi-sinta");
  const simpan = anim => updateDoc(r, { theme: theme({ anim }), updatedAt: serverTimestamp() });
  await assertSucceeds(simpan({ jatuh: "k-hati", pembuka: "k-buka", gulir: "zoom" }));
  await assertFails(simpan({ jatuh: "k-draf" }));       // belum terbit
  await assertFails(simpan({ pembuka: "k-hati" }));     // jenis tidak cocok
  await assertFails(simpan({ jatuh: "k-tidak-ada" }));  // tidak ada
});

// ---------- Media di Google Drive & YouTube (ADR-013) ----------
test("data: galeri, musik, dan video hanya berupa id yang valid", async () => {
  await seed("andi-sinta", "active", "uid-andi");
  const r = doc(andi(), "invitations", "andi-sinta");
  const simpan = o => updateDoc(r, { data: data(o), updatedAt: serverTimestamp() });
  const fid = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  await assertSucceeds(simpan({ gallery: [{ id: fid, caption: "Lamaran" }], music: { id: fid, name: "Lagu kami" }, video: "dQw4w9WgXcQ" }));
  await assertSucceeds(simpan({ gallery: [] }));
  await assertFails(simpan({ gallery: Array.from({ length: 13 }, () => ({ id: fid })) }));
  await assertFails(simpan({ music: { id: "https://contoh.com/lagu.mp3" } }));
  await assertFails(simpan({ music: { id: fid, url: "https://contoh.com" } }));
  await assertFails(simpan({ video: "https://youtu.be/dQw4w9WgXcQ" }));
  await assertFails(simpan({ gallery: "foto.jpg" }));
});

// ---------- Tema Lukisan Taman (ADR-015) ----------
test("tema lukisan: pemilik bisa memilih lukisan-taman", async () => {
  await seed("andi-sinta", "active", "uid-andi");
  const r = doc(andi(), "invitations", "andi-sinta");
  await assertSucceeds(updateDoc(r, { theme: theme({ template: "lukisan-taman" }), updatedAt: serverTimestamp() }));
});

test("data.lukisan: gambar id Drive, kamera ≤ 10, tulisan tema yang dikenal saja", async () => {
  await seed("andi-sinta", "active", "uid-andi");
  const r = doc(andi(), "invitations", "andi-sinta");
  const simpan = l => updateDoc(r, { data: data({ lukisan: l }), updatedAt: serverTimestamp() });
  const fid = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  await assertSucceeds(simpan({
    gambar: { utama: fid, duduk: "" },
    kamera: [".53,.14,.16,.4", "", "", "", "", "", "", "", "", ""],
    teks: { ayat: "Kasih itu sabar.", ayatSumber: "1 Korintus 13:4", hashtag: "#AndiSinta", hashtagDi: "keduanya" }
  }));
  await assertSucceeds(simpan({}));
  await assertFails(simpan({ gambar: { utama: "https://contoh.com/lukisan.jpg" } }));
  await assertFails(simpan({ gambar: { g9: fid } }));
  await assertSucceeds(simpan({ kamera: Array.from({ length: 11 }, () => ""), teks: { galeriJudul: "Galeri", galeriTeks: "Kisah kami" } }));
  await assertFails(simpan({ kamera: Array.from({ length: 12 }, () => "") }));
  await assertFails(simpan({ teks: { galeriJudul: "x".repeat(61) } }));
  await assertFails(simpan({ teks: { judulBaru: "x" } }));
  await assertFails(simpan({ teks: { hashtag: "x".repeat(161) } }));
  await assertFails(simpan({ teks: { hashtagDi: "tengah" } }));
  await assertFails(simpan({ teks: { ayat: 5 } }));
  await assertFails(simpan({ css: "body{}" }));
  await assertFails(simpan("lukisan"));
});

// ---------- RSVP ----------
test("rsvp: tamu bisa kirim ke undangan active, tidak ke pending/suspended", async () => {
  await seed("aktif", "active");
  await seed("tunggu", "pending", "uid-budi");
  await assertSucceeds(addDoc(collection(tamu(), "invitations", "aktif", "rsvp"), rsvp()));
  await assertFails(addDoc(collection(tamu(), "invitations", "tunggu", "rsvp"), rsvp()));
  await assertFails(addDoc(collection(tamu(), "invitations", "tidak-ada", "rsvp"), rsvp()));
});

test("rsvp: validasi pax, jawaban, field, dan waktu server", async () => {
  await seed("aktif", "active");
  const c = collection(tamu(), "invitations", "aktif", "rsvp");
  await assertSucceeds(addDoc(c, rsvp({ attendance: "tidak", pax: 0 })));
  await assertFails(addDoc(c, rsvp({ attendance: "tidak", pax: 2 })));
  await assertFails(addDoc(c, rsvp({ pax: 0 })));
  await assertFails(addDoc(c, rsvp({ pax: 11 })));
  await assertFails(addDoc(c, rsvp({ pax: 1.5 })));
  await assertFails(addDoc(c, rsvp({ attendance: "mungkin" })));
  await assertFails(addDoc(c, rsvp({ admin: true })));
  await assertFails(addDoc(c, rsvp({ name: "" })));
  await assertFails(addDoc(c, rsvp({ createdAt: new Date(2000, 0, 1) })));
});

test("rsvp: link personal g_<guestId> bisa diubah; RSVP umum tidak bisa ditimpa", async () => {
  await seed("aktif", "active");
  const db = tamu();
  const p = (id) => doc(db, "invitations", "aktif", "rsvp", id);
  await assertSucceeds(setDoc(p("g_abc123"), rsvp({ guestId: "abc123" })));
  await assertSucceeds(setDoc(p("g_abc123"), rsvp({ guestId: "abc123", attendance: "tidak", pax: 0 })));
  await assertFails(setDoc(p("g_lain"), rsvp({ guestId: "abc123" })));
  await assertFails(setDoc(p("acak"), rsvp({ guestId: "abc123" })));
  await assertSucceeds(setDoc(p("umum1"), rsvp()));
  await assertFails(setDoc(p("umum1"), rsvp({ name: "Penyusup" })));
});

test("rsvp: hanya pemilik & superadmin yang membaca rekap", async () => {
  await seed("aktif", "active", "uid-andi");
  const path = ["invitations", "aktif", "rsvp"];
  await assertSucceeds(getDocs(collection(andi(), ...path)));
  await assertSucceeds(getDocs(collection(superadmin(), ...path)));
  await assertFails(getDocs(collection(budi(), ...path)));
  await assertFails(getDocs(collection(tamu(), ...path)));
  await assertSucceeds(getDocs(query(collection(superadmin(), ...path), where("attendance", "==", "hadir"))));
});

// ---------- Ucapan ----------
test("ucapan: publik membaca & mengirim di undangan active; pemilik bisa menghapus", async () => {
  await seed("aktif", "active", "uid-andi");
  const c = (db) => collection(db, "invitations", "aktif", "wishes");
  await assertSucceeds(getDocs(c(tamu())));
  const ref = await assertSucceeds(addDoc(c(tamu()), wish()));
  await assertFails(addDoc(c(tamu()), wish({ message: "" })));
  await assertFails(addDoc(c(tamu()), wish({ message: "x".repeat(501) })));
  await assertFails(deleteDoc(doc(tamu(), "invitations", "aktif", "wishes", ref.id)));
  await assertFails(deleteDoc(doc(budi(), "invitations", "aktif", "wishes", ref.id)));
  await assertSucceeds(deleteDoc(doc(andi(), "invitations", "aktif", "wishes", ref.id)));
});

test("ucapan: undangan pending tidak bisa dibaca/diisi tamu, tapi bisa dibaca pemilik", async () => {
  await seed("tunggu", "pending", "uid-andi");
  await assertFails(getDocs(collection(tamu(), "invitations", "tunggu", "wishes")));
  await assertFails(addDoc(collection(tamu(), "invitations", "tunggu", "wishes"), wish()));
  await assertSucceeds(getDocs(collection(andi(), "invitations", "tunggu", "wishes")));
});

// ---------- Tamu undangan ----------
test("daftar tamu: hanya pemilik & superadmin", async () => {
  await seed("aktif", "active", "uid-andi");
  const g = (db) => doc(db, "invitations", "aktif", "guests", "abc");
  await assertSucceeds(setDoc(g(andi()), { name: "Pak RT", phone: "", group: "", createdAt: new Date() }));
  await assertSucceeds(getDoc(g(superadmin())));
  await assertFails(getDoc(g(budi())));
  await assertFails(getDoc(g(tamu())));
  await assertFails(setDoc(g(budi()), { name: "x" }));
});

// ---------- Data lama ----------
test("koleksi akar lama: hanya superadmin yang membaca, tidak ada yang menulis", async () => {
  await assertSucceeds(getDocs(collection(superadmin(), "rsvp")));
  await assertFails(getDocs(collection(andi(), "rsvp")));
  await assertFails(addDoc(collection(tamu(), "rsvp"), rsvp()));
  await assertFails(addDoc(collection(tamu(), "wishes"), wish()));
  await assertFails(setDoc(doc(superadmin(), "settings", "theme"), { template: "ronce-melati" }));
  await assertFails(getDoc(doc(tamu(), "settings", "theme")));
});
