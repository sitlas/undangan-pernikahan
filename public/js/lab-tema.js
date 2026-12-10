// Lab tema (ADR-008 K7): superadmin merancang tema baru dan melihatnya langsung di undangan asli
// (iframe ?lab=1). Tidak ada yang ditulis ke Firestore; hasilnya kode untuk ditambahkan ke repo.
import {
  THEMES, DEFAULT_THEME, TOKEN_INFO, ORNAMENT_INFO, ORNAMENT_SHAPES, FONTS,
  validateTheme, checkContrast, fixContrast, deriveTheme, themeToCode, rulesLine, encodeLab
} from "./themes.js";

const $ = (s, el = document) => el.querySelector(s);
const HEX = /^#[0-9a-fA-F]{6}$/;
const DRAFT_KEY = "lab-tema:draft";
const clone = o => JSON.parse(JSON.stringify(o));
const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 31);

// Kunci ber-tanda "-" (aria-*, data-*) dan "role" dipasang sebagai atribut, sisanya sebagai properti.
const el = (tag, props = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.includes("-") || k === "role") n.setAttribute(k, v);
    else if (k === "style") n.style.cssText = v;
    else n[k] = v;
  }
  n.append(...children.filter(c => c != null));
  return n;
};
let toast;
let draft, idTouched = false;
let view = "sampul", device = "hp";
let postTimer;

function startFrom(id) {
  const t = clone(THEMES[id] || THEMES[DEFAULT_THEME]);
  t.id = `${t.id}-baru`;
  t.name = `${t.name} Baru`;
  idTouched = false;
  return t;
}

function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (d && !validateTheme(d).some(e => e.startsWith("tokens") || e.startsWith("ornament.") || e.startsWith("fonts"))) return d;
  } catch { /* draf rusak atau penyimpanan diblokir */ }
  return null;
}
function saveDraft() {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* abaikan */ }
}

/* ---------- Kontrol ---------- */
function colorInput(get, set, label, id) {
  const pick = el("input", { type: "color", id, value: get().toLowerCase() });
  const text = el("input", { type: "text", value: get(), maxLength: 7, spellcheck: false, className: "hex", "aria-label": `${label}, kode HEX` });
  pick.addEventListener("input", () => { set(pick.value.toUpperCase()); text.value = pick.value.toUpperCase(); changed(); });
  text.addEventListener("input", () => {
    const v = text.value.trim().toUpperCase();
    const ok = HEX.test(v);
    text.setAttribute("aria-invalid", !ok);
    if (ok) { set(v); pick.value = v.toLowerCase(); changed(); }
  });
  return el("div", { className: "lab-color" }, pick, el("label", { htmlFor: id, textContent: label }), text);
}

function select(id, options, value, onChange) {
  const s = el("select", { id });
  for (const [v, label] of options) s.append(el("option", { value: v, textContent: label, selected: v === value }));
  s.addEventListener("change", () => onChange(s.value));
  return s;
}

function field(label, control, hint) {
  return el("div", { className: "field" },
    el("label", { htmlFor: control.id, textContent: label }), control,
    hint ? el("small", { className: "hint", textContent: hint }) : null);
}

function renderControls() {
  const f = $("#lab-form");
  const name = el("input", { id: "lab-name", value: draft.name, maxLength: 40 });
  name.addEventListener("input", () => {
    draft.name = name.value;
    if (!idTouched) { draft.id = slug(name.value); $("#lab-id").value = draft.id; }
    changed();
  });
  const id = el("input", { id: "lab-id", value: draft.id, maxLength: 31, spellcheck: false });
  id.addEventListener("input", () => { idTouched = true; draft.id = id.value.trim(); changed(); });
  const desc = el("input", { id: "lab-desc", value: draft.desc, maxLength: 120 });
  desc.addEventListener("input", () => { draft.desc = desc.value; changed(); });

  const base = select("lab-base", Object.values(THEMES).map(t => [t.id, t.name]), DEFAULT_THEME, () => {});
  const load = el("button", { type: "button", className: "btn btn-ghost btn-sm", textContent: "Mulai dari template ini" });
  load.addEventListener("click", () => { draft = startFrom(base.value); renderControls(); changed(); });

  const T = draft.tokens;
  const derive = el("button", { type: "button", className: "btn btn-sm", textContent: "Turunkan warna lain otomatis" });
  derive.addEventListener("click", () => {
    const d = deriveTheme({ primary: T.primary, accent: T.accent, bg: T.bg });
    draft.tokens = d.tokens;
    draft.ornament = { shape: draft.ornament.shape, ...d.ornament };
    renderControls(); changed();
    toast("12 warna & ornamen diturunkan dari 3 warna dasar");
  });

  const allTokens = el("details", { className: "lab-more" }, el("summary", { textContent: "Semua warna (12 token)" }),
    el("div", { className: "lab-grid" }, ...Object.entries(TOKEN_INFO).map(([k, label]) =>
      colorInput(() => draft.tokens[k], v => { draft.tokens[k] = v; }, label, `lab-t-${k}`))));

  const shapes = el("div", { className: "lab-shapes", role: "radiogroup", "aria-label": "Bentuk ornamen" },
    ...Object.entries(ORNAMENT_SHAPES).map(([k, label]) => {
      const r = el("input", { type: "radio", name: "lab-shape", value: k, id: `lab-s-${k}`, checked: draft.ornament.shape === k });
      r.addEventListener("change", () => { draft.ornament.shape = k; changed(); });
      return el("label", { htmlFor: `lab-s-${k}`, className: "lab-shape" }, r, el("span", { textContent: label }));
    }));
  const ornColors = el("details", { className: "lab-more" }, el("summary", { textContent: "Warna ornamen" }),
    el("div", { className: "lab-grid" }, ...Object.entries(ORNAMENT_INFO).map(([k, label]) =>
      colorInput(() => draft.ornament[k], v => { draft.ornament[k] = v; }, label, `lab-o-${k}`))));

  f.replaceChildren(
    el("fieldset", {}, el("legend", { textContent: "1. Titik awal" }),
      el("div", { className: "lab-row" }, base, load)),
    el("fieldset", {}, el("legend", { textContent: "2. Nama tema" }),
      field("Nama", name),
      field("ID", id, "Dipakai di kode & URL. Huruf kecil, angka, tanda -."),
      field("Keterangan singkat", desc, "Tampil di kartu pilihan tema.")),
    el("fieldset", {}, el("legend", { textContent: "3. Warna" }),
      el("div", { className: "lab-grid" },
        colorInput(() => T.primary, v => { T.primary = v; }, "Warna utama", "lab-b-primary"),
        colorInput(() => T.accent, v => { T.accent = v; }, "Aksen", "lab-b-accent"),
        colorInput(() => T.bg, v => { T.bg = v; }, "Latar", "lab-b-bg")),
      el("p", { className: "hint", textContent: "Pilih 3 warna dasar, lalu turunkan sisanya. Setel satu per satu di bawah bila perlu." }),
      derive, allTokens),
    el("fieldset", {}, el("legend", { textContent: "4. Huruf" }),
      field("Judul & nama mempelai", select("lab-fd", Object.keys(FONTS.display).map(k => [k, k]), draft.fonts.display, v => { draft.fonts.display = v; changed(); })),
      field("Teks", select("lab-fb", Object.keys(FONTS.body).map(k => [k, k]), draft.fonts.body, v => { draft.fonts.body = v; changed(); }))),
    el("fieldset", {}, el("legend", { textContent: "5. Ornamen untaian" }), shapes, ornColors)
  );
}

/* ---------- Simulasi ---------- */
const frameUrl = () => `/u/contoh?lab=1&to=${encodeURIComponent("Bapak/Ibu Tamu")}#lab=${encodeLab(draft)}`;

function post() {
  const win = $("#lab-frame")?.contentWindow;
  if (win) win.postMessage({ type: "tema-lab", theme: draft, view }, location.origin);
}

function fitFrame() {
  const box = $("#lab-screen");
  const frame = $("#lab-frame");
  if (!box || !frame) return;
  const [w, h] = device === "hp" ? [390, 780] : [1280, 800];
  const maxH = Math.max(420, Math.min(760, innerHeight - 150));
  const k = Math.min(1, box.clientWidth / w, maxH / h);
  frame.style.width = `${w}px`;
  frame.style.height = `${h}px`;
  frame.style.transform = `scale(${k})`;
  box.style.height = `${h * k}px`;
}

function renderChecks() {
  const errors = validateTheme(draft);
  const taken = THEMES[draft.id];
  const checks = errors.some(e => e.startsWith("tokens")) ? [] : checkContrast(draft);
  const bad = checks.filter(c => !c.ok);

  $("#lab-contrast").replaceChildren(...checks.map(c => el("li", { className: c.ok ? "ok" : "bad" },
    el("span", { className: "sw", style: `background:${draft.tokens[c.bg]};color:${draft.tokens[c.fg]}`, textContent: "Aa" }),
    el("span", { textContent: c.label }),
    el("b", { textContent: `${c.ratio.toFixed(2)} : 1 ${c.ok ? "✓" : `✗ min ${c.min}`}` }))));
  $("#lab-fix").hidden = !bad.length;
  $("#lab-contrast-sum").textContent = !checks.length ? ""
    : bad.length ? `${bad.length} pasangan warna kurang terbaca.` : "Semua pasangan warna terbaca.";

  const msgs = [...errors];
  if (taken) msgs.push(`ID "${draft.id}" sudah dipakai template ${taken.name}: kodenya akan menggantikan template itu.`);
  $("#lab-errors").replaceChildren(...msgs.map(m => el("li", { textContent: m })));
  $("#lab-errors").hidden = !msgs.length;

  const ready = !errors.length;
  const ids = [...new Set([...Object.keys(THEMES), draft.id])];
  $("#lab-code-theme").textContent = ready ? themeToCode(draft) : "Lengkapi dulu isian yang ditandai di atas.";
  $("#lab-code-rules").textContent = ready ? rulesLine(ids) : "";
  $("#lab-code-test").textContent = "npm run test:tema";
  $("#lab-code").classList.toggle("not-ready", !ready);
  $("#lab-copy-theme").disabled = !ready;
  $("#lab-copy-rules").disabled = !ready;
  $("#lab-warn").hidden = !ready || !bad.length;
}

function changed() {
  saveDraft();
  renderChecks();
  $("#lab-open").href = frameUrl();
  clearTimeout(postTimer);
  postTimer = setTimeout(post, 60);
}

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${what} disalin`);
  } catch {
    toast("Tidak bisa menyalin otomatis. Pilih teksnya lalu salin manual.");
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

export function initLab(deps) {
  ({ toast } = deps);
  if (draft) return;              // sudah disiapkan
  draft = loadDraft() || startFrom(DEFAULT_THEME);
  idTouched = !!loadDraft();
  renderControls();

  segmented("#lab-view", [["sampul", "Sampul"], ["isi", "Isi"], ["rsvp", "RSVP"]], () => view, v => { view = v; post(); });
  segmented("#lab-device", [["hp", "HP"], ["laptop", "Laptop"]], () => device, v => { device = v; fitFrame(); });

  const frame = el("iframe", { id: "lab-frame", title: "Simulasi undangan dengan tema yang sedang dirancang", src: frameUrl() });
  frame.addEventListener("load", post);
  $("#lab-screen").replaceChildren(frame);
  new ResizeObserver(fitFrame).observe($("#lab-screen"));
  addEventListener("resize", fitFrame);
  fitFrame();

  $("#lab-fix").addEventListener("click", () => {
    draft.tokens = fixContrast(draft.tokens);
    renderControls(); changed();
    toast("Warna disesuaikan supaya terbaca");
  });
  $("#lab-reset").addEventListener("click", () => { draft = startFrom(DEFAULT_THEME); renderControls(); changed(); });
  $("#lab-copy-theme").addEventListener("click", () => copy($("#lab-code-theme").textContent, "Kode tema"));
  $("#lab-copy-rules").addEventListener("click", () => copy($("#lab-code-rules").textContent, "Baris aturan"));
  changed();
}
