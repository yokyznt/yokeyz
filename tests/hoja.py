import sys
from PIL import Image
sal, *ent = sys.argv[1:]
ims = [Image.open(p).convert('RGB') for p in ent]
w, h = ims[0].size
esc = 0.62
cw, ch = int(w * esc), int(h * esc)
cols = 2
filas = (len(ims) + 1) // 2
hoja = Image.new('RGB', (cw * cols, ch * filas), (40, 40, 40))
for k, im in enumerate(ims):
    hoja.paste(im.resize((cw, ch), Image.LANCZOS), ((k % cols) * cw, (k // cols) * ch))
hoja.save(sal)
