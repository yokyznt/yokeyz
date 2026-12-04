import sys
from pathlib import Path
from PIL import Image, ImageDraw

raiz = Path(__file__).resolve().parent.parent
icono = Image.open(raiz / "icono.png").convert("RGBA")
ROJO = (215, 25, 33)


def lienzo(w, h, paso):
    im = Image.new("RGB", (w, h), (0, 0, 0))
    d = ImageDraw.Draw(im)
    for y in range(paso // 2, h, paso):
        for x in range(paso // 2, w, paso):
            d.ellipse((x - 0.8, y - 0.8, x + 0.8, y + 0.8), fill=(38, 38, 38))
    return im, d


def logo_blanco(lado):
    lg = icono.resize((lado, lado), Image.LANCZOS)
    alfa = lg.split()[3]
    gris = lg.convert("L")
    masc = Image.eval(gris, lambda v: 255 if v > 90 else 0)
    alfa = Image.composite(alfa, Image.new("L", alfa.size, 0), masc)
    blanco = Image.new("RGBA", lg.size, (255, 255, 255, 255))
    blanco.putalpha(alfa)
    return blanco


grande, d = lienzo(164, 314, 8)
lg = logo_blanco(96)
grande.paste(lg, (34, 92), lg)
d.ellipse((128, 92, 136, 100), fill=ROJO)
for k in range(9):
    x = 30 + k * 13
    d.ellipse((x - 2, 262, x + 2, 266), fill=(255, 255, 255) if k < 6 else (70, 70, 70))
grande.save(raiz / "instalador" / "asistente.bmp")

chico, d2 = lienzo(55, 55, 6)
lg2 = logo_blanco(40)
chico.paste(lg2, (7, 7), lg2)
d2.ellipse((44, 6, 49, 11), fill=ROJO)
chico.save(raiz / "instalador" / "asistente-chico.bmp")
print("ok", file=sys.stdout)
