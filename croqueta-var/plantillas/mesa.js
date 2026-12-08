// Motor del mundo «La última croqueta». Dos piezas:
//  1) render(t): cámara, personajes, objetos (croqueta, tenedor, servilletas), líneas que se dibujan, marcador y partículas,
//     calculados SOLO a partir de t.
//  2) window.BUILD(tl): animaciones GSAP de tarjetas, etiquetas y textos, escritas por generar.mjs.
// generar.mjs inyecta antes: DUR, C, CAM_KEYS, SHAKES, CHARS, PROPS, DRAWS, ROLLS, REFL.
(function () {
  const root = document.getElementById("mesa-w");
  const { CAM_KEYS, SHAKES, CHARS, PROPS, DRAWS, ROLLS, REFL } = window;
  const C_ = window.C;
  const $ = (s) => root.querySelector(s);

  // ---------- utilidades ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: (x) => x,
    o3: (x) => 1 - Math.pow(1 - x, 3),
    o4: (x) => 1 - Math.pow(1 - x, 4),
    i2: (x) => x * x,
    io2: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    io3: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  const prog = (t, t0, d, e = E.o4) => e(clamp((t - t0) / d));
  function track(t, keys, ease = E.io2) { // [[t, v0, v1...]]; dos claves con el mismo t = salto
    if (t <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (t < b[0]) { const p = (b[0] - a[0]) > 0 ? ease((t - a[0]) / (b[0] - a[0])) : 1; return a.slice(1).map((v, j) => lerp(v, b[j + 1], p)); }
    }
    return keys[keys.length - 1].slice(1);
  }
  const step = (t, keys) => { let v = keys[0].slice(1); for (const k of keys) if (t >= k[0]) v = k.slice(1); return v; };
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, p) => { const A = hex(a), B = hex(b); return "rgb(" + A.map((v, i) => Math.round(lerp(v, B[i], p))).join(",") + ")"; };
  function colorAt(t, keys, i) { // keys [[t, c1, c2]] fundido de 0,45 s en cada cambio
    let cur = keys[0][i + 1];
    for (let k = 1; k < keys.length; k++) { const p = clamp((t - keys[k][0]) / 0.45); if (p <= 0) break; cur = mix(keys[k - 1][i + 1], keys[k][i + 1], p); }
    return cur;
  }
  const inWin = (t, wins) => (wins || []).some(([a, b]) => t >= a && t < b);

  // ---------- personajes ----------
  function rig(id) {
    const g = $("#" + id), q = (c) => g.querySelector("." + c);
    return { g, inner: q("inner"), body: q("body"), legF: q("legF"), legB: q("legB"), armF: q("armF"), armB: q("armB"), head: q("head"), eyes: q("eyes"), mouth: q("mouth"), browL: q("browL"), browR: q("browR"), torso: q("torso"), handF: q("handF"), flakes: [...g.querySelectorAll(".flake")], nose: q("nose") };
  }
  const MOUTH = {
    sad: "M-20,-376 Q0,-390 20,-376", flat: "M-17,-382 L17,-382", smile: "M-22,-386 Q0,-366 22,-386",
    open: "M-16,-388 Q0,-356 16,-388 Z", o: "M-9,-382 a9,11 0 1 0 18,0 a9,11 0 1 0 -18,0 Z", grin: "M-26,-390 Q0,-356 26,-390 Z",
    chew: "M-15,-380 Q0,-386 15,-380", smug: "M-20,-380 Q6,-372 22,-390",
  };
  function blinkAmount(t, seed) {
    const r = mulberry32(seed); let tt = 0.4 + r() * 1.5;
    while (tt < t + 1) { const d = t - tt; if (d >= 0 && d < 0.16) return 1 - Math.sin((d / 0.16) * Math.PI); tt += 2.2 + r() * 1.6; }
    return 1;
  }
  function poseChar(R, t, st) {
    const breath = Math.sin((t / 2.3) * Math.PI * 2 + (st.seed || 0));
    const sl = st.slouch || 0, sc = st.scale || 1;
    R.g.setAttribute("transform", `translate(${st.x},${st.y - (st.hop || 0)}) scale(${(st.face || 1) * sc},${sc})`);
    R.inner.setAttribute("transform", `rotate(${st.rot || 0})`);
    R.body.setAttribute("transform", `translate(0,${sl * 14}) rotate(${(st.lean || 0) + sl * 7},0,-170)`);
    R.torso.setAttribute("transform", `translate(0,-170) scale(1,${1 + breath * 0.018}) translate(0,170)`);
    R.legF.setAttribute("transform", `rotate(${st.legF || 0},18,-178)`);
    R.legB.setAttribute("transform", `rotate(${st.legB || 0},-18,-178)`);
    const aF = (st.armF || 0) + 6 + breath * 1.5, aB = (st.armB || 0) - 6 - breath * 1.5;
    R.armF.setAttribute("transform", `rotate(${aF},60,-318)`);
    R.armB.setAttribute("transform", `rotate(${aB},-60,-318)`);
    if (R.handF) R.handF.setAttribute("transform", `rotate(${-aF - (st.lean || 0)},61,-178)`); // lo que lleva en la mano se queda derecho
    R.head.setAttribute("transform", `translate(0,${sl * 16 + breath * 2}) rotate(${sl * 16 + (st.tilt || 0)},0,-345)`);
    const bl = st.eyesClosed ? 0.08 : blinkAmount(t, st.seed || 7), es = st.eyeS || 1;
    R.eyes.setAttribute("transform", `translate(0,-420) scale(${es},${Math.max(0.08, bl) * es}) translate(0,420)`);
    R.mouth.setAttribute("d", MOUTH[st.mouth || "flat"]);
    R.mouth.setAttribute("fill", /Z$/.test(MOUTH[st.mouth || "flat"]) ? "#3b1d12" : "none");
    const b = st.brow || 0;
    R.browL.setAttribute("transform", `translate(0,${-Math.max(0, -b) * 6 - (st.browUp || 0) * 14}) rotate(${b * 14},-26,-450)`);
    R.browR.setAttribute("transform", `translate(0,${-Math.max(0, -b) * 6 - (st.browUp || 0) * 14}) rotate(${-b * 14},26,-450)`);
    if (st.hood) { R.g.style.setProperty("--hood", st.hood); R.g.style.setProperty("--hoodD", st.hoodD); }
    // jersey navideño: los copos giran y la nariz del reno parpadea
    R.flakes.forEach((f, i) => f.setAttribute("transform", `rotate(${t * 40 * (i % 2 ? 1 : -1)})`));
    if (R.nose) R.nose.style.opacity = 0.55 + 0.45 * Math.abs(Math.sin(t * 3.2));
  }
  function moveTrack(t, start, moves) { // [t0, t1, x, y, "lin"|"io"|"back"]; t0==t1 es un salto
    let x = start[0], y = start[1];
    for (const m of moves || []) {
      const [t0, t1, nx, ny, ez] = m;
      if (t >= t1) { x = nx; y = ny; continue; }
      if (t > t0) { const p = (E[ez] || E.io2)((t - t0) / (t1 - t0)); return { x: lerp(x, nx, p), y: lerp(y, ny, p) }; }
      break;
    }
    return { x, y };
  }
  function charState(t, D) {
    const L = moveTrack(t, D.start, D.moves);
    const [mouth, brow, closed] = step(t, D.expr);
    const [armF, armB] = D.arms ? track(t, D.arms) : [0, 0];
    const st = { x: L.x, y: L.y, seed: D.seed, face: step(t, D.face)[0], mouth, brow, eyesClosed: !!closed, armF, armB,
      slouch: D.slouch ? track(t, D.slouch)[0] : 0, lean: D.lean ? track(t, D.lean)[0] : 0, tilt: D.tilt ? track(t, D.tilt)[0] : 0,
      eyeS: D.eyeS ? track(t, D.eyeS)[0] : 1, browUp: D.browUp ? track(t, D.browUp)[0] : 0, scale: D.scale ? track(t, D.scale)[0] : 1 };
    for (const [t0, d, h] of D.hops || []) { const p = (t - t0) / d; if (p > 0 && p < 1) st.hop = Math.sin(p * Math.PI) * h; }
    for (const [t0, t1] of D.talk || []) if (t >= t0 && t < t1) st.mouth = Math.floor((t - t0) * 9) % 2 ? "open" : "flat";
    for (const [t0, t1] of D.chew || []) if (t >= t0 && t < t1) { const k = Math.floor((t - t0) * 6) % 2; st.mouth = k ? "chew" : "flat"; st.hop = k * 3; }
    for (const [t0, t1] of D.laugh || []) if (t >= t0 && t < t1) { st.mouth = "grin"; st.hop = Math.abs(Math.sin((t - t0) * 14)) * 10; st.eyesClosed = true; }
    if (D.colors) { st.hood = colorAt(t, D.colors, 0); st.hoodD = colorAt(t, D.colors, 1); }
    return st;
  }
  const rigs = CHARS.map((D) => ({ D, R: rig(D.id) }));

  // ---------- objetos y líneas ----------
  const props = PROPS.map((p) => ({ ...p, el: $("#" + p.id) }));
  const draws = DRAWS.map((d) => ({ ...d, els: d.ids.map((id) => $("#" + id)) }));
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
  const rolls = ROLLS.map((r) => ({ ...r, cols: [...root.querySelectorAll("#" + r.id + " .roll-col")] }));

  // ---------- ambiente ----------
  const flakes = [...root.querySelectorAll(".snow")];
  const sr = mulberry32(42); const SN = flakes.map(() => ({ x: sr() * 1080, y: sr() * 1920, sp: 40 + sr() * 70, sz: 3 + sr() * 7, ph: sr() * 6.28, par: 0.06 + sr() * 0.2 }));
  const bulbs = [...root.querySelectorAll(".bulb")], tlights = [...root.querySelectorAll(".tlight")], flames = [...root.querySelectorAll(".flame")];
  const reflHand = $("#refl-hand"), scan = $("#var-scan"), clockEl = $("#sb-clock"), tc = $("#var-tc");
  const FY = 860;
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };

  function render(t) {
    // ----- cámara (desenfoque en los viajes rápidos y temblor en los golpes) -----
    const [cx, cy, s] = track(t, CAM_KEYS, E.io3);
    const [cx2, cy2, s2] = track(t + 1 / 30, CAM_KEYS, E.io3);
    const speed = Math.hypot((cx2 - cx) * s, (cy2 - cy) * s) * 30 + Math.abs(Math.log(s2 / s)) * 30 * 900;
    const blur = clamp((speed - 1100) / 1400, 0, 1) * 6;
    let shake = 0; for (const h of SHAKES) { const d = t - h[0]; if (d >= 0 && d < h[2]) shake += h[1] * (1 - d / h[2]) * Math.sin(d * 90); }
    const cam = $("#cam");
    cam.style.transform = `translate(${540 - cx * s + shake}px,${FY - cy * s + shake * 0.6}px) scale(${s})`;
    cam.style.filter = blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : "none";
    $("#grid").style.transform = `translate(${((-cx * s * 0.35) % 90) - 90}px,${((-cy * s * 0.35) % 90) - 90}px)`;
    flakes.forEach((el, i) => { const e = SN[i]; const y = (((e.y + t * e.sp - cy * s * e.par) % 2100) + 2100) % 2100 - 90; const x = e.x + Math.sin(t * 0.8 + e.ph) * 30; el.style.transform = `translate(${((x % 1080) + 1080) % 1080}px,${y}px) scale(${e.sz / 6})`; el.style.opacity = 0.25 + 0.3 * Math.sin(t * 1.3 + e.ph) ** 2; });

    // ----- personajes y objetos -----
    for (const { D, R } of rigs) poseChar(R, t, charState(t, D));
    for (const p of props) {
      const [x, y, r, sx, sy, op] = track(t, p.keys, E[p.ease || "io2"]);
      p.el.setAttribute("transform", `translate(${x},${y}) rotate(${r}) scale(${Math.max(0.001, sx)},${Math.max(0.001, sy)})`);
      p.el.style.opacity = op;
    }
    for (const d of draws) { const f = track(t, d.keys, E[d.ease || "io2"])[0]; d.els.forEach((el) => { el.style.strokeDashoffset = 1 - f; }); }
    for (const r of rolls) roll(r.cols, track(t, r.keys, E.io2)[0], r.h);

    // ----- marcador: el reloj sube al 90:00 y luego corre en tiempo real -----
    const secs = t < C_.minuto ? 0 : t < C_.noventa + 0.5 ? lerp(0, 5400, prog(t, C_.minuto + 0.1, C_.noventa + 0.4 - C_.minuto, E.io2)) : 5400 + (t - C_.noventa - 0.5);
    clockEl.textContent = mmss(secs);

    // ----- ambiente: guirnalda, árbol, velas -----
    bulbs.forEach((b, i) => { b.style.opacity = 0.35 + 0.65 * (Math.sin(t * 3 + i * 1.7) > -0.2 ? 1 : 0.25); });
    tlights.forEach((b, i) => { b.style.opacity = 0.3 + 0.7 * Math.abs(Math.sin(t * 2.2 + i * 0.9)); });
    flames.forEach((f, i) => { const n = Math.sin(t * 13 + i * 2) * 0.08 + Math.sin(t * 7.3 + i) * 0.06; f.setAttribute("transform", `scale(${1 + n},${1 + n * 1.6})`); });

    // ----- el reflejo del horno: la mano va y viene rebobinando y se congela en «mano» -----
    const tr = Math.min(t, C_.mano1);
    reflHand.setAttribute("transform", `translate(${REFL.base + REFL.amp * Math.sin((tr - REFL.t0) * REFL.w)},0)`);
    scan.style.transform = `translateY(${(t * (t < C_.mano1 ? 260 : 40)) % 12}px)`;
    tc.textContent = "90:" + mmss(t < C_.mano1 ? 40 - (t - C_.vamos) * 3.1 : 40 - (C_.mano1 - C_.vamos) * 3.1);
  }

  const tl = gsap.timeline({ paused: true });
  window.BUILD(tl);
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) }, 0);
  window.__timelines["mesa"] = tl;
  render(0);
})();
