"""Genera bloque-N.md e INDICE.md a partir de datos_bloqueN.py y de las locuciones en ../locucion/<ID>.txt.
Uso: python3 generar_md.py"""
import importlib.util, json, os, glob
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
MED = json.load(open(f"{RAIZ}/medidas.json")) if os.path.exists(f"{RAIZ}/medidas.json") else {}
indice = []
for path in sorted(glob.glob(f"{AQUI}/datos_bloque*.py")):
    spec = importlib.util.spec_from_file_location("d", path); d = importlib.util.module_from_spec(spec); spec.loader.exec_module(d)
    out = [f"# Bloque {d.BLOQUE} · episodios {d.EPISODIOS[0]['id']}–{d.EPISODIOS[-1]['id']}\n",
           "Orden de publicación. Tiempos del storyboard **estimados** para unos 63 s con David Martin a 1,00×: ajústalos cuando midas el audio real.",
           "Los prompts de imagen están en inglés porque los generadores rinden mejor así. «REAL» significa que hay que buscar metraje y **comprobar la licencia de cada archivo** antes de usarlo.\n"]
    for e in d.EPISODIOS:
        loc = open(f"{RAIZ}/locucion/{e['id']}.txt", encoding="utf-8").read().strip()
        n = len(loc.split())
        out += [f"\n---\n\n## {e['id']} · {e['titulo']}\n",
                f"**Serie:** {e['serie']}  ",
                f"**Gancho hablado:** «{e['gancho']}»  ",
                f"**Texto del primer fotograma:** {e['fotograma']}\n",
                f"### Locución (para ElevenLabs · David Martin — Confident and Balanced · 1,00×)\n",
                "```text", loc, "```",
                f"**Palabras:** {n} · **Duración estimada con David Martin:** {n/2.75+2.5:.0f}–{n/2.5+3:.0f} s"
                + (f" · **Borrador medido (voz provisional Kokoro):** {MED[e['id']]:.1f} s" if e['id'] in MED else "") + "\n",
                f"**Dirección de locución (no pegar en ElevenLabs):** {e['direccion']}\n",
                "### Storyboard\n",
                "| Tiempo | Frase de referencia | Plano y movimiento | Rótulo o efecto |", "|---|---|---|---|"]
        for t, f, p, r, m in e["planos"]:
            out.append(f"| {t} | {f} | {p} | {r} |")
        out.append("\n**Material por plano**\n")
        for i, (t, f, p, r, m) in enumerate(e["planos"], 1):
            out.append(f"{i}. ({t}) {m}")
        out += ["\n### Texto para publicar\n", e["post"], "\n### Fuentes\n"]
        for u, a in e["fuentes"]:
            out.append(f"- <{u}>: {a}")
        if e.get("nota"):
            out += ["\n### Nota para el editor\n", e["nota"]]
        indice.append((d.BLOQUE, e["id"], e["titulo"], n, e["fotograma"]))
    open(f"{AQUI}/bloque-{d.BLOQUE}.md", "w", encoding="utf-8").write("\n".join(out) + "\n")
ix = ["# Índice · Temporada 1", "", "Promesa del canal: «Un comportamiento animal que parece imposible, explicado en un minuto».", "",
      "Orden de publicación: A1, B1, C1, A2, B2, C2… hasta C6. Los tres primeros son los pilotos.", "",
      "| # | ID | Título | Palabras | Primer fotograma | Archivo |", "|---|---|---|---|---|---|"]
for k, (b, i, t, n, fo) in enumerate(indice, 1):
    ix.append(f"| {k} | {i} | {t} | {n} | {fo} | [bloque-{b}.md](bloque-{b}.md) |")
ix += ["", "Borradores de vídeo: ver `../borradores/` (A1, B1, C1)."]
open(f"{AQUI}/INDICE.md", "w", encoding="utf-8").write("\n".join(ix) + "\n")
print("ok", len(indice), "episodios")
