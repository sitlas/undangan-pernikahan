// Konsol superadmin (ADR-009 K5): pantau, setujui, dan nonaktifkan semua undangan.
import { db, auth } from "./firebase.js";
import { wedding as SAMPLE, roles } from "./config.js";
import { DEFAULT_THEME } from "./themes.js";
import {
  collection, doc, getDoc, getDocs, updateDoc, writeBatch, onSnapshot, query, orderBy, where,
  serverTimestamp, getCountFromServer, getAggregateFromServer, count, sum
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children.filter(c => c != null));
  return n;
};
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}
const setStatus = (node, msg, kind = "") => { node.textContent = msg; node.className = `status ${kind}`; };
const isSuper = u => roles.superadmins.includes((u.email || "").toLowerCase());

const STATUS = {
  pending: ["belum", "Menunggu"],
  active: ["hadir", "Aktif"],
  suspended: ["tidak", "Dinonaktifkan"]
};

let invs = [];                 // [{ slug, ...data }]
const counts = new Map();      // slug → { guests, rsvp, hadir, pax, wishes } | "loading" | "error"
let unsub = null;

function showView(name) {
  for (const v of ["login", "denied", "app"]) $(`#${v}-view`).hidden = v !== name;
}

/* ---------- Masuk ---------- */
$("#google-login").addEventListener("click", async () => {
  const st = $("#login-status");
  setStatus(st, "Membuka jendela login Google…");
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
    setStatus(st, "");
  } catch (err) {
    setStatus(st, err.code === "auth/popup-closed-by-user"
      ? "Jendela login Google ditutup sebelum selesai."
      : `Gagal masuk (${err.code}).`, "err");
  }
});
$("#logout").addEventListener("click", () => signOut(auth));
$("#denied-logout").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, user => {
  unsub?.(); unsub = null;
  if (!user) return showView("login");
  if (!isSuper(user)) {
    $("#denied-email").textContent = user.email;
    return showView("denied");
  }
  showView("app");
  unsub = onSnapshot(query(collection(db, "invitations"), orderBy("createdAt", "desc")), snap => {
    invs = snap.docs.map(d => ({ slug: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    for (const i of invs) if (!counts.has(i.slug)) loadCounts(i.slug);
    render();
    checkMigration();
  }, err => {
    console.error(err);
    if (err.code === "permission-denied") {
      $("#denied-email").textContent = `${user.email} (ditolak aturan Firestore)`;
      showView("denied");
    }
  });
});

/* ---------- Angka per undangan (agregasi Firestore) ---------- */
async function loadCounts(slug) {
  counts.set(slug, "loading");
  const c = name => collection(db, "invitations", slug, name);
  try {
    const [guests, rsvp, hadir, wishes] = await Promise.all([
      getCountFromServer(c("guests")),
      getCountFromServer(c("rsvp")),
      getAggregateFromServer(query(c("rsvp"), where("attendance", "==", "hadir")), { n: count(), pax: sum("pax") }),
      getCountFromServer(c("wishes"))
    ]);
    counts.set(slug, {
      guests: guests.data().count,
      rsvp: rsvp.data().count,
      hadir: hadir.data().n,
      pax: hadir.data().pax || 0,
      wishes: wishes.data().count
    });
  } catch (err) {
    console.error(slug, err);
    counts.set(slug, "error");
  }
  render();
}
$("#refresh-counts").addEventListener("click", () => {
  counts.clear();
  invs.forEach(i => loadCounts(i.slug));
  toast("Angka dimuat ulang");
});

/* ---------- Tampilan ---------- */
const dateOf = i => {
  const s = i.data?.events?.[0]?.start;
  return s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "–";
};
const when = ts => ts?.toDate
  ? ts.toDate().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
  : "–";
const names = i => i.data ? `${i.data.bride?.nick || "?"} & ${i.data.groom?.nick || "?"}` : i.slug;

function actionBtn(text, cls, fn) {
  const b = el("button", { type: "button", className: cls, textContent: text });
  b.addEventListener("click", async () => {
    b.disabled = true;
    try { await fn(); } catch (err) { console.error(err); toast(`Gagal: ${err.code || err.message}`); } finally { b.disabled = false; }
  });
  return b;
}

async function setInvStatus(i, status) {
  const user = auth.currentUser;
  await updateDoc(doc(db, "invitations", i.slug), { status, reviewedBy: user.email, reviewedAt: serverTimestamp() });
  toast(`${names(i)}: ${STATUS[status][1].toLowerCase()}`);
}

function render() {
  const total = invs.length;
  $("#s-total").textContent = total;
  $("#s-pending").textContent = invs.filter(i => i.status === "pending").length;
  $("#s-active").textContent = invs.filter(i => i.status === "active").length;
  const done = invs.map(i => counts.get(i.slug)).filter(c => c && typeof c === "object");
  $("#s-guests").textContent = done.length ? done.reduce((n, c) => n + c.guests, 0) : "–";
  $("#s-pax").textContent = done.length ? done.reduce((n, c) => n + c.pax, 0) : "–";
  const loading = invs.filter(i => counts.get(i.slug) === "loading").length;
  $("#count-note").textContent = loading ? `Menghitung angka ${loading} undangan…` : "Angka dihitung langsung dari database saat konsol dibuka.";

  const f = $("#f-status").value;
  const q = $("#f-search").value.trim().toLowerCase();
  const list = invs.filter(i => (!f || i.status === f)
    && (!q || `${names(i)} ${i.slug} ${i.ownerEmail}`.toLowerCase().includes(q)));
  const body = $("#inv-rows");
  if (!total) return body.replaceChildren(row(10, "Belum ada undangan. Pasangan yang mendaftar di halaman utama akan muncul di sini."));
  if (!list.length) return body.replaceChildren(row(10, "Tidak ada undangan yang cocok dengan saringan ini."));

  body.replaceChildren(...list.map(i => {
    const c = counts.get(i.slug);
    const num = k => el("td", { className: "num", textContent: c === "loading" ? "…" : c === "error" ? "!" : c ? c[k] : "–" });
    const [cls, label] = STATUS[i.status] || ["belum", i.status];
    const acts = el("td", { className: "actions" });
    if (i.status === "pending") acts.append(actionBtn("Setujui", "btn btn-sm", () => setInvStatus(i, "active")));
    if (i.status === "active") acts.append(actionBtn("Nonaktifkan", "link-btn", async () => {
      if (!confirm(`Nonaktifkan undangan ${names(i)}? Tamu tidak bisa membukanya sampai diaktifkan lagi.`)) return;
      await setInvStatus(i, "suspended");
    }));
    if (i.status === "suspended") acts.append(actionBtn("Aktifkan lagi", "btn btn-ghost btn-sm", () => setInvStatus(i, "active")));
    acts.append(el("a", { className: "btn btn-ghost btn-sm", href: `/admin?inv=${encodeURIComponent(i.slug)}`, textContent: "Detail" }));
    const hadir = c && typeof c === "object" ? `${c.hadir}/${c.rsvp}` : (c === "loading" ? "…" : "–");
    return el("tr", {},
      el("td", { className: "name" }, el("b", { textContent: names(i) }), el("br"),
        el("a", { href: `/u/${i.slug}`, target: "_blank", rel: "noopener", className: "slug", textContent: `/u/${i.slug}` })),
      el("td", { className: "owner", textContent: i.ownerEmail || "–" }),
      el("td", {}, el("span", { className: `pill ${cls}`, textContent: label })),
      el("td", { textContent: dateOf(i) }),
      num("guests"),
      el("td", { className: "num", textContent: hadir }),
      num("pax"),
      num("wishes"),
      el("td", { textContent: when(i.updatedAt) }),
      acts
    );
  }));
}
const row = (cols, text) => el("tr", { className: "empty-row" }, el("td", { colSpan: cols, textContent: text }));
$("#f-status").addEventListener("change", render);
$("#f-search").addEventListener("input", render);

/* ---------- Tab ---------- */
$$(".tabs button").forEach(tab => tab.addEventListener("click", () => {
  $$(".tabs button").forEach(t => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    $(`#${t.getAttribute("aria-controls")}`).hidden = !on;
  });
  // Lab tema dimuat saat pertama dibuka (iframe undangan cukup berat).
  if (tab.id === "t-lab") import("./lab-tema.js").then(m => m.initLab({ toast }));
}));

/* ---------- Migrasi Sekar & Raka (ADR-009 K7) ---------- */
const LEGACY = "sekar-raka";
function checkMigration() {
  const done = invs.some(i => i.slug === LEGACY);
  $("#migrate-btn").disabled = done;
  if (done) setStatus($("#migrate-status"), `Sudah diimpor: /u/${LEGACY} ada di daftar undangan.`, "ok");
}

$("#migrate-btn").addEventListener("click", async () => {
  const st = $("#migrate-status");
  const user = auth.currentUser;
  if (!confirm(`Buat /u/${LEGACY} dari data lama dan salin RSVP, ucapan, serta daftar tamu lama ke sana?`)) return;
  const b = $("#migrate-btn");
  b.disabled = true;
  try {
    setStatus(st, "Membaca data lama…");
    let theme = { template: DEFAULT_THEME };
    try {
      const t = await getDoc(doc(db, "settings", "theme"));
      if (t.exists()) theme = { template: t.data().template, ...(t.data().colors ? { colors: t.data().colors } : {}) };
    } catch { /* tema lama tidak terbaca: pakai bawaan */ }
    const [rsvp, wishes, guests, owner] = await Promise.all([
      getDocs(collection(db, "rsvp")), getDocs(collection(db, "wishes")), getDocs(collection(db, "guests")),
      getDoc(doc(db, "owners", user.uid))
    ]);

    setStatus(st, "Membuat undangan…");
    const first = writeBatch(db);
    first.set(doc(db, "invitations", LEGACY), {
      ownerUid: user.uid, ownerEmail: user.email, status: "active",
      data: SAMPLE, theme,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      reviewedBy: user.email, reviewedAt: serverTimestamp()
    });
    // Superadmin menjadi pemilik bila belum punya undangan sendiri.
    if (!owner.exists()) first.set(doc(db, "owners", user.uid), { slug: LEGACY, createdAt: serverTimestamp() });
    await first.commit();

    const copies = [
      ...rsvp.docs.map(d => ["rsvp", d]),
      ...wishes.docs.map(d => ["wishes", d]),
      ...guests.docs.map(d => ["guests", d])
    ];
    for (let n = 0; n < copies.length; n += 400) {
      setStatus(st, `Menyalin data lama… ${Math.min(n + 400, copies.length)}/${copies.length}`);
      const batch = writeBatch(db);
      copies.slice(n, n + 400).forEach(([name, d]) => batch.set(doc(db, "invitations", LEGACY, name, d.id), d.data()));
      await batch.commit();
    }
    setStatus(st, `Selesai: /u/${LEGACY} aktif, ${rsvp.size} RSVP, ${wishes.size} ucapan, ${guests.size} tamu disalin.`, "ok");
    toast("Migrasi selesai");
  } catch (err) {
    console.error(err);
    setStatus(st, `Migrasi gagal (${err.code || err.message}). Tidak ada data lama yang dihapus.`, "err");
    b.disabled = false;
  }
});
