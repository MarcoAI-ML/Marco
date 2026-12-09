import { defsBase, vineta, fondo, motas, causticas, flecha, texto } from "../../motor/arte.mjs";

const cara = (idc = "") => `<g ${idc ? `id="${idc}"` : ""}>
<path d="M300 760 L 210 330 Q 360 420 470 640 Z" fill="#4a382b"/><path d="M310 720 L 250 420 Q 350 480 430 640 Z" fill="#c98f8a"/>
<path d="M780 760 L 870 330 Q 720 420 610 640 Z" fill="#4a382b"/><path d="M770 720 L 830 420 Q 730 480 650 640 Z" fill="#c98f8a"/>
<ellipse cx="540" cy="900" rx="300" ry="290" fill="#5b4636"/>${motas(71, 260, [260, 640, 560, 540], ["#3d2e23", "#7a604b"], 2, 5, [0.3, 0.6])}
<ellipse cx="540" cy="1010" rx="150" ry="120" fill="#7a604b"/><path d="M500 975 q 40 -40 80 0 q -40 30 -80 0 Z" fill="#2a1d15"/>
<path d="M490 1060 q 50 30 100 0" stroke="#2a1d15" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M505 1062 l 6 22 l 8 -20 M575 1062 l -6 22 l -8 -20" fill="#f5f5f4"/>
<g id="${idc}ojos"><circle cx="425" cy="860" r="44" fill="#0b0705"/><circle cx="655" cy="860" r="44" fill="#0b0705"/><circle cx="410" cy="842" r="14" fill="#fff" opacity=".9"/><circle cx="640" cy="842" r="14" fill="#fff" opacity=".9"/><circle cx="440" cy="880" r="6" fill="#fff" opacity=".5"/><circle cx="670" cy="880" r="6" fill="#fff" opacity=".5"/></g></g>`;
const ala = (lado) => { const s = lado; return `<path d="M0 0 C ${s * 60} -60, ${s * 160} -110, ${s * 260} -90 L ${s * 230} -40 Q ${s * 200} -10 ${s * 170} -30 Q ${s * 140} 0 ${s * 110} -20 Q ${s * 80} 10 ${s * 40} 10 Z" fill="#1a1410"/>`; };
const murcielago = (x, y, s = 1, idm = "", col = "#241a14", alaC = "#1a1410") => `<g ${idm ? `id="${idm}"` : ""}><g transform="translate(${x} ${y}) scale(${s})"><g class="alas">${ala(1)}${ala(-1)}</g><ellipse cx="0" cy="0" rx="24" ry="40" fill="#241a14"/><circle cx="0" cy="-42" r="20" fill="#241a14"/><path d="M-14 -54 l -6 -26 l 16 14 Z M14 -54 l 6 -26 l -16 14 Z" fill="#241a14"/></g></g>`;
const polilla = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-26" cy="-6" rx="34" ry="22" fill="#d6cbb5" transform="rotate(-20 -26 -6)"/><ellipse cx="26" cy="-6" rx="34" ry="22" fill="#d6cbb5" transform="rotate(20 26 -6)"/><ellipse cx="-20" cy="16" rx="20" ry="14" fill="#c2b59b"/><ellipse cx="20" cy="16" rx="20" ry="14" fill="#c2b59b"/><ellipse rx="8" ry="26" fill="#8b7d63"/></g>`;
const noche = (seed) => fondo("#0b1430", "#1d2b52") + `<circle cx="820" cy="380" r="70" fill="#f8f3dc"/><circle cx="820" cy="380" r="140" fill="#f8f3dc" opacity=".12" filter="url(#blur20)"/>` +
  motas(seed, 120, [0, 100, 1080, 800], ["#fff"], 1, 2.6, [0.3, 0.9]) +
  `<rect y="1250" width="1080" height="670" fill="#05070f"/><path d="M0 1260 ${Array.from({ length: 28 }, (_, i) => `L ${i * 40 + 20} ${1180 - ((i * 37) % 7) * 18 - (i % 3) * 20} L ${i * 40 + 40} 1260`).join(" ")} L 1080 1260 Z" fill="#05070f"/>` +
  `<rect y="1150" width="1080" height="60" fill="#f59e0b" opacity=".18" filter="url(#blur20)"/>`;
const ondasEco = (cx, cy, n, color, idp, sentido = 0) => `<g id="${idp}">${Array.from({ length: n }, (_, i) => `<path class="${idp}-a" d="M ${cx} ${cy - 60} A 60 60 0 0 1 ${cx} ${cy + 60}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" transform="rotate(${sentido} ${cx} ${cy})" opacity="0"/>`).join("")}</g>`;
const pulsosAnim = (idp, cx, cy, en, n = 4, dist = 380, rep = 3) => Array.from({ length: n }, (_, i) => ({ sel: `#${idp} path:nth-child(${i + 1})`, de: { opacity: 0.95, x: 0, scale: 0.6, svgOrigin: `${cx} ${cy}` }, a: { opacity: 0, x: dist, scale: 1.6, repeat: rep, repeatDelay: 0.2 }, en: typeof en === "number" ? en + i * 0.25 : `${en}+${(i * 0.25).toFixed(2)}`, dur: 1.1, ease: "none" }));

export default (T) => {
  const cerca = defsBase() + fondo("#2a211b", "#120d0a") + cara("c1cara") + vineta();
  const cielo = defsBase() + noche(81) + murcielago(300, 760, 1.2, "c1bat") + polilla(800, 700, 1.1) + ondasEco(360, 740, 4, "#60a5fa", "c1ida") + ondasEco(760, 705, 3, "#fb923c", "c1vuelta", 180) + vineta();
  const capas = defsBase() + noche(82) + murcielago(240, 860, 0.9, "c1bat2") + polilla(560, 820, 0.8) +
    `<circle cx="560" cy="820" r="120" fill="none" stroke="#60a5fa" stroke-width="6" stroke-dasharray="14 14"/><circle cx="560" cy="820" r="180" fill="none" stroke="#60a5fa" stroke-width="4" stroke-dasharray="10 16" opacity=".6"/>` +
    `<g id="c1vista">${flecha(300, 820, 900, 1150, "#fde68a", 7)}<g transform="translate(960 1060)"><ellipse rx="56" ry="32" fill="#fde68a"/><circle r="20" fill="#0b1430"/></g></g>` +
    texto(560, 640, "oído: cerca", { size: 42, color: "#93c5fd" }) + `<g id="c1lejos">${texto(860, 980, "vista: lejos", { size: 42, color: "#fde68a" })}</g>` + vineta();
  const zorro = defsBase() + fondo("#f59e0b", "#7c2d12") + `<circle cx="540" cy="1200" r="220" fill="#fde68a" opacity=".5" filter="url(#blur50)"/>` +
    `<path d="M0 330 C 300 300, 700 360, 1080 320" stroke="#1c1917" stroke-width="40" fill="none"/>` +
    `<g id="c1zorro" transform="translate(540 330)"><path d="M-30 0 L -30 60 M30 0 L 30 60" stroke="#1c1917" stroke-width="12"/><path d="M-170 70 C -190 300, -110 520, 0 560 C 110 520, 190 300, 170 70 Q 0 120 -170 70 Z" fill="#292524"/>` +
    `<ellipse cx="0" cy="330" rx="110" ry="190" fill="#78350f"/><g transform="translate(0 600) scale(1 -1)"><ellipse cx="0" cy="40" rx="78" ry="70" fill="#92400e"/><path d="M-50 70 l -20 60 l 40 -30 Z M50 70 l 20 60 l -40 -30 Z" fill="#78350f"/><path d="M0 -60 C -30 -30 -30 10 0 10 C 30 10 30 -30 0 -60 Z" fill="#78350f"/><circle cx="-30" cy="36" r="20" fill="#0b0705"/><circle cx="30" cy="36" r="20" fill="#0b0705"/><circle cx="-36" cy="42" r="6" fill="#fff"/><circle cx="24" cy="42" r="6" fill="#fff"/></g></g>` +
    `<g transform="translate(860 520)"><circle r="40" fill="#be123c"/><circle cx="56" cy="20" r="36" fill="#9f1239"/><path d="M10 -40 q 10 -50 50 -70" stroke="#365314" stroke-width="8" fill="none"/></g>` + vineta();
  const cueva = defsBase() + fondo("#1c1917", "#0c0a09") + `<path d="M0 0 H 1080 V 300 C 800 420, 300 380, 0 300 Z" fill="#292524"/><path d="M0 1920 V 1300 C 300 1200, 800 1260, 1080 1320 V 1920 Z" fill="#292524"/>` +
    motas(91, 200, [0, 0, 1080, 360], ["#44403c", "#57534e"], 3, 10) + `<g opacity=".25">${[200, 380, 560, 760, 940].map((x) => `<path d="M${x} 300 l 20 120 l 20 -120 Z" fill="#78716c"/>`).join("")}</g>` +
    murcielago(420, 820, 1.6, "c1egip").replaceAll("#241a14", "#8a6a50").replaceAll("#1a1410", "#5b4636") + `<circle cx="404" cy="760" r="7" fill="#fde68a"/><circle cx="436" cy="760" r="7" fill="#fde68a"/>` + ondasEco(450, 790, 4, "#fde68a", "c1clic", -20) + vineta();
  const retina = defsBase() + fondo("#111827", "#030712") +
    `<circle cx="600" cy="820" r="300" fill="#1f2937" stroke="#d1d5db" stroke-width="14"/><ellipse cx="320" cy="820" rx="40" ry="110" fill="#93c5fd" opacity=".5"/>` +
    `<path d="M600 520 A 300 300 0 0 1 600 1120" fill="none" stroke="#f472b6" stroke-width="40" opacity=".6"/>` +
    Array.from({ length: 14 }, (_, i) => { const a = (-60 + i * 9) * Math.PI / 180; const x = 600 + 270 * Math.cos(a), y = 820 + 270 * Math.sin(a); return i % 3 === 0 ? `<g id="c1cono${i}"><path d="M${x} ${y} l ${-28 * Math.cos(a)} ${-28 * Math.sin(a)}" stroke="#a78bfa" stroke-width="16" stroke-linecap="round"/></g>` : `<path d="M${x} ${y} l ${-40 * Math.cos(a)} ${-40 * Math.sin(a)}" stroke="#9ca3af" stroke-width="8" stroke-linecap="round"/>`; }).join("") +
    `<g id="c1uv"><path d="M -40 760 L 330 800" stroke="#8b5cf6" stroke-width="26" opacity=".8" stroke-linecap="round"/><path d="M330 800 L 860 860" stroke="#8b5cf6" stroke-width="18" opacity=".6" stroke-dasharray="16 12"/></g>` +
    texto(600, 1170, "", {}) + vineta();

  return {
    id: "C1", fotograma: "¿CIEGOS?<br>NO.", tituloHasta: "No",
    planos: [
      { svg: cerca, cam: { de: [1.0, 0, 0], a: [2.4, 230, 10], ease: "power2.in" } },
      { en: "L1", svg: cielo, cam: { de: [1.15, 60, 0], a: [1.0, 0, 0] }, anim: [{ sel: "#c1bat .alas", de: { scaleY: 1, transformOrigin: "50% 90%" }, a: { scaleY: 0.35, repeat: 40, yoyo: true }, dur: 0.18, ease: "sine.inOut", en: 0 }, { sel: "#c1bat", de: { x: -100, y: 30 }, a: { x: 60, y: -10 }, en: 0, dur: 9, ease: "none" }] },
      { en: "L2", svg: cielo, cam: { de: [1.0, 0, 0], a: [1.08, -40, 0] }, anim: [...pulsosAnim("c1ida", 360, 740, "agudos", 4, 360, 3), ...pulsosAnim("c1vuelta", 760, 705, "eco", 3, -360, 2), { sel: "#c1bat .alas", de: { scaleY: 1, transformOrigin: "50% 90%" }, a: { scaleY: 0.35, repeat: 40, yoyo: true }, dur: 0.18, ease: "sine.inOut", en: 0 }] },
      { en: "L3", svg: capas, cam: { de: [1.25, 140, 40], a: [1.0, 0, 0], ease: "power2.inOut" }, anim: [{ sel: "#c1vista, #c1lejos", de: { opacity: 0 }, a: { opacity: 1 }, en: "L5", dur: 0.6 }, { sel: "#c1bat2 .alas", de: { scaleY: 1, transformOrigin: "50% 90%" }, a: { scaleY: 0.35, repeat: 60, yoyo: true }, dur: 0.18, ease: "sine.inOut", en: 0 }] },
      { en: "L6", svg: zorro, cam: { de: [1.0, 0, 0], a: [1.12, 0, 40] }, anim: [{ sel: "#c1zorro", de: { rotation: -3, svgOrigin: "540 330" }, a: { rotation: 3, repeat: 5, yoyo: true }, dur: 1.6, ease: "sine.inOut", en: 0 }] },
      { en: "L8", svg: cueva, cam: { de: [1.0, 0, 0], a: [1.12, -40, 0] }, anim: [...pulsosAnim("c1clic", 450, 790, "chasquea", 4, 320, 4), { sel: "#c1egip .alas", de: { scaleY: 1, transformOrigin: "50% 90%" }, a: { scaleY: 0.35, repeat: 60, yoyo: true }, dur: 0.2, ease: "sine.inOut", en: 0 }] },
      { en: "L9", svg: cerca.replaceAll('id="c1cara', 'id="c1carb'), cam: { de: [1.6, 0, -40], a: [2.0, 230, 10] } },
      { en: "L10", svg: retina, cam: { de: [1.08, 0, 0], a: [1.0, 0, 0] }, anim: [{ sel: "#c1uv", de: { opacity: 0, x: -200 }, a: { opacity: 1, x: 0 }, en: "ultravioleta", dur: 0.8 }] },
    ],
    rotulos: [
      { en: "ecolocalización", hasta: "L2e", texto: "Ecolocalización", estilo: "dato" },
      { en: "L5", hasta: "L5e+0.3", texto: "Oído: cerca · Vista: lejos" },
      { en: "zorros", hasta: "L7e", texto: "Zorro volador · come fruta", estilo: "sci" },
      { en: "egipcio", hasta: "L8e", texto: "Murciélago egipcio de la fruta", estilo: "sci" },
      { en: "colores", hasta: "L10e+1", texto: "Algunos: ciertos colores y UV", estilo: "dato" },
    ],
    sfx: [["whoosh2", "L1"], ["whoosh2", "L3"], ["whoosh", "L6"], ["whoosh2", "L8"], ["whoosh2", "L10"]],
  };
};
