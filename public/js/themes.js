// Template tema undangan (ADR-008). Cara menambah: docs/runbook/TAMBAH-TEMA.md.
// Paling mudah: rancang di dashboard > Lab tema, salin kodenya ke THEMES di bawah,
// tambahkan id-nya di validThemeMap() pada firestore.rules. tests/themes.test.mjs menjaga keduanya sinkron.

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
    fonts: { display: "Italiana", body: "Manrope" },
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
    fonts: { display: "Bodoni Moda", body: "Plus Jakarta Sans" },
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
    fonts: { display: "Cinzel", body: "Lora" },
    ornament: { shape: "mutiara", thread: "#D4A946", bud: "#FBF3E6", budStroke: "#D4A946", center: "#D4A946" }
  },
  // Tema dengan mesin sendiri (ADR-015): halaman /l/{slug} (lukisan.html), bukan undangan.html.
  // Token warna di bawah hanya untuk kartu pratinjau di dashboard; warna & animasi pilihan tidak berlaku.
  "lukisan-taman": {
    id: "lukisan-taman",
    name: "Lukisan Taman",
    desc: "Lukisan cat air yang dijelajahi kamera saat tamu menggulir: langit, taman, teras biru.",
    mesin: "lukisan",
    tokens: {
      bg: "#FBF8F2", soft: "#E6EDF8", primary: "#3F5F94", primaryDark: "#1F3157",
      coverHi: "#2E4A7E", ink: "#25304A", muted: "#4F5A73", accent: "#E9D9A6",
      accentInk: "#1F3157", line: "#D3DCEC", onCover: "#FBF8F2", onCoverMuted: "#CBD6EC"
    },
    fonts: { display: "Cormorant Garamond", body: "EB Garamond" },
    ornament: { shape: "sakura", thread: "#A9B8E0", bud: "#FFFFFF", budStroke: "#C9C6EE", center: "#8C86C8" }
  }
};

/** Template yang memakai mesin lukisan (ADR-015). */
export const isLukisan = id => THEMES[id]?.mesin === "lukisan";

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Token warna wajib di setiap template, dengan arti yang ditampilkan di Lab tema. */
export const TOKEN_INFO = {
  bg: "Latar isi undangan",
  soft: "Panel lembut (kartu, kolom)",
  primary: "Warna utama: tombol, judul",
  primaryDark: "Sampul & panel kiri (gelap)",
  coverHi: "Kilau di bagian atas sampul",
  ink: "Teks utama",
  muted: "Teks sekunder",
  accent: "Aksen: tombol Buka undangan, tanda &, fokus",
  accentInk: "Teks di atas warna aksen",
  line: "Garis & border",
  onCover: "Teks di atas sampul",
  onCoverMuted: "Teks sekunder di atas sampul"
};
export const ORNAMENT_INFO = {
  thread: "Benang untaian",
  bud: "Isi kuncup / kelopak",
  budStroke: "Garis tepi kuncup",
  center: "Putik bunga di ujung untaian"
};
export const ORNAMENT_SHAPES = { melati: "Ronce melati (kuncup lonjong)", sakura: "Kelopak sakura", mutiara: "Untaian mutiara" };

/** Huruf yang boleh dipakai (semuanya Google Fonts). Tambah di sini bila perlu huruf lain. */
export const FONTS = {
  display: {
    "Italiana": { q: "Italiana", fallback: "serif" },
    "Bodoni Moda": { q: "Bodoni+Moda:ital,wght@0,400;0,600;1,400", fallback: "serif" },
    "Cinzel": { q: "Cinzel:wght@400;600", fallback: "serif" },
    "Playfair Display": { q: "Playfair+Display:ital,wght@0,400;0,600;1,400", fallback: "serif" },
    "Cormorant Garamond": { q: "Cormorant+Garamond:ital,wght@0,400;0,600;1,400", fallback: "serif" },
    "DM Serif Display": { q: "DM+Serif+Display:ital@0;1", fallback: "serif" },
    "Marcellus": { q: "Marcellus", fallback: "serif" },
    "Great Vibes": { q: "Great+Vibes", fallback: "cursive" },
    "Parisienne": { q: "Parisienne", fallback: "cursive" }
  },
  body: {
    "Manrope": { q: "Manrope:wght@400;500;600;700", fallback: "system-ui, sans-serif" },
    "Plus Jakarta Sans": { q: "Plus+Jakarta+Sans:wght@400;500;600;700", fallback: "system-ui, sans-serif" },
    "Lora": { q: "Lora:wght@400;500;600;700", fallback: "Georgia, serif" },
    "Nunito Sans": { q: "Nunito+Sans:wght@400;600;700", fallback: "system-ui, sans-serif" },
    "Karla": { q: "Karla:wght@400;500;600;700", fallback: "system-ui, sans-serif" },
    "Source Serif 4": { q: "Source+Serif+4:wght@400;600;700", fallback: "Georgia, serif" },
    "EB Garamond": { q: "EB+Garamond:wght@400;500;600;700", fallback: "Georgia, serif" }
  }
};

export const fontQuery = f => `family=${FONTS.display[f.display].q}&family=${FONTS.body[f.body].q}`;

/** Periksa satu template. Hasil: daftar masalah (kosong = valid). */
export function validateTheme(t) {
  const err = [];
  if (!t || typeof t !== "object") return ["Tema kosong"];
  if (!/^[a-z][a-z0-9-]{2,30}$/.test(t.id || "")) err.push("id: huruf kecil, angka, tanda -, 3–31 karakter, diawali huruf");
  if (!t.name || String(t.name).trim().length < 3 || t.name.length > 40) err.push("name: 3–40 karakter");
  if (!t.desc || t.desc.length > 120) err.push("desc: wajib, maksimal 120 karakter");
  for (const k of Object.keys(TOKEN_INFO)) if (!HEX.test(t.tokens?.[k] || "")) err.push(`tokens.${k}: HEX 6 digit, mis. #2E5B45`);
  for (const k of Object.keys(t.tokens || {})) if (!(k in TOKEN_INFO)) err.push(`tokens.${k}: token tidak dikenal`);
  if (!FONTS.display[t.fonts?.display]) err.push("fonts.display: pilih dari FONTS.display");
  if (!FONTS.body[t.fonts?.body]) err.push("fonts.body: pilih dari FONTS.body");
  if (!ORNAMENT_SHAPES[t.ornament?.shape]) err.push("ornament.shape: melati, sakura, atau mutiara");
  for (const k of Object.keys(ORNAMENT_INFO)) if (!HEX.test(t.ornament?.[k] || "")) err.push(`ornament.${k}: HEX 6 digit`);
  return err;
}

/* ---- Warna: kontras WCAG & turunan otomatis ---- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = a => "#" + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
/** Campur a ke b sebanyak t (0..1). */
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

/** Pasangan warna yang wajib terbaca. min 4.5 = teks biasa, 3 = teks besar/tombol. */
export const CONTRAST_PAIRS = [
  ["ink", "bg", 4.5, "Teks utama di latar"],
  ["muted", "bg", 4.5, "Teks sekunder di latar"],
  ["ink", "soft", 4.5, "Teks di panel lembut"],
  ["bg", "primary", 4.5, "Teks tombol di warna utama"],
  ["onCover", "primaryDark", 4.5, "Teks di sampul"],
  ["onCoverMuted", "primaryDark", 4.5, "Teks sekunder di sampul"],
  ["accentInk", "accent", 4.5, "Teks tombol Buka undangan"],
  ["accent", "primaryDark", 3, "Tanda & di sampul"]
];
export function checkContrast(t) {
  return CONTRAST_PAIRS.map(([fg, bg, min, label]) => {
    const ratio = contrast(t.tokens[fg], t.tokens[bg]);
    return { fg, bg, min, label, ratio: Math.round(ratio * 100) / 100, ok: ratio >= min };
  });
}

/** Geser warna yang kurang kontras ke arah hitam/putih sampai lulus. Mengembalikan token baru. */
export function fixContrast(tokens) {
  const t = { ...tokens };
  const adjust = { "bg|primary": "primary", "accent|primaryDark": "primaryDark" };
  for (const [fg, bg, min] of CONTRAST_PAIRS) {
    const key = adjust[`${fg}|${bg}`] || fg, other = key === fg ? bg : fg;
    const toward = lum(t[other]) > .4 ? "#000000" : "#FFFFFF";
    for (let i = 0; i < 20 && contrast(t[fg], t[bg]) < min; i++) t[key] = mix(t[key], toward, .12);
  }
  return t;
}

/** Turunkan semua token + warna ornamen dari 3 warna dasar. Hasilnya titik awal, boleh disetel lagi. */
export function deriveTheme({ primary, accent, bg }) {
  const dark = lum(bg) > .5;
  const black = "#000000", white = "#FFFFFF";
  const primaryDark = mix(primary, black, .55);
  const ink = dark ? mix(primary, black, .78) : mix(bg, white, .92);
  const onCover = lum(bg) > .8 ? bg : white;
  const accentInk = contrast(accent, "#15151A") >= contrast(accent, white) ? mix(accent, black, .85) : white;
  return {
    tokens: {
      bg, soft: mix(bg, primary, .08), primary, primaryDark, coverHi: mix(primary, black, .3),
      ink, muted: mix(ink, bg, .3), accent, accentInk, line: mix(bg, primary, .16),
      onCover, onCoverMuted: mix(onCover, primary, .25)
    },
    ornament: { thread: mix(primary, white, .5), bud: mix(onCover, accent, .12), budStroke: mix(accent, white, .35), center: accent }
  };
}

/** Kode entri THEMES siap tempel ke file ini. */
export function themeToCode(t) {
  const q = v => JSON.stringify(v);
  const keys = Object.keys(TOKEN_INFO);
  const rows = [];
  for (let i = 0; i < keys.length; i += 4) rows.push("      " + keys.slice(i, i + 4).map(k => `${k}: ${q(t.tokens[k])}`).join(", "));
  const o = t.ornament;
  return `  ${q(t.id)}: {
    id: ${q(t.id)},
    name: ${q(t.name)},
    desc: ${q(t.desc)},
    tokens: {
${rows.join(",\n")}
    },
    fonts: { display: ${q(t.fonts.display)}, body: ${q(t.fonts.body)} },
    ornament: { shape: ${q(o.shape)}, thread: ${q(o.thread)}, bud: ${q(o.bud)}, budStroke: ${q(o.budStroke)}, center: ${q(o.center)} }
  },`;
}

/** Baris daftar template untuk validThemeMap() di firestore.rules. */
export const rulesLine = ids => `        && t.template in [${ids.map(i => `'${i}'`).join(", ")}]`;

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

/** Tema simulasi dari Lab tema (belum ada di THEMES). Tidak valid → null. */
export function resolveCustom(t) {
  if (validateTheme(t).length) return null;
  return { id: t.id, name: t.name, tokens: { ...t.tokens }, fonts: { ...t.fonts }, ornament: { ...t.ornament } };
}

const kebab = s => s.replace(/[A-Z]/g, m => "-" + m.toLowerCase());
const loaded = new Set();
export function loadFonts(fonts) {
  const query = fontQuery(fonts);
  if (loaded.has(query)) return;
  loaded.add(query);
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
  document.head.append(l);
}

/** Pasang token tema sebagai variabel CSS pada `el` (default: <html>). */
export function applyTheme(resolved, el = document.documentElement) {
  for (const [k, v] of Object.entries(resolved.tokens)) el.style.setProperty(`--${kebab(k)}`, v);
  el.style.setProperty("--f-display", `"${resolved.fonts.display}", ${FONTS.display[resolved.fonts.display].fallback}`);
  el.style.setProperty("--f-body", `"${resolved.fonts.body}", ${FONTS.body[resolved.fonts.body].fallback}`);
  loadFonts(resolved.fonts);
  if (el === document.documentElement) {
    el.dataset.theme = resolved.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = resolved.tokens.primaryDark;
  }
}

/* ---- Simulasi Lab tema: tema dikirim lewat #lab=<base64url JSON> atau postMessage ---- */
export function encodeLab(t) {
  const bytes = new TextEncoder().encode(JSON.stringify(t));
  let bin = ""; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeLab(str) {
  try {
    const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  } catch { return null; }
}
