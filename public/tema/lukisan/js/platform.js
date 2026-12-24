// Tema Lukisan Taman di platform (ADR-015): baca undangan dari Firestore, isi mesin lukisan,
// lalu kehadiran & ucapan tamu ke invitations/{slug}/rsvp|wishes (aturan ADR-009, sama dengan undangan.html).
import { db, auth } from "/js/firebase.js";
import { isLukisan } from "/js/themes.js";
import {
  collection, doc, addDoc, setDoc, getDoc, serverTimestamp, query, orderBy, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { petakan } from "./peta.js";
import { rsvpPayload, rsvpDocId, wishPayload, guestFromQuery } from "./payload.js";

const $ = s => document.querySelector(s);
const D = window.DATA, L = window.LUKISAN, slug = D.slug;
const params = new URLSearchParams(location.search);
const pratinjauTema = params.get("tema");
const root = document.documentElement;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat */ } }
};

function pesan(judul, isi) {
  root.classList.remove("termuat");
  $("#memuat").classList.add("gagal");
  $("#memuat-judul").textContent = judul;
  $("#memuat-teks").textContent = isi;
  document.title = judul;
  L.selesai(0);
}
const pil = t => document.body.append(Object.assign(document.createElement("div"), { className: "pil", role: "status", textContent: t }));
const berhenti = () => new Promise(() => {});

// Sama dengan loadInvitation() di app.js: undangan belum aktif hanya terbuka untuk pemilik/superadmin yang masuk.
async function muat() {
  const ref = doc(db, "invitations", slug);
  try {
    const s = await getDoc(ref);
    return s.exists() ? s.data() : null;
  } catch (err) {
    if (err.code !== "permission-denied") throw err;
    const user = await new Promise(res => { const off = onAuthStateChanged(auth, u => { off(); res(u); }); });
    if (!user) return { blocked: true };
    try {
      const s = await getDoc(ref);
      return s.exists() ? s.data() : null;
    } catch { return { blocked: true }; }
  }
}

if (!slug) { pesan("Undangan tidak ditemukan", "Periksa kembali link yang Anda terima dari kedua mempelai."); await berhenti(); }
const INV = await muat().catch(err => { console.error(err); return { failed: true }; });
if (!INV) { pesan("Undangan tidak ditemukan", "Periksa kembali link yang Anda terima dari kedua mempelai."); await berhenti(); }
if (INV.failed) { pesan("Undangan belum bisa dimuat", "Periksa koneksi internet, lalu muat ulang halaman ini."); await berhenti(); }
if (INV.blocked) { pesan("Undangan belum aktif", "Undangan ini masih menunggu persetujuan atau sedang dinonaktifkan. Silakan hubungi kedua mempelai."); await berhenti(); }

// Tema undangan bukan lukisan (diganti pasangan): kembali ke halaman tema biasa. Simpan temanya dulu supaya
// app.js tidak memindah ke sini lagi dari cache lama (tidak berputar).
const tema = { template: INV.theme?.template || "ronce-melati", colors: INV.theme?.colors || {}, anim: INV.theme?.anim || null };
if (!pratinjauTema) store.set(`theme:${slug}`, tema);
if (!(pratinjauTema ? isLukisan(pratinjauTema) : isLukisan(tema.template))) {
  location.replace(`/u/${slug}${location.search}${location.hash}`);
  await berhenti();
}

let hasil;
try { hasil = petakan(INV.data); }
catch (err) { console.error(err); pesan("Undangan belum lengkap", "Tanggal acara belum diisi. Silakan hubungi kedua mempelai."); await berhenti(); }
const berubah = JSON.stringify(hasil) !== JSON.stringify(L.cache);
L.gabung(hasil);
L.simpan(hasil);
root.classList.add("termuat");
L.selesai(berubah ? 1 : 0);

if (pratinjauTema) pil("Pratinjau tema Lukisan Taman, belum disimpan");
else if (INV.status !== "active") pil(INV.status === "pending" ? "Pratinjau pemilik · undangan menunggu persetujuan" : "Pratinjau pemilik · undangan dinonaktifkan");

/* ---------- Ucapan tamu ---------- */
const wall = $("#wall");
const rel = d => {
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 604800) return `${Math.floor(s / 86400)} hari lalu`;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};
function showWishes(list) {
  wall.replaceChildren();
  if (!list.length) {
    wall.append(Object.assign(document.createElement("p"), { className: "wall-empty", textContent: "Belum ada ucapan. Jadilah yang pertama mendoakan kedua mempelai." }));
    return;
  }
  for (const w of list) {
    const c = document.createElement("article"); c.className = "wish";
    const b = document.createElement("b"); b.textContent = w.name;
    const p = document.createElement("p"); p.textContent = w.message;
    const m = document.createElement("small"); m.textContent = rel(w.at);
    c.append(b, p, m); wall.append(c);
  }
}
onSnapshot(query(collection(db, "invitations", slug, "wishes"), orderBy("createdAt", "desc"), limit(100)),
  snap => showWishes(snap.docs.map(d => {
    const w = d.data({ serverTimestamps: "estimate" });
    return { name: String(w.name || ""), message: String(w.message || ""), at: w.createdAt?.toDate?.() || new Date() };
  })),
  err => console.error(err));

/* ---------- Kehadiran & ucapan ---------- */
const form = $("#form"), info = $("#f-info"), btn = $("#kirim");
const say = t => { info.textContent = t; };
const { guestId } = guestFromQuery(location.search);
form.addEventListener("change", () => { $("#jml-wrap").style.display = $("#f-ya").checked ? "" : "none"; });
form.addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("#f-nama").value, message = $("#f-ucapan").value, hadir = $("#f-ya").checked;
  let rsvp;
  try { rsvp = rsvpPayload({ name, hadir, pax: Math.min(+$("#f-jml").value || 1, D.maxPax || 10), guestId }); }
  catch { say("Mohon isi nama Anda."); $("#f-nama").focus(); return; }
  const wish = wishPayload({ name, message });
  if (wish && Date.now() - (store.get("ucapan:terakhir") || 0) < 20000) { say("Tunggu sebentar sebelum mengirim ucapan lagi."); return; }

  btn.disabled = true; say("Mengirim…");
  try {
    const at = serverTimestamp();
    const id = rsvpDocId(rsvp.guestId);
    if (id) await setDoc(doc(db, "invitations", slug, "rsvp", id), { ...rsvp, createdAt: at });
    else await addDoc(collection(db, "invitations", slug, "rsvp"), { ...rsvp, createdAt: at });
    if (wish) {
      await addDoc(collection(db, "invitations", slug, "wishes"), { ...wish, createdAt: at });
      store.set("ucapan:terakhir", Date.now());
    }
    $("#f-ucapan").value = "";
    say(wish ? "Terima kasih, konfirmasi dan ucapan Anda sudah terkirim. Ucapan Anda tampil di bagian Doa & ucapan, sebelum penutup." : "Terima kasih, konfirmasi kehadiran Anda sudah terkirim.");
  } catch (err) {
    console.error(err);
    say("Belum terkirim. Periksa koneksi internet, lalu coba lagi.");
  } finally { btn.disabled = false; }
});
