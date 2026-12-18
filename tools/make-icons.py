"""Builds liturgical-color icons: Benedict medal (from the supplied medal artwork) and the St. Anthony cross (from the repo icon.svg).
   python3 tools/make-icons.py <medal-artwork.png>"""
import sys, base64, io, os
from PIL import Image, ImageDraw
import numpy as np
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '..', 'icons'); os.makedirs(OUT, exist_ok=True)
# tile, ink, medal-disc gold, ring gold, parchment(cross)
LIT = {
 'green':  dict(tile='#183b36', ink='#14302b', disc='#d9b76c', ring='#c9a45c', cross='#f5eedf', dot='#d6b36e'),
 'violet': dict(tile='#40285f', ink='#2e1c47', disc='#d9b76c', ring='#c9a45c', cross='#f5eedf', dot='#d6b36e'),
 'rose':   dict(tile='#8a3f63', ink='#5f2644', disc='#e2c27a', ring='#d2ae66', cross='#f8eee4', dot='#e2c27a'),
 'red':    dict(tile='#7a1f24', ink='#52141a', disc='#d9b76c', ring='#c9a45c', cross='#f5eedf', dot='#d6b36e'),
 'white':  dict(tile='#efe6cf', ink='#5b4417', disc='#d9b76c', ring='#b8913f', cross='#5b4417', dot='#b8913f'),
 'black':  dict(tile='#1c1c1f', ink='#18181a', disc='#cfae66', ring='#b8913f', cross='#f0e8d6', dot='#cfae66'),
}
hx = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
g = Image.open(SRC).convert('L'); w, h = g.size; s = min(w, h); g = g.crop(((w-s)//2, (h-s)//2, (w-s)//2+s, (h-s)//2+s))
def disc(size, c):
    a = np.asarray(g.resize((size, size), Image.LANCZOS), dtype=np.float32)/255.0
    a = np.clip((a-0.12)/0.76, 0, 1)                                  # crisp the ink
    ink, paper = np.array(hx(c['ink']), np.float32), np.array(hx(c['disc']), np.float32)
    rgb = ink[None, None, :]*(1-a[..., None]) + paper[None, None, :]*a[..., None]
    yy, xx = np.mgrid[0:size, 0:size]; r = np.hypot(xx-(size-1)/2, yy-(size-1)/2)/(size/2)
    alpha = np.clip((0.985-r)*size/2, 0, 1)
    return Image.fromarray(np.dstack([rgb, alpha*255]).astype(np.uint8), 'RGBA')
def medal(size, c, maskable=False):
    S = size*4; img = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    if maskable: d.rectangle((0, 0, S, S), fill=hx(c['tile']))
    else: d.rounded_rectangle((0, 0, S-1, S-1), radius=int(S*.22), fill=hx(c['tile']))
    k = .64 if maskable else .80
    dm = int(S*k); d.ellipse(((S-dm*1.06)/2, (S-dm*1.06)/2, (S+dm*1.06)/2, (S+dm*1.06)/2), outline=hx(c['ring']), width=max(2, int(S*.012)))
    img.alpha_composite(disc(dm, c), ((S-dm)//2, (S-dm)//2))
    return img.resize((size, size), Image.LANCZOS)
for name, c in LIT.items():
    medal(512, c).save(f'{OUT}/medal-{name}-512.png', optimize=True)
    medal(192, c).save(f'{OUT}/medal-{name}-192.png', optimize=True)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="{c["tile"]}"/><circle cx="256" cy="256" r="184" fill="none" stroke="{c["ring"]}" stroke-width="12"/><path d="M232 112h48v112h112v48H280v128h-48V272H120v-48h112z" fill="{c["cross"]}"/><circle cx="256" cy="256" r="12" fill="{c["dot"]}"/></svg>'
    open(f'{OUT}/anthony-{name}.svg', 'w').write(svg)
# default app files (green)
medal(512, LIT['green']).save(f'{OUT}/../icon-512.png'); medal(192, LIT['green']).save(f'{OUT}/../icon-192.png')
medal(512, LIT['green'], True).save(f'{OUT}/../icon-maskable-512.png'); medal(180, LIT['green']).save(f'{OUT}/../apple-touch-icon.png'); medal(64, LIT['green']).save(f'{OUT}/../favicon-64.png')
# small grayscale medal for runtime recoloring inside index.html (works even if only index.html is uploaded)
m = g.resize((176, 176), Image.LANCZOS).quantize(24); b = io.BytesIO(); m.save(b, 'PNG', optimize=True)
open(os.path.join(os.path.dirname(__file__), 'src', 'medal-mask.b64'), 'w').write(base64.b64encode(b.getvalue()).decode())
print('mask bytes', len(b.getvalue()))
