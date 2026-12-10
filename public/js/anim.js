// Pilihan animasi undangan (ADR-011). Disimpan di invitations/{slug}.theme.anim.
// Daftar nilai harus sama dengan validAnim() di firestore.rules (dijaga tests/themes.test.mjs).
// Animasi buatan superadmin (ADR-012) tinggal di animations/{k-...} dan dipilih dengan id-nya.

export const ANIM = {
  pembuka: {
    label: "Animasi pembuka sampul",
    hint: "Saat tamu menekan Buka undangan.",
    def: "fade",
    options: { fade: "Memudar lembut", amplop: "Amplop terbuka", tirai: "Tirai tersingkap", tanpa: "Tanpa animasi" }
  },
  jatuh: {
    label: "Efek jatuh di latar",
    hint: "Hiasan yang jatuh pelan di belakang isi undangan.",
    def: "tanpa",
    options: { tanpa: "Tidak ada", kelopak: "Kelopak bunga", salju: "Salju", kilau: "Kilau" }
  },
  gulir: {
    label: "Animasi saat menggulir",
    hint: "Cara tiap bagian muncul ketika tamu menggulir.",
    def: "naik",
    options: { naik: "Geser naik", fade: "Memudar", zoom: "Membesar pelan", tanpa: "Langsung tampil" }
  }
};
export const ORNAMEN_DEF = true; // ornamen sampul bergoyang

/* ---------- Animasi buatan superadmin (ADR-012) ---------- */
// Rentang & pilihan parameter. Harus sama dengan validJatuh/validPembuka/validGulir di firestore.rules.
export const KUSTOM = {
  jatuh: {
    label: "Efek jatuh",
    enums: {
      bentuk: { kelopak: "Kelopak", hati: "Hati", bintang: "Bintang", bulat: "Bulat", daun: "Daun", kilau: "Kilau" }
    },
    ranges: { jumlah: [6, 40, "Jumlah", ""], ukuran: [6, 28, "Ukuran", " px"], kecepatan: [5, 25, "Lama jatuh", " detik"] },
    bools: { kilau: "Berkelip", putar: "Berputar saat jatuh" },
    warna: true,
    def: { bentuk: "hati", warna: "aksen", jumlah: 18, ukuran: 14, kecepatan: 12, kilau: false, putar: true }
  },
  pembuka: {
    label: "Pembuka sampul",
    enums: {
      gaya: { geser: "Geser keluar", memudar: "Memudar", membesar: "Membesar lalu hilang", mengecil: "Mengecil lalu hilang", putar: "Berputar lalu hilang" },
      arah: { atas: "Ke atas", bawah: "Ke bawah", kiri: "Ke kiri", kanan: "Ke kanan" }
    },
    ranges: { durasi: [300, 2500, "Durasi", " ms"] },
    bools: {},
    def: { gaya: "geser", arah: "atas", durasi: 1000 }
  },
  gulir: {
    label: "Animasi gulir",
    enums: {
      arah: { bawah: "Naik dari bawah", atas: "Turun dari atas", kiri: "Masuk dari kiri", kanan: "Masuk dari kanan", tetap: "Di tempat" }
    },
    ranges: { jarak: [0, 80, "Jarak", " px"], skala: [80, 110, "Skala awal", "%"], durasi: [200, 1500, "Durasi", " ms"] },
    bools: {},
    def: { arah: "kiri", jarak: 40, skala: 100, durasi: 800 }
  }
};
export const WARNA_KATA = { aksen: "Warna aksen tema", utama: "Warna utama tema" };
export const isKustomId = id => typeof id === "string" && /^k-[a-z0-9-]{2,30}$/.test(id);

// Parameter dari dokumen/formulir → nilai yang pasti valid (dipakai juga sebelum menyimpan).
export function cleanParams(kind, p = {}) {
  const spec = KUSTOM[kind];
  const out = {};
  for (const [k, opts] of Object.entries(spec.enums)) out[k] = p[k] in opts ? p[k] : spec.def[k];
  for (const [k, [min, max]] of Object.entries(spec.ranges)) {
    const n = Math.round(Number(p[k]));
    out[k] = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : spec.def[k];
  }
  for (const k of Object.keys(spec.bools)) out[k] = typeof p[k] === "boolean" ? p[k] : spec.def[k];
  if (spec.warna) out.warna = p.warna in WARNA_KATA || /^#[0-9A-Fa-f]{6}$/.test(p.warna || "") ? p.warna : spec.def.warna;
  return out;
}

// Isi dokumen → pilihan lengkap (nilai tak dikenal jatuh ke bawaan).
// `custom` = { id: dokumen animasi }; tanpa `custom`, id k-... diterima apa adanya (cek bentuk saja).
export function resolveAnim(a, custom = null) {
  const out = {};
  for (const [k, spec] of Object.entries(ANIM)) {
    const v = a?.[k];
    const ok = v in spec.options || (isKustomId(v) && (!custom || custom[v]?.kind === k));
    out[k] = ok ? v : spec.def;
  }
  out.ornamen = typeof a?.ornamen === "boolean" ? a.ornamen : ORNAMEN_DEF;
  return out;
}

// Pilihan lengkap → yang disimpan (hanya yang berbeda dari bawaan). null bila semua bawaan.
export function compactAnim(r) {
  const out = {};
  for (const [k, spec] of Object.entries(ANIM)) if (r[k] !== spec.def) out[k] = r[k];
  if (r.ornamen !== ORNAMEN_DEF) out.ornamen = r.ornamen;
  return Object.keys(out).length ? out : null;
}

// Untuk tautan pratinjau: ?animasi=amplop.kelopak.zoom.0
export const encodeAnim = r => [r.pembuka, r.jatuh, r.gulir, r.ornamen ? 1 : 0].join(".");
export function decodeAnim(s) {
  const [pembuka, jatuh, gulir, orn] = String(s || "").split(".");
  return resolveAnim({ pembuka, jatuh, gulir, ornamen: orn === undefined ? undefined : orn === "1" });
}

const FALL_COUNT = { kelopak: 16, salju: 26, kilau: 18 };

// CSS untuk pembuka & gulir buatan superadmin. Hanya dari parameter yang sudah dibersihkan
// (angka dibatasi, pilihan dari daftar), jadi aman disisipkan sebagai teks <style>.
function kustomCss(r, custom) {
  const css = [];
  const pb = isKustomId(r.pembuka) && custom?.[r.pembuka];
  if (pb) {
    const p = cleanParams("pembuka", pb.params);
    const geser = { atas: "translateY(-100%)", bawah: "translateY(100%)", kiri: "translateX(-100%)", kanan: "translateX(100%)" }[p.arah];
    const tr = { geser, memudar: "none", membesar: "scale(1.25)", mengecil: "scale(.8)",
      putar: `rotate(${p.arah === "kiri" || p.arah === "atas" ? -12 : 12}deg) scale(.85)` }[p.gaya];
    const d = p.durasi;
    css.push(`[data-anim-pembuka="kustom"] .cover{transition:transform ${d}ms cubic-bezier(.6,0,.3,1),opacity ${d}ms ease,visibility 0s linear ${d}ms}`,
      `[data-anim-pembuka="kustom"] .cover.opened{transform:${tr};opacity:${p.gaya === "geser" ? 1 : 0}}`);
  }
  const gl = isKustomId(r.gulir) && custom?.[r.gulir];
  if (gl) {
    const p = cleanParams("gulir", gl.params);
    const j = p.jarak;
    const off = { bawah: `translateY(${j}px)`, atas: `translateY(${-j}px)`, kiri: `translateX(${-j}px)`, kanan: `translateX(${j}px)`, tetap: "translate(0)" }[p.arah];
    css.push(`[data-anim-gulir="kustom"] .reveal{opacity:0;transform:${off} scale(${p.skala / 100});transition:opacity ${p.durasi}ms ease,transform ${p.durasi}ms ease}`,
      `[data-anim-gulir="kustom"] .reveal.in{opacity:1;transform:none}`);
  }
  // Perangkat yang meminta gerak minimal tidak mendapat animasi kustom (ADR-011 K5).
  return css.length ? `@media (prefers-reduced-motion: no-preference){${css.join("")}}` : "";
}

function fallLayer(doc, kind, n, opts = {}) {
  const layer = doc.createElement("div");
  layer.id = "jatuh";
  layer.className = "jatuh";
  layer.dataset.kind = kind;
  layer.setAttribute("aria-hidden", "true");
  const base = opts.kecepatan || 9;
  for (let i = 0; i < n; i++) {
    const s = doc.createElement("span");
    // Sebaran semu-acak tetap (bukan Math.random) supaya tampilan sama di setiap muat.
    const f = (i * 37 % 100) / 100, g = (i * 53 % 100) / 100;
    s.style.setProperty("--x", `${(f * 100).toFixed(1)}%`);
    s.style.setProperty("--d", `${(base * (1 + g)).toFixed(1)}s`);
    s.style.setProperty("--w", `${(-g * base * 2).toFixed(1)}s`);
    s.style.setProperty("--s", (0.6 + f * 0.7).toFixed(2));
    s.style.setProperty("--sway", `${Math.round((g - .5) * 120)}px`);
    layer.append(s);
  }
  return layer;
}

// Pasang pilihan di halaman undangan: atribut data-* di <html>, CSS kustom, dan lapisan efek jatuh.
export function applyAnim(r, custom = null, root = document.documentElement) {
  const doc = root.ownerDocument || document;
  const kus = k => isKustomId(r[k]) && custom?.[r[k]]?.kind === k;
  root.dataset.animPembuka = kus("pembuka") ? "kustom" : r.pembuka;
  root.dataset.animGulir = kus("gulir") ? "kustom" : r.gulir;
  root.dataset.animOrnamen = r.ornamen ? "gerak" : "diam";
  root.dataset.animJatuh = kus("jatuh") ? "kustom" : r.jatuh;

  let style = doc.getElementById("anim-kustom");
  const css = kustomCss(r, custom);
  if (css && !style) { style = doc.createElement("style"); style.id = "anim-kustom"; doc.head.append(style); }
  if (style) style.textContent = css;

  let layer = doc.getElementById("jatuh");
  const key = kus("jatuh") ? `${r.jatuh}:${JSON.stringify(custom[r.jatuh].params)}` : r.jatuh;
  if (r.jatuh === "tanpa" || (isKustomId(r.jatuh) && !kus("jatuh"))) { layer?.remove(); return; }
  if (layer && layer.dataset.key === key) return;
  layer?.remove();
  if (kus("jatuh")) {
    const p = cleanParams("jatuh", custom[r.jatuh].params);
    layer = fallLayer(doc, "kustom", p.jumlah, p);
    layer.dataset.bentuk = p.bentuk;
    if (p.kilau) layer.dataset.kilau = "1";
    // Warna & ukuran lewat variabel CSS (warna sudah divalidasi: kata kunci atau #RRGGBB).
    layer.style.setProperty("--jc", p.warna === "aksen" ? "var(--accent)" : p.warna === "utama" ? "var(--primary)" : p.warna);
    layer.style.setProperty("--jw", `${p.ukuran}px`);
    layer.style.setProperty("--rot", p.putar ? "540deg" : "0deg");
  } else {
    layer = fallLayer(doc, r.jatuh, FALL_COUNT[r.jatuh]);
  }
  layer.dataset.key = key;
  doc.body.append(layer);
}
