// Piezas de ilustración SVG reutilizables (estilo lámina científica plana). Todo determinista (semilla).
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let uid = 0; export const id = (p = "x") => `${p}${++uid}`;

export const defsBase = () => `<defs>
<filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter><filter id="blur20"><feGaussianBlur stdDeviation="20"/></filter>
<filter id="blur50"><feGaussianBlur stdDeviation="50"/></filter>
<filter id="sombra"><feGaussianBlur in="SourceAlpha" stdDeviation="10"/><feOffset dx="8" dy="14"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<radialGradient id="vineta" cx="50%" cy="45%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient>
</defs>`;
export const vineta = () => `<rect width="1080" height="1920" fill="url(#vineta)"/>`;

export function fondo(c1, c2, ang = "v") {
  const g = id("fg");
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="${ang === "v" ? 0 : 1}" y2="${ang === "v" ? 1 : 0}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#${g})"/>`;
}
export function motas(seed, n, area, colores, rmin = 1.5, rmax = 5, op = [0.25, 0.7]) {
  const r = rng(seed); const [x0, y0, w, h] = area; let s = "";
  for (let i = 0; i < n; i++) s += `<circle cx="${(x0 + r() * w).toFixed(1)}" cy="${(y0 + r() * h).toFixed(1)}" r="${(rmin + r() * (rmax - rmin)).toFixed(1)}" fill="${colores[Math.floor(r() * colores.length)]}" opacity="${(op[0] + r() * (op[1] - op[0])).toFixed(2)}"/>`;
  return s;
}
export function ondas(seed, n, y0, y1, color = "rgba(255,255,255,.08)", w = 6) {
  const r = rng(seed); let s = "";
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + r() * 0.6) * (y1 - y0) / n; const a = 14 + r() * 16;
    s += `<path d="M-40 ${y} Q 135 ${y - a} 270 ${y} T 540 ${y} T 810 ${y} T 1080 ${y} T 1350 ${y}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  return s;
}
export function causticas(seed, n, area, op = 0.12) {
  const r = rng(seed); const [x0, y0, w, h] = area; let s = `<g filter="url(#blur20)" opacity="${op}">`;
  for (let i = 0; i < n; i++) s += `<ellipse cx="${x0 + r() * w}" cy="${y0 + r() * h}" rx="${60 + r() * 120}" ry="${20 + r() * 50}" fill="#fff" transform="rotate(${-30 + r() * 60} ${x0 + r() * w} ${y0 + r() * h})"/>`;
  return s + "</g>";
}
// brazo o cuerpo con bandas: misma «d» en el trazo claro y en el oscuro (para poder animarla)
export function bandeado(idb, d, { w = 42, claro = "#f4f1ea", oscuro = "#15130f", banda = 30, sombra = true } = {}) {
  return `<g id="${idb}">${sombra ? `<path class="${idb}-d" d="${d}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="${w + 6}" stroke-linecap="round" transform="translate(10 16)" filter="url(#blur8)"/>` : ""}
<path class="${idb}-d" d="${d}" fill="none" stroke="${claro}" stroke-width="${w}" stroke-linecap="round"/>
<path class="${idb}-d" d="${d}" fill="none" stroke="${oscuro}" stroke-width="${w + 0.5}" stroke-dasharray="${banda} ${banda}" stroke-linecap="butt"/>
<path class="${idb}-d" d="${d}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="${w * 0.25}" stroke-linecap="round" transform="translate(-4 -6)"/></g>`;
}
export function flecha(x1, y1, x2, y2, color = "#ffd166", w = 10, idf = "") {
  const a = Math.atan2(y2 - y1, x2 - x1), L = 30, sp = 0.5;
  const p1 = [x2 - L * Math.cos(a - sp), y2 - L * Math.sin(a - sp)], p2 = [x2 - L * Math.cos(a + sp), y2 - L * Math.sin(a + sp)];
  return `<g ${idf ? `id="${idf}"` : ""}><line x1="${x1}" y1="${y1}" x2="${x2 - 14 * Math.cos(a)}" y2="${y2 - 14 * Math.sin(a)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/><polygon points="${x2},${y2} ${p1.join(",")} ${p2.join(",")}" fill="${color}"/></g>`;
}
export const texto = (x, y, t, { size = 40, color = "#fff", peso = 800, anchor = "middle", idt = "", extra = "" } = {}) =>
  `<text ${idt ? `id="${idt}"` : ""} x="${x}" y="${y}" font-family="Inter" font-weight="${peso}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${extra}>${t}</text>`;
export function pez(x, y, s = 1, { cuerpo = "#3b82f6", cola = "#facc15", idp = "", flip = false } = {}) {
  return `<g ${idp ? `id="${idp}"` : ""} transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M-60 0 C -40 -34, 30 -34, 52 0 C 30 34, -40 34, -60 0 Z" fill="${cuerpo}"/><path d="M48 0 L 92 -28 L 84 0 L 92 28 Z" fill="${cola}"/><path d="M-10 -26 Q 10 -46 30 -24" fill="${cuerpo}" stroke="${cuerpo}" stroke-width="6"/><circle cx="-36" cy="-6" r="7" fill="#fff"/><circle cx="-37" cy="-6" r="3.5" fill="#111"/></g>`;
}
