// Uji aturan Firestore (ADR-002, ADR-003). Dijalankan oleh `npm test` di emulator.
import { test, before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment, assertSucceeds, assertFails
} from "@firebase/rules-unit-testing";
import {
  doc, setDoc, getDoc, getDocs, addDoc, deleteDoc, collection, serverTimestamp
} from "firebase/firestore";

const ADMIN = "sitlaswb@gmail.com";
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-undangan",
    firestore: { rules: readFileSync("firestore.rules", "utf8") }
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const tamu = () => env.unauthenticatedContext().firestore();
const admin = () => env.authenticatedContext("admin", { email: ADMIN, email_verified: true }).firestore();
const superTanpaVerifikasi = () => env.authenticatedContext("su2", { email: ADMIN, email_verified: false }).firestore();
const bukanAdmin = () => env.authenticatedContext("lain", { email: "orang@contoh.com", email_verified: true }).firestore();

const rsvp = (o = {}) => ({ name: "Budi", attendance: "hadir", pax: 2, createdAt: serverTimestamp(), ...o });
const wish = (o = {}) => ({ name: "Budi", message: "Selamat!", createdAt: serverTimestamp(), ...o });

test("tamu bisa kirim RSVP umum", async () => {
  await assertSucceeds(addDoc(collection(tamu(), "rsvp"), rsvp()));
});

test("RSVP tidak hadir harus pax 0", async () => {
  await assertSucceeds(addDoc(collection(tamu(), "rsvp"), rsvp({ attendance: "tidak", pax: 0 })));
  await assertFails(addDoc(collection(tamu(), "rsvp"), rsvp({ attendance: "tidak", pax: 2 })));
});

test("RSVP menolak pax di luar 1–10, jawaban asing, dan field tambahan", async () => {
  const c = collection(tamu(), "rsvp");
  await assertFails(addDoc(c, rsvp({ pax: 0 })));
  await assertFails(addDoc(c, rsvp({ pax: 11 })));
  await assertFails(addDoc(c, rsvp({ pax: 1.5 })));
  await assertFails(addDoc(c, rsvp({ attendance: "mungkin" })));
  await assertFails(addDoc(c, rsvp({ admin: true })));
  await assertFails(addDoc(c, rsvp({ name: "" })));
  await assertFails(addDoc(c, rsvp({ name: "x".repeat(61) })));
  await assertFails(addDoc(c, rsvp({ createdAt: new Date(2000, 0, 1) })));
});

test("RSVP link personal: id g_<guestId>, bisa diubah, id lain ditolak", async () => {
  const db = tamu();
  await assertSucceeds(setDoc(doc(db, "rsvp", "g_abc123"), rsvp({ guestId: "abc123" })));
  await assertSucceeds(setDoc(doc(db, "rsvp", "g_abc123"), rsvp({ guestId: "abc123", attendance: "tidak", pax: 0 })));
  await assertFails(setDoc(doc(db, "rsvp", "g_lain"), rsvp({ guestId: "abc123" })));
  await assertFails(setDoc(doc(db, "rsvp", "acak"), rsvp({ guestId: "abc123" })));
});

test("RSVP umum tidak bisa ditimpa", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "rsvp", "r1"), { name: "A", attendance: "hadir", pax: 1 }));
  await assertFails(setDoc(doc(tamu(), "rsvp", "r1"), rsvp()));
});

test("hanya admin yang membaca dan menghapus RSVP", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "rsvp", "r1"), { name: "A", attendance: "hadir", pax: 1 }));
  await assertFails(getDoc(doc(tamu(), "rsvp", "r1")));
  await assertFails(getDocs(collection(bukanAdmin(), "rsvp")));
  await assertSucceeds(getDocs(collection(admin(), "rsvp")));
  await assertFails(deleteDoc(doc(bukanAdmin(), "rsvp", "r1")));
  await assertSucceeds(deleteDoc(doc(admin(), "rsvp", "r1")));
});

test("ucapan: publik dibaca, divalidasi saat dibuat, hanya admin menghapus", async () => {
  const c = collection(tamu(), "wishes");
  await assertSucceeds(addDoc(c, wish()));
  await assertFails(addDoc(c, wish({ message: "" })));
  await assertFails(addDoc(c, wish({ message: "x".repeat(501) })));
  await assertFails(addDoc(c, wish({ likes: 99 })));
  await assertSucceeds(getDocs(c));
  await env.withSecurityRulesDisabled(x => setDoc(doc(x.firestore(), "wishes", "w1"), { name: "A", message: "B" }));
  await assertFails(setDoc(doc(tamu(), "wishes", "w1"), wish()));
  await assertFails(deleteDoc(doc(tamu(), "wishes", "w1")));
  await assertSucceeds(deleteDoc(doc(admin(), "wishes", "w1")));
});

test("daftar tamu hanya untuk admin", async () => {
  await assertFails(getDocs(collection(tamu(), "guests")));
  await assertFails(setDoc(doc(bukanAdmin(), "guests", "x"), { name: "A" }));
  await assertSucceeds(setDoc(doc(admin(), "guests", "x"), { name: "A" }));
  await assertSucceeds(getDocs(collection(admin(), "guests")));
});

// ---------- Tema (ADR-008) ----------
const tema = (o = {}) => ({ template: "sakura-biru", updatedAt: serverTimestamp(), updatedBy: ADMIN, ...o });

test("tema: semua orang bisa membaca settings/theme", async () => {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "settings", "theme"), { template: "ronce-melati" }));
  await assertSucceeds(getDoc(doc(tamu(), "settings", "theme")));
});

test("tema: hanya superadmin terverifikasi yang bisa menulis", async () => {
  await assertFails(setDoc(doc(tamu(), "settings", "theme"), tema()));
  await assertFails(setDoc(doc(bukanAdmin(), "settings", "theme"), tema({ updatedBy: "orang@contoh.com" })));
  await assertFails(setDoc(doc(superTanpaVerifikasi(), "settings", "theme"), tema()));
  await assertSucceeds(setDoc(doc(admin(), "settings", "theme"), tema()));
  await assertSucceeds(setDoc(doc(admin(), "settings", "theme"), tema({ template: "malam-emas", colors: { aksen: "#D4A946" } })));
});

test("tema: template, warna, dan penulis divalidasi; tidak bisa dihapus", async () => {
  const d = doc(admin(), "settings", "theme");
  await assertFails(setDoc(d, tema({ template: "tema-liar" })));
  await assertFails(setDoc(d, tema({ colors: { utama: "biru" } })));
  await assertFails(setDoc(d, tema({ colors: { utama: "#12345" } })));
  await assertFails(setDoc(d, tema({ colors: { latar: "#FFFFFF", font: "Comic Sans" } })));
  await assertFails(setDoc(d, tema({ updatedBy: "orang@contoh.com" })));
  await assertFails(setDoc(d, tema({ updatedAt: new Date(2000, 0, 1) })));
  await assertFails(setDoc(d, tema({ css: "body{}" })));
  await assertSucceeds(setDoc(d, tema()));
  await assertFails(deleteDoc(d));
});
