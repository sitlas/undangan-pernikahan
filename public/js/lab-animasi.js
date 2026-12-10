// Lab animasi (ADR-012 K5): superadmin merancang efek jatuh, pembuka sampul, dan animasi gulir,
// mensimulasikannya di undangan contoh, lalu menyimpan ke animations/{k-…} sebagai draf atau terbit.
import { db, auth } from "./firebase.js";
import { KUSTOM, WARNA_KATA, cleanParams, isKustomId } from "./anim.js";
import {
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const $ = (s, root = document) => root.querySelector(s);
const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children.filter(c => c != null));
  return n;
};
const setStatus = (node, msg, kind = "") => { node.textContent = msg; node.className = `status ${kind}`; };
const PREVIEW_ID = "k-rancangan";

let toast = () => {};
let list = [];                 // dokumen animations (semua status, hanya superadmin)
let draft = null;              // { id, kind, name, status, params, isNew }
let idTouched = false;
let device = "hp";
let ready = false;

const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
const fresh = (kind = "jatuh") => ({ id: "", kind, name: "", status: "draft", params: { ...KUSTOM[kind].def }, isNew: true });

/* ---------- Simulasi ---------- */
function post(replay = false) {
  const win = $("#anim-frame")?.contentWindow;
  if (!win || !draft) return;
  const custom = { [PREVIEW_ID]: { kind: draft.kind, params: cleanParams(draft.kind, draft.params) } };
  win.postMessage({ type: "anim-lab", anim: { [draft.kind]: PREVIEW_ID }, custom, replay }, location.origin);
}

function fitFrame() {
  const box = $("#anim-screen");
  const frame = $("#anim-frame");
  if (!box || !frame) return;
  const [w, h] = device === "hp" ? [390, 780] : [1280, 800];
  const maxH = Math.max(420, Math.min(760, innerHeight - 150));
  const k = Math.min(1, box.clientWidth / w, maxH / h);
  Object.assign(frame.style, { width: `${w}px`, height: `${h}px`, transform: `scale(${k})` });
  box.style.height = `${h * k}px`;
}

/* ---------- Pustaka ---------- */
function renderList() {
  const ul = $("#anim-list");
  if (!list.length) {
    ul.replaceChildren(el("li", { className: "anim-empty", textContent: "Belum ada animasi buatan. Klik Animasi baru untuk mulai." }));
    return;
  }
  ul.replaceChildren(...list.map(a => {
    const edit = el("button", { type: "button", className: "link-btn", textContent: "Ubah" });
    edit.addEventListener("click", () => { draft = { ...a, params: cleanParams(a.kind, a.params), isNew: false }; renderForm(); post(true); });
    const li = el("li", { className: draft && !draft.isNew && draft.id === a.id ? "on" : "" },
      el("span", { className: "anim-name" }, el("b", { textContent: a.name }), el("small", { textContent: `${KUSTOM[a.kind]?.label || a.kind} · ${a.id}` })),
      el("span", { className: `pill ${a.status === "terbit" ? "hadir" : "belum"}`, textContent: a.status === "terbit" ? "Terbit" : "Draf" }),
      edit);
    return li;
  }));
}

/* ---------- Formulir ---------- */
function field(label, control, hint) {
  return el("div", { className: "field" }, el("label", { htmlFor: control.id, textContent: label }), control,
    hint ? el("span", { className: "hint", textContent: hint }) : null);
}

function renderForm() {
  const f = $("#anim-form");
  const spec = KUSTOM[draft.kind];
  const changed = (rerender = false) => { if (rerender) renderForm(); else renderMeta(); post(); };

  const kind = el("select", { id: "af-kind", disabled: !draft.isNew },
    ...Object.entries(KUSTOM).map(([k, s]) => el("option", { value: k, textContent: s.label, selected: k === draft.kind })));
  kind.addEventListener("change", () => {
    draft = { ...draft, kind: kind.value, params: { ...KUSTOM[kind.value].def } };
    renderForm(); post(true);
  });

  const name = el("input", { id: "af-name", type: "text", maxLength: 40, value: draft.name, placeholder: "mis. Hati merah muda" });
  name.addEventListener("input", () => {
    draft.name = name.value;
    if (draft.isNew && !idTouched) { draft.id = name.value.trim() ? `k-${slug(name.value)}` : ""; $("#af-id").value = draft.id; }
    renderMeta();
  });
  const id = el("input", { id: "af-id", type: "text", maxLength: 32, value: draft.id, disabled: !draft.isNew, spellcheck: false });
  id.addEventListener("input", () => {
    idTouched = true;
    let v = id.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (v && !v.startsWith("k-")) v = `k-${v.replace(/^k?-?/, "")}`;
    id.value = draft.id = v;
    renderMeta();
  });

  const params = [];
  for (const [k, opts] of Object.entries(spec.enums)) {
    const s = el("select", { id: `af-${k}` }, ...Object.entries(opts).map(([v, l]) => el("option", { value: v, textContent: l, selected: draft.params[k] === v })));
    s.addEventListener("change", () => { draft.params[k] = s.value; changed(); });
    params.push(field(k[0].toUpperCase() + k.slice(1), s));
  }
  if (spec.warna) {
    const mode = draft.params.warna in WARNA_KATA ? draft.params.warna : "khusus";
    const s = el("select", { id: "af-warna" },
      ...Object.entries({ ...WARNA_KATA, khusus: "Warna khusus" }).map(([v, l]) => el("option", { value: v, textContent: l, selected: v === mode })));
    const c = el("input", { type: "color", id: "af-warna-hex", value: mode === "khusus" ? draft.params.warna.toLowerCase() : "#d04a6a", hidden: mode !== "khusus" });
    c.setAttribute("aria-label", "Pilih warna khusus");
    s.addEventListener("change", () => { draft.params.warna = s.value === "khusus" ? c.value.toUpperCase() : s.value; c.hidden = s.value !== "khusus"; changed(); });
    c.addEventListener("input", () => { draft.params.warna = c.value.toUpperCase(); changed(); });
    params.push(field("Warna", el("div", { className: "lab-row", id: "af-warna-row" }, s, c), "Warna tema ikut berubah bila pasangan mengganti tema."));
    params[params.length - 1].querySelector("label").htmlFor = "af-warna";
  }
  for (const [k, [min, max, label, unit]] of Object.entries(spec.ranges)) {
    const out = el("output", { textContent: `${draft.params[k]}${unit}` });
    const r = el("input", { type: "range", id: `af-${k}`, min, max, step: max - min > 500 ? 50 : 1, value: draft.params[k] });
    r.addEventListener("input", () => { draft.params[k] = Number(r.value); out.textContent = `${r.value}${unit}`; changed(); });
    params.push(el("div", { className: "field" }, el("label", { htmlFor: r.id }, `${label} `, out), r));
  }
  for (const [k, label] of Object.entries(spec.bools)) {
    const b = el("input", { type: "checkbox", id: `af-${k}`, checked: !!draft.params[k] });
    b.addEventListener("change", () => { draft.params[k] = b.checked; changed(); });
    params.push(el("label", { className: "anim-bool", htmlFor: b.id }, b, ` ${label}`));
  }

  const saveDraft = el("button", { type: "button", className: "btn btn-ghost", id: "af-save", textContent: "Simpan draf" });
  const publish = el("button", { type: "button", className: "btn", id: "af-publish", textContent: draft.isNew || draft.status !== "terbit" ? "Simpan & terbitkan" : "Simpan perubahan" });
  saveDraft.addEventListener("click", () => save("draft"));
  publish.addEventListener("click", () => save("terbit"));
  const extra = [];
  if (!draft.isNew && draft.status === "terbit") {
    const pull = el("button", { type: "button", className: "link-btn", id: "af-pull", textContent: "Tarik ke draf" });
    pull.addEventListener("click", () => save("draft"));
    extra.push(pull);
  }
  if (!draft.isNew) {
    const del = el("button", { type: "button", className: "link-btn danger", id: "af-delete", textContent: "Hapus" });
    del.addEventListener("click", remove);
    extra.push(del);
  }

  f.replaceChildren(
    el("h2", { textContent: draft.isNew ? "Animasi baru" : `Ubah: ${draft.name}` }),
    el("fieldset", {}, el("legend", { textContent: "Identitas" }),
      field("Jenis", kind, draft.isNew ? null : "Jenis tidak bisa diganti setelah disimpan."),
      field("Nama untuk pasangan", name),
      field("ID", id, "Diawali k-, huruf kecil, angka, tanda -. Tidak bisa diganti setelah disimpan.")),
    el("fieldset", {}, el("legend", { textContent: "Gerak" }), ...params),
    el("ul", { className: "lab-errors", id: "af-errors", hidden: true }),
    el("div", { className: "anim-actions" }, saveDraft, publish, ...extra),
    el("p", { className: "status", id: "af-status", role: "status" }));
  renderMeta();
  renderList();
}

function problems() {
  const out = [];
  if (!draft.name.trim()) out.push("Isi nama yang akan dilihat pasangan.");
  if (!isKustomId(draft.id)) out.push("ID harus diawali k- lalu 2–30 huruf kecil, angka, atau tanda -.");
  else if (draft.isNew && list.some(a => a.id === draft.id)) out.push(`ID ${draft.id} sudah dipakai animasi lain.`);
  return out;
}

function renderMeta() {
  const errs = problems();
  const ul = $("#af-errors");
  if (!ul) return;
  ul.replaceChildren(...errs.map(m => el("li", { textContent: m })));
  ul.hidden = !errs.length;
  $("#af-save").disabled = $("#af-publish").disabled = !!errs.length;
}

async function save(status) {
  if (problems().length) return renderMeta();
  const st = $("#af-status");
  const email = auth.currentUser?.email || "";
  const data = {
    kind: draft.kind, name: draft.name.trim(), status,
    params: cleanParams(draft.kind, draft.params),
    updatedBy: email, updatedAt: serverTimestamp()
  };
  setStatus(st, "Menyimpan…");
  try {
    const ref = doc(db, "animations", draft.id);
    if (draft.isNew) await setDoc(ref, { ...data, createdBy: email, createdAt: serverTimestamp() });
    else await updateDoc(ref, data);
    draft = { ...draft, ...data, isNew: false };
    idTouched = false;
    renderForm();
    setStatus($("#af-status"), status === "terbit"
      ? "Terbit. Pasangan bisa memilihnya di tab Tema (bagian Dari pengelola)."
      : "Tersimpan sebagai draf. Belum terlihat oleh pasangan.", "ok");
    toast(status === "terbit" ? "Animasi diterbitkan" : "Draf disimpan");
  } catch (err) {
    console.error(err);
    setStatus(st, `Belum tersimpan (${err.code || err.message}).`, "err");
  }
}

async function remove() {
  if (!confirm(`Hapus animasi "${draft.name}"? Undangan yang memakainya kembali ke animasi bawaan.`)) return;
  try {
    await deleteDoc(doc(db, "animations", draft.id));
    toast("Animasi dihapus");
    draft = fresh(draft.kind);
    renderForm(); post(true);
  } catch (err) {
    setStatus($("#af-status"), `Tidak bisa menghapus (${err.code || err.message}).`, "err");
  }
}

function segmented(id, options, get, set) {
  const g = $(id);
  g.replaceChildren(...options.map(([v, label]) => {
    const b = el("button", { type: "button", textContent: label });
    b.setAttribute("aria-pressed", get() === v);
    b.addEventListener("click", () => { set(v); segmented(id, options, get, set); });
    return b;
  }));
}

export function initAnimLab(deps) {
  ({ toast } = deps);
  if (ready) return;
  ready = true;
  draft = fresh();
  renderForm();

  onSnapshot(collection(db, "animations"), snap => {
    list = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.name.localeCompare(b.name, "id"));
    renderList();
    renderMeta();
  }, err => {
    console.error(err);
    $("#anim-list").replaceChildren(el("li", { className: "anim-empty", textContent: `Pustaka belum bisa dimuat (${err.code || err.message}).` }));
  });

  $("#anim-new").addEventListener("click", () => { draft = fresh(draft.kind); idTouched = false; renderForm(); post(true); $("#af-name").focus(); });
  $("#anim-replay").addEventListener("click", () => post(true));
  segmented("#anim-device", [["hp", "HP"], ["laptop", "Laptop"]], () => device, v => { device = v; fitFrame(); });

  const frame = el("iframe", { id: "anim-frame", title: "Simulasi undangan dengan animasi yang sedang dirancang",
    src: `/u/contoh?lab=1&to=${encodeURIComponent("Bapak/Ibu Tamu")}` });
  frame.addEventListener("load", () => post(true));
  $("#anim-screen").replaceChildren(frame);
  new ResizeObserver(fitFrame).observe($("#anim-screen"));
  addEventListener("resize", fitFrame);
  fitFrame();
}
