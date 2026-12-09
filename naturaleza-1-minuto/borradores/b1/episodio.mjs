import { defsBase, vineta, fondo, motas, ondas, causticas, flecha, texto } from "../../motor/arte.mjs";

// nutria vista desde arriba, boca arriba (cabeza hacia arriba del encuadre)
const nutria = (x, y, s = 1, rot = 0, idn = "", dormida = true, patas = true) => `<g ${idn ? `id="${idn}"` : ""} transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<ellipse cx="10" cy="20" rx="92" ry="170" fill="#000" opacity=".25" filter="url(#blur20)"/>
<path d="M0 150 C 20 230, 10 290, -6 330" stroke="#4a3221" stroke-width="34" stroke-linecap="round" fill="none"/>
<ellipse cx="-46" cy="150" rx="26" ry="42" fill="#3d2a1c" transform="rotate(20 -46 150)"/><ellipse cx="46" cy="150" rx="26" ry="42" fill="#3d2a1c" transform="rotate(-20 46 150)"/>
<ellipse cx="0" cy="20" rx="80" ry="150" fill="#6b4a32"/><ellipse cx="0" cy="-10" rx="58" ry="110" fill="#8a6446"/>
<circle cx="0" cy="-150" r="66" fill="#d6c3a5"/><circle cx="-52" cy="-196" r="16" fill="#b8a283"/><circle cx="52" cy="-196" r="16" fill="#b8a283"/>
${dormida ? `<path d="M-30 -160 q 10 8 20 0 M10 -160 q 10 8 20 0" stroke="#2b1d12" stroke-width="5" fill="none" stroke-linecap="round"/>` : `<circle cx="-22" cy="-160" r="8" fill="#1b130c"/><circle cx="22" cy="-160" r="8" fill="#1b130c"/>`}
<ellipse cx="0" cy="-128" rx="16" ry="11" fill="#1b130c"/><path d="M-12 -116 q 12 10 24 0" stroke="#1b130c" stroke-width="4" fill="none"/>
<path d="M-20 -124 l -60 -8 M-20 -120 l -58 6 M20 -124 l 60 -8 M20 -120 l 58 6" stroke="#f5efe4" stroke-width="2.5" opacity=".8"/>
${patas ? `<ellipse cx="-26" cy="-60" rx="22" ry="17" fill="#4a3221"/><ellipse cx="26" cy="-60" rx="22" ry="17" fill="#4a3221"/>` : ""}</g>`;
const cinta = (d, w = 30, idc = "") => `<g ${idc ? `id="${idc}"` : ""}><path d="${d}" stroke="#7c4a0e" stroke-width="${w + 6}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#b7791f" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#e0a84a" stroke-width="${w * 0.18}" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
const flotador = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="#a16207"/><circle cx="${x - 5}" cy="${y - 5}" r="6" fill="#fcd34d" opacity=".7"/>`;
const aguaArriba = (seed) => fondo("#1f5d63", "#0e3a40") + ondas(seed, 26, 0, 1920, "rgba(255,255,255,.06)", 8) + ondas(seed + 3, 20, 30, 1950, "rgba(0,0,0,.10)", 5) + causticas(seed, 20, [0, 0, 1080, 1920], 0.1);
const kelpArriba = (seed) => cinta("M-60 420 C 200 380, 300 520, 520 470 S 900 380, 1160 450", 30) + cinta("M-80 1500 C 220 1450, 380 1560, 600 1520 S 960 1430, 1180 1490", 34) + cinta("M880 -40 C 820 200, 960 360, 900 600", 26) + flotador(520, 470) + flotador(600, 1520) + flotador(900, 600);

// corte lateral: superficie, kelp anclado, roca
const urchin = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9; return `<line x1="0" y1="0" x2="${48 * Math.cos(a)}" y2="${48 * Math.sin(a)}" stroke="#6d28d9" stroke-width="5"/>`; }).join("")}<circle r="28" fill="#4c1d95"/><circle cx="-8" cy="-8" r="8" fill="#a78bfa" opacity=".6"/></g>`;
const nutriaLado = (x, y, s = 1, idn = "") => `<g ${idn ? `id="${idn}"` : ""} transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="120" ry="34" fill="#6b4a32"/><ellipse cx="0" cy="-12" rx="100" ry="20" fill="#8a6446"/><circle cx="-128" cy="-26" r="36" fill="#d6c3a5"/><ellipse cx="-160" cy="-24" rx="10" ry="7" fill="#1b130c"/><path d="M-128 -34 q 8 6 16 0" stroke="#1b130c" stroke-width="4" fill="none"/><ellipse cx="128" cy="-18" rx="34" ry="14" fill="#3d2a1c" transform="rotate(-25 128 -18)"/><ellipse cx="-60" cy="-36" rx="18" ry="12" fill="#4a3221"/></g>`;

export default (T) => {
  const sup = 640, fondoY = 1120;
  const comparacion = defsBase() + fondo("#7fb8c4", "#2e6f80") +
    `<rect y="${sup}" width="1080" height="${1920 - sup}" fill="#1a5866"/>` + `<rect y="${sup}" width="1080" height="1280" fill="url(#vineta)" opacity=".4"/>` + causticas(41, 10, [0, sup, 1080, 400], 0.1) +
    `<path d="M0 ${fondoY} Q 270 ${fondoY - 30} 540 ${fondoY} T 1080 ${fondoY - 10} V 1920 H 0 Z" fill="#5b5346"/>` + motas(42, 300, [0, fondoY, 1080, 800], ["#3f3a33", "#7c7364"], 2, 6) +
    `<line x1="540" y1="420" x2="540" y2="${fondoY - 20}" stroke="#fff" stroke-width="4" stroke-dasharray="14 14" opacity=".5"/>` +
    `<path d="M${780} ${fondoY - 10} q 40 -50 110 -10 q 40 20 60 10 L 980 ${fondoY + 20} L 760 ${fondoY + 20} Z" fill="#3b352d"/>` +
    `<path id="b1tallo" d="M860 ${fondoY - 40} C 820 980, 900 860, 850 760 S 830 ${sup + 30}, 830 ${sup + 4}" stroke="#92400e" stroke-width="12" fill="none"/>` +
    [[860, 1000], [845, 900], [860, 800]].map(([x, y], i) => `<path d="M${x} ${y} q ${i % 2 ? -70 : 70} -20 ${i % 2 ? -110 : 110} -70" stroke="#b7791f" stroke-width="22" fill="none" stroke-linecap="round"/>`).join("") +
    `<path d="M${830 - 80} ${sup + 4} Q 830 ${sup - 6} ${830 + 100} ${sup + 6}" stroke="#b7791f" stroke-width="20" fill="none" stroke-linecap="round"/>` +
    nutriaLado(270, sup - 8, 0.95, "b1izq") + nutriaLado(830, sup - 8, 0.95, "b1der") +
    `<g id="b1corr" opacity=".85">${[760, 860, 960].map((y, i) => flecha(320 + i * 60, y, 80 + i * 60, y, "#e0f2fe", 8)).join("")}${[760, 860, 960].map((y, i) => flecha(760 + i * 40, y, 620 + i * 40, y, "#e0f2fe", 8)).join("")}</g>` +
    texto(270, 470, "sin kelp", { size: 46, color: "#0b1220" }) + texto(830, 470, "con kelp", { size: 46, color: "#0b1220" }) + vineta();

  const balsa = defsBase() + aguaArriba(51) + kelpArriba(52) +
    nutria(330, 760, 0.62, -12, "", true) + nutria(560, 700, 0.62, 8, "", true) + nutria(780, 800, 0.62, 18, "", true) + nutria(450, 1060, 0.62, -4, "", true) + nutria(690, 1080, 0.62, 10, "", true) +
    cinta("M240 860 C 380 900, 520 820, 700 880 S 900 840, 920 900", 18) +
    `<g id="b1manos" opacity="0"><circle cx="572" cy="1030" r="30" fill="none" stroke="#ffd166" stroke-width="7"/></g>` + vineta();

  const cadena = defsBase() + fondo("#0f3a44", "#081f25") +
    `<rect x="60" y="340" width="960" height="430" rx="36" fill="#134e5a"/>` + `<rect x="60" y="800" width="960" height="380" rx="36" fill="#2a2433"/>` +
    `<g id="b1c1">${nutria(200, 560, 0.5, 90, "", false)}</g>` + `<g id="b1c2">${flecha(340, 560, 440, 560, "#ffd166", 10)}${urchin(520, 560, 1.1)}<line id="b1tacha" x1="450" y1="630" x2="590" y2="490" stroke="#ef4444" stroke-width="14" stroke-linecap="round"/></g>` +
    `<g id="b1c3">${flecha(600, 560, 690, 560, "#ffd166", 10)}${cinta("M760 720 C 740 640, 800 600, 770 520 S 790 420, 780 380", 20)}${cinta("M850 720 C 870 640, 820 580, 860 500 S 840 420, 860 390", 20)}${cinta("M930 720 C 910 650, 960 580, 930 470", 18)}</g>` +
    `<g id="b1barren">${Array.from({ length: 11 }, (_, i) => urchin(160 + (i % 6) * 150 + (i > 5 ? 75 : 0), 960 + (i > 5 ? 110 : 0), 0.75)).join("")}</g>` +
    texto(540, 1250 - 60, "", {}) + vineta();

  const e0 = defsBase() + aguaArriba(61) + kelpArriba(62) + nutria(540, 980, 1.25, 0, "b1n0") + vineta();
  const e1 = defsBase() + aguaArriba(61) + kelpArriba(62) + `<g id="b1gira">${nutria(540, 980, 1.25, 0, "")}</g>` +
    cinta("M380 880 C 480 900, 600 860, 700 890", 30, "b1w1") + cinta("M370 1040 C 480 1060, 600 1020, 710 1050", 30, "b1w2") + vineta();
  const e6 = defsBase() + aguaArriba(61) + kelpArriba(62) + nutria(540, 980, 1.25, 0, "") + cinta("M380 880 C 480 900, 600 860, 700 890", 30) + cinta("M370 1040 C 480 1060, 600 1020, 710 1050", 30) +
    urchin(790, 760, 0.5) + vineta();

  return {
    id: "B1", fotograma: "¿POR QUÉ SE<br>ENVUELVE EN ALGAS?", tituloHasta: "L0e",
    planos: [
      { svg: e0, cam: { de: [1.0, 0, 40], a: [1.1, 0, 0] }, anim: [{ sel: "#b1n0", a: { rotation: 6, svgOrigin: "540 980", repeat: 3, yoyo: true }, dur: 1.8, ease: "sine.inOut", en: 0 }] },
      { en: "L1", svg: e1, cam: { de: [1.15, 0, -20], a: [1.3, 0, -40] }, anim: [
        { sel: "#b1gira", de: { rotation: 0 }, a: { rotation: 360, svgOrigin: "540 980" }, en: 0.2, dur: 2.2, ease: "power2.inOut" },
        { sel: "#b1w1 path, #b1w2 path", de: { strokeDasharray: 400, strokeDashoffset: 400 }, a: { strokeDashoffset: 0 }, en: "enredan", dur: 1.2 }] },
      { en: "L2", svg: comparacion, cam: { de: [1.0, 0, 0], a: [1.0, 0, 0] }, anim: [
        { sel: "#b1corr", de: { opacity: 0, x: 40 }, a: { opacity: 0.85, x: -40, repeat: 6, yoyo: false }, en: "L3", dur: 1.2, ease: "none" },
        { sel: "#b1izq", a: { x: -520, rotation: 8 }, en: "L4", dur: 6, ease: "sine.in" },
        { sel: "#b1der", a: { x: -14, repeat: 7, yoyo: true }, en: "L4", dur: 0.8, ease: "sine.inOut" }] },
      { en: "L5", svg: comparacion, cam: { de: [1.0, 0, 0], a: [1.55, -380, -260], ease: "power2.inOut" } },
      { en: "L6", svg: balsa, cam: { de: [1.15, 0, 0], a: [1.0, 0, 0] }, anim: [{ sel: "#b1manos", de: { opacity: 0, scale: 0.6, svgOrigin: "572 1030" }, a: { opacity: 1, scale: 1 }, en: "patas", dur: 0.5 }] },
      { en: "L9", svg: cadena, cam: { de: [1.0, 0, 0], a: [1.04, 0, 0] }, anim: [
        { sel: "#b1c1", de: { opacity: 0 }, a: { opacity: 1 }, en: "L9", dur: 0.5 },
        { sel: "#b1c2", de: { opacity: 0 }, a: { opacity: 1 }, en: "erizos", dur: 0.5 },
        { sel: "#b1tacha", de: { opacity: 0, scale: 0.3, svgOrigin: "520 560" }, a: { opacity: 1, scale: 1 }, en: "comen+0.1", dur: 0.3 },
        { sel: "#b1c3", de: { opacity: 0 }, a: { opacity: 1 }, en: "L9+0.6", dur: 0.6 },
        { sel: "#b1barren", de: { opacity: 0 }, a: { opacity: 1 }, en: "controla", dur: 0.8 }] },
      { en: "L11", svg: e6, cam: { de: [1.35, 0, -60], a: [1.0, 0, 0] } },
    ],
    rotulos: [
      { en: "kelp", hasta: "L2", texto: "Kelp · alga gigante" },
      { en: "L5", hasta: "L6", texto: "Anclado al fondo", estilo: "dato" },
      { en: "balsas", hasta: "L8e", texto: "Balsa · grupo de nutrias", estilo: "sci" },
      { en: "L9+0.3", hasta: "L10e+0.4", texto: "Nutria → erizos → kelp", estilo: "dato" },
    ],
    sfx: [["whoosh2", "L1"], ["whoosh", "L2"], ["whoosh2", "L6"], ["whoosh2", "L9"]],
  };
};
