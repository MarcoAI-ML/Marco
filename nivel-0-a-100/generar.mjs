#!/usr/bin/env node
// Generador del vídeo «De nivel 0 a nivel 100».
// Lee palabras.json (texto del guion + tiempos de la voz) y escribe la composición de HyperFrames:
//   index.html, compositions/mundo.html (mundo + cámara + personajes) y compositions/subs.html (subtítulos).
// Uso: node generar.mjs [--hasta 8] [--sin-subs]
import fs from "node:fs";
import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SIN_SUBS = args.includes("--sin-subs");

// ---------- tiempos de la voz ----------
const W = JSON.parse(fs.readFileSync("palabras.json", "utf8"));
const norm = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
const VOZ_DUR = parseFloat(execSync("ffprobe -v error -show_entries format=duration -of csv=p=0 assets/voz.wav").toString());
const DUR = +(arg("--hasta") ? Math.min(+arg("--hasta"), VOZ_DUR) : VOZ_DUR).toFixed(3);

// P("palabra", n): cuándo EMPIEZA la n-ésima vez que se dice esa palabra
function P(word, n = 1) {
  const k = norm(word); let c = 0;
  for (const w of W) if (norm(w.text) === k && ++c === n) return w.start;
  throw new Error(`No encuentro «${word}» (vez ${n}) en la voz: ¿cambió el guion?`);
}
// P tras otra palabra: primera vez que se dice `word` después del instante t0
function Pd(word, t0) { const k = norm(word); for (const w of W) if (w.start >= t0 - 1e-6 && norm(w.text) === k) return w.start; throw new Error(`No encuentro «${word}» después de ${t0}s`); }

// ---------- momentos clave (todo pegado a la voz) ----------
const C = {};
C.nivel0 = P("nivel", 1); C.cero = P("cero", 1);
C.sin1 = P("sin", 1); C.fuerza = P("fuerza"); C.dinero = P("dinero"); C.nadie = P("nadie", 1);
C.asi = P("así", 1); C.leo = P("leo", 1);
C.hasta = P("hasta"); C.abre = P("abre"); C.puerta = P("puerta", 1);
C.mazmorra1 = P("mazmorra", 1); C.uno = P("uno"); C.pereza = P("pereza");
C.end = DUR;

// ---------- coreografía (datos que lee el motor) ----------
const LEO0 = [820, 1150], DOOR = [1480, 1150];
const D1 = { x: 560, y: 2150, w: 880, h: 1000 };

const CAM_KEYS = [ // [t, cx, cy, escala]
  [0, 1000, 880, 1.15],
  [C.sin1, 1000, 900, 1.15],
  [C.sin1 + 0.7, 1060, 900, 1.0],
  [C.asi, 1050, 900, 1.0],
  [C.asi + 0.7, 860, 880, 1.3],
  [C.hasta, 870, 880, 1.3],
  [C.hasta + 0.9, 1150, 960, 0.95],
  [C.mazmorra1, 1170, 960, 0.95],
  [C.mazmorra1 + 0.85, 1000, 2470, 1.0],
];
const SHAKES = [[0.24, 16, 0.35], [C.cero, 9, 0.3], [C.puerta + 0.3, 6, 0.3]];
const LEVEL_KEYS = [[0, 0]];
const LEO_START = LEO0;
const LEO_MOVES = [[C.puerta + 0.45, C.mazmorra1 + 0.35, DOOR[0], DOOR[1] - 4, (x) => x]].map((m) => m.slice(0, 4));
const LEO_FACE = [[0, 1]];
const LEO_SLOUCH = [[0, 1], [C.leo, 1], [C.leo + 0.5, 0.45], [C.puerta, 0.45], [C.puerta + 0.4, 0]];
const LEO_OP = [[0, 1], [C.mazmorra1 + 0.1, 1], [C.mazmorra1 + 0.4, 0]];

// el camino: Leo -> puerta -> mazmorra 1 (segmentos con su longitud para saber qué fracción dibujar)
const SEG = [
  { d: `M ${LEO0[0]} ${LEO0[1]} L ${DOOR[0]} ${DOOR[1]}`, p: [LEO0, DOOR] },
  { d: `C ${DOOR[0] + 260} ${DOOR[1] + 500}, 1000 ${D1.y - 560}, 1000 ${D1.y}`, p: [DOOR, [DOOR[0] + 260, DOOR[1] + 500], [1000, D1.y - 560], [1000, D1.y]] },
];
const segLen = (s) => { if (s.p.length === 2) return Math.hypot(s.p[1][0] - s.p[0][0], s.p[1][1] - s.p[0][1]); let L = 0, prev = s.p[0]; for (let i = 1; i <= 60; i++) { const t = i / 60, m = 1 - t; const q = [0, 1].map((k) => m * m * m * s.p[0][k] + 3 * m * m * t * s.p[1][k] + 3 * m * t * t * s.p[2][k] + t * t * t * s.p[3][k]); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; } return L; };
const lens = SEG.map(segLen), total = lens.reduce((a, b) => a + b, 0);
const frac = (i) => lens.slice(0, i + 1).reduce((a, b) => a + b, 0) / total;
const PATH_D = SEG.map((s) => s.d).join(" ");
const PATH_KEYS = [[0, 0], [C.puerta + 0.45, 0], [C.mazmorra1, frac(0)], [C.mazmorra1 + 0.85, frac(1)]];

// ---------- iconos (Phosphor) ----------
const icon = (name, color, size) => fs.readFileSync(`assets/icons/${name}-fill.svg`, "utf8")
  .replace("<svg ", `<svg width="${size}" height="${size}" style="color:${color};flex:none" `);

// ---------- personaje SVG ----------
function personaje(id, { skin = "#f2c6a0", hair = "#2b1d14", hood = "#6b7280", hoodD = "#4b5563", pants = "#1f2937", shoe = "#e5e7eb" } = {}) {
  return `<g id="${id}" style="--hood:${hood};--hoodD:${hoodD}">
  <ellipse cx="0" cy="4" rx="95" ry="16" fill="#000" opacity=".55"/>
  <g class="aura" style="opacity:0"><ellipse cx="0" cy="-240" rx="190" ry="300" fill="url(#auraG)"/></g>
  <g class="body">
    <g class="legB"><rect x="-42" y="-190" width="40" height="180" rx="20" fill="${pants}"/><path d="M-50,-16 h50 a12,12 0 0 1 12,12 v8 h-62 z" fill="${shoe}"/></g>
    <g class="armB"><rect x="-80" y="-334" width="38" height="152" rx="19" style="fill:var(--hoodD)"/><circle cx="-61" cy="-178" r="21" fill="${skin}"/></g>
    <g class="legF"><rect x="2" y="-190" width="40" height="180" rx="20" fill="${pants}"/><path d="M0,-16 h52 a12,12 0 0 1 12,12 v8 h-64 z" fill="${shoe}"/></g>
    <g class="torso"><rect x="-78" y="-352" width="156" height="192" rx="50" style="fill:var(--hood)"/>
      <rect x="-46" y="-242" width="92" height="40" rx="14" fill="#000" opacity=".15"/>
      <path d="M-20,-340 v40 M20,-340 v40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>
    <g class="armF"><rect x="42" y="-334" width="38" height="152" rx="19" style="fill:var(--hoodD)"/><circle cx="61" cy="-178" r="21" fill="${skin}"/></g>
    <g class="head">
      <rect x="-18" y="-366" width="36" height="32" fill="${skin}"/>
      <circle cx="-70" cy="-416" r="15" fill="${skin}"/>
      <circle cx="0" cy="-420" r="74" fill="${skin}"/>
      <path d="M-78,-424 C-86,-512 72,-534 82,-436 C66,-474 26,-484 -6,-474 C-30,-494 -62,-472 -78,-424 Z" fill="${hair}"/>
      <circle cx="-40" cy="-392" r="11" fill="#ef8f8f" opacity=".35"/><circle cx="44" cy="-392" r="11" fill="#ef8f8f" opacity=".35"/>
      <g class="eyes"><ellipse cx="-24" cy="-420" rx="10" ry="14" fill="#111"/><ellipse cx="28" cy="-420" rx="10" ry="14" fill="#111"/>
        <circle cx="-21" cy="-425" r="3.5" fill="#fff"/><circle cx="31" cy="-425" r="3.5" fill="#fff"/></g>
      <path class="browL" d="M-40,-450 L-10,-450" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>
      <path class="browR" d="M12,-450 L42,-450" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>
      <path class="mouth" d="M-17,-382 L17,-382" stroke="#3b1d12" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
  </g>
</g>`;
}

// ---------- mundo ----------
const embers = Array.from({ length: 26 }, (_, i) => `<div class="ember" id="ember-${i}"></div>`).join("");
const mundoHTML = `<template>
<style>
  #root { position:absolute; inset:0; overflow:hidden; background:#07080c; font-family:Inter, sans-serif; }
  #mundo-w { position:absolute; inset:0; }
  #glow { position:absolute; inset:0; background: radial-gradient(120% 45% at 50% 108%, rgba(124,58,237,.55), rgba(124,58,237,.12) 55%, transparent 75%); }
  #grid { position:absolute; left:0; top:0; width:1260px; height:2100px; background-image: linear-gradient(rgba(255,255,255,.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.05) 2px, transparent 2px); background-size:90px 90px; }
  .ember { position:absolute; left:0; top:0; width:6px; height:6px; border-radius:50%; background:#fbbf24; box-shadow:0 0 12px 4px rgba(251,191,36,.6); }
  #cam { position:absolute; left:0; top:0; width:10px; height:10px; transform-origin:0 0; }
  #cam > * { position:absolute; }
  #zero-mon { left:610px; top:240px; font-size:1050px; line-height:1; font-weight:900; color:transparent; -webkit-text-stroke:8px rgba(239,68,68,.13); }
  .floor { height:70px; background:linear-gradient(#1a1e2b,#0d0f16); border-top:5px solid #2c3347; border-radius:14px; }
  #stats { left:1090px; top:690px; width:410px; padding:26px 30px; background:#fff; border-radius:34px; box-shadow:0 30px 60px rgba(0,0,0,.5); transform-origin:0% 100%; }
  .row { display:flex; align-items:center; gap:18px; height:100px; }
  .row .l { font-size:50px; font-weight:900; color:#0b0d14; letter-spacing:-.5px; flex:1; }
  .row .v { font-size:60px; font-weight:900; color:#ef4444; display:inline-block; }
  #world { left:0; top:0; overflow:visible; }
  #nametag { left:0; top:0; width:220px; text-align:center; padding:6px 0; background:#7c3aed; color:#fff; font-weight:900; font-size:58px; border-radius:999px; box-shadow:0 10px 30px rgba(124,58,237,.6); transform-origin:50% 100%; }
  #d1-room { left:${D1.x}px; top:${D1.y}px; width:${D1.w}px; height:${D1.h}px; border-radius:40px; border:6px solid #2c3347; transform-origin:50% 0;
    background: linear-gradient(rgba(7,8,12,.2), rgba(7,8,12,.85)), repeating-linear-gradient(0deg, #151925 0 78px, #0e1119 78px 84px), #151925; overflow:hidden; }
  #d1-room .bricks { position:absolute; inset:0; background: repeating-linear-gradient(90deg, transparent 0 150px, #0e1119 150px 156px); opacity:.7; }
  #d1-num { position:absolute; left:0; right:0; top:70px; text-align:center; font-size:54px; font-weight:900; color:#cbd5e1; letter-spacing:10px; }
  #d1-name { position:absolute; left:0; right:0; top:140px; text-align:center; font-size:128px; font-weight:900; color:#ef4444; letter-spacing:-3px; text-shadow:0 0 40px rgba(239,68,68,.45); }
  #dim { position:absolute; inset:0; background:#000; pointer-events:none; }
  #hud { position:absolute; left:70px; top:1330px; width:940px; height:150px; background:#fff; border-radius:40px; display:flex; align-items:center; gap:26px; padding:0 34px 0 18px; box-shadow:0 30px 70px rgba(0,0,0,.55); transform-origin:50% 50%; }
  #hud-badge { width:124px; height:124px; border-radius:50%; background:#0b0d14; border:7px solid #ef4444; display:flex; align-items:center; justify-content:center; flex:none; }
  .roll-win { height:92px; overflow:hidden; }
  .roll-col { color:#fff; font-size:78px; font-weight:900; line-height:92px; width:46px; text-align:center; }
  .roll-col div { height:92px; }
  #hud-right { flex:1; display:flex; flex-direction:column; gap:14px; }
  #hud-top { display:flex; justify-content:space-between; align-items:baseline; }
  #hud-top b { font-size:48px; font-weight:900; color:#0b0d14; }
  #hud-rank { font-size:48px; font-weight:900; }
  #hud-bar { height:26px; border-radius:13px; background:#e5e7eb; overflow:hidden; }
  #hud-fill { height:100%; width:100%; transform-origin:0 50%; transform:scaleX(0); border-radius:13px; }
</style>
<div id="root" data-composition-id="mundo" data-width="1080" data-height="1920">
 <div id="mundo-w">
  <div id="glow"></div>
  <div id="grid"></div>
  ${embers}
  <div id="cam">
    <div id="zero-mon">0</div>
    <div class="floor" style="left:470px; top:${LEO0[1]}px; width:1340px"></div>
    <div id="d1-room"><div class="bricks"></div><div id="d1-num">MAZMORRA 01</div><div id="d1-name">LA PEREZA</div></div>
    <div id="stats">
      <div class="row" id="st-fuerza">${icon("barbell", "#ef4444", 58)}<span class="l">FUERZA</span><span class="v">0</span></div>
      <div class="row" id="st-dinero">${icon("coins", "#ef4444", 58)}<span class="l">DINERO</span><span class="v">0</span></div>
      <div class="row" id="st-nadie">${icon("users", "#ef4444", 58)}<span class="l">AMIGOS</span><span class="v">0</span></div>
    </div>
    <svg id="world" width="2400" height="9000" viewBox="0 0 2400 9000">
      <defs>
        <radialGradient id="auraG"><stop offset="0" stop-color="#facc15" stop-opacity=".7"/><stop offset="1" stop-color="#facc15" stop-opacity="0"/></radialGradient>
        <linearGradient id="doorG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c4b5fd"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
        <clipPath id="doorClip"><path d="M-125,0 L-125,-290 A125,125 0 0 1 125,-290 L125,0 Z"/></clipPath>
        <filter id="glowF" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
      </defs>
      <path id="camino-glow" d="${PATH_D}" fill="none" stroke="#a78bfa" stroke-width="26" stroke-linecap="round" opacity=".35" filter="url(#glowF)" stroke-dasharray="${Math.ceil(total) + 10}"/>
      <path id="camino" d="${PATH_D}" fill="none" stroke="#c4b5fd" stroke-width="10" stroke-linecap="round" stroke-dasharray="${Math.ceil(total) + 10}"/>
      <g transform="translate(${DOOR[0]},${DOOR[1]})">
        <g id="rays" style="opacity:0">${Array.from({ length: 10 }, (_, i) => `<path d="M0,-230 L${Math.cos(i * 0.628) * 900},${-230 + Math.sin(i * 0.628) * 900} L${Math.cos(i * 0.628 + 0.12) * 900},${-230 + Math.sin(i * 0.628 + 0.12) * 900} Z" fill="#c4b5fd" opacity=".10"/>`).join("")}</g>
        <rect id="crack" x="-170" y="-7" width="340" height="14" rx="7" fill="#c4b5fd" filter="url(#glowF)" style="opacity:0"/>
        <g id="door" style="opacity:0">
          <path d="M-165,0 L-165,-300 A165,165 0 0 1 165,-300 L165,0 Z" fill="#1d1730" stroke="#7c3aed" stroke-width="12"/>
          <path id="doorlight" d="M-125,0 L-125,-290 A125,125 0 0 1 125,-290 L125,0 Z" fill="url(#doorG)" style="opacity:.15"/>
          <g clip-path="url(#doorClip)">
            <g id="leafL"><rect x="-125" y="-420" width="125" height="420" fill="#4a3424"/><path d="M-84,-420 v420 M-42,-420 v420" stroke="#2e2016" stroke-width="6"/><circle cx="-22" cy="-160" r="9" fill="#facc15"/></g>
            <g id="leafR"><rect x="0" y="-420" width="125" height="420" fill="#4a3424"/><path d="M42,-420 v420 M84,-420 v420" stroke="#2e2016" stroke-width="6"/><circle cx="22" cy="-160" r="9" fill="#facc15"/></g>
          </g>
          ${[-1, 1].map((sx) => [-90, -200, -300].map((y) => `<circle cx="${sx * 145}" cy="${y}" r="8" fill="#c4b5fd"/>`).join("")).join("")}
        </g>
      </g>
      ${personaje("leo")}
    </svg>
    <div id="nametag">LEO</div>
  </div>
  <div id="dim"></div>
  <div id="hud">
    <div id="hud-badge">${[0, 1, 2].map((i) => `<div class="roll-win"><div class="roll-col" id="roll-${i}">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<div>${d}</div>`).join("")}</div></div>`).join("")}</div>
    <div id="hud-right"><div id="hud-top"><b>NIVEL</b><span id="hud-rank">NOVATO</span></div><div id="hud-bar"><div id="hud-fill"></div></div></div>
  </div>
 </div>
</div>
<script>
  window.DUR = ${DUR}; var DUR = window.DUR;
  window.C = ${JSON.stringify(C)};
  window.CAM_KEYS = ${JSON.stringify(CAM_KEYS)};
  window.SHAKES = ${JSON.stringify(SHAKES)};
  window.LEVEL_KEYS = ${JSON.stringify(LEVEL_KEYS)};
  window.LEO_START = ${JSON.stringify(LEO_START)};
  window.LEO_MOVES = ${JSON.stringify(LEO_MOVES)};
  window.LEO_FACE = ${JSON.stringify(LEO_FACE)};
  window.LEO_SLOUCH = ${JSON.stringify(LEO_SLOUCH)};
  window.LEO_OP = ${JSON.stringify(LEO_OP)};
  window.PATH_KEYS = ${JSON.stringify(PATH_KEYS)};
</script>
<script>
${fs.readFileSync("plantillas/mundo.js", "utf8")}
</script>
</template>
`;

// ---------- subtítulos ----------
const KW = { cero: "#ef4444", fuerza: "#ef4444", dinero: "#ef4444", nadie: "#ef4444", leo: "#7c3aed", puerta: "#7c3aed",
  uno: "#7c3aed", pereza: "#ef4444", alarma: "#ef4444", seis: "#ef4444", treinta: "#16a34a", diez: "#16a34a", dos: "#7c3aed",
  miedo: "#ef4444", gigante: "#ef4444", poder: "#ef4444", ojos: "#16a34a", tres: "#7c3aed", fracaso: "#ef4444", cae: "#ef4444",
  levanta: "#16a34a", once: "#16a34a", cincuenta: "#16a34a", cuatro: "#7c3aed", soledad: "#ef4444", aplaude: "#ef4444",
  entrenando: "#16a34a", setenta: "#16a34a", ultima: "#7c3aed", jefe: "#ef4444", rindio: "#ef4444", golpe: "#16a34a",
  cien: "#ca8a04", cada: "#16a34a", comenta: "#7c3aed", mandaselo: "#7c3aed" };
const groups = [];
{ // cada frase (hasta . : ,) se parte en trozos parejos de 2 a 4 palabras
  let frase = [];
  const cortar = (f) => {
    let k = Math.ceil(f.length / 4);
    const largo = (ws) => ws.map((w) => w.text).join(" ").length;
    while (true) {
      const out = []; let i = 0;
      for (let j = 0; j < k; j++) { const n = Math.round((f.length - i) / (k - j)); out.push(f.slice(i, i + n)); i += n; }
      if (out.every((g) => largo(g) <= 22) || k >= f.length) return out;
      k++;
    }
  };
  W.forEach((w, i) => { frase.push(w); if (/[.:,!?]$/.test(w.text) || i === W.length - 1) { groups.push(...cortar(frase)); frase = []; } });
}
const clean = (s) => s.replace(/[.,:]/g, "").toUpperCase();
let subsMarkup = "", subsJS = "";
groups.forEach((g, i) => {
  const start = Math.max(0.1, g[0].start - 0.06);
  const nextStart = groups[i + 1] ? Math.max(0.1, groups[i + 1][0].start - 0.06) : DUR;
  const end = Math.min(DUR, Math.min(nextStart, g[g.length - 1].end + 0.7));
  if (start >= DUR) return;
  const text = g.map((w) => clean(w.text)).join(" ");
  const fs_ = Math.max(52, Math.min(84, Math.floor(930 / (text.length * 0.66))));
  let kwDone = false;
  const words = g.map((w, j) => {
    const k = norm(w.text), col = !kwDone && KW[k];
    if (col) kwDone = true;
    const inner = col ? `<span class="kwbg" id="sub-${i}-${j}-bg" style="background:${col}"></span><span class="tx">${clean(w.text)}</span>` : `<span class="tx">${clean(w.text)}</span>`;
    return `<span class="w${col ? " kw" : ""}" id="sub-${i}-${j}">${inner}</span>`;
  }).join(" ");
  subsMarkup += `  <div class="grp clip" id="sub-g${i}" data-start="${start.toFixed(3)}" data-duration="${(end - start).toFixed(3)}" data-track-index="0"><div class="in" id="sub-g${i}-in" style="font-size:${fs_}px">${words}</div></div>\n`;
  subsJS += `  tl.fromTo("#sub-g${i}-in", {opacity:0, scale:.86}, {opacity:1, scale:1, duration:.16, ease:"back.out(2)"}, ${start.toFixed(3)});\n`;
  g.forEach((w, j) => {
    subsJS += `  tl.fromTo("#sub-${i}-${j}", {opacity:.38, y:10}, {opacity:1, y:0, duration:.1, ease:"power2.out"}, ${Math.max(start, w.start).toFixed(3)});\n`;
    if (document_has_bg(g, j)) subsJS += `  tl.fromTo("#sub-${i}-${j}-bg", {scaleX:0}, {scaleX:1, duration:.2, ease:"back.out(1.6)"}, ${Math.max(start, w.start).toFixed(3)});\n`;
  });
  subsJS += `  tl.to("#sub-g${i}-in", {opacity:0, duration:.08, ease:"power2.in"}, ${(end - 0.09).toFixed(3)});\n`;
});
function document_has_bg(g, j) { let first = -1; g.forEach((w, k) => { if (first < 0 && KW[norm(w.text)]) first = k; }); return first === j; }

const subsHTML = `<template>
<style>
  #root { position:absolute; inset:0; pointer-events:none; }
  .grp { position:absolute; left:60px; right:60px; top:292px; text-align:center; }
  .grp .in { display:block; font-family:Inter, sans-serif; font-weight:900; line-height:1.15; color:#fff; letter-spacing:-1px; transform-origin:50% 50%; }
  .w { display:inline-block; position:relative; padding:0 10px; }
  .w .tx { position:relative; -webkit-text-stroke:12px #000; paint-order:stroke fill; }
  .kw .tx { -webkit-text-stroke:0; }
  .kwbg { position:absolute; left:-4px; right:-4px; top:2px; bottom:-2px; border-radius:16px; transform-origin:0 50%; box-shadow:0 8px 0 rgba(0,0,0,.45); }
</style>
<div id="root" data-composition-id="subs" data-width="1080" data-height="1920">
${subsMarkup}</div>
<script>
  const tl = gsap.timeline({ paused: true });
${subsJS}  window.__timelines["subs"] = tl;
</script>
</template>
`;

// ---------- raíz ----------
const indexHTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1080, height=1920" />
  <script src="assets/lib/gsap.min.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body { width:1080px; height:1920px; overflow:hidden; background:#07080c; }
    #main { position:relative; width:100%; height:100%; }
  </style>
</head>
<body>
  <div id="main" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
    <div id="mundo" data-composition-id="mundo" data-composition-src="compositions/mundo.html" data-start="0" data-duration="${DUR}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:1"></div>
${SIN_SUBS ? "" : `    <div id="subs" data-composition-id="subs" data-composition-src="compositions/subs.html" data-start="0" data-duration="${DUR}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:2"></div>\n`}    <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-duration="${DUR}" data-track-index="3" data-volume="1"></audio>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = gsap.timeline({ paused: true });
  </script>
</body>
</html>
`;

fs.mkdirSync("compositions", { recursive: true });
fs.writeFileSync("compositions/mundo.html", mundoHTML);
fs.writeFileSync("compositions/subs.html", subsHTML);
fs.writeFileSync("index.html", indexHTML);
console.log(`OK · duración ${DUR}s (voz ${VOZ_DUR.toFixed(2)}s) · ${groups.length} grupos de subtítulos${SIN_SUBS ? " (sin subtítulos)" : ""}`);
console.log("grupos:", groups.map((g) => g.map((w) => w.text).join(" ")).join(" | "));
