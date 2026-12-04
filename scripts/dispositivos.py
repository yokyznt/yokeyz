import json
import re
import sys
import urllib.request
from pathlib import Path

raiz = Path(__file__).resolve().parent.parent
datos = raiz / "docs" / "research" / "ref-linux" / "data"
LUCES = {"LightOff": 0, "LightAlwaysOn": 1, "LightBreath": 2, "LightNeon": 3, "LightWave": 4, "LightRipple": 5, "LightRaindrop": 6, "LightSnake": 7, "LightPressAction": 8, "LightConverage": 9, "LightSineWave": 10, "LightKaleidoscope": 11, "LightLineWave": 12, "LightUserPicture": 13, "LightLaser": 14, "LightCircleWave": 15, "LightDazzing": 16, "LightRainDown": 17, "LightMeteor": 18, "LightPressActionOff": 19, "LightMusicFollow3": 20, "LightScreenColor": 21, "LightMusicFollow2": 22, "LightTrain": 23, "LightFireWorks": 24, "LightUserColor": 25}
SOPORTADOS = set(range(0, 20)) | {21, 22}
LADO = {"LightOff": 0, "LightAlwaysOn": 1, "LightBreath": 2, "LightNeon": 3, "LightWave": 4, "LightSnake": 5}


def bajar(url):
    pet = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(pet, timeout=120).read().decode("utf-8", "ignore")


def luces_oficiales():
    html = bajar("https://web.akkogear.com/")
    js = bajar("https://web.akkogear.com/" + re.search(r'src="\./(js/[^"]+\.js)"', html).group(1))
    pos = [m.start() for m in re.finditer(r"\{id:-?\d+,vid:\d+,pid:\d+", js)]
    por_id = {}
    for k, p in enumerate(pos):
        seg = js[p:pos[k + 1] if k + 1 < len(pos) else p + 4000][:4000]
        mi = re.match(r"\{id:(-?\d+)", seg)
        if not mi:
            continue
        i = int(mi.group(1))
        l = re.search(r"lightLayout:(\w+)", seg)
        s = re.search(r"sideLightLayout:(\w+)", seg)
        por_id.setdefault(i, (l.group(1) if l else None, s.group(1) if s else None))
    tipos = {}
    for v in {x for par in por_id.values() for x in par if x}:
        m = re.search(r"[,\s;{(]" + re.escape(v) + r"=\{[^{}]{0,40}types:\[", js)
        if m:
            tipos[v] = re.findall(r'type:"(\w+)"', js[m.end():js.find("]}", m.end())])
    return {i: (tipos.get(l), tipos.get(s)) for i, (l, s) in por_id.items()}


def main():
    dev = {d["id"]: d for d in json.load(open(datos / "devices.json", encoding="utf-8"))["devices"]}
    mat = json.load(open(datos / "device_matrices.json", encoding="utf-8"))
    try:
        oficiales = luces_oficiales()
    except Exception as e:
        print("sin efectos oficiales:", e, file=sys.stderr)
        oficiales = {}
    salida = {}
    for clave, m in mat["devices"].items():
        vid, pid, i = (int(x) for x in clave.split(":"))
        d = dev.get(i, {})
        if d.get("type", "keyboard") != "keyboard":
            continue
        l, s = oficiales.get(i, (None, None))
        efectos = sorted({LUCES[t] for t in (l or []) if LUCES.get(t) in SOPORTADOS} | {0})
        if not l:
            efectos = sorted(SOPORTADOS)
        lateral = sorted({LADO[t] for t in (s or []) if t in LADO} | {0}) if s else []
        salida[str(i)] = {
            "n": m.get("displayName") or d.get("displayName") or m["name"],
            "c": d.get("company") or "",
            "chip": m["name"].split("_")[0],
            "vid": vid,
            "pid": pid,
            "mag": bool(d.get("magnetism")),
            "capas": d.get("layer", 4),
            "lado": bool(s) or bool(d.get("hasSideLight")),
            "efectos": efectos,
            "lateral": lateral if lateral else ([0, 1, 2, 3, 4, 5] if d.get("hasSideLight") else []),
            "matriz": m["matrix"][:126],
            "sinTecla": m.get("nonAnalogPositions") or []
        }
    vids = sorted({e["vid"] for e in salida.values()})
    destino = raiz / "ui" / "data" / "dispositivos.json"
    destino.write_text(json.dumps({"vids": vids, "dispositivos": salida}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(salida), "teclados,", len(vids), "fabricantes USB,", round(destino.stat().st_size / 1024), "KB")


main()
