import { defsBase, vineta, fondo, motas, ondas, causticas, bandeado, flecha, texto, pez } from "../../motor/arte.mjs";

const ARENA = ["#5d574e", "#a49d90", "#c9c2b3", "#3f3a33"];
const brazoI = ["M510 860 C 420 800, 360 900, 270 840 S 120 760, 40 820", "M510 860 C 420 920, 360 800, 270 860 S 120 900, 40 800"];
const brazoD = ["M570 870 C 660 930, 720 830, 810 890 S 960 970, 1040 900", "M570 870 C 660 810, 720 930, 810 870 S 960 830, 1040 950"];
const ondula = (cls, alt, en = 0, rep = 9, dur = 1.3) => ({ sel: "." + cls + "-d", a: { attr: { d: alt }, repeat: rep, yoyo: true }, dur, ease: "sine.inOut", en });

function arenaArriba(seed) {
  return fondo("#8d877c", "#6b655b") + ondas(seed, 22, 0, 1920, "rgba(255,255,255,.07)", 10) + ondas(seed + 1, 22, 20, 1940, "rgba(0,0,0,.08)", 6) +
    motas(seed, 1400, [0, 0, 1080, 1920], ARENA, 1.2, 4.5) + causticas(seed, 16, [0, 0, 1080, 1920], 0.1);
}
const agujero = (x, y, rx = 78, ry = 56) => `<ellipse cx="${x}" cy="${y + 8}" rx="${rx + 22}" ry="${ry + 18}" fill="#000" opacity=".25" filter="url(#blur8)"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#15120f"/><ellipse cx="${x}" cy="${y - 10}" rx="${rx - 14}" ry="${ry - 18}" fill="#070605"/>`;
const ojo = (x, y, s = 1, idd = "") => `<g ${idd ? `id="${idd}"` : ""} transform="translate(${x} ${y}) scale(${s})"><path d="M-70 20 Q -60 -48 0 -52 Q 60 -48 70 20 Z" fill="#8a5a44"/>${motas(9, 30, [-60, -45, 120, 60], ["#5c3a2b", "#b07a5c"], 2, 6, [0.4, 0.8])}<ellipse cx="0" cy="-12" rx="26" ry="20" fill="#e8d9a8"/><rect x="-20" y="-16" width="40" height="8" rx="4" fill="#111"/></g>`;

function escenaArriba(k, conOjo = false) {
  const a = "a1i" + k, b = "a1d" + k;
  return { svg: defsBase() + arenaArriba(7) + agujero(540, 865) + (conOjo ? ojo(540, 850, 0.9, "a1ojo" + k) : "") + bandeado(a, brazoI[0]) + bandeado(b, brazoD[0]) + vineta(), a, b };
}

export default (T) => {
  const e0 = escenaArriba(0), e1 = escenaArriba(1), e2 = escenaArriba(2, true), e7 = escenaArriba(7, true);
  // corte lateral de la madriguera
  const corte = defsBase() + fondo("#0f4c5c", "#0b2c38") + causticas(3, 10, [0, 300, 1080, 500], 0.12) +
    `<rect y="820" width="1080" height="1100" fill="#8c806b"/>` + ondas(4, 10, 860, 1900, "rgba(0,0,0,.08)", 18) + motas(5, 700, [0, 820, 1080, 1100], ARENA, 1.5, 4) +
    `<path d="M480 820 C 470 900, 520 930, 470 990 C 430 1050, 520 1130, 640 1100 C 760 1070, 720 960, 620 950 C 590 948, 580 900, 600 820 Z" fill="#191410"/>` +
    `<g opacity=".95">${[[-1, 0], [-0.6, 1], [-0.2, 2], [0.2, 3], [0.6, 4], [1, 5]].map(([k, i]) => `<path d="M600 1020 q ${30 * k} 40 ${70 * k} 50 t ${40 * k} -30" fill="none" stroke="#9ca3af" stroke-width="15" stroke-linecap="round"/>`).join("")}</g>` +
    `<ellipse cx="600" cy="1000" rx="66" ry="46" fill="#8a5a44"/><ellipse cx="575" cy="985" rx="16" ry="12" fill="#e8d9a8"/><rect x="563" y="982" width="24" height="5" rx="2" fill="#111"/>` +
    bandeado("a1c1", "M520 815 C 440 800, 380 830, 290 810 S 140 790, 40 812", { w: 34, banda: 26 }) + bandeado("a1c2", "M580 815 C 660 800, 720 830, 810 810 S 960 790, 1050 812", { w: 34, banda: 26 }) +
    flecha(150, 720, 40, 720, "#ffd166", 9) + flecha(930, 720, 1040, 720, "#ffd166", 9) +
    texto(270, 1110, "6 dentro", { size: 46, color: "#e5e7eb" }) + texto(540, 690, "2 fuera", { size: 46, color: "#ffd166" }) + vineta();
  // pantalla partida serpiente / pulpo
  const partida = defsBase() + fondo("#145e72", "#0d3a48") + causticas(11, 10, [0, 300, 1080, 480], 0.14) +
    `<rect y="780" width="1080" height="1140" fill="#8d877c"/>` + motas(12, 900, [0, 780, 1080, 1140], ARENA, 1.2, 4) + `<rect y="770" width="1080" height="14" fill="#0b1220" opacity=".8"/>` +
    bandeado("a1s", "M150 560 C 290 470, 410 650, 550 560 S 810 470, 900 560", { w: 52, claro: "#d9dde3", oscuro: "#14161a", banda: 34 }) +
    `<ellipse cx="120" cy="568" rx="52" ry="32" fill="#1d2127" transform="rotate(-25 120 568)"/><circle cx="100" cy="552" r="6" fill="#e5e7eb"/>` +
    `<path d="M890 540 C 960 520, 1010 540, 1000 580 C 990 610, 930 600, 890 585 Z" fill="#d9dde3" stroke="#14161a" stroke-width="10"/>` +
    agujero(540, 975, 62, 44) + bandeado("a1p", "M515 975 C 430 920, 350 1030, 230 970 S 90 920, 20 960", { w: 40 }) + bandeado("a1q", "M565 975 C 650 1030, 730 920, 850 980 S 990 1030, 1060 990", { w: 40 }) +
    texto(540, 720, "serpiente marina", { size: 38, color: "#e0f2fe", peso: 700 }) + texto(540, 880, "pulpo mimético", { size: 38, color: "#1f2937", peso: 700 }) + vineta();
  // vista lateral con damiselas
  const lateral = defsBase() + fondo("#155e70", "#0b2a35") + causticas(21, 14, [0, 200, 1080, 700], 0.16) +
    `<path d="M0 990 Q 270 960 540 985 T 1080 980 V 1920 H 0 Z" fill="#988a72"/>` + motas(22, 600, [0, 980, 1080, 940], ARENA, 1.5, 4) +
    `<ellipse cx="430" cy="1000" rx="70" ry="20" fill="#120f0c"/>` + ojo(430, 990, 0.55) +
    bandeado("a1l1", "M400 1000 C 330 985, 260 1020, 160 995 S 40 980, -30 995", { w: 30, banda: 22 }) + bandeado("a1l2", "M460 1000 C 540 985, 620 1020, 720 995 S 860 980, 960 1000", { w: 30, banda: 22 }) +
    `<g id="a1dam">${pez(1150, 640, 0.9, { cuerpo: "#2563eb", cola: "#fde047" })}${pez(1260, 720, 0.75, { cuerpo: "#1d4ed8", cola: "#fde047" })}${pez(1210, 820, 0.85, { cuerpo: "#2563eb", cola: "#fde047" })}${pez(1330, 600, 0.7, { cuerpo: "#3b82f6", cola: "#fde047" })}</g>` + vineta();
  // otros disfraces
  const lenguado = `<g transform="translate(300 560)"><ellipse rx="190" ry="95" fill="#a07c5a"/>${[-120, -60, 0, 60, 120].map((x) => `<rect x="${x - 14}" y="-95" width="28" height="190" fill="#3b2a1c" opacity=".75"/>`).join("")}<ellipse rx="190" ry="95" fill="none" stroke="#e7d3b5" stroke-width="16" stroke-dasharray="6 10"/><circle cx="-130" cy="-24" r="10" fill="#111"/><circle cx="-112" cy="-40" r="10" fill="#111"/><path d="M180 0 L 240 -40 L 240 40 Z" fill="#a07c5a"/></g>`;
  const pulpoPlano = `<g transform="translate(790 560)"><path d="M-150 0 C -120 -90, 80 -90, 140 0 C 80 90, -120 90, -150 0 Z" fill="#9b7350"/>${[-90, -30, 30, 90].map((x) => `<rect x="${x - 12}" y="-70" width="24" height="140" fill="#2e2015" opacity=".7"/>`).join("")}${bandeado("a1x", "M130 -10 C 190 -20, 230 10, 280 -5", { w: 14, banda: 12, sombra: false })}${bandeado("a1y", "M130 10 C 190 20, 230 -5, 280 15", { w: 14, banda: 12, sombra: false })}<ellipse cx="-110" cy="-30" rx="14" ry="10" fill="#e8d9a8"/></g>`;
  const leon = `<g transform="translate(300 980)">${[-70, -50, -30, -10, 10, 30].map((a) => `<path d="M0 0 L ${210 * Math.cos((a - 90) * Math.PI / 180)} ${210 * Math.sin((a - 90) * Math.PI / 180) * 0.8}" stroke="#f8fafc" stroke-width="7"/>`).join("")}<path d="M-150 0 C -110 -70, 90 -70, 150 0 C 90 70, -110 70, -150 0 Z" fill="#b91c1c"/>${[-100, -60, -20, 20, 60, 100].map((x) => `<rect x="${x - 9}" y="-60" width="18" height="120" fill="#fef2f2" opacity=".9"/>`).join("")}<path d="M140 0 L 210 -46 L 210 46 Z" fill="#b91c1c"/><circle cx="-110" cy="-12" r="9" fill="#111"/>${[150, 180, 210].map((a) => `<path d="M-20 40 L ${-20 + 170 * Math.cos(a * Math.PI / 180)} ${40 + 120 * Math.sin(a * Math.PI / 180) + 60}" stroke="#fecaca" stroke-width="8"/>`).join("")}</g>`;
  const pulpoAbierto = `<g transform="translate(790 980)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => bandeado("a1r" + i, `M0 0 L ${200 * Math.cos(a * Math.PI / 180)} ${150 * Math.sin(a * Math.PI / 180)}`, { w: 16, banda: 14, sombra: false })).join("")}<ellipse rx="56" ry="44" fill="#8a5a44"/><ellipse cx="-12" cy="-10" rx="13" ry="10" fill="#e8d9a8"/></g>`;
  const disfraces = defsBase() + fondo("#145e72", "#0d3a48") + `<rect y="780" width="1080" height="1140" fill="#8d877c" opacity=".0"/>` + causticas(31, 14, [0, 300, 1080, 900], 0.12) +
    `<rect x="40" y="360" width="1000" height="400" rx="40" fill="#c9bfa8" opacity=".9"/>` + `<rect x="40" y="790" width="1000" height="380" rx="40" fill="#0f3440" opacity=".9"/>` +
    lenguado + pulpoPlano + leon + pulpoAbierto + texto(300, 720, "lenguado", { size: 34, color: "#3b2a1c", peso: 700 }) + texto(790, 720, "pulpo", { size: 34, color: "#3b2a1c", peso: 700 }) +
    texto(300, 1150, "pez león", { size: 34, color: "#e0f2fe", peso: 700 }) + texto(790, 1150, "pulpo", { size: 34, color: "#e0f2fe", peso: 700 }) + vineta();

  return {
    id: "A1", fotograma: "¿SERPIENTE…<br>O NO?", tituloHasta: "L0e",
    planos: [
      { svg: e0.svg, cam: { de: [1.95, 400, 40], a: [1.75, 370, 20] }, anim: [ondula(e0.a, brazoI[1]), ondula(e0.b, brazoD[1])] },
      { en: "L1", svg: e1.svg, cam: { de: [2.7, 640, -30], a: [2.45, 560, -30] }, anim: [ondula(e1.a, brazoI[1]), ondula(e1.b, brazoD[1])] },
      { en: "L2", svg: e2.svg, cam: { de: [1.8, 380, 0], a: [1.0, 0, 0], ease: "power2.inOut" }, anim: [ondula(e2.a, brazoI[1]), ondula(e2.b, brazoD[1]), { sel: "#a1ojo2", de: { opacity: 0, y: 30 }, a: { opacity: 1, y: 0 }, en: "pulpo", dur: 0.7 }] },
      { en: "L3", svg: corte, cam: { de: [1.08, 0, 30], a: [1.0, 0, 0] }, anim: [ondula("a1c1", "M520 815 C 440 830, 380 800, 290 820 S 140 830, 40 808"), ondula("a1c2", "M580 815 C 660 830, 720 800, 810 820 S 960 830, 1050 808")] },
      { en: "L5", svg: partida, cam: { de: [1.0, 0, 0], a: [1.05, 0, 0] }, anim: [ondula("a1s", "M150 560 C 290 650, 410 470, 550 560 S 810 650, 900 560", 0, 10, 1.1), ondula("a1p", "M515 975 C 430 1030, 350 920, 230 980 S 90 1030, 20 960", 0, 10, 1.1), ondula("a1q", "M565 975 C 650 920, 730 1030, 850 970 S 990 920, 1060 1000", 0, 10, 1.1)] },
      { en: "L7", svg: lateral, cam: { de: [1.3, 60, -110], a: [1.42, 40, -140] }, anim: [{ sel: "#a1dam", de: { x: 0 }, a: { x: -420 }, en: 0.2, dur: 3.2, ease: "sine.out" }, { sel: "#a1dam", a: { x: 300 }, en: "depredador", dur: 0.9, ease: "power3.in" }, ondula("a1l1", "M400 1000 C 330 1015, 260 985, 160 1005 S 40 1015, -30 995"), ondula("a1l2", "M460 1000 C 540 1015, 620 985, 720 1005 S 860 1015, 960 995")] },
      { en: "L9", svg: disfraces, cam: { de: [1.0, 0, 0], a: [1.04, 0, 0] } },
      { en: "L10", svg: e7.svg, cam: { de: [1.05, 0, 0], a: [1.25, 0, 0] }, anim: [ondula(e7.a, brazoI[1], 0, 2), ondula(e7.b, brazoD[1], 0, 2), { sel: "#a1i7, #a1d7", a: { scale: 0.05, opacity: 0, svgOrigin: "540 865" }, en: "amenaza", dur: 1.6, ease: "power2.in" }, { sel: "#a1ojo7", a: { opacity: 0, y: 30 }, en: "amenaza+1.2", dur: 0.5 }] },
    ],
    rotulos: [
      { en: "escamas", hasta: "L2", texto: "Sin escamas · sin cabeza" },
      { en: "pulpo", hasta: "L3-0.2", texto: "Pulpo mimético · <i>Thaumoctopus mimicus</i>", estilo: "sci" },
      { en: "bandas", hasta: "forma", texto: "Bandas ✓", estilo: "dato" },
      { en: "forma", hasta: "movimiento", texto: "Bandas ✓ · Forma ✓", estilo: "dato" },
      { en: "movimiento", hasta: "L6e", texto: "Bandas ✓ · Forma ✓ · Movimiento ✓", estilo: "dato" },
      { en: "L7", hasta: "L8e", texto: "Norman, Finn y Tregenza (2001)", estilo: "sci" },
    ],
    sfx: [["whoosh", "L2"], ["whoosh2", "L3"], ["whoosh2", "L5"], ["whoosh2", "L9"]],
  };
};
