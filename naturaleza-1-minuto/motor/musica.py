"""Música ambiental ORIGINAL sintetizada con código (sin muestras ni modelos): libre de licencias de terceros y de Content ID.
Estilo documental: pads lentos, notas sueltas de tipo celesta y un bajo suave. Sin batería.
Uso: python3 musica.py <semilla> <segundos> <salida.wav>"""
import sys, numpy as np, soundfile as sf
SR = 44100
seed, dur, out = int(sys.argv[1]), float(sys.argv[2]), sys.argv[3]
rng = np.random.default_rng(seed)
N = int(dur * SR); t = np.arange(N) / SR; mix = np.zeros((N, 2), np.float32)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
root = 50 + int(rng.integers(0, 6))
PROGS = [[0, 5, 8, 3], [0, 8, 5, 10], [0, 3, 8, 7], [0, 10, 8, 5]]
prog = PROGS[int(rng.integers(len(PROGS)))]
acorde = lambda g: [g, g + (4 if g in (3, 8, 10) else 3), g + 7, g + 14]
seg = 8.0  # segundos por acorde
def env_pad(n, ataque=2.5, cola=2.5):
    e = np.ones(n); a = int(ataque * SR); c = int(cola * SR)
    e[:a] = np.linspace(0, 1, a) ** 2; e[-c:] *= np.linspace(1, 0, c) ** 2; return e
k = 0; t0 = 0.0
while t0 < dur:
    g = prog[k % len(prog)]; n = int(min(seg + 2.5, dur - t0) * SR); i0 = int(t0 * SR)
    if n <= SR: break
    tt = np.arange(n) / SR; e = env_pad(n, min(2.5, n / SR / 2.2), min(2.5, n / SR / 2.2))
    for j, m in enumerate(acorde(g)):
        f = hz(root + 12 + m)
        for det, pan in ((-0.25, 0.3), (0.25, 0.7)):
            s = np.sin(2 * np.pi * f * (1 + det / 100) * tt + rng.uniform(0, 6)) * 0.5 + np.sin(4 * np.pi * f * tt) * 0.08
            s *= e * 0.035 * (1 + 0.15 * np.sin(2 * np.pi * 0.12 * tt + j))
            mix[i0:i0 + n, 0] += s * (1 - pan); mix[i0:i0 + n, 1] += s * pan
    b = np.sin(2 * np.pi * hz(root - 12 + g) * tt) * e * 0.05; mix[i0:i0 + n] += b[:, None]
    # notas sueltas tipo celesta
    for q in range(int(rng.integers(2, 5))):
        tn = rng.uniform(0.5, seg - 1); m = acorde(g)[int(rng.integers(4))] + 24
        ln = int(2.5 * SR); s0 = i0 + int(tn * SR)
        if s0 + ln >= N: continue
        tq = np.arange(ln) / SR
        s = (np.sin(2 * np.pi * hz(root + m) * tq) + 0.3 * np.sin(2 * np.pi * 2 * hz(root + m) * tq)) * np.exp(-tq * 2.2) * 0.04
        p = rng.uniform(0.2, 0.8); mix[s0:s0 + ln, 0] += s * (1 - p); mix[s0:s0 + ln, 1] += s * p
    t0 += seg; k += 1
# reverberación sencilla (retardos múltiples) y entrada/salida suaves
rev = mix.copy()
for d, gn in ((0.083, .35), (0.127, .3), (0.191, .25), (0.263, .2), (0.37, .15)):
    sh = int(d * SR); rev[sh:] += mix[:-sh] * gn
f = np.ones(N); f[:SR] = np.linspace(0, 1, SR); f[-2 * SR:] = np.linspace(1, 0, 2 * SR)
rev *= f[:, None]; rev /= max(1e-6, np.abs(rev).max()) / 0.5
sf.write(out, rev, SR); print("música", out, f"{dur:.1f}s")
