"""Compara la transcripción (transcript.json) con el guion (guion.txt) palabra a palabra."""
import json, re, sys, unicodedata, difflib
def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ]", "", w)
def guion_words(path="guion.txt"):
    return [w for w in open(path, encoding="utf-8").read().split() if norm(w)]
NUM = {"90":"noventa","0":"cero","1":"uno","2":"dos","3":"tres","4":"cuatro","5":"cinco","6":"seis","10":"diez","11":"once",
       "30":"treinta","50":"cincuenta","75":"setenta y cinco","100":"cien"}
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
                out.append({"text": p, "start": round(w["start"] + i*d_, 3), "end": round(w["start"] + (i+1)*d_, 3)})
        else:
            out.append(dict(w))
    return out
if __name__ == "__main__":
    g = guion_words(); t = trans_words()
    sm = difflib.SequenceMatcher(a=[norm(w) for w in g], b=[norm(w["text"]) for w in t], autojunk=False)
    bad = 0; pares = []
    for op, a1, a2, b1, b2 in sm.get_opcodes():
        if op == "equal":
            pares += list(zip(g[a1:a2], t[b1:b2])); continue
        # whisper a veces pega dos palabras («Yel», «izquierda.¿Veis»): si las letras coinciden, se reparte su tiempo
        if op == "replace" and "".join(norm(w) for w in g[a1:a2]) == "".join(norm(w["text"]) for w in t[b1:b2]):
            t0, t1 = t[b1]["start"], t[b2-1]["end"]; L = [len(norm(w)) for w in g[a1:a2]]; acc = 0
            for gw, l in zip(g[a1:a2], L):
                pares.append((gw, {"start": round(t0 + (t1-t0)*acc/sum(L), 3), "end": round(t0 + (t1-t0)*(acc+l)/sum(L), 3)})); acc += l
            print(f"unidas   guion: {' '.join(g[a1:a2])!r} = voz: {' '.join(w['text'] for w in t[b1:b2])!r} (tiempo repartido)")
            continue
        if True:
            bad += 1
            print(f"{op:8} guion: {' '.join(g[a1:a2])!r:40} voz: {' '.join(w['text'] for w in t[b1:b2])!r}  @ {t[b1]['start'] if b1 < len(t) else '-'}s")
    if bad == 0:  # misma secuencia: el texto del guion con los tiempos de la voz
        json.dump([{"text": gw, "start": tw["start"], "end": tw["end"]} for gw, tw in pares],
                  open("palabras.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        print("palabras.json escrito")
    print(f"guion={len(g)} palabras, transcripción={len(t)} palabras, diferencias={bad}")
