#!/usr/bin/env node
// Borradores de «Naturaleza en un minuto». Se ejecuta DESDE la carpeta del episodio:
//   node ../../motor/generar.mjs [--sin-subs]
// Lee guion.txt, lineas.json, palabras.json y episodio.mjs; escribe index.html, compositions/escena.html,
// compositions/subs.html y sfx.json.
// episodio.mjs exporta default (T) => ({ id, fotograma, planos: [{ en, svg, cam:{de:[s,x,y], a:[s,x,y]}, anim:[...] }], rotulos:[...], sfx:[...] })
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";

const MOTOR = path.dirname(fileURLToPath(import.meta.url));
const SIN_SUBS = process.argv.includes("--sin-subs");
const W = JSON.parse(fs.readFileSync("palabras.json", "utf8"));
const LIN = JSON.parse(fs.readFileSync("lineas.json", "utf8"));
const VOZ = parseFloat(execSync("ffprobe -v error -show_entries format=duration -of csv=p=0 assets/voz.wav").toString());
const COLA = Math.max(1.6, 62.4 - VOZ); // imagen que respira al final (mínimo 62 s)
const DUR = +(VOZ + COLA).toFixed(3);
const AUDIO = fs.existsSync("assets/mezcla.wav") ? "assets/mezcla.wav" : "assets/voz.wav";
const norm = (w) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
// T(x): número, «L3» (empieza la frase 3, desde 0), «L3e» (acaba), «palabra», «palabra#2», «palabra@L5», con +0.3/-0.2
function T(x) {
  if (typeof x === "number") return x;
  const m = String(x).match(/^(.*?)([+-]\d*\.?\d+)?$/); const base = m[1].trim(); const off = m[2] ? parseFloat(m[2]) : 0;
  let v; const lm = base.match(/^L(\d+)(e?)$/);
  if (lm) { const l = LIN[+lm[1]]; if (!l) throw new Error("no hay frase " + base); v = lm[2] ? l.end : l.start; }
  else {
    const wm = base.match(/^(.+?)(?:#(\d+))?(?:@L(\d+))?$/); const w = norm(wm[1]); const nth = +(wm[2] || 1); const desde = wm[3] ? LIN[+wm[3]].start - 0.05 : -1;
    const hits = W.filter((p) => norm(p.text) === w && p.start >= desde); if (hits.length < nth) throw new Error("no encuentro «" + x + "»");
    v = hits[nth - 1].start;
  }
  return +(v + off).toFixed(3);
}
const EP = (await import(pathToFileURL(path.resolve("episodio.mjs")).href + "?v=" + Date.now())).default(T);

// ---------- planos ----------
const P = EP.planos.map((p, i) => ({ ...p, t0: i === 0 ? 0 : T(p.en) }));
let mk = "", js = "";
P.forEach((p, i) => {
  const t0 = p.t0, t1 = i < P.length - 1 ? P[i + 1].t0 + 0.45 : DUR; const d = +(t1 - t0).toFixed(3);
  const [s0, x0, y0] = p.cam?.de || [1, 0, 0], [s1, x1, y1] = p.cam?.a || [1.06, 0, 0];
  mk += `<div class="plano clip" id="p${i}" data-start="${t0.toFixed(3)}" data-duration="${d}" data-track-index="${i % 2}" style="z-index:${i + 1}"><div class="fade" id="p${i}f"><div class="cam" id="p${i}c"><svg viewBox="0 0 1080 1920" width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">${p.svg}</svg></div></div></div>\n`;
  if (i > 0) js += `tl.fromTo("#p${i}f",{opacity:0},{opacity:1,duration:.45,ease:"power1.inOut"},${t0.toFixed(3)});\n`;
  js += `tl.fromTo("#p${i}c",{scale:${s0},x:${x0},y:${y0}},{scale:${s1},x:${x1},y:${y1},duration:${d},ease:"${p.cam?.ease || "sine.inOut"}"},${t0.toFixed(3)});\n`;
  for (const a of p.anim || []) {
    const at = typeof a.en === "number" ? t0 + a.en : T(a.en);
    const dv = JSON.stringify({ ...a.a, duration: a.dur ?? 0.6, ease: a.ease || "power2.out" });
    js += a.de ? `tl.fromTo(${JSON.stringify(a.sel)},${JSON.stringify(a.de)},${dv},${at.toFixed(3)});\n` : `tl.to(${JSON.stringify(a.sel)},${dv},${at.toFixed(3)});\n`;
  }
});
// ---------- rótulos (banda superior) y título del primer fotograma ----------
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
let rk = `<div class="clip titulo" id="tit" data-start="0" data-duration="${(T(EP.tituloHasta || "L0e") + 0.3).toFixed(3)}" data-track-index="5" style="z-index:60"><div id="titi">${EP.fotograma}</div></div>\n`;
js += `tl.to("#titi",{opacity:0,y:-20,duration:.3,ease:"power2.in"},${(T(EP.tituloHasta || "L0e")).toFixed(3)});\n`;
(EP.rotulos || []).forEach((r, i) => {
  const a = T(r.en), b = r.hasta ? T(r.hasta) : a + 3.2;
  rk += `<div class="clip rot ${r.estilo || ""}" id="r${i}" data-start="${a.toFixed(3)}" data-duration="${(b - a).toFixed(3)}" data-track-index="6" style="z-index:61;top:${r.y || 230}px"><div class="in" id="r${i}i">${r.texto}</div></div>\n`;
  js += `tl.fromTo("#r${i}i",{opacity:0,y:18},{opacity:1,y:0,duration:.35,ease:"power3.out"},${a.toFixed(3)});\n`;
  js += `tl.to("#r${i}i",{opacity:0,duration:.25},${(b - 0.27).toFixed(3)});\n`;
});
const escena = `<template>
<style>
  #root{position:absolute;inset:0;overflow:hidden;background:#050608}
  .plano{position:absolute;inset:0}
  .fade,.cam{position:absolute;inset:0;transform-origin:50% 45%}
  .cam svg{display:block}
  .titulo{position:absolute;left:70px;right:70px;top:250px;text-align:center}
  #titi{font-family:Inter,sans-serif;font-weight:900;font-size:92px;line-height:1.02;color:#fff;letter-spacing:-2px;text-shadow:0 6px 30px rgba(0,0,0,.65),0 2px 0 rgba(0,0,0,.5)}
  .rot{position:absolute;left:0;right:0;text-align:center}
  .rot .in{display:inline-block;font-family:Inter,sans-serif;font-weight:800;font-size:44px;color:#0b1220;background:rgba(255,255,255,.92);padding:14px 30px;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
  .rot.sci .in{font-weight:700;font-size:40px}
  .rot.sci i{font-weight:500}
  .rot.dato .in{background:#ffd166;color:#1b1300}
  .marca{position:absolute;left:44px;top:96px;font:700 26px Inter,sans-serif;color:#fff;opacity:.8;text-shadow:0 2px 8px #000;letter-spacing:2px}
</style>
<div id="root" data-composition-id="escena" data-width="1080" data-height="1920">
${mk}${rk}${process.env.SIN_MARCA ? "" : `<div class="marca">BORRADOR · VOZ PROVISIONAL</div>`}
</div>
<script>
  const tl = gsap.timeline({ paused: true });
${js}  window.__timelines["escena"] = tl;
</script>
</template>
`;

// ---------- subtítulos (zona media-baja, lejos de los botones laterales y del texto inferior) ----------
const groups = []; let g = [];
W.forEach((w, i) => {
  const len = [...g, w].map((x) => x.text).join(" ").length;
  if (g.length && len > 24) { groups.push(g); g = []; }
  g.push(w);
  if (/[.,:;!?…]$/.test(w.text) || i === W.length - 1) { groups.push(g); g = []; }
});
let sm = "", sj = "";
groups.forEach((gr, i) => {
  const a = Math.max(0.05, gr[0].start - 0.05); const nx = groups[i + 1] ? groups[i + 1][0].start - 0.05 : DUR;
  const b = Math.min(nx, gr[gr.length - 1].end + 0.6, DUR);
  const words = gr.map((w, j) => `<span class="w" id="s${i}_${j}">${esc(w.text.replace(/[.,;:]$/, ""))}</span>`).join(" ");
  sm += `<div class="g clip" id="s${i}" data-start="${a.toFixed(3)}" data-duration="${(b - a).toFixed(3)}" data-track-index="0"><div class="in" id="s${i}i">${words}</div></div>\n`;
  sj += `tl.fromTo("#s${i}i",{opacity:0,y:10},{opacity:1,y:0,duration:.12,ease:"power2.out"},${a.toFixed(3)});\n`;
  gr.forEach((w, j) => { sj += `tl.fromTo("#s${i}_${j}",{color:"#ffffff"},{color:"#ffd166",duration:.08},${Math.max(a, w.start).toFixed(3)});tl.to("#s${i}_${j}",{color:"#ffffff",duration:.12},${Math.max(a + 0.1, w.end).toFixed(3)});\n`; });
});
const subs = `<template>
<style>
  #root{position:absolute;inset:0;pointer-events:none}
  .g{position:absolute;left:90px;right:150px;top:1180px;text-align:center}
  .g .in{font-family:Inter,sans-serif;font-weight:800;font-size:62px;line-height:1.15;color:#fff;-webkit-text-stroke:10px rgba(0,0,0,.85);paint-order:stroke fill;text-shadow:0 4px 18px rgba(0,0,0,.5)}
</style>
<div id="root" data-composition-id="subs" data-width="1080" data-height="1920">
${sm}</div>
<script>
  const tl = gsap.timeline({ paused: true });
${sj}  window.__timelines["subs"] = tl;
</script>
</template>
`;
const index = `<!doctype html>
<html lang="es"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<script src="assets/lib/gsap.min.js"></script>
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;background:#050608}#main{position:relative;width:100%;height:100%}</style>
</head><body>
<div id="main" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
  <div id="escena" data-composition-id="escena" data-composition-src="compositions/escena.html" data-start="0" data-duration="${DUR}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:1"></div>
${SIN_SUBS ? "" : `  <div id="subs" data-composition-id="subs" data-composition-src="compositions/subs.html" data-start="0" data-duration="${DUR}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:2"></div>\n`}  <audio id="voz" class="clip" src="${AUDIO}" data-start="0" data-duration="${DUR}" data-track-index="3" data-volume="1"></audio>
</div>
<script>window.__timelines = window.__timelines || {}; window.__timelines["main"] = gsap.timeline({ paused: true });</script>
</body></html>
`;
fs.mkdirSync("compositions", { recursive: true }); fs.mkdirSync("assets/lib", { recursive: true });
fs.copyFileSync("/home/user/Marco/sube-de-nivel/motor/gsap.min.js", "assets/lib/gsap.min.js");
if (!fs.existsSync("hyperframes.json")) fs.copyFileSync("/home/user/Marco/sube-de-nivel/motor/hyperframes.json", "hyperframes.json");
if (!fs.existsSync("meta.json")) fs.writeFileSync("meta.json", JSON.stringify({ id: `naturaleza-${EP.id}`, name: `Naturaleza en un minuto · ${EP.id}`, createdAt: new Date(0).toISOString() }, null, 2));
fs.writeFileSync("compositions/escena.html", escena); fs.writeFileSync("compositions/subs.html", subs); fs.writeFileSync("index.html", index);
fs.writeFileSync("sfx.json", JSON.stringify({ dur: DUR, sfx: (EP.sfx || []).map(([n, t]) => [n, T(t)]) }));
console.log(`OK · ${EP.id} · ${DUR}s (voz ${VOZ.toFixed(2)}s) · ${P.length} planos · ${groups.length} subtítulos`);
