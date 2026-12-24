import { db, auth } from "./firebase.js";
import { wedding as SAMPLE } from "./config.js";
import { THEMES, DEFAULT_THEME, resolveTheme, resolveCustom, applyTheme, decodeLab, isLukisan } from "./themes.js";
import { resolveAnim, decodeAnim, applyAnim, isKustomId } from "./anim.js";
import { drawRonce } from "./ronce.js";
import { cleanMedia, driveImageUrls, driveAudioUrls, youTubeEmbed, youTubeThumb } from "./media.js";
import {
  collection, doc, addDoc, setDoc, getDoc, serverTimestamp,
  query, orderBy, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children.filter(c => c != null));
  return n;
};
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat */ } }
};

const params = new URLSearchParams(location.search);

// Undangan dibuka di /u/{slug} (ADR-009 K2).
const slug = (location.pathname.match(/^\/u\/([a-z0-9-]{3,40})\/?$/) || [])[1] || "";
const themeKey = `theme:${slug}`;

// Tema Lukisan Taman punya halaman sendiri /l/{slug} (ADR-015). Pindah secepatnya bila cache perangkat
// atau pratinjau ?tema= menunjuk tema itu; dokumen undangan diperiksa lagi di bawah.
const keLukisan = () => location.replace(`/l/${slug}${location.search}${location.hash}`);
if (slug && params.get("lab") !== "1"
    && (params.get("tema") ? isLukisan(params.get("tema")) : isLukisan(store.get(themeKey)?.template))) {
  keLukisan();
  await new Promise(() => {});
}

/* ---------- Tema (ADR-008) ---------- */
// Urutan: ?lab=1 (simulasi Lab tema) → ?tema= (pratinjau) → cache perangkat → tema di dokumen undangan.
// Simulasi & pratinjau tidak menyimpan apa pun.
let theme = resolveTheme(null);
let ronceReady = false; // ornamen baru digambar setelah fungsinya siap (lihat bawah)
const labMode = params.get("lab") === "1";
const previewId = params.get("tema");
const hex = v => (/^[0-9a-fA-F]{6}$/.test(v || "") ? "#" + v : undefined);
let drawQueued = false;
function useTheme(next) {
  const ornamentChanged = JSON.stringify(next.ornament) !== JSON.stringify(theme.ornament);
  theme = next;
  applyTheme(theme);
  if (ornamentChanged && ronceReady && !drawQueued) {
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; drawAll(); });
  }
}
const setTheme = docData => useTheme(resolveTheme(docData));
// Animasi (ADR-011): ?animasi= (pratinjau dari dashboard) menang atas dokumen.
const animPreview = params.has("animasi") ? decodeAnim(params.get("animasi")) : null;
// Animasi buatan superadmin (ADR-012): dokumen animations/{k-...} yang sudah terbit.
const customCache = {};
async function loadCustom(a) {
  const ids = [...new Set(["pembuka", "jatuh", "gulir"].map(k => a?.[k]).filter(isKustomId))].filter(id => !(id in customCache));
  await Promise.all(ids.map(async id => {
    try {
      const snap = await getDoc(doc(db, "animations", id));
      customCache[id] = snap.exists() ? snap.data() : null;
    } catch { customCache[id] = null; }   // belum terbit / dihapus: kembali ke bawaan
  }));
  return customCache;
}
let animSeq = 0;
async function setAnim(a) {
  const src = animPreview || a;
  const seq = ++animSeq;
  applyAnim(resolveAnim(src, customCache), customCache);          // langsung, tanpa menunggu jaringan
  if (!["pembuka", "jatuh", "gulir"].some(k => isKustomId(src?.[k]))) return;
  const custom = await loadCustom(src);
  if (seq === animSeq) applyAnim(resolveAnim(src, custom), custom);
}
const pill = text => document.body.append(Object.assign(document.createElement("div"), { className: "preview-pill", role: "status", textContent: text }));

if (labMode) {
  const fromHash = location.hash.startsWith("#lab=") && resolveCustom(decodeLab(location.hash.slice(5)));
  if (fromHash) useTheme(fromHash);
  const labPill = `Simulasi tema · tidak menyimpan apa pun`;
  pill(fromHash ? labPill.replace("tema", `tema ${fromHash.name}`) : labPill);
  // Lab tema di dashboard mengirim tema & tampilan lewat postMessage (hanya dari origin yang sama).
  addEventListener("message", e => {
    if (e.origin !== location.origin || e.data?.type !== "tema-lab") return;
    const t = e.data.theme && resolveCustom(e.data.theme);
    if (t) {
      useTheme(t);
      const p = document.querySelector(".preview-pill");
      if (p) p.textContent = labPill.replace("tema", `tema ${t.name}`);
    }
    if (e.data.view) showView(e.data.view);
  });
  // Lab animasi di konsol mengirim pilihan animasi + dokumen rancangan (ADR-012).
  addEventListener("message", e => {
    if (e.origin !== location.origin || e.data?.type !== "anim-lab") return;
    const custom = e.data.custom || {};
    applyAnim(resolveAnim(e.data.anim, custom), custom);
    if (e.data.replay) {
      $$(".reveal").forEach(n => n.classList.remove("in"));
      showView("sampul");
      setTimeout(() => $("#open-btn").click(), 450);
    }
  });
  // Formulir tidak boleh menulis ke database saat simulasi.
  document.addEventListener("submit", e => {
    e.preventDefault(); e.stopImmediatePropagation();
    const st = e.target.querySelector(".status");
    if (st) { st.textContent = "Mode simulasi: tidak dikirim."; st.className = "status"; }
  }, true);
} else if (previewId && THEMES[previewId]) {
  setTheme({ template: previewId, colors: { utama: hex(params.get("utama")), aksen: hex(params.get("aksen")), latar: hex(params.get("latar")) } });
  pill(`Pratinjau tema ${THEMES[previewId].name}, belum disimpan`);
} else {
  setTheme(store.get(themeKey) || { template: DEFAULT_THEME });
}
setAnim(labMode ? null : store.get(themeKey)?.anim);

/* ---------- Muat undangan (ADR-009) ---------- */
// Lab tema memakai contoh dari config.js. Undangan yang belum aktif hanya terbuka untuk
// pemilik/superadmin yang sudah masuk (pratinjau).
async function loadInvitation() {
  if (!slug) return null;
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

function showNotice(title, text) {
  document.body.classList.remove("locked");
  $("#cover").hidden = true;
  $(".layout").hidden = true;
  $("#notice-title").textContent = title;
  $("#notice-text").textContent = text;
  $("#notice").hidden = false;
  document.title = title;
}

let W = SAMPLE;
const INV = labMode ? null : await loadInvitation().catch(err => { console.error(err); return { failed: true }; });
if (!labMode) {
  if (!INV) {
    showNotice("Undangan tidak ditemukan", "Periksa kembali link yang Anda terima dari kedua mempelai.");
    await new Promise(() => {});              // berhenti di sini: tidak ada yang perlu dirender
  }
  if (INV.failed) {
    showNotice("Undangan belum bisa dimuat", "Periksa koneksi internet, lalu muat ulang halaman ini.");
    await new Promise(() => {});
  }
  if (INV.blocked) {
    showNotice("Undangan belum aktif", "Undangan ini masih menunggu persetujuan atau sedang dinonaktifkan. Silakan hubungi kedua mempelai.");
    await new Promise(() => {});
  }
  W = INV.data;
  if (!previewId) {
    const t = { template: INV.theme?.template || DEFAULT_THEME, colors: INV.theme?.colors || {}, anim: INV.theme?.anim || null };
    store.set(themeKey, t);
    if (isLukisan(t.template)) { keLukisan(); await new Promise(() => {}); }
    setTheme(t);
  }
  setAnim(INV.theme?.anim);
  if (INV.status !== "active") pill(INV.status === "pending"
    ? "Pratinjau pemilik · undangan menunggu persetujuan"
    : "Pratinjau pemilik · undangan dinonaktifkan");
}

/* ---------- Tamu dari link: ?to=Nama&g=idTamu ---------- */
const guestName = (params.get("to") || "").replace(/\s+/g, " ").trim().slice(0, 60);
const rawId = params.get("g") || "";
const guestId = /^[A-Za-z0-9_-]{1,40}$/.test(rawId) ? rawId : "";

if (guestName) {
  $("#guest-name").textContent = guestName;
  $("#guest-box").hidden = false;
  $("#rsvp-name").value = guestName;
  $("#wish-name").value = guestName;
}

/* ---------- Tanggal & zona waktu ---------- */
const TZ = { "+07:00": "Asia/Jakarta", "+08:00": "Asia/Makassar", "+09:00": "Asia/Jayapura" };
const tzOf = iso => TZ[(iso.match(/[+-]\d\d:\d\d$/) || [])[0]] || "Asia/Jakarta";
const fmt = (iso, opts) => new Intl.DateTimeFormat("id-ID", { timeZone: tzOf(iso), ...opts }).format(new Date(iso));
const longDate = iso => fmt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const time = iso => fmt(iso, { hour: "2-digit", minute: "2-digit", hour12: false }).replace(".", ":");
const first = W.events[0];

/* ---------- Isi konten dari config ---------- */
const [a, b] = W.order === "groom-first" ? [W.groom, W.bride] : [W.bride, W.groom];
document.title = `Undangan Pernikahan ${a.nick} & ${b.nick}`;
$$("[data-names]").forEach(n => {
  n.replaceChildren(a.nick, el("span", { className: "amp", textContent: "&" }), b.nick);
});
$$("[data-date-short]").forEach(n => {
  n.textContent = fmt(first.start, { day: "2-digit", month: "2-digit", year: "numeric" }).replaceAll("/", " · ");
});
$("[data-greeting]").textContent = W.opening.greeting;
$("[data-opening]").textContent = W.opening.text;
$("[data-closing]").textContent = W.closing;
$("[data-closing-greeting]").textContent = W.closingGreeting;

const person = p => el("div", { className: "person" },
  el("h3", { textContent: p.nick }),
  el("p", { className: "full", textContent: p.full }),
  el("p", { className: "parents", textContent: p.parents }),
  p.instagram ? el("a", { href: `https://instagram.com/${p.instagram}`, target: "_blank", rel: "noopener", textContent: `@${p.instagram}` }) : null
);
$("#couple").append(person(a), el("div", { className: "couple-amp", ariaHidden: "true", textContent: "&" }), person(b));

const gcal = ev => {
  const z = iso => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", `${ev.name} ${a.nick} & ${b.nick}`);
  u.searchParams.set("dates", `${z(ev.start)}/${z(ev.end)}`);
  u.searchParams.set("location", `${ev.venue}, ${ev.address}`);
  return u.toString();
};
W.events.forEach(ev => {
  const dl = el("dl", {},
    el("dt", { textContent: "Tanggal" }), el("dd", { textContent: longDate(ev.start) }),
    el("dt", { textContent: "Waktu" }), el("dd", { textContent: `${time(ev.start)}–${time(ev.end)} ${W.timezoneLabel}` }),
    el("dt", { textContent: "Tempat" }), el("dd", {}, ev.venue, el("span", { className: "addr", textContent: ev.address }))
  );
  $("#events").append(el("article", { className: "event" },
    el("h3", { textContent: ev.name }), dl,
    el("div", { className: "actions" },
      el("a", { className: "btn btn-sm", href: ev.maps, target: "_blank", rel: "noopener", textContent: "Lihat lokasi" }),
      el("a", { className: "btn btn-ghost btn-sm", href: gcal(ev), target: "_blank", rel: "noopener", textContent: "Simpan ke kalender" })
    )
  ));
});

/* ---------- Hitung mundur ---------- */
const target = new Date(first.start).getTime();
const cd = Object.fromEntries($$("[data-cd]").map(n => [n.dataset.cd, n]));
function tick() {
  const ms = target - Date.now();
  if (ms <= 0) {
    $("#countdown").hidden = true;
    $("#countdown-label").textContent = "Hari bahagia telah tiba.";
    return false;
  }
  const s = Math.floor(ms / 1000);
  cd.d.textContent = Math.floor(s / 86400);
  cd.h.textContent = Math.floor(s / 3600) % 24;
  cd.m.textContent = Math.floor(s / 60) % 60;
  cd.s.textContent = s % 60;
  return true;
}
if (tick()) setInterval(tick, 1000);

/* ---------- Ronce melati ---------- */
function drawAll() { $$("[data-ronce]").forEach(box => drawRonce(box, theme.ornament)); }
drawAll();
ronceReady = true;
let lastW = innerWidth, rt;
addEventListener("resize", () => {
  // Abaikan perubahan tinggi saja (bilah alamat di HP naik-turun).
  if (innerWidth === lastW) return;
  lastW = innerWidth;
  clearTimeout(rt); rt = setTimeout(drawAll, 150);
});

/* ---------- Buka undangan ---------- */
const io = "IntersectionObserver" in window
  ? new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: .12 })
  : null;
$("#open-btn").addEventListener("click", () => {
  $("#cover").classList.add("opened");
  document.body.classList.remove("locked");
  $$(".reveal").forEach(s => io ? io.observe(s) : s.classList.add("in"));
  $("#pembuka").setAttribute("tabindex", "-1");
  $("#pembuka").focus({ preventScroll: true });
});
// Dipakai Lab tema: tampilkan sampul, isi, atau bagian RSVP.
function showView(view) {
  if (view === "sampul") {
    const cover = $("#cover");
    cover.style.transition = "none";          // langsung tampil, tanpa animasi buka-tutup
    cover.classList.remove("opened");
    requestAnimationFrame(() => requestAnimationFrame(() => { cover.style.transition = ""; }));
    document.body.classList.add("locked");
    scrollTo(0, 0);
    return;
  }
  if (!$("#cover").classList.contains("opened")) $("#open-btn").click();
  $$(".reveal").forEach(s => s.classList.add("in"));
  const target = view === "rsvp" ? $("#rsvp") : $("#pembuka");
  // Tunggu animasi sampul selesai supaya posisi gulir tepat.
  setTimeout(() => target?.scrollIntoView({ block: "start" }), 50);
}

/* ---------- RSVP ---------- */
const rsvpForm = $("#rsvp-form");
const paxSel = $("#rsvp-pax");
const maxPax = Math.min(10, Math.max(1, W.maxPax || 4));
for (let i = 1; i <= maxPax; i++) paxSel.append(el("option", { value: i, textContent: `${i} orang` }));

rsvpForm.addEventListener("change", e => {
  if (e.target.name === "attendance") $("#pax-field").hidden = e.target.value !== "hadir";
});

const rsvpKey = `rsvp:${slug}:${guestId || "umum"}`;
function showDone(r) {
  $("#rsvp-done-text").textContent = r.attendance === "hadir"
    ? `Terima kasih, ${r.name}. Kami catat Anda hadir bersama ${r.pax} orang.`
    : `Terima kasih, ${r.name}. Kami catat Anda berhalangan hadir.`;
  $("#rsvp-done").hidden = false;
  rsvpForm.hidden = true;
  // Tamu tanpa link personal tidak bisa mengubah jawaban yang sudah tersimpan.
  $("#rsvp-edit").hidden = !guestId;
}
const saved = store.get(rsvpKey);
if (saved) showDone(saved);
$("#rsvp-edit").addEventListener("click", () => {
  $("#rsvp-done").hidden = true;
  rsvpForm.hidden = false;
  $("#rsvp-status").textContent = "";
  const s = store.get(rsvpKey);
  if (s) {
    $("#rsvp-name").value = s.name;
    const r = rsvpForm.querySelector(`[name=attendance][value=${s.attendance}]`);
    if (r) { r.checked = true; $("#pax-field").hidden = s.attendance !== "hadir"; }
    if (s.pax) paxSel.value = s.pax;
  }
});

function setStatus(node, msg, kind) {
  node.textContent = msg;
  node.className = `status ${kind || ""}`;
}

rsvpForm.addEventListener("submit", async e => {
  e.preventDefault();
  const status = $("#rsvp-status");
  const name = $("#rsvp-name").value.replace(/\s+/g, " ").trim();
  const att = rsvpForm.querySelector("[name=attendance]:checked")?.value;
  if (!name) return setStatus(status, "Isi nama Anda terlebih dahulu.", "err"), $("#rsvp-name").focus();
  if (!att) return setStatus(status, "Pilih apakah Anda akan hadir.", "err");

  const data = {
    name: name.slice(0, 60),
    attendance: att,
    pax: att === "hadir" ? +paxSel.value : 0,
    createdAt: serverTimestamp()
  };
  if (guestId) data.guestId = guestId;

  const btn = rsvpForm.querySelector("button[type=submit]");
  btn.disabled = true;
  setStatus(status, "Mengirim konfirmasi…");
  try {
    if (guestId) await setDoc(doc(db, "invitations", slug, "rsvp", `g_${guestId}`), data);
    else await addDoc(collection(db, "invitations", slug, "rsvp"), data);
    const r = { name: data.name, attendance: att, pax: data.pax };
    store.set(rsvpKey, r);
    setStatus(status, "");
    showDone(r);
  } catch (err) {
    console.error(err);
    setStatus(status, "Konfirmasi belum terkirim. Periksa koneksi internet, lalu coba lagi.", "err");
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Ucapan ---------- */
const wishForm = $("#wish-form");
const msg = $("#wish-msg");
msg.addEventListener("input", () => { $("#wish-counter").textContent = `${msg.value.length}/500`; });

wishForm.addEventListener("submit", async e => {
  e.preventDefault();
  const status = $("#wish-status");
  const name = $("#wish-name").value.replace(/\s+/g, " ").trim();
  const message = msg.value.trim();
  if (!name) return setStatus(status, "Isi nama Anda terlebih dahulu.", "err"), $("#wish-name").focus();
  if (!message) return setStatus(status, "Tulis ucapan Anda terlebih dahulu.", "err"), msg.focus();

  const last = store.get("wish:last") || 0;
  if (Date.now() - last < 20000) return setStatus(status, "Tunggu sebentar sebelum mengirim ucapan lagi.", "err");

  const btn = wishForm.querySelector("button[type=submit]");
  btn.disabled = true;
  setStatus(status, "Mengirim ucapan…");
  try {
    await addDoc(collection(db, "invitations", slug, "wishes"), {
      name: name.slice(0, 60),
      message: message.slice(0, 500),
      createdAt: serverTimestamp()
    });
    store.set("wish:last", Date.now());
    msg.value = "";
    $("#wish-counter").textContent = "0/500";
    setStatus(status, "Ucapan terkirim. Terima kasih atas doanya.", "ok");
  } catch (err) {
    console.error(err);
    setStatus(status, "Ucapan belum terkirim. Periksa koneksi internet, lalu coba lagi.", "err");
  } finally {
    btn.disabled = false;
  }
});

const rel = d => {
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} hari lalu`;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};

const LIMIT = 100;
if (labMode) $("#wishes").replaceChildren(el("li", { className: "empty", textContent: "Contoh: ucapan tamu tampil di sini." }));
else onSnapshot(
  query(collection(db, "invitations", slug, "wishes"), orderBy("createdAt", "desc"), limit(LIMIT)),
  snap => {
    const list = $("#wishes");
    const n = snap.size;
    $("#wish-count").textContent = n === 0 ? "" : n >= LIMIT ? `${LIMIT} ucapan terbaru` : `${n} ucapan`;
    if (n === 0) {
      list.replaceChildren(el("li", { className: "empty", textContent: "Belum ada ucapan. Jadilah yang pertama mendoakan kedua mempelai." }));
      return;
    }
    list.replaceChildren(...snap.docs.map(d => {
      const w = d.data({ serverTimestamps: "estimate" });
      const at = w.createdAt?.toDate?.() || new Date();
      return el("li", { className: "wish" },
        el("header", {},
          el("b", { textContent: w.name }),
          el("time", { dateTime: at.toISOString(), textContent: rel(at) })
        ),
        el("p", { textContent: w.message })
      );
    }));
  },
  err => {
    console.error(err);
    $("#wish-count").textContent = "Ucapan belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.";
  }
);

/* ---------- Tanda kasih ---------- */
if (W.gifts?.length) {
  $("#hadiah").hidden = false;
  W.gifts.forEach(g => {
    const btn = el("button", { className: "btn btn-ghost btn-sm", type: "button", textContent: "Salin nomor" });
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(g.number); }
      catch {
        const t = el("textarea", { value: g.number });
        document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
      }
      btn.textContent = "Tersalin";
      setTimeout(() => { btn.textContent = "Salin nomor"; }, 1800);
    });
    $("#gifts").append(el("div", { className: "gift" },
      el("div", {},
        el("div", { className: "bank", textContent: g.bank }),
        el("div", { className: "num", textContent: g.number }),
        el("div", { className: "holder", textContent: `a.n. ${g.holder}` })
      ),
      btn
    ));
  });
  if (W.giftAddress) {
    $("#gift-address").textContent = `Kirim kado ke: ${W.giftAddress}`;
    $("#gift-address").hidden = false;
  }
}

/* ---------- Galeri, video, musik (ADR-013) ---------- */
const M = cleanMedia(W);

// Gambar Drive: coba alamat berikutnya bila gagal; bila semua gagal, onFail().
function driveImg(img, id, width, onFail) {
  const urls = driveImageUrls(id, width);
  let i = 0;
  img.referrerPolicy = "no-referrer";
  img.onerror = () => { if (++i < urls.length) img.src = urls[i]; else onFail?.(); };
  img.src = urls[0];
}

if (M.gallery.length) {
  $("#galeri").hidden = false;
  const list = $("#gallery");
  const shown = () => $$("li", list).map(li => M.gallery[+li.dataset.i]);
  M.gallery.forEach((g, i) => {
    const img = el("img", { alt: g.caption || `Foto ${i + 1}`, loading: "lazy", decoding: "async" });
    const li = el("li", {}, el("button", { type: "button", className: "gallery-item" }, img));
    li.dataset.i = i;
    li.firstChild.setAttribute("aria-label", g.caption ? `Lihat foto: ${g.caption}` : `Lihat foto ${i + 1}`);
    driveImg(img, g.id, 600, () => { li.remove(); if (!list.children.length) $("#galeri").hidden = true; });
    li.firstChild.addEventListener("click", () => openLightbox(shown().indexOf(g)));
    list.append(li);
  });

  const lb = $("#lightbox");
  let at = 0;
  function showAt(n) {
    const items = shown();
    if (!items.length) return lb.close();
    at = (n + items.length) % items.length;
    const g = items[at];
    const img = $("#lb-img");
    img.alt = g.caption || `Foto ${at + 1}`;
    driveImg(img, g.id, 1600, () => { img.alt = "Foto belum bisa dimuat."; });
    $("#lb-cap").textContent = g.caption;
    $("#lb-cap").hidden = !g.caption;
    $("#lb-count").textContent = `${at + 1} / ${items.length}`;
    const many = items.length > 1;
    $("#lb-prev").hidden = !many; $("#lb-next").hidden = !many;
  }
  function openLightbox(n) {
    showAt(n);
    if (typeof lb.showModal === "function") lb.showModal(); else lb.setAttribute("open", "");
    $("#lb-close").focus();
  }
  $("#lb-prev").addEventListener("click", () => showAt(at - 1));
  $("#lb-next").addEventListener("click", () => showAt(at + 1));
  $("#lb-close").addEventListener("click", () => lb.close());
  lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });  // klik di luar foto
  lb.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") showAt(at - 1);
    if (e.key === "ArrowRight") showAt(at + 1);
  });
  let x0 = null;
  lb.addEventListener("pointerdown", e => { x0 = e.clientX; });
  lb.addEventListener("pointerup", e => {
    if (x0 == null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) showAt(at + (dx < 0 ? 1 : -1));
  });
}

const music = $("#music");
const musicBtn = $("#music-btn");
function setMusicUi(playing) {
  musicBtn.setAttribute("aria-pressed", String(playing));
  musicBtn.classList.toggle("playing", playing);
  $("#music-label").textContent = playing ? "Hentikan musik" : "Putar musik";
}
function pauseMusic() { if (!music.paused) music.pause(); }

if (M.video) {
  $("#video").hidden = false;
  const box = $("#video-box");
  const play = el("button", { type: "button", className: "video-play" },
    el("img", { src: youTubeThumb(M.video), alt: "", loading: "lazy", referrerPolicy: "no-referrer" }),
    el("span", { className: "video-icon", ariaHidden: "true" })
  );
  play.setAttribute("aria-label", "Putar video");
  // Pemutar YouTube baru dimuat setelah tamu menekan putar: halaman tetap ringan
  // dan tidak ada cookie pihak ketiga sebelum itu.
  play.addEventListener("click", () => {
    pauseMusic();
    const f = el("iframe", {
      src: youTubeEmbed(M.video), title: "Video pernikahan", allowFullscreen: true,
      referrerPolicy: "strict-origin-when-cross-origin"
    });
    f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    box.replaceChildren(f);
  });
  box.append(play);
}

if (M.music && !labMode) {
  const urls = driveAudioUrls(M.music.id);
  urls.forEach(u => music.append(el("source", { src: u })));
  // Semua sumber gagal → sembunyikan tombol; undangan tetap jalan tanpa musik.
  music.lastElementChild.addEventListener("error", () => { musicBtn.hidden = true; setMusicUi(false); });
  musicBtn.title = M.music.name ? `Musik: ${M.music.name}` : "Musik";
  music.addEventListener("play", () => setMusicUi(true));
  music.addEventListener("pause", () => setMusicUi(false));
  musicBtn.addEventListener("click", () => { music.paused ? music.play().catch(() => {}) : music.pause(); });
  // Musik mulai saat tamu membuka undangan (klik = izin putar dari browser).
  $("#open-btn").addEventListener("click", () => {
    musicBtn.hidden = false;
    music.play().catch(() => setMusicUi(false));
  });
  if ($("#cover").classList.contains("opened")) musicBtn.hidden = false;
  // Jeda saat tab disembunyikan, lanjut saat kembali (bila tadi sedang diputar).
  let resume = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { resume = !music.paused; pauseMusic(); }
    else if (resume) { resume = false; music.play().catch(() => {}); }
  });
}
