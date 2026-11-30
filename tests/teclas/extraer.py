import re, json, sys
s = open('docs/research/ref-linux/protocol/hid_protocol_core.js', encoding='utf8').read()
vistos = {}
for m in re.finditer(r'\{value:"((?:[^"\\]|\\.)*)",scanCode:[^,]*,hidCode:(\d+),keyCode:[^,]*,htmlCode:"?([^"}]*)', s):
    v, h, c = m.group(1), int(m.group(2)), m.group(3)
    if h > 255 and h not in vistos:
        vistos[h] = (json.loads('"' + v + '"'), c)
for h in sorted(vistos):
    print([h >> 24 & 255, h >> 16 & 255, h >> 8 & 255, h & 255], vistos[h])
k = json.load(open('docs/research/ref-linux/data/key_codes.json', encoding='utf8'))
print({a: (type(b).__name__, len(b) if hasattr(b, '__len__') else b) for a, b in k.items()})
