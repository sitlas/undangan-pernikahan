// Editor isi undangan (ADR-009 K1): membaca dan menghasilkan objek `wedding`
// dengan bentuk yang sama seperti contoh di config.js.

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

/**
 * Bangun formulir di `form` dari objek wedding `W`.
 * Mengembalikan fungsi `read()` yang menghasilkan objek wedding baru, atau melempar Error berisi pesan.
 */
export function buildEditor(form, W) {
  form.replaceChildren();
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
    return {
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
      waTemplate: val(form, "waTemplate")
    };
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
