#!/usr/bin/env bash
# Desde la carpeta del episodio (con voz, palabras.json y episodio.mjs): composición -> mezcla -> render con y sin subtítulos.
set -euo pipefail
HF="node /root/.claude/skills/hyperframes/scripts/plugin-cli.mjs"; M="$(cd "$(dirname "$0")" && pwd)"; SEM="${1:-1}"
node "$M/generar.mjs"; python3 "$M/mezcla.py" "$SEM"; node "$M/generar.mjs"
$HF check --json > check.json 2>&1 || true
$HF render -o video-BORRADOR.mp4 > render.log 2>&1
node "$M/generar.mjs" --sin-subs > /dev/null; $HF render -o video-BORRADOR-SIN-SUBTITULOS.mp4 > render2.log 2>&1; node "$M/generar.mjs" > /dev/null
for f in video-BORRADOR.mp4 video-BORRADOR-SIN-SUBTITULOS.mp4; do
  ffmpeg -hide_banner -loglevel error -y -i "$f" -i assets/mezcla.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest "_t_$f" && mv "_t_$f" "$f"
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  i=$(ffmpeg -hide_banner -i "$f" -af ebur128 -vn -f null - 2>&1 | grep -E "^ +I:" | tail -1 | awk '{print $2}')
  b=$(ffmpeg -hide_banner -i "$f" -vf blackdetect=d=0.05:pix_th=0.04 -an -f null - 2>&1 | grep -c black_start || true)
  echo "$f: ${d}s · ${i} LUFS · tramos negros: $b"
done
echo "HECHO"
