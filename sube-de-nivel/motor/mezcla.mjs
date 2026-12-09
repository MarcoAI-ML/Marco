#!/usr/bin/env node
// Mezcla final: voz + música muy baja + efectos (sfx.json, que escribe generar.mjs) -> assets/mezcla.wav a -14 LUFS.
// Cada efecto se coloca para que su PICO caiga un fotograma después de lo que pasa en pantalla.
// Uso (desde la carpeta del episodio): node ../motor/mezcla.mjs
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const SFXDIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "sfx");

const { dur, sfx } = JSON.parse(fs.readFileSync("sfx.json", "utf8"));
const VOZ = "assets/voz.wav", MUSICA = "assets/bgm/musica.wav", OUT = "assets/mezcla.wav";
// nombre del efecto en sfx.json -> archivo, volumen extra y si se alinea por el pico o por el inicio
const MAPA = {
  impacto: ["impact-bass-1", 0.9], whoosh1: ["whoosh", 0.75], whoosh2: ["whoosh-short", 0.75], pop: ["pop", 0.7], magia: ["sparkle", 0.6],
  tick: ["click-soft", 0.8], nivel: ["chime", 0.55], exp: ["ping", 0.5], grave: ["impact-bass-2", 0.6], golpe: ["impact-bass-1", 0.55],
  caida: ["impact-bass-2", 0.5], teclado: ["typing", 0.45, "inicio"], riser: ["riser", 0.4], click: ["click", 1.0], notif: ["notification", 0.45, "inicio"],
  error: ["error", 0.5], glitch: ["glitch-1", 0.55], glitch2: ["glitch-2", 0.5], llave: ["key-press", 0.7],
  silbato: ["silbato.wav", 0.5, "inicio"], pitido: ["pitido.wav", 0.45, "inicio"], grada: ["grada.wav", 0.45, "inicio"], shh: ["shh.wav", 0.6, "inicio"],
  candado: ["candado.wav", 0.7, "inicio"], mordisco: ["mordisco.wav", 0.7, "inicio"], brindis: ["brindis.wav", 0.6],
};
const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args], { maxBuffer: 1 << 28 });

// momento del pico de cada archivo (segundos desde su inicio)
const picos = {};
function pico(file) {
  if (picos[file] !== undefined) return picos[file];
  const raw = ff(["-i", file, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"]);
  let best = 0, at = 0;
  for (let i = 0; i < raw.length; i += 2) { const v = Math.abs(raw.readInt16LE(i)); if (v > best) { best = v; at = i / 2; } }
  return (picos[file] = at / 8000);
}

const inputs = ["-i", VOZ];
const filt = [];
let n = 1;
const hayMusica = fs.existsSync(MUSICA);
if (hayMusica) {
  inputs.push("-stream_loop", "-1", "-i", MUSICA);
  // música baja (−20 dB), entrada y salida suaves
  filt.push(`[${n}:a]atrim=0:${dur},asetpts=N/SR/TB,volume=0.13,afade=t=in:d=0.6,afade=t=out:st=${(dur - 1.2).toFixed(2)}:d=1.2[mus]`);
  n++;
}
const mezclar = ["[voz]"];
filt.unshift(`[0:a]aresample=48000,volume=1.0[voz]`);
if (hayMusica) mezclar.push("[mus]");
sfx.forEach((e, i) => {
  const [name, gain, modo] = MAPA[e.s] || [];
  if (!name) { console.warn("efecto sin archivo:", e.s); return; }
  const file = `${SFXDIR}/${name.includes(".") ? name : name + ".mp3"}`;
  const off = modo === "inicio" ? 0 : pico(file);
  let start = e.t + 1 / 30 - off; // el pico, un fotograma después de la imagen
  let trim = 0; if (start < 0) { trim = -start; start = 0; }
  inputs.push("-i", file);
  filt.push(`[${n}:a]aresample=48000,atrim=start=${trim.toFixed(3)},asetpts=N/SR/TB,volume=${(e.v * gain).toFixed(3)},adelay=${Math.round(start * 1000)}:all=1[s${i}]`);
  mezclar.push(`[s${i}]`); n++;
});
filt.push(`${mezclar.join("")}amix=inputs=${mezclar.length}:normalize=0:dropout_transition=0,atrim=0:${dur},apad=whole_dur=${dur},alimiter=limit=0.6:attack=3:release=60:level=false[pre]`);
fs.mkdirSync("assets", { recursive: true });
const TMP = "assets/.mezcla-pre.wav";
ff(["-y", ...inputs, "-filter_complex", filt.join(";"), "-map", "[pre]", "-ar", "48000", "-ac", "2", TMP]);

// loudnorm en dos pasadas: −14 LUFS integrados, pico real −1 dBTP
const medida = execFileSync("ffmpeg", ["-hide_banner", "-i", TMP, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }).toString();
let stats;
try { stats = JSON.parse(medida.slice(medida.lastIndexOf("{"))); } catch { stats = null; }
if (!stats) { const err = execFileSync("bash", ["-c", `ffmpeg -hide_banner -i ${TMP} -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1`]).toString(); stats = JSON.parse(err.slice(err.lastIndexOf("{"))); }
const ln = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true`;
ff(["-y", "-i", TMP, "-af", `${ln},aresample=48000,apad`, "-ar", "48000", "-ac", "2", "-t", String(dur), OUT]);
fs.unlinkSync(TMP);
const fin = execFileSync("bash", ["-c", `ffmpeg -hide_banner -i ${OUT} -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary`]).toString();
console.log(`OK · ${sfx.length} efectos${hayMusica ? " + música" : " (sin música)"} -> ${OUT}\n${fin}`);
