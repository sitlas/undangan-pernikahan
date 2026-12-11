// Editor isi undangan (ADR-009 K1): membaca dan menghasilkan objek `wedding`
// dengan bentuk yang sama seperti contoh di config.js.
import { MAX_FOTO, MAX_MUSIK_MB, cleanMedia, parseDriveId, parseYouTubeId, driveImageUrls, youTubeThumb } from "./media.js";

export const ZONES = [["+07:00", "WIB"], ["+08:00", "WITA"], ["+09:00", "WIT"]];
const zoneLabel = off => (ZONES.find(([o]) => o === off) || ZONES[0])[1];

const el = (tag, props = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.includes("-")) n.setAttribute(k, v);
    else n[k] = v;
  }
  n.append(...children.filter(c => c != null));
  return n;
};

let uid = 0;
function field(label, input, hint) {
  input.id ||= `ed-${++uid}`;
  return el("div", { className: "field" },
    el("label", { htmlFor: input.id, textContent: label }), input,
    hint ? el("small", { className: "hint", textContent: hint }) : null);
}
const text = (name, value = "", max = 120, extra = {}) =>
  el("input", { type: "text", name, value: value || "", maxLength: max, ...extra });
const area = (name, value = "", rows = 3, max = 1500) =>
  el("textarea", { name, value: value || "", rows, maxLength: max });

/** Pecah ISO "2027-02-14T08:00:00+07:00" jadi tanggal, jam, zona. */
export function splitIso(iso = "") {
  const m = String(iso).match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?([+-]\d{2}:\d{2})$/);
  return m ? { date: m[1], time: m[2], zone: m[3] } : { date: "", time: "", zone: "+07:00" };
}
export const joinIso = (date, time, zone) => `${date}T${time}:00${zone}`;

function personBox(title, key, p = {}) {
  return el("fieldset", { className: "ed-group", "data-key": key },
    el("legend", { textContent: title }),
    field("Nama panggilan", text("nick", p.nick, 30, { required: true })),
    field("Nama lengkap & gelar", text("full", p.full, 80)),
    field("Keterangan orang tua", text("parents", p.parents, 160), "Contoh: Putri dari Bapak … & Ibu …"),
    field("Instagram (tanpa @, opsional)", text("instagram", p.instagram, 40)));
}

function eventRow(ev = {}, onRemove) {
  const s = splitIso(ev.start), e = splitIso(ev.end);
  const row = el("fieldset", { className: "ed-item ed-event" },
    el("legend", { textContent: "Acara" }),
    el("div", { className: "ed-grid" },
      field("Nama acara", text("name", ev.name, 40, { required: true })),
      field("Tanggal", el("input", { type: "date", name: "date", value: s.date, required: true })),
      field("Mulai", el("input", { type: "time", name: "start", value: s.time, required: true })),
      field("Selesai", el("input", { type: "time", name: "end", value: e.time || s.time, required: true }))),
    field("Tempat", text("venue", ev.venue, 80)),
    field("Alamat", text("address", ev.address, 200)),
    field("Link Google Maps", el("input", { type: "url", name: "maps", value: ev.maps || "", maxLength: 500 })));
  const rm = el("button", { type: "button", className: "link-btn", textContent: "Hapus acara ini" });
  rm.addEventListener("click", () => onRemove(row));
  row.append(rm);
  return row;
}

function giftRow(g = {}, onRemove) {
  const row = el("fieldset", { className: "ed-item" },
    el("legend", { textContent: "Rekening" }),
    el("div", { className: "ed-grid" },
      field("Bank / dompet digital", text("bank", g.bank, 30)),
      field("Nomor", text("number", g.number, 40)),
      field("Atas nama", text("holder", g.holder, 60))));
  const rm = el("button", { type: "button", className: "link-btn", textContent: "Hapus rekening ini" });
  rm.addEventListener("click", () => onRemove(row));
  row.append(rm);
  return row;
}

function repeater(title, items, make, max, addLabel) {
  const list = el("div", { className: "ed-list" });
  const add = el("button", { type: "button", className: "btn btn-ghost btn-sm", textContent: addLabel });
  const sync = () => { add.hidden = list.children.length >= max; };
  const remove = row => { row.remove(); sync(); };
  items.forEach(it => list.append(make(it, remove)));
  add.addEventListener("click", () => { list.append(make({}, remove)); sync(); });
  sync();
  return { box: el("section", { className: "ed-section" }, el("h3", { textContent: title }), list, add), list };
}

/* ---------- Galeri, musik, video (ADR-013) ---------- */
// Gambar dengan cadangan alamat Drive; bila semua gagal tampil teks pengganti.
function driveImg(id, width, alt = "") {
  const urls = driveImageUrls(id, width);
  const img = el("img", { alt, loading: "lazy", decoding: "async", src: urls[0] || "" });
  let i = 0;
  img.addEventListener("error", () => {
    if (++i < urls.length) img.src = urls[i];
    else img.replaceWith(el("span", { className: "media-broken", textContent: "Foto belum bisa dimuat dari Drive" }));
  });
  return img;
}

function mediaSection(W, ctx = {}) {
  const m = cleanMedia(W);
  let gallery = m.gallery.slice();
  let music = m.music;
  const status = el("p", { className: "status", role: "status" });
  const say = (msg, kind = "") => { status.textContent = msg; status.className = `status ${kind}`; };
  const changed = () => ctx.onChange?.();
  const drive = () => import("./drive.js");

  // Galeri
  const grid = el("ul", { className: "media-grid" });
  const renderGallery = () => {
    grid.replaceChildren(...gallery.map((g, i) => {
      const cap = el("input", { type: "text", value: g.caption, maxLength: 80, placeholder: "Keterangan (opsional)" });
      cap.setAttribute("aria-label", `Keterangan foto ${i + 1}`);
      cap.addEventListener("input", () => { g.caption = cap.value; });
      const btn = (label, aria, fn, dis = false) => {
        const b = el("button", { type: "button", className: "media-btn", textContent: label, disabled: dis });
        b.setAttribute("aria-label", aria);
        b.addEventListener("click", () => { fn(); renderGallery(); changed(); });
        return b;
      };
      return el("li", { className: "media-item" },
        el("div", { className: "media-thumb" }, driveImg(g.id, 400, `Foto ${i + 1}`)),
        cap,
        el("div", { className: "media-tools" },
          btn("←", `Geser foto ${i + 1} ke kiri`, () => { [gallery[i - 1], gallery[i]] = [gallery[i], gallery[i - 1]]; }, i === 0),
          btn("→", `Geser foto ${i + 1} ke kanan`, () => { [gallery[i + 1], gallery[i]] = [gallery[i], gallery[i + 1]]; }, i === gallery.length - 1),
          btn("Hapus", `Hapus foto ${i + 1} dari galeri`, () => { gallery.splice(i, 1); })));
    }));
    count.textContent = `${gallery.length}/${MAX_FOTO} foto`;
    pick.disabled = addLink.disabled = gallery.length >= MAX_FOTO;
  };
  const count = el("span", { className: "hint" });

  const fileIn = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
  const pick = el("button", { type: "button", className: "btn btn-sm", textContent: "Unggah foto ke Google Drive saya" });
  pick.addEventListener("click", () => fileIn.click());
  fileIn.addEventListener("change", async () => {
    const files = [...fileIn.files].slice(0, MAX_FOTO - gallery.length);
    fileIn.value = "";
    if (!files.length) return;
    pick.disabled = true;
    try {
      const { uploadToDrive, compressImage } = await drive();
      for (const [n, f] of files.entries()) {
        say(`Mengunggah foto ${n + 1}/${files.length} ke Google Drive…`);
        const blob = await compressImage(f);
        const id = await uploadToDrive(blob, f.name.replace(/\.[^.]+$/, "") + ".jpg", ctx.slug || "undangan");
        gallery.push({ id, caption: "" });
        renderGallery(); changed();
      }
      say(`${files.length} foto tersimpan di folder "SaraInvitation – ${ctx.slug}" di Google Drive Anda. Klik Simpan data undangan.`, "ok");
    } catch (err) {
      console.error(err);
      say(err.message || "Foto belum bisa diunggah.", "err");
    } finally { renderGallery(); }
  });

  const linkIn = el("input", { type: "url", placeholder: "Atau tempel link berbagi foto Google Drive" });
  linkIn.setAttribute("aria-label", "Link berbagi foto Google Drive");
  const addLink = el("button", { type: "button", className: "btn btn-ghost btn-sm", textContent: "Tambah dari link" });
  addLink.addEventListener("click", () => {
    const id = parseDriveId(linkIn.value);
    if (!id) return say("Link Drive tidak dikenali. Gunakan tombol Bagikan → Salin link di Google Drive.", "err");
    gallery.push({ id, caption: "" }); linkIn.value = "";
    say("Foto ditambahkan. Pastikan aksesnya \"Siapa saja yang memiliki link\".", "ok");
    renderGallery(); changed();
  });

  // Musik
  const musicNow = el("p", { className: "media-music" });
  const renderMusic = () => {
    musicNow.replaceChildren(music
      ? el("span", {}, "♪ ", el("b", { textContent: music.name || "Musik latar" }))
      : el("span", { className: "hint", textContent: "Belum ada musik latar." }));
    if (music) {
      const rm = el("button", { type: "button", className: "link-btn", textContent: "Hapus musik" });
      rm.addEventListener("click", () => { music = null; renderMusic(); changed(); });
      musicNow.append(" ", rm);
    }
  };
  const audioIn = el("input", { type: "file", accept: "audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/*", hidden: true });
  const pickAudio = el("button", { type: "button", className: "btn btn-sm", textContent: "Unggah musik ke Google Drive saya" });
  pickAudio.addEventListener("click", () => audioIn.click());
  audioIn.addEventListener("change", async () => {
    const f = audioIn.files[0];
    audioIn.value = "";
    if (!f) return;
    if (!f.type.startsWith("audio/")) return say(`${f.name} bukan berkas musik.`, "err");
    if (f.size > MAX_MUSIK_MB * 1024 * 1024) return say(`Musik maksimal ${MAX_MUSIK_MB} MB. Pilih berkas MP3 yang lebih kecil.`, "err");
    pickAudio.disabled = true;
    try {
      const { uploadToDrive } = await drive();
      say("Mengunggah musik ke Google Drive…");
      const id = await uploadToDrive(f, f.name, ctx.slug || "undangan");
      music = { id, name: f.name.replace(/\.[^.]+$/, "").slice(0, 100) };
      renderMusic(); changed();
      say("Musik tersimpan di Google Drive Anda. Klik Simpan data undangan.", "ok");
    } catch (err) {
      console.error(err);
      say(err.message || "Musik belum bisa diunggah.", "err");
    } finally { pickAudio.disabled = false; }
  });
  const musicLink = el("input", { type: "url", placeholder: "Atau tempel link berbagi musik Google Drive" });
  musicLink.setAttribute("aria-label", "Link berbagi musik Google Drive");
  const addMusicLink = el("button", { type: "button", className: "btn btn-ghost btn-sm", textContent: "Pakai link ini" });
  addMusicLink.addEventListener("click", () => {
    const id = parseDriveId(musicLink.value);
    if (!id) return say("Link Drive tidak dikenali.", "err");
    music = { id, name: "Musik latar" }; musicLink.value = "";
    renderMusic(); changed();
  });

  // Video
  const videoIn = el("input", { type: "url", value: m.video ? `https://youtu.be/${m.video}` : "", placeholder: "https://youtu.be/…" });
  const videoPrev = el("div", { className: "media-video" });
  const renderVideo = () => {
    const id = parseYouTubeId(videoIn.value);
    videoPrev.replaceChildren(id ? el("img", { src: youTubeThumb(id), alt: "Pratinjau video", loading: "lazy" }) : "");
  };
  videoIn.addEventListener("input", renderVideo);

  renderGallery(); renderMusic(); renderVideo();

  const box = el("section", { className: "ed-section" },
    el("h3", { textContent: "Galeri, musik & video" }),
    el("p", { className: "hint", textContent: "Berkas disimpan di Google Drive Anda sendiri (gratis, memakai kuota Drive Anda) dan dibuka untuk siapa saja yang punya link undangan. SaraInvitation hanya bisa melihat berkas yang diunggah dari sini." }),
    el("h4", { className: "ed-sub", textContent: "Galeri foto" }), grid,
    el("div", { className: "media-row" }, pick, fileIn, count),
    el("div", { className: "media-row" }, linkIn, addLink),
    el("h4", { className: "ed-sub", textContent: "Musik latar" }), musicNow,
    el("div", { className: "media-row" }, pickAudio, audioIn, el("span", { className: "hint", textContent: `MP3, maks. ${MAX_MUSIK_MB} MB. Mulai diputar saat tamu membuka undangan.` })),
    el("div", { className: "media-row" }, musicLink, addMusicLink),
    el("h4", { className: "ed-sub", textContent: "Video (YouTube)" }),
    field("Link video YouTube (opsional)", videoIn, "Mis. video prewedding atau siaran langsung akad."), videoPrev,
    status);

  return {
    box,
    read() {
      const raw = videoIn.value.trim();
      const video = parseYouTubeId(raw);
      if (raw && !video) throw new Error("Link YouTube tidak dikenali.");
      const out = { gallery: gallery.map(g => ({ id: g.id, caption: (g.caption || "").trim().slice(0, 80) })) };
      if (music) out.music = music;
      if (video) out.video = video;
      return out;
    }
  };
}

/**
 * Bangun formulir di `form` dari objek wedding `W`.
 * Mengembalikan fungsi `read()` yang menghasilkan objek wedding baru, atau melempar Error berisi pesan.
 */
export function buildEditor(form, W, ctx = {}) {
  form.replaceChildren();
  const media = mediaSection(W, ctx);
  const zone = splitIso(W.events?.[0]?.start).zone;
  const events = repeater("Acara", W.events?.length ? W.events : [{}], eventRow, 6, "Tambah acara");
  const gifts = repeater("Amplop digital", W.gifts || [], giftRow, 5, "Tambah rekening");
  const zoneSel = el("select", { name: "zone" }, ...ZONES.map(([o, l]) => el("option", { value: o, textContent: l, selected: o === zone })));
  const orderSel = el("select", { name: "order" },
    el("option", { value: "bride-first", textContent: "Mempelai wanita dulu", selected: W.order !== "groom-first" }),
    el("option", { value: "groom-first", textContent: "Mempelai pria dulu", selected: W.order === "groom-first" }));

  form.append(
    el("section", { className: "ed-section" }, el("h3", { textContent: "Mempelai" }),
      el("div", { className: "two" }, personBox("Mempelai wanita", "bride", W.bride), personBox("Mempelai pria", "groom", W.groom)),
      field("Urutan nama di sampul", orderSel)),
    el("section", { className: "ed-section" }, el("h3", { textContent: "Pembuka" }),
      field("Salam pembuka", text("greeting", W.opening?.greeting, 120)),
      field("Kalimat pembuka", area("opening", W.opening?.text, 4, 800))),
    events.box,
    el("section", { className: "ed-section" }, el("h3", { textContent: "Waktu & RSVP" }),
      el("div", { className: "ed-grid" },
        field("Zona waktu semua acara", zoneSel),
        field("Maksimal orang per RSVP", el("input", { type: "number", name: "maxPax", min: 1, max: 10, value: W.maxPax || 4 })))),
    media.box,
    gifts.box,
    el("section", { className: "ed-section" },
      field("Alamat kirim kado (opsional)", text("giftAddress", W.giftAddress, 200))),
    el("section", { className: "ed-section" }, el("h3", { textContent: "Penutup" }),
      field("Kalimat penutup", area("closing", W.closing, 3, 500)),
      field("Salam penutup", text("closingGreeting", W.closingGreeting, 120))),
    el("section", { className: "ed-section" }, el("h3", { textContent: "Pesan WhatsApp" }),
      field("Template pesan", area("waTemplate", W.waTemplate, 8, 1500), "{nama} diganti nama tamu, {link} diganti link undangan personal."))
  );

  const val = (root, name) => (root.querySelector(`[name="${name}"]`)?.value || "").trim();
  const person = key => {
    const box = form.querySelector(`[data-key="${key}"]`);
    return { nick: val(box, "nick"), full: val(box, "full"), parents: val(box, "parents"), instagram: val(box, "instagram").replace(/^@/, "") };
  };

  return function read() {
    const z = zoneSel.value;
    const bride = person("bride"), groom = person("groom");
    if (!bride.nick || !groom.nick) throw new Error("Isi nama panggilan kedua mempelai.");
    const evs = [...events.list.children].map(r => {
      const d = val(r, "date"), s = val(r, "start"), e = val(r, "end");
      if (!val(r, "name") || !d || !s) throw new Error("Setiap acara perlu nama, tanggal, dan jam mulai.");
      return { name: val(r, "name"), start: joinIso(d, s, z), end: joinIso(d, e || s, z), venue: val(r, "venue"), address: val(r, "address"), maps: val(r, "maps") };
    });
    if (!evs.length) throw new Error("Tambahkan minimal satu acara.");
    const pax = Math.min(10, Math.max(1, parseInt(val(form, "maxPax"), 10) || 4));
    const md = media.read();
    const out = {
      bride, groom,
      order: orderSel.value,
      opening: { greeting: val(form, "greeting"), text: val(form, "opening") },
      events: evs,
      timezoneLabel: zoneLabel(z),
      maxPax: pax,
      gifts: [...gifts.list.children].map(r => ({ bank: val(r, "bank"), number: val(r, "number"), holder: val(r, "holder") })).filter(g => g.bank && g.number),
      giftAddress: val(form, "giftAddress"),
      closing: val(form, "closing"),
      closingGreeting: val(form, "closingGreeting"),
      waTemplate: val(form, "waTemplate"),
      gallery: md.gallery
    };
    if (md.music) out.music = md.music;
    if (md.video) out.video = md.video;
    return out;
  };
}

/** Isi awal undangan baru dari contoh di config.js. */
export function starterData(sample, { brideNick, groomNick, date, time, zone }) {
  const start = joinIso(date, time, zone);
  const [h, m] = time.split(":").map(Number);
  const endTime = `${String(Math.min(23, h + 2)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return {
    bride: { nick: brideNick, full: brideNick, parents: "", instagram: "" },
    groom: { nick: groomNick, full: groomNick, parents: "", instagram: "" },
    order: "bride-first",
    opening: { ...sample.opening },
    events: [{ name: "Akad Nikah", start, end: joinIso(date, endTime, zone), venue: "", address: "", maps: "" }],
    timezoneLabel: zoneLabel(zone),
    maxPax: sample.maxPax || 4,
    gifts: [],
    giftAddress: "",
    closing: sample.closing,
    closingGreeting: sample.closingGreeting,
    waTemplate: sample.waTemplate
  };
}
