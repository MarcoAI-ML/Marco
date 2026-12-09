// Piezas de dibujo de la serie «Sube de nivel»: personajes, decorados (sets) e iconos.
// Todo en SVG. Un personaje mide ~530 de alto con los pies en (0,0). Un decorado ocupa una sala de RW×RH con el suelo en FL.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MOTOR = path.dirname(fileURLToPath(import.meta.url));
export const RW = 880, RH = 1000, FL = 860;

// ---------- iconos Phosphor (relleno) ----------
const usados = new Set();
export function icon(name, color, size, extra = "") {
  usados.add(name);
  return fs.readFileSync(`${MOTOR}/iconos/${name}-fill.svg`, "utf8").replace("<svg ", `<svg width="${size}" height="${size}" style="color:${color};flex:none" ${extra} `);
}
export const iconosUsados = () => [...usados];

// ---------- personajes ----------
const HAIR = {
  corto: (c) => `<path d="M-78,-424 C-86,-512 72,-534 82,-436 C66,-474 26,-484 -6,-474 C-30,-494 -62,-472 -78,-424 Z" fill="${c}"/>`,
  moño: (c) => `<circle cx="6" cy="-502" r="34" fill="${c}"/><path d="M-80,-418 C-90,-516 86,-520 80,-418 C66,-470 30,-478 0,-468 C-30,-478 -66,-470 -80,-418 Z" fill="${c}"/>`,
  larga: (c) => `<path d="M-80,-420 C-86,-516 84,-520 80,-420 C70,-462 40,-484 8,-476 C-20,-486 -60,-470 -80,-420 Z" fill="${c}"/>`,
  coletas: (c) => `<ellipse cx="-92" cy="-440" rx="22" ry="44" fill="${c}" transform="rotate(-20,-92,-440)"/><ellipse cx="92" cy="-440" rx="22" ry="44" fill="${c}" transform="rotate(20,92,-440)"/><path d="M-80,-420 C-86,-516 84,-520 80,-420 C60,-470 20,-490 -10,-470 C-40,-480 -66,-460 -80,-420 Z" fill="${c}"/>`,
  pincho: (c) => `<path d="M-78,-428 L-74,-478 L-50,-466 L-36,-506 L-12,-478 L10,-514 L30,-480 L56,-500 L60,-462 L80,-432 C64,-470 -40,-474 -78,-428 Z" fill="${c}"/>`,
  calvo: (c) => `<ellipse cx="-74" cy="-436" rx="12" ry="24" fill="${c}"/><ellipse cx="74" cy="-436" rx="12" ry="24" fill="${c}"/>`,
  capucha: (c) => `<path d="M-96,-380 C-110,-520 110,-520 96,-380 L80,-350 C84,-430 60,-490 0,-490 C-60,-490 -84,-430 -80,-350 Z" fill="${c}"/><path d="M-80,-440 C-60,-470 60,-470 80,-440 L80,-470 C60,-500 -60,-500 -80,-470 Z" fill="#000" opacity=".25"/>`,
  gorra: (c) => `<path d="M-78,-440 C-78,-520 78,-520 78,-440 Z" fill="${c}"/><path d="M40,-448 L118,-440 L118,-428 L40,-432 Z" fill="${c}"/>`,
};
const EXTRA = {
  gafas: `<g fill="none" stroke="#374151" stroke-width="5"><circle cx="-24" cy="-420" r="20"/><circle cx="28" cy="-420" r="20"/><path d="M-4,-422 L8,-422 M-44,-424 L-66,-430"/></g>`,
  barba: `<path d="M-64,-412 C-62,-338 -22,-316 0,-316 C22,-316 62,-338 64,-412 C52,-380 30,-366 0,-366 C-30,-366 -52,-380 -64,-412 Z" fill="#6b4a32"/>`,
  barbaGris: `<path d="M-64,-412 C-62,-338 -22,-316 0,-316 C22,-316 62,-338 64,-412 C52,-380 30,-366 0,-366 C-30,-366 -52,-380 -64,-412 Z" fill="#9ca3af"/>`,
  arrugas: `<path d="M-50,-372 q8,6 16,0 M34,-372 q8,6 16,0" stroke="#c9967a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  silbato: `<path d="M-30,-350 L0,-300 L30,-350" stroke="#e5e7eb" stroke-width="5" fill="none"/><rect x="-14" y="-306" width="34" height="18" rx="8" fill="#d1d5db"/>`,
  cinta: `<rect x="-80" y="-470" width="160" height="18" rx="9" fill="#dc2626"/>`,
};
// reparto fijo de la serie (mismos colores en todos los episodios)
export const TIPOS = {
  leo:   { hair: "#2b1d14", style: "corto", hood: "#6b7280", hoodD: "#4b5563", pants: "#1f2937", shoe: "#e5e7eb", scale: 1 },
  nora:  { hair: "#3b2416", style: "coletas", hood: "#ec4899", hoodD: "#be185d", pants: "#312e81", shoe: "#fde68a", scale: 0.72 },
  ume:   { hair: "#e5e7eb", style: "moño", hood: "#0f766e", hoodD: "#115e59", pants: "#3f3f46", shoe: "#1f2937", skin: "#f0c3a4", extra: ["gafas", "arrugas"], scale: 0.84 },
  kai:   { hair: "#0b0b10", style: "pincho", hood: "#dc2626", hoodD: "#991b1b", pants: "#111827", shoe: "#f9fafb", skin: "#e8b48f", scale: 1.02 },
  mama:  { hair: "#5b3a24", style: "larga", hood: "#f59e0b", hoodD: "#b45309", pants: "#1e3a8a", shoe: "#f3f4f6", scale: 0.96 },
  papa:  { hair: "#3f2a1d", style: "calvo", hood: "#2563eb", hoodD: "#1d4ed8", pants: "#374151", shoe: "#111827", extra: ["barba"], scale: 1.04 },
  copia: { hair: "#2b1d14", style: "corto", hood: "#0891b2", hoodD: "#0e7490", pants: "#1f2937", shoe: "#e5e7eb", scale: 1 },
  extrano: { hair: "#1e1b4b", style: "capucha", hood: "#1e1b4b", hoodD: "#151238", pants: "#0f0d24", shoe: "#312e81", skin: "#d9b49a", scale: 1.04 },
  hugo: { hair: "#d6a03a", style: "corto", hood: "#2563eb", hoodD: "#1e40af", pants: "#f8fafc", shoe: "#111827", skin: "#c68b63", scale: 0.98 },
  norte: { hair: "#111827", style: "pincho", hood: "#facc15", hoodD: "#ca8a04", pants: "#111827", shoe: "#f8fafc", skin: "#e0b08a", scale: 1.06 },
  norte2: { hair: "#7c2d12", style: "corto", hood: "#facc15", hoodD: "#ca8a04", pants: "#111827", shoe: "#111827", skin: "#a8734f", scale: 1.0 },
  eco: { hair: "#4c1d95", style: "corto", hood: "#8b5cf6", hoodD: "#6d28d9", pants: "#312e81", shoe: "#c4b5fd", skin: "#e9d5ff", scale: 1 },
  ren: { hair: "#0f172a", style: "corto", hood: "#0ea5e9", hoodD: "#0369a1", pants: "#1e293b", shoe: "#f8fafc", skin: "#e0b48f", extra: ["cinta"], scale: 1.02 },
  emma: { hair: "#f3d27a", style: "larga", hood: "#7c3aed", hoodD: "#5b21b6", pants: "#1e3a8a", shoe: "#f9fafb", skin: "#f6d3bd", scale: 0.95 },
  mateo: { hair: "#9ca3af", style: "corto", hood: "#92400e", hoodD: "#78350f", pants: "#1f2937", shoe: "#f8fafc", skin: "#e2a982", extra: ["barbaGris", "arrugas"], scale: 1.05 },
  pilar: { hair: "#f1f5f9", style: "moño", hood: "#a21caf", hoodD: "#86198f", pants: "#44403c", shoe: "#1f2937", skin: "#e9bfa0", extra: ["gafas", "arrugas"], scale: 0.86 },
  senor: { hair: "#d1d5db", style: "calvo", hood: "#065f46", hoodD: "#064e3b", pants: "#57534e", shoe: "#292524", skin: "#d9a17f", extra: ["arrugas"], scale: 1.04 },
  vega: { hair: "#1e3a8a", style: "larga", hood: "#f1f5f9", hoodD: "#cbd5e1", pants: "#334155", shoe: "#1e3a8a", skin: "#e8b796", scale: 0.97 },
  dani: { hair: "#7c2d12", style: "corto", hood: "#16a34a", hoodD: "#15803d", pants: "#1e3a8a", shoe: "#f8fafc", skin: "#d9a07a", extra: ["gafas"], scale: 0.95 },
  sara: { hair: "#111827", style: "coletas", hood: "#f97316", hoodD: "#c2410c", pants: "#312e81", shoe: "#f8fafc", skin: "#b9805a", scale: 0.93 },
  bruno: { hair: "#111827", style: "gorra", hood: "#16a34a", hoodD: "#15803d", pants: "#14532d", shoe: "#f9fafb", skin: "#d6a37e", extra: ["silbato"], scale: 1.06 },
};
// pelo que va DETRÁS de la cara (melena larga)
const HAIR_BACK = { larga: (c) => `<path d="M-82,-430 C-104,-330 -98,-300 -66,-296 L66,-296 C98,-300 104,-330 82,-430 Z" fill="${c}"/>` };
export function personaje(id, tipo) {
  const o = TIPOS[tipo]; const skin = o.skin || "#f2c6a0";
  const extra = (o.extra || []).map((e) => EXTRA[e]).join("");
  return `<g id="${id}" style="--hood:${o.hood};--hoodD:${o.hoodD}"><g class="inner">
  <ellipse class="shadow" cx="0" cy="4" rx="95" ry="16" fill="#000" opacity=".45"/>
  <g class="aura" style="opacity:0"><ellipse cx="0" cy="-260" rx="210" ry="320" fill="url(#auraG)"/></g>
  <g class="body">
    <g class="legB"><rect x="-42" y="-190" width="40" height="180" rx="20" fill="${o.pants}"/><path d="M-50,-16 h50 a12,12 0 0 1 12,12 v8 h-62 z" fill="${o.shoe}"/></g>
    <g class="armB"><rect x="-80" y="-334" width="38" height="152" rx="19" style="fill:var(--hoodD)"/><circle cx="-61" cy="-178" r="21" fill="${skin}"/></g>
    <g class="legF"><rect x="2" y="-190" width="40" height="180" rx="20" fill="${o.pants}"/><path d="M0,-16 h52 a12,12 0 0 1 12,12 v8 h-64 z" fill="${o.shoe}"/></g>
    <g class="torso"><rect x="-78" y="-352" width="156" height="192" rx="50" style="fill:var(--hood)"/>
      <rect x="-46" y="-242" width="92" height="40" rx="14" fill="#000" opacity=".14"/></g>
    <g class="armF"><rect x="42" y="-334" width="38" height="152" rx="19" style="fill:var(--hoodD)"/><circle cx="61" cy="-178" r="21" fill="${skin}"/><g class="handF"></g></g>
    <g class="head">
      ${(HAIR_BACK[o.style] || (() => ""))(o.hair)}
      <rect x="-18" y="-366" width="36" height="32" fill="${skin}"/>
      <circle cx="-70" cy="-416" r="15" fill="${skin}"/>
      <circle cx="0" cy="-420" r="74" fill="${skin}"/>
      ${HAIR[o.style](o.hair)}
      <circle cx="-40" cy="-392" r="11" fill="#ef8f8f" opacity=".35"/><circle cx="44" cy="-392" r="11" fill="#ef8f8f" opacity=".35"/>
      <g class="eyes"><ellipse cx="-24" cy="-420" rx="10" ry="14" fill="#111"/><ellipse cx="28" cy="-420" rx="10" ry="14" fill="#111"/>
        <circle cx="-21" cy="-425" r="3.5" fill="#fff"/><circle cx="31" cy="-425" r="3.5" fill="#fff"/></g>
      <path class="browL" d="M-40,-450 L-10,-450" stroke="${o.style === "moño" ? "#9ca3af" : o.hair}" stroke-width="8" stroke-linecap="round"/>
      <path class="browR" d="M12,-450 L42,-450" stroke="${o.style === "moño" ? "#9ca3af" : o.hair}" stroke-width="8" stroke-linecap="round"/>
      ${extra}
      <path class="mouth" d="M-17,-382 L17,-382" stroke="#3b1d12" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
  </g>
</g>
  <g class="zzz" style="opacity:0">${[0, 1, 2].map(() => `<text font-family="Inter" font-weight="900" font-size="60" fill="#f5f3ff" stroke="#1e1b4b" stroke-width="8" paint-order="stroke">Z</text>`).join("")}</g>
</g>`;
}

// ---------- decorados ----------
// Cada set devuelve { pared, suelo, fondo (SVG detrás de los personajes), frente (SVG delante) }. Coordenadas locales de la sala.
const ventana = (x, y, w = 200, h = 230, cielo = "#1e293b", luz = false) => `<g transform="translate(${x},${y})">
  <rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" rx="12" fill="#e2e8f0"/><rect width="${w}" height="${h}" rx="6" fill="${cielo}"/>
  ${luz ? `<circle cx="${w * 0.7}" cy="${h * 0.3}" r="34" fill="#fde68a" opacity=".9"/>` : `<circle class="twk" cx="${w * 0.25}" cy="${h * 0.3}" r="4" fill="#fff"/><circle class="twk" cx="${w * 0.7}" cy="${h * 0.55}" r="3" fill="#fff"/>`}
  <path d="M${w / 2},0 V${h} M0,${h / 2} H${w}" stroke="#e2e8f0" stroke-width="10"/></g>`;
const planta = (x, y) => `<g transform="translate(${x},${y})"><path d="M-34,0 L-26,-70 L26,-70 L34,0 Z" fill="#b45309"/>
  <g class="sway"><ellipse cx="-24" cy="-110" rx="22" ry="48" fill="#16a34a" transform="rotate(-25,-24,-110)"/><ellipse cx="24" cy="-110" rx="22" ry="48" fill="#22c55e" transform="rotate(25,24,-110)"/><ellipse cx="0" cy="-130" rx="20" ry="52" fill="#15803d"/></g></g>`;
const lampara = (x) => `<g transform="translate(${x},0)"><path d="M0,0 V120" stroke="#475569" stroke-width="6"/><path d="M-60,180 L-34,120 L34,120 L60,180 Z" fill="#fbbf24"/><ellipse cx="0" cy="190" rx="200" ry="60" fill="url(#lampG)"/></g>`;
const puertaCasa = (x, n = "") => `<g transform="translate(${x},${FL})"><rect x="-90" y="-380" width="180" height="380" rx="10" fill="#7c2d12"/><rect x="-74" y="-364" width="148" height="364" rx="6" fill="#9a3412"/>
  <circle cx="50" cy="-180" r="10" fill="#facc15"/>${n ? `<rect x="-40" y="-340" width="80" height="54" rx="8" fill="#fef3c7"/><text x="0" y="-300" text-anchor="middle" font-family="Inter" font-weight="900" font-size="46" fill="#7c2d12">${n}</text>` : ""}</g>`;
export const SETS = {
  dormitorio: () => ({
    pared: "#1e2a44", suelo: "#5b3a29",
    fondo: `${ventana(560, 150)}<rect x="90" y="190" width="150" height="200" rx="10" fill="#7c3aed" opacity=".85"/><text x="165" y="300" text-anchor="middle" font-family="Inter" font-weight="900" font-size="48" fill="#fff">GG</text>
      <g transform="translate(110,${FL})"><rect x="-30" y="-250" width="40" height="250" rx="8" fill="#334155"/><rect x="-30" y="-250" width="560" height="60" rx="20" fill="#475569"/></g>
      <g transform="translate(790,${FL})"><rect x="-70" y="-150" width="140" height="150" rx="10" fill="#334155"/><rect x="-50" y="-128" width="100" height="40" rx="6" fill="#1e293b"/></g>`,
    frente: `<g transform="translate(80,${FL})"><rect x="0" y="-150" width="590" height="70" rx="22" fill="#e2e8f0"/><rect x="0" y="-90" width="590" height="90" rx="14" fill="#475569"/>
      <g id="manta"><path d="M200,-170 C260,-188 520,-190 586,-160 L586,-80 L200,-80 Z" fill="#2563eb"/><path d="M200,-150 C300,-166 480,-166 586,-140" stroke="#1d4ed8" stroke-width="8" fill="none"/></g>
      <rect x="10" y="-196" width="140" height="60" rx="26" fill="#f8fafc"/></g>`,
  }),
  cocina: () => ({
    pared: "#2b3a3a", suelo: "#3f3f46",
    fondo: `${ventana(320, 140, 240, 200, "#7dd3fc", true)}
      <g transform="translate(0,${FL})"><rect x="0" y="-330" width="250" height="330" fill="#cbd5e1"/><rect x="0" y="-340" width="260" height="22" fill="#94a3b8"/><rect x="20" y="-300" width="100" height="120" rx="8" fill="#e2e8f0"/><rect x="130" y="-300" width="100" height="120" rx="8" fill="#e2e8f0"/></g>
      <g transform="translate(790,${FL})"><rect x="-80" y="-470" width="160" height="470" rx="16" fill="#e5e7eb"/><path d="M-80,-300 H80" stroke="#94a3b8" stroke-width="6"/><rect x="50" y="-420" width="12" height="80" rx="6" fill="#94a3b8"/><rect x="50" y="-270" width="12" height="80" rx="6" fill="#94a3b8"/></g>`,
    frente: `<g transform="translate(470,${FL})"><rect x="-200" y="-200" width="400" height="26" rx="10" fill="#92400e"/><rect x="-180" y="-176" width="24" height="176" fill="#78350f"/><rect x="156" y="-176" width="24" height="176" fill="#78350f"/>
      <ellipse cx="-80" cy="-212" rx="56" ry="12" fill="#f8fafc"/><rect x="40" y="-262" width="44" height="54" rx="8" fill="#fef3c7"/></g>`,
  }),
  salon: () => ({
    pared: "#2a2342", suelo: "#4a3728",
    fondo: `${ventana(80, 150, 200, 230, "#1e293b")}<g transform="translate(560,${FL})"><rect x="-150" y="-430" width="300" height="190" rx="12" fill="#0f172a" stroke="#334155" stroke-width="10"/><rect x="-20" y="-240" width="40" height="60" fill="#334155"/><rect x="-170" y="-180" width="340" height="180" rx="10" fill="#57534e"/></g>
      ${planta(820, FL)}<ellipse cx="440" cy="${FL + 50}" rx="340" ry="40" fill="#7c3aed" opacity=".35"/>`,
    frente: ``,
  }),
  rellano: () => ({
    pared: "#3b3324", suelo: "#57534e",
    fondo: `${puertaCasa(170, "3º B")}${puertaCasa(700, "4º A")}<rect x="380" y="120" width="120" height="16" rx="8" fill="#fde68a"/><ellipse cx="440" cy="150" rx="220" ry="70" fill="url(#lampG)"/>
      ${planta(440, FL)}`,
    frente: ``,
  }),
  calle: () => ({
    pared: "#0f1d33", suelo: "#374151",
    fondo: `${[[40, 380, "#1e293b"], [230, 520, "#172033"], [470, 330, "#1e293b"], [650, 600, "#172033"]].map(([x, h, c]) => `<rect x="${x}" y="${FL - h}" width="180" height="${h}" fill="${c}"/>${Array.from({ length: Math.floor(h / 90) }, (_, i) => `<rect class="twk" x="${x + 30}" y="${FL - h + 30 + i * 90}" width="40" height="44" fill="#fde68a" opacity=".55"/><rect x="${x + 110}" y="${FL - h + 30 + i * 90}" width="40" height="44" fill="#fde68a" opacity=".25"/>`).join("")}`).join("")}
      <g transform="translate(780,${FL})"><rect x="-8" y="-460" width="16" height="460" fill="#475569"/><path d="M0,-460 Q0,-490 -60,-490" stroke="#475569" stroke-width="14" fill="none"/><ellipse cx="-70" cy="-470" rx="40" ry="16" fill="#fde68a"/><ellipse cx="-70" cy="-300" rx="160" ry="200" fill="url(#lampG)"/></g>`,
    frente: ``,
  }),
  parque: () => ({
    pared: "#13233a", suelo: "#166534",
    fondo: `<circle cx="700" cy="180" r="70" fill="#fef3c7" opacity=".9"/>${[[150, 1], [620, 0.85]].map(([x, s]) => `<g transform="translate(${x},${FL}) scale(${s})"><rect x="-22" y="-300" width="44" height="300" fill="#78350f"/><g class="sway"><circle cx="0" cy="-360" r="130" fill="#15803d"/><circle cx="-90" cy="-300" r="90" fill="#16a34a"/><circle cx="90" cy="-310" r="90" fill="#166534"/></g></g>`).join("")}
      <g transform="translate(420,${FL})"><rect x="-150" y="-110" width="300" height="20" rx="8" fill="#92400e"/><rect x="-150" y="-170" width="300" height="20" rx="8" fill="#92400e"/><rect x="-130" y="-90" width="16" height="90" fill="#44403c"/><rect x="114" y="-90" width="16" height="90" fill="#44403c"/></g>`,
    frente: ``,
  }),
  azotea: () => ({
    pared: "#0b1226", suelo: "#334155",
    fondo: `${Array.from({ length: 14 }, (_, i) => `<circle class="twk" cx="${(i * 137) % 860 + 10}" cy="${60 + ((i * 89) % 380)}" r="${2 + (i % 3)}" fill="#fff"/>`).join("")}<circle cx="160" cy="160" r="60" fill="#e2e8f0"/><circle cx="182" cy="146" r="56" fill="#0b1226"/>
      ${[[0, 300], [140, 420], [300, 260], [460, 480], [640, 340], [770, 400]].map(([x, h]) => `<rect x="${x}" y="${FL - 120 - h}" width="130" height="${h}" fill="#111a33"/>`).join("")}
      <rect x="0" y="${FL - 120}" width="${RW}" height="120" fill="#1e293b"/><g transform="translate(720,${FL - 120})"><path d="M0,0 V-160 M-40,-120 L40,-120 M-28,-150 L28,-150" stroke="#64748b" stroke-width="8"/></g>`,
    frente: ``,
  }),
  aula: () => ({
    pared: "#23302a", suelo: "#57534e",
    fondo: `<rect x="120" y="140" width="640" height="300" rx="12" fill="#14532d" stroke="#92400e" stroke-width="16"/><text x="440" y="260" text-anchor="middle" font-family="Inter" font-weight="900" font-size="64" fill="#e5e7eb" opacity=".8">x² + 2x = ?</text>
      ${[160, 720].map((x) => `<g transform="translate(${x},${FL})"><rect x="-90" y="-160" width="180" height="20" rx="6" fill="#a16207"/><rect x="-80" y="-140" width="14" height="140" fill="#44403c"/><rect x="66" y="-140" width="14" height="140" fill="#44403c"/></g>`).join("")}`,
    frente: ``,
  }),
  gimnasio: () => ({
    pared: "#1f2937", suelo: "#3f3f46",
    fondo: `<rect x="80" y="150" width="300" height="400" rx="10" fill="#94a3b8" opacity=".25" stroke="#cbd5e1" stroke-width="8"/>
      <g transform="translate(640,${FL})"><rect x="-150" y="-30" width="300" height="30" rx="6" fill="#111827"/>${[-110, -40, 40, 110].map((x) => `<rect x="${x - 24}" y="-120" width="48" height="90" rx="10" fill="#dc2626"/>`).join("")}</g>
      <g transform="translate(640,${FL - 380})"><rect x="-170" y="-8" width="340" height="16" rx="8" fill="#9ca3af"/><rect x="-200" y="-50" width="40" height="100" rx="8" fill="#111827"/><rect x="160" y="-50" width="40" height="100" rx="8" fill="#111827"/></g>`,
    frente: ``,
  }),
  tatami: () => ({
    pared: "#3a2f22", suelo: "#a3a065",
    fondo: `${[0, 220, 440, 660].map((x) => `<rect x="${x + 10}" y="${FL + 6}" width="200" height="${RH - FL}" fill="none" stroke="#6b6a3a" stroke-width="6"/>`).join("")}
      <g transform="translate(130,120)"><rect width="150" height="380" rx="8" fill="#f5f0e1"/><rect y="-14" width="150" height="20" rx="8" fill="#78350f"/><rect y="374" width="150" height="20" rx="8" fill="#78350f"/>
        <path d="M75,80 C40,140 110,190 75,260 M50,300 Q75,320 100,300" stroke="#1f2937" stroke-width="12" fill="none" stroke-linecap="round"/></g>
      <rect x="380" y="150" width="420" height="300" rx="10" fill="#f5f0e1" opacity=".9"/><path d="M590,150 V450 M380,300 H800" stroke="#78350f" stroke-width="10"/><circle cx="700" cy="220" r="40" fill="#fca5a5" opacity=".7"/>
      <g transform="translate(720,${FL})"><rect x="-60" y="-40" width="120" height="40" rx="8" fill="#57534e"/><path d="M0,-40 C-10,-90 -40,-110 -70,-120 M0,-60 C20,-110 50,-120 70,-110" stroke="#78350f" stroke-width="10" fill="none"/>
        <g class="sway"><circle cx="-70" cy="-130" r="34" fill="#15803d"/><circle cx="70" cy="-120" r="30" fill="#166534"/><circle cx="0" cy="-150" r="30" fill="#16a34a"/></g></g>`,
    frente: `<g transform="translate(440,${FL})"><rect x="-130" y="-90" width="260" height="22" rx="6" fill="#78350f"/><rect x="-115" y="-68" width="230" height="68" rx="6" fill="#b91c1c" opacity=".85"/><ellipse cx="0" cy="-100" rx="40" ry="10" fill="#e5e7eb"/></g>`,
  }),
  campo: () => ({
    pared: "#0f2a1a", suelo: "#15803d",
    fondo: `<rect x="0" y="0" width="${RW}" height="300" fill="#0b1226"/>${[120, 440, 760].map((x) => `<g transform="translate(${x},40)"><rect x="-6" y="0" width="12" height="200" fill="#64748b"/><rect x="-50" y="-30" width="100" height="40" rx="8" fill="#f8fafc"/><ellipse cx="0" cy="40" rx="200" ry="140" fill="url(#lampG)"/></g>`).join("")}
      <g transform="translate(700,${FL})"><path d="M-130,0 V-260 H130 V0" stroke="#f8fafc" stroke-width="14" fill="none"/><path d="M-130,-260 L-100,-230 H100 L130,-260" stroke="#e5e7eb" stroke-width="4" fill="none"/></g>
      <path d="M0,${FL + 70} H${RW}" stroke="#f8fafc" stroke-width="8" opacity=".7"/>`,
    frente: ``,
  }),
};
