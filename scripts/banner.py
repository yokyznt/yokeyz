from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont

raiz = Path(__file__).resolve().parent.parent
tmp = raiz / "docs" / "_doto.ttf"
f = TTFont(raiz / "ui" / "fuentes" / "doto.woff2")
f.flavor = None
if "fvar" in f:
    f = instancer.instantiateVariableFont(f, {"wght": 800})
f.save(tmp)

W, H = 1600, 520
im = Image.new("RGB", (W, H), (0, 0, 0))
d = ImageDraw.Draw(im)
for y in range(10, H, 20):
    for x in range(10, W, 20):
        d.ellipse((x - 1.2, y - 1.2, x + 1.2, y + 1.2), fill=(34, 34, 34))
titulo = ImageFont.truetype(str(tmp), 190)
d.text((110, 110), "Yokeyz", font=titulo, fill=(255, 255, 255))
caja = d.textbbox((110, 110), "Yokeyz", font=titulo)
d.ellipse((caja[2] + 18, caja[1] + 6, caja[2] + 42, caja[1] + 30), fill=(215, 25, 33))
mono = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 26)
d.text((116, 360), "PERSONALIZA TU ATTACK SHARK R85HE", font=mono, fill=(170, 170, 170))
d.text((116, 400), "LUCES · ESCENAS · TECLAS · MACROS · RAPID TRIGGER", font=mono, fill=(90, 90, 90))
colores = [(255, 16, 32), (255, 122, 26), (255, 212, 0), (47, 224, 106), (0, 229, 255), (45, 125, 255), (155, 92, 255), (255, 61, 154)]
for k in range(32):
    x = 1080 + (k % 8) * 52
    y = 150 + (k // 8) * 52
    c = colores[(k + k // 8) % len(colores)] if (k * 7) % 5 else (40, 40, 40)
    d.ellipse((x, y, x + 30, y + 30), fill=c)
im.save(raiz / "docs" / "banner.png")
tmp.unlink()
print("ok")
