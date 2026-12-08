#!/usr/bin/env node
// Generador del vídeo «La última croqueta (VAR)».
// Lee palabras.json (texto del guion + tiempos de la voz) y escribe la composición de HyperFrames:
//   index.html, compositions/mesa.html (mundo, cámara, personajes) y compositions/subs.html (subtítulos),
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
// gancho
C.quien = P("quién"); C.croqueta1 = P("croqueta", 1); C.noche = P("nochebuena"); C.abuela1 = P("abuela", 1); C.pidio = P("pidió"); C.var = P("var");
// 1 · minuto noventa
C.minuto = P("minuto"); C.noventa = P("noventa"); C.queda = P("queda"); C.una = Pd("una", C.queda); C.croqueta2 = P("croqueta", 2);
C.tia = P("tía"); C.planta = P("planta"); C.servilleta1 = P("servilleta", 1); C.lado = P("lado"); C.reservarla = P("reservarla");
C.primo1 = P("primo", 1); C.ve = P("ve"); C.hueco = P("hueco"); C.entra = P("entra"); C.tenedor1 = P("tenedor", 1);
// 2 · la jugada tapada
C.justo = P("justo"); C.pincharla = P("pincharla"); C.tio = P("tío"); C.levanta = P("levanta"); C.brindar = P("brindar");
C.su = P("su", 1); C.jersey = P("jersey"); C.tapa = P("tapa"); C.jugada = P("jugada"); C.cuando2 = P("cuando", 2); C.sienta = P("sienta");
C.plato = P("plato"); C.vacio = P("vacío");
// 3 · el VAR
C.todos = P("todos"); C.senalan = P("señalan"); C.primo2 = P("primo", 2); C.tenedor2 = P("tenedor", 2); C.limpio = P("limpio");
C.vamos = P("vamos"); C.reflejo = P("reflejo"); C.horno = P("horno"); C.ahi1 = P("ahí", 1); C.izquierda = P("izquierda");
C.veis = P("veis"); C.mano1 = P("mano", 1); C.anillo1 = P("anillo", 1); C.rojo = P("rojo");
// 4 · la árbitra
C.ese = P("ese"); C.anillo2 = P("anillo", 2); C.abuela2 = P("abuela", 2); C.arbitra1 = P("árbitra", 1); C.ella = P("ella"); C.mira = P("mira");
C.repeticion = P("repetición"); C.abre = P("abre"); C.servilleta2 = P("servilleta", 2); C.ahi2 = P("ahí", 2); C.croqueta3 = P("croqueta", 3);
// clímax
C.abuela3 = P("abuela", 3); C.pide = P("pide"); C.silencio = P("silencio"); C.si = P("sí"); C.mano2 = P("mano", 2); C.proteste = P("proteste");
C.turron = P("turrón"); C.senoras = P("señoras"); C.senores = P("señores"); C.arbitra2 = P("árbitra", 2); C.comer = P("comer"); C.balon = P("balón");
// llamada a la acción
C.comenta = P("comenta"); C.come = P("come"); C.croqueta4 = P("croqueta", 4); C.casa = P("casa");
C.end = DUR;

// ---------- geometría del mundo ----------
const FEET = 1370, TB = 1180, TF = 1290, SKB = 1530, FLOOR = 1560; // pies (ocultos), borde trasero y delantero de la mesa, faldón, suelo
const XA = 1000, XT = 1500, XP = 2300, XO = 2800; // abuela, tía, primo, tío
const PL = [1900, 1238], CRQ = [1900, 1222], NAP = [1090, 1238], TUR = [1370, 1212];
const OVEN = -150, MON = 420;
// mano de un personaje en el mundo (para que la cámara encuadre justo el anillo)
function handWorld(cx, cy, armF, face, local = [61, -186]) {
  const a = ((armF + 6) * Math.PI) / 180, vx = local[0] - 60, vy = local[1] + 318;
  return [cx + face * (60 + vx * Math.cos(a) - vy * Math.sin(a)), cy - 318 + vx * Math.sin(a) + vy * Math.cos(a)];
}
const RING_A = handWorld(XA, FEET, -30, 1).map((v) => +v.toFixed(1)); // anillo de la abuela con la mano en la mesa
// el reflejo del horno: la mano va y viene (rebobinado) y se congela en «mano»
const REFL = { t0: C.vamos, base: -205, amp: 55, w: 4.2 };
const RING_R = [+(REFL.base + REFL.amp * Math.sin((C.mano1 - C.vamos) * REFL.w) + 2).toFixed(1), 1378];

const MOUTH_A = [1035, 985];
const FORK_UP = handWorld(XP, FEET, -70, -1, [61, -178]).map((v, i) => +(v + (i ? -70 : 0)).toFixed(1)); // tenedor de pie en la mano del primo

// ---------- la línea de tiza que une las jugadas ----------
const NODES = [[1900, 1090], [XT, 800], [XP, 800], [XO, 800], [1900, 1090], [OVEN, 1000], [XA, 800]];
const SEGS = NODES.slice(1).map((b, i) => { const a = NODES[i]; return [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 260], b]; });
const qLen = ([a, c, b]) => { let L = 0, p = a; for (let i = 1; i <= 60; i++) { const t = i / 60, m = 1 - t; const q = [0, 1].map((k) => m * m * a[k] + 2 * m * t * c[k] + t * t * b[k]); L += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return L; };
const lens = SEGS.map(qLen), total = lens.reduce((a, b) => a + b, 0);
const fN = (i) => lens.slice(0, i).reduce((a, b) => a + b, 0) / total;
const CHALK_D = `M ${NODES[0].join(" ")} ` + SEGS.map(([, c, b]) => `Q ${c.join(" ")} ${b.join(" ")}`).join(" ");
const CHALK_KEYS = [[0, 0], [C.tia, 0], [C.tia + 0.6, fN(1)], [C.primo1 - 0.2, fN(1)], [C.primo1 + 0.35, fN(2)], [C.tio, fN(2)], [C.tio + 0.5, fN(3)],
  [C.cuando2, fN(3)], [C.cuando2 + 1.1, fN(4)], [C.vamos, fN(4)], [C.horno, fN(5)], [C.anillo2, fN(5)], [C.abuela2 + 0.5, 1]];

// ---------- cámara ----------
const CAM_KEYS = [
  [0, 1900, 1180, 3.2], [0.35, 1900, 1185, 2.6], [C.abuela1, 1900, 1190, 2.62], [C.var, 1900, 1195, 2.78], [C.minuto, 1900, 1195, 2.8],
  [C.minuto + 0.85, 1900, 1150, 0.47], [C.queda, 1900, 1150, 0.48], [C.queda + 0.6, 1960, 1150, 1.5], [C.tia - 0.15, 1940, 1160, 1.55],
  [C.tia + 0.55, 1700, 1090, 1.05], [C.reservarla + 0.5, 1720, 1100, 1.1], [C.primo1 - 0.3, 1720, 1100, 1.1], [C.primo1 + 0.35, 2100, 1090, 1.05],
  [C.entra, 2110, 1110, 1.1], [C.entra + 0.6, 2060, 1170, 1.5], [C.pincharla + 0.3, 1975, 1205, 2.4], [C.tio - 0.05, 1975, 1205, 2.45],
  [C.tio + 0.5, 2380, 1080, 0.72], [C.brindar, 2420, 1070, 0.75], [C.brindar + 0.5, 2780, 985, 1.25], [C.jersey - 0.05, 2790, 985, 1.3],
  [C.jersey + 0.45, 2800, 964, 6.0], [C.cuando2, 2800, 968, 6.2], [C.cuando2 + 1.1, 1900, 1215, 1.7], [C.vacio, 1900, 1220, 1.8],
  [C.vacio + 0.35, 1900, 1225, 2.4], [C.todos - 0.55, 1900, 1228, 2.65], [C.todos - 0.05, 1900, 1140, 0.5],
  [C.tenedor2 - 0.2, 1900, 1140, 0.5], [C.tenedor2 + 0.3, FORK_UP[0] + 20, FORK_UP[1] + 40, 2.2], [C.vamos, FORK_UP[0] + 20, FORK_UP[1] + 40, 2.3],
  [C.horno, OVEN, 1260, 1.15], [C.ahi1, OVEN, 1265, 1.2], [Math.min(C.ahi1 + 0.4, C.izquierda - 0.05), OVEN, 1330, 2.3], [C.izquierda, OVEN, 1330, 2.35],
  [C.izquierda + 0.5, -195, 1345, 2.6], [C.anillo1, -195, 1345, 2.6], [C.anillo1 + 0.35, ...RING_R, 2.9], [C.rojo + 0.3, ...RING_R, 5.2],
  [C.anillo2 - 0.05, ...RING_R, 5.3], [C.anillo2 + 0.35, ...RING_A, 5.3], [C.abuela2, ...RING_A, 5.0], [C.abuela2 + 0.5, 1030, 1010, 1.3],
  [C.ella, 1020, 1010, 1.3], [C.ella + 0.5, 720, 1010, 0.95], [C.abre - 0.1, 730, 1010, 0.98], [C.abre + 0.4, 1080, 1120, 1.6],
  [C.croqueta3 + 0.3, 1085, 1120, 1.65], [C.croqueta3 + 0.8, 1300, 1100, 0.72], [C.pide, 1300, 1100, 0.72], [C.pide + 0.4, 1020, 1000, 1.3],
  [C.si, 1030, 1000, 1.3], [Math.min(C.mano2 + 0.3, C.proteste - 0.45), 1010, 990, 1.35], [C.proteste - 0.4, 1010, 990, 1.35], [C.proteste, 1420, 1060, 1.25],
  [C.turron + 0.5, 1420, 1060, 1.3], [C.senoras, 1420, 1060, 1.3], [C.senoras + 0.6, 1900, 1140, 0.48], [C.arbitra2 - 0.1, 1900, 1140, 0.5],
  [C.arbitra2 + 0.4, 1040, 1000, 1.35], [C.comer, 1030, 990, 1.45], [C.balon, 1030, 990, 1.5], [C.balon + 0.25, 1030, 990, 1.25],
  [C.comenta, 1030, 990, 1.25], [C.comenta + 0.6, 1750, 1190, 0.55], [DUR + 1, 1760, 1190, 0.56],
];
const SHAKES = [[0.05, 14, 0.35], [C.var, 8, 0.3], [C.servilleta1, 7, 0.3], [C.vacio, 6, 0.3], [C.turron, 5, 0.3], [C.comer, 8, 0.3], [C.balon, 16, 0.5]];

// ---------- personajes ----------
const ABUELA = {
  id: "abuela", seed: 31, start: [XA, FEET], face: [[0, 1], [C.ella, -1], [C.abre - 0.1, 1]],
  arms: [[0, 0, 0], [C.senalan, 0, 0], [C.senalan + 0.3, -80, 0], [C.tenedor2, -80, 0], [C.tenedor2 + 0.4, 0, 0],
    [C.ese, 0, 0], [C.ese + 0.3, -30, 0], [C.abuela2, -30, 0], [C.abuela2 + 0.4, 0, 0],
    [C.abre - 0.1, 0, 0], [C.abre + 0.3, -45, 0], [C.croqueta3 + 0.3, -45, 0], [C.croqueta3 + 0.7, 0, 0],
    [C.pide, 0, 0], [C.pide + 0.3, -150, 0], [C.si - 0.1, -150, 0], [C.si + 0.2, -20, 0], [C.mano2 - 0.1, -20, 0], [C.mano2 + 0.15, -178, 0],
    [C.proteste - 0.2, -178, 0], [C.proteste + 0.2, 0, 0], [C.arbitra2, 0, 0], [C.arbitra2 + 0.6, -150, 0], [C.comer + 0.2, -150, 0], [C.comer + 0.6, 0, 0]],
  expr: [[0, "smug", 0.3, 0], [C.senalan, "flat", 0.5, 0], [C.ese, "o", -0.5, 0], [C.arbitra1, "smug", 0.6, 0], [C.ella, "flat", 1, 0],
    [C.ahi2, "smile", 0.4, 0], [C.pide, "flat", 1, 0], [C.senoras, "smug", 0.5, 0], [C.arbitra2 + 0.6, "open", 0.2, 0], [C.balon + 0.6, "smile", 0.4, 0]],
  talk: [[C.si, C.si + 0.75], [C.proteste - 0.4, C.turron + 0.7]], chew: [[C.comer + 0.1, C.balon + 0.9]],
  eyeS: [[0, 1], [C.ese, 1], [C.ese + 0.2, 1.25], [C.abuela2 + 0.3, 1.25], [C.abuela2 + 0.6, 1]],
  colors: [[0, "#be185d", "#9d174d"], [C.arbitra1, "#111827", "#030712"]],
};
const TIA = {
  id: "tia", seed: 13, start: [XT, FEET], face: [[0, 1], [C.proteste - 0.3, -1], [C.turron + 0.6, 1]],
  arms: [[0, 0, 0], [C.planta, 0, 0], [C.planta + 0.3, -75, 0], [C.servilleta1 + 0.2, -75, 0], [C.lado + 0.3, 0, 0],
    [C.senalan, 0, 0], [C.senalan + 0.3, -85, 0], [C.tenedor2, -85, 0], [C.tenedor2 + 0.4, 0, 0],
    [C.proteste, 0, 0], [C.proteste + 0.25, -175, 0], [C.turron, -175, 0], [C.turron + 0.35, 0, 0]],
  expr: [[0, "flat", 0.5, 0], [C.tia, "smug", 0.8, 0], [C.reservarla, "smile", 0.5, 0], [C.hueco, "o", -0.6, 0], [C.justo, "flat", 0.8, 0],
    [C.vacio, "open", -1, 0], [C.todos, "flat", 1, 0], [C.ella, "o", -0.5, 0], [C.proteste, "open", 1, 0], [C.turron, "sad", -1, 0],
    [C.balon, "o", -0.5, 0], [C.comenta, "smile", 0.3, 0]],
  lean: [[0, 0], [C.planta, 0], [C.planta + 0.3, 8], [C.lado + 0.3, 0]],
};
const PRIMO = {
  id: "primo", seed: 17, start: [XP, FEET], face: [[0, -1]],
  arms: [[0, 0, 0], [C.entra, 0, 0], [C.entra + 0.3, -55, 0], [C.jersey + 0.6, -55, 0], [C.jersey + 1.4, -20, 0], [C.primo2 - 0.3, -20, 0],
    [C.primo2, -165, 165], [C.tenedor2 - 0.1, -165, 165], [C.tenedor2 + 0.3, -70, 0], [C.vamos + 0.5, -70, 0], [C.vamos + 0.9, 0, 0]],
  expr: [[0, "flat", 0, 0], [C.ve, "smile", 0.8, 0], [C.entra, "smug", 1, 0], [C.tio + 0.3, "o", -0.4, 0], [C.vacio, "open", -1, 0],
    [C.todos, "o", -1, 0], [C.tenedor2, "smug", 0.5, 0], [C.balon, "o", -0.5, 0], [C.comenta, "grin", 0, 0]],
  eyeS: [[0, 1], [C.ve, 1], [C.ve + 0.2, 1.35], [C.entra + 0.6, 1.35], [C.entra + 1, 1.1], [C.todos, 1.1], [C.todos + 0.2, 1.35], [C.tenedor2, 1.35], [C.tenedor2 + 0.3, 1]],
  browUp: [[0, 0], [C.ve, 0], [C.ve + 0.2, 1], [C.entra, 1], [C.entra + 0.4, 0], [C.todos, 0], [C.todos + 0.2, 1], [C.tenedor2, 1], [C.tenedor2 + 0.3, 0]],
  lean: [[0, 0], [C.entra, 0], [C.entra + 0.6, 12], [C.jersey + 0.6, 12], [C.jersey + 1.4, 0]],
  hops: [[C.primo2, 0.35, 40]],
};
const TIO = {
  id: "tio", seed: 19, start: [XO, FEET], face: [[0, -1]],
  moves: [[C.levanta, C.levanta + 0.45, XO, FEET - 150, "back"], [C.cuando2, C.sienta, XO, FEET, "io2"]],
  arms: [[0, 0, 0], [C.levanta, 0, 0], [C.brindar, -60, 0], [C.brindar + 0.25, -165, 0], [C.cuando2, -165, 0], [C.sienta, 0, 0],
    [C.senalan, 0, 0], [C.senalan + 0.3, -85, 0], [C.tenedor2, -85, 0], [C.tenedor2 + 0.4, 0, 0]],
  expr: [[0, "smile", 0.3, 0], [C.levanta, "grin", 0.5, 0], [C.sienta, "smile", 0.3, 0], [C.vacio, "o", -0.8, 0], [C.todos, "flat", 1, 0],
    [C.tenedor2, "o", -0.5, 0], [C.balon, "grin", 0, 0]],
  laugh: [[C.balon + 0.3, C.balon + 1.3]],
};
const CHARS = [ABUELA, TIA, PRIMO, TIO];

// ---------- objetos que se mueven: [t, x, y, giro, escalaX, escalaY, opacidad] ----------
const PROPS = [
  { id: "crq", keys: [[0, ...CRQ, 0, 1, 1, 0], [C.croqueta2, CRQ[0], 1060, 0, 1, 1, 0], [C.croqueta2 + 0.02, CRQ[0], 1060, 0, 1, 1, 1],
    [C.croqueta2 + 0.3, ...CRQ, 0, 1.12, 0.84, 1], [C.croqueta2 + 0.42, CRQ[0], 1206, 0, 0.95, 1.06, 1], [C.croqueta2 + 0.55, ...CRQ, 0, 1, 1, 1],
    [C.jersey + 0.6, ...CRQ, 0, 1, 1, 1], [C.jersey + 0.62, ...CRQ, 0, 1, 1, 0], [C.jersey + 0.63, NAP[0], 1226, 0, 0.2, 0.2, 0],
    [C.ahi2, NAP[0], 1226, 0, 0.2, 0.2, 0], [C.ahi2 + 0.3, NAP[0], 1222, 0, 1, 1, 1], [C.arbitra2 + 0.2, NAP[0], 1222, 0, 1, 1, 1],
    [C.arbitra2 + 0.9, ...MOUTH_A, -20, 0.6, 0.6, 1], [C.comer, ...MOUTH_A, -20, 0.6, 0.6, 1], [C.comer + 0.15, 1010, 988, -20, 0.1, 0.1, 0]] },
  { id: "fork", keys: [[0, 2190, 1150, -15, 1, 1, 0], [C.entra, 2190, 1150, -15, 1, 1, 0], [C.entra + 0.2, 2185, 1160, -12, 1, 1, 1],
    [C.pincharla, 1960, 1213, -4, 1, 1, 1], [C.tio, 1952, 1215, -4, 1, 1, 1], [C.jersey + 0.6, 1952, 1215, -4, 1, 1, 1], [C.jersey + 1.4, 2190, 1150, -15, 1, 1, 1],
    [C.tenedor2 - 0.2, 2190, 1150, -15, 1, 1, 1], [C.tenedor2 + 0.3, ...FORK_UP, 90, 1.15, 1.15, 1], [C.vamos + 0.2, ...FORK_UP, 90, 1.15, 1.15, 1],
    [C.vamos + 0.6, ...FORK_UP, 90, 1.15, 1.15, 0]] },
  { id: "napT", keys: [[0, 1560, 1214, -20, 1, 1, 0], [C.planta, 1560, 1214, -20, 1, 1, 0], [C.planta + 0.1, 1570, 1214, -20, 1, 1, 1], [C.servilleta1, 1806, 1234, 0, 1, 1, 1]] },
  { id: "napAf", keys: [[0, ...NAP, 0, 1, 1, 1], [C.servilleta2, ...NAP, 0, 1, 1, 1], [C.servilleta2 + 0.2, ...NAP, 0, 1, 0.2, 0]] },
  { id: "napAo", keys: [[0, ...NAP, 0, 1, 0, 0], [C.servilleta2 + 0.1, ...NAP, 0, 1, 0, 1], [C.servilleta2 + 0.5, ...NAP, 0, 1, 1, 1]], ease: "o3" },
  { id: "burst", keys: [[0, ...MOUTH_A, 0, 0.3, 0.3, 0], [C.comer + 0.05, ...MOUTH_A, 0, 0.3, 0.3, 0], [C.comer + 0.08, ...MOUTH_A, 0, 0.4, 0.4, 1], [C.comer + 0.6, MOUTH_A[0], MOUTH_A[1] + 30, 0, 1.7, 1.7, 0]], ease: "o3" },
];
// líneas que se dibujan: [t, fracción]
const DRAWS = [
  { ids: ["chalk-m"], keys: CHALK_KEYS },
  { ids: ["varrect"], keys: [[0, 0], [C.pidio, 0], [C.var, 1]] },
  { ids: ["pl-1", "pl-2", "pl-3", "pl-4", "pl-5", "pl-6", "pl-7", "pl-8"], keys: [[0, 0], [C.noventa, 0], [C.noventa + 0.7, 1]] },
  { ids: ["hueco-c"], keys: [[0, 0], [C.hueco, 0], [C.hueco + 0.35, 1]] },
  { ids: ["arr-1", "arr-2", "arr-3"], keys: [[0, 0], [C.senalan, 0], [C.senalan + 0.5, 1]] },
  { ids: ["ring-c"], keys: [[0, 0], [C.anillo1, 0], [C.anillo1 + 0.4, 1]] },
  { ids: ["mon-c"], keys: [[0, 0], [C.mira, 0], [C.mira + 0.4, 1]] },
  { ids: ["gleam"], keys: [[0, 0], [C.limpio, 0], [C.limpio + 0.35, 1]] },
];
const ROLLS = [
  { id: "quedan-n", h: 84, keys: [[0, 24], [C.queda, 24], [C.una + 0.05, 1]] },
  { id: "sc-a", h: 84, keys: [[0, 0], [C.balon, 0], [C.balon + 0.4, 1]] },
];

// ---------- iconos (Phosphor) ----------
const icon = (name, color, size, extra = "") => fs.readFileSync(`assets/icons/${name}-fill.svg`, "utf8")
  .replace("<svg ", `<svg width="${size}" height="${size}" style="color:${color};flex:none" ${extra} `);
function rollHTML(n, h, fsz) { return Array.from({ length: n }, () => `<div class="roll-win" style="height:${h}px"><div class="roll-col" style="font-size:${fsz}px; line-height:${h}px; width:${Math.round(fsz * 0.74)}px">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<div style="height:${h}px">${d}</div>`).join("")}</div></div>`).join(""); }

// ---------- personajes (SVG articulado: parpadea, habla, mastica, señala) ----------
const HAIR = {
  short: (c) => `<path d="M-78,-424 C-86,-512 72,-534 82,-436 C66,-474 26,-484 -6,-474 C-30,-494 -62,-472 -78,-424 Z" fill="${c}"/>`,
  moño: (c) => `<circle cx="6" cy="-500" r="34" fill="${c}"/><path d="M-80,-418 C-90,-516 86,-520 80,-418 C66,-470 30,-478 0,-468 C-30,-478 -66,-470 -80,-418 Z" fill="${c}"/>`,
  larga: (c) => `<path d="M-80,-420 C-86,-516 84,-520 80,-420 C70,-462 40,-484 8,-476 C-20,-486 -60,-470 -80,-420 Z" fill="${c}"/>`,
  pincho: (c) => `<path d="M-78,-428 L-74,-478 L-50,-466 L-36,-506 L-12,-478 L10,-514 L30,-480 L56,-500 L60,-462 L80,-432 C64,-470 -40,-474 -78,-428 Z" fill="${c}"/>`,
  calvo: (c) => `<ellipse cx="-74" cy="-436" rx="12" ry="24" fill="${c}"/><ellipse cx="74" cy="-436" rx="12" ry="24" fill="${c}"/>`,
};
function personaje(id, o) {
  const { skin = "#f2c6a0", hair = "#2b1d14", style = "short", hood = "#6b7280", hoodD = "#4b5563", pants = "#1f2937", shoe = "#e5e7eb", back = "", headX = "", torsoX = "", handF = "", armX = "" } = o;
  return `<g id="${id}" style="--hood:${hood};--hoodD:${hoodD}"><g class="inner">
  <g class="body">
    <g class="legB"><rect x="-42" y="-190" width="40" height="180" rx="20" fill="${pants}"/><path d="M-50,-16 h50 a12,12 0 0 1 12,12 v8 h-62 z" fill="${shoe}"/></g>
    <g class="armB"><rect x="-80" y="-334" width="38" height="152" rx="19" style="fill:var(--hoodD)"/><circle cx="-61" cy="-178" r="21" fill="${skin}"/></g>
    <g class="legF"><rect x="2" y="-190" width="40" height="180" rx="20" fill="${pants}"/><path d="M0,-16 h52 a12,12 0 0 1 12,12 v8 h-64 z" fill="${shoe}"/></g>
    <g class="torso"><rect x="-78" y="-352" width="156" height="192" rx="50" style="fill:var(--hood)"/>
      <rect x="-46" y="-242" width="92" height="40" rx="14" fill="#000" opacity=".12"/>${torsoX}</g>
    <g class="armF"><rect x="42" y="-334" width="38" height="152" rx="19" style="fill:var(--hoodD)"/><circle cx="61" cy="-178" r="21" fill="${skin}"/>${armX}<g class="handF">${handF}</g></g>
    <g class="head">
      ${back}
      <rect x="-18" y="-366" width="36" height="32" fill="${skin}"/>
      <circle cx="-70" cy="-416" r="15" fill="${skin}"/>
      <circle cx="0" cy="-420" r="74" fill="${skin}"/>
      ${HAIR[style](hair)}
      <circle cx="-40" cy="-392" r="11" fill="#ef8f8f" opacity=".35"/><circle cx="44" cy="-392" r="11" fill="#ef8f8f" opacity=".35"/>
      <g class="eyes"><ellipse cx="-24" cy="-420" rx="10" ry="14" fill="#111"/><ellipse cx="28" cy="-420" rx="10" ry="14" fill="#111"/>
        <circle cx="-21" cy="-425" r="3.5" fill="#fff"/><circle cx="31" cy="-425" r="3.5" fill="#fff"/></g>
      <path class="browL" d="M-40,-450 L-10,-450" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>
      <path class="browR" d="M12,-450 L42,-450" stroke="${hair}" stroke-width="8" stroke-linecap="round"/>
      ${headX}
      <path class="mouth" d="M-17,-382 L17,-382" stroke="#3b1d12" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
  </g>
</g></g>`;
}
const gafas = `<g fill="none" stroke="#374151" stroke-width="5"><circle cx="-24" cy="-420" r="20"/><circle cx="28" cy="-420" r="20"/><path d="M-4,-422 L8,-422 M-44,-424 L-66,-430"/></g>`;
const barba = `<path d="M-64,-412 C-62,-338 -22,-316 0,-316 C22,-316 62,-338 64,-412 C52,-380 30,-366 0,-366 C-30,-366 -52,-380 -64,-412 Z" fill="#6b4a32"/>
  <path d="M-30,-389 Q0,-404 30,-389 Q0,-378 -30,-389 Z" fill="#6b4a32"/>`;
const melena = `<path d="M-82,-432 C-104,-330 -98,-296 -64,-292 L64,-292 C98,-296 104,-330 82,-432 Z" fill="#5b3a24"/>`;
const copo = (x, y) => `<g transform="translate(${x},${y})"><g class="flake"><path d="M0,-11 V11 M-9.5,-5.5 L9.5,5.5 M-9.5,5.5 L9.5,-5.5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g>`;
const zig = (y) => `<path d="M-78,${y} ${Array.from({ length: 9 }, (_, i) => `L${-78 + (i + 1) * 17.3},${y + (i % 2 ? 0 : -14)}`).join(" ")}" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round"/>`;
const jersey = `<g clip-path="url(#tioClip)">${zig(-318)}${zig(-186)}
  <g transform="translate(0,-252)"><path d="M-16,-20 C-34,-40 -38,-56 -30,-64 M-24,-48 L-40,-50 M16,-20 C34,-40 38,-56 30,-64 M24,-48 L40,-50" stroke="#fde68a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="0" rx="24" ry="28" fill="#8b5a3c"/><circle cx="-9" cy="-6" r="4" fill="#111"/><circle cx="9" cy="-6" r="4" fill="#111"/><circle class="nose" cx="0" cy="14" r="9" fill="#ef4444"/></g>
  ${copo(-50, -255)}${copo(50, -255)}${copo(-30, -350)}${copo(30, -165)}</g>`;
const silbato = `<g id="abuela-ref" style="opacity:0"><path d="M-34,-352 L0,-326 L34,-352" stroke="#fff" stroke-width="8" fill="none" stroke-linejoin="round"/>
  <path d="M-30,-348 Q0,-280 30,-348" stroke="#e5e7eb" stroke-width="4" fill="none"/><rect x="-14" y="-300" width="40" height="20" rx="9" fill="#d1d5db" stroke="#9ca3af" stroke-width="3"/><circle cx="-12" cy="-290" r="12" fill="#d1d5db" stroke="#9ca3af" stroke-width="3"/></g>
  <g id="abuela-btn">${[-320, -280, -240].map((y) => `<circle cx="0" cy="${y}" r="6" fill="#fce7f3"/>`).join("")}</g>`;
const anillo = `<circle cx="61" cy="-186" r="9" fill="none" stroke="#ef4444" stroke-width="6"/><circle cx="61" cy="-197" r="5" fill="#ef4444"/>`;
const copa = `<g id="tio-glass" style="opacity:0"><path d="M61,-196 V-232 M48,-196 H74" stroke="#e5e7eb" stroke-width="5" stroke-linecap="round"/>
  <path d="M42,-282 H80 L76,-252 Q61,-226 46,-252 Z" fill="rgba(255,255,255,.25)" stroke="#e5e7eb" stroke-width="4"/><path d="M45,-262 H77 L75,-252 Q61,-230 47,-252 Z" fill="#b91c1c"/></g>`;

// ---------- piezas del mundo ----------
const mesaTop = `<defs><linearGradient id="cesped" x1="0" x2="1"><stop offset="0" stop-color="#15803d"/><stop offset="1" stop-color="#166534"/></linearGradient>
    <pattern id="franjas" width="120" height="200" patternUnits="userSpaceOnUse"><rect width="60" height="200" fill="#000" opacity=".08"/></pattern></defs>
  <path d="M700,${TB} L3100,${TB} L3160,${TF} L640,${TF} Z" fill="url(#cesped)"/>
  <path d="M700,${TB} L3100,${TB} L3160,${TF} L640,${TF} Z" fill="url(#franjas)"/>
  <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85" stroke-dasharray="1 1.2" pathLength="1">
    <path id="pl-1" d="M720,1188 L3080,1188" pathLength="1"/><path id="pl-2" d="M660,1282 L3140,1282" pathLength="1"/>
    <path id="pl-3" d="M720,1188 L660,1282" pathLength="1"/><path id="pl-4" d="M3080,1188 L3140,1282" pathLength="1"/>
    <path id="pl-5" d="M1900,1188 L1900,1282" pathLength="1"/><ellipse id="pl-6" cx="1900" cy="1236" rx="190" ry="40" pathLength="1"/>
    <path id="pl-7" d="M712,1202 L905,1202 L895,1268 L672,1268" pathLength="1"/><path id="pl-8" d="M3088,1202 L2895,1202 L2905,1268 L3128,1268" pathLength="1"/>
  </g>
  <path d="M640,${TF} L3160,${TF} L3160,${SKB} L640,${SKB} Z" fill="#14532d"/>
  <rect x="640" y="${TF}" width="2520" height="10" fill="#fff" opacity=".85"/>
  <rect x="640" y="${SKB - 30}" width="2520" height="30" fill="url(#candy)"/>
  ${Array.from({ length: 21 }, (_, i) => `<g class="tlight" transform="translate(${700 + i * 120},${i % 2 ? 1440 : 1380})"><path d="M0,-16 V16 M-14,-8 L14,8 M-14,8 L14,-8" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/></g>`).join("")}`;
const plato = `<g transform="translate(${PL[0]},${PL[1]})"><ellipse cx="0" cy="6" rx="138" ry="36" fill="#000" opacity=".3"/><ellipse cx="0" cy="0" rx="134" ry="34" fill="#f8fafc"/>
  <ellipse cx="0" cy="-2" rx="96" ry="22" fill="#e2e8f0"/><ellipse cx="0" cy="0" rx="134" ry="34" fill="none" stroke="#b91c1c" stroke-width="5"/>
  <g id="crumbs">${[[-40, -4], [-18, 6], [10, -8], [34, 4], [52, -2], [-6, 10], [24, 12], [-58, 4]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${4 + (i % 3)}" ry="3" fill="#b45309"/>`).join("")}</g>
  <g id="ghost" style="opacity:0"><rect x="-48" y="-40" width="96" height="48" rx="24" fill="none" stroke="#fde68a" stroke-width="5" stroke-dasharray="12 9"/></g></g>`;
const croqueta = `<g id="crq"><ellipse cx="0" cy="22" rx="44" ry="9" fill="#000" opacity=".25"/><rect x="-46" y="-24" width="92" height="46" rx="23" fill="#d97706"/>
  <rect x="-46" y="-24" width="92" height="46" rx="23" fill="url(#rebozado)"/><path d="M-30,-14 Q-6,-22 22,-16" stroke="#fde68a" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/></g>`;
const tenedor = `<g id="fork"><g fill="#cbd5e1" stroke="#64748b" stroke-width="2">
  <path d="M0,-12 H40 M0,-4 H40 M0,4 H40 M0,12 H40" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
  <path d="M38,-15 H54 Q66,0 54,15 H38 Z"/><rect x="54" y="-6" width="120" height="12" rx="6"/></g>
  <path id="gleam" d="M60,-2 L170,-2" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1"/></g>`;
const servT = `<g id="napT"><path d="M-48,-14 L44,-20 L52,14 L-44,18 Z" fill="#dc2626"/><path d="M-48,-14 L52,14" stroke="#fff" stroke-width="4" opacity=".6"/></g>`;
const servA = `<g id="napAf"><path d="M-56,14 L0,-26 L56,14 Z" fill="#fff" stroke="#e5e7eb" stroke-width="3"/><path d="M-30,0 L30,0" stroke="#dc2626" stroke-width="4"/></g>
  <g id="napAo"><path d="M-80,-24 L80,-24 L92,22 L-92,22 Z" fill="#fff" stroke="#e5e7eb" stroke-width="3"/><path d="M-70,-16 L70,-16 M-80,14 L80,14" stroke="#dc2626" stroke-width="4"/></g>`;
const turron = `<g transform="translate(${TUR[0]},${TUR[1]})"><rect x="-80" y="-22" width="160" height="40" rx="8" fill="#f5deb3" stroke="#d6b98c" stroke-width="3"/>
  ${[-56, -30, -6, 20, 46].map((x, i) => `<ellipse cx="${x}" cy="${-4 + (i % 2) * 8}" rx="9" ry="6" fill="#b07a4a"/>`).join("")}</g>`;
const vela = (x) => `<g transform="translate(${x},1222)"><rect x="-12" y="-70" width="24" height="70" rx="6" fill="#fef3c7"/><path class="flame" d="M0,-122 C22,-96 16,-74 0,-70 C-16,-74 -22,-96 0,-122 Z" fill="#f59e0b"/><circle cx="0" cy="-92" r="70" fill="url(#velaG)"/></g>`;
const arbol = `<g transform="translate(1900,${TB})">${[[0, -480, 120], [0, -380, 170], [0, -270, 220], [0, -150, 270]].map(([x, y, w]) => `<path d="M${-w / 2},${y + 140} L0,${y - 10} L${w / 2},${y + 140} Z" fill="#14532d"/>`).join("")}
  <path d="M0,-520 l12,26 28,2 -22,18 8,28 -26,-16 -26,16 8,-28 -22,-18 28,-2 Z" fill="#facc15"/>
  ${Array.from({ length: 16 }, (_, i) => { const r = ((i * 37) % 100) / 100, y = -440 + (i / 16) * 420, w = 30 + (i / 16) * 110; return `<circle class="tlight" cx="${((r - 0.5) * 2 * w).toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="${["#ef4444", "#facc15", "#38bdf8", "#f472b6"][i % 4]}"/>`; }).join("")}</g>`;
const guirnalda = (() => { const pts = []; let d = "M300,560"; for (let x = 300; x < 3300; x += 500) { d += ` Q${x + 250},680 ${x + 500},560`; for (let k = 1; k < 5; k++) { const t = k / 5, m = 1 - t; pts.push([m * m * x + 2 * m * t * (x + 250) + t * t * (x + 500), m * m * 560 + 2 * m * t * 680 + t * t * 560]); } }
  return `<path d="${d}" stroke="#334155" stroke-width="6" fill="none"/>${pts.map(([x, y], i) => `<g transform="translate(${x.toFixed(0)},${(y + 14).toFixed(0)})"><rect x="-6" y="-14" width="12" height="10" fill="#475569"/><ellipse class="bulb" cx="0" cy="8" rx="11" ry="16" fill="${["#ef4444", "#facc15", "#22c55e", "#38bdf8"][i % 4]}"/></g>`).join("")}`; })();
const horno = `<g transform="translate(${OVEN},0)">
  <rect x="-230" y="1060" width="460" height="${FLOOR - 1060}" rx="18" fill="#cbd5e1" stroke="#94a3b8" stroke-width="6"/>
  <rect x="-230" y="1060" width="460" height="70" rx="14" fill="#94a3b8"/>${[-150, -75, 75, 150].map((x) => `<circle cx="${x}" cy="1095" r="16" fill="#334155"/>`).join("")}
  <rect x="-60" y="1080" width="120" height="30" rx="6" fill="#0f172a"/><text x="0" y="1104" text-anchor="middle" font-family="Inter" font-weight="900" font-size="24" fill="#22c55e">21:59</text>
  <rect x="-170" y="1170" width="340" height="16" rx="8" fill="#64748b"/>
  <rect x="-160" y="1220" width="320" height="220" rx="16" fill="#0b1220" stroke="#475569" stroke-width="8"/>
  <g clip-path="url(#glassClip)">
    <rect x="-160" y="1220" width="320" height="220" fill="url(#cristal)"/>
    <path d="M-160,1405 L160,1405" stroke="#64748b" stroke-width="4" opacity=".7"/>
    <g opacity=".85"><rect x="70" y="1250" width="80" height="150" rx="26" fill="#7f1d1d"/><path d="M70,1300 l13,-10 13,10 13,-10 13,10 13,-10 13,10" stroke="#fca5a5" stroke-width="4" fill="none"/></g>
    <ellipse cx="30" cy="1402" rx="30" ry="7" fill="#94a3b8" opacity=".7"/>
    <g id="refl-hand-wrap" transform="translate(${-OVEN},0)"><g id="refl-hand"><g>
      <rect x="-420" y="1378" width="420" height="18" rx="9" fill="#9d174d" opacity=".9"/><circle cx="0" cy="1386" r="14" fill="#d9a07f"/>
      <circle cx="2" cy="1378" r="7" fill="none" stroke="#ef4444" stroke-width="4"/><rect x="6" y="1386" width="26" height="13" rx="6" fill="#d97706"/></g></g></g>
    <circle id="ring-c" cx="${RING_R[0] - OVEN}" cy="${RING_R[1]}" r="24" fill="none" stroke="#ef4444" stroke-width="5" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1"/>
    <path id="glass-shine" d="M-120,1220 L-40,1220 L-140,1440 L-220,1440 Z" fill="#fff" opacity=".07"/>
  </g>
  <rect x="-120" y="1460" width="240" height="14" rx="7" fill="#64748b"/></g>`;
const monitor = `<g transform="translate(${MON},0)"><rect x="-12" y="1110" width="24" height="${FLOOR - 1120}" fill="#475569"/><ellipse cx="0" cy="${FLOOR - 4}" rx="90" ry="14" fill="#334155"/>
  <rect x="-186" y="886" width="372" height="236" rx="18" fill="#0f172a" stroke="#475569" stroke-width="8"/>
  <g id="mon-logo"><text x="-30" y="1032" text-anchor="middle" font-family="Inter" font-weight="900" font-size="96" fill="#fff">VAR</text><circle class="tlight" cx="110" cy="1000" r="16" fill="#ef4444"/></g>
  <g id="mon-replay" style="opacity:0"><rect x="-176" y="896" width="352" height="216" rx="10" fill="#1e293b"/>
    <rect x="-176" y="1010" width="210" height="18" rx="9" fill="#9d174d"/><circle cx="34" cy="1019" r="16" fill="#d9a07f"/><circle cx="36" cy="1009" r="8" fill="none" stroke="#ef4444" stroke-width="4"/>
    <circle id="mon-c" cx="36" cy="1009" r="30" fill="none" stroke="#ef4444" stroke-width="6" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1"/>
    <text x="0" y="958" text-anchor="middle" font-family="Inter" font-weight="900" font-size="50" fill="#fff">REPETICIÓN</text></g></g>`;
const flecha = (id, a, c, b) => { const ang = (Math.atan2(b[1] - c[1], b[0] - c[0]) * 180) / Math.PI;
  return `<path id="${id}" d="M${a.join(",")} Q${c.join(",")} ${b.join(",")}" fill="none" stroke="#ef4444" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1"/>
  <path class="arrhead" d="M0,-20 L34,0 L0,20 Z" fill="#ef4444" transform="translate(${b.join(",")}) rotate(${ang.toFixed(1)})" style="opacity:0"/>`; };
const flechas = `<g id="arrows">${flecha("arr-1", [XT + 30, 820], [1900, 650], [XP - 70, 800])}${flecha("arr-2", [XO - 30, 820], [2560, 680], [XP + 70, 800])}${flecha("arr-3", [XA + 30, 820], [1650, 500], [XP - 80, 760])}</g>`;

// ---------- piezas HTML dentro del mundo ----------
const tag = (id, x, txt, bg) => `<div class="ntag" id="${id}" style="left:${x - 170}px; top:690px; background:${bg}">${txt}</div>`;
const mundoHTML_items = `
  <div id="qmark" style="left:${PL[0] + 40}px; top:1000px">?</div>
  <div id="chip24" class="wcard" style="left:1745px; top:1330px">${icon("calendar-star", "#dc2626", 40)}<span>24 DIC</span></div>
  <div id="varlab" style="left:${PL[0] - 90}px; top:1108px">VAR</div>
  <div id="quedan" class="wcard col" style="left:1650px; top:960px"><span class="ql">QUEDAN</span><div class="qn" id="quedan-n">${rollHTML(2, 84, 70)}</div></div>
  ${tag("tag-tia", XT, "TÍA", "#0d9488")}${tag("tag-primo", XP, "PRIMO", "#dc2626")}${tag("tag-tio", XO, "TÍO", "#b91c1c")}
  <div class="ntag" id="tag-arb" style="left:${XA - 210}px; top:690px; width:420px; background:#111827; border:6px solid #facc15">${icon("megaphone", "#facc15", 56)}<span>ÁRBITRA</span></div>
  <div id="reservada" style="left:1690px; top:1140px">RESERVADA</div>
  <div id="hueco-l" class="wchip" style="left:1955px; top:1300px; background:#16a34a">HUECO</div>
  <div id="limpio" style="left:${FORK_UP[0] - 150}px; top:${FORK_UP[1] - 115}px">${icon("check-circle", "#16a34a", 34)}<span>LIMPIO</span></div>
  <div id="shh" class="bubble" style="left:1090px; top:800px">¡SHHH!</div>
  <div id="habla" class="bubble" style="left:1068px; top:720px; width:330px"><span id="habla-t">${[..."¡SÍ, HA SIDO MANO!"].map((ch, i) => `<span id="hb-${i}" style="display:none">${ch}</span>`).join("")}</span></div>
  <div id="manocard" style="left:820px; top:660px">${icon("hand-palm", "#111827", 60)}<span>MANO</span></div>
  <div id="lock" style="left:${TUR[0] - 50}px; top:1110px">${icon("lock", "#dc2626", 100)}</div>
  <div id="ball" style="left:1070px; top:830px">${icon("soccer-ball", "#fff", 110)}</div>
  <div id="glint" style="left:${NAP[0] - 50}px; top:1130px">${icon("sparkle", "#fde68a", 100)}</div>
  <div id="clink" style="left:${XO - 230}px; top:760px">${icon("sparkle", "#fde68a", 90)}</div>`;

// ---------- animaciones GSAP de tarjetas y textos (cada una arranca en su palabra) ----------
const g = [];
const at = (t) => (+t).toFixed(3);
const popIn = (sel, t, extra = "") => g.push(`tl.fromTo("${sel}", {scale:0, opacity:0${extra ? ", " + extra : ""}}, {scale:1, opacity:1, duration:.45, ease:"back.out(1.8)"}, ${at(t)});`);
const fadeOut = (sel, t, d = 0.3) => g.push(`tl.to("${sel}", {opacity:0, duration:${d}, ease:"power2.in"}, ${at(t)});`);
// gancho
g.push(`tl.fromTo("#qmark", {scale:0, opacity:0, rotation:-25}, {scale:1, opacity:1, rotation:0, duration:.5, ease:"back.out(2.2)"}, ${at(C.quien)});`);
g.push(`tl.to("#qmark", {rotation:10, duration:.5, ease:"sine.inOut", yoyo:true, repeat:4}, ${at(C.quien + 0.5)});`);
fadeOut("#qmark", C.pidio, 0.25);
g.push(`tl.fromTo("#ghost", {opacity:0}, {opacity:1, duration:.25}, ${at(C.croqueta1)}); tl.to("#ghost", {opacity:.35, duration:.3, yoyo:true, repeat:5}, ${at(C.croqueta1 + 0.3)});`);
fadeOut("#ghost", C.minuto, 0.2);
popIn("#chip24", C.noche); fadeOut("#chip24", C.pidio, 0.2);
g.push(`tl.fromTo("#varlab", {scale:2.4, opacity:0}, {scale:1, opacity:1, duration:.3, ease:"power4.out"}, ${at(C.var)});`);
fadeOut(["#varlab"].join(), C.minuto + 0.2, 0.25); g.push(`tl.to("#varrect", {opacity:0, duration:.25}, ${at(C.minuto + 0.2)});`);
g.push(`tl.to("#crumbs", {opacity:0, duration:.3}, ${at(C.queda)}); tl.to("#crumbs", {opacity:1, duration:.01}, ${at(C.jersey + 0.62)});`);
// marcador y jugadas
g.push(`tl.fromTo("#sb", {y:300, opacity:0}, {y:0, opacity:1, duration:.6, ease:"back.out(1.4)"}, ${at(C.minuto)});`);
const CHIPS = [[C.minuto + 0.5, "1 · MINUTO 90"], [C.justo, "2 · LA JUGADA TAPADA"], [C.todos, "3 · EL VAR"], [C.ese, "4 · LA ÁRBITRA"], [C.pide, "FINAL · EL VEREDICTO"]];
CHIPS.forEach(([t], i) => {
  g.push(`tl.fromTo("#chip-${i}", {opacity:0, y:30}, {opacity:1, y:0, duration:.35, ease:"back.out(2)"}, ${at(t)});`);
  if (CHIPS[i + 1]) g.push(`tl.to("#chip-${i}", {opacity:0, y:-30, duration:.25}, ${at(CHIPS[i + 1][0] - 0.25)});`);
});
popIn("#quedan", C.queda); fadeOut("#quedan", C.tia, 0.3);
// 1 · minuto noventa
[["#tag-tia", C.tia + 0.35, C.primo1], ["#tag-primo", C.primo1 + 0.2, C.entra], ["#tag-tio", C.tio + 0.3, C.levanta + 0.25], ["#tag-arb", C.arbitra1, C.abre]].forEach(([s, a, b]) => { popIn(s, a, "y:30"); fadeOut(s, b, 0.3); });
g.push(`tl.fromTo("#reservada", {scale:2.2, opacity:0, rotation:-25}, {scale:1, opacity:1, rotation:-8, duration:.3, ease:"power4.out"}, ${at(C.reservarla)});`);
g.push(`tl.to("#reservada", {opacity:0, duration:.25}, ${at(C.entra)}); tl.to("#reservada", {opacity:1, duration:.25}, ${at(C.plato)});`);
g.push(`tl.to("#reservada", {y:140, rotation:40, opacity:0, duration:.7, ease:"power2.in"}, ${at(C.vacio + 0.7)});`);
popIn("#hueco-l", C.hueco); fadeOut("#hueco-l", C.entra - 0.1, 0.2); g.push(`tl.to("#hueco-c", {opacity:0, duration:.3}, ${at(C.entra + 0.3)});`);
g.push(`tl.fromTo("#slow", {opacity:0, x:-60}, {opacity:1, x:0, duration:.35, ease:"power3.out"}, ${at(C.entra)}); tl.to("#slow", {opacity:0, duration:.25}, ${at(C.tio)});`);
g.push(`tl.fromTo("#slowvig", {opacity:0}, {opacity:1, duration:.5}, ${at(C.entra)}); tl.to("#slowvig", {opacity:0, duration:.3}, ${at(C.tio)});`);
// 2 · la jugada tapada
g.push(`tl.to("#tio-glass", {opacity:1, duration:.2}, ${at(C.levanta)}); tl.to("#tio-glass", {opacity:0, duration:.3}, ${at(C.sienta + 0.3)});`);
popIn("#clink", C.brindar + 0.25); fadeOut("#clink", C.brindar + 0.8, 0.3);
// 3 · el VAR
g.push(`tl.to("#arrows .arrhead", {opacity:1, duration:.15}, ${at(C.senalan + 0.45)}); tl.to("#arrows", {opacity:0, duration:.3}, ${at(C.tenedor2)});`);
g.push(`tl.fromTo("#limpio", {scale:2.2, opacity:0, rotation:15}, {scale:1, opacity:1, rotation:-10, duration:.3, ease:"power4.out"}, ${at(C.limpio)}); tl.to("#limpio", {opacity:0, duration:.25}, ${at(C.vamos + 0.3)});`);
g.push(`tl.fromTo("#varov", {opacity:0}, {opacity:1, duration:.3}, ${at(C.vamos)}); tl.to("#varov", {opacity:0, duration:.2}, ${at(C.anillo2 + 0.1)});`);
g.push(`tl.set("#var-rw", {opacity:0}, ${at(C.mano1)}); tl.fromTo("#var-pause", {opacity:0, scale:1.4}, {opacity:1, scale:1, duration:.2}, ${at(C.mano1)});`);
g.push(`tl.fromTo("#cursor", {opacity:0, x:420, y:520}, {opacity:1, x:0, y:0, duration:.6, ease:"power3.out"}, ${at(C.izquierda)}); tl.to("#cursor", {opacity:0, duration:.2}, ${at(C.anillo1)});`);
// 4 · la árbitra
g.push(`tl.to("#abuela-ref", {opacity:1, duration:.3}, ${at(C.arbitra1)}); tl.to("#abuela-btn", {opacity:0, duration:.3}, ${at(C.arbitra1)});`);
g.push(`tl.to("#mon-logo", {opacity:0, duration:.2}, ${at(C.mira)}); tl.to("#mon-replay", {opacity:1, duration:.25}, ${at(C.mira)});`);
g.push(`tl.fromTo("#glint", {scale:0, opacity:0, rotation:-90}, {scale:1, opacity:1, rotation:0, duration:.35, ease:"back.out(2)"}, ${at(C.croqueta3)}); tl.to("#glint", {scale:0, opacity:0, duration:.25}, ${at(C.croqueta3 + 0.6)});`);
// clímax
popIn("#shh", C.silencio); fadeOut("#shh", C.si - 0.1, 0.2);
popIn("#habla", C.si);
{ const txt = [..."¡SÍ, HA SIDO MANO!"], t0 = C.si, t1 = C.mano2 + 0.2; txt.forEach((_, i) => g.push(`tl.set("#hb-${i}", {display:"inline"}, ${at(t0 + (i / (txt.length - 1)) * (t1 - t0))});`)); }
fadeOut("#habla", C.proteste - 0.3, 0.25);
g.push(`tl.fromTo("#manocard", {scale:0, opacity:0, rotation:-30}, {scale:1, opacity:1, rotation:-8, duration:.4, ease:"back.out(2)"}, ${at(C.mano2)}); tl.to("#manocard", {opacity:0, duration:.25}, ${at(C.proteste - 0.3)});`);
g.push(`tl.fromTo("#lock", {scale:2.5, opacity:0}, {scale:1, opacity:1, duration:.3, ease:"power4.out"}, ${at(C.turron)});`);
g.push(`tl.fromTo("#ball", {scale:0, opacity:0, rotation:-180}, {scale:1, opacity:1, rotation:0, duration:.45, ease:"back.out(2)"}, ${at(C.balon)}); tl.to("#ball", {opacity:0, duration:.3}, ${at(C.comenta)});`);
g.push(`tl.to("#sc-a-box", {backgroundColor:"#16a34a", duration:.3}, ${at(C.balon)}); tl.to("#sb-clock", {opacity:0, duration:.1}, ${at(C.balon)}); tl.fromTo("#sb-final", {opacity:0, scale:1.5}, {opacity:1, scale:1, duration:.3, ease:"back.out(2)"}, ${at(C.balon)});`);
g.push(`tl.fromTo("#sb", {scale:1}, {scale:1.06, duration:.15, yoyo:true, repeat:1}, ${at(C.balon)}); tl.fromTo("#sb", {scale:1}, {scale:1.04, duration:.15, yoyo:true, repeat:1}, ${at(C.senoras)});`);
g.push(`tl.to("#chalk", {attr:{"stroke-width":16}, opacity:.9, duration:.6}, ${at(C.senoras)});`);
// llamada a la acción
const TYPED = "En mi casa, mi padre";
g.push(`tl.fromTo("#cta", {y:260, opacity:0}, {y:0, opacity:1, duration:.55, ease:"back.out(1.4)"}, ${at(C.comenta)});`);
{ const t0 = C.comenta + 0.45, t1 = C.croqueta4 + 0.3; [...TYPED].forEach((_, i) => g.push(`tl.set("#ct-${i}", {display:"inline"}, ${at(t0 + (i / (TYPED.length - 1)) * (t1 - t0))});`)); }
{ const n = Math.max(0, Math.floor((DUR - C.comenta - 0.4) / 0.25) - 1); g.push(`tl.fromTo("#caret", {opacity:1}, {opacity:0, duration:.25, repeat:${n}, yoyo:true, ease:"steps(1)"}, ${at(C.comenta + 0.4)});`); }
g.push(`tl.fromTo("#ccursor", {x:330, y:330, opacity:0}, {x:0, y:0, opacity:1, duration:.75, ease:"power3.out"}, ${at(C.croqueta4 + 0.3)});`);
g.push(`tl.to("#ccursor", {scale:.82, duration:.08}, ${at(C.casa)}); tl.to("#ccursor", {scale:1, duration:.12}, ${at(C.casa + 0.08)});`);
g.push(`tl.to("#cta-btn", {scale:.94, duration:.08}, ${at(C.casa)}); tl.to("#cta-btn", {scale:1, duration:.2, ease:"back.out(3)"}, ${at(C.casa + 0.08)});`);
g.push(`tl.to("#cta-btn", {backgroundColor:"#16a34a", duration:.25}, ${at(C.casa + 0.1)}); tl.to("#btn-a", {opacity:0, duration:.12}, ${at(C.casa + 0.1)}); tl.fromTo("#btn-b", {opacity:0, scale:.6}, {opacity:1, scale:1, duration:.3, ease:"back.out(2)"}, ${at(C.casa + 0.15)});`);
// los puntos de la línea de tiza aparecen cuando llega la línea
NODES.forEach((_, i) => { const tt = [0, C.tia + 0.6, C.primo1 + 0.35, C.tio + 0.5, C.cuando2 + 1.1, C.horno, C.abuela2 + 0.5][i]; g.push(`tl.fromTo("#node-${i}", {scale:0, opacity:0}, {scale:1, opacity:1, duration:.3, ease:"back.out(2.5)", transformOrigin:"50% 50%"}, ${at(tt)});`); });

// ---------- efectos de sonido (los usa mezcla.mjs) ----------
const SFX = [];
const sx = (t, s, v = 1) => { if (t < DUR - 0.05) SFX.push({ t: +t.toFixed(3), s, v }); };
sx(0.05, "silbato", 0.6); sx(0.05, "impacto", 0.6); sx(C.quien, "pop", 0.5); sx(C.croqueta1, "magia", 0.4); sx(C.noche, "pop", 0.45);
sx(C.pidio, "whoosh2", 0.4); sx(C.var, "impacto", 0.7); sx(C.minuto, "whoosh1", 0.6); sx(C.noventa + 0.4, "pitido", 0.5);
sx(C.queda + 0.1, "tick", 0.5); sx(C.croqueta2 + 0.3, "pop", 0.6); sx(C.tia, "pop", 0.4); sx(C.servilleta1, "golpe", 0.6); sx(C.reservarla, "sello", 0.7);
sx(C.primo1, "pop", 0.4); sx(C.hueco, "magia", 0.35); sx(C.entra, "grada", 0.7); sx(C.tio, "whoosh2", 0.5); sx(C.levanta, "pop", 0.35);
sx(C.brindar + 0.25, "brindis", 0.8); sx(C.jersey, "whoosh1", 0.5); sx(C.cuando2 + 0.3, "whoosh1", 0.5); sx(C.vacio, "grave", 0.6);
sx(C.todos - 0.4, "whoosh2", 0.4); sx(C.senalan, "pop", 0.4); sx(C.primo2, "pop", 0.4); sx(C.limpio, "sello", 0.6);
sx(C.vamos, "rebobinar", 0.6); sx(C.vamos + 0.4, "whoosh1", 0.5); sx(C.izquierda, "click", 0.6); sx(C.mano1, "pausa", 0.6); sx(C.anillo1, "tick", 0.5);
sx(C.rojo, "riser", 0.4); sx(C.anillo2, "whoosh2", 0.6); sx(C.arbitra1, "silbato", 0.45); sx(C.mira, "pop", 0.4); sx(C.servilleta2, "whoosh2", 0.35);
sx(C.croqueta3, "magia", 0.6); sx(C.silencio, "shh", 0.4); sx(C.mano2, "pop", 0.5); sx(C.turron, "candado", 0.7); sx(C.senoras, "grada", 0.5);
sx(C.comer, "mordisco", 0.8); sx(C.balon, "silbato_final", 0.8); sx(C.balon, "impacto", 0.6);
sx(C.comenta, "whoosh2", 0.5); sx(C.comenta + 0.45, "teclado", 0.5); sx(C.casa, "click", 0.8); sx(C.casa + 0.15, "nivel", 0.4);
fs.writeFileSync("sfx.json", JSON.stringify({ dur: DUR, sfx: SFX }, null, 1));

// ---------- mundo ----------
const snow = Array.from({ length: 34 }, (_, i) => `<div class="snow" id="snow-${i}"></div>`).join("");
const mundoHTML = `<template>
<style>
  #root { position:absolute; inset:0; overflow:hidden; background:#07080c; font-family:Inter, sans-serif; }
  #mesa-w { position:absolute; inset:0; }
  #glow { position:absolute; inset:0; background: radial-gradient(120% 45% at 50% 108%, rgba(124,58,237,.5), rgba(124,58,237,.1) 55%, transparent 75%); }
  #grid { position:absolute; left:0; top:0; width:1260px; height:2100px; background-image: linear-gradient(rgba(255,255,255,.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.05) 2px, transparent 2px); background-size:90px 90px; }
  .snow { position:absolute; left:0; top:0; width:6px; height:6px; border-radius:50%; background:#fff; box-shadow:0 0 10px 3px rgba(255,255,255,.35); }
  #cam { position:absolute; left:0; top:0; width:10px; height:10px; transform-origin:0 0; }
  #cam > * { position:absolute; }
  #world { left:0; top:0; overflow:visible; }
  .wcard { white-space:nowrap; display:flex; align-items:center; gap:10px; background:#fff; border-radius:18px; padding:10px 16px; font-weight:900; font-size:30px; color:#0b0d14; box-shadow:0 14px 30px rgba(0,0,0,.45); opacity:0; }
  .wcard.col { flex-direction:column; gap:0; padding:12px 20px; }
  #qmark { width:120px; text-align:center; font-size:130px; font-weight:900; color:#ef4444; line-height:1; -webkit-text-stroke:6px #07080c; paint-order:stroke fill; opacity:0; }
  #varlab { width:180px; text-align:center; font-size:42px; font-weight:900; color:#fff; background:#dc2626; border-radius:12px; padding:4px 0; letter-spacing:2px; opacity:0; }
  .ql { font-size:34px; color:#475569; letter-spacing:2px; }
  .qn { display:flex; }
  .qn .roll-col { color:#dc2626; }
  .ntag { width:340px; display:flex; align-items:center; justify-content:center; gap:12px; text-align:center; padding:8px 0; color:#fff; font-weight:900; font-size:66px; border-radius:999px; box-shadow:0 12px 30px rgba(0,0,0,.5); opacity:0; transform-origin:50% 100%; }
  #reservada { padding:4px 14px; border:5px solid #dc2626; color:#dc2626; background:#fff; font-size:40px; font-weight:900; border-radius:12px; letter-spacing:2px; opacity:0; }
  .wchip { padding:6px 18px; color:#fff; font-size:46px; font-weight:900; border-radius:14px; opacity:0; }
  #limpio { display:flex; align-items:center; gap:8px; padding:4px 12px; border:5px solid #16a34a; color:#16a34a; background:#fff; font-size:30px; font-weight:900; border-radius:10px; opacity:0; }
  .bubble { white-space:normal; line-height:1.15; padding:16px 24px; background:#fff; border-radius:30px; font-size:40px; font-weight:900; color:#0b0d14; box-shadow:0 14px 34px rgba(0,0,0,.5); opacity:0; transform-origin:0% 100%; }
  #manocard { display:flex; flex-direction:column; align-items:center; gap:4px; width:150px; padding:16px 0; background:#facc15; border-radius:16px; font-size:40px; font-weight:900; color:#111827; box-shadow:0 14px 30px rgba(0,0,0,.5); opacity:0; }
  #lock, #ball, #glint, #clink { opacity:0; }
  .roll-win { overflow:hidden; }
  .roll-col { font-weight:900; text-align:center; }
  /* capas fijas a la pantalla */
  #slowvig { position:absolute; inset:0; background: radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.7) 100%); opacity:0; }
  #slow { position:absolute; left:60px; top:1168px; display:flex; align-items:center; gap:14px; padding:10px 22px; background:#facc15; color:#111827; font-size:48px; font-weight:900; border-radius:16px; opacity:0; }
  #varov { position:absolute; inset:0; opacity:0; }
  #var-scan { position:absolute; left:0; right:0; top:-20px; bottom:-20px; background: repeating-linear-gradient(0deg, rgba(56,189,248,.10) 0 3px, transparent 3px 12px); }
  #var-tint { position:absolute; inset:0; background: radial-gradient(ellipse at center, rgba(14,165,233,.06), rgba(2,6,23,.55) 100%); }
  .varbadge { position:absolute; left:60px; top:430px; display:flex; align-items:center; gap:14px; padding:10px 22px; background:#dc2626; color:#fff; font-size:48px; font-weight:900; border-radius:16px; }
  #var-pause { background:#0f172a; border:4px solid #38bdf8; opacity:0; }
  #var-tc { position:absolute; right:60px; top:440px; font-size:48px; font-weight:900; color:#38bdf8; font-variant-numeric:tabular-nums; }
  #cursor { position:absolute; left:${Math.round(540 + (RING_R[0] - -195) * 2.6) - 10}px; top:${Math.round(860 + (RING_R[1] - 1345) * 2.6) + 6}px; opacity:0; }
  .cur { filter: drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff); }
  #sb { position:absolute; left:70px; top:1330px; width:940px; height:150px; background:#fff; border-radius:40px; display:flex; align-items:center; justify-content:space-between; padding:0 26px; box-shadow:0 30px 70px rgba(0,0,0,.55); opacity:0; }
  .team { display:flex; align-items:center; gap:16px; font-size:50px; font-weight:900; color:#0b0d14; }
  .sc { width:96px; height:96px; border-radius:20px; background:#0b0d14; display:flex; align-items:center; justify-content:center; color:#fff; font-size:70px; font-weight:900; overflow:hidden; }
  .sc .roll-col { color:#fff; }
  #sb-time { position:relative; width:220px; height:84px; border-radius:20px; background:#dc2626; color:#fff; display:flex; align-items:center; justify-content:center; font-size:56px; font-weight:900; font-variant-numeric:tabular-nums; }
  #sb-final { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#111827; border-radius:20px; opacity:0; }
  #chip { position:absolute; left:70px; top:1256px; height:66px; }
  .chipi { position:absolute; left:0; top:0; white-space:nowrap; padding:6px 22px; background:#7c3aed; color:#fff; font-size:46px; font-weight:900; border-radius:16px; box-shadow:0 10px 26px rgba(0,0,0,.45); opacity:0; }
  #cta { position:absolute; left:80px; top:860px; width:920px; background:#fff; border-radius:44px; padding:32px; box-shadow:0 30px 80px rgba(0,0,0,.6); opacity:0; }
  .cta-row { display:flex; align-items:center; gap:20px; }
  .cta-in { flex:1; height:100px; border-radius:26px; background:#f1f5f9; display:flex; align-items:center; padding:0 26px; font-size:48px; font-weight:900; color:#0b0d14; white-space:nowrap; }
  #caret { display:inline-block; width:6px; height:56px; background:#7c3aed; margin-left:4px; }
  #cta-btn { position:relative; margin-top:24px; height:116px; border-radius:30px; background:#7c3aed; color:#fff; font-size:50px; font-weight:900; }
  #btn-a, #btn-b { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:18px; }
  #ccursor { position:absolute; left:640px; top:200px; opacity:0; }
</style>
<div id="root" data-composition-id="mesa" data-width="1080" data-height="1920">
 <div id="mesa-w">
  <div id="glow"></div>
  <div id="grid"></div>
  ${snow}
  <div id="cam">
    <svg id="world" width="4000" height="2000" viewBox="0 0 4000 2000" style="left:-600px; width:4000px; height:2000px" >
      <g transform="translate(600,0)">
      <defs>
        <radialGradient id="velaG"><stop offset="0" stop-color="#f59e0b" stop-opacity=".35"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
        <linearGradient id="rebozado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbbf24" stop-opacity=".9"/><stop offset=".6" stop-color="#d97706" stop-opacity="0"/><stop offset="1" stop-color="#92400e" stop-opacity=".7"/></linearGradient>
        <linearGradient id="cristal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#020617"/></linearGradient>
        <pattern id="candy" width="40" height="30" patternUnits="userSpaceOnUse"><rect width="40" height="30" fill="#fff"/><path d="M0,30 L20,0 L40,0 L20,30 Z" fill="#dc2626"/></pattern>
        <clipPath id="tioClip"><rect x="-78" y="-352" width="156" height="192" rx="50"/></clipPath>
        <clipPath id="glassClip"><rect x="-160" y="1220" width="320" height="220" rx="16"/></clipPath>
        <mask id="chalkM" maskUnits="userSpaceOnUse" x="-1000" y="0" width="6000" height="2000"><path id="chalk-m" d="${CHALK_D}" fill="none" stroke="#fff" stroke-width="30" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1"/></mask>
      </defs>
      <rect x="-1000" y="${FLOOR}" width="6000" height="400" fill="#0d1018"/><rect x="-1000" y="${FLOOR}" width="6000" height="6" fill="#2c3347"/>
      ${guirnalda}${arbol}${horno}${monitor}
      <path id="chalk" d="${CHALK_D}" fill="none" stroke="#e2e8f0" stroke-width="9" stroke-dasharray="20 16" stroke-linecap="round" opacity=".55" mask="url(#chalkM)"/>
      ${NODES.map(([x, y], i) => `<circle id="node-${i}" cx="${x}" cy="${y}" r="14" fill="#e2e8f0" style="opacity:0"/>`).join("")}
      ${personaje("abuela", { hair: "#d1d5db", style: "moño", hood: "#be185d", hoodD: "#9d174d", headX: gafas, torsoX: silbato, armX: anillo })}
      ${personaje("tia", { hair: "#5b3a24", style: "larga", hood: "#0d9488", hoodD: "#0f766e", back: melena })}
      ${personaje("primo", { hair: "#1f2937", style: "pincho", hood: "#dc2626", hoodD: "#b91c1c" })}
      ${personaje("tio", { hair: "#6b4a32", style: "calvo", hood: "#b91c1c", hoodD: "#991b1b", headX: barba, torsoX: jersey, handF: copa })}
      ${mesaTop}
      ${vela(1255)}${vela(2560)}${turron}
      <g id="napT-w">${servT}</g>
      ${plato}${servA}
      <ellipse id="hueco-c" cx="2002" cy="1234" rx="52" ry="26" fill="none" stroke="#22c55e" stroke-width="6" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1"/>
      ${croqueta}${tenedor}
      <g id="burst">${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return `<ellipse cx="${(Math.cos(a) * 40).toFixed(0)}" cy="${(Math.sin(a) * 30).toFixed(0)}" rx="7" ry="5" fill="#b45309"/>`; }).join("")}</g>
      <rect id="varrect" x="1735" y="1150" width="330" height="190" rx="26" fill="none" stroke="#fff" stroke-width="7" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1" filter="drop-shadow(0 0 8px rgba(255,255,255,.8))"/>
      ${flechas}
      </g>
    </svg>
    ${mundoHTML_items}
  </div>
  <div id="slowvig"></div>
  <div id="slow">${icon("timer", "#111827", 52)}<span>CÁMARA LENTA ×0,25</span></div>
  <div id="varov"><div id="var-tint"></div><div id="var-scan"></div>
    <div class="varbadge" id="var-rw">${icon("rewind", "#fff", 52)}<span>REPETICIÓN</span></div>
    <div class="varbadge" id="var-pause"><span style="letter-spacing:-6px">❚❚</span><span>PAUSA</span></div>
    <div id="var-tc">90:00:40</div></div>
  <div id="cursor">${icon("cursor", "#111", 90, 'class="cur"')}</div>
  <div id="chip">${CHIPS.map(([, txt], i) => `<div class="chipi" id="chip-${i}">${i < 4 ? "JUGADA " + txt : txt}</div>`).join("")}</div>
  <div id="sb">
    <div class="team"><span>ABUELA</span><div class="sc" id="sc-a-box"><div id="sc-a">${rollHTML(1, 84, 70)}</div></div></div>
    <div id="sb-time"><span id="sb-clock">00:00</span><span id="sb-final">FINAL</span></div>
    <div class="team"><div class="sc">0</div><span>FAMILIA</span></div>
  </div>
  <div id="cta">
    <div class="cta-row">${icon("chat-circle-text", "#7c3aed", 84)}<div class="cta-in"><span>${[...TYPED].map((ch, i) => `<span id="ct-${i}" style="display:none">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</span><span id="caret"></span></div></div>
    <div id="cta-btn"><div id="btn-a">${icon("paper-plane-tilt", "#fff", 54)}<span>COMENTAR</span></div><div id="btn-b" style="opacity:0">${icon("check-circle", "#fff", 54)}<span>¡ENVIADO!</span></div></div>
    <div id="ccursor">${icon("cursor", "#111", 80, 'class="cur"')}</div></div>
 </div>
</div>
<script>
  window.DUR = ${DUR}; var DUR = window.DUR;
  window.C = ${JSON.stringify(C)};
  window.CAM_KEYS = ${JSON.stringify(CAM_KEYS)};
  window.SHAKES = ${JSON.stringify(SHAKES)};
  window.CHARS = ${JSON.stringify(CHARS)};
  window.PROPS = ${JSON.stringify(PROPS)};
  window.DRAWS = ${JSON.stringify(DRAWS)};
  window.ROLLS = ${JSON.stringify(ROLLS)};
  window.REFL = ${JSON.stringify(REFL)};
  window.BUILD = function (tl) {
    ${g.join("\n    ")}
  };
</script>
<script>
${fs.readFileSync("plantillas/mesa.js", "utf8")}
</script>
</template>
`;

// ---------- subtítulos ----------
const KW = { croqueta: "#ca8a04", nochebuena: "#16a34a", var: "#dc2626", noventa: "#dc2626", servilleta: "#7c3aed", reservarla: "#dc2626",
  hueco: "#16a34a", tenedor: "#7c3aed", brindar: "#7c3aed", jersey: "#dc2626", vacio: "#dc2626", primo: "#7c3aed", limpio: "#16a34a",
  horno: "#7c3aed", izquierda: "#7c3aed", anillo: "#dc2626", rojo: "#dc2626", abuela: "#7c3aed", arbitra: "#dc2626", repeticion: "#7c3aed",
  silencio: "#7c3aed", mano: "#dc2626", turron: "#dc2626", senoras: "#7c3aed", balon: "#16a34a", comenta: "#7c3aed", casa: "#7c3aed" };
const groups = [];
{ // cada frase (hasta . : , ? …) se parte en trozos parejos de 2 a 4 palabras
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
  W.forEach((w, i) => { frase.push(w); if (/[.:,!?…»]$/.test(w.text) || i === W.length - 1) { groups.push(...cortar(frase)); frase = []; } });
}
const clean = (s) => s.replace(/[.,:«»]/g, "").toUpperCase();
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
  let first = -1; g.forEach((w, k) => { if (first < 0 && KW[norm(w.text)]) first = k; });
  g.forEach((w, j) => {
    subsJS += `  tl.fromTo("#sub-${i}-${j}", {opacity:.38, y:10}, {opacity:1, y:0, duration:.1, ease:"power2.out"}, ${Math.max(start, w.start).toFixed(3)});\n`;
    if (first === j) subsJS += `  tl.fromTo("#sub-${i}-${j}-bg", {scaleX:0}, {scaleX:1, duration:.2, ease:"back.out(1.6)"}, ${Math.max(start, w.start).toFixed(3)});\n`;
  });
  subsJS += `  tl.to("#sub-g${i}-in", {opacity:0, duration:.08, ease:"power2.in"}, ${(end - 0.09).toFixed(3)});\n`;
});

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
    <div id="mesa" data-composition-id="mesa" data-composition-src="compositions/mesa.html" data-start="0" data-duration="${DUR}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:1"></div>
${SIN_SUBS ? "" : `    <div id="subs" data-composition-id="subs" data-composition-src="compositions/subs.html" data-start="0" data-duration="${DUR}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:2"></div>\n`}    <audio id="voz" class="clip" src="${AUDIO}" data-start="0" data-duration="${DUR}" data-track-index="3" data-volume="1"></audio>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = gsap.timeline({ paused: true });
  </script>
</body>
</html>
`;

// comprobación: todas las listas de claves deben ir en orden de tiempo
{
  const mal = [];
  const mira = (nombre, keys, i = 0) => keys.forEach((k, j) => { if (j && k[i] < keys[j - 1][i] - 1e-6) mal.push(`${nombre}: ${keys[j - 1][i].toFixed(2)} > ${k[i].toFixed(2)}`); });
  mira("cámara", CAM_KEYS);
  CHARS.forEach((D) => ["face", "arms", "expr", "lean", "eyeS", "browUp", "colors"].forEach((k) => D[k] && mira(D.id + "." + k, D[k])));
  CHARS.forEach((D) => D.moves && mira(D.id + ".moves", D.moves));
  PROPS.forEach((p) => mira(p.id, p.keys)); DRAWS.forEach((d) => mira(d.ids[0], d.keys)); ROLLS.forEach((r) => mira(r.id, r.keys));
  if (mal.length) { console.error("Claves fuera de orden (los márgenes fijos se pisan con esta voz):\n  " + mal.join("\n  ")); process.exit(1); }
}
fs.mkdirSync("compositions", { recursive: true });
fs.writeFileSync("compositions/mesa.html", mundoHTML);
fs.writeFileSync("compositions/subs.html", subsHTML);
fs.writeFileSync("index.html", indexHTML);
console.log(`OK · duración ${DUR}s (voz ${VOZ_DUR.toFixed(2)}s) · ${groups.length} grupos de subtítulos${SIN_SUBS ? " (sin subtítulos)" : ""}`);
console.log("grupos:", groups.map((g) => g.map((w) => w.text).join(" ")).join(" | "));
