// Ornamen untaian (ronce) di sampul — dipakai halaman undangan dan halaman platform.
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};
// Kuncup per bentuk ornamen tema: melati (lonjong), sakura (kelopak), mutiara (bulat).
export function bud(shape, x, y, o) {
  if (shape === "mutiara") return svgEl("circle", { cx: x, cy: y, r: 3.6, fill: o.bud, stroke: o.budStroke, "stroke-width": .8 });
  if (shape === "sakura") {
    const g = svgEl("g", { transform: `translate(${x} ${y})` });
    for (let p = 0; p < 5; p++) g.append(svgEl("ellipse", { cx: 0, cy: -2.6, rx: 2.1, ry: 2.9, fill: o.bud, stroke: o.budStroke, "stroke-width": .5, transform: `rotate(${p * 72})` }));
    return g;
  }
  return svgEl("ellipse", { cx: x, cy: y, rx: 3.3, ry: 5.2, fill: o.bud, stroke: o.budStroke, "stroke-width": .6 });
}
/** Gambar untaian di `box` dengan warna & bentuk `o` (theme.ornament). */
export function drawRonce(box, o) {
  const { width: Wd, height: H } = box.getBoundingClientRect();
  if (!Wd || !H) return;
  // Satu untai tiap ±44px, jumlah ganjil supaya ada untai di tengah.
  const count = Math.max(5, Math.round(Wd / 44) | 1);
  const svg = svgEl("svg", { viewBox: `0 0 ${Wd} ${H}`, width: Wd, height: H });
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = 18 + t * (Wd - 36) + (Math.sin(i * 7.3) * 5);
    // Ronce lebih panjang di tepi, lebih pendek di tengah: membingkai nama.
    const len = H * (.26 + Math.pow(Math.abs(t - .5) * 2, 2) * .64) + (i % 2) * 14;
    const g = svgEl("g", { class: "strand" });
    g.style.setProperty("--dur", `${5 + (i % 4) * .9}s`);
    g.style.setProperty("--delay", `${-(i * .7)}s`);
    g.style.setProperty("--amp", `${1 + (i % 3) * .5}deg`);
    g.append(svgEl("line", { x1: x, y1: 0, x2: x, y2: len, stroke: o.thread, "stroke-width": 1, opacity: .7 }));
    for (let y = 10; y < len - 12; y += 15) {
      const side = (y / 15) % 2 ? 1.2 : -1.2;
      g.append(bud(o.shape, x + side, y, o));
    }
    const fy = len + 2, flower = svgEl("g", { transform: `translate(${x} ${fy})` });
    if (o.shape === "mutiara") {
      flower.append(svgEl("circle", { r: 6.5, fill: o.bud, stroke: o.budStroke, "stroke-width": 1.2 }));
      flower.append(svgEl("circle", { r: 2.2, fill: o.center }));
    } else {
      for (let p = 0; p < 5; p++) {
        flower.append(svgEl("ellipse", {
          cx: 0, cy: -6.5, rx: o.shape === "sakura" ? 4.4 : 3.6, ry: 6.5, fill: o.bud, stroke: o.budStroke, "stroke-width": .6,
          transform: `rotate(${p * 72})`
        }));
      }
      flower.append(svgEl("circle", { r: 2.4, fill: o.center }));
    }
    g.append(flower);
    svg.append(g);
  }
  box.replaceChildren(svg);
}
