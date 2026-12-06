from PIL import Image, ImageDraw
import os

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TAPA = "M 50 178 L 78 84 Q 128 102 178 84 L 206 178 Z"

svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="38 72 180 118">'
    f'<path d="{TAPA}" fill="currentColor" stroke="currentColor" stroke-width="12" stroke-linejoin="round"/>'
    '</svg>'
)
open(os.path.join(raiz, "ui", "logo.svg"), "w", encoding="utf-8").write(svg)


def cuadratica(p0, p1, p2, n=30):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (k / n for k in range(n + 1))]


def dibujar(tam):
    s = 8
    T = tam * s
    f = T / 256
    im = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    blanco = (245, 245, 245, 255)
    g.rounded_rectangle([0, 0, T - 1, T - 1], radius=int(T * 0.22), fill=(12, 12, 12, 255))
    pts = [(50, 178)] + cuadratica((78, 84), (128, 102), (178, 84)) + [(206, 178)]
    pts = [(x * f, y * f) for x, y in pts]
    g.polygon(pts, fill=blanco)
    g.line(pts + [pts[0]], fill=blanco, width=int(12 * f), joint="curve")
    r = 6 * f
    for x, y in (pts[0], pts[1], pts[-2], pts[-1]):
        g.ellipse([x - r, y - r, x + r, y + r], fill=blanco)
    return im.resize((tam, tam), Image.LANCZOS)


grande = dibujar(256)
grande.save(os.path.join(raiz, "icono.png"))
grande.save(os.path.join(raiz, "icono.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("ok")
