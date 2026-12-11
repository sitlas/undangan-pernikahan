// Uji template tema (ADR-008 K7). Tanpa emulator: `npm run test:tema`.
// Menjaga: setiap template valid, kontras terbaca, dan daftar di firestore.rules sama dengan THEMES.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  THEMES, DEFAULT_THEME, validateTheme, checkContrast, deriveTheme, themeToCode, rulesLine, resolveTheme
} from "../public/js/themes.js";
import { ANIM, KUSTOM, resolveAnim, compactAnim, encodeAnim, decodeAnim, cleanParams, isKustomId } from "../public/js/anim.js";

const ids = Object.keys(THEMES);

test("tema bawaan ada di THEMES", () => {
  assert.ok(THEMES[DEFAULT_THEME], `DEFAULT_THEME "${DEFAULT_THEME}" tidak ada di THEMES`);
});

for (const id of ids) {
  test(`tema ${id}: struktur valid`, () => {
    assert.equal(THEMES[id].id, id, "kunci THEMES harus sama dengan id");
    assert.deepEqual(validateTheme(THEMES[id]), []);
  });
  test(`tema ${id}: kontras warna terbaca (WCAG)`, () => {
    const gagal = checkContrast(THEMES[id]).filter(c => !c.ok);
    assert.deepEqual(gagal.map(c => `${c.label}: ${c.ratio} < ${c.min}`), []);
  });
}

test("firestore.rules memuat daftar template yang sama dengan THEMES", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  const m = rules.match(/\.template in \[([^\]]*)\]/);
  assert.ok(m, "validThemeMap() harus berisi `t.template in [...]`");
  const diRules = m[1].split(",").map(s => s.trim().replace(/^'|'$/g, "")).filter(Boolean);
  assert.deepEqual([...diRules].sort(), [...ids].sort(),
    `Samakan firestore.rules dengan THEMES. Baris yang benar:\n${rulesLine(ids)}`);
});

test("dokumen tema rusak jatuh ke tema bawaan", () => {
  assert.equal(resolveTheme({ template: "tidak-ada" }).id, DEFAULT_THEME);
  assert.equal(resolveTheme({ template: ids[0], colors: { utama: "merah" } }).tokens.primary, THEMES[ids[0]].tokens.primary);
});

test("Lab tema: turunan otomatis + kode hasil salin bisa dipakai lagi", () => {
  const base = THEMES[DEFAULT_THEME];
  const d = deriveTheme({ primary: "#1F6F78", accent: "#F2A65A", bg: "#FFFDF8" });
  const t = { ...base, id: "pantai-senja", name: "Pantai Senja", desc: "Uji", tokens: d.tokens, ornament: { shape: "sakura", ...d.ornament } };
  assert.deepEqual(validateTheme(t), []);
  const kode = themeToCode(t);
  const hasil = Function(`return {${kode}}`)()["pantai-senja"];
  assert.deepEqual(hasil, t);
});

// ---------- Pilihan animasi (ADR-011) ----------
test("firestore.rules memuat daftar animasi yang sama dengan ANIM", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  for (const [k, spec] of Object.entries(ANIM)) {
    const m = rules.match(new RegExp(`a\\.${k} in \\[([^\\]]*)\\]`));
    assert.ok(m, `validAnim() harus berisi \`a.${k} in [...]\``);
    const diRules = m[1].split(",").map(s => s.trim().replace(/^'|'$/g, "")).filter(Boolean);
    assert.deepEqual([...diRules].sort(), Object.keys(spec.options).sort(), `Samakan pilihan ${k} di firestore.rules dengan ANIM`);
    assert.ok(spec.def in spec.options, `bawaan ${k} harus salah satu pilihan`);
  }
});

test("animasi: nilai rusak jatuh ke bawaan, simpan hanya yang berbeda", () => {
  const def = resolveAnim(null);
  assert.deepEqual(def, { pembuka: "fade", jatuh: "tanpa", gulir: "naik", ornamen: true });
  assert.deepEqual(resolveAnim({ pembuka: "meledak", ornamen: "ya" }), def);
  assert.equal(compactAnim(def), null);
  const pilih = { ...def, pembuka: "amplop", ornamen: false };
  assert.deepEqual(compactAnim(pilih), { pembuka: "amplop", ornamen: false });
  assert.deepEqual(decodeAnim(encodeAnim(pilih)), pilih);
  assert.deepEqual(decodeAnim("x.y"), def);
});

// ---------- Animasi buatan superadmin (ADR-012) ----------
const FN = { jatuh: "validJatuh", pembuka: "validPembuka", gulir: "validGulir" };
for (const [kind, spec] of Object.entries(KUSTOM)) {
  test(`firestore.rules ${FN[kind]}() sama dengan KUSTOM.${kind}`, () => {
    const rules = readFileSync("firestore.rules", "utf8");
    const body = (rules.match(new RegExp(`function ${FN[kind]}\\(p\\) \\{([\\s\\S]*?)\\n    \\}`)) || [])[1];
    assert.ok(body, `${FN[kind]}() tidak ditemukan di firestore.rules`);
    for (const [k, opts] of Object.entries(spec.enums)) {
      const m = body.match(new RegExp(`p\\.${k} in \\[([^\\]]*)\\]`));
      assert.ok(m, `${FN[kind]}() harus berisi p.${k} in [...]`);
      const diRules = m[1].split(",").map(x => x.trim().replace(/^'|'$/g, ""));
      assert.deepEqual(diRules.sort(), Object.keys(opts).sort(), `pilihan ${kind}.${k}`);
    }
    for (const [k, [min, max]] of Object.entries(spec.ranges)) {
      assert.ok(body.includes(`isIntIn(p.${k}, ${min}, ${max})`), `rentang ${kind}.${k} harus ${min}–${max}`);
    }
    for (const k of Object.keys(spec.bools)) assert.ok(body.includes(`p.${k} is bool`), `${kind}.${k} harus bool`);
    const keys = [...Object.keys(spec.enums), ...Object.keys(spec.ranges), ...Object.keys(spec.bools), ...(spec.warna ? ["warna"] : [])];
    const hasOnly = body.match(/hasOnly\(\[([^\]]*)\]\)/)[1].split(",").map(x => x.trim().replace(/^'|'$/g, ""));
    assert.deepEqual(hasOnly.sort(), keys.sort(), `kunci parameter ${kind}`);
    assert.deepEqual(cleanParams(kind, spec.def), spec.def, `bawaan ${kind} harus valid`);
  });
}

test("animasi kustom: parameter dibersihkan, id k-… dikenali", () => {
  assert.deepEqual(cleanParams("jatuh", { bentuk: "naga", jumlah: 999, ukuran: "x", warna: "red;}", kilau: "ya" }),
    { ...KUSTOM.jatuh.def, jumlah: 40 });
  assert.equal(cleanParams("jatuh", { warna: "#AABBCC" }).warna, "#AABBCC");
  assert.ok(isKustomId("k-hati-merah") && !isKustomId("hati") && !isKustomId("k-") && !isKustomId("k-A"));
  const custom = { "k-hati": { kind: "jatuh", params: {} } };
  assert.equal(resolveAnim({ jatuh: "k-hati" }, custom).jatuh, "k-hati");
  assert.equal(resolveAnim({ pembuka: "k-hati" }, custom).pembuka, "fade", "jenis tidak cocok → bawaan");
  assert.equal(resolveAnim({ jatuh: "k-hilang" }, custom).jatuh, "tanpa", "dokumen tidak ada → bawaan");
});

// ---------- Media Drive & YouTube (ADR-013) ----------
import { parseDriveId, parseYouTubeId, cleanMedia, driveImageUrls, MAX_FOTO } from "../public/js/media.js";

test("media: link Drive & YouTube dikenali, selain itu ditolak", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  for (const link of [id, `https://drive.google.com/file/d/${id}/view?usp=sharing`, `https://drive.google.com/open?id=${id}`,
    `https://drive.google.com/uc?export=download&id=${id}`, `https://docs.google.com/file/d/${id}/edit`])
    assert.equal(parseDriveId(link), id, link);
  assert.equal(parseDriveId("https://contoh.com/foto.jpg"), "");
  for (const link of ["dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3",
    "https://youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube.com/live/dQw4w9WgXcQ?si=x", "https://www.youtube.com/embed/dQw4w9WgXcQ"])
    assert.equal(parseYouTubeId(link), "dQw4w9WgXcQ", link);
  assert.equal(parseYouTubeId("https://vimeo.com/123"), "");
  assert.deepEqual(driveImageUrls("bukan id"), []);
});

test("media: dokumen dibersihkan sebelum ditampilkan", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  const m = cleanMedia({ gallery: [{ id }, { id: "x" }, null, ...Array.from({ length: 20 }, () => ({ id, caption: 5 }))],
    music: { id: "javascript:alert(1)" }, video: "<script>" });
  assert.equal(m.gallery.length, MAX_FOTO);
  assert.ok(m.gallery.every(g => g.id === id && typeof g.caption === "string"));
  assert.equal(m.music, null);
  assert.equal(m.video, "");
});

test("firestore.rules memakai pola id media yang sama dengan media.js", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  assert.ok(rules.includes("w.music.id.matches('^[A-Za-z0-9_-]{20,80}$')"), "pola id Drive");
  assert.ok(rules.includes("w.video.matches('^[A-Za-z0-9_-]{11}$')"), "pola id YouTube");
  assert.ok(rules.includes(`w.gallery.size() <= ${MAX_FOTO}`), "batas jumlah foto");
});
