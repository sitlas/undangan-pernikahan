// Template tema undangan (ADR-008). Menambah template = tambah entri di sini
// + daftar `template` di firestore.rules + uji, dalam satu commit.

export const DEFAULT_THEME = "ronce-melati";

export const THEMES = {
  "ronce-melati": {
    id: "ronce-melati",
    name: "Ronce Melati",
    desc: "Hijau pandan, putih melati, aksen kunyit. Untaian melati Jawa.",
    tokens: {
      bg: "#FAFBF6", soft: "#E8EEE5", primary: "#2E5B45", primaryDark: "#1D3A2C",
      coverHi: "#2A5340", ink: "#15241C", muted: "#56665C", accent: "#C8921A",
      accentInk: "#15241C", line: "#D3DCCF", onCover: "#FAFBF6", onCoverMuted: "#CFDCD2"
    },
    fonts: { display: "Italiana", body: "Manrope", query: "family=Italiana&family=Manrope:wght@400;500;600;700", displayFallback: "serif" },
    ornament: { shape: "melati", thread: "#9FBBA9", bud: "#F7F9F1", budStroke: "#CFDCD0", center: "#C8921A" }
  },
  "sakura-biru": {
    id: "sakura-biru",
    name: "Sakura Biru",
    desc: "Biru tua, putih bersih, kelopak sakura merah muda.",
    tokens: {
      bg: "#FFFFFF", soft: "#EEF3FF", primary: "#2F5BEA", primaryDark: "#13235B",
      coverHi: "#1E3A8A", ink: "#0F1A3D", muted: "#4A5785", accent: "#F25C9A",
      accentInk: "#3B0F27", line: "#D6E0FA", onCover: "#FFFFFF", onCoverMuted: "#C9D6FF"
    },
    fonts: { display: "Bodoni Moda", body: "Plus Jakarta Sans", query: "family=Bodoni+Moda:ital,wght@0,400;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700", displayFallback: "serif" },
    ornament: { shape: "sakura", thread: "#9DB4F5", bud: "#FFD3E5", budStroke: "#F7A8C9", center: "#F25C9A" }
  },
  "malam-emas": {
    id: "malam-emas",
    name: "Malam Emas",
    desc: "Merah marun pekat, emas, untaian mutiara.",
    tokens: {
      bg: "#F7F5F2", soft: "#EFE6E2", primary: "#6B1E3A", primaryDark: "#2A0E18",
      coverHi: "#4A1426", ink: "#23121A", muted: "#6A5560", accent: "#D4A946",
      accentInk: "#23121A", line: "#E4D9D1", onCover: "#FBF3E6", onCoverMuted: "#E6CFC0"
    },
    fonts: { display: "Cinzel", body: "Lora", query: "family=Cinzel:wght@400;600&family=Lora:wght@400;500;600;700", displayFallback: "serif" },
    ornament: { shape: "mutiara", thread: "#D4A946", bud: "#FBF3E6", budStroke: "#D4A946", center: "#D4A946" }
  }
};

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Gabungkan dokumen settings/theme dengan template-nya. Dokumen rusak → bawaan. */
export function resolveTheme(doc) {
  const t = THEMES[doc && doc.template] || THEMES[DEFAULT_THEME];
  const c = (doc && doc.colors) || {};
  const tokens = { ...t.tokens };
  if (HEX.test(c.utama || "")) tokens.primary = c.utama;
  if (HEX.test(c.aksen || "")) tokens.accent = c.aksen;
  if (HEX.test(c.latar || "")) tokens.bg = c.latar;
  return { id: t.id, name: t.name, tokens, fonts: t.fonts, ornament: t.ornament };
}

const kebab = s => s.replace(/[A-Z]/g, m => "-" + m.toLowerCase());
const loaded = new Set();
export function loadFonts(fonts) {
  if (loaded.has(fonts.query)) return;
  loaded.add(fonts.query);
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = `https://fonts.googleapis.com/css2?${fonts.query}&display=swap`;
  document.head.append(l);
}

/** Pasang token tema sebagai variabel CSS pada `el` (default: <html>). */
export function applyTheme(resolved, el = document.documentElement) {
  for (const [k, v] of Object.entries(resolved.tokens)) el.style.setProperty(`--${kebab(k)}`, v);
  el.style.setProperty("--f-display", `"${resolved.fonts.display}", ${resolved.fonts.displayFallback}`);
  el.style.setProperty("--f-body", `"${resolved.fonts.body}", system-ui, sans-serif`);
  loadFonts(resolved.fonts);
  if (el === document.documentElement) {
    el.dataset.theme = resolved.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = resolved.tokens.primaryDark;
  }
}
