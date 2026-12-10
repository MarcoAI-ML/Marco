"""Organiza todos los vídeos para subirlos a TikTok, en orden cronológico, con título y descripción,
y junta todos los guiones en GUIONES.md. Uso: python3 PARA-TIKTOK/organizar.py (desde la raíz del repo)."""
import os, re, importlib.util, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from titulos import texto
R = "/home/user/Marco"; O = f"{R}/PARA-TIKTOK"
def enlaza(src, dst):
    if os.path.exists(dst): os.remove(dst)
    os.link(src, dst)
def limpio(s): return re.sub(r"[^\w\- ]", "", s, flags=re.UNICODE).strip().replace(" ", "-")
items = []  # (carpeta, nombre, video, titulo, descripcion, guion_titulo, guion_texto)
# 1. Piloto
g = open(f"{R}/nivel-0-a-100/guion.txt", encoding="utf-8").read().strip()
items.append(("1-piloto-de-nivel-0-a-100", "De nivel 0 a nivel 100", f"{R}/nivel-0-a-100/video-FINAL.mp4",
  "De nivel 0 a nivel 100 ⚔️",
  "Nadie nace en el nivel cien: se sube una mazmorra cada día. 💬 Comenta en qué nivel estás tú y mándaselo a quien siga en el nivel cero.\n#motivacion #anime #animacion #superacion #parati",
  "Piloto · De nivel 0 a nivel 100", g))
# 2. La última croqueta
g = open(f"{R}/croqueta-var/guion.txt", encoding="utf-8").read().strip()
items.append(("2-la-ultima-croqueta", "La ultima croqueta", f"{R}/croqueta-var/video-FINAL.mp4",
  "La abuela pidió el VAR por la última croqueta 🎄",
  "¿Quién se llevó la última croqueta de Nochebuena? Revisamos la jugada en el VAR familiar. 💬 Comenta quién se come la última croqueta en tu casa.\n#navidad #humor #familia #var #parati",
  "La última croqueta (El VAR de casa)", g))
# 3. Sube de nivel
filas = {}
for l in open(f"{R}/sube-de-nivel/SERIE.md", encoding="utf-8"):
    m = re.match(r"^\| (\d+) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|", l)
    if m: filas[int(m.group(1))] = [c.replace("**", "").strip() for c in m.groups()[1:]]
for n in range(1, 51):
    tit, niv, hab, _ = filas[n]; ep = f"{R}/sube-de-nivel/ep{n:02d}"
    g = open(f"{ep}/guion.txt", encoding="utf-8").read().strip()
    com = next((l for l in g.splitlines() if l.startswith("Comenta")), "Comenta qué habilidad te ha gustado más.")
    hm = re.match(r"^([^:]+?):\s*(.+)$", hab)
    habtxt = f"Nueva habilidad: {hm.group(1)} ({hm.group(2)})." if hm and len(hm.group(1)) < 30 else hab.rstrip(".") + "."
    desc = f"Episodio {n} de Sube de nivel · Nivel {niv}. {habtxt} 💬 {com}\n#subedenivel #anime #animacion #superacion #parati"
    items.append(("3-sube-de-nivel", f"Sube de nivel {n:02d} - {tit}", f"{ep}/video-FINAL.mp4", f"Sube de nivel #{n} · {tit}", desc, f"Sube de nivel · Episodio {n}: {tit}", g))
# 4. Naturaleza en un minuto (pilotos con vídeo)
datos = []
for b in (1, 2, 3):
    spec = importlib.util.spec_from_file_location("d", f"{R}/naturaleza-1-minuto/guiones/datos_bloque{b}.py"); d = importlib.util.module_from_spec(spec); spec.loader.exec_module(d); datos += d.EPISODIOS
nat_videos = []
for e in datos:
    loc = open(f"{R}/naturaleza-1-minuto/locucion/{e['id']}.txt", encoding="utf-8").read().strip()
    carpeta = f"{R}/naturaleza-1-minuto/borradores/{e['id'].lower()}"
    v = next((f"{carpeta}/{f}" for f in ("video-TIKTOK.mp4", "video-BORRADOR.mp4") if os.path.exists(f"{carpeta}/{f}")), None)
    items.append(("4-naturaleza-en-un-minuto", f"{e['id']} - {e['titulo']}", v, e["titulo"], e["post"], f"Naturaleza en un minuto · {e['id']}: {e['titulo']}", loc))

# --- salida ---
for d in {i[0] for i in items}: shutil.rmtree(f"{O}/{d}", ignore_errors=True)
pub = ["# Publicar en TikTok · todo en orden cronológico", "",
       "Cada vídeo tiene al lado un `.txt` con su **título y hashtags**, listos para pegar en la descripción de TikTok.", "",
       "**Antes de publicar, en «Más opciones» activa «Contenido generado por IA»**: las voces son sintéticas y la animación está hecha por ordenador.", "",
       "| # | Vídeo | Título |", "|---|---|---|"]
detalle = []; k = 0; sin_video = []
for carpeta, nombre, v, tit, desc, *_ in items:
    if not v: sin_video.append(nombre); continue
    k += 1; os.makedirs(f"{O}/{carpeta}", exist_ok=True)
    base = re.sub(r"\s+", " ", re.sub(r"[^\w\s\-()·]", "", f"{k:02d} - {nombre}")).strip()
    enlaza(v, f"{O}/{carpeta}/{base}.mp4")
    tit, hs = texto(k); desc = f"{tit}\n{hs}"
    open(f"{O}/{carpeta}/{base}.txt", "w", encoding="utf-8").write(f"DESCRIPCIÓN PARA TIKTOK (copiar tal cual)\n\n{desc}\n")
    pub.append(f"| {k} | `{carpeta}/{base}.mp4` | {tit} |")
    detalle += [f"\n## {k}. {tit}\n", f"Archivo: `{carpeta}/{base}.mp4`\n", "```text", tit, "", desc, "```"]
pub += ["", "---", "# Títulos y descripciones"] + detalle
if sin_video: pub += ["", "---", "", f"**Episodios con guion pero sin vídeo todavía ({len(sin_video)}):** " + ", ".join(sin_video) + ". Sus guiones están en GUIONES.md."]
open(f"{O}/PUBLICAR.md", "w", encoding="utf-8").write("\n".join(pub) + "\n")
gu = ["# Todos los guiones, en orden cronológico", "", "1. Piloto · De nivel 0 a nivel 100", "2. La última croqueta (El VAR de casa)", "3. Sube de nivel, episodios 1–50", "4. Naturaleza en un minuto, temporada 1 (18 episodios; storyboards completos en `guiones-naturaleza/`)", "",
      "En «Sube de nivel», `NOMBRE:` indica qué personaje dice la frase; el resto es el narrador."]
for *_, gt, gtxt in items: gu += ["", "---", "", f"## {gt}", "", "```text", gtxt, "```"]
open(f"{O}/GUIONES.md", "w", encoding="utf-8").write("\n".join(gu) + "\n")
os.makedirs(f"{O}/guiones-naturaleza", exist_ok=True)
for f in ("INDICE.md", "bloque-1.md", "bloque-2.md", "bloque-3.md"): shutil.copy(f"{R}/naturaleza-1-minuto/guiones/{f}", f"{O}/guiones-naturaleza/{f}")
print(k, "vídeos ·", len(items), "guiones · sin vídeo:", len(sin_video))
