#!/usr/bin/env node
// Generador del vídeo «De nivel 0 a nivel 100».
// Lee palabras.json (texto del guion + tiempos de la voz) y escribe la composición de HyperFrames:
//   index.html, compositions/mundo.html (mundo, cámara, personajes) y compositions/subs.html (subtítulos),
//   y sfx.json (en qué instante va cada efecto de sonido, para mezcla.mjs).
// Uso: node generar.mjs [--hasta 8] [--sin-subs] [--audio assets/mezcla.wav]
import fs from "node:fs";
import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SIN_SUBS = args.includes("--sin-subs");
const AUDIO = arg("--audio", fs.existsSync("assets/mezcla.wav") ? "assets/mezcla.wav" : "assets/voz.wav");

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
// primera vez que se dice `word` a partir del instante t0
function Pd(word, t0) { const k = norm(word); for (const w of W) if (w.start >= t0 - 1e-6 && norm(w.text) === k) return w.start; throw new Error(`No encuentro «${word}» después de ${t0}s`); }

// ---------- momentos clave (todo pegado a la voz) ----------
const C = {};
C.cero = P("cero", 1); C.sin1 = P("sin", 1); C.fuerza = P("fuerza"); C.dinero = P("dinero"); C.nadie = P("nadie", 1);
C.asi = P("así"); C.leo = P("leo", 1); C.hasta = P("hasta"); C.abre = P("abre"); C.puerta = P("puerta", 1);
// mazmorra 1
C.maz1 = P("mazmorra", 1); C.uno = P("uno"); C.pereza = P("pereza"); C.su = P("su"); C.alarma = P("alarma"); C.suena = P("suena");
C.seis = P("seis"); C.treinta1 = P("treinta", 1); C.fallar = P("fallar"); C.nivel2 = P("nivel", 2); C.diez1 = P("diez", 1);
// mazmorra 2
C.maz2 = P("mazmorra", 2); C.dos = P("dos"); C.miedo = P("miedo"); C.un2 = Pd("un", C.miedo); C.gigante = P("gigante"); C.grita = P("grita");
C.no = P("no"); C.poder = P("poder"); C.leo2 = P("leo", 2); C.mira = P("mira", 1); C.ojos = P("ojos"); C.sigue1 = P("sigue", 1);
C.nivel3 = P("nivel", 3); C.treinta2 = P("treinta", 2);
// mazmorra 3
C.maz3 = P("mazmorra", 3); C.tres = P("tres"); C.fracaso = P("fracaso"); C.secae = Pd("se", C.fracaso); C.cae = P("cae"); C.diez2 = P("diez", 2);
C.veces = P("veces"); C.levanta = P("levanta"); C.once = P("once"); C.nivel4 = P("nivel", 4); C.cincuenta = P("cincuenta");
// mazmorra 4
C.maz4 = P("mazmorra", 4); C.cuatro = P("cuatro"); C.soledad = P("soledad"); C.nadie2 = P("nadie", 2); C.aplaude = P("aplaude");
C.nadie3 = P("nadie", 3); C.mira2 = P("mira", 2); C.aun = P("aun"); C.sigue2 = P("sigue", 2); C.entrenando = P("entrenando");
C.nivel5 = P("nivel", 5); C.setenta = P("setenta");
// jefe final
C.ultima = P("última"); C.puerta2 = P("puerta", 2); C.jefe = P("jefe"); C.mismo = P("mismo"); C.version = P("versión"); C.rindio = P("rindió");
C.solo = P("solo"); C.golpe = P("golpe"); C.nivel6 = P("nivel", 6); C.cien1 = P("cien", 1);
// final y llamada a la acción
C.nace = P("nace"); C.cien2 = P("cien", 2); C.sube = P("sube"); C.maz5 = P("mazmorra", 5); C.cada = P("cada"); C.dia2 = P("día", 2);
C.comenta = P("comenta"); C.nivel8 = Pd("nivel", C.comenta); C.tu = P("tú"); C.mandaselo = P("mándaselo"); C.quien = P("quien");
C.siga = P("siga"); C.cero2 = P("cero", 2);
C.end = DUR;

// ---------- geometría del mundo ----------
const LEO0 = [820, 1150], DOOR = [1480, 1150];
const RW = 880, RH = 1000, FL = 860; // tamaño de cada sala y altura del suelo dentro de ella
const R = [
  { id: "r1", x: 560, y: 2150, num: "MAZMORRA 01", name: "LA PEREZA", dir: 1 },
  { id: "r2", x: 960, y: 3850, num: "MAZMORRA 02", name: "EL MIEDO", dir: -1 },
  { id: "r3", x: 560, y: 5550, num: "MAZMORRA 03", name: "EL FRACASO", dir: 1 },
  { id: "r4", x: 960, y: 7250, num: "MAZMORRA 04", name: "LA SOLEDAD", dir: -1 },
  { id: "rb", x: 560, y: 8950, num: "ÚLTIMA PUERTA", name: "JEFE FINAL", dir: 1, boss: true },
];
const [R1, R2, R3, R4, RB] = R;
const A = (r, x, y = FL) => [r.x + x, r.y + y]; // coordenadas de sala -> mundo
const fy = (r) => r.y + FL;
const entrada = (r) => A(r, r.dir > 0 ? 0 : RW), salida = (r) => A(r, r.dir > 0 ? RW : 0);
const frame = { // encuadres de cámara
  title: (r) => [r.x + RW / 2, r.y + 430, 1.0],
  action: (r) => [r.x + RW / 2, r.y + (r.id === "r2" || r.boss ? 560 : 600), 1.1],
  wide: (r) => [r.x + RW / 2, r.y + 520, 0.8],
};

// ---------- el camino ----------
const SEG = [{ type: "L", p: [LEO0, DOOR] }];
const curve = (a, b, c1, c2) => SEG.push({ type: "C", p: [a, c1, c2, b] });
curve(DOOR, entrada(R1), [1480, 1700], [160, 2410]);
R.forEach((r, i) => {
  SEG.push({ type: "L", p: [entrada(r), salida(r)] });
  const n = R[i + 1]; if (!n) return;
  const a = salida(r), b = entrada(n);
  if (r.dir > 0) curve(a, b, [a[0] + 400, a[1] + 100], [b[0] + 400, b[1] - 600]);
  else curve(a, b, [a[0] - 400, a[1] + 100], [b[0] - 400, b[1] - 600]);
});
const segLen = (s) => { if (s.type === "L") return Math.hypot(s.p[1][0] - s.p[0][0], s.p[1][1] - s.p[0][1]); let L = 0, prev = s.p[0]; for (let i = 1; i <= 80; i++) { const t = i / 80, m = 1 - t; const q = [0, 1].map((k) => m * m * m * s.p[0][k] + 3 * m * m * t * s.p[1][k] + 3 * m * t * t * s.p[2][k] + t * t * t * s.p[3][k]); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; } return L; };
const lens = SEG.map(segLen), total = lens.reduce((a, b) => a + b, 0);
const fNode = (i) => lens.slice(0, i).reduce((a, b) => a + b, 0) / total; // fracción del camino en el nodo i
const PATH_D = `M ${LEO0[0]} ${LEO0[1]} ` + SEG.map((s) => s.type === "L" ? `L ${s.p[1][0]} ${s.p[1][1]}` : `C ${s.p[1].join(" ")}, ${s.p[2].join(" ")}, ${s.p[3].join(" ")}`).join(" ");
const nIn = (k) => 2 + 2 * k, nOut = (k) => 3 + 2 * k; // nodo de entrada / salida de la sala k
const fx = (k, relx) => { const r = R[k]; const p = r.dir > 0 ? relx / RW : (RW - relx) / RW; return fNode(nIn(k)) + p * (fNode(nOut(k)) - fNode(nIn(k))); };

// ---------- cámara ----------
const T = frame.title, Ac = frame.action, Wd = frame.wide;
const CAM_KEYS = [
  [0, 1000, 880, 1.15], [C.sin1, 1000, 900, 1.15], [C.sin1 + 0.7, 1060, 900, 1.0],
  [C.asi, 1050, 900, 1.0], [C.asi + 0.7, 860, 880, 1.3], [C.hasta, 870, 880, 1.3], [C.hasta + 0.9, 1150, 960, 0.95],
  [C.maz1, 1170, 960, 0.95], [C.maz1 + 0.85, ...T(R1)], [C.su, ...T(R1)], [C.su + 0.6, ...Ac(R1)], [C.nivel2, ...Ac(R1)], [C.nivel2 + 0.55, ...Wd(R1)],
  [C.maz2, ...Wd(R1)], [C.maz2 + 0.9, ...T(R2)], [C.un2, ...T(R2)], [C.un2 + 0.5, ...Ac(R2)],
  [C.mira - 0.1, ...Ac(R2)], [C.mira + 0.35, R2.x + 700, R2.y + 520, 1.7], [C.sigue1, R2.x + 700, R2.y + 520, 1.7], [C.sigue1 + 0.55, ...Ac(R2)],
  [C.nivel3, ...Ac(R2)], [C.nivel3 + 0.55, ...Wd(R2)],
  [C.maz3, ...Wd(R2)], [C.maz3 + 0.9, ...T(R3)], [C.fracaso + 0.4, ...T(R3)], [C.secae + 0.35, ...Ac(R3)], [C.nivel4, ...Ac(R3)], [C.nivel4 + 0.55, ...Wd(R3)],
  [C.maz4, ...Wd(R3)], [C.maz4 + 0.9, ...T(R4)], [C.soledad + 0.45, ...T(R4)], [C.nadie2 + 0.4, ...Ac(R4)], [C.nivel5, ...Ac(R4)], [C.nivel5 + 0.55, ...Wd(R4)],
  [C.ultima, ...Wd(R4)], [C.ultima + 1.0, ...T(RB)], [C.mismo, ...T(RB)], [C.mismo + 0.5, ...Ac(RB)],
  [C.golpe - 0.3, ...Ac(RB)], [C.golpe - 0.05, RB.x + 570, RB.y + 560, 1.4], [C.golpe + 0.35, RB.x + 570, RB.y + 560, 1.4], [C.nivel6 + 0.2, RB.x + 440, RB.y + 500, 1.0],
  [C.nace - 0.1, RB.x + 440, RB.y + 500, 1.0], [C.nace + 1.3, 1150, 5330, 0.096],
  [C.comenta - 0.1, 1150, 5330, 0.096], [C.comenta + 0.9, RB.x + 440, fy(RB) + 10, 0.56],
];
const SHAKES = [[0.24, 16, 0.35], [C.cero, 9, 0.3], [C.puerta + 0.3, 6, 0.3], [C.seis, 8, 0.3], [C.gigante + 0.3, 12, 0.4], [C.golpe, 30, 0.55], [C.cien1, 10, 0.4]];
const LEVEL_KEYS = [[0, 0], [C.diez1, 0], [C.diez1 + 0.7, 10], [C.treinta2, 10], [C.treinta2 + 0.7, 30], [C.cincuenta, 30], [C.cincuenta + 0.7, 50],
  [C.setenta, 50], [C.setenta + 0.8, 75], [C.cien1, 75], [C.cien1 + 0.9, 100]];

// ---------- Leo ----------
const COL = { gris: ["#6b7280", "#4b5563"], azul: ["#2563eb", "#1d4ed8"], verde: ["#16a34a", "#15803d"], morado: ["#7c3aed", "#6d28d9"], noche: ["#0ea5e9", "#0284c7"], oro: ["#eab308", "#ca8a04"] };
const punchesD4 = []; for (let t = C.sigue2; t < C.nivel5 - 0.15; t += 0.3) punchesD4.push([+t.toFixed(3), 0.24]);
const LEO = {
  seed: 11, start: LEO0,
  moves: [
    [C.puerta + 0.45, C.maz1 + 0.35, DOOR[0], DOOR[1] - 4, "lin"],
    [C.maz1 + 0.6, C.maz1 + 0.6, ...A(R1, 170, FL + 55)],
    [C.seis, C.seis + 0.45, ...A(R1, 340), "io"],
    [C.maz2, C.maz2 + 0.6, ...salida(R1), "lin"],
    [C.miedo + 0.2, C.miedo + 0.2, ...entrada(R2)], [C.miedo + 0.2, C.gigante + 0.25, ...A(R2, 720), "lin"],
    [C.sigue1, C.sigue1 + 0.9, ...A(R2, 470), "lin"],
    [C.maz3, C.maz3 + 0.7, ...salida(R2), "lin"],
    [C.fracaso, C.fracaso, ...entrada(R3)], [C.fracaso, C.secae, ...A(R3, 620), "lin"],
    [C.maz4, C.maz4 + 0.7, ...salida(R3), "lin"],
    [C.soledad, C.soledad, ...entrada(R4)], [C.soledad, C.nadie2 + 0.25, ...A(R4, 640), "lin"],
    [C.ultima, C.ultima + 0.7, ...salida(R4), "lin"],
    [C.puerta2, C.puerta2, ...entrada(RB)], [C.puerta2, C.jefe, ...A(RB, 260), "lin"],
    [C.golpe - 0.18, C.golpe, ...A(RB, 500), "io"],
  ],
  face: [[0, 1], [C.miedo + 0.2, -1], [C.fracaso, 1], [C.soledad, -1], [C.puerta2, 1]],
  op: [[0, 1], [C.maz1 + 0.1, 1], [C.maz1 + 0.4, 0], [C.maz1 + 0.6, 0], [C.maz1 + 0.9, 1],
    ...[[C.maz2, C.miedo + 0.2], [C.maz3, C.fracaso], [C.maz4, C.soledad], [C.ultima, C.puerta2]].flatMap(([a, b]) => [[a + 0.4, 1], [a + 0.7, 0], [b, 0], [b + 0.3, 1]])],
  slouch: [[0, 1], [C.leo, 1], [C.leo + 0.5, 0.45], [C.puerta, 0.45], [C.puerta + 0.4, 0], [C.maz1 + 0.55, 0], [C.maz1 + 0.6, 0.8], [C.seis, 0.8], [C.seis + 0.3, 0],
    [C.grita, 0], [C.grita + 0.3, 0.5], [C.leo2, 0.5], [C.leo2 + 0.4, 0], [C.nadie2, 0], [C.nadie2 + 0.4, 0.55], [C.aun, 0.55], [C.aun + 0.4, 0]],
  scale: [[0, 1], [C.diez1 + 0.3, 1], [C.diez1 + 0.7, 1.04], [C.treinta2 + 0.3, 1.04], [C.treinta2 + 0.7, 1.08], [C.cincuenta + 0.3, 1.08], [C.cincuenta + 0.7, 1.12],
    [C.setenta + 0.3, 1.12], [C.setenta + 0.7, 1.16], [C.cien1 + 0.3, 1.16], [C.cien1 + 0.8, 1.25]],
  expr: [[0, "sad", -1, 0], [C.leo, "sad", -0.5, 0], [C.puerta, "open", 0.2, 0], [C.puerta + 0.6, "flat", 0.8, 0],
    [C.maz1 + 0.6, "flat", 0, 1], [C.suena, "open", -1, 0], [C.seis + 0.5, "grit", 1, 0], [C.diez1, "smile", 0.6, 0],
    [C.maz2, "flat", 0.5, 0], [C.grita, "sad", -1, 0], [C.leo2, "flat", 0.6, 0], [C.ojos, "grit", 1, 0], [C.treinta2, "smile", 0.6, 0],
    [C.maz3, "flat", 0.5, 0], [C.levanta, "grit", 1, 0], [C.cincuenta, "smile", 0.6, 0],
    [C.maz4, "flat", 0.3, 0], [C.nadie2, "sad", -0.6, 0], [C.aun, "flat", 0.8, 0], [C.entrenando, "grit", 1, 0], [C.setenta, "smile", 0.7, 0],
    [C.ultima, "flat", 0.9, 0], [C.solo, "grit", 1, 0], [C.cien1, "smile", 0.8, 0]],
  hops: [[C.seis, 0.45, 140], [C.cien1 + 0.05, 0.5, 70]],
  jacks: [[C.treinta1 + 0.1, C.diez1 - 0.05]],
  falls: [[C.cae, 0.32, 80], [C.diez2 + 0.08, 0.3, 80], [C.veces, 0.3, 80], [C.veces + 0.32, C.levanta + 0.3 - (C.veces + 0.32), 85]],
  punches: [...punchesD4, [C.golpe - 0.06, 0.36]],
  windups: [[C.solo - 0.1, C.golpe - 0.18 - (C.solo - 0.1)]],
  waves: [[C.mandaselo, DUR + 1]],
  aura: [[0, 0], [C.setenta + 0.3, 0], [C.setenta + 0.8, 0.35], [C.cien1 + 0.2, 0.35], [C.cien1 + 0.7, 1]],
  lean: [[0, 0], [C.grita, 0], [C.grita + 0.2, -10], [C.leo2, -10], [C.leo2 + 0.3, 0]],
  colors: [[0, ...COL.gris], [C.diez1 + 0.3, ...COL.azul], [C.treinta2 + 0.3, ...COL.verde], [C.cincuenta + 0.3, ...COL.morado], [C.setenta + 0.3, ...COL.noche], [C.cien1 + 0.3, ...COL.oro]],
};
// la sombra: el Leo que se rindió
const SOMBRA = {
  seed: 23, start: A(RB, 640),
  moves: [[C.jefe, C.jefe + 0.6, ...A(RB, 630), "lin"], [C.golpe, C.golpe + 0.35, ...A(RB, 800, FL - 30), "io"]],
  face: [[0, -1]], op: [[0, 0], [C.jefe, 0], [C.jefe + 0.4, 1], [C.golpe + 0.05, 1], [C.golpe + 0.45, 0]],
  slouch: [[0, 1]], scale: [[0, 1.16], [C.golpe, 1.16], [C.golpe + 0.45, 0.7]],
  expr: [[0, "sad", -1, 0], [C.golpe, "open", -1, 0]], falls: [[C.golpe, 0.9, 70]],
};
// objetos SVG que escalan desde su base: [inicio, duración, escala, opacidad, curva]
const SVGT = [
  { id: "clock", from: [0, 0], tw: [[C.alarma, 0.5, 1, 1, "back"], [C.treinta1, 0.4, 0.72, 1, "io"]] },
  { id: "giant", from: [0, 0], tw: [[C.gigante, 0.6, 1, 1, "back"], [C.sigue1, 0.9, 0.25, 1, "io"]] },
  { id: "bag", from: [0, 0], tw: [[C.nadie2 + 0.1, 0.5, 1, 1, "back"]] }, // aparece cuando se apaga el título «LA SOLEDAD»
  { id: "burst", from: [0.2, 0], tw: [[C.golpe, 0.01, 0.2, 1, "lin"], [C.golpe + 0.01, 0.6, 2.2, 0, "o3"]] },
];
const DOORS = [{ id: "door", crack: C.abre, rise: C.puerta, gone: C.maz1 + 0.7 }, { id: "bdoor", crack: C.ultima + 0.7, rise: C.puerta2, gone: C.golpe + 0.2 }];
const COUNTERS = [
  { id: "cnt-caidas", h: 130, keys: [[0, 0], [C.cae, 0], [C.veces + 0.3, 10], [C.once, 10], [C.once + 0.3, 11]] },
  ...["f", "d", "a"].map((k, i) => ({ id: "sb-" + k, h: 70, keys: [[0, 0], [C.cien1 + 0.35 + i * 0.15, 0], [C.cien1 + 1.15 + i * 0.15, 100]] })),
];

// el camino se dibuja al ritmo de Leo
const PATH_KEYS = [[0, 0], [C.puerta + 0.45, 0], [C.maz1 + 0.35, fNode(1)], [C.maz1 + 0.85, fx(0, 170)], [C.seis, fx(0, 170)], [C.seis + 0.45, fx(0, 340)],
  [C.maz2, fx(0, 340)], [C.maz2 + 0.6, fNode(nOut(0))], [C.maz2 + 1.0, fNode(nIn(1))], [C.gigante + 0.25, fx(1, 720)], [C.sigue1, fx(1, 720)], [C.sigue1 + 0.9, fx(1, 470)],
  [C.maz3, fx(1, 470)], [C.maz3 + 0.7, fNode(nOut(1))], [C.maz3 + 1.0, fNode(nIn(2))], [C.secae, fx(2, 620)],
  [C.maz4, fx(2, 620)], [C.maz4 + 0.7, fNode(nOut(2))], [C.maz4 + 1.0, fNode(nIn(3))], [C.nadie2 + 0.25, fx(3, 640)],
  [C.ultima, fx(3, 640)], [C.ultima + 0.7, fNode(nOut(3))], [C.ultima + 1.0, fNode(nIn(4))], [C.jefe, fx(4, 260)], [C.golpe, fx(4, 500)],
  [C.nace, fx(4, 500)], [C.nace + 0.8, 1]];

// ---------- iconos (Phosphor) ----------
const icon = (name, color, size, extra = "") => fs.readFileSync(`assets/icons/${name}-fill.svg`, "utf8")
  .replace("<svg ", `<svg width="${size}" height="${size}" style="color:${color};flex:none" ${extra} `);

// ---------- piezas SVG ----------
function personaje(id, { skin = "#f2c6a0", hair = "#2b1d14", hood = "#6b7280", hoodD = "#4b5563", pants = "#1f2937", shoe = "#e5e7eb", eye = "#111", glow = false } = {}) {
  return `<g id="${id}" style="--hood:${hood};--hoodD:${hoodD}"><g class="inner">
  <ellipse cx="0" cy="4" rx="95" ry="16" fill="#000" opacity=".55"/>
  <g class="aura" style="opacity:0"><ellipse cx="0" cy="-240" rx="200" ry="310" fill="url(#auraG)"/></g>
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
      <g class="eyes" ${glow ? `filter="url(#eyeGlow)"` : ""}><ellipse cx="-24" cy="-420" rx="10" ry="14" fill="${eye}"/><ellipse cx="28" cy="-420" rx="10" ry="14" fill="${eye}"/>
        <circle cx="-21" cy="-425" r="3.5" fill="#fff"/><circle cx="31" cy="-425" r="3.5" fill="#fff"/></g>
      <path class="browL" d="M-40,-450 L-10,-450" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>
      <path class="browR" d="M12,-450 L42,-450" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>
      <path class="mouth" d="M-17,-382 L17,-382" stroke="#3b1d12" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
  </g>
  <g class="zzz" style="opacity:0">${[0, 1, 2].map(() => `<text font-family="Inter" font-weight="900" font-size="56" fill="#c4b5fd">Z</text>`).join("")}</g>
</g></g>`;
}
function puerta(id, x, y, { frame = "#7c3aed", stone = "#1d1730", light = ["#ffffff", "#c4b5fd", "#7c3aed"] } = {}) {
  return `<defs><linearGradient id="${id}G" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${light[0]}"/><stop offset=".45" stop-color="${light[1]}"/><stop offset="1" stop-color="${light[2]}"/></linearGradient></defs>
  <g transform="translate(${x},${y})">
    <g id="${id}-rays" style="opacity:0">${Array.from({ length: 10 }, (_, i) => `<path d="M0,-230 L${(Math.cos(i * 0.628) * 900).toFixed(1)},${(-230 + Math.sin(i * 0.628) * 900).toFixed(1)} L${(Math.cos(i * 0.628 + 0.12) * 900).toFixed(1)},${(-230 + Math.sin(i * 0.628 + 0.12) * 900).toFixed(1)} Z" fill="${light[1]}" opacity=".10"/>`).join("")}</g>
    <rect id="${id}-crack" x="-170" y="-7" width="340" height="14" rx="7" fill="${light[1]}" filter="url(#glowF)" style="opacity:0"/>
    <g id="${id}" style="opacity:0">
      <path d="M-165,0 L-165,-300 A165,165 0 0 1 165,-300 L165,0 Z" fill="${stone}" stroke="${frame}" stroke-width="12"/>
      <path id="${id}-light" d="M-125,0 L-125,-290 A125,125 0 0 1 125,-290 L125,0 Z" fill="url(#${id}G)" style="opacity:.15"/>
      <g clip-path="url(#doorClip)">
        <g id="${id}-leafL"><rect x="-125" y="-420" width="125" height="420" fill="#4a3424"/><path d="M-84,-420 v420 M-42,-420 v420" stroke="#2e2016" stroke-width="6"/><circle cx="-22" cy="-160" r="9" fill="#facc15"/></g>
        <g id="${id}-leafR"><rect x="0" y="-420" width="125" height="420" fill="#4a3424"/><path d="M42,-420 v420 M84,-420 v420" stroke="#2e2016" stroke-width="6"/><circle cx="22" cy="-160" r="9" fill="#facc15"/></g>
      </g>
      ${[-1, 1].map((sx) => [-90, -200, -300].map((yy) => `<circle cx="${sx * 145}" cy="${yy}" r="8" fill="${light[1]}"/>`).join("")).join("")}
    </g>
  </g>`;
}
const antorcha = (x, y) => `<g transform="translate(${x},${y})"><rect x="-10" y="0" width="20" height="70" rx="6" fill="#3f2d1f"/><path class="flame" d="M0,-60 C30,-25 22,0 0,4 C-22,0 -30,-25 0,-60 Z" fill="#f59e0b"/><path class="flame" d="M0,-34 C14,-14 10,0 0,2 C-10,0 -14,-14 0,-34 Z" fill="#fde68a"/><circle cx="0" cy="-20" r="90" fill="url(#torchG)"/></g>`;

// sala 1: sofá (una parte detrás de Leo y otra delante) y reloj despertador
const [s1x, s1y] = A(R1, 170);
const sofaBack = `<g transform="translate(${s1x},${s1y})"><g id="sofa-back"><g class="breathe"><rect x="-140" y="-270" width="280" height="190" rx="50" fill="#4c3d6b"/>
  <path d="M-75,-200 q20,-14 40,0 M35,-200 q20,-14 40,0" stroke="#1d1730" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M-30,-150 q30,18 60,0" stroke="#1d1730" stroke-width="8" fill="none" stroke-linecap="round"/></g></g></g>`;
const sofaFront = `<g transform="translate(${s1x},${s1y})"><rect x="-150" y="-110" width="300" height="110" rx="30" fill="#5b4a80"/>
  <rect x="-175" y="-170" width="62" height="170" rx="28" fill="#4c3d6b"/><rect x="113" y="-170" width="62" height="170" rx="28" fill="#4c3d6b"/>
  <rect x="-140" y="-6" width="20" height="16" fill="#2a2140"/><rect x="120" y="-6" width="20" height="16" fill="#2a2140"/></g>`;
const [ckx, cky] = A(R1, 700);
const reloj = `<g transform="translate(${ckx},${cky})"><g id="clock" style="opacity:0"><g id="clock-shake">
  <path d="M-60,0 l20,-60 M60,0 l-20,-60" stroke="#7f1d1d" stroke-width="16" stroke-linecap="round"/>
  <circle cx="-72" cy="-270" r="32" fill="#facc15"/><circle cx="72" cy="-270" r="32" fill="#facc15"/><rect x="-10" y="-300" width="20" height="40" fill="#7f1d1d"/>
  <circle cx="0" cy="-160" r="118" fill="#ef4444" stroke="#7f1d1d" stroke-width="10"/>
  <circle cx="0" cy="-160" r="92" fill="#fff"/>
  <path d="M-62,-222 l40,18 M62,-222 l-40,18" stroke="#111" stroke-width="12" stroke-linecap="round"/>
  <text id="clock-a" x="0" y="-132" text-anchor="middle" font-family="Inter" font-weight="900" font-size="58" fill="#111">05:59</text>
  <text id="clock-b" x="0" y="-132" text-anchor="middle" font-family="Inter" font-weight="900" font-size="58" fill="#dc2626" style="opacity:0">06:00</text>
  <g id="clock-rings" style="opacity:0"><path d="M-150,-250 q-30,40 0,80 M-185,-270 q-45,60 0,120 M150,-250 q30,40 0,80 M185,-270 q45,60 0,120" stroke="#fde68a" stroke-width="10" fill="none" stroke-linecap="round"/></g>
</g></g></g>`;
// sala 2: el gigante del miedo
const [gx, gy] = A(R2, 250);
const gigante = `<g transform="translate(${gx},${gy})"><g id="giant" style="opacity:0"><g class="breathe">
  <path d="M-190,0 C-210,-260 -180,-470 -110,-560 C-60,-630 60,-630 110,-560 C180,-470 210,-260 190,0 Z" fill="#1e1533" stroke="#4c1d95" stroke-width="10"/>
  <path d="M-170,-300 C-260,-260 -280,-160 -250,-90" stroke="#1e1533" stroke-width="58" fill="none" stroke-linecap="round"/>
  <path d="M170,-300 C260,-330 300,-400 290,-470" stroke="#1e1533" stroke-width="58" fill="none" stroke-linecap="round"/>
  <ellipse cx="-50" cy="-470" rx="26" ry="18" fill="#ef4444" filter="url(#eyeGlow)"/><ellipse cx="50" cy="-470" rx="26" ry="18" fill="#ef4444" filter="url(#eyeGlow)"/>
  <path d="M-75,-505 l50,20 M75,-505 l-50,20" stroke="#4c1d95" stroke-width="12" stroke-linecap="round"/>
  <ellipse id="giant-mouth" cx="0" cy="-395" rx="60" ry="10" fill="#0a0612" stroke="#ef4444" stroke-width="6"/>
</g></g></g>`;
// sala 4: saco de boxeo
const [bx, by] = A(R4, 525, 230);
const saco = `<g transform="translate(${bx},${by})"><g id="bag"><rect x="-150" y="-12" width="300" height="20" rx="8" fill="#3f2d1f"/><g id="bag-swing">
  <path d="M0,0 v70" stroke="#9ca3af" stroke-width="8"/><rect x="-60" y="70" width="120" height="280" rx="54" fill="#b91c1c" stroke="#7f1d1d" stroke-width="8"/>
  <rect x="-60" y="130" width="120" height="16" fill="#7f1d1d"/><rect x="-60" y="280" width="120" height="16" fill="#7f1d1d"/></g></g></g>`;
// jefe: el estallido del golpe
const [ix, iy] = A(RB, 570, 480);
const impacto = `<g transform="translate(${ix},${iy})"><g id="burst" style="opacity:0"><circle r="120" fill="none" stroke="#facc15" stroke-width="22"/>
  ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${(Math.cos(a) * 150).toFixed(0)},${(Math.sin(a) * 150).toFixed(0)} L${(Math.cos(a) * 280).toFixed(0)},${(Math.sin(a) * 280).toFixed(0)}" stroke="#fde68a" stroke-width="16" stroke-linecap="round"/>`; }).join("")}</g></g>`;

// ---------- piezas HTML del mundo ----------
function rollHTML(n, h, fsz) { return Array.from({ length: n }, () => `<div class="roll-win" style="height:${h}px"><div class="roll-col" style="font-size:${fsz}px; line-height:${h}px; width:${Math.round(fsz * 0.74)}px">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<div style="height:${h}px">${d}</div>`).join("")}</div></div>`).join(""); }
const salas = R.map((r) => `<div class="room" id="${r.id}" style="left:${r.x}px; top:${r.y}px"><div class="bricks"></div><div class="rfloor"></div>
      <div class="rnum" id="${r.id}-num">${r.num}</div><div class="rname${r.boss ? " boss" : ""}" id="${r.id}-name">${r.name}</div></div>`).join("\n    ");
const calendario = (() => { const [x, y] = A(R1, 450, 250); return `<div id="cal" class="card" style="left:${x}px; top:${y}px; width:380px">
  <div class="cal-h">${icon("calendar-check", "#16a34a", 50)}<span>30 DÍAS</span></div>
  <div class="cal-g">${Array.from({ length: 30 }, (_, i) => `<div class="cell" id="cell-${i}"><div class="tick" id="tick-${i}"></div></div>`).join("")}</div></div>`; })();
const BUB = "¡NO VAS A PODER!";
const burbuja = (() => { const [x, y] = A(R2, 400, 170); return `<div id="bubble" style="left:${x}px; top:${y}px">
  <div class="bub-t">${[...BUB].map((ch, i) => `<span id="bl-${i}" style="opacity:0">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</div></div>`; })();
const caidas = (() => { const [x, y] = A(R3, 30, 205); return `<div id="r3card" class="card" style="left:${x}px; top:${y}px; width:370px; background:#ef4444">
  <div class="c3lab"><span id="c3l1">CAÍDAS</span><span id="c3l2" style="opacity:0">LEVANTADAS</span></div>
  <div class="c3num" id="cnt-caidas">${rollHTML(2, 130, 116)}</div></div>`; })();
const movil = (() => { const [x, y] = A(R4, 22, 230); return `<div id="phone" style="left:${x}px; top:${y}px">
  <div class="notch"></div><div class="ph-h">${icon("bell", "#9ca3af", 46)}</div>
  <div class="notif" id="n1">${icon("hands-clapping", "#ef4444", 56)}<div><b>0</b><span>aplausos</span></div></div>
  <div class="notif" id="n2">${icon("eye", "#ef4444", 56)}<div><b>0</b><span>vistas</span></div></div></div>`; })();
const statsJefe = (() => { const [x, y] = A(RB, 15, 250); return `<div id="stats2" class="card" style="left:${x}px; top:${y}px; width:360px">
  ${[["f", "barbell", "FUERZA"], ["d", "coins", "DINERO"], ["a", "users", "AMIGOS"]].map(([k, ic, l]) => `<div class="row"><span class="l" style="font-size:46px">${l}</span><span class="v2" id="sb-${k}">${rollHTML(3, 70, 52)}</span></div>`).join("")}</div>`; })();
const lvups = [["lv10", C.diez1, A(R1, 340), "NIVEL 10", "#f59e0b"], ["lv30", C.treinta2, A(R2, 470), "NIVEL 30", "#22c55e"], ["lv50", C.cincuenta, A(R3, 620), "NIVEL 50", "#a78bfa"],
  ["lv75", C.setenta, A(R4, 640), "NIVEL 75", "#38bdf8"], ["lv100", C.cien1, A(RB, 500), "NIVEL 100", "#eab308"]];
const lvupHTML = lvups.map(([id, , [x, y], txt, col]) => `<div class="lvup" id="${id}" style="left:${x - 250}px; top:${y - 700}px; color:${col}">${txt}</div>`).join("");
const tagSombra = (() => { const [x, y] = A(RB, 630); return `<div id="tag0" class="tag" style="left:${x - 90}px; top:${y - 640}px">LV 0</div>`; })();
const corona = (() => { const [x, y] = A(RB, 500); return `<div id="crown" style="left:${x - 80}px; top:${y - 800}px">${icon("crown", "#facc15", 160)}</div>`; })();
const estrella = (() => { const [x, y] = A(R2, 640, FL - 470); return `<div id="glint" style="left:${x - 45}px; top:${y - 45}px">${icon("star", "#fde68a", 90)}</div>`; })();
const embers = Array.from({ length: 26 }, (_, i) => `<div class="ember" id="ember-${i}"></div>`).join("");
const TYPED = "Voy por el nivel 23";
const cta = `<div id="cta">
    <div class="cta-row">${icon("user-circle", "#7c3aed", 84)}<div class="cta-in"><span id="cta-text">${[...TYPED].map((ch, i) => `<span id="ct-${i}" style="display:none">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</span><span id="caret"></span></div></div>
    <div id="cta-btn"><div id="btn-a">${icon("paper-plane-tilt", "#fff", 54)}<span>ENVIAR A UN AMIGO</span></div><div id="btn-b" style="opacity:0">${icon("check-circle", "#fff", 54)}<span>¡ENVIADO!</span></div></div>
    <div id="cursor">${icon("cursor", "#111", 80, 'class="cur"')}</div></div>`;

// ---------- animaciones GSAP de los objetos (cada una arranca en su palabra) ----------
const g = [];
const at = (t) => (+t).toFixed(3);
const popIn = (sel, t, extra = "") => g.push(`tl.fromTo("${sel}", {scale:0, opacity:0${extra ? ", " + extra : ""}}, {scale:1, opacity:1, y:0, duration:.5, ease:"back.out(1.8)"}, ${at(t)});`);
const nameCue = [C.pereza, C.miedo, C.fracaso, C.soledad, C.jefe], numCue = [C.uno, C.dos, C.tres, C.cuatro, C.puerta2];
const dimCue = [C.su, C.un2, C.secae, C.nadie2, C.mismo];
R.forEach((r, i) => {
  popIn(`#${r.id}-num`, numCue[i]);
  g.push(`tl.fromTo("#${r.id}-name", {opacity:0, scale:1.25, filter:"blur(10px)"}, {opacity:1, scale:1, filter:"blur(0px)", duration:.3, ease:"power4.out"}, ${at(nameCue[i])});`);
  g.push(`tl.to(["#${r.id}-num","#${r.id}-name"], {opacity:0, duration:.35, ease:"power2.inOut"}, ${at(dimCue[i])});`);
});
// sala 1
g.push(`tl.set("#clock-a", {opacity:0}, ${at(C.seis)}); tl.set("#clock-b", {opacity:1}, ${at(C.seis)});`);
popIn("#cal", C.treinta1);
const tickT0 = C.treinta1 + 0.25, tickT1 = C.fallar + 0.35;
for (let i = 0; i < 30; i++) { const t = tickT0 + (i / 29) * (tickT1 - tickT0); g.push(`tl.fromTo("#tick-${i}", {scale:0}, {scale:1, duration:.18, ease:"back.out(2)"}, ${at(t)}); tl.set("#cell-${i}", {backgroundColor:"#dcfce7"}, ${at(t)});`); }
g.push(`tl.to("#sofa-back", {opacity:.35, duration:.5}, ${at(C.diez1)});`);
// sala 2
g.push(`tl.to("#giant-mouth", {attr:{ry:46}, duration:.2, ease:"power2.out"}, ${at(C.grita)}); tl.to("#giant-mouth", {attr:{ry:10}, duration:.3}, ${at(C.poder + 0.5)});`);
popIn("#bubble", C.grita);
{ const t0 = C.no - 0.05, t1 = C.poder + 0.35; [...BUB].forEach((_, i) => g.push(`tl.set("#bl-${i}", {opacity:1}, ${at(t0 + (i / (BUB.length - 1)) * (t1 - t0))});`)); }
g.push(`tl.to("#bubble", {scale:.3, opacity:0, duration:.35, ease:"power3.in"}, ${at(C.sigue1)});`);
g.push(`tl.fromTo("#glint", {scale:0, opacity:0, rotation:-90}, {scale:1, opacity:1, rotation:0, duration:.35, ease:"back.out(2)"}, ${at(C.ojos)}); tl.to("#glint", {scale:0, opacity:0, duration:.25}, ${at(C.sigue1 + 0.3)});`);
// sala 3
popIn("#r3card", C.cae);
g.push(`tl.to("#r3card", {backgroundColor:"#16a34a", duration:.35, ease:"power2.inOut"}, ${at(C.once)});`);
g.push(`tl.to("#c3l1", {opacity:0, filter:"blur(6px)", duration:.15}, ${at(C.levanta)}); tl.fromTo("#c3l2", {opacity:0, filter:"blur(6px)"}, {opacity:1, filter:"blur(0px)", duration:.2}, ${at(C.levanta + 0.1)});`);
// sala 4
popIn("#phone", C.nadie2 - 0.05); // entra cuando el título «LA SOLEDAD» se apaga
g.push(`tl.fromTo("#n1", {y:-160, opacity:0}, {y:0, opacity:1, duration:.45, ease:"bounce.out"}, ${at(C.aplaude)});`);
g.push(`tl.fromTo("#n2", {y:-160, opacity:0}, {y:0, opacity:1, duration:.45, ease:"bounce.out"}, ${at(C.mira2)});`);
g.push(`tl.to("#phone", {opacity:.4, scale:.92, duration:.4}, ${at(C.entrenando)});`);
// jefe
g.push(`tl.fromTo("#tag0", {scale:0, opacity:0}, {scale:1, opacity:1, duration:.4, ease:"back.out(2)"}, ${at(C.version)}); tl.to("#tag0", {opacity:0, duration:.2}, ${at(C.golpe)});`);
popIn("#crown", C.cien1 + 0.25, "y:40");
popIn("#stats2", C.cien1 + 0.3);
// subidas de nivel: el número sale encima de Leo y sube
lvups.forEach(([id, t]) => g.push(`tl.fromTo("#${id}", {scale:.3, opacity:0, y:40}, {scale:1, opacity:1, y:0, duration:.45, ease:"back.out(2)"}, ${at(t)}); tl.to("#${id}", {y:-120, opacity:0, duration:.5, ease:"power2.in"}, ${at(t + 1.3)});`));
// final: el camino entero brilla y las salas se iluminan una a una
g.push(`tl.to("#camino", {attr:{"stroke-width":90}, duration:1.2, ease:"power2.inOut"}, ${at(C.nace)}); tl.to("#camino-glow", {attr:{"stroke-width":220}, duration:1.2, ease:"power2.inOut"}, ${at(C.nace)});`);
g.push(`tl.to("#camino", {attr:{"stroke-width":10}, duration:.8}, ${at(C.comenta)}); tl.to("#camino-glow", {attr:{"stroke-width":26}, duration:.8}, ${at(C.comenta)});`);
g.push(`tl.fromTo("#m100", {opacity:0, scale:.6}, {opacity:1, scale:1, duration:.6, ease:"back.out(1.6)"}, ${at(C.cien2)});`);
const lightCue = [C.sube, C.maz5, C.cada - 0.15, C.cada + 0.1, C.dia2];
lightCue.forEach((t, i) => g.push(`tl.to("#${R[i].id}", {borderColor:"#facc15", boxShadow:"0 0 160px 40px rgba(250,204,21,.75)", duration:.3, ease:"power2.out"}, ${at(t)});`));
// llamada a la acción
g.push(`tl.to("#m100", {opacity:.3, duration:.5}, ${at(C.comenta)});`);
g.push(`tl.fromTo("#cta", {y:260, opacity:0}, {y:0, opacity:1, duration:.55, ease:"back.out(1.4)"}, ${at(C.comenta)});`);
{ const t0 = C.comenta + 0.45, t1 = C.tu + 0.15; [...TYPED].forEach((_, i) => g.push(`tl.set("#ct-${i}", {display:"inline"}, ${at(t0 + (i / (TYPED.length - 1)) * (t1 - t0))});`)); }
{ const n = Math.max(0, Math.floor((DUR - C.comenta - 0.4) / 0.25) - 1); g.push(`tl.fromTo("#caret", {opacity:1}, {opacity:0, duration:.25, repeat:${n}, yoyo:true, ease:"steps(1)"}, ${at(C.comenta + 0.4)});`); }
popIn("#cta-btn", C.mandaselo);
g.push(`tl.fromTo("#cursor", {x:330, y:330, opacity:0}, {x:0, y:0, opacity:1, duration:.75, ease:"power3.out"}, ${at(C.mandaselo + 0.1)});`);
g.push(`tl.to("#cursor", {scale:.82, duration:.08}, ${at(C.quien)}); tl.to("#cursor", {scale:1, duration:.12}, ${at(C.quien + 0.08)});`);
g.push(`tl.to("#cta-btn", {scale:.94, duration:.08}, ${at(C.quien)}); tl.to("#cta-btn", {scale:1, duration:.2, ease:"back.out(3)"}, ${at(C.quien + 0.08)});`);
g.push(`tl.to("#cta-btn", {backgroundColor:"#16a34a", duration:.25}, ${at(C.siga)}); tl.to("#btn-a", {opacity:0, duration:.12}, ${at(C.siga)}); tl.fromTo("#btn-b", {opacity:0, scale:.6}, {opacity:1, scale:1, duration:.3, ease:"back.out(2)"}, ${at(C.siga + 0.05)});`);

// ---------- efectos de sonido (los usa mezcla.mjs) ----------
const SFX = [];
const sx = (t, s, v = 1) => { if (t < DUR - 0.05) SFX.push({ t: +t.toFixed(3), s, v }); };
sx(0.2, "impacto", 0.7); sx(C.sin1 + 0.1, "whoosh1", 0.5);
[C.fuerza, C.dinero, C.nadie, C.leo].forEach((t) => sx(t, "pop", 0.55));
sx(C.abre, "magia", 0.6); sx(C.puerta + 0.3, "puerta", 0.6);
[C.maz1, C.maz2, C.maz3, C.maz4].forEach((t, i) => sx(t + 0.05, i % 2 ? "whoosh2" : "whoosh1", 0.55)); sx(C.ultima, "whoosh2", 0.7);
numCue.slice(0, 4).forEach((t) => sx(t, "pop", 0.45));
sx(C.alarma, "pop", 0.55); for (let t = C.suena; t < C.treinta1 - 0.1; t += 0.22) sx(t, "alarma", 0.3);
for (let i = 0; i < 30; i += 3) sx(tickT0 + (i / 29) * (tickT1 - tickT0), "tick", 0.35);
[C.diez1, C.treinta2, C.cincuenta, C.setenta].forEach((t) => sx(t, "nivel", 0.55));
sx(C.gigante, "grave", 0.6); sx(C.no - 0.05, "teclado", 0.5); sx(C.sigue1, "whoosh2", 0.35);
[C.cae, C.diez2 + 0.08, C.veces].forEach((t) => sx(t + 0.1, "caida", 0.5));
sx(C.aplaude, "notif", 0.55); sx(C.mira2, "notif", 0.55); punchesD4.forEach(([t], i) => i % 2 === 0 && sx(t + 0.1, "punch", 0.45));
sx(C.jefe, "grave", 0.5); sx(C.golpe, "riser", 0.5); sx(C.golpe, "impacto", 1.0); sx(C.cien1, "nivel", 0.8);
sx(C.nace, "whoosh1", 0.5); lightCue.forEach((t) => sx(t, "pop", 0.35));
sx(C.comenta, "whoosh2", 0.5); sx(C.comenta + 0.45, "teclado", 0.5); sx(C.mandaselo, "pop", 0.5); sx(C.quien, "click", 0.8); sx(C.siga, "nivel", 0.4);
fs.writeFileSync("sfx.json", JSON.stringify({ dur: DUR, sfx: SFX }, null, 1));

// ---------- mundo ----------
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
  #m100 { left:${RB.x + RW / 2 - 1000}px; top:${RB.y - 420}px; width:2000px; text-align:center; font-size:1100px; line-height:1; font-weight:900; color:rgba(234,179,8,.12); -webkit-text-stroke:14px #eab308; opacity:0; }
  .floor { height:70px; background:linear-gradient(#1a1e2b,#0d0f16); border-top:5px solid #2c3347; border-radius:14px; }
  .card { background:#fff; border-radius:34px; box-shadow:0 30px 60px rgba(0,0,0,.5); padding:24px 28px; opacity:0; }
  #stats { left:1090px; top:690px; width:410px; padding:26px 30px; background:#fff; border-radius:34px; box-shadow:0 30px 60px rgba(0,0,0,.5); transform-origin:0% 100%; }
  .row { display:flex; align-items:center; gap:14px; height:100px; }
  .row .l { font-size:50px; font-weight:900; color:#0b0d14; letter-spacing:-.5px; flex:1; }
  .row .v { font-size:60px; font-weight:900; color:#ef4444; display:inline-block; }
  .v2 { display:flex; }
  .v2 .roll-col { color:#16a34a; }
  #world { left:0; top:0; overflow:visible; }
  #nametag { left:0; top:0; width:220px; text-align:center; padding:6px 0; background:#7c3aed; color:#fff; font-weight:900; font-size:58px; border-radius:999px; box-shadow:0 10px 30px rgba(124,58,237,.6); transform-origin:50% 100%; }
  .room { width:${RW}px; height:${RH}px; border-radius:40px; border:6px solid #2c3347; overflow:hidden;
    background: linear-gradient(rgba(7,8,12,.15), rgba(7,8,12,.8)), repeating-linear-gradient(0deg, #151925 0 78px, #0e1119 78px 84px), #151925; }
  .room .bricks { position:absolute; inset:0; background: repeating-linear-gradient(90deg, transparent 0 150px, #0e1119 150px 156px); opacity:.7; }
  .room .rfloor { position:absolute; left:0; right:0; top:${FL}px; bottom:0; background:linear-gradient(#232838,#10131c); border-top:6px solid #343c52; }
  .rnum { position:absolute; left:0; right:0; top:70px; text-align:center; font-size:54px; font-weight:900; color:#cbd5e1; letter-spacing:10px; opacity:0; }
  .rname { position:absolute; left:0; right:0; top:140px; text-align:center; font-size:128px; font-weight:900; color:#ef4444; letter-spacing:-3px; text-shadow:0 0 40px rgba(239,68,68,.45); opacity:0; }
  .rname.boss { color:#f97316; }
  .cal-h { display:flex; align-items:center; gap:14px; font-size:50px; font-weight:900; color:#0b0d14; margin-bottom:16px; }
  .cal-g { display:grid; grid-template-columns:repeat(6, 44px); gap:8px; justify-content:center; }
  .cell { width:44px; height:44px; border-radius:10px; background:#f1f5f9; display:flex; align-items:center; justify-content:center; }
  .tick { width:26px; height:26px; border-radius:50%; background:#16a34a; transform:scale(0); }
  #bubble { padding:26px 34px; background:#fff; border-radius:40px; box-shadow:0 20px 50px rgba(0,0,0,.5); opacity:0; transform-origin:0% 100%; width:440px; }
  #bubble:after { content:""; position:absolute; left:-30px; bottom:40px; border-top:22px solid transparent; border-bottom:22px solid transparent; border-right:34px solid #fff; }
  .bub-t { font-size:60px; font-weight:900; color:#dc2626; line-height:1.05; letter-spacing:-1px; display:flex; flex-wrap:wrap; }
  .c3lab { position:relative; height:62px; font-size:50px; font-weight:900; color:#fff; text-align:center; }
  .c3lab span { position:absolute; left:0; right:0; }
  .c3num { display:flex; justify-content:center; }
  .c3num .roll-col { color:#fff; }
  #phone { width:390px; height:560px; background:#0b0d14; border:10px solid #e5e7eb; border-radius:56px; padding:66px 16px 16px; opacity:0; box-shadow:0 30px 60px rgba(0,0,0,.6); }
  #phone .notch { position:absolute; left:50%; top:16px; width:110px; height:26px; margin-left:-55px; border-radius:13px; background:#e5e7eb; }
  .ph-h { display:flex; justify-content:center; margin-bottom:18px; }
  .notif { display:flex; align-items:center; gap:14px; background:#fff; border-radius:26px; padding:14px 16px; margin-bottom:16px; opacity:0; }
  .notif b { display:block; font-size:62px; font-weight:900; color:#ef4444; line-height:1; }
  .notif span { font-size:46px; font-weight:900; color:#0b0d14; letter-spacing:-1px; }
  .lvup { width:500px; text-align:center; font-size:96px; font-weight:900; letter-spacing:-2px; -webkit-text-stroke:10px #07080c; paint-order:stroke fill; opacity:0; }
  .tag { width:180px; text-align:center; padding:6px 0; background:#ef4444; color:#fff; font-weight:900; font-size:56px; border-radius:999px; opacity:0; }
  #crown, #glint { opacity:0; }
  .roll-win { overflow:hidden; }
  .roll-col { font-weight:900; text-align:center; }
  #dim { position:absolute; inset:0; background:#000; pointer-events:none; }
  #hud { position:absolute; left:70px; top:1330px; width:940px; height:150px; background:#fff; border-radius:40px; display:flex; align-items:center; gap:26px; padding:0 34px 0 18px; box-shadow:0 30px 70px rgba(0,0,0,.55); transform-origin:50% 50%; }
  #hud-badge { width:136px; height:136px; border-radius:50%; background:#0b0d14; border:7px solid #ef4444; display:flex; align-items:center; justify-content:center; flex:none; }
  #hud-badge .roll-col { color:#fff; }
  #hud-right { flex:1; display:flex; flex-direction:column; gap:14px; }
  #hud-top { display:flex; justify-content:space-between; align-items:baseline; }
  #hud-top b { font-size:48px; font-weight:900; color:#0b0d14; }
  #hud-rank { font-size:48px; font-weight:900; }
  #hud-bar { height:26px; border-radius:13px; background:#e5e7eb; overflow:hidden; }
  #hud-fill { height:100%; width:100%; transform-origin:0 50%; transform:scaleX(0); border-radius:13px; }
  #cta { position:absolute; left:80px; top:880px; width:920px; background:#fff; border-radius:44px; padding:32px; box-shadow:0 30px 80px rgba(0,0,0,.6); opacity:0; }
  .cta-row { display:flex; align-items:center; gap:20px; }
  .cta-in { flex:1; height:100px; border-radius:26px; background:#f1f5f9; display:flex; align-items:center; padding:0 26px; font-size:48px; font-weight:900; color:#0b0d14; white-space:nowrap; }
  #caret { display:inline-block; width:6px; height:56px; background:#7c3aed; margin-left:4px; }
  #cta-btn { position:relative; margin-top:24px; height:116px; border-radius:30px; background:#7c3aed; color:#fff; font-size:50px; font-weight:900; opacity:0; }
  #btn-a, #btn-b { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:18px; }
  #cursor { position:absolute; left:640px; top:200px; opacity:0; }
  #cursor .cur { filter: drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff); }
</style>
<div id="root" data-composition-id="mundo" data-width="1080" data-height="1920">
 <div id="mundo-w">
  <div id="glow"></div>
  <div id="grid"></div>
  ${embers}
  <div id="cam">
    <div id="zero-mon">0</div>
    <div id="m100">100</div>
    <div class="floor" style="left:470px; top:${LEO0[1]}px; width:1340px"></div>
    ${salas}
    <div id="stats">
      <div class="row" id="st-fuerza">${icon("barbell", "#ef4444", 58)}<span class="l">FUERZA</span><span class="v">0</span></div>
      <div class="row" id="st-dinero">${icon("coins", "#ef4444", 58)}<span class="l">DINERO</span><span class="v">0</span></div>
      <div class="row" id="st-nadie">${icon("users", "#ef4444", 58)}<span class="l">AMIGOS</span><span class="v">0</span></div>
    </div>
    <svg id="world" width="2600" height="11000" viewBox="0 0 2600 11000">
      <defs>
        <radialGradient id="auraG"><stop offset="0" stop-color="#facc15" stop-opacity=".75"/><stop offset="1" stop-color="#facc15" stop-opacity="0"/></radialGradient>
        <radialGradient id="torchG"><stop offset="0" stop-color="#f59e0b" stop-opacity=".35"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
        <clipPath id="doorClip"><path d="M-125,0 L-125,-290 A125,125 0 0 1 125,-290 L125,0 Z"/></clipPath>
        <filter id="glowF" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
        <filter id="eyeGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      ${R.map((r) => antorcha(r.x + 90, r.y + 420) + antorcha(r.x + RW - 90, r.y + 420)).join("")}
      <path id="camino-glow" d="${PATH_D}" fill="none" stroke="#a78bfa" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" opacity=".35" filter="url(#glowF)" stroke-dasharray="${Math.ceil(total) + 10}"/>
      <path id="camino" d="${PATH_D}" fill="none" stroke="#c4b5fd" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${Math.ceil(total) + 10}"/>
      ${puerta("door", DOOR[0], DOOR[1])}
      ${puerta("bdoor", ...A(RB, 640), { frame: "#ef4444", stone: "#2a1010", light: ["#fff7ed", "#fb923c", "#dc2626"] })}
      ${sofaBack}${reloj}${gigante}${saco}
      ${personaje("sombra", { skin: "#5b5b6e", hair: "#0b0b10", hood: "#26262f", hoodD: "#1a1a22", pants: "#101014", shoe: "#3f3f46", eye: "#ef4444", glow: true })}
      ${personaje("leo")}
      ${sofaFront}${impacto}
    </svg>
    ${calendario}${burbuja}${caidas}${movil}${statsJefe}${tagSombra}${corona}${estrella}${lvupHTML}
    <div id="nametag">LEO</div>
  </div>
  <div id="dim"></div>
  <div id="hud">
    <div id="hud-badge">${rollHTML(3, 92, 58)}</div>
    <div id="hud-right"><div id="hud-top"><b>NIVEL</b><span id="hud-rank">NOVATO</span></div><div id="hud-bar"><div id="hud-fill"></div></div></div>
  </div>
  ${cta}
 </div>
</div>
<script>
  window.DUR = ${DUR}; var DUR = window.DUR;
  window.C = ${JSON.stringify(C)};
  window.CAM_KEYS = ${JSON.stringify(CAM_KEYS)};
  window.SHAKES = ${JSON.stringify(SHAKES)};
  window.LEVEL_KEYS = ${JSON.stringify(LEVEL_KEYS)};
  window.LEO = ${JSON.stringify(LEO)};
  window.SOMBRA = ${JSON.stringify(SOMBRA)};
  window.DOORS = ${JSON.stringify(DOORS)};
  window.SVGT = ${JSON.stringify(SVGT)};
  window.COUNTERS = ${JSON.stringify(COUNTERS)};
  window.PATH_KEYS = ${JSON.stringify(PATH_KEYS)};
  window.BUILD = function (tl) {
    ${g.join("\n    ")}
  };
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
${SIN_SUBS ? "" : `    <div id="subs" data-composition-id="subs" data-composition-src="compositions/subs.html" data-start="0" data-duration="${DUR}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:2"></div>\n`}    <audio id="voz" class="clip" src="${AUDIO}" data-start="0" data-duration="${DUR}" data-track-index="3" data-volume="1"></audio>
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
