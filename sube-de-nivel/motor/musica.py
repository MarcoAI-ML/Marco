"""Música de fondo ORIGINAL sintetizada con código (sin muestras ni modelos): no tiene licencias de terceros ni Content ID,
así que se puede usar en vídeos monetizados de YouTube y TikTok.
Estilo: «lo-fi / videojuego» suave (pad, arpegio, bajo y batería ligera), en bucle.
Uso: python3 ../motor/musica.py <semilla> [bpm]  -> assets/bgm/musica.wav  (la semilla cambia tonalidad, progresión y melodía)
"""
import os, sys
import numpy as np, soundfile as sf

SR = 44100
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 1
rng = np.random.default_rng(seed)
bpm = float(sys.argv[2]) if len(sys.argv) > 2 else float(rng.choice([92, 96, 100, 104]))
beat = 60 / bpm; bar = 4 * beat; BARS = 16
N = int(BARS * bar * SR)
t_all = np.arange(N) / SR

root = 57 + int(rng.integers(-3, 4))           # La menor ± unos semitonos
PROGS = [[0, 8, 3, 10], [0, 5, 8, 7], [0, 10, 8, 7], [0, 8, 10, 7], [0, 3, 8, 10]]  # grados en semitonos (menor)
prog = PROGS[int(rng.integers(len(PROGS)))]
MINOR = [0, 3, 7]; MAJOR = [0, 4, 7]
def triad(deg):  # acorde diatónico de la escala menor natural
    return [deg + i for i in (MAJOR if deg in (3, 8, 10) else MINOR)]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
out = np.zeros(N, np.float32)

def env(n, a=0.005, d=0.25, s=0.0, r=0.05, dur=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-t / d))
    if dur is not None:
        e *= np.clip(1 - (t - dur) / r, 0, 1)
    return e

def add(sig, start):
    i = int(start * SR); j = min(N, i + len(sig))
    if i < N: out[i:j] += sig[: j - i]

def lowpass(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)): acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y

# pad: dos sierras desafinadas por acorde, filtradas
for b in range(BARS):
    chord = triad(prog[b % 4]); n = int(bar * SR); t = np.arange(n) / SR; sig = np.zeros(n)
    for m in chord:
        for det in (-0.08, 0.08):
            f = hz(root + m + det); sig += 2 * ((t * f) % 1) - 1
    e = np.minimum(1, t / 0.4) * np.minimum(1, (bar - t) / 0.3)
    add((sig * e * 0.035).astype(np.float32), b * bar)
out = lowpass(out, 1400).astype(np.float32)

# arpegio: triangulares cortas en semicorcheas, patrón fijo por semilla
pat = rng.permutation([0, 1, 2, 1, 2, 0, 2, 1])
for b in range(BARS):
    chord = triad(prog[b % 4]) + [triad(prog[b % 4])[0] + 12]
    for s in range(16 if b % 8 < 7 else 12):
        m = chord[pat[s % 8] % len(chord)] + 12 + (12 if s % 8 == 7 else 0)
        n = int(0.3 * SR); t = np.arange(n) / SR; f = hz(root + m)
        tri = 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
        add((tri * env(n, d=0.11) * (0.06 if s % 4 == 0 else 0.04)).astype(np.float32), b * bar + s * beat / 4)

# melodía sencilla cada 2 compases (notas de la escala pentatónica menor)
PENTA = [0, 3, 5, 7, 10, 12, 15]
for b in range(4, BARS, 2):
    for k in range(int(rng.integers(3, 6))):
        st = b * bar + rng.choice([0, 1, 1.5, 2, 2.5, 3, 3.5]) * beat
        m = root + 12 + PENTA[int(rng.integers(len(PENTA)))]; dur = beat * rng.choice([0.5, 1])
        n = int((dur + 0.2) * SR); t = np.arange(n) / SR; f = hz(m)
        sq = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t) * 0.5
        add((lowpass(sq, 2500) * env(n, a=0.01, d=0.3, s=0.3, r=0.1, dur=dur) * 0.035).astype(np.float32), st)

# bajo: seno en negras con la fundamental
for b in range(BARS):
    r = prog[b % 4]
    for q in range(4):
        n = int(beat * 0.9 * SR); t = np.arange(n) / SR; f = hz(root - 24 + r + (7 if q == 3 else 0))
        add((np.sin(2 * np.pi * f * t) * env(n, a=0.01, d=0.35, s=0.4, r=0.05, dur=beat * 0.8) * 0.16).astype(np.float32), b * bar + q * beat)

# batería suave: bombo en 1 y 3, caja en 2 y 4 (desde el compás 2), charles en corcheas
for b in range(BARS):
    for q in range(4):
        st = b * bar + q * beat
        if q in (0, 2):
            n = int(0.25 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 30)
            add((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * 0.22).astype(np.float32), st)
        if q in (1, 3) and b >= 2:
            n = int(0.18 * SR); t = np.arange(n) / SR
            add((lowpass(rng.standard_normal(n), 3000) * np.exp(-t * 22) * 0.07).astype(np.float32), st)
        for h in (0, 0.5):
            n = int(0.05 * SR); t = np.arange(n) / SR
            hat = rng.standard_normal(n); hat = hat - lowpass(hat, 6000)
            add((hat * np.exp(-t * 90) * 0.035).astype(np.float32), st + h * beat)

out = out / (np.abs(out).max() + 1e-9) * 0.85
fade = int(0.02 * SR); out[:fade] *= np.linspace(0, 1, fade); out[-fade:] *= np.linspace(1, 0, fade)
os.makedirs("assets/bgm", exist_ok=True)
sf.write("assets/bgm/musica.wav", np.stack([out, out], 1), SR)
print(f"ok musica {len(out) / SR:.1f} s · {bpm:.0f} bpm · semilla {seed}")
