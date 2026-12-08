// Motor del mundo. Dos piezas:
//  1) render(t): cámara, personajes, HUD, camino y partículas, calculados SOLO a partir de t.
//  2) window.BUILD(tl): animaciones GSAP de los objetos (tarjetas, monstruos, salas), escritas por generar.mjs.
// generar.mjs inyecta antes: DUR, C (momentos clave pegados a la voz), CAM_KEYS, LEVEL_KEYS, LEO, SOMBRA, PATH_KEYS, SHAKES, COUNTERS.
(function () {
  const root = document.getElementById("mundo-w");
  const { CAM_KEYS, SHAKES, LEVEL_KEYS, LEO, SOMBRA, DOORS, PATH_KEYS, SVGT } = window;
  const $ = (s) => root.querySelector(s);

  // ---------- utilidades ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: (x) => x,
    o3: (x) => 1 - Math.pow(1 - x, 3),
    o4: (x) => 1 - Math.pow(1 - x, 4),
    io2: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    io3: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    i3: (x) => x * x * x,
    back: (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  const prog = (t, t0, d, e = E.o4) => e(clamp((t - t0) / d));
  function track(t, keys, ease = E.io2) { // [[t, v0, v1...]] suavizado entre claves
    if (t <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (t < b[0]) { const p = (b[0] - a[0]) > 0 ? ease((t - a[0]) / (b[0] - a[0])) : 1; return a.slice(1).map((v, j) => lerp(v, b[j + 1], p)); }
    }
    return keys[keys.length - 1].slice(1);
  }
  const step = (t, keys) => { let v = keys[0].slice(1); for (const k of keys) if (t >= k[0]) v = k.slice(1); return v; };
  function moveTrack(t, start, moves) { // moves: [t0, t1, x, y, "lin"|"io"]; t0==t1 es un salto (teletransporte)
    let x = start[0], y = start[1], dist = 0;
    for (const m of moves) {
      const [t0, t1, nx, ny, ez] = m;
      const len = t1 > t0 ? Math.hypot(nx - x, ny - y) : 0;
      if (t >= t1) { dist += len; x = nx; y = ny; continue; }
      if (t > t0) { const p = (ez === "lin" ? E.lin : E.io2)((t - t0) / (t1 - t0)); return { x: lerp(x, nx, p), y: lerp(y, ny, p), dist: dist + len * p, moving: true }; }
      break;
    }
    return { x, y, dist, moving: false };
  }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, p) => { const A = hex(a), B = hex(b); return "rgb(" + A.map((v, i) => Math.round(lerp(v, B[i], p))).join(",") + ")"; };
  function colorAt(t, keys, i) { // keys [[t, c1, c2]] fundido de 0,45 s en cada cambio
    let cur = keys[0][i + 1];
    for (let k = 1; k < keys.length; k++) { const p = clamp((t - keys[k][0]) / 0.45); if (p <= 0) break; cur = mix(keys[k - 1][i + 1], keys[k][i + 1], p); }
    return cur;
  }
  const pulseIn = (t, list) => { let v = 0; for (const [t0, d] of list) { const p = (t - t0) / d; if (p >= 0 && p <= 1) v = Math.max(v, Math.sin(p * Math.PI)); } return v; };

  // ---------- personajes ----------
  function rig(id) {
    const g = $("#" + id), q = (c) => g.querySelector("." + c);
    return { g, inner: q("inner"), body: q("body"), legF: q("legF"), legB: q("legB"), armF: q("armF"), armB: q("armB"), head: q("head"), eyes: q("eyes"), mouth: q("mouth"), browL: q("browL"), browR: q("browR"), torso: q("torso"), aura: q("aura"), zzz: q("zzz") };
  }
  const MOUTH = { sad: "M-20,-376 Q0,-390 20,-376", flat: "M-17,-382 L17,-382", smile: "M-22,-386 Q0,-366 22,-386", open: "M-16,-388 Q0,-356 16,-388 Z", grit: "M-22,-386 L22,-386 L18,-372 L-18,-372 Z" };
  function blinkAmount(t, seed) {
    const r = mulberry32(seed); let tt = 0.6 + r() * 1.5;
    while (tt < t + 1) { const d = t - tt; if (d >= 0 && d < 0.16) return 1 - Math.sin((d / 0.16) * Math.PI); tt += 2.4 + r() * 1.4; }
    return 1;
  }
  function poseChar(R, t, st) {
    const breath = Math.sin((t / 2.3) * Math.PI * 2);
    let legA = 0, armSwing = 0, bob = 0;
    if (st.moving) { const ph = st.walk / 38; legA = Math.sin(ph) * 26; armSwing = -Math.sin(ph) * 30; bob = -Math.abs(Math.cos(ph)) * 10; }
    const sl = st.slouch || 0, sc = st.scale || 1;
    R.g.setAttribute("transform", `translate(${st.x},${st.y - (st.hop || 0)}) scale(${(st.face || 1) * sc},${sc})`);
    R.g.style.opacity = st.op === undefined ? 1 : st.op;
    R.inner.setAttribute("transform", `rotate(${st.rot || 0})`);
    R.body.setAttribute("transform", `translate(0,${bob + sl * 14}) rotate(${(st.lean || 0) + sl * 7},0,-170)`);
    R.torso.setAttribute("transform", `translate(0,-170) scale(1,${1 + breath * 0.018}) translate(0,170)`);
    R.legF.setAttribute("transform", `rotate(${legA + (st.legF || 0)},18,-178)`);
    R.legB.setAttribute("transform", `rotate(${-legA + (st.legB || 0)},-18,-178)`);
    R.armF.setAttribute("transform", `rotate(${(st.armF || 0) + armSwing + 6 + breath * 1.5},60,-318)`);
    R.armB.setAttribute("transform", `rotate(${(st.armB || 0) - armSwing - 6 - breath * 1.5},-60,-318)`);
    R.head.setAttribute("transform", `translate(0,${sl * 16 + breath * 2}) rotate(${sl * 16 + (st.tilt || 0)},0,-345)`);
    const bl = st.eyesClosed ? 0.08 : blinkAmount(t, st.seed || 7);
    R.eyes.setAttribute("transform", `translate(0,-420) scale(1,${Math.max(0.08, bl)}) translate(0,420)`);
    R.mouth.setAttribute("d", MOUTH[st.mouth || "flat"]);
    R.mouth.setAttribute("fill", /Z$/.test(MOUTH[st.mouth || "flat"]) ? "#3b1d12" : "none");
    const b = st.brow || 0;
    R.browL.setAttribute("transform", `rotate(${b * 14},-26,-450)`);
    R.browR.setAttribute("transform", `rotate(${-b * 14},26,-450)`);
    if (st.hood) { R.g.style.setProperty("--hood", st.hood); R.g.style.setProperty("--hoodD", st.hoodD); }
    if (R.aura) { R.aura.style.opacity = st.aura || 0; R.aura.setAttribute("transform", `translate(0,-240) scale(${1 + Math.sin(t * 5) * 0.04}) translate(0,240)`); }
    if (R.zzz) { R.zzz.style.opacity = st.eyesClosed ? 1 : 0; [...R.zzz.children].forEach((z, i) => { const p = ((t * 0.7 + i / 3) % 1); z.setAttribute("transform", `translate(${60 + p * 50},${-470 - p * 120}) scale(${0.6 + p * 0.6})`); z.style.opacity = Math.sin(p * Math.PI); }); }
  }
  function charState(t, D) {
    const L = moveTrack(t, D.start, D.moves);
    const [mouth, brow, closed] = step(t, D.expr);
    const st = { x: L.x, y: L.y, walk: L.dist, moving: L.moving, seed: D.seed,
      face: step(t, D.face)[0], slouch: track(t, D.slouch)[0], op: track(t, D.op)[0], scale: track(t, D.scale)[0],
      mouth, brow, eyesClosed: !!closed, aura: D.aura ? track(t, D.aura)[0] : 0, lean: D.lean ? track(t, D.lean)[0] : 0 };
    // saltitos, caídas, puñetazos, saltos de tijera, saludo y carga del golpe
    for (const [t0, d, h] of D.hops || []) { const p = (t - t0) / d; if (p > 0 && p < 1) st.hop = Math.sin(p * Math.PI) * h; }
    for (const [t0, d, a] of D.falls || []) { const p = (t - t0) / d; if (p > 0 && p < 1) { const k = p < 0.35 ? E.o3(p / 0.35) : p < 0.7 ? 1 : 1 - E.io2((p - 0.7) / 0.3); st.rot = -a * k; st.mouth = "open"; st.brow = -1; } }
    const pun = pulseIn(t, D.punches || []); if (pun) { st.armF = -100 * pun; st.lean = (st.lean || 0) + 8 * pun; }
    for (const [t0, t1] of D.jacks || []) if (t > t0 && t < t1) { const s = Math.abs(Math.sin((t - t0) * Math.PI * 2.2)); st.armF = -150 * s; st.armB = 150 * s; st.legF = -14 * s; st.legB = 14 * s; st.hop = s * 26; }
    for (const [t0, t1] of D.waves || []) if (t > t0 && t < t1) { const k = clamp((t - t0) / 0.25); st.armF = lerp(0, -160 + Math.sin((t - t0) * 12) * 18, k); st.mouth = "smile"; }
    for (const [t0, d] of D.windups || []) { const p = (t - t0) / d; if (p > 0 && p < 1) { st.armF = 70 * E.o3(p); st.lean = -6 * E.o3(p); } }
    if (D.colors) { st.hood = colorAt(t, D.colors, 0); st.hoodD = colorAt(t, D.colors, 1); }
    return st;
  }

  // ---------- HUD y contadores tipo rodillo ----------
  const hud = { el: $("#hud"), badge: $("#hud-badge"), rank: $("#hud-rank"), fill: $("#hud-fill") };
  // [nivel, nombre, color de brillo y barra, color del texto sobre blanco (contraste AA)]
  const RANKS = [[0, "NOVATO", "#ef4444", "#dc2626"], [10, "APRENDIZ", "#f59e0b", "#b45309"], [30, "GUERRERO", "#22c55e", "#15803d"], [50, "VETERANO", "#a78bfa", "#7c3aed"], [75, "ÉLITE", "#38bdf8", "#0369a1"], [100, "LEYENDA", "#eab308", "#a16207"]];
  function roll(cols, v, h) { // odómetro: la última columna son las unidades
    const n = cols.length;
    cols.forEach((col, i) => {
      const p = Math.pow(10, n - 1 - i);
      const d = Math.floor(v / p) % 10, below = v % p;
      const frac = p === 1 ? v - Math.floor(v) : below > p - 1 ? below - (p - 1) : 0;
      col.style.transform = `translateY(${-(d + frac) * h}px)`;
      if (i < n - 1) col.parentElement.style.display = v < p - 0.5 ? "none" : "block";
    });
  }
  const hudCols = [...root.querySelectorAll("#hud-badge .roll-col")];
  const counters = (window.COUNTERS || []).map((c) => ({ ...c, cols: [...root.querySelectorAll("#" + c.id + " .roll-col")] }));

  const pathEls = [$("#camino"), $("#camino-glow")];
  const pathLen = pathEls[0].getTotalLength(); // se mide una vez al iniciar
  const leo = rig("leo"), sombra = rig("sombra");
  const embers = [...root.querySelectorAll(".ember")];
  const er = mulberry32(42); const EM = embers.map(() => ({ x: er() * 1080, y: er() * 1920, sp: 30 + er() * 60, sz: 3 + er() * 6, ph: er() * 6.28, par: 0.08 + er() * 0.2 }));
  const C_ = window.C, FY = 860;

  function render(t) {
    // ----- cámara (con desenfoque en los viajes rápidos y temblor en los golpes) -----
    const [cx, cy, s] = track(t, CAM_KEYS, E.io3);
    const [cx2, cy2, s2] = track(t + 1 / 30, CAM_KEYS, E.io3);
    const speed = Math.hypot((cx2 - cx) * s, (cy2 - cy) * s) * 30 + Math.abs(Math.log(s2 / s)) * 30 * 900;
    const blur = clamp((speed - 1100) / 1400, 0, 1) * 6;
    let shake = 0; for (const h of SHAKES) { const d = t - h[0]; if (d >= 0 && d < h[2]) shake += h[1] * (1 - d / h[2]) * Math.sin(d * 90); }
    const cam = $("#cam");
    cam.style.transform = `translate(${540 - cx * s + shake}px,${FY - cy * s + shake * 0.6}px) scale(${s})`;
    cam.style.filter = blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : "none";
    $("#grid").style.transform = `translate(${((-cx * s * 0.35) % 90) - 90}px,${((-cy * s * 0.35) % 90) - 90}px)`;
    embers.forEach((el, i) => { const e = EM[i]; const y = (((e.y - t * e.sp - cy * s * e.par) % 2100) + 2100) % 2100 - 90; const x = e.x + Math.sin(t * 0.9 + e.ph) * 22; el.style.transform = `translate(${((x % 1080) + 1080) % 1080}px,${y}px) scale(${e.sz / 6})`; el.style.opacity = 0.25 + 0.35 * Math.sin(t * 1.7 + e.ph) ** 2; });

    // ----- HUD: entra en el centro (gancho) y baja a su sitio -----
    const nivel = track(t, LEVEL_KEYS, E.io3)[0];
    roll(hudCols, nivel, 92);
    const hookIn = prog(t, 0.08, 0.22, E.back), toSlot = prog(t, C_.sin1 + 0.1, 0.5, E.io3);
    hud.el.style.transform = `translate(0px,${lerp(860 - 1405, 0, toSlot)}px) scale(${lerp(lerp(1.0, 1.1, hookIn), 1, toSlot)})`;
    let rk = RANKS[0]; for (const r of RANKS) if (nivel >= r[0] - 0.01) rk = r;
    hud.rank.textContent = rk[1]; hud.rank.style.color = rk[3]; hud.badge.style.borderColor = rk[2];
    hud.fill.style.transform = `scaleX(${clamp(nivel / 100)})`; hud.fill.style.background = rk[2];
    const lvPulse = Math.max(0, ...LEVEL_KEYS.slice(1).map((k) => 1 - Math.abs(t - k[0]) / 0.5), 1 - Math.abs(t - C_.cero) / 0.35);
    hud.badge.style.boxShadow = `0 0 ${20 + lvPulse * 60}px ${rk[2]}`;
    hud.el.style.boxShadow = `0 30px 70px rgba(0,0,0,.55), 0 0 ${lvPulse * 50}px ${rk[2]}`;
    $("#dim").style.opacity = lerp(0.6, 0, prog(t, C_.sin1, 0.6, E.io2));

    // ----- personajes -----
    poseChar(leo, t, charState(t, LEO));
    poseChar(sombra, t, charState(t, SOMBRA));
    const L = moveTrack(t, LEO.start, LEO.moves), lsc = track(t, LEO.scale)[0];
    const nt = clamp((t - C_.leo) / 0.45);
    $("#nametag").style.transform = `translate(${L.x - 110}px,${L.y - 640 * lsc + (1 - E.back(nt)) * 30}px) scale(${t < C_.leo ? 0.001 : E.back(nt)})`;
    $("#nametag").style.opacity = clamp((t - C_.leo) / 0.12) * (1 - prog(t, C_.puerta + 0.6, 0.3, E.io2));
    // objetos SVG que crecen o encogen desde su base
    for (const o of SVGT) {
      let [sc, op] = o.from;
      for (const [t0, d, s1, o1, ez] of o.tw) { if (t <= t0) break; const p = (ez === "back" ? E.back : ez === "io" ? E.io2 : ez === "o3" ? E.o3 : E.lin)(clamp((t - t0) / d)); sc = lerp(sc, s1, p); op = lerp(op, o1, clamp((t - t0) / Math.min(d, 0.15))); }
      const el = $("#" + o.id); el.setAttribute("transform", "scale(" + Math.max(0.001, sc) + ")"); el.style.opacity = op;
    }

    // ----- contadores con rodillo -----
    for (const c of counters) roll(c.cols, track(t, c.keys, E.io2)[0], c.h);

    // ----- camino que se dibuja -----
    const pf = track(t, PATH_KEYS, E.lin)[0];
    pathEls.forEach((p) => (p.style.strokeDashoffset = pathLen * (1 - pf)));

    // ----- intro: estadísticas, puerta -----
    const card = clamp((t - C_.sin1) / 0.5), fold = prog(t, C_.hasta, 0.4, E.io3);
    $("#stats").style.transform = `scale(${(t < C_.sin1 ? 0.001 : E.back(card)) * (1 - fold) + 0.001})`;
    $("#stats").style.opacity = clamp((t - C_.sin1) / 0.12) * (1 - fold);
    ["fuerza", "dinero", "nadie"].forEach((k) => { const el = $("#st-" + k); el.style.opacity = clamp((t - C_[k]) / 0.12); el.style.transform = `translateX(${(1 - E.o4(clamp((t - C_[k]) / 0.35))) * 60}px)`; const hit = Math.max(0, 1 - Math.abs(t - C_[k] - 0.15) / 0.25); el.querySelector(".v").style.transform = `scale(${1 + hit * 0.35})`; });
    const zp = Math.max(0, 1 - Math.abs(t - C_.cero - 0.1) / 0.5);
    const outro = prog(t, C_.nace, 0.8, E.io2) * (1 - prog(t, C_.comenta, 0.5, E.io2));
    $("#zero-mon").style.webkitTextStroke = `${8 + outro * 30}px rgba(239,68,68,${Math.min(1, 0.13 + zp * 0.4 + outro * 0.8).toFixed(3)})`;
    for (const d of DOORS) {
      const crack = prog(t, d.crack, 0.4, E.o3), rise = prog(t, d.rise, 0.5, E.back), open = prog(t, d.rise + 0.35, 0.55, E.io3), gone = d.gone ? prog(t, d.gone, 0.5, E.io2) : 0;
      $("#" + d.id + "-crack").style.opacity = crack * (1 - rise * 0.6) * (1 - gone);
      $("#" + d.id + "-crack").setAttribute("transform", `scale(${0.2 + crack * 0.8},1)`);
      $("#" + d.id).style.transform = `translateY(${(1 - rise) * 120}px) scale(${0.6 + rise * 0.4})`;
      $("#" + d.id).style.opacity = clamp(rise * 2) * (1 - gone);
      $("#" + d.id + "-leafL").setAttribute("transform", `translate(-125,0) scale(${1 - open * 0.85},1) translate(125,0)`);
      $("#" + d.id + "-leafR").setAttribute("transform", `translate(125,0) scale(${1 - open * 0.85},1) translate(-125,0)`);
      $("#" + d.id + "-light").style.opacity = 0.15 + open * 0.85 + Math.sin(t * 7) * 0.04 * open;
      $("#" + d.id + "-rays").style.opacity = open * (0.6 + Math.sin(t * 3) * 0.1) * (1 - gone);
      $("#" + d.id + "-rays").setAttribute("transform", `rotate(${t * 8},0,-230)`);
    }
    // antorchas que titilan
    root.querySelectorAll(".flame").forEach((f, i) => { const n = Math.sin(t * 13 + i * 2) * 0.08 + Math.sin(t * 7.3 + i) * 0.06; f.setAttribute("transform", `scale(${1 + n},${1 + n * 1.6})`); });
    // monstruos que respiran
    root.querySelectorAll(".breathe").forEach((f, i) => { f.setAttribute("transform", `scale(${1 + Math.sin(t * 2.6 + i) * 0.02},${1 + Math.sin(t * 2.6 + i + 0.4) * 0.035})`); });
    // reloj que vibra mientras suena
    const ring = (t > C_.suena && t < C_.treinta1) ? Math.sin(t * 70) * 5 : 0;
    $("#clock-shake").setAttribute("transform", `rotate(${ring},0,-160)`);
    $("#clock-rings").style.opacity = ring ? 0.5 + Math.abs(Math.sin(t * 20)) * 0.5 : 0;
    $("#bag-swing").setAttribute("transform", `rotate(${pulseIn(t, LEO.punches.map(([a, d]) => [a + d * 0.5, 0.5])) * -14 + Math.sin(t * 2) * 1.5},0,0)`);
  }

  const tl = gsap.timeline({ paused: true });
  window.BUILD(tl);
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) }, 0);
  window.__timelines["mundo"] = tl;
  render(0);
})();
