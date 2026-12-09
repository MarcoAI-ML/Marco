# Cómo rehacer (o crear) un episodio de «Sube de nivel»

Vídeos verticales de 1080×1920 a 30 fps, animados al 100 % con HyperFrames (HTML + GSAP) y con voz en off.
Es la estructura de «De nivel 0 a nivel 100», mejorada: el motor (`motor/`) es común a todos los episodios, y cada episodio solo tiene **dos archivos propios**:

| Archivo | Qué es |
| --- | --- |
| `epNN/guion.txt` | El guion, una frase por línea. `UME: texto` hace que esa frase la diga otro personaje. |
| `epNN/episodio.mjs` | La coreografía: salas, reparto y una lista de órdenes sincronizadas con las palabras de la voz. |

Todo lo demás (voz, tiempos, música, mezcla, composición y vídeos) se genera con un solo comando.

## Requisitos

- Node 22 o superior, Python 3, ffmpeg y la skill de HyperFrames (`node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs doctor`).
- `pip install kokoro-onnx soundfile numpy`. Los modelos Kokoro van en `~/.cache/hyperframes/tts/` (`models/kokoro-v1.0.onnx` y `voices/voices-v1.0.bin`).

## Hacer un episodio

```bash
mkdir epNN && cd epNN        # escribe aquí guion.txt y episodio.mjs
bash ../motor/hacer.sh       # voz → transcripción → alinear → música → composición → mezcla → check → render
```

Para repetir solo una parte: `bash ../motor/hacer.sh musica`, `mezcla` o `render` (cada paso sigue con los siguientes).
Prueba rápida sin renderizar: `node ../motor/generar.mjs` y luego `npx hyperframes snapshot --at 2,10,20`.

Salida: `video-FINAL.mp4` (con subtítulos), `video-SIN-SUBTITULOS.mp4` y un informe con la duración, los LUFS (≈ −14) y los tramos negros (0).

## El motor (`motor/`)

| Archivo | Qué hace |
| --- | --- |
| `voz.py` | Lee frase a frase con Kokoro: narrador `em_alex` a 1,08; Ume, Nora y mamá con `ef_dora`; el desconocido con `em_santa`. Recorta silencios y pone pausas cortas. Escribe `assets/voz.wav` y `lineas.json`. |
| `alinear.py` | Compara palabra a palabra la transcripción de whisper large-v3 con el guion y escribe `palabras.json` (con el informe de diferencias). |
| `musica.py` | Música original sintetizada con numpy (pad, arpegio, melodía, bajo y batería). La semilla es el número de episodio. Sin licencias ni Content ID. |
| `generar.mjs` | Lee el guion, los tiempos y `episodio.mjs`, y escribe `index.html`, `compositions/mundo.html`, `compositions/subs.html` y `sfx.json`. |
| `runtime.js` | Dibuja cada fotograma: cámara, personajes con poses y gestos, HUD de nivel y EXP, el camino que se dibuja, props y partículas. |
| `piezas.mjs` | Personajes (`TIPOS`), decorados (`SETS`) e iconos Phosphor (`iconos/`). |
| `mezcla.mjs` | Voz + música + efectos, normalizado a −14 LUFS en dos pasadas. |
| `sfx/` | Efectos de Pixabay (licencia libre, uso comercial) y efectos sintetizados con ffmpeg. |

## Formato de `episodio.mjs`

```js
export default (T) => ({
  num: 10, titulo: "…", nivel0: 10, exp0: 99, rango: "D",
  kw: { palabra: "#16a34a" },                  // palabras clave de los subtítulos (con su caja de color)
  salas: [{ id: "cuarto", set: "dormitorio", mision: "LECCIÓN 1", nombre: "…", color: "#22d3ee", titulo: "uno@L4+0.2" }, …],
  leo: { sala: "cuarto", x: 300, cara: 1 },
  reparto: [{ id: "ume", tipo: "ume", sala: "cuarto", x: 640, cara: -1, oculto: true }, …],
  guion: [ [momento, "orden", ...argumentos], … ],
});
```

**Momentos:** un número de segundos; `"palabra"` (su primera aparición); `"palabra#2"` (la segunda); `"palabra@L7"` (la primera desde la frase 7); `"L7"` (inicio de la frase 7) o `"L7e"` (su final). Todos admiten `+0.3` o `-0.2`.
Ojo con las palabras repetidas: «cien» de «cien veces» no es «Más cien de experiencia»; usa `cien@L20`.

**Órdenes:**
- **Cámara y viajes:** `cam [sala, accion|cerca|amplio|titulo, quién, duración]`, `viaje [sala, x]` (Leo cruza a la sala siguiente y el camino se dibuja), `final [duración]`.
- **Personajes:** `mover`, `mira`, `aparece`, `desaparece`, `cara [quién, boca, ceja, ojosCerrados]`, `pose [quién, nombre, mezcla]`, `salto`, `temblar` y `aura [quién, valor, color]`.
- **Bucles de gestos:** `saluda`, `risa`, `escribir`, `chutar`, `cargar` y `flexiones`.
- **Marcas y orbes:** `marca [quién, "!"|"?"|sudor|corazon|enfado|idea|fuego, hasta]` y `orbe [quién, tamaño, color]`.
- **Pantalla:** `panel {tipo: info|mision|fallo|exito|aviso|habilidad, titulo, texto, contador, ranuras, hasta}`, `bocadillo [quién, texto, hasta, lado]`, `exp [valor]`, `nivel [n]`, `rango [letra]` y `cta {texto, boton, ok, click}`.
- **Props y efectos:** `prop [id, {icono, sala, x, y, tam, color, texto, anim, hasta}]`, `quitar`, `sacudir`, `flash` y `sfx`.

**Poses:** neutral, brazosArriba, señalar, lanzar, mano, patada, pensar, guardia, brazosAtras, encogido, manosCabeza, sentado, suelo, prono y cama.

**Personajes:** leo, nora, ume, kai, mama, papa, bruno, hugo, copia, eco y extrano.

**Decorados:** dormitorio, cocina, salon, rellano, calle, parque, azotea, aula, gimnasio, campo y tatami.

## Reglas de la serie

Están en `SERIE.md`: continuidad (nivel, EXP y habilidades de cada episodio), reparto y plan del arco. Antes de escribir un episodio nuevo, mira la última fila de la tabla.

## Licencias (aptas para YouTube y TikTok monetizados)

- **Voz:** Kokoro v1.0 (Apache 2.0), generada en local.
- **Música:** compuesta y sintetizada por `motor/musica.py`, original.
- **Efectos:** Pixabay (licencia de contenido de Pixabay, uso comercial sin atribución) y efectos sintetizados.
- **Iconos:** Phosphor (MIT).
- **Fuente:** Inter (OFL).
- **Personajes, habilidades y decorados:** originales. Se inspiran en mecánicas genéricas de anime, pero no copian nombres ni diseños.

## Comprobaciones de la entrega

- `hacer.sh` imprime los avisos de `hyperframes check`. Los `text_box_overflow` o `text_occluded` del número de nivel que rueda en el HUD son intencionados.
- La duración del vídeo debe coincidir con la de la voz (±0,05 s), con unos −14 LUFS y 0 tramos negros.
