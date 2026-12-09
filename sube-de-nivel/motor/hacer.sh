#!/usr/bin/env bash
# Hace un episodio entero desde su carpeta (guion.txt + episodio.mjs):
#   bash ../motor/hacer.sh [desde]   desde = voz | musica | mezcla | render   (por defecto: voz)
# Pasos: voz (Kokoro) -> transcripción (whisper large-v3) -> alinear -> música (sintetizada) -> composición -> mezcla -14 LUFS
#        -> check -> render con y sin subtítulos.
set -euo pipefail
HF="node /root/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
M="$(cd "$(dirname "$0")" && pwd)"
DESDE="${1:-voz}"
NUM=$(node -e 'import(require("path").resolve("episodio.mjs")).then(m=>{const e=typeof m.default=="function"?m.default(()=>0):m.default;console.log(e.num)})' 2>/dev/null || echo 1)
paso() { echo; echo "== $*"; }
case "$DESDE" in voz)
  paso "voz"; python3 "$M/voz.py" | tail -1
  paso "transcripción"; $HF transcribe assets/voz.wav --language es --model large-v3 | tail -1
  paso "alinear"; python3 "$M/alinear.py" | tee alineado.log | tail -3
;& musica)
  paso "música (semilla $NUM)"; python3 "$M/musica.py" "$NUM"
;& mezcla)
  paso "composición + mezcla"; node "$M/generar.mjs"; node "$M/mezcla.mjs" | grep -E "OK|I:|Peak" ; node "$M/generar.mjs"
;& render)
  paso "check"; $HF check --json > check.json 2>&1 || true
  python3 "$M/check.py" check.json
  paso "render"; $HF render -o video-FINAL.mp4 > render.log 2>&1; tail -n 6 render.log | grep -E "MB|Render" || true
  node "$M/generar.mjs" --sin-subs > /dev/null; $HF render -o video-SIN-SUBTITULOS.mp4 > render2.log 2>&1; node "$M/generar.mjs" > /dev/null
  # el render puede aplicar ganancia al audio: se vuelve a poner la mezcla exacta (vídeo sin recodificar)
  for f in video-FINAL.mp4 video-SIN-SUBTITULOS.mp4; do
    ffmpeg -hide_banner -loglevel error -y -i "$f" -i assets/mezcla.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest "_tmp_$f" && mv "_tmp_$f" "$f"
  done
  paso "comprobaciones"
  for f in video-FINAL.mp4 video-SIN-SUBTITULOS.mp4; do
    d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
    i=$(ffmpeg -hide_banner -i "$f" -af ebur128 -vn -f null - 2>&1 | grep -E "^ +I:" | tail -1 | awk '{print $2}')
    b=$(ffmpeg -hide_banner -i "$f" -vf blackdetect=d=0.05:pix_th=0.04 -an -f null - 2>&1 | grep -c black_start || true)
    echo "$f: ${d}s · ${i} LUFS · tramos negros: $b"
  done
  echo "voz: $(ffprobe -v error -show_entries format=duration -of csv=p=0 assets/voz.wav)s"
;; esac
