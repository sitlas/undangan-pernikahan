// Uji tema Lukisan Taman (ADR-015). Tanpa emulator: `npm run test:lukisan`.
// Menjaga: pemetaan isi undangan → DATA mesin, daftar tulisan tema sama dengan firestore.rules,
// dan halaman lukisan.html memuat berkas platform (bukan data.js / Sheet motion-web).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { petakan, TEKS_KUNCI, MAKS_KAMERA } from "../public/tema/lukisan/js/peta.js";
import { THEMES, isLukisan } from "../public/js/themes.js";
import { wedding } from "../public/js/config.js";

const fid = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";

test("isi contoh platform dipetakan ke kunci mesin lukisan", () => {
  const h = petakan(wedding);
  assert.equal(h.p1, "Sekar");
  assert.equal(h.p2, "Raka");
  assert.equal(h.n1, "Sekar Ayu Larasati, S.T.");
  assert.equal(h.o2, "Putra dari Bapak Budi Hartono & Ibu Sri Lestari");
  assert.equal(h.hari, "Minggu");
  assert.equal(h.tgl, "14 Februari 2027");
  assert.equal(h.mulai, "2027-02-14T08:00:00+07:00");
  assert.equal(h.akadJudul, "Akad Nikah");
  assert.equal(h.resepsiJudul, "Resepsi");
  assert.deepEqual(h.akad, {
    jam: "08.00 – 10.00 WIB", tempat: "Masjid Agung Al-Azhar",
    alamat: "Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan",
    peta: "https://maps.google.com/?q=Masjid+Agung+Al-Azhar+Jakarta"
  });
  assert.equal(h.resepsi.jam, "11.00 – 14.00 WIB");
  assert.equal(h.satuAcara, false);
  assert.deepEqual(h.rekening[0], { bank: "BCA", no: "1234567890", an: "a.n. Sekar Ayu Larasati" });
  assert.equal(h.adaKado, true);
  assert.equal(h.maxPax, 4);
  assert.equal(h.penutup2, "Atas kehadiran dan doa restunya, kami ucapkan terima kasih.\n\nWassalamu'alaikum Warahmatullahi Wabarakatuh");
  assert.equal(h.musik, "");
  assert.deepEqual(h.gambar, { utama: "", duduk: "" });
  assert.equal(h.galeri.length, 12);
  assert.ok(h.galeri.every(u => u === ""), "tanpa foto = adegan galeri dilewati mesin");
  assert.equal(h.kamera.length, MAKS_KAMERA);
});

test("satu acara, tanpa rekening, zona WITA, tanpa jam selesai", () => {
  const h = petakan({
    ...wedding, timezoneLabel: "WITA", gifts: [],
    events: [{ name: "Pemberkatan", start: "2027-03-06T10:00:00+08:00", end: "2027-03-06T10:00:00+08:00", venue: "Gereja", address: "Jl. B", maps: "javascript:alert(1)" }]
  });
  assert.equal(h.satuAcara, true);
  assert.equal(h.resepsiJudul, "");
  assert.equal(h.akad.jam, "10.00 WITA");
  assert.equal(h.akad.peta, "", "hanya link https yang dipakai sebagai peta");
  assert.equal(h.hari, "Sabtu");
  assert.equal(h.adaKado, false);
  assert.equal(h.kadoJudul, "Doa restu");
});

test("musik & lukisan pengganti dari id Drive; kamera & tulisan tema disaring", () => {
  const h = petakan({
    ...wedding, music: { id: fid, name: "Lagu" },
    lukisan: {
      gambar: { utama: fid, duduk: "bukan-id" },
      kamera: [".5,.2,.1,.4", "x", 3, "", "", "", "", "", "", "", ".1,.1,.1,.1"],
      teks: { ayat: "Kasih itu sabar.", hashtag: "#A\n#B", hashtagDi: "tengah", ucapanJudul: "Doa", liar: "x" }
    }
  });
  assert.match(h.musik, new RegExp(`id=${fid}`));
  assert.match(h.gambar.utama, new RegExp(`^https://[^ ]+${fid}`));
  assert.equal(h.gambar.duduk, "");
  assert.deepEqual(h.kamera.slice(0, 3), [".5,.2,.1,.4", "", ""]);
  assert.equal(h.kamera.length, MAKS_KAMERA);
  assert.equal(h.ayat, "Kasih itu sabar.");
  assert.equal(h.ucapanJudul, "Doa");
  assert.ok(!("hashtag" in h), "hashtag berisi baris baru ditolak");
  assert.ok(!("hashtagDi" in h));
  assert.ok(!("liar" in h));
});

test("undangan tanpa acara bertanggal ditolak (halaman menampilkan pesan)", () => {
  assert.throws(() => petakan({ ...wedding, events: [] }));
  assert.throws(() => petakan({ ...wedding, events: [{ name: "Akad", start: "besok" }] }));
});

test("setiap kunci hasil petakan ada di DATA bawaan (mesin hanya membaca kunci yang dikenalnya)", () => {
  const src = readFileSync("public/tema/lukisan/js/bawaan.js", "utf8");
  const DATA = Function("location", `const window = {}; ${src}; return window.DATA;`)({ pathname: "/l/contoh-lukisan" });
  assert.equal(DATA.slug, "contoh-lukisan");
  assert.equal(DATA.sheetUrl, "");
  const tambahan = ["satuAcara", "adaKado", "maxPax"];       // dipakai sambung.js, bukan mesin
  for (const k of Object.keys(petakan(wedding))) if (!tambahan.includes(k)) assert.ok(k in DATA, `kunci ${k} tidak ada di bawaan.js`);
  for (const k of Object.keys(TEKS_KUNCI)) assert.equal(typeof DATA[k], "string", `tulisan tema ${k} harus ada di bawaan.js`);
});

test("firestore.rules memuat daftar & batas tulisan tema yang sama dengan TEKS_KUNCI", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  const m = rules.match(/function validTeksLukisan[\s\S]*?hasOnly\(\[([^\]]*)\]\)/);
  assert.ok(m, "validTeksLukisan() harus berisi t.keys().hasOnly([...])");
  const diRules = m[1].split(",").map(s => s.trim().replace(/^'|'$/g, "")).filter(Boolean);
  assert.deepEqual([...diRules].sort(), Object.keys(TEKS_KUNCI).sort());
  for (const [k, max] of Object.entries(TEKS_KUNCI)) {
    if (k === "hashtagDi") continue;
    assert.ok(rules.includes(`optText(t, '${k}', ${max})`), `batas ${k} (${max}) harus sama di firestore.rules`);
  }
});

test("tema lukisan-taman terdaftar dengan mesin lukisan", () => {
  assert.ok(THEMES["lukisan-taman"]);
  assert.ok(isLukisan("lukisan-taman"));
  assert.ok(!isLukisan("ronce-melati"));
  assert.ok(!isLukisan("tidak-ada"));
});

test("lukisan.html memakai berkas platform dan aset yang ada", () => {
  const html = readFileSync("public/lukisan.html", "utf8");
  for (const s of ["/tema/lukisan/js/bawaan.js", "/tema/lukisan/js/teks.js", "/tema/lukisan/js/sambung.js", "/tema/lukisan/js/platform.js"]) {
    assert.ok(html.includes(`src="${s}"`), `${s} harus dimuat`);
    assert.ok(existsSync(`public${s}`), `${s} tidak ada`);
  }
  assert.ok(!/src="(data\.js|js\/tamu\.js)"/.test(html), "berkas motion-web (data.js, tamu.js) tidak dipakai di platform");
  assert.ok(html.includes("window.__lukisanIsi"), "kait penyesuaian platform di akhir isi()");
  for (const m of html.matchAll(/["'](\/tema\/lukisan\/img\/[\w.-]+)["']/g)) assert.ok(existsSync(`public${m[1]}`), `${m[1]} tidak ada`);
  assert.ok(!/Sitlas|Erwan/.test(html.replace(/<!--[\s\S]*?-->/g, "")), "tidak ada nama pasangan motion-web di halaman tema");
  const fb = JSON.parse(readFileSync("firebase.json", "utf8"));
  assert.ok(fb.hosting.rewrites.some(r => r.source === "/l/**" && r.destination === "/lukisan.html"), "rewrite /l/** → /lukisan.html");
});

test("galeri dashboard (data.gallery) menjadi foto adegan galeri, urutan tetap, id tidak sah dibuang (ADR-016)", () => {
  const ids = ["1AbCdEfGhIjKlMnOpQrStUvWxYz0", "2AbCdEfGhIjKlMnOpQrStUvWxYz0", "3AbCdEfGhIjKlMnOpQrStUvWxYz0"];
  const h = petakan({ ...wedding, gallery: [{ id: ids[0], caption: "a" }, { id: "https://x.y/z.jpg" }, { id: ids[1] }, { id: ids[2] }] });
  assert.deepEqual(h.galeri.slice(0, 4), [...ids.map(id => `https://lh3.googleusercontent.com/d/${id}`), ""]);
  assert.equal(h.galeri.length, 12);
  const banyak = petakan({ ...wedding, gallery: Array.from({ length: 15 }, () => ({ id: ids[0] })) });
  assert.equal(banyak.galeri.filter(Boolean).length, 12);
});

test("mesin lukisan = salinan motion-web dengan urutan adegan berbasis slot (ADR-016)", () => {
  const html = readFileSync("public/lukisan.html", "utf8");
  assert.match(html, /const URUT_SLOT=\[0,1,2,3,4,5,10,6,7,9,8\];/, "galeri sesudah akad & resepsi, ucapan sebelum penutup");
  assert.match(html, /<div class="ov mist glass galeri" data-s="10"/);
  assert.match(html, /const bukaKado=\(\)=>\{[^\n]*kunciLayar\(true\)/, "kotak rekening mengunci halaman");
  assert.match(html, /tools\/salin-mesin-lukisan\.py/);
});
