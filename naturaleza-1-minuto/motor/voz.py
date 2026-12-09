"""Voz PROVISIONAL de borrador con Kokoro (local, Apache 2.0), un solo narrador.
La voz definitiva es David Martin (ElevenLabs): este audio solo sirve para medir y montar borradores.
Uso: python3 voz.py <locucion.txt> <carpeta_salida> [velocidad]
Escribe <salida>/assets/voz.wav, <salida>/lineas.json y <salida>/guion.txt (copia, para alinear).
Una línea que termina en «?» o que es una pausa para pensar («Tienes un segundo.») recibe más silencio detrás."""
import json, os, re, sys, shutil
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
M = os.path.expanduser("~/.cache/hyperframes/tts")
SR = 24000
src, out = sys.argv[1], sys.argv[2]; vel = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
k = Kokoro(f"{M}/models/kokoro-v1.0.onnx", f"{M}/voices/voices-v1.0.bin")
def recorta(a, u=0.012, mg=0.03):
    i = np.where(np.abs(a) > u)[0]
    return a if len(i) == 0 else a[max(0, i[0] - int(mg*SR)): i[-1] + int(mg*SR)]
lineas = [l.strip() for l in open(src, encoding="utf-8") if l.strip()]
partes, info, t = [], [], 0.0
for i, l in enumerate(lineas):
    pausa = 0.3 if i == 0 else 0.22
    if i > 0 and (lineas[i-1].endswith("?") or re.search(r"segundo\.$", lineas[i-1])): pausa = 0.6
    a, sr = k.create(l, voice="em_alex", speed=vel, lang="es"); a = recorta(a)
    partes += [np.zeros(int(pausa*SR), np.float32), a.astype(np.float32)]
    t += pausa; info.append({"i": i, "texto": l, "inicio": round(t, 3), "fin": round(t + len(a)/SR, 3)}); t += len(a)/SR
partes.append(np.zeros(int(0.9*SR), np.float32))
os.makedirs(f"{out}/assets", exist_ok=True)
sf.write(f"{out}/assets/voz.wav", np.concatenate(partes), SR)
json.dump(info, open(f"{out}/lineas.json", "w"), ensure_ascii=False, indent=1)
shutil.copy(src, f"{out}/guion.txt")
print(f"{os.path.basename(src)}: {t+0.9:.2f}s, {sum(len(l.split()) for l in lineas)} palabras")
