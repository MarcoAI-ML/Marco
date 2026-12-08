// Motor del mundo: todo se dibuja en render(t) a partir del tiempo t.
// generar.mjs inyecta antes de este archivo: DUR, C (tiempos de cada palabra clave) e ICON (svgs).
(function () {
  const root = document.getElementById("mundo-w");
  const $ = (s) => root.querySelector(s);

  // ---------- utilidades ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    lin: (x) => x,
    o3: (x) => 1 - Math.pow(1 - x, 3),
    o4: (x) => 1 - Math.pow(1 - x, 4),
    expo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    io2: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2),
    io3: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    i3: (x) => x * x * x,
    back: (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
  const prog = (t, t0, d, e = E.o4) => e(clamp((t - t0) / d));
  // pista de claves [[t, v0, v1, ...], ...] interpolada con suavizado entre claves
  function track(t, keys, ease = E.io2) {
    if (t <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (t < b[0]) {
        const p = ease((t - a[0]) / (b[0] - a[0]));
        return a.slice(1).map((v, j) => lerp(v, b[j + 1], p));
      }
    }
    return keys[keys.length - 1].slice(1);
  }
  // pistas de movimiento: cada clave [tInicio, tFin, x, y] -> se mueve de la posición anterior a (x,y)
  function moveTrack(t, start, moves) {
    let x = start[0], y = start[1], dist = 0, moving = false;
    for (const m of moves) {
      const [t0, t1, nx, ny, ease] = m;
      const len = Math.hypot(nx - x, ny - y);
      if (t >= t1) { dist += len; x = nx; y = ny; continue; }
      if (t > t0) {
        const p = (ease || E.io2)((t - t0) / (t1 - t0));
        dist += len * p; moving = true;
        return { x: lerp(x, nx, p), y: lerp(y, ny, p), dist, moving };
      }
      break;
    }
    return { x, y, dist, moving };
  }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const set = (el, tf, op) => { if (!el) return; if (tf !== undefined) el.style.transform = tf; if (op !== undefined) el.style.opacity = op; };
  const pop = (t, t0, d = 0.45) => { // aparición con rebote: escala y opacidad
    const p = clamp((t - t0) / d);
    return { s: t < t0 ? 0.001 : E.back(p) * 1, o: clamp((t - t0) / 0.12) };
  };

  // ---------- cámara ----------
  const FY = 860; // altura de pantalla donde cae el foco (zona de acción)
  const CAM = window.CAM_KEYS;
  function camAt(t) { return track(t, CAM, E.io3); }

  // ---------- personajes ----------
  const RIG = {};
  function rig(id) {
    const g = $("#" + id);
    const q = (c) => g.querySelector("." + c);
    return { g, body: q("body"), legF: q("legF"), legB: q("legB"), armF: q("armF"), armB: q("armB"), head: q("head"), eyes: q("eyes"), mouth: q("mouth"), browL: q("browL"), browR: q("browR"), torso: q("torso"), aura: q("aura") };
  }
  const MOUTH = {
    sad: "M-20,-376 Q0,-390 20,-376",
    flat: "M-17,-382 L17,-382",
    smile: "M-22,-386 Q0,-366 22,-386",
    open: "M-16,-388 Q0,-356 16,-388 Z",
    grit: "M-20,-384 L20,-384 L16,-374 L-16,-374 Z",
  };
  function blinkAmount(t, seed) {
    // parpadeos deterministas cada 2,4–3,8 s
    const r = mulberry32(seed); let tt = 0.6 + r() * 1.5;
    while (tt < t + 1) { const d = t - tt; if (d >= 0 && d < 0.16) return 1 - Math.sin((d / 0.16) * Math.PI); tt += 2.4 + r() * 1.4; }
    return 1;
  }
  function poseChar(R, t, st) {
    // st: x,y,face,walk(dist),moving,slouch(0..1),lean,armF,armB,mouth,brow(-1 triste..1 decidido),scale,op,seed,look
    const breath = Math.sin((t / 2.3) * Math.PI * 2);
    let legA = 0, armSwing = 0, bob = 0;
    if (st.moving) { const ph = st.walk / 38; legA = Math.sin(ph) * 26; armSwing = -Math.sin(ph) * 30; bob = -Math.abs(Math.cos(ph)) * 10; }
    const sl = st.slouch || 0;
    R.g.setAttribute("transform", `translate(${st.x},${st.y}) scale(${(st.face || 1) * (st.scale || 1)},${st.scale || 1})`);
    R.g.style.opacity = st.op === undefined ? 1 : st.op;
    R.body.setAttribute("transform", `translate(0,${bob + sl * 14}) rotate(${(st.lean || 0) + sl * 7},0,-170)`);
    R.torso.setAttribute("transform", `translate(0,-170) scale(1,${1 + breath * 0.018}) translate(0,170)`);
    R.legF.setAttribute("transform", `rotate(${legA},18,-178)`);
    R.legB.setAttribute("transform", `rotate(${-legA},-18,-178)`);
    R.armF.setAttribute("transform", `rotate(${(st.armF || 0) + armSwing + 6 + breath * 1.5},60,-318)`);
    R.armB.setAttribute("transform", `rotate(${(st.armB || 0) - armSwing - 6 - breath * 1.5},-60,-318)`);
    R.head.setAttribute("transform", `translate(${st.look || 0},${sl * 16 + breath * 2}) rotate(${sl * 16 + (st.tilt || 0)},0,-345)`);
    const bl = blinkAmount(t, st.seed || 7);
    R.eyes.setAttribute("transform", `translate(0,-420) scale(1,${Math.max(0.08, bl)}) translate(0,420)`);
    R.mouth.setAttribute("d", MOUTH[st.mouth || "flat"]);
    const b = st.brow || 0; // -1 triste (interior arriba), 1 decidido (interior abajo)
    R.browL.setAttribute("transform", `rotate(${b * 14},-26,-450)`);
    R.browR.setAttribute("transform", `rotate(${-b * 14},26,-450)`);
    if (st.hoodie) { R.g.style.setProperty("--hood", st.hoodie); R.g.style.setProperty("--hoodD", st.hoodieD || st.hoodie); }
    R.mouth.setAttribute("fill", /Z$/.test(MOUTH[st.mouth || "flat"]) ? "#3b1d12" : "none");
    if (R.aura) R.aura.style.opacity = st.aura || 0;
  }

  // ---------- objetos del mundo ----------
  const hud = { el: $("#hud"), badge: $("#hud-badge"), rank: $("#hud-rank"), fill: $("#hud-fill"), bar: $("#hud-bar"), digits: [...root.querySelectorAll(".roll-col")] };
  const RANKS = [[0, "NOVATO", "#ef4444"], [10, "APRENDIZ", "#f59e0b"], [30, "GUERRERO", "#22c55e"], [50, "VETERANO", "#22c55e"], [75, "ÉLITE", "#38bdf8"], [100, "LEYENDA", "#facc15"]];
  function levelAt(t) { return track(t, window.LEVEL_KEYS, E.io3)[0]; }
  function rollTo(v) {
    // odómetro: centenas, decenas, unidades
    const places = [100, 10, 1];
    hud.digits.forEach((col, i) => {
      const p = places[i];
      let d = Math.floor(v / p) % 10;
      const below = v % p; let frac = 0;
      if (p === 1) frac = v - Math.floor(v);
      else if (below > p - 1) frac = below - (p - 1);
      const pos = d + frac;
      col.style.transform = `translateY(${-pos * 92}px)`;
      col.parentElement.style.display = (p === 100 && v < 99.5) || (p === 10 && v < 9.5) ? "none" : "block";
    });
  }

  const pathEl = $("#camino");
  const pathLen = pathEl.getTotalLength(); // se mide una vez al iniciar
  const leo = rig("leo");
  const embers = [...root.querySelectorAll(".ember")];
  const er = mulberry32(42); const EM = embers.map(() => ({ x: er() * 1080, y: er() * 1920, sp: 30 + er() * 60, sz: 3 + er() * 6, ph: er() * 6.28, par: 0.08 + er() * 0.2 }));

  const C_ = window.C;
  function render(t) {
    // cámara
    const [cx, cy, s] = camAt(t);
    const [cx2, cy2, s2] = camAt(t + 1 / 30);
    const speed = Math.hypot((cx2 - cx) * s, (cy2 - cy) * s) * 30 + Math.abs(s2 - s) * 3000;
    const blur = clamp((speed - 900) / 500, 0, 1) * 7;
    let shake = 0; for (const h of window.SHAKES) { const d = t - h[0]; if (d >= 0 && d < h[2]) shake += h[1] * (1 - d / h[2]) * Math.sin(d * 90); }
    const cam = $("#cam");
    cam.style.transform = `translate(${540 - cx * s + shake}px,${FY - cy * s + shake * 0.6}px) scale(${s})`;
    cam.style.filter = blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : "none";
    // rejilla con paralaje
    $("#grid").style.transform = `translate(${(-cx * 0.35) % 90 - 90}px,${(-cy * 0.35) % 90 - 90}px)`;
    // brasas flotando
    embers.forEach((el, i) => { const e = EM[i]; const y = (((e.y - t * e.sp - cy * e.par) % 2100) + 2100) % 2100 - 90; const x = e.x + Math.sin(t * 0.9 + e.ph) * 22 - cx * e.par * 0.3; el.style.transform = `translate(${((x % 1080) + 1080) % 1080}px,${y}px) scale(${e.sz / 6})`; el.style.opacity = 0.25 + 0.35 * Math.sin(t * 1.7 + e.ph) ** 2; });

    // ----- gancho: HUD en el centro y luego a su sitio -----
    const nivel = levelAt(t);
    rollTo(nivel);
    const hookIn = prog(t, 0.08, 0.22, E.back);
    const toSlot = prog(t, C_.sin1 + 0.1, 0.5, E.io3);
    const hs = lerp(lerp(1.0, 1.1, hookIn), 1, toSlot);
    const hy = lerp(860 - 1405, 0, toSlot); // el HUD vive en top:1330 (centro 1405)
    set(hud.el, `translate(0px,${hy}px) scale(${hs})`, 1);
    let rk = RANKS[0]; for (const r of RANKS) if (nivel >= r[0] - 0.01) rk = r;
    hud.rank.textContent = rk[1]; hud.rank.style.color = rk[2];
    hud.badge.style.borderColor = rk[2];
    hud.fill.style.transform = `scaleX(${clamp(nivel / 100)})`;
    hud.fill.style.background = rk[2];
    const pulse = Math.max(0, 1 - Math.abs(t - C_.cero) / 0.35);
    hud.badge.style.boxShadow = `0 0 ${20 + pulse * 60}px ${rk[2]}${pulse > 0.05 ? "cc" : "55"}`;
    $("#dim").style.opacity = lerp(0.6, 0, prog(t, C_.sin1, 0.6, E.io2));

    // ----- Leo -----
    const L = moveTrack(t, window.LEO_START, window.LEO_MOVES);
    const face = track(t, window.LEO_FACE, E.lin)[0] >= 0 ? 1 : -1;
    const slouch = track(t, window.LEO_SLOUCH, E.io2)[0];
    const leoOp = track(t, window.LEO_OP, E.io2)[0];
    const st = { x: L.x, y: L.y, walk: L.dist, moving: L.moving, face, slouch, seed: 11, op: leoOp,
      mouth: slouch > 0.5 ? "sad" : "flat", brow: slouch > 0.5 ? -1 : 0.3, armF: 0, armB: 0, look: 0 };
    if (t > C_.puerta) { st.mouth = "open"; st.brow = 0.2; }
    if (t > C_.puerta + 0.6) { st.mouth = "flat"; st.brow = 0.8; }
    poseChar(leo, t, st);

    // tarjeta de estadísticas
    const card = pop(t, C_.sin1, 0.5);
    const fold = prog(t, C_.hasta, 0.4, E.io3); // la tarjeta se pliega hacia Leo antes de que salga la puerta
    set($("#stats"), `scale(${card.s * (1 - fold)})`, card.o * (1 - fold));
    const zp = Math.max(0, 1 - Math.abs(t - C_.cero - 0.1) / 0.5);
    $("#zero-mon").style.webkitTextStroke = `8px rgba(239,68,68,${(0.13 + zp * 0.4).toFixed(3)})`;
    ["fuerza", "dinero", "nadie"].forEach((k, i) => { const p = pop(t, C_[k], 0.4); set($("#st-" + k), `translateX(${(1 - E.o4(clamp((t - C_[k]) / 0.35))) * 60}px)`, p.o); const v = $("#st-" + k + " .v"); const hit = Math.max(0, 1 - Math.abs(t - C_[k] - 0.15) / 0.25); v.style.transform = `scale(${1 + hit * 0.35})`; });
    // placa del nombre
    const nt = pop(t, C_.leo, 0.45);
    set($("#nametag"), `translate(${L.x - 110}px,${L.y - 600 + (1 - nt.s) * 30}px) scale(${nt.s})`, nt.o * leoOp);

    // ----- la puerta -----
    const crack = prog(t, C_.abre, 0.4, E.o3);
    const rise = prog(t, C_.puerta, 0.5, E.back);
    const open = prog(t, C_.puerta + 0.35, 0.55, E.io3);
    $("#crack").style.opacity = crack * (1 - rise * 0.6);
    $("#crack").setAttribute("transform", `scale(${0.2 + crack * 0.8},1)`);
    set($("#door"), `translateY(${(1 - rise) * 120}px) scale(${0.6 + rise * 0.4})`, clamp(rise * 2));
    $("#leafL").setAttribute("transform", `translate(-125,0) scale(${1 - open * 0.85},1) translate(125,0)`);
    $("#leafR").setAttribute("transform", `translate(125,0) scale(${1 - open * 0.85},1) translate(-125,0)`);
    $("#doorlight").style.opacity = 0.15 + open * 0.85 + Math.sin(t * 7) * 0.04 * open;
    $("#rays").style.opacity = open * (0.6 + Math.sin(t * 3) * 0.1);
    $("#rays").setAttribute("transform", `rotate(${t * 8},0,-230)`);

    // ----- camino que se dibuja -----
    const pf = track(t, window.PATH_KEYS, E.io2)[0];
    pathEl.style.strokeDashoffset = pathLen * (1 - pf);
    $("#camino-glow").style.strokeDashoffset = pathLen * (1 - pf);

    // ----- mazmorra 1 -----
    const d1 = prog(t, C_.mazmorra1, 0.7, E.o3);
    set($("#d1-room"), `scale(${0.92 + d1 * 0.08})`, d1);
    const tn = pop(t, C_.uno, 0.45);
    set($("#d1-num"), `scale(${tn.s})`, tn.o);
    const tw = clamp((t - C_.pereza) / 0.3);
    set($("#d1-name"), `scale(${lerp(1.25, 1, E.o4(tw))})`, tw);
    $("#d1-name").style.filter = `blur(${(1 - E.o4(tw)) * 8}px)`;
    root.querySelectorAll(".torch-flame").forEach((f, i) => { const n = Math.sin(t * 13 + i * 2) * 0.08 + Math.sin(t * 7.3 + i) * 0.06; f.setAttribute("transform", `translate(0,-40) scale(${1 + n},${1 + n * 1.6}) translate(0,40)`); });
  }

  const tl = gsap.timeline({ paused: true });
  const clock = { t: 0 };
  tl.to(clock, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) }, 0);
  window.__timelines["mundo"] = tl;
  render(0);
})();
