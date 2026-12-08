# Cómo rehacer «La última croqueta (VAR)»

Vídeo vertical 1080×1920 a 30 fps, 100 % animado con HyperFrames (HTML + GSAP), con voz en off de 45 s.
Todo se genera desde los tiempos de la voz: si cambias una frase o la voz, se rehace solo.

## Requisitos

- Node 22 o superior, Python 3 y ffmpeg.
- `npx hyperframes skills` (una vez) y `npx hyperframes doctor` para comprobar el entorno.
- Voz gratis: `pip install kokoro-onnx soundfile`.
- Música local: `pip install torch transformers soundfile numpy` (descarga `facebook/musicgen-small` de Hugging Face).

## Archivos

| Archivo | Qué es |
| --- | --- |
| `guion.txt` | El guion, una frase por línea (22 líneas, con el CTA al final). |
| `assets/voz.wav` | La voz en off (45,05 s). |
| `palabras.json` | Cada palabra del guion con su inicio y fin en la voz (lo escribe `alinear.py`). |
| `generar.mjs` | El generador: lee `palabras.json` y escribe `index.html`, `compositions/mesa.html`, `compositions/subs.html` y `sfx.json`. Aquí está la coreografía (cámara, personajes, tiza del VAR, marcador, efectos), todo con `P("palabra", n)`. |
| `plantillas/mesa.js` | El motor que dibuja cada fotograma (cámara, personajes que parpadean y reaccionan, accesorios, marcador, reflejo del horno). |
| `mezcla.mjs` | Mezcla voz + música + efectos y normaliza a −14 LUFS → `assets/mezcla.wav`. |
| `musica.py` | Genera la música navideña de fondo con MusicGen. |
| `assets/sfx/` | Efectos: los `.mp3` son de Pixabay (licencia libre, ver `CREDITS.md`); los `.wav` están sintetizados con ffmpeg (abajo). |

## Paso a paso

```bash
cd croqueta-var

# 1. Voz natural (velocidad 1.0) en tres partes, para controlar las pausas entre bloques.
#    tmp/p1.txt = líneas 1–9, tmp/p2.txt = 10–20, tmp/p3.txt = 21–22 del guion.
for p in p1 p2 p3; do
  npx hyperframes tts tmp/$p.txt --voice em_alex --lang es --speed 1.0 -o tmp/$p-raw.wav
  ffmpeg -y -i tmp/$p-raw.wav -af "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.3:stop_threshold=-45dB:stop_silence=0.28,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse" -ar 24000 -ac 1 tmp/$p.wav
done
# 0,2 s de silencio + parte 1 + 1,3 s + parte 2 + 0,9 s + parte 3 + 0,45 s
ffmpeg -y -f lavfi -t 0.2 -i anullsrc=r=24000:cl=mono -i tmp/p1.wav -f lavfi -t 1.3 -i anullsrc=r=24000:cl=mono \
  -i tmp/p2.wav -f lavfi -t 0.9 -i anullsrc=r=24000:cl=mono -i tmp/p3.wav -f lavfi -t 0.45 -i anullsrc=r=24000:cl=mono \
  -filter_complex "concat=n=7:v=0:a=1" assets/voz.wav
#    (con ElevenLabs: genera assets/voz.wav con tu clave como variable de entorno y sigue en el paso 2)

# 2. Tiempos de cada palabra y comparación con el guion (debe decir «diferencias=0»)
npx hyperframes transcribe assets/voz.wav --language es --model large-v3
python3 alinear.py

# 3. Música de fondo (unos minutos en CPU) y recorte suave del bucle
HF_HUB_DISABLE_XET=1 python3 musica.py 28
ffmpeg -y -i assets/bgm/musica-raw.wav -af "afade=t=in:d=0.05,afade=t=out:st=27.2:d=0.8" -ar 48000 assets/bgm/musica.wav

# 4. Composición + efectos + mezcla
node generar.mjs          # escribe la composición y sfx.json
node mezcla.mjs           # escribe assets/mezcla.wav a −14 LUFS
node generar.mjs          # vuelve a generar ya apuntando a la mezcla

# 5. Comprobar y renderizar
npx hyperframes check
npx hyperframes render -o video-FINAL.mp4
node generar.mjs --sin-subs && npx hyperframes render -o video-SIN-SUBTITULOS.mp4
node generar.mjs          # deja el proyecto otra vez con subtítulos
```

Prueba rápida de un tramo: `node generar.mjs --hasta 8` y luego `npx hyperframes snapshot --at 1,4,7`.

## Efectos sintetizados (silbato, grada, copas…)

No había silbato, público, choque de copas ni crujido libres a mano, así que se crearon con ffmpeg en `assets/sfx/`:

```bash
cd assets/sfx; F="ffmpeg -hide_banner -loglevel error -y"
W="0.6*sin(2*PI*2900*t+0.9*sin(2*PI*45*t))*(0.75+0.25*sin(2*PI*30*t))"
$F -f lavfi -i "aevalsrc='$W':s=48000:d=0.55" -af "afade=t=in:d=0.02,afade=t=out:st=0.45:d=0.1" silbato.wav
$F -f lavfi -i "aevalsrc='$W':s=48000:d=0.18" -af "afade=t=in:d=0.01,afade=t=out:st=0.14:d=0.04" pitido.wav
$F -i pitido.wav -i pitido.wav -i silbato.wav -filter_complex "[1]adelay=280:all=1[b];[2]adelay=560,apad[c];[0][b][c]amix=inputs=3:normalize=0,atrim=0:1.2" silbato_final.wav
$F -f lavfi -i "anoisesrc=c=pink:r=48000:d=2.2:a=0.5" -af "bandpass=f=1200:width_type=q:w=0.7,tremolo=f=7:d=0.4,afade=t=in:d=0.4,afade=t=out:st=1.4:d=0.8,volume=10dB" grada.wav
$F -f lavfi -i "aevalsrc='0.4*(sin(2*PI*2637*t)+0.6*sin(2*PI*3951*t)+0.35*sin(2*PI*5274*t))*exp(-7*t)':s=48000:d=0.9" c.wav
$F -i c.wav -i c.wav -filter_complex "[1]adelay=110:all=1,volume=0.6[b];[0][b]amix=inputs=2:normalize=0" brindis.wav; rm c.wav
$F -f lavfi -i "anoisesrc=c=white:r=48000:d=0.35:a=0.8" -af "bandpass=f=2500:width_type=q:w=0.8,tremolo=f=38:d=0.9,afade=t=in:d=0.005,afade=t=out:st=0.08:d=0.27" mordisco.wav
$F -f lavfi -i "anoisesrc=c=white:r=48000:d=0.9:a=0.4" -af "highpass=f=3000,lowpass=f=9000,afade=t=in:d=0.15,afade=t=out:st=0.5:d=0.4" shh.wav
$F -f lavfi -i "aevalsrc='0.5*sin(2*PI*1800*t)*exp(-60*t)+0.4*sin(2*PI*3400*t)*exp(-80*t)+if(gt(t,0.12),0.6*sin(2*PI*1500*(t-0.12))*exp(-50*(t-0.12)),0)':s=48000:d=0.4" candado.wav
```

Qué archivo suena para cada efecto (y a qué volumen) se decide en `MAPA`, al principio de `mezcla.mjs`.

## Si cambias el guion

1. Edita `guion.txt` (y `tmp/p1..p3.txt`), rehaz la voz (paso 1) y la transcripción (paso 2).
2. Si `generar.mjs` dice «No encuentro «palabra»», esa palabra ya no está en el guion: cámbiala en la sección de momentos clave de `generar.mjs`.
3. Si dice que los fotogramas clave de la cámara están desordenados, la voz cambió de ritmo: ajusta ese momento en `CAM_KEYS`.
4. Repite los pasos 4 y 5.

## Comprobaciones de la entrega

- `npx hyperframes check`: sin errores. Los avisos de «line_unread» y «text_occluded» son las cifras del contador que rueda (pasan rápido a propósito).
- `ffmpeg -i video-FINAL.mp4 -vf blackdetect=d=0.05:pix_th=0.04 -an -f null -` no debe encontrar nada.
- `ffmpeg -i video-FINAL.mp4 -af ebur128 -vn -f null -` → unos −14 LUFS integrados.
- La duración del vídeo es la de la voz (45,05 s).
