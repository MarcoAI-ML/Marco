#!/usr/bin/env node
// Generador de episodios de «Sube de nivel». Se ejecuta DESDE la carpeta del episodio:
//   node ../motor/generar.mjs [--hasta 8] [--sin-subs]
// Lee guion.txt, lineas.json (voz.py), palabras.json (alinear.py) y episodio.mjs (la coreografía del episodio)
// y escribe index.html, compositions/mundo.html, compositions/subs.html, sfx.json y assets/lib/gsap.min.js.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { MOTOR, RW, RH, FL, icon, personaje, TIPOS, SETS } from "./piezas.mjs";

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SIN_SUBS = args.includes("--sin-subs");
const AUDIO = fs.existsSync("assets/mezcla.wav") ? "assets/mezcla.wav" : "assets/voz.wav";
const EPMOD = (await import(pathToFileURL(path.resolve("episodio.mjs")).href + "?v=" + Date.now())).default;

// ---------- tiempos ----------
const W = JSON.parse(fs.readFileSync("palabras.json", "utf8"));
const LIN = JSON.parse(fs.readFileSync("lineas.json", "utf8"));
const norm = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
const VOZ_DUR = parseFloat(execSync("ffprobe -v error -show_entries format=duration -of csv=p=0 assets/voz.wav").toString());
const DUR = +(arg("--hasta") ? Math.min(+arg("--hasta"), VOZ_DUR) : VOZ_DUR).toFixed(3);
// T(x): un número, «L5» (empieza la frase 5), «L5e» (acaba), «palabra», «palabra#2» (2.ª vez), «palabra@L7» (1.ª vez desde la frase 7),
// y cualquiera de ellos con +0.3 / -0.2 al final.
function T(x) {
  if (typeof x === "number") return x;
  const m = String(x).match(/^(.*?)([+-]\d*\.?\d+)?$/); let base = m[1].trim(); const off = m[2] ? parseFloat(m[2]) : 0;
  let v;
  const lm = base.match(/^L(\d+)(e?)$/);
  if (lm) { const l = LIN[+lm[1] - 1]; if (!l) throw new Error(`No hay frase ${lm[1]}`); v = lm[2] ? l.end : l.start; }
  else {
    let n = 1, desde = 0; const at = base.match(/^(.*)@L(\d+)$/); if (at) { base = at[1]; desde = LIN[+at[2] - 1].start - 0.05; }
    const hm = base.match(/^(.*)#(\d+)$/); if (hm) { base = hm[1]; n = +hm[2]; }
    const k = norm(base); let c = 0;
    for (const w of W) if (w.start >= desde && norm(w.text) === k && ++c === n) { v = w.start; break; }
    if (v === undefined) throw new Error(`No encuentro «${x}» en la voz`);
  }
  return +(v + off).toFixed(3);
}

const EP = typeof EPMOD === "function" ? EPMOD(T) : EPMOD;

// ---------- mundo: salas en zigzag ----------
const SALAS = EP.salas.map((s, k) => ({ ...s, k, x: k % 2 === 0 ? 560 : 960, y: 300 + k * 1700, dir: k % 2 === 0 ? 1 : -1 }));
const SALA = Object.fromEntries(SALAS.map((s) => [s.id, s]));
const floorY = (r) => r.y + FL;
const wx = (r, x) => r.x + x;
const entrada = (r) => [r.x + (r.dir > 0 ? 0 : RW), floorY(r)], salida = (r) => [r.x + (r.dir > 0 ? RW : 0), floorY(r)];
const FY = 960; // fila de la pantalla donde cae el centro de la cámara

// ---------- personajes ----------
const CH = {}; // id -> datos que lee el motor
function nuevo(id, tipo, sala, x, cara = 1) {
  const r = SALA[sala]; if (!r) throw new Error(`sala desconocida ${sala}`);
  CH[id] = { id, tipo, sc: TIPOS[tipo].scale, seed: 7 + Object.keys(CH).length * 13, start: [wx(r, x), floorY(r)], sala,
    moves: [], face: [[0, cara]], op: [[0, 1]], expr: [[0, "flat", 0, 0]], pose: [[0, "neutral", 0.01]], hops: [], shakes: [], loops: [], aura: [[0, 0]], talk: [] };
  return CH[id];
}
const L0 = EP.leo; nuevo("leo", "leo", L0.sala, L0.x, L0.cara || SALA[L0.sala].dir);
if (L0.pose) CH.leo.pose = [[0, L0.pose, 0.01]];
if (L0.expr) CH.leo.expr = [[0, ...L0.expr]];
for (const p of EP.reparto || []) { nuevo(p.id, p.tipo, p.sala, p.x, p.cara || -SALA[p.sala].dir); if (p.pose) CH[p.id].pose = [[0, p.pose, 0.01]]; if (p.expr) CH[p.id].expr = [[0, ...p.expr]]; if (p.oculto) CH[p.id].op = [[0, 0]]; }
const ORBES = []; // esferas de energía en la mano: {who, keys:[[t, tamaño]], col}
function posAt(id, t) { // posición en el mundo (para la cámara y los bocadillos)
  const c = CH[id]; let [x, y] = c.start;
  for (const [t0, t1, nx, ny] of c.moves) { if (t >= t1) { x = nx; y = ny; continue; } if (t > t0) { const p = (t - t0) / (t1 - t0); return [x + (nx - x) * p, y + (ny - y) * p]; } break; }
  return [x, y];
}
const salaDe = (id, t) => { const [x, y] = posAt(id, t); return SALAS.reduce((b, r) => (Math.abs(floorY(r) - y) < Math.abs(floorY(b) - y) ? r : b), SALAS[0]); };

// ---------- cámara ----------
const SH = {
  accion: (r) => [r.x + RW / 2, floorY(r) - (1270 - FY) / 0.85, 0.85],
  titulo: (r) => [r.x + RW / 2, r.y + 470, 1.0],
  amplio: (r) => [r.x + RW / 2, r.y + RH / 2 + 40, 0.62],
  cerca: (r, who, t) => { const [x, y] = posAt(who, t); const c = CH[who]; return [x, y - 420 * c.sc + 30, 1.45]; },
  general: () => { const xs = SALAS.flatMap((r) => [r.x, r.x + RW]), ys = SALAS.flatMap((r) => [r.y, r.y + RH]); const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const s = Math.min(1000 / w, 1050 / h); return [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2 + 60 / s, s]; },
};
let camCur = SH.accion(SALA[L0.sala]); const CAM = [[0, ...camCur]];
function camTo(t, shot, d = 0.6) {
  const last = CAM[CAM.length - 1][0]; if (t < last) t = last;
  CAM.push([+t.toFixed(3), ...camCur]); CAM.push([+(t + d).toFixed(3), ...shot]); camCur = shot;
}
const SHAKES = [];

// ---------- piezas generadas ----------
const g = []; // líneas GSAP
const at = (t) => (+t).toFixed(3);
const SFX = []; const sx = (t, s, v = 1) => { if (t < DUR - 0.05 && t >= 0) SFX.push({ t: +t.toFixed(3), s, v }); };
const OV = []; // HTML de las capas de pantalla
const WH = []; // HTML del mundo (dentro de la cámara)
const TEXTS = []; // textos que cambian con el tiempo: {id, keys:[[t,"txt"]]} o {id, timer:{t0, s0}}
const PROPS = []; const MARKS = [];
const LEVEL = [[0, EP.nivel0]]; const EXP = [[0, EP.exp0 || 0]]; let expCur = EP.exp0 || 0;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const typed = (id, text, t0, cps = 34) => { // texto que se escribe letra a letra
  const chars = [...text]; const d = Math.min(1.1, chars.length / cps);
  chars.forEach((_, i) => g.push(`tl.set("#${id}-${i}", {opacity:1}, ${at(t0 + (i / Math.max(1, chars.length - 1)) * d)});`));
  return chars.map((ch, i) => `<span id="${id}-${i}" style="opacity:0">${ch === " " ? " " : esc(ch)}</span>`).join("");
};
const PANEL = {
  info: { col: "#22d3ee", ic: "sparkle", h: "SISTEMA" }, mision: { col: "#f59e0b", ic: "target", h: "MISIÓN DIARIA" },
  fallo: { col: "#ef4444", ic: "x-circle", h: "MISIÓN FALLIDA" }, exito: { col: "#22c55e", ic: "check-circle", h: "MISIÓN COMPLETADA" },
  aviso: { col: "#f472b6", ic: "warning", h: "AVISO" }, habilidad: { col: "#a78bfa", ic: "lightning", h: "HABILIDADES" },
};
let nP = 0, nB = 0, nX = 0, nL = 0, primerPanel = true;
const panelesAbiertos = [];
const TITLE_HIDE = {}; // sala -> momento en que se apaga su título
const LVLS = []; // rótulos «¡NIVEL N!»: se apagan antes del siguiente panel

// ---------- comandos del episodio ----------
const cmds = EP.guion.map((c, i) => ({ t: T(c[0]), c, i })).sort((a, b) => a.t - b.t || a.i - b.i);
let leoSala = SALA[L0.sala];
const TRAVELS = []; // [tSalida, tLlegada, kOrigen]
for (const { t, c } of cmds) {
  const [, cmd, ...a] = c;
  switch (cmd) {
    case "cam": {
      const [sala, tipo, who, d] = a; const r = SALA[sala] || leoSala;
      camTo(t, Array.isArray(tipo) ? tipo : SH[tipo](r, who, t + (d || 0.6)), d || 0.6);
      if (r && TITLE_HIDE[r.id] === undefined && r.tTitulo !== undefined && t > r.tTitulo + 0.3) TITLE_HIDE[r.id] = t;
      break;
    }
    case "viaje": {
      const [sala, x, cara] = a; const A = leoSala, B = SALA[sala]; const L = CH.leo;
      const ex = salida(A), en = entrada(B); const [lx] = posAt("leo", t);
      const tOut = t + Math.min(0.7, Math.max(0.3, Math.abs(ex[0] - lx) / 1400));
      L.moves.push([t, tOut, ex[0], ex[1], "lin"]); L.face.push([t, A.dir]);
      L.op.push([tOut - 0.08, 1], [tOut + 0.04, 0]);
      const tIn = tOut + 0.5; L.moves.push([tIn, tIn, en[0], en[1]]); L.op.push([tIn, 0], [tIn + 0.12, 1]); L.face.push([tIn, B.dir]);
      const dest = wx(B, x), tArr = tIn + Math.max(0.35, Math.abs(dest - en[0]) / 900);
      L.moves.push([tIn, tArr, dest, en[1], "lin"]); if (cara) L.face.push([tArr, cara]);
      L.pose.push([t, "neutral", 0.2]);
      camTo(t, SH.amplio(A), 0.4); camTo(tOut, SH.titulo(B), tIn + 0.15 - tOut);
      TRAVELS.push([tOut, tIn, A.k]); leoSala = B;
      sx(t, "whoosh1", 0.5); sx(tOut, "whoosh2", 0.45);
      break;
    }
    case "mover": { const [who, x, d = 0.6, ez = "io"] = a; const c_ = CH[who]; const r = salaDe(who, t); const [, y] = posAt(who, t); c_.moves.push([t, t + d, wx(r, x), y, ez]); break; }
    case "mira": CH[a[0]].face.push([t, a[1]]); break;
    case "aparece": CH[a[0]].op.push([t, 0], [t + 0.3, 1]); sx(t, "magia", 0.4); break;
    case "desaparece": CH[a[0]].op.push([t, 1], [t + 0.3, 0]); break;
    case "orbe": { const [who, tam, col] = a; let o = ORBES.find((x) => x.who === who); if (!o) { o = { who, keys: [[0, 0]], col: col || "#22d3ee" }; ORBES.push(o); }
      o.keys.push([t, o.keys[o.keys.length - 1][1]], [t + (a[3] ?? 0.4), tam]); if (tam > o.keys[o.keys.length - 3][1]) sx(t, tam > 0.5 ? "magia" : "pop", 0.45); break; }
    case "cara": CH[a[0]].expr.push([t, a[1], a[2] || 0, a[3] ? 1 : 0]); break;
    case "pose": CH[a[0]].pose.push([t, a[1], a[2] ?? 0.25]); if (a[1] === "suelo") { sx(t + 0.1, "caida", 0.55); } break;
    case "salto": CH[a[0]].hops.push([t, a[2] || 0.45, a[1] || 90]); sx(t, "pop", 0.35); break;
    case "temblar": CH[a[0]].shakes.push([t, T(a[1])]); break;
    case "flexiones": case "saluda": case "risa": case "golpes": case "escribir": case "chutar": case "cargar": CH[a[0]].loops.push([cmd, t, T(a[1]), a[2] || 0.7]); break;
    case "hablar": CH[a[0]].talk.push([t, T(a[1])]); break;
    case "aura": CH[a[0]].aura.push([t, a[1]]); if (a[2]) CH[a[0]].auraCol = a[2]; break;
    case "marca": { const id = `mk${MARKS.length}`; const [who, tipo, t1] = a; MARKS.push({ id, who, t0: t, t1: T(t1 ?? t + 1.4), tipo });
      const sym = { "!": `<b style="color:#facc15">!</b>`, "?": `<b style="color:#38bdf8">?</b>`, sudor: icon("drop", "#7dd3fc", 90), corazon: icon("heart", "#f43f5e", 96), enfado: icon("lightning", "#ef4444", 96), idea: icon("lightbulb", "#facc15", 100), fuego: icon("fire", "#f97316", 110) }[tipo];
      WH.push(`<div class="mark" id="${id}">${sym}</div>`); sx(t, "pop", 0.4); break; }
    case "panel": {
      const o = a[0]; const P = PANEL[o.tipo || "info"]; const id = `pn${nP++}`;
      const t1 = o.hasta !== undefined ? T(o.hasta) : t + 3;
      panelesAbiertos.forEach((p) => { if (p.t1 > t) { p.t1 = t; } }); // uno cada vez
      let body = "";
      if (o.texto) body += `<div class="pn-t">${typed(id + "t", o.texto, t + 0.25)}</div>`;
      if (o.ranuras) body += `<div class="pn-sl">${o.ranuras.map((s, i) => {
        const sid = `${id}s${i}`; if (s.abre !== undefined) g.push(`tl.to("#${sid}", {borderColor:"${P.col}", boxShadow:"0 0 40px ${P.col}", duration:.3}, ${at(T(s.abre))}); tl.to("#${sid}-a", {opacity:0, scale:.4, duration:.2}, ${at(T(s.abre))}); tl.fromTo("#${sid}-b", {opacity:0, scale:.4}, {opacity:1, scale:1, duration:.35, ease:"back.out(2)"}, ${at(T(s.abre) + 0.1)});`);
        const a1 = s.icono ? icon(s.icono, "#fff", 84) : icon("lock", "#64748b", 72);
        const b1 = s.abre !== undefined ? (s.nuevo ? `${icon(s.nuevo, "#fff", 84)}` : icon("lock-open", P.col, 78)) : "";
        if (s.abre !== undefined) sx(T(s.abre), "nivel", 0.5);
        return `<div class="slot" id="${sid}"><div class="sl-a" id="${sid}-a">${a1}</div>${b1 ? `<div class="sl-b" id="${sid}-b" style="opacity:0">${b1}</div>` : ""}</div>`;
      }).join("")}</div>`;
      if (o.contador) { const cid = `${id}c`; TEXTS.push({ id: cid, keys: o.contador.map(([tt, v]) => [T(tt), v]) }); body += `<div class="pn-c"><span id="${cid}">${esc(o.contador[0][1])}</span>${o.temporizador ? ` <span class="pn-tm" id="${id}tm"></span>` : ""}</div>`;
        o.contador.slice(1).forEach(([tt]) => { g.push(`tl.fromTo("#${cid}", {scale:1.25}, {scale:1, duration:.25, ease:"back.out(2)"}, ${at(T(tt))});`); sx(T(tt), "tick", 0.35); }); }
      else if (o.temporizador) body += `<div class="pn-c"><span class="pn-tm" id="${id}tm"></span></div>`;
      if (o.temporizador) TEXTS.push({ id: `${id}tm`, timer: { t0: t, s0: o.temporizador } });
      if (o.premio) body += `<div class="pn-p">${icon("star", "#facc15", 56)}<span>${esc(o.premio)}</span></div>`;
      OV.push(`<div class="panel" id="${id}" style="--pc:${P.col}"><div class="pn-h">${icon(P.ic, P.col, 56)}<span>${esc(o.titulo || P.h)}</span></div>${body}</div>`);
      panelesAbiertos.push({ id, t0: t, t1 });
      sx(t, { info: primerPanel ? "glitch" : "magia", mision: "notif", fallo: "error", exito: "nivel", aviso: "notif", habilidad: "magia" }[o.tipo || "info"], 0.55);
      if (primerPanel) { SHAKES.push([t, 6, 0.3]); primerPanel = false; }
      for (const r of SALAS) if (TITLE_HIDE[r.id] === undefined && r.tTitulo !== undefined && t > r.tTitulo + 0.3) TITLE_HIDE[r.id] = t;
      break;
    }
    case "bocadillo": {
      const [who, texto, t1, lado = 1] = a; const id = `bb${nB++}`; const [x, y] = posAt(who, t); const c_ = CH[who];
      const top = y - Math.max(560 * c_.sc, 560) - 230, w = Math.min(600, 60 + texto.length * 30);
      WH.push(`<div class="bubble ${lado < 0 ? "izq" : ""}" id="${id}" style="left:${(lado > 0 ? x + 40 : x - 40 - w).toFixed(0)}px; top:${top.toFixed(0)}px; width:${w}px">${typed(id + "t", texto, t + 0.15, 26)}</div>`);
      g.push(`tl.fromTo("#${id}", {scale:0, opacity:0}, {scale:1, opacity:1, duration:.35, ease:"back.out(2)"}, ${at(t)}); tl.to("#${id}", {scale:.6, opacity:0, duration:.25, ease:"power2.in"}, ${at(T(t1))});`);
      c_.talk.push([t + 0.1, t + 0.15 + Math.min(1.1, texto.length / 26)]); sx(t, "pop", 0.4);
      break;
    }
    case "exp": {
      const v = a[0], d = v - expCur; EXP.push([t, expCur], [t + 0.5, v]); expCur = v; const id = `xp${nX++}`;
      OV.push(`<div class="xpf" id="${id}" style="color:${d >= 0 ? "#22c55e" : "#ef4444"}; top:${1235 - (nX % 2) * 110}px">${d >= 0 ? "+" : "−"}${Math.abs(d)} EXP</div>`);
      g.push(`tl.fromTo("#${id}", {opacity:0, y:30, scale:.6}, {opacity:1, y:0, scale:1, duration:.35, ease:"back.out(2)"}, ${at(t)}); tl.to("#${id}", {opacity:0, y:-90, duration:.5, ease:"power2.in"}, ${at(t + 1.3)});`);
      sx(t, d >= 0 ? "exp" : "grave", d >= 0 ? 0.55 : 0.5);
      break;
    }
    case "nivel": {
      const n = a[0], id = `lv${nL++}`; LEVEL.push([t, LEVEL[LEVEL.length - 1][1]], [t + 0.6, n]);
      if (expCur >= 100) { EXP.push([t + 0.3, expCur], [t + 0.31, 0], [t + 0.9, expCur - 100]); expCur -= 100; }
      OV.push(`<div class="lvl" id="${id}"><div class="lvl-r" id="${id}-r"></div><div class="lvl-t">¡NIVEL ${n}!</div></div>`);
      g.push(`tl.fromTo("#flash", {opacity:.85}, {opacity:0, duration:.6, ease:"power2.out", immediateRender:false}, ${at(t)});`);
      g.push(`tl.fromTo("#${id}", {opacity:0, scale:.3}, {opacity:1, scale:1, duration:.5, ease:"back.out(1.8)"}, ${at(t)});`); LVLS.push({ id, t });
      g.push(`tl.fromTo("#${id}-r", {rotation:0}, {rotation:60, duration:2, ease:"none"}, ${at(t)});`);
      CH.leo.hops.push([t, 0.5, 110]); CH.leo.aura.push([t, 1], [t + 1.6, 0]);
      SHAKES.push([t, 14, 0.45]); sx(t - 0.9, "riser", 0.45); sx(t, "impacto", 0.9); sx(t + 0.05, "nivel", 0.8);
      break;
    }
    case "prop": {
      const [id, o] = a; const r = SALA[o.sala] || leoSala; const tam = o.tam || 120;
      WH.push(`<div class="prop" id="${id}" style="left:${wx(r, o.x) - tam / 2}px; top:${r.y + o.y - tam / 2}px">${icon(o.icono, o.color || "#fff", tam)}${o.texto ? `<div class="prop-t" style="color:${o.color || "#fff"}">${esc(o.texto)}</div>` : ""}</div>`);
      g.push(`tl.fromTo("#${id}", {scale:0, opacity:0}, {scale:1, opacity:1, duration:.4, ease:"back.out(2)"}, ${at(t)});`);
      if (o.hasta !== undefined) g.push(`tl.to("#${id}", {scale:0, opacity:0, duration:.3, ease:"power2.in"}, ${at(T(o.hasta))});`);
      if (o.anim) PROPS.push({ id, anim: o.anim, t0: t, t1: o.animHasta !== undefined ? T(o.animHasta) : 1e9 });
      sx(t, "pop", 0.4);
      break;
    }
    case "quitar": g.push(`tl.to("#${a[0]}", {scale:0, opacity:0, duration:.3, ease:"power2.in"}, ${at(t)});`); break;
    case "sacudir": SHAKES.push([t, a[0] || 10, a[1] || 0.35]); sx(t, "golpe", 0.5); break;
    case "flash": g.push(`tl.fromTo("#flash", {opacity:.7}, {opacity:0, duration:.5, immediateRender:false}, ${at(t)});`); break;
    case "sfx": sx(t, a[0], a[1] ?? 0.6); break;
    case "rango": {
      const COL = { E: ["#9ca3af", "#4b5563"], D: ["#f59e0b", "#b45309"], C: ["#22c55e", "#15803d"], B: ["#a78bfa", "#7c3aed"], A: ["#38bdf8", "#0369a1"], S: ["#eab308", "#a16207"] }[a[0]];
      TEXTS.push({ id: "hud-rank-l", keys: [[0, EP.rango || "E"], [t, a[0]]] });
      g.push(`tl.to("#hud-rank-l", {color:"${COL[1]}", duration:.3}, ${at(t)}); tl.to("#hud-badge", {borderColor:"${COL[0]}", duration:.3}, ${at(t)}); tl.fromTo("#hud-rank", {scale:1.6}, {scale:1, duration:.5, ease:"back.out(2)", immediateRender:false}, ${at(t)});`);
      sx(t, "nivel", 0.7); SHAKES.push([t, 10, 0.35]);
      break;
    }
    case "cta": {
      const o = a[0]; const tc = T(o.click);
      OV.push(`<div id="cta"><div class="cta-row">${icon("user-circle", "#7c3aed", 84)}<div class="cta-in"><span>${typed("ct", o.texto, t + 0.45, 22)}</span><span id="caret"></span></div></div>
        <div id="cta-btn"><div id="btn-a">${icon("chat-circle-text", "#fff", 56)}<span>${esc(o.boton || "COMENTAR")}</span></div><div id="btn-b" style="opacity:0">${icon("check-circle", "#fff", 56)}<span>${esc(o.ok || "¡ENVIADO!")}</span></div></div>
        <div id="cursor">${icon("cursor", "#111", 80, 'class="cur"')}</div></div>`);
      g.push(`tl.fromTo("#cta", {y:260, opacity:0}, {y:0, opacity:1, duration:.55, ease:"back.out(1.4)"}, ${at(t)});`);
      { const n = Math.max(0, Math.floor((DUR - t - 0.4) / 0.25) - 1); g.push(`tl.fromTo("#caret", {opacity:1}, {opacity:0, duration:.25, repeat:${n}, yoyo:true, ease:"steps(1)"}, ${at(t + 0.4)});`); }
      g.push(`tl.fromTo("#cursor", {x:330, y:330, opacity:0}, {x:0, y:0, opacity:1, duration:.7, ease:"power3.out"}, ${at(tc - 0.8)});`);
      g.push(`tl.to("#cursor", {scale:.82, duration:.08}, ${at(tc)}); tl.to("#cursor", {scale:1, duration:.12}, ${at(tc + 0.08)});`);
      g.push(`tl.to("#cta-btn", {scale:.94, duration:.08}, ${at(tc)}); tl.to("#cta-btn", {scale:1, duration:.2, ease:"back.out(3)"}, ${at(tc + 0.08)});`);
      g.push(`tl.to("#cta-btn", {backgroundColor:"#16a34a", duration:.25}, ${at(tc + 0.05)}); tl.to("#btn-a", {opacity:0, duration:.12}, ${at(tc + 0.05)}); tl.fromTo("#btn-b", {opacity:0, scale:.6}, {opacity:1, scale:1, duration:.3, ease:"back.out(2)"}, ${at(tc + 0.1)});`);
      sx(t, "whoosh2", 0.45); sx(t + 0.45, "teclado", 0.45); sx(tc, "click", 0.8); sx(tc + 0.1, "nivel", 0.4);
      break;
    }
    case "final": { camTo(t, SH.general(), a[0] || 1.1); g.push(`tl.to(["#camino","#camino-glow"], {attr:{"stroke-width":(i)=>i?120:44}, duration:1, ease:"power2.inOut"}, ${at(t)});`); sx(t, "whoosh1", 0.5); break; }
    default: throw new Error("comando desconocido: " + cmd);
  }
}
// el rótulo de nivel se apaga a los 1,6 s o justo antes del siguiente panel
for (const L of LVLS) { const nx = Math.min(L.t + 1.6, ...panelesAbiertos.filter((p) => p.t0 > L.t).map((p) => p.t0 - 0.35)); g.push(`tl.to("#${L.id}", {opacity:0, scale:1.15, duration:.3, ease:"power2.in"}, ${at(Math.max(L.t + 0.6, nx))});`); }
// cerrar paneles
for (const p of panelesAbiertos) {
  g.push(`tl.fromTo("#${p.id}", {opacity:0, scale:.85, y:-30}, {opacity:1, scale:1, y:0, duration:.32, ease:"back.out(1.8)"}, ${at(p.t0)});`);
  if (p.t1 < DUR) g.push(`tl.to("#${p.id}", {opacity:0, scale:.92, y:-20, duration:.22, ease:"power2.in"}, ${at(p.t1 - 0.22)});`);
}
// títulos de las salas
for (const r of SALAS) {
  if (r.titulo === undefined) continue;
  const t0 = T(r.titulo);
  g.push(`tl.fromTo("#${r.id}-num", {opacity:0, scale:0}, {opacity:1, scale:1, duration:.4, ease:"back.out(1.8)"}, ${at(t0)});`);
  g.push(`tl.fromTo("#${r.id}-name", {opacity:0, scale:1.25, filter:"blur(10px)"}, {opacity:1, scale:1, filter:"blur(0px)", duration:.3, ease:"power4.out"}, ${at(r.nombreEn !== undefined ? T(r.nombreEn) : t0 + 0.35)});`);
}
// se apagan al primer cambio de cámara o panel posterior (calculado otra vez con el tiempo real de cada título)
for (const r of SALAS) if (r.titulo !== undefined) {
  const t0 = T(r.titulo) + 0.6; const nxt = [...cmds.filter((x) => x.t > t0 && (x.c[1] === "panel" || (x.c[1] === "cam" && x.c[2] === r.id))).map((x) => x.t), DUR].sort((a, b) => a - b)[0];
  g.push(`tl.to(["#${r.id}-num","#${r.id}-name"], {opacity:0, duration:.3}, ${at(Math.max(t0, nxt - 0.05))});`);
  sx(T(r.titulo), "pop", 0.45);
}
// ---------- el camino ----------
const SEG = [];
const P0 = posAt("leo", 0);
SALAS.forEach((r, k) => {
  const a = k === 0 ? [P0[0], floorY(r)] : entrada(r), b = salida(r);
  SEG.push({ type: "L", p: [a, b] });
  const n = SALAS[k + 1]; if (!n) return;
  const c1 = [b[0] + r.dir * 400, b[1] + 100], c2 = [entrada(n)[0] - n.dir * 400, entrada(n)[1] - 600];
  SEG.push({ type: "C", p: [b, c1, c2, entrada(n)] });
});
const segLen = (s) => { if (s.type === "L") return Math.hypot(s.p[1][0] - s.p[0][0], s.p[1][1] - s.p[0][1]); let L = 0, prev = s.p[0]; for (let i = 1; i <= 80; i++) { const t = i / 80, m = 1 - t; const q = [0, 1].map((k) => m * m * m * s.p[0][k] + 3 * m * m * t * s.p[1][k] + 3 * m * t * t * s.p[2][k] + t * t * t * s.p[3][k]); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; } return L; };
const lens = SEG.map(segLen), total = lens.reduce((a, b) => a + b, 0);
const fNode = (i) => lens.slice(0, i).reduce((a, b) => a + b, 0) / total;
const PATH_D = `M ${SEG[0].p[0][0]} ${SEG[0].p[0][1]} ` + SEG.map((s) => s.type === "L" ? `L ${s.p[1][0]} ${s.p[1][1]}` : `C ${s.p[1].join(" ")}, ${s.p[2].join(" ")}, ${s.p[3].join(" ")}`).join(" ");
function fracLeo(t) {
  for (const [t0, t1, k] of TRAVELS) if (t > t0 && t < t1) return fNode(2 * k + 1) + ((t - t0) / (t1 - t0)) * (fNode(2 * k + 2) - fNode(2 * k + 1));
  const [x] = posAt("leo", t); const r = salaDe("leo", t); const s = SEG[2 * r.k];
  const p = Math.max(0, Math.min(1, (x - s.p[0][0]) / (s.p[1][0] - s.p[0][0] || 1)));
  return fNode(2 * r.k) + p * (fNode(2 * r.k + 1) - fNode(2 * r.k));
}
const PATH_KEYS = []; { let mx = 0; for (let t = 0; t <= DUR + 0.05; t += 0.1) { mx = Math.max(mx, fracLeo(t)); PATH_KEYS.push([+t.toFixed(2), +mx.toFixed(4)]); } }
const fin = cmds.find((x) => x.c[1] === "final"); if (fin) PATH_KEYS.push([fin.t, PATH_KEYS.filter((k) => k[0] <= fin.t).pop()[1]], [fin.t + 1, 1]);
PATH_KEYS.sort((a, b) => a[0] - b[0]);

// ---------- comprobaciones ----------
for (let i = 1; i < CAM.length; i++) if (CAM[i][0] < CAM[i - 1][0]) throw new Error(`cámara desordenada en ${CAM[i][0]}`);
for (const c of Object.values(CH)) c.moves.sort((a, b) => a[0] - b[0]);

// ---------- efectos sonoros ----------
fs.writeFileSync("sfx.json", JSON.stringify({ dur: DUR, sfx: SFX.sort((a, b) => a.t - b.t) }, null, 1));

// ---------- HTML del mundo ----------
const salasSVG = SALAS.map((r) => { const s = SETS[r.set](); return { r, s }; });
const roomsBack = salasSVG.map(({ r, s }) => `<g transform="translate(${r.x},${r.y})"><clipPath id="clip-${r.id}"><rect width="${RW}" height="${RH}" rx="40"/></clipPath>
  <g clip-path="url(#clip-${r.id})"><rect width="${RW}" height="${RH}" fill="${s.pared}"/><rect y="${FL}" width="${RW}" height="${RH - FL}" fill="${s.suelo}"/><rect y="${FL}" width="${RW}" height="8" fill="#000" opacity=".25"/>${s.fondo}
  <rect width="${RW}" height="${RH}" fill="url(#vigG)"/></g><rect width="${RW}" height="${RH}" rx="40" fill="none" stroke="#2c3347" stroke-width="8"/></g>`).join("\n");
const roomsFront = salasSVG.map(({ r, s }) => s.frente ? `<g transform="translate(${r.x},${r.y})" clip-path="url(#clip-${r.id})">${s.frente}</g>` : "").join("");
const titles = SALAS.filter((r) => r.titulo !== undefined).map((r) => `<div class="rnum" id="${r.id}-num" style="left:${r.x}px; top:${r.y + 70}px">${esc(r.mision || "")}</div><div class="rname" id="${r.id}-name" style="left:${r.x}px; top:${r.y + 140}px; color:${r.color || "#a78bfa"}">${esc(r.nombre || "")}</div>`).join("");
const chars = ["leo", ...Object.keys(CH).filter((k) => k !== "leo")].reverse().map((id) => personaje(id, CH[id].tipo)).join("\n");
const parts = Array.from({ length: 28 }, (_, i) => `<div class="mana" id="mana-${i}"></div>`).join("");
const RANGO = { E: ["#9ca3af", "#4b5563"], D: ["#f59e0b", "#b45309"], C: ["#22c55e", "#15803d"], B: ["#a78bfa", "#7c3aed"], A: ["#38bdf8", "#0369a1"], S: ["#eab308", "#a16207"] }[EP.rango || "E"];

const mundoHTML = `<template>
<style>
  #root { position:absolute; inset:0; overflow:hidden; background:#07080c; font-family:Inter, sans-serif; }
  #mundo-w { position:absolute; inset:0; }
  #glow { position:absolute; inset:0; background: radial-gradient(120% 45% at 50% 108%, rgba(124,58,237,.5), rgba(124,58,237,.1) 55%, transparent 75%), radial-gradient(80% 30% at 50% -5%, rgba(34,211,238,.18), transparent 70%); }
  #grid { position:absolute; left:0; top:0; width:1260px; height:2100px; background-image: linear-gradient(rgba(255,255,255,.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.05) 2px, transparent 2px); background-size:90px 90px; }
  .mana { position:absolute; left:0; top:0; width:6px; height:6px; border-radius:50%; background:#67e8f9; box-shadow:0 0 12px 4px rgba(103,232,249,.55); }
  #cam { position:absolute; left:0; top:0; width:10px; height:10px; transform-origin:0 0; }
  #cam > * { position:absolute; }
  #world { left:0; top:0; overflow:visible; }
  .rnum { width:${RW}px; text-align:center; font-size:54px; font-weight:900; color:#e2e8f0; letter-spacing:10px; opacity:0; text-shadow:0 4px 20px rgba(0,0,0,.6); }
  .rname { width:${RW}px; text-align:center; font-size:110px; line-height:1.05; font-weight:900; letter-spacing:-3px; opacity:0; -webkit-text-stroke:10px #07080c; paint-order:stroke fill; }
  .bubble { padding:22px 30px; background:#fff; border-radius:38px; box-shadow:0 20px 50px rgba(0,0,0,.5); opacity:0; transform-origin:0% 100%; font-size:60px; font-weight:900; color:#0b0d14; line-height:1.1; letter-spacing:-1px; }
  .bubble.izq { transform-origin:100% 100%; }
  .bubble:after { content:""; position:absolute; left:40px; bottom:-30px; border-left:20px solid transparent; border-right:20px solid transparent; border-top:34px solid #fff; }
  .bubble.izq:after { left:auto; right:40px; }
  .prop { opacity:0; display:flex; flex-direction:column; align-items:center; }
  .prop-t { font-size:56px; font-weight:900; -webkit-text-stroke:8px #07080c; paint-order:stroke fill; }
  .mark { left:0; top:0; opacity:0; font-size:130px; font-weight:900; -webkit-text-stroke:10px #07080c; paint-order:stroke fill; }
  #dim { position:absolute; inset:0; background:#000; pointer-events:none; opacity:0; }
  #flash { position:absolute; inset:0; background:#fff; opacity:0; pointer-events:none; }
  .panel { position:absolute; left:70px; top:480px; width:940px; padding:26px 34px 30px; border-radius:30px; background:linear-gradient(160deg, rgba(10,22,48,.96), rgba(6,12,28,.96)); border:5px solid var(--pc); box-shadow:0 0 60px color-mix(in srgb, var(--pc) 55%, transparent), inset 0 0 40px color-mix(in srgb, var(--pc) 18%, transparent); opacity:0; transform-origin:50% 0%; }
  .pn-h { display:flex; align-items:center; gap:16px; font-size:46px; font-weight:900; color:var(--pc); letter-spacing:4px; margin-bottom:12px; }
  .pn-t { font-size:60px; font-weight:900; color:#fff; line-height:1.12; letter-spacing:-1px; }
  .pn-c { margin-top:14px; display:flex; gap:24px; align-items:baseline; font-size:96px; font-weight:900; color:var(--pc); line-height:1; }
  .pn-c span { display:inline-block; transform-origin:0 70%; }
  .pn-tm { font-size:64px; color:#e2e8f0; }
  .pn-p { margin-top:14px; display:flex; align-items:center; gap:14px; font-size:50px; font-weight:900; color:#facc15; }
  .pn-sl { display:flex; gap:24px; margin-top:16px; }
  .slot { position:relative; width:170px; height:170px; border-radius:26px; border:5px solid #334155; background:rgba(15,23,42,.9); }
  .sl-a, .sl-b { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
  .xpf { position:absolute; right:90px; top:1235px; font-size:72px; font-weight:900; -webkit-text-stroke:10px #07080c; paint-order:stroke fill; opacity:0; }
  .lvl { position:absolute; left:0; top:430px; width:1080px; height:360px; display:flex; align-items:center; justify-content:center; opacity:0; }
  .lvl-r { position:absolute; left:290px; top:-70px; width:500px; height:500px; border-radius:50%; background:repeating-conic-gradient(rgba(250,204,21,.35) 0 10deg, transparent 10deg 30deg); -webkit-mask:radial-gradient(circle, #000 30%, transparent 70%); }
  .lvl-t { position:relative; font-size:170px; font-weight:900; color:#facc15; letter-spacing:-5px; -webkit-text-stroke:16px #07080c; paint-order:stroke fill; text-shadow:0 0 60px rgba(250,204,21,.7); }
  #hud { position:absolute; left:70px; top:1300px; width:940px; height:170px; background:#fff; border-radius:40px; display:flex; align-items:center; gap:26px; padding:0 34px 0 18px; box-shadow:0 30px 70px rgba(0,0,0,.55); }
  #hud-badge { width:140px; height:140px; border-radius:50%; background:#0b0d14; border:7px solid ${RANGO[0]}; display:flex; flex-direction:column; align-items:center; justify-content:center; flex:none; color:#fff; }
  #hud-badge small { font-size:30px; font-weight:900; letter-spacing:3px; color:#94a3b8; margin-bottom:-6px; }
  #hud-lv { display:flex; }
  .roll-win { overflow:hidden; }
  .roll-col { font-weight:900; text-align:center; }
  #hud-right { flex:1; display:flex; flex-direction:column; gap:14px; }
  #hud-top { display:flex; justify-content:space-between; align-items:baseline; font-size:46px; font-weight:900; color:#0b0d14; }
  #hud-rank { display:inline-block; transform-origin:left center; }
  #hud-rank b { color:${RANGO[1]}; }
  #hud-exp { color:#475569; }
  #hud-bar { height:28px; border-radius:14px; background:#e5e7eb; overflow:hidden; }
  #hud-fill { height:100%; width:100%; transform-origin:0 50%; transform:scaleX(0); border-radius:14px; background:linear-gradient(90deg, #22d3ee, #7c3aed); }
  #cta { position:absolute; left:80px; top:820px; width:920px; background:#fff; border-radius:44px; padding:32px; box-shadow:0 30px 80px rgba(0,0,0,.6); opacity:0; }
  .cta-row { display:flex; align-items:center; gap:20px; }
  .cta-in { flex:1; min-height:100px; border-radius:26px; background:#f1f5f9; display:flex; align-items:center; flex-wrap:wrap; padding:10px 26px; font-size:48px; font-weight:900; color:#0b0d14; }
  #caret { display:inline-block; width:6px; height:56px; background:#7c3aed; margin-left:4px; }
  #cta-btn { position:relative; margin-top:24px; height:116px; border-radius:30px; background:#7c3aed; color:#fff; font-size:50px; font-weight:900; }
  #btn-a, #btn-b { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:18px; }
  #cursor { position:absolute; left:620px; top:190px; opacity:0; }
  #cursor .cur { filter: drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff); }
</style>
<div id="root" data-composition-id="mundo" data-width="1080" data-height="1920">
 <div id="mundo-w">
  <div id="glow"></div>
  <div id="grid"></div>
  ${parts}
  <div id="cam">
    <svg id="world" width="2600" height="${SALAS.length * 1700 + 800}" viewBox="0 0 2600 ${SALAS.length * 1700 + 800}">
      <defs>
        <radialGradient id="auraG"><stop offset="0" stop-color="#67e8f9" stop-opacity=".7"/><stop offset="1" stop-color="#67e8f9" stop-opacity="0"/></radialGradient>
        <radialGradient id="lampG"><stop offset="0" stop-color="#fde68a" stop-opacity=".35"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
        <radialGradient id="vigG" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
        <filter id="glowF" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
      </defs>
      <path id="camino-glow" d="${PATH_D}" fill="none" stroke="#a78bfa" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" opacity=".35" filter="url(#glowF)" stroke-dasharray="${Math.ceil(total) + 10}"/>
      <path id="camino" d="${PATH_D}" fill="none" stroke="#c4b5fd" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${Math.ceil(total) + 10}"/>
      ${roomsBack}
      <path id="camino-in" d="${PATH_D}" fill="none" stroke="#c4b5fd" stroke-width="8" stroke-linecap="round" opacity=".55" stroke-dasharray="${Math.ceil(total) + 10}"/>
      ${chars}
      ${ORBES.map((o) => `<g id="orbe-${o.who}" style="opacity:0"><circle r="120" fill="url(#orbeG-${o.who})"/><circle r="46" fill="${o.col}"/><circle r="30" fill="#fff" opacity=".9"/>
        <g class="espiral"><path d="M0,0 m-40,0 a40,40 0 1 1 80,0 a30,30 0 1 1 -60,0 a20,20 0 1 1 40,0" stroke="#fff" stroke-width="7" fill="none" opacity=".85"/><path d="M-62,-10 Q0,-80 62,-10 M-62,10 Q0,80 62,10" stroke="${o.col}" stroke-width="5" fill="none" opacity=".8"/></g></g>
        <radialGradient id="orbeG-${o.who}"><stop offset="0" stop-color="${o.col}" stop-opacity=".8"/><stop offset="1" stop-color="${o.col}" stop-opacity="0"/></radialGradient>`).join("")}
      ${roomsFront}
    </svg>
    ${titles}
    ${WH.join("\n    ")}
  </div>
  <div id="dim"></div>
  ${OV.filter((h) => !h.startsWith('<div id="cta"')).join("\n  ")}
  <div id="hud">
    <div id="hud-badge"><small>NV</small><div id="hud-lv">${Array.from({ length: 2 }, () => `<div class="roll-win" style="height:84px"><div class="roll-col" style="font-size:72px; line-height:84px; width:48px">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<div style="height:84px">${d}</div>`).join("")}</div></div>`).join("")}</div></div>
    <div id="hud-right"><div id="hud-top"><span id="hud-rank">RANGO <b id="hud-rank-l">${EP.rango || "E"}</b></span><span id="hud-exp">EXP 0/100</span></div><div id="hud-bar"><div id="hud-fill"></div></div></div>
  </div>
  ${OV.filter((h) => h.startsWith('<div id="cta"')).join("")}
  <div id="flash"></div>
 </div>
</div>
<script>
  window.DUR = ${DUR};
  window.D = ${JSON.stringify({ CAM, SHAKES, LEVEL, EXP, CH: Object.values(CH), TEXTS, PROPS, MARKS, PATH_KEYS, ORBES })};
  window.BUILD = function (tl) {
    ${g.join("\n    ")}
  };
</script>
<script>
${fs.readFileSync(`${MOTOR}/runtime.js`, "utf8")}
</script>
</template>
`;

// ---------- subtítulos ----------
const KW_DEF = { nivel: "#7c3aed", sistema: "#0891b2", leo: "#7c3aed", fallida: "#ef4444", completada: "#16a34a", experiencia: "#16a34a", habilidad: "#7c3aed", comenta: "#7c3aed" };
const KW = { ...KW_DEF, ...(EP.kw || {}) };
const groups = [];
{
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
const clean = (s) => s.replace(/[.,:;…«»"]/g, "").toUpperCase();
let subsMarkup = "", subsJS = "";
groups.forEach((gr, i) => {
  const start = Math.max(0.1, gr[0].start - 0.06);
  const nextStart = groups[i + 1] ? Math.max(0.1, groups[i + 1][0].start - 0.06) : DUR;
  const end = Math.min(DUR, Math.min(nextStart, gr[gr.length - 1].end + 0.7));
  if (start >= DUR - 0.1) return;
  const text = gr.map((w) => clean(w.text)).join(" ");
  const fs_ = Math.max(56, Math.min(86, Math.floor(930 / (text.length * 0.66))));
  let kw = -1; gr.forEach((w, j) => { if (kw < 0 && KW[norm(w.text)]) kw = j; });
  const words = gr.map((w, j) => {
    const col = j === kw && KW[norm(w.text)];
    const inner = col ? `<span class="kwbg" id="sub-${i}-${j}-bg" style="background:${col}"></span><span class="tx">${esc(clean(w.text))}</span>` : `<span class="tx">${esc(clean(w.text))}</span>`;
    return `<span class="w${col ? " kw" : ""}" id="sub-${i}-${j}">${inner}</span>`;
  }).join(" ");
  subsMarkup += `  <div class="grp clip" id="sub-g${i}" data-start="${start.toFixed(3)}" data-duration="${(end - start).toFixed(3)}" data-track-index="0"><div class="in" id="sub-g${i}-in" style="font-size:${fs_}px">${words}</div></div>\n`;
  subsJS += `  tl.fromTo("#sub-g${i}-in", {opacity:0, scale:.86}, {opacity:1, scale:1, duration:.14, ease:"back.out(2)"}, ${start.toFixed(3)});\n`;
  gr.forEach((w, j) => {
    const tw = Math.max(start + 0.001, w.start);
    subsJS += `  tl.fromTo("#sub-${i}-${j}", {opacity:.38, y:10}, {opacity:1, y:0, duration:.1, ease:"power2.out"}, ${tw.toFixed(3)});\n`;
    if (j === kw) subsJS += `  tl.fromTo("#sub-${i}-${j}-bg", {scaleX:0}, {scaleX:1, duration:.2, ease:"back.out(1.6)"}, ${tw.toFixed(3)});\n`;
  });
  subsJS += `  tl.to("#sub-g${i}-in", {opacity:0, duration:.08, ease:"power2.in"}, ${(end - 0.09).toFixed(3)});\n`;
});
const subsHTML = `<template>
<style>
  #root { position:absolute; inset:0; pointer-events:none; }
  .grp { position:absolute; left:60px; right:60px; top:270px; text-align:center; }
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

fs.mkdirSync("compositions", { recursive: true }); fs.mkdirSync("assets/lib", { recursive: true });
fs.copyFileSync(`${MOTOR}/gsap.min.js`, "assets/lib/gsap.min.js");
if (!fs.existsSync("hyperframes.json")) fs.copyFileSync(`${MOTOR}/hyperframes.json`, "hyperframes.json");
if (!fs.existsSync("meta.json")) fs.writeFileSync("meta.json", JSON.stringify({ id: `sube-de-nivel-${String(EP.num).padStart(2, "0")}`, name: `Sube de nivel #${EP.num} · ${EP.titulo}`, createdAt: new Date(0).toISOString() }, null, 2));
fs.writeFileSync("compositions/mundo.html", mundoHTML);
fs.writeFileSync("compositions/subs.html", subsHTML);
fs.writeFileSync("index.html", indexHTML);
console.log(`OK · episodio ${EP.num} · ${DUR}s (voz ${VOZ_DUR.toFixed(2)}s) · ${groups.length} grupos de subtítulos · ${SFX.length} efectos${SIN_SUBS ? " (sin subtítulos)" : ""}`);
