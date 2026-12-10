// Pilihan animasi undangan (ADR-011). Disimpan di invitations/{slug}.theme.anim.
// Daftar nilai harus sama dengan validAnim() di firestore.rules (dijaga tests/themes.test.mjs).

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

// Isi dokumen → pilihan lengkap (nilai tak dikenal jatuh ke bawaan).
export function resolveAnim(a) {
  const out = {};
  for (const [k, spec] of Object.entries(ANIM)) out[k] = a && a[k] in spec.options ? a[k] : spec.def;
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

// Pasang pilihan di halaman undangan: atribut data-* di <html> + lapisan efek jatuh.
export function applyAnim(r, root = document.documentElement) {
  root.dataset.animPembuka = r.pembuka;
  root.dataset.animGulir = r.gulir;
  root.dataset.animOrnamen = r.ornamen ? "gerak" : "diam";
  root.dataset.animJatuh = r.jatuh;
  const doc = root.ownerDocument || document;
  let layer = doc.getElementById("jatuh");
  if (r.jatuh === "tanpa") { layer?.remove(); return; }
  if (layer && layer.dataset.kind === r.jatuh) return;
  layer?.remove();
  layer = doc.createElement("div");
  layer.id = "jatuh";
  layer.className = "jatuh";
  layer.dataset.kind = r.jatuh;
  layer.setAttribute("aria-hidden", "true");
  const n = FALL_COUNT[r.jatuh];
  for (let i = 0; i < n; i++) {
    const s = doc.createElement("span");
    // Sebaran semu-acak tetap (bukan Math.random) supaya tampilan sama di setiap muat.
    const f = (i * 37 % 100) / 100, g = (i * 53 % 100) / 100;
    s.style.setProperty("--x", `${(f * 100).toFixed(1)}%`);
    s.style.setProperty("--d", `${(9 + g * 9).toFixed(1)}s`);
    s.style.setProperty("--w", `${(-g * 18).toFixed(1)}s`);
    s.style.setProperty("--s", (0.6 + f * 0.7).toFixed(2));
    s.style.setProperty("--sway", `${Math.round((g - .5) * 120)}px`);
    layer.append(s);
  }
  doc.body.append(layer);
}
