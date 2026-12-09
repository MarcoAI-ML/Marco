"""Voz del episodio, frase a frase, con Kokoro (local, licencia Apache 2.0: se puede usar en vídeos monetizados).
Lee guion.txt (una frase por línea; «UME: texto» hace que esa frase la diga otra voz) y escribe:
  assets/voz.wav   la voz completa (24 kHz, mono)
  lineas.json      inicio y fin de cada frase dentro de voz.wav
Uso (desde la carpeta del episodio): python3 ../motor/voz.py
"""
import json, os, re, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

MODELOS = os.path.expanduser("~/.cache/hyperframes/tts")
NARRADOR = ("em_alex", 1.08)
VOCES = {  # personaje -> (voz, velocidad)
    "UME": ("ef_dora", 0.95), "NORA": ("ef_dora", 1.08), "MAMA": ("ef_dora", 1.0), "VEGA": ("ef_dora", 0.92), "EMMA": ("ef_dora", 1.02), "SARA": ("ef_dora", 1.12),
    "KAI": ("em_alex", 1.08), "BRUNO": ("em_alex", 0.92), "PAPA": ("em_alex", 0.95), "SISTEMA": ("em_alex", 1.08), "EXTRAÑO": ("em_santa", 0.92), "REN": ("em_santa", 1.0), "DANI": ("em_alex", 1.16), "MATEO": ("em_santa", 0.96), "PILAR": ("ef_dora", 0.86),
}
SR = 24000

def recorta(a, umbral=0.012, margen=0.03):
    """Quita el silencio del principio y del final (deja 30 ms)."""
    idx = np.where(np.abs(a) > umbral)[0]
    if len(idx) == 0: return a
    m = int(margen * SR)
    return a[max(0, idx[0] - m): min(len(a), idx[-1] + m)]

def pausa_antes(i, linea, quien, prev_quien):
    if i == 0: return 0.25
    if re.match(r"^(Misión|Mision|Lección|Prueba|Último|Ultimo|Jefe|Arco)\b", linea): return 0.38   # empieza un bloque
    if quien != prev_quien: return 0.32                                          # cambia quien habla
    return 0.14

k = Kokoro(f"{MODELOS}/models/kokoro-v1.0.onnx", f"{MODELOS}/voices/voices-v1.0.bin")
lineas = [l.strip() for l in open("guion.txt", encoding="utf-8") if l.strip()]
partes, info, t, prev = [], [], 0.0, None
for i, l in enumerate(lineas):
    m = re.match(r"^([A-ZÁÉÍÓÚÑ]+):\s*(.+)$", l)
    quien, texto = (m.group(1), m.group(2)) if m else ("NARRADOR", l)
    voz, vel = VOCES.get(quien, NARRADOR)
    a, sr = k.create(texto, voice=voz, speed=vel, lang="es")
    assert sr == SR
    a = recorta(np.asarray(a, dtype=np.float32))
    p = pausa_antes(i, texto, quien, prev)
    partes.append(np.zeros(int(p * SR), np.float32)); t += p
    info.append({"i": i + 1, "quien": quien, "texto": texto, "start": round(t, 3), "end": round(t + len(a) / SR, 3)})
    partes.append(a); t += len(a) / SR; prev = quien
    print(f"{i + 1:2d} {quien:8s} {len(a) / SR:5.2f}s  {texto}", flush=True)
partes.append(np.zeros(int(0.7 * SR), np.float32))
voz = np.concatenate(partes)
voz = voz / (np.abs(voz).max() + 1e-9) * 0.89
os.makedirs("assets", exist_ok=True)
sf.write("assets/voz.wav", voz, SR)
json.dump(info, open("lineas.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"ok {len(voz) / SR:.2f} s, {len(lineas)} frases")
