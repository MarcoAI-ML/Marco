// Motor de «Sube de nivel»: render(t) dibuja cada fotograma SOLO a partir de t (cámara, personajes, HUD, camino, textos),
// y window.BUILD(tl) (escrito por generar.mjs) añade las animaciones GSAP de paneles, bocadillos, títulos y objetos.
(function () {
  const root = document.getElementById("mundo-w");
  const D = window.D, DUR = window.DUR;
  const $ = (s) => root.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: (x) => x, o3: (x) => 1 - Math.pow(1 - x, 3), o4: (x) => 1 - Math.pow(1 - x, 4),
    io2: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    io3: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  function track(t, keys, ease = E.io2) {
    if (t <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (t < b[0]) { const p = b[0] - a[0] > 0 ? ease((t - a[0]) / (b[0] - a[0])) : 1; return a.slice(1).map((v, j) => (typeof v === "number" ? lerp(v, b[j + 1], p) : v)); }
    }
    return keys[keys.length - 1].slice(1);
  }
  const step = (t, keys) => { let v = keys[0].slice(1); for (const k of keys) if (t >= k[0]) v = k.slice(1); return v; };
  function moveTrack(t, start, moves) {
    let x = start[0], y = start[1], dist = 0;
    for (const m of moves) {
      const [t0, t1, nx, ny, ez] = m; const len = t1 > t0 ? Math.hypot(nx - x, ny - y) : 0;
      if (t >= t1) { dist += len; x = nx; y = ny; continue; }
      if (t > t0) { const p = (ez === "lin" ? E.lin : E.io2)((t - t0) / (t1 - t0)); return { x: lerp(x, nx, p), y: lerp(y, ny, p), dist: dist + len * p, moving: len > 2 }; }
      break;
    }
    return { x, y, dist, moving: false };
  }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- personajes ----------
  const POSES = {
    neutral: {}, brazosArriba: { armF: -160, armB: 160 }, señalar: { armF: -95 }, lanzar: { armF: -88, armB: -82, lean: 8 },
    cama: { rot: -90, lift: 230 }, sentado: { lift: -40, legF: -80, legB: -80 }, suelo: { rot: 90, lift: 30, armF: -40, armB: -150 },
    prono: { rot: 70, armF: -95, armB: -92, tilt: -10 }, manosCabeza: { armF: -150, armB: 150, tilt: -4 }, encogido: { slouch: 1 },
    pensar: { armF: -130, tilt: 6 }, guardia: { armF: -70, armB: -50, lean: 4 }, brazosAtras: { armF: 50, armB: 60, lean: -6 }, mano: { armF: -168, armB: 8 }, patada: { legF: -75, legB: 8, lean: -8, armF: -50, armB: 40 },
  };
  const JOINTS = ["armF", "armB", "legF", "legB", "lean", "rot", "lift", "tilt", "slouch"];
  function poseAt(t, keys) {
    let prev = POSES[keys[0][1]] || {}, cur = prev, p = 1;
    for (let i = 0; i < keys.length; i++) {
      const [tk, name, bl] = keys[i]; if (t < tk) break;
      prev = i === 0 ? POSES[name] : blendPose(keys, i - 1, tk);
      cur = POSES[name] || {}; p = clamp((t - tk) / Math.max(0.01, bl));
    }
    const out = {}; JOINTS.forEach((j) => (out[j] = lerp(prev[j] || 0, cur[j] || 0, E.io2(p)))); return out;
  }
  function blendPose(keys, i, tAt) { // pose real en el instante tAt contando con la mezcla anterior
    const sub = keys.slice(0, i + 1); return poseAt(tAt, sub);
  }
  function rig(id) {
    const g = $("#" + id), q = (c) => g.querySelector("." + c);
    return { g, inner: q("inner"), body: q("body"), legF: q("legF"), legB: q("legB"), armF: q("armF"), armB: q("armB"), head: q("head"), eyes: q("eyes"), mouth: q("mouth"), browL: q("browL"), browR: q("browR"), torso: q("torso"), aura: q("aura"), zzz: q("zzz"), shadow: q("shadow") };
  }
  const MOUTH = { sad: "M-20,-376 Q0,-390 20,-376", flat: "M-17,-382 L17,-382", smile: "M-22,-386 Q0,-366 22,-386", open: "M-16,-388 Q0,-356 16,-388 Z",
    grit: "M-22,-386 L22,-386 L18,-372 L-18,-372 Z", o: "M-9,-384 a9,11 0 1 0 18,0 a9,11 0 1 0 -18,0 Z", grin: "M-26,-388 Q0,-352 26,-388 Z", smug: "M-20,-380 Q4,-372 22,-390" };
  function blinkAmount(t, seed) {
    const r = mulberry32(seed); let tt = 0.6 + r() * 1.5;
    while (tt < t + 1) { const d = t - tt; if (d >= 0 && d < 0.16) return 1 - Math.sin((d / 0.16) * Math.PI); tt += 2.4 + r() * 1.4; }
    return 1;
  }
  function charState(t, c) {
    const L = moveTrack(t, c.start, c.moves);
    const [mouth, brow, closed] = step(t, c.expr);
    const st = { x: L.x, y: L.y, walk: L.dist, moving: L.moving, seed: c.seed, sc: c.sc, face: step(t, c.face)[0], op: track(t, c.op)[0], mouth, brow, closed: !!closed, aura: track(t, c.aura)[0], ...poseAt(t, c.pose) };
    for (const [t0, d, h] of c.hops) { const p = (t - t0) / d; if (p > 0 && p < 1) st.lift += Math.sin(p * Math.PI) * h; }
    for (const [t0, t1] of c.shakes) if (t > t0 && t < t1) st.dx = Math.sin(t * 70) * 5;
    for (const [kind, t0, t1, per] of c.loops) {
      if (t < t0 || t > t1) continue; const ph = (t - t0) / per;
      if (kind === "flexiones") { const s = (1 - Math.cos(ph * Math.PI * 2)) / 2; st.rot = 68 + 13 * s; st.armF = -st.rot - 22 - 45 * s; st.armB = st.armF + 4; st.lift = 0; st.legF = 0; st.legB = 0; st.tilt = -10; }
      else if (kind === "saluda") { st.armF = -160 + Math.sin(t * 12) * 18; }
      else if (kind === "risa") { st.lift += Math.abs(Math.sin(t * 14)) * 12; st.tilt = Math.sin(t * 7) * 5; st.mouth = "grin"; }
      else if (kind === "golpes") { const k = Math.sin(ph * Math.PI * 2); st.armF = k > 0 ? -100 * k : 0; st.armB = k < 0 ? 100 * k : 0; st.lean += 6; }
      else if (kind === "escribir") { st.armF = -62 + Math.sin(t * 26 + ph) * 7; st.armB = -30; st.tilt = (st.tilt || 0) + 8; st.lean += 3; }
      else if (kind === "chutar") { const k = Math.max(0, Math.sin(ph * Math.PI * 2)); st.legF = -75 * k; st.lean -= 8 * k; st.armF = -50 * k; st.armB = 40 * k; }
      else if (kind === "cargar") { st.armF = -55; st.armB = -45; st.lean = -3; st.dx = Math.sin(t * 60) * 3; st.aura = Math.max(st.aura, 0.6 + 0.2 * Math.sin(t * 9)); }
    }
    for (const [t0, t1] of c.talk) if (t > t0 && t < t1) st.mouth = Math.floor((t - t0) * 9) % 2 ? "open" : "flat";
    return st;
  }
  function poseChar(R, t, st) {
    const breath = Math.sin((t / 2.3) * Math.PI * 2);
    let legA = 0, armSwing = 0, bob = 0;
    if (st.moving) { const ph = st.walk / 38; legA = Math.sin(ph) * 26; armSwing = -Math.sin(ph) * 30; bob = -Math.abs(Math.cos(ph)) * 10; }
    const sl = st.slouch || 0, sc = st.sc || 1;
    R.g.setAttribute("transform", `translate(${st.x + (st.dx || 0)},${st.y}) scale(${(st.face || 1) * sc},${sc})`);
    R.g.style.opacity = st.op;
    R.inner.setAttribute("transform", `translate(0,${-(st.lift || 0)}) rotate(${st.rot || 0})`);
    R.shadow.setAttribute("transform", `translate(0,${st.lift || 0}) scale(${1 - clamp(Math.abs(st.lift || 0) / 400) * 0.5},1)`);
    R.shadow.style.opacity = Math.abs(st.rot || 0) > 40 ? 0 : 0.45;
    R.body.setAttribute("transform", `translate(0,${bob + sl * 14}) rotate(${(st.lean || 0) + sl * 7},0,-170)`);
    R.torso.setAttribute("transform", `translate(0,-170) scale(1,${1 + breath * 0.018}) translate(0,170)`);
    R.legF.setAttribute("transform", `rotate(${legA + (st.legF || 0)},18,-178)`);
    R.legB.setAttribute("transform", `rotate(${-legA + (st.legB || 0)},-18,-178)`);
    R.armF.setAttribute("transform", `rotate(${(st.armF || 0) + armSwing + 6 + breath * 1.5},60,-318)`);
    R.armB.setAttribute("transform", `rotate(${(st.armB || 0) - armSwing - 6 - breath * 1.5},-60,-318)`);
    R.head.setAttribute("transform", `translate(0,${sl * 16 + breath * 2}) rotate(${sl * 16 + (st.tilt || 0)},0,-345)`);
    const bl = st.closed ? 0.08 : blinkAmount(t, st.seed || 7);
    R.eyes.setAttribute("transform", `translate(0,-420) scale(1,${Math.max(0.08, bl)}) translate(0,420)`);
    const md = MOUTH[st.mouth] || MOUTH.flat; R.mouth.setAttribute("d", md); R.mouth.setAttribute("fill", /Z$/.test(md) ? "#3b1d12" : "none");
    const b = st.brow || 0;
    R.browL.setAttribute("transform", `rotate(${b * 14},-26,-450)`); R.browR.setAttribute("transform", `rotate(${-b * 14},26,-450)`);
    R.aura.style.opacity = st.aura || 0; R.aura.setAttribute("transform", `translate(0,-260) scale(${1 + Math.sin(t * 5) * 0.05}) translate(0,260)`);
    R.zzz.style.opacity = st.closed && (st.rot || 0) < -40 ? 1 : 0;
    [...R.zzz.children].forEach((z, i) => { const p = (t * 0.7 + i / 3) % 1; z.setAttribute("transform", `translate(${-460 + p * 40},${-240 - (st.lift || 0) - p * 160}) scale(${0.6 + p * 0.6})`); z.style.opacity = Math.sin(p * Math.PI); });
  }
  const chars = D.CH.map((c) => ({ c, R: rig(c.id) }));
  const CHI = Object.fromEntries(D.CH.map((c) => [c.id, c]));

  // ---------- HUD ----------
  function roll(cols, v, h) {
    const n = cols.length;
    cols.forEach((col, i) => {
      const p = Math.pow(10, n - 1 - i); const d = Math.floor(v / p) % 10, below = v % p;
      const frac = p === 1 ? v - Math.floor(v) : below > p - 1 ? below - (p - 1) : 0;
      col.style.transform = `translateY(${-(d + frac) * h}px)`;
      if (i < n - 1) col.parentElement.style.display = v < p - 0.5 ? "none" : "block";
    });
  }
  const hudCols = [...root.querySelectorAll("#hud-lv .roll-col")];
  const texts = D.TEXTS.map((x) => ({ ...x, el: $("#" + x.id) }));
  const props = D.PROPS.map((p) => ({ ...p, el: $("#" + p.id + " svg") }));
  const marks = D.MARKS.map((m) => ({ ...m, el: $("#" + m.id) }));
  const orbes = (D.ORBES || []).map((o) => ({ ...o, el: $("#orbe-" + o.who), sp: $("#orbe-" + o.who + " .espiral") }));
  const paths = ["#camino", "#camino-glow", "#camino-in"].map((s) => $(s));
  const pathLen = paths[0].getTotalLength();
  const twk = [...root.querySelectorAll(".twk")], sway = [...root.querySelectorAll(".sway")];
  const mana = [...root.querySelectorAll(".mana")];
  const er = mulberry32(42); const EM = mana.map(() => ({ x: er() * 1080, y: er() * 1920, sp: 20 + er() * 50, sz: 3 + er() * 6, ph: er() * 6.28, par: 0.08 + er() * 0.2 }));
  const FY = 960;

  function render(t) {
    // cámara (desenfoque en los viajes rápidos y temblor en los golpes)
    const [cx, cy, s] = track(t, D.CAM, E.io3);
    const [cx2, cy2, s2] = track(t + 1 / 30, D.CAM, E.io3);
    const speed = Math.hypot((cx2 - cx) * s, (cy2 - cy) * s) * 30 + Math.abs(Math.log(s2 / s)) * 30 * 900;
    const blur = clamp((speed - 1100) / 1400, 0, 1) * 6;
    let shake = 0; for (const h of D.SHAKES) { const d = t - h[0]; if (d >= 0 && d < h[2]) shake += h[1] * (1 - d / h[2]) * Math.sin(d * 90); }
    const cam = $("#cam");
    cam.style.transform = `translate(${540 - cx * s + shake}px,${FY - cy * s + shake * 0.6}px) scale(${s})`;
    cam.style.filter = blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : "none";
    $("#grid").style.transform = `translate(${((-cx * s * 0.35) % 90) - 90}px,${((-cy * s * 0.35) % 90) - 90}px)`;
    mana.forEach((el, i) => { const e = EM[i]; const y = (((e.y - t * e.sp - cy * s * e.par) % 2100) + 2100) % 2100 - 90; const x = e.x + Math.sin(t * 0.9 + e.ph) * 22; el.style.transform = `translate(${((x % 1080) + 1080) % 1080}px,${y}px) scale(${e.sz / 6})`; el.style.opacity = 0.2 + 0.3 * Math.sin(t * 1.7 + e.ph) ** 2; });

    // personajes
    const ST = {};
    for (const { c, R } of chars) { const st = charState(t, c); ST[c.id] = st; poseChar(R, t, st); }
    // esferas de energía en la mano delantera
    for (const o of orbes) {
      const st = ST[o.who]; const tam = track(t, o.keys, E.io2)[0]; o.el.style.opacity = tam > 0.01 ? 1 : 0; if (tam <= 0.01) continue;
      const rad = (d) => (d * Math.PI) / 180, rot2 = (p, c, a) => { const s_ = Math.sin(rad(a)), c_ = Math.cos(rad(a)); const dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * c_ - dy * s_, c[1] + dx * s_ + dy * c_]; };
      let h = rot2([61, -150], [60, -318], (st.armF || 0) + 6); h = rot2(h, [0, -170], st.lean || 0); h = rot2(h, [0, 0], st.rot || 0); h = [h[0], h[1] - (st.lift || 0)];
      const x = st.x + h[0] * st.face * st.sc, y = st.y + h[1] * st.sc, pul = 1 + Math.sin(t * 11) * 0.06;
      o.el.setAttribute("transform", `translate(${x},${y}) scale(${tam * pul})`); o.sp.setAttribute("transform", `rotate(${t * 240})`);
    }
    // marcas sobre la cabeza (! ? gota…)
    for (const m of marks) {
      const st = ST[m.who]; const k = clamp((t - m.t0) / 0.25), out = clamp((t - m.t1) / 0.2);
      const r = ((st.rot || 0) * Math.PI) / 180, hy = -520; // cabeza en coordenadas del personaje, girada con él
      const hx = -hy * Math.sin(r) * st.face * st.sc, hy2 = hy * Math.cos(r) * st.sc;
      const head = st.y - (st.lift || 0) + hy2;
      m.el.style.opacity = t < m.t0 ? 0 : (1 - out);
      m.el.style.transform = `translate(${st.x + hx - 40 + (Math.abs(st.rot || 0) > 40 ? 0 : st.face * 70)}px,${head - 140 - Math.abs(Math.sin((t - m.t0) * 6)) * 14}px) scale(${E.back(k)})`;
    }
    // HUD
    const nivel = track(t, D.LEVEL, E.io3)[0]; roll(hudCols, nivel, 84);
    const xp = track(t, D.EXP, E.io2)[0];
    $("#hud-exp").textContent = `EXP ${Math.round(xp) < 0 ? "−" + Math.abs(Math.round(xp)) : Math.round(xp)}/100`;
    $("#hud-exp").style.color = xp < 0 ? "#dc2626" : "#475569";
    $("#hud-fill").style.transform = `scaleX(${clamp(xp / 100)})`;
    const lvPulse = Math.max(0, ...D.LEVEL.slice(1).map((k) => 1 - Math.abs(t - k[0]) / 0.6), ...D.EXP.slice(1).map((k) => 0.6 - Math.abs(t - k[0]) / 0.5));
    $("#hud").style.boxShadow = `0 30px 70px rgba(0,0,0,.55), 0 0 ${lvPulse * 70}px rgba(34,211,238,${(lvPulse * 0.9).toFixed(2)})`;
    $("#hud").style.transform = `scale(${1 + lvPulse * 0.03})`;
    // textos que cambian
    for (const x of texts) {
      if (x.keys) x.el.textContent = step(t, x.keys)[0];
      else { const [m, s_] = x.timer.s0.split(":").map(Number); const left = Math.max(0, m * 60 + s_ - Math.max(0, t - x.timer.t0)); x.el.textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(Math.floor(left % 60)).padStart(2, "0")}`; }
    }
    // objetos con vida
    for (const p of props) {
      if (!p.el) continue; const on = t > p.t0 && t < p.t1;
      const tf = !on ? "none" : p.anim === "vibra" ? `rotate(${Math.sin(t * 60) * 9}deg)` : p.anim === "flota" ? `translateY(${Math.sin(t * 2.2) * 14}px)` : p.anim === "late" ? `scale(${1 + 0.08 * Math.sin(t * 8)})` : p.anim === "gira" ? `rotate(${t * 120}deg)` : "none";
      p.el.style.transform = tf;
    }
    // camino que se dibuja
    const pf = track(t, D.PATH_KEYS, E.lin)[0];
    paths.forEach((p) => (p.style.strokeDashoffset = pathLen * (1 - pf)));
    // ambiente
    twk.forEach((el, i) => (el.style.opacity = 0.35 + 0.6 * Math.abs(Math.sin(t * (1.3 + (i % 5) * 0.37) + i))));
    sway.forEach((el, i) => el.setAttribute("transform", `rotate(${Math.sin(t * 1.6 + i) * 3})`));
  }

  const tl = gsap.timeline({ paused: true });
  window.BUILD(tl);
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) }, 0);
  window.__timelines["mundo"] = tl;
  render(0);
})();
