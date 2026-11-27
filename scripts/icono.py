from PIL import Image, ImageDraw
import sys, os

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALETA = "M 24 78 C 30 50 46 28 72 20 C 62 36 62 60 82 78 Z"
LINEA = "M 18 82 L 90 82"

svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 14 88 76"><path d="{ALETA}" fill="currentColor"/><rect x="18" y="83" width="72" height="5" rx="2.5" fill="currentColor"/></svg>'
open(os.path.join(raiz, "ui", "logo.svg"), "w", encoding="utf-8").write(svg)

def cubica(p0, p1, p2, p3, n=40):
    r = []
    for k in range(n + 1):
        t = k / n
        a = (1 - t) ** 3; b = 3 * (1 - t) ** 2 * t; c = 3 * (1 - t) * t * t; d = t ** 3
        r.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return r

def dibujar(tam):
    s = 8
    T = tam * s
    im = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    g.rounded_rectangle([0, 0, T - 1, T - 1], radius=int(T * 0.22), fill=(12, 12, 12, 255))
    f = T / 108
    dx, dy = 0, 2 * f
    pts = cubica((24, 78), (30, 50), (46, 28), (72, 20)) + cubica((72, 20), (62, 36), (62, 60), (82, 78))
    g.polygon([(x * f + dx, y * f + dy) for x, y in pts], fill=(245, 245, 245, 255))
    g.rounded_rectangle([18 * f + dx, 83 * f + dy, 90 * f + dx, 88 * f + dy], radius=int(2.5 * f), fill=(245, 245, 245, 255))
    return im.resize((tam, tam), Image.LANCZOS)

grande = dibujar(256)
grande.save(os.path.join(raiz, "icono.png"))
grande.save(os.path.join(raiz, "icono.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("ok")
