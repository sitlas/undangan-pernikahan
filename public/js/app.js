import { db } from "./firebase.js";
import { wedding as W } from "./config.js";
import { THEMES, DEFAULT_THEME, resolveTheme, resolveCustom, applyTheme, decodeLab } from "./themes.js";
import {
  collection, doc, addDoc, setDoc, serverTimestamp,
  query, orderBy, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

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

/* ---------- Tema (ADR-008) ---------- */
// Urutan: ?lab=1 (simulasi Lab tema) → ?tema= (pratinjau) → cache perangkat → settings/theme di Firestore.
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
  setTheme(store.get("theme:last") || { template: DEFAULT_THEME });
  onSnapshot(doc(db, "settings", "theme"), snap => {
    const d = snap.exists() ? snap.data() : { template: DEFAULT_THEME };
    const plain = { template: d.template, colors: d.colors || {} };
    store.set("theme:last", plain);
    setTheme(plain);
  }, err => console.warn("Tema bawaan dipakai:", err.code || err));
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
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};
// Kuncup per bentuk ornamen tema: melati (lonjong), sakura (kelopak), mutiara (bulat).
function bud(shape, x, y, o) {
  if (shape === "mutiara") return svgEl("circle", { cx: x, cy: y, r: 3.6, fill: o.bud, stroke: o.budStroke, "stroke-width": .8 });
  if (shape === "sakura") {
    const g = svgEl("g", { transform: `translate(${x} ${y})` });
    for (let p = 0; p < 5; p++) g.append(svgEl("ellipse", { cx: 0, cy: -2.6, rx: 2.1, ry: 2.9, fill: o.bud, stroke: o.budStroke, "stroke-width": .5, transform: `rotate(${p * 72})` }));
    return g;
  }
  return svgEl("ellipse", { cx: x, cy: y, rx: 3.3, ry: 5.2, fill: o.bud, stroke: o.budStroke, "stroke-width": .6 });
}
function drawRonce(box) {
  const o = theme.ornament;
  const { width: Wd, height: H } = box.getBoundingClientRect();
  if (!Wd || !H) return;
  // Satu untai tiap ±44px, jumlah ganjil supaya ada untai di tengah.
  const count = Math.max(5, Math.round(Wd / 44) | 1);
  const svg = svgEl("svg", { viewBox: `0 0 ${Wd} ${H}`, width: Wd, height: H });
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = 18 + t * (Wd - 36) + (Math.sin(i * 7.3) * 5);
    // Ronce lebih panjang di tepi, lebih pendek di tengah: membingkai nama.
    const len = H * (.26 + Math.pow(Math.abs(t - .5) * 2, 2) * .64) + (i % 2) * 14;
    const g = svgEl("g", { class: "strand" });
    g.style.setProperty("--dur", `${5 + (i % 4) * .9}s`);
    g.style.setProperty("--delay", `${-(i * .7)}s`);
    g.style.setProperty("--amp", `${1 + (i % 3) * .5}deg`);
    g.append(svgEl("line", { x1: x, y1: 0, x2: x, y2: len, stroke: o.thread, "stroke-width": 1, opacity: .7 }));
    for (let y = 10; y < len - 12; y += 15) {
      const side = (y / 15) % 2 ? 1.2 : -1.2;
      g.append(bud(o.shape, x + side, y, o));
    }
    const fy = len + 2, flower = svgEl("g", { transform: `translate(${x} ${fy})` });
    if (o.shape === "mutiara") {
      flower.append(svgEl("circle", { r: 6.5, fill: o.bud, stroke: o.budStroke, "stroke-width": 1.2 }));
      flower.append(svgEl("circle", { r: 2.2, fill: o.center }));
    } else {
      for (let p = 0; p < 5; p++) {
        flower.append(svgEl("ellipse", {
          cx: 0, cy: -6.5, rx: o.shape === "sakura" ? 4.4 : 3.6, ry: 6.5, fill: o.bud, stroke: o.budStroke, "stroke-width": .6,
          transform: `rotate(${p * 72})`
        }));
      }
      flower.append(svgEl("circle", { r: 2.4, fill: o.center }));
    }
    g.append(flower);
    svg.append(g);
  }
  box.replaceChildren(svg);
}
function drawAll() { $$("[data-ronce]").forEach(drawRonce); }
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

const rsvpKey = `rsvp:${guestId || "umum"}`;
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
    if (guestId) await setDoc(doc(db, "rsvp", `g_${guestId}`), data);
    else await addDoc(collection(db, "rsvp"), data);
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
    await addDoc(collection(db, "wishes"), {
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
onSnapshot(
  query(collection(db, "wishes"), orderBy("createdAt", "desc"), limit(LIMIT)),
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
