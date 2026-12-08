# Cómo rehacer «De nivel 0 a nivel 100»

Vídeo vertical 1080×1920 a 30 fps, 100 % animado con HyperFrames (HTML + GSAP), con voz en off.
Todo se genera desde los tiempos de la voz: si cambias una frase o la voz, se rehace solo.

## Requisitos

- Node 22 o superior, Python 3 y ffmpeg.
- `npx hyperframes skills` (una vez) y `npx hyperframes doctor` para comprobar el entorno.
- Voz gratis: `pip install kokoro-onnx soundfile`.
- Música local: `pip install torch transformers soundfile numpy` (descarga `facebook/musicgen-small` de Hugging Face).

## Archivos

| Archivo | Qué es |
| --- | --- |
| `guion.txt` | El guion, una frase por línea (sin saltos dentro de una frase). |
| `assets/voz.wav` | La voz en off. |
| `palabras.json` | Cada palabra del guion con su inicio y fin en la voz (lo escribe `alinear.py`). |
| `generar.mjs` | El generador: lee `palabras.json` y escribe `index.html`, `compositions/mundo.html`, `compositions/subs.html` y `sfx.json`. Aquí está la coreografía: cámara, Leo, salas y efectos, todo con `P("palabra", n)`. |
| `plantillas/mundo.js` | El motor que dibuja cada fotograma (cámara, personajes, HUD, camino). |
| `mezcla.mjs` | Mezcla voz + música + efectos y normaliza a −14 LUFS → `assets/mezcla.wav`. |
| `musica.py` | Genera la música de fondo con MusicGen. |
| `assets/sfx/` | Efectos de sonido (Pixabay, licencia libre; ver `CREDITS.md`). |

## Paso a paso

```bash
cd nivel-0-a-100

# 1. Voz (gratis, voz masculina en español). Recorta las pausas a 0,22 s como mucho.
npx hyperframes tts guion.txt --voice em_alex --lang es --speed 0.86 -o voz-raw.wav
ffmpeg -y -i voz-raw.wav -af "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.25:stop_threshold=-45dB:stop_silence=0.22,apad=pad_dur=0.3" assets/voz.wav
#    (con ElevenLabs: genera assets/voz.wav con tu clave y sigue en el paso 2)

# 2. Tiempos de cada palabra y comparación con el guion (debe decir «diferencias=0»)
npx hyperframes transcribe assets/voz.wav --language es --model large-v3
python3 alinear.py

# 3. Música de fondo (unos minutos en CPU) y recorte suave del bucle
HF_HUB_DISABLE_XET=1 python3 musica.py 28   # sin XET usa la descarga normal de Hugging Face
ffmpeg -y -i assets/bgm/musica-raw.wav -af "afade=t=in:d=0.05,afade=t=out:st=27.2:d=0.8" -ar 48000 assets/bgm/musica.wav

# 4. Composición + efectos + mezcla
node generar.mjs          # escribe la composición y sfx.json
node mezcla.mjs           # escribe assets/mezcla.wav a −14 LUFS (limitador suave + loudnorm en dos pasadas)
node generar.mjs          # vuelve a generar ya apuntando a la mezcla

# 5. Comprobar y renderizar
npx hyperframes check
npx hyperframes render -o video-FINAL.mp4
node generar.mjs --sin-subs && npx hyperframes render -o video-SIN-SUBTITULOS.mp4
node generar.mjs          # deja el proyecto otra vez con subtítulos
```

Prueba rápida de un tramo: `node generar.mjs --hasta 8` y luego `npx hyperframes snapshot --at 1,4,7`.

## Si cambias el guion

1. Edita `guion.txt`, rehaz la voz (paso 1) y la transcripción (paso 2).
2. Si `generar.mjs` dice «No encuentro «palabra»», esa palabra ya no está en el guion: cámbiala en la sección «momentos clave» de `generar.mjs`.
3. Repite los pasos 4 y 5.

## Comprobaciones de la entrega

- `npx hyperframes check`: los únicos «text_occluded» son las cifras ocultas de los contadores que ruedan (quedan fuera de su ventana a propósito).
- `ffmpeg -i video-FINAL.mp4 -vf blackdetect=d=0.05:pix_th=0.04 -an -f null -` no debe encontrar nada.
- `ffmpeg -i video-FINAL.mp4 -af ebur128 -vn -f null -` → unos −14 LUFS integrados.
