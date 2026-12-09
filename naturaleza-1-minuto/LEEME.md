# Naturaleza en un minuto · Temporada 1

«Un comportamiento animal que parece imposible, explicado en un minuto».

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| `guiones/INDICE.md` | Índice de los 18 episodios en orden de publicación |
| `guiones/bloque-1.md` | A1, B1, C1, A2, B2, C2 |
| `guiones/bloque-2.md` | A3, B3, C3, A4, B4, C4 |
| `guiones/bloque-3.md` | A5, B5, C5, A6, B6, C6 |
| `locucion/` | Locución limpia de cada episodio (`A1.txt`…), una frase por línea, lista para ElevenLabs |
| `borradores/a1`, `b1`, `c1` | Borradores de vídeo de los tres pilotos |
| `motor/` | Herramientas para producir los borradores (voz provisional, música, mezcla, composición) |

## Qué se ha generado de verdad

- **Guiones completos de los 18 episodios.** Cada uno tiene locución, storyboard, prompts o búsquedas por plano, texto para publicar, fuentes y notas.
- **Tres borradores de vídeo (A1, B1, C1):** `video-BORRADOR.mp4` y `video-BORRADOR-SIN-SUBTITULOS.mp4`, en 1080 × 1920 y −14 LUFS.
  - **Voz PROVISIONAL.** Es Kokoro (`em_alex`), una voz local con licencia Apache 2.0, **no David Martin.** En esta sesión no había clave de ElevenLabs disponible. El vídeo lleva la marca «BORRADOR · VOZ PROVISIONAL».
  - **Imagen:** ilustraciones vectoriales dibujadas por código, con aspecto de lámina o diagrama, que no se pueden confundir con metraje real. Sirven para fijar el ritmo y el encuadre. No sustituyen al material final que piden los prompts o las búsquedas.
  - **Música:** original, sintetizada por código, sin muestras ni Content ID. **Efectos:** los de la biblioteca de la serie anterior (ver `sube-de-nivel/motor/sfx/CREDITS.md`).

## Cómo pasar un borrador a la versión final

1. Genera la locución en ElevenLabs con David Martin a 1,00×, pegando `locucion/<ID>.txt`.
2. Mide la duración. Si queda fuera de 62–65 s, ajusta el texto como indica la nota de cada episodio.
3. Para volver a montar el borrador con esa voz, haz lo siguiente en `borradores/<id>/`:
   - Sustituye `assets/voz.wav` por la voz nueva.
   - Rehaz `lineas.json`: el inicio y el fin de cada frase.
   - Transcribe con `plugin-cli.mjs transcribe assets/voz.wav --language es --model large-v3`.
   - Alinea con `python3 /home/user/Marco/sube-de-nivel/motor/alinear.py`.
   - Ejecuta `bash ../../motor/hacer.sh`.
4. Sustituye las ilustraciones por el material final cuando hayas comprobado su licencia.

## Verificación de fuentes

Los enlaces de partida no se pudieron abrir desde este entorno: la red bloqueaba esos dominios. El dato central de cada episodio se comprobó con buscador y con fuentes secundarias, que se citan en cada ficha. Lo que falta por confirmar en la fuente original aparece marcado como **PENDIENTE** o explicado en la «Nota para el editor».
