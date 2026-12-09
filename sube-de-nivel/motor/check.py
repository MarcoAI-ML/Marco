"""Resume check.json (npx hyperframes check --json): errores y avisos por tipo."""
import json, collections, sys
t = open(sys.argv[1] if len(sys.argv) > 1 else "check.json").read()
d, _ = json.JSONDecoder(strict=False).raw_decode(t[t.index("{"):])
def walk(o):
    if isinstance(o, dict):
        if "severity" in o: yield o
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)
xs = list(walk(d)); c = collections.Counter((x["severity"], x.get("code")) for x in xs)
print("check:", dict(c))
for x in xs:
    if x["severity"] == "error": print("  ERROR", x.get("code"), str(x.get("message"))[:160])
