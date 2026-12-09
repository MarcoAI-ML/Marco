"""Mezcla: voz + música ambiental (muy baja) + efectos suaves -> assets/mezcla.wav a -14 LUFS.
Uso (desde la carpeta del episodio): python3 ../../motor/mezcla.py <semilla_musica>"""
import json, subprocess, sys, os
SFX = "/home/user/Marco/sube-de-nivel/motor/sfx"
MAPA = {"whoosh": ("whoosh.mp3", 0.35), "whoosh2": ("whoosh-short.mp3", 0.3), "ping": ("ping.mp3", 0.25), "pop": ("pop.mp3", 0.3)}
d = json.load(open("sfx.json")); dur = d["dur"]
os.makedirs("assets/bgm", exist_ok=True)
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "musica.py"), sys.argv[1] if len(sys.argv) > 1 else "1", str(dur + 1), "assets/bgm/musica.wav"], check=True)
ins = ["-i", "assets/voz.wav", "-i", "assets/bgm/musica.wav"]; f = ["[0:a]aresample=48000,apad[v]", "[1:a]aresample=48000,volume=0.22[m]"]; lab = ["[v]", "[m]"]
for k, (n, t) in enumerate(d["sfx"]):
    fn, vol = MAPA[n]; ins += ["-i", f"{SFX}/{fn}"]; i = k + 2
    f.append(f"[{i}:a]aresample=48000,volume={vol},adelay={int(max(0, t - 0.25) * 1000)}|{int(max(0, t - 0.25) * 1000)}[s{k}]"); lab.append(f"[s{k}]")
f.append(f"{''.join(lab)}amix=inputs={len(lab)}:normalize=0:duration=first,atrim=0:{dur},loudnorm=I=-14:TP=-1.5:LRA=11[o]")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *ins, "-filter_complex", ";".join(f), "-map", "[o]", "-ar", "48000", "-ac", "2", "assets/mezcla.wav"], check=True)
print("mezcla ok", dur)
