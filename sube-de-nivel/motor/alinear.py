"""Compara la transcripción (assets/transcript.json) con el guion (guion.txt) palabra a palabra y escribe palabras.json
(cada palabra del guion con su inicio y fin en la voz).
Si alguna palabra no coincide (whisper oye otra cosa), se informa y se le da el tiempo del hueco que deja, para no parar.
Uso (desde la carpeta del episodio): python3 ../motor/alinear.py
"""
import json, re, unicodedata, difflib

def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ]", "", w)

def guion_words(path="guion.txt"):
    out = []
    for l in open(path, encoding="utf-8"):
        l = re.sub(r"^[A-ZÁÉÍÓÚÑ]+:\s*", "", l.strip())  # «UME: texto» -> texto
        out += [w for w in l.split() if norm(w)]
    return out

NUM = {"0": "cero", "1": "uno", "2": "dos", "3": "tres", "4": "cuatro", "5": "cinco", "6": "seis", "7": "siete", "8": "ocho", "9": "nueve",
       "10": "diez", "11": "once", "12": "doce", "13": "trece", "14": "catorce", "15": "quince", "16": "dieciséis", "17": "diecisiete",
       "18": "dieciocho", "19": "diecinueve", "20": "veinte", "21": "veintiuno", "22": "veintidós", "23": "veintitrés", "24": "veinticuatro", "25": "veinticinco", "26": "veintiséis", "27": "veintisiete", "28": "veintiocho", "29": "veintinueve", "30": "treinta", "40": "cuarenta",
       "50": "cincuenta", "60": "sesenta", "70": "setenta", "75": "setenta y cinco", "80": "ochenta", "90": "noventa", "100": "cien",
       "1000": "mil"}

def trans_words(path="assets/transcript.json"):
    d = json.load(open(path, encoding="utf-8"))
    ws = d["words"] if isinstance(d, dict) else d
    out = []
    for w in ws:
        k = norm(w["text"])
        if not k: continue
        if k in NUM:  # whisper escribe los números en cifras: se pasan a palabras y se reparte su tiempo
            parts = NUM[k].split(); n = len(parts); d_ = (w["end"] - w["start"]) / n
            for i, p in enumerate(parts):
                out.append({"text": p, "start": round(w["start"] + i * d_, 3), "end": round(w["start"] + (i + 1) * d_, 3)})
        else:
            out.append(dict(w))
    return out

g = guion_words(); t = trans_words()
sm = difflib.SequenceMatcher(a=[norm(w) for w in g], b=[norm(w["text"]) for w in t], autojunk=False)
bad = 0; res = [None] * len(g)
for op, a1, a2, b1, b2 in sm.get_opcodes():
    if op == "equal":
        for i, j in zip(range(a1, a2), range(b1, b2)): res[i] = (t[j]["start"], t[j]["end"])
        continue
    if a2 == a1: # palabra de más en la voz: se ignora
        bad += 1; print(f"sobra    voz: {' '.join(w['text'] for w in t[b1:b2])!r}"); continue
    unidas = "".join(norm(w) for w in g[a1:a2]) == "".join(norm(w["text"]) for w in t[b1:b2])
    if not unidas:
        bad += 1
        print(f"{op:8} guion: {' '.join(g[a1:a2])!r:40} voz: {' '.join(w['text'] for w in t[b1:b2])!r}")
    if b2 > b1:  # se reparte el tiempo de lo que oyó whisper entre las palabras del guion, por letras
        t0, t1 = t[b1]["start"], t[b2 - 1]["end"]; L = [max(1, len(norm(w))) for w in g[a1:a2]]; acc = 0
        for i, l in zip(range(a1, a2), L):
            res[i] = (round(t0 + (t1 - t0) * acc / sum(L), 3), round(t0 + (t1 - t0) * (acc + l) / sum(L), 3)); acc += l
# palabras sin tiempo (whisper no las oyó): se reparten en el hueco entre sus vecinas
for i in range(len(g)):
    if res[i] is None:
        j = i
        while j < len(g) and res[j] is None: j += 1
        a = res[i - 1][1] if i > 0 else 0.0
        b = res[j][0] if j < len(g) else a + 0.4 * (j - i)
        for k in range(i, j): res[k] = (round(a + (b - a) * (k - i) / (j - i), 3), round(a + (b - a) * (k - i + 1) / (j - i), 3))
# cada frase se ajusta a su inicio y fin reales (lineas.json, exactos porque la voz se sintetiza frase a frase):
# whisper puede adelantarse o retrasarse medio segundo, y así los subtítulos y los efectos caen justo.
import os
if os.path.exists("lineas.json"):
    LIN = json.load(open("lineas.json", encoding="utf-8")); k = 0
    for ln in open("guion.txt", encoding="utf-8"):
        ln = re.sub(r"^[A-ZÁÉÍÓÚÑ]+:\s*", "", ln.strip()); n = len([w for w in ln.split() if norm(w)])
        if not n: continue
        li = LIN.pop(0); seg = res[k:k + n]; s0, s1 = seg[0][0], seg[-1][1]; d = max(0.01, s1 - s0)
        f = lambda x: round(li["start"] + (x - s0) / d * (li["end"] - li["start"]), 3)
        res[k:k + n] = [(f(a_), f(b_)) for a_, b_ in seg]; k += n
json.dump([{"text": w, "start": s, "end": e} for w, (s, e) in zip(g, res)], open("palabras.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"palabras.json escrito · guion={len(g)} palabras, transcripción={len(t)} palabras, diferencias={bad}")
