import { db, auth } from "./firebase.js";
import { wedding as SAMPLE, roles } from "./config.js";
import { THEMES, DEFAULT_THEME, resolveTheme, applyTheme, isLukisan } from "./themes.js";
import { ANIM, resolveAnim, compactAnim, encodeAnim } from "./anim.js";
import { buildEditor, starterData } from "./editor.js";
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch,
  onSnapshot, query, orderBy, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children.filter(c => c != null));
  return n;
};

const state = { guests: [], rsvp: [], wishes: [] };
let unsubs = [];

// Undangan yang sedang dibuka (ADR-009). Superadmin bisa membuka undangan mana pun lewat ?inv=slug.
let SLUG = null;
let INV = null;
let W = SAMPLE;
let editorRead = null;        // fungsi pembaca formulir Data undangan
let dataDirty = false;        // ada perubahan yang belum disimpan → jangan timpa dari snapshot
const params = new URLSearchParams(location.search);
const invRef = () => doc(db, "invitations", SLUG);
const col = name => collection(db, "invitations", SLUG, name);
const ref = (name, id) => doc(db, "invitations", SLUG, name, id);
const STATUS_TEXT = {
  pending: "Undangan menunggu persetujuan pengelola platform. Anda sudah bisa mengisi data undangan dan daftar tamu; tamu baru bisa membuka undangan setelah disetujui.",
  suspended: "Undangan ini sedang dinonaktifkan oleh pengelola platform, jadi tamu tidak bisa membukanya. Hubungi pengelola untuk mengaktifkan kembali."
};

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}
function setStatus(node, msg, kind = "") { node.textContent = msg; node.className = `status ${kind}`; }

/* ---------- Masuk / keluar ---------- */
const AUTH_ERR = {
  "auth/invalid-credential": "Email atau kata sandi salah.",
  "auth/invalid-email": "Format email tidak valid.",
  "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
  "auth/network-request-failed": "Tidak ada koneksi internet."
};
$("#google-login").addEventListener("click", async () => {
  const st = $("#login-status");
  setStatus(st, "Membuka jendela login Google…");
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
    setStatus(st, "");
  } catch (err) {
    const msg = {
      "auth/popup-closed-by-user": "Jendela login Google ditutup sebelum selesai.",
      "auth/popup-blocked": "Browser memblokir jendela login. Izinkan pop-up untuk situs ini, lalu coba lagi.",
      "auth/operation-not-allowed": "Login Google belum diaktifkan di Firebase Authentication."
    }[err.code];
    setStatus(st, msg || AUTH_ERR[err.code] || `Gagal masuk (${err.code}).`, "err");
  }
});
$("#logout").addEventListener("click", () => signOut(auth));

$("#create-logout").addEventListener("click", () => signOut(auth));

const isSuper = u => roles.superadmins.includes((u.email || "").toLowerCase());

function showView(name) {
  for (const v of ["login", "create", "app"]) $(`#${v}-view`).hidden = v !== name;
}

onAuthStateChanged(auth, async user => {
  unsubs.forEach(u => u());
  unsubs = [];
  SLUG = null; INV = null; editorRead = null; dataDirty = false;
  if (!user) return showView("login");
  const sup = isSuper(user);
  $("#super-link").hidden = !sup;
  $("#create-super").hidden = !sup;
  let slug = sup ? params.get("inv") : null;
  if (!slug) {
    try {
      const o = await getDoc(doc(db, "owners", user.uid));
      slug = o.exists() ? o.data().slug : null;
    } catch (err) {
      console.error(err);
      slug = null;
    }
  }
  // Superadmin tanpa undangan sendiri langsung ke konsol (ADR-010).
  if (!slug && sup) return location.replace("/super");
  if (!slug) {
    $("#create-email").textContent = user.email;
    return showView("create");
  }
  openInvitation(slug, user);
});

/* ---------- Buat undangan baru ---------- */
const slugify = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
let slugTouched = false;
$("#c-prefix").textContent = `${location.host}/u/`;
const autoSlug = () => {
  if (slugTouched) return;
  const a = $("#c-bride").value.trim(), b = $("#c-groom").value.trim();
  $("#c-slug").value = slugify([a, b].filter(Boolean).join(" "));
};
$("#c-bride").addEventListener("input", autoSlug);
$("#c-groom").addEventListener("input", autoSlug);
$("#c-slug").addEventListener("input", () => { slugTouched = true; $("#c-slug").value = $("#c-slug").value.toLowerCase().replace(/[^a-z0-9-]/g, ""); });

$("#create-form").addEventListener("submit", async e => {
  e.preventDefault();
  const st = $("#create-status");
  const user = auth.currentUser;
  const brideNick = $("#c-bride").value.trim(), groomNick = $("#c-groom").value.trim();
  const slug = $("#c-slug").value.trim();
  const date = $("#c-date").value, time = $("#c-time").value || "08:00", zone = $("#c-zone").value;
  if (!brideNick || !groomNick) return setStatus(st, "Isi nama panggilan kedua mempelai.", "err");
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) return setStatus(st, "Alamat undangan 3–40 karakter: huruf kecil, angka, tanda -, tidak diawali/diakhiri -.", "err");
  if (!date) return setStatus(st, "Isi tanggal akad.", "err");
  const b = e.target.querySelector("button[type=submit]");
  b.disabled = true;
  setStatus(st, "Membuat undangan…");
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "invitations", slug), {
      ownerUid: user.uid,
      ownerEmail: user.email,
      status: "pending",
      data: starterData(SAMPLE, { brideNick, groomNick, date, time, zone }),
      theme: { template: DEFAULT_THEME },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    batch.set(doc(db, "owners", user.uid), { slug, createdAt: serverTimestamp() });
    await batch.commit();
    setStatus(st, "");
    toast("Undangan dibuat");
    openInvitation(slug, user);
    $("#t-data").click();
  } catch (err) {
    console.error(err);
    // Akun ini belum punya undangan (sudah dicek di owners), jadi penolakan hampir pasti karena alamat dipakai.
    setStatus(st, err.code === "permission-denied"
      ? `Alamat /u/${slug} sudah dipakai atau tidak bisa digunakan. Coba alamat lain, misalnya tambahkan tahun.`
      : `Undangan belum bisa dibuat (${err.code || err.message}).`, "err");
  } finally {
    b.disabled = false;
  }
});

/* ---------- Buka undangan ---------- */
function openInvitation(slug, user) {
  SLUG = slug;
  showView("app");
  $("#denied").hidden = true;
  const url = `/u/${slug}`;
  $("#view-link").href = url;
  $("#data-preview").href = url;
  unsubs.push(onSnapshot(invRef(), snap => {
    if (!snap.exists()) {
      $("#denied-email").textContent = user.email;
      $("#denied").hidden = false;
      return;
    }
    INV = snap.data({ serverTimestamps: "estimate" });
    W = INV.data;
    $("#couple-title").textContent = `${W.bride.nick} & ${W.groom.nick}`;
    const notes = [];
    if (STATUS_TEXT[INV.status]) notes.push(STATUS_TEXT[INV.status]);
    if (INV.demo) notes.push("Ini undangan contoh tanpa pemilik. Perubahan langsung terlihat di tombol \"Lihat contoh\" halaman utama.");
    else if (INV.ownerUid !== user.uid) notes.push(`Anda membuka undangan ${INV.ownerEmail} sebagai superadmin. Perubahan langsung tersimpan ke undangan mereka.`);
    $("#inv-banner").textContent = notes.join(" ");
    $("#inv-banner").hidden = !notes.length;
    $("#inv-banner").className = `banner ${INV.status === "suspended" ? "banner-err" : ""}`;
    if (!dataDirty) renderEditor();
    themeFromInvitation();
    render();
  }, err => {
    console.error(err);
    $("#denied-email").textContent = user.email;
    $("#denied").hidden = false;
  }));
  listen(user);
}

/* ---------- Data real-time ---------- */
function listen(user) {
  const denied = err => {
    console.error(err);
    if (err.code === "permission-denied") {
      $("#denied-email").textContent = user.email;
      $("#denied").hidden = false;
    }
  };
  const sub = (name, q) => onSnapshot(q, snap => {
    state[name] = snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    render();
  }, denied);
  unsubs.push(
    sub("guests", query(col("guests"), orderBy("createdAt", "desc"))),
    sub("rsvp", query(col("rsvp"), orderBy("createdAt", "desc"))),
    sub("wishes", query(col("wishes"), orderBy("createdAt", "desc")))
  );
}

/* ---------- Tab ---------- */
$$(".tabs button").forEach(tab => tab.addEventListener("click", () => {
  $$(".tabs button").forEach(t => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    $(`#${t.getAttribute("aria-controls")}`).hidden = !on;
  });
}));

/* ---------- Bantuan ---------- */
const newId = () => {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map(b => abc[b % abc.length]).join("");
};
const guestLink = g => `${location.origin}/u/${SLUG}?to=${encodeURIComponent(g.name)}&g=${g.id}`;
const normPhone = p => {
  let d = (p || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d;
};
const waUrl = g => {
  const text = W.waTemplate.replaceAll("{nama}", g.name).replaceAll("{link}", guestLink(g));
  const phone = normPhone(g.phone);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
};
const when = ts => ts?.toDate
  ? ts.toDate().toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
  : "–";
const pill = (cls, text) => el("span", { className: `pill ${cls}`, textContent: text });
const btn = (text, cls, onClick) => {
  const b = el("button", { type: "button", className: cls, textContent: text });
  b.addEventListener("click", onClick);
  return b;
};
async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = el("textarea", { value: text });
    document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
  }
}
const emptyRow = (cols, text) => el("tr", { className: "empty-row" }, el("td", { colSpan: cols, textContent: text }));

/* ---------- Tambah tamu ---------- */
async function addGuest({ name, phone = "", group = "" }, batch) {
  const id = newId();
  const data = { name: name.slice(0, 60), phone: phone.trim(), group: group.slice(0, 40), createdAt: serverTimestamp() };
  if (batch) batch.set(ref("guests", id), data);
  else await setDoc(ref("guests", id), data);
}

$("#guest-form").addEventListener("submit", async e => {
  e.preventDefault();
  const st = $("#guest-status");
  const name = $("#g-name").value.replace(/\s+/g, " ").trim();
  if (!name) return setStatus(st, "Isi nama tamu terlebih dahulu.", "err");
  try {
    await addGuest({ name, phone: $("#g-phone").value, group: $("#g-group").value.trim() });
    e.target.reset();
    $("#g-name").focus();
    setStatus(st, `${name} ditambahkan.`, "ok");
  } catch (err) {
    setStatus(st, `Tamu belum tersimpan (${err.code || err.message}).`, "err");
  }
});

$("#bulk-form").addEventListener("submit", async e => {
  e.preventDefault();
  const st = $("#bulk-status");
  const rows = $("#bulk").value.split("\n").map(l => l.trim()).filter(Boolean).map(l => {
    const [name, phone = "", group = ""] = l.split(",").map(s => s.trim());
    return { name: name.replace(/\s+/g, " "), phone, group };
  }).filter(r => r.name);
  if (!rows.length) return setStatus(st, "Tulis minimal satu nama tamu.", "err");
  try {
    for (let i = 0; i < rows.length; i += 400) {
      const batch = writeBatch(db);
      rows.slice(i, i + 400).forEach(r => addGuest(r, batch));
      await batch.commit();
    }
    $("#bulk").value = "";
    setStatus(st, `${rows.length} tamu ditambahkan.`, "ok");
  } catch (err) {
    setStatus(st, `Tamu belum tersimpan (${err.code || err.message}).`, "err");
  }
});

/* ---------- Render ---------- */
function render() {
  const byGuest = new Map(state.rsvp.filter(r => r.guestId).map(r => [r.guestId, r]));
  const hadir = state.rsvp.filter(r => r.attendance === "hadir");
  $("#s-hadir").textContent = hadir.length;
  $("#s-pax").textContent = hadir.reduce((n, r) => n + (r.pax || 0), 0);
  $("#s-tidak").textContent = state.rsvp.filter(r => r.attendance === "tidak").length;
  $("#s-belum").textContent = state.guests.filter(g => !byGuest.has(g.id)).length;
  $("#s-ucapan").textContent = state.wishes.length;

  renderGuests(byGuest);
  renderRsvp();
  renderWishes();
}

function renderGuests(byGuest) {
  const q = $("#guest-search").value.trim().toLowerCase();
  const list = state.guests.filter(g => !q || `${g.name} ${g.group}`.toLowerCase().includes(q));
  const body = $("#guest-rows");
  if (!state.guests.length) return body.replaceChildren(emptyRow(5, "Belum ada tamu. Tambahkan tamu untuk membuat link undangan personal."));
  if (!list.length) return body.replaceChildren(emptyRow(5, `Tidak ada tamu yang cocok dengan "${q}".`));

  body.replaceChildren(...list.map(g => {
    const r = byGuest.get(g.id);
    const status = r
      ? pill(r.attendance, r.attendance === "hadir" ? `Hadir · ${r.pax} org` : "Tidak hadir")
      : pill("belum", "Belum menjawab");
    const sent = g.sentAt ? pill("sent", `Dikirim ${when(g.sentAt)}`) : pill("belum", "Belum dikirim");
    const wa = el("a", { className: "btn btn-sm", href: waUrl(g), target: "_blank", rel: "noopener", textContent: "Kirim WA" });
    wa.addEventListener("click", () => updateDoc(ref("guests", g.id), { sentAt: serverTimestamp() }).catch(console.error));
    return el("tr", {},
      el("td", { className: "name", textContent: g.name }),
      el("td", { textContent: g.group || "–" }),
      el("td", {}, status),
      el("td", {}, sent),
      el("td", { className: "actions" },
        btn("Salin link", "btn btn-ghost btn-sm", async () => { await copy(guestLink(g)); toast(`Link untuk ${g.name} tersalin`); }),
        wa,
        btn("Hapus", "link-btn", async () => {
          if (!confirm(`Hapus ${g.name} dari daftar tamu? Link undangannya tetap bisa dibuka, tapi tidak lagi terhubung ke daftar ini.`)) return;
          await deleteDoc(ref("guests", g.id));
          toast(`${g.name} dihapus`);
        })
      )
    );
  }));
}
$("#guest-search").addEventListener("input", render);

function renderRsvp() {
  const f = $("#rsvp-filter").value;
  const names = new Map(state.guests.map(g => [g.id, g.name]));
  const list = state.rsvp.filter(r => !f || r.attendance === f);
  const body = $("#rsvp-rows");
  if (!list.length) return body.replaceChildren(emptyRow(6, f ? "Tidak ada RSVP dengan jawaban ini." : "Belum ada RSVP masuk."));
  body.replaceChildren(...list.map(r => el("tr", {},
    el("td", { className: "name", textContent: r.name }),
    el("td", {}, pill(r.attendance, r.attendance === "hadir" ? "Hadir" : "Tidak hadir")),
    el("td", { textContent: r.attendance === "hadir" ? `${r.pax} orang` : "–" }),
    el("td", { textContent: r.guestId ? `Link: ${names.get(r.guestId) || "tamu terhapus"}` : "Link umum" }),
    el("td", { textContent: when(r.createdAt) }),
    el("td", { className: "actions" },
      btn("Hapus", "link-btn", async () => {
        if (!confirm(`Hapus RSVP dari ${r.name}?`)) return;
        await deleteDoc(ref("rsvp", r.id));
        toast("RSVP dihapus");
      })
    )
  )));
}
$("#rsvp-filter").addEventListener("change", render);

function renderWishes() {
  const ul = $("#wish-rows");
  $("#wish-total").textContent = `${state.wishes.length} ucapan`;
  if (!state.wishes.length) return ul.replaceChildren(el("li", { className: "empty", textContent: "Belum ada ucapan masuk." }));
  ul.replaceChildren(...state.wishes.map(w => el("li", { className: "wish" },
    el("header", {},
      el("b", { textContent: w.name }),
      el("span", {},
        el("time", { textContent: when(w.createdAt) }),
        btn("Hapus", "link-btn", async () => {
          if (!confirm(`Hapus ucapan dari ${w.name}? Ucapan akan hilang dari halaman undangan.`)) return;
          await deleteDoc(ref("wishes", w.id));
          toast("Ucapan dihapus");
        })
      )
    ),
    el("p", { textContent: w.message })
  )));
}

/* ---------- Ekspor CSV ---------- */
const csvCell = v => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula injection di Excel
  return `"${s.replace(/"/g, '""')}"`;
};
const iso = ts => ts?.toDate ? ts.toDate().toLocaleString("id-ID") : "";
function download(name, rows) {
  const csv = "﻿" + rows.map(r => r.map(csvCell).join(",")).join("\r\n");
  const a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: name });
  a.click();
  URL.revokeObjectURL(a.href);
}
$$("[data-export]").forEach(b => b.addEventListener("click", () => {
  const kind = b.dataset.export;
  const byGuest = new Map(state.rsvp.filter(r => r.guestId).map(r => [r.guestId, r]));
  if (kind === "guests") download("daftar-tamu.csv", [
    ["Nama", "WhatsApp", "Kelompok", "RSVP", "Jumlah orang", "Link undangan", "Dikirim"],
    ...state.guests.map(g => {
      const r = byGuest.get(g.id);
      return [g.name, g.phone, g.group, r ? r.attendance : "belum", r?.pax ?? "", guestLink(g), iso(g.sentAt)];
    })
  ]);
  if (kind === "rsvp") download("rsvp.csv", [
    ["Nama", "Jawaban", "Jumlah orang", "Sumber", "Waktu"],
    ...state.rsvp.map(r => [r.name, r.attendance, r.pax, r.guestId ? "link personal" : "link umum", iso(r.createdAt)])
  ]);
  if (kind === "wishes") download("ucapan.csv", [
    ["Nama", "Ucapan", "Waktu"],
    ...state.wishes.map(w => [w.name, w.message, iso(w.createdAt)])
  ]);
}));

/* ---------- Data undangan (ADR-009 K1) ---------- */
function renderEditor() {
  editorRead = buildEditor($("#data-form"), W, { slug: SLUG, onChange: () => { dataDirty = true; } });
}
$("#data-form").addEventListener("input", () => { dataDirty = true; });
$("#data-form").addEventListener("click", e => { if (e.target.closest("button")) dataDirty = true; });

$("#data-save").addEventListener("click", async () => {
  const st = $("#data-status");
  if (!INV || !editorRead) return;
  let data;
  try { data = editorRead(); }
  catch (err) { return setStatus(st, err.message, "err"); }
  // Pengaturan tema lukisan (ADR-015) belum punya formulir di tab Data; jangan sampai terhapus saat menyimpan.
  if (INV.data?.lukisan) data.lukisan = INV.data.lukisan;
  const b = $("#data-save");
  b.disabled = true;
  setStatus(st, "Menyimpan…");
  try {
    await updateDoc(invRef(), { data, updatedAt: serverTimestamp() });
    dataDirty = false;
    setStatus(st, "Data undangan tersimpan. Buka undangan untuk melihat hasilnya.", "ok");
    toast("Data undangan tersimpan");
  } catch (err) {
    console.error(err);
    setStatus(st, err.code === "permission-denied"
      ? "Data belum tersimpan: ada isian yang tidak valid (mis. lebih dari 6 acara atau 5 rekening)."
      : `Data belum tersimpan (${err.code || err.message}).`, "err");
  } finally {
    b.disabled = false;
  }
});

/* ---------- Tema undangan ini (ADR-009 K6) ---------- */
const COLOR_FIELDS = [["utama", "Warna utama", "primary"], ["aksen", "Aksen", "accent"], ["latar", "Latar", "bg"]];
let sel = null;               // pilihan yang sedang diedit
let selDirty = false;

function themeFromInvitation() {
  if (!selDirty) sel = { template: INV.theme?.template || DEFAULT_THEME, colors: { ...(INV.theme?.colors || {}) }, anim: resolveAnim(INV.theme?.anim, customAnims) };
  renderTheme();
}

function themeLink() {
  const u = new URL(`/u/${SLUG}`, location.href);
  u.searchParams.set("tema", sel.template);
  for (const [k] of COLOR_FIELDS) if (sel.colors[k]) u.searchParams.set(k, sel.colors[k].slice(1));
  if (compactAnim(sel.anim)) u.searchParams.set("animasi", encodeAnim(sel.anim));
  return u.href;
}

function renderTheme() {
  if (!sel || !INV) return;
  const cur = THEMES[INV.theme?.template] || THEMES[DEFAULT_THEME];
  const custom = INV.theme?.colors && Object.keys(INV.theme.colors).length;
  $("#theme-now").textContent = `Tema aktif: ${cur.name}${custom ? " (warna khusus)" : ""}`;

  $("#theme-list").replaceChildren(...Object.values(THEMES).map(t => {
    const mini = el("div", { className: "theme-mini" },
      el("span", {}, el("b", { textContent: `${W.bride.nick} & ${W.groom.nick}` }), el("br"), el("i", { textContent: "Buka undangan" })));
    applyTheme(resolveTheme({ template: t.id, colors: t.id === sel.template ? sel.colors : {} }), mini);
    const card = el("button", { type: "button", className: "theme-card" }, mini,
      el("span", { className: "theme-info" }, el("strong", { textContent: t.name }), el("span", { textContent: t.desc })));
    card.setAttribute("aria-pressed", t.id === sel.template);
    card.addEventListener("click", () => {
      if (sel.template === t.id) return;
      sel = { template: t.id, colors: {}, anim: sel.anim };   // warna khusus milik template sebelumnya dilepas
      selDirty = true;
      renderTheme();
    });
    return card;
  }));

  const base = THEMES[sel.template].tokens;
  $("#color-row").replaceChildren(...COLOR_FIELDS.map(([k, label, token]) => {
    const input = el("input", { type: "color", value: (sel.colors[k] || base[token]).toLowerCase(), id: `c-${k}` });
    input.addEventListener("input", () => { sel.colors[k] = input.value.toUpperCase(); selDirty = true; renderTheme(); });
    const reset = btn("Bawaan", "reset", () => { delete sel.colors[k]; selDirty = true; renderTheme(); });
    reset.hidden = !sel.colors[k];
    return el("div", { className: "color-field" },
      input, el("label", { htmlFor: `c-${k}`, textContent: label }),
      el("span", { className: "val", textContent: sel.colors[k] || "bawaan" }), reset);
  }));
  renderAnim();
  // Tema Lukisan Taman (ADR-015) punya tampilan sendiri: warna khusus & pilihan animasi tidak berlaku.
  const lukisan = isLukisan(sel.template);
  $(".theme-colors").hidden = $(".theme-anim").hidden = lukisan;
  $("#theme-lukisan").hidden = !lukisan;
  $("#theme-preview").href = themeLink();
}

// Pilihan animasi (ADR-011): tiga pilihan + sakelar ornamen.
// Animasi buatan superadmin yang sudah terbit (ADR-012), dimuat sekali.
let customAnims = null;
async function loadCustomAnims() {
  if (customAnims) return;
  try {
    const snap = await getDocs(query(collection(db, "animations"), where("status", "==", "terbit")));
    customAnims = Object.fromEntries(snap.docs.map(d => [d.id, d.data()]));
  } catch (err) {
    console.error(err);
    customAnims = {};
  }
  // Pilihan lama yang sudah ditarik/dihapus kembali ke bawaan.
  if (sel && INV) sel.anim = resolveAnim(sel.anim, customAnims);
  renderAnim();
}

function renderAnim() {
  if (customAnims === null) loadCustomAnims();
  const fields = Object.entries(ANIM).map(([k, spec]) => {
    const mine = Object.entries(customAnims || {}).filter(([, a]) => a.kind === k);
    const select = el("select", { id: `a-${k}` }, ...Object.entries(spec.options).map(([v, label]) =>
      el("option", { value: v, textContent: label + (v === spec.def ? " (bawaan)" : ""), selected: sel.anim[k] === v })),
      mine.length ? el("optgroup", { label: "Dari pengelola" },
        ...mine.map(([id, a]) => el("option", { value: id, textContent: a.name, selected: sel.anim[k] === id }))) : null);
    select.addEventListener("change", () => { sel.anim[k] = select.value; selDirty = true; $("#theme-preview").href = themeLink(); });
    return el("div", { className: "anim-field" },
      el("label", { htmlFor: `a-${k}`, textContent: spec.label }), select, el("span", { className: "hint", textContent: spec.hint }));
  });
  const box = el("input", { type: "checkbox", id: "a-ornamen", checked: sel.anim.ornamen });
  box.addEventListener("change", () => { sel.anim.ornamen = box.checked; selDirty = true; $("#theme-preview").href = themeLink(); });
  fields.push(el("div", { className: "anim-field anim-check" },
    el("label", { htmlFor: "a-ornamen" }, box, el("span", { textContent: " Ornamen sampul bergoyang" })),
    el("span", { className: "hint", textContent: "Matikan bila ingin ornamen diam." })));
  $("#anim-fields").replaceChildren(...fields);
}

$("#theme-save").addEventListener("click", async () => {
  const st = $("#theme-status");
  if (!INV || !sel) return;
  const theme = { template: sel.template };
  const lukisan = isLukisan(sel.template);
  const colors = Object.fromEntries(COLOR_FIELDS.map(([k]) => [k, sel.colors[k]]).filter(([, v]) => v));
  if (Object.keys(colors).length && !lukisan) theme.colors = colors;
  const anim = compactAnim(sel.anim);
  if (anim && !lukisan) theme.anim = anim;
  const b = $("#theme-save");
  b.disabled = true;
  setStatus(st, "Menyimpan tema…");
  try {
    await updateDoc(invRef(), { theme, updatedAt: serverTimestamp() });
    selDirty = false;
    setStatus(st, `Tema ${THEMES[sel.template].name} disimpan.`, "ok");
    toast("Tema disimpan");
  } catch (err) {
    setStatus(st, `Tema tidak tersimpan (${err.code || err.message}).`, "err");
  } finally {
    b.disabled = false;
  }
});
