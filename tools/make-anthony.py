#!/usr/bin/env python3
"""Traces tools/anthony-source.png into recolourable SVGs: icons/anthony-<color>.svg
usage: python3 tools/make-anthony.py   (needs numpy, opencv-python, pillow)
The dark green of the artwork is replaced by each liturgical colour; the gold and parchment stay."""
import os, sys, numpy as np, cv2
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'icons')
im = Image.open(os.path.join(here, 'anthony-source.png')).convert('RGBA'); a = np.array(im).astype(np.float32); H, W = a.shape[:2]
rgb, alpha = a[..., :3], a[..., 3]
cx = cy = W / 2.0; R = W / 2.0 - 1
# the artwork's own outline (opaque disc), without the speckled corners
op = cv2.morphologyEx((alpha > 128).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
n, lab, stats, _ = cv2.connectedComponentsWithStats(op); big = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]); inside = (lab == big)
C = {'green': (19, 54, 29), 'cream': (253, 245, 222), 'gold': (210, 172, 76)}
d = {k: np.sqrt(((rgb - np.array(v, np.float32)) ** 2).sum(-1)) for k, v in C.items()}
cls = np.argmin(np.stack([d['green'], d['cream'], d['gold']]), 0)
# light highlights inside the gold strokes are warm (R far above B); parchment is not
warm = (rgb[..., 0] - rgb[..., 2] > 55) & (rgb[..., 1] > 110)
cls[warm & (cls == 1)] = 2
def layer(k):
    m = ((cls == k) & inside).astype(np.float32); m = cv2.GaussianBlur(m, (0, 0), 1.6); return (m > 0.5).astype(np.uint8)
def smooth(pts):  # closed Catmull-Rom -> cubic bezier
    n = len(pts); p = lambda i: pts[i % n]; s = 'M%.1f %.1f' % tuple(p(0))
    for i in range(n):
        p0, p1, p2, p3 = p(i - 1), p(i), p(i + 1), p(i + 2)
        c1 = p1 + (p2 - p0) / 6.0; c2 = p2 - (p3 - p1) / 6.0
        s += 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (c1[0], c1[1], c2[0], c2[1], p2[0], p2[1])
    return s + 'Z'
def path(mask, eps=1.1, minarea=40):
    cs, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); d = []
    for c in cs:
        if cv2.contourArea(c) < minarea: continue
        ap = cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(np.float32)
        if len(ap) >= 3: d.append(smooth(ap))
    return ''.join(d)
cream, gold = path(layer(1)), path(layer(2))
disc = path(inside.astype(np.uint8), eps=1.5, minarea=1000)
INK = {'green': '#13361d', 'violet': '#40285f', 'rose': '#8a3f63', 'red': '#7a1f24', 'white': '#5b4417', 'black': '#1c1c1f'}
for name, ink in INK.items():
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="512" height="512" role="img" aria-label="St. Anthony of Padua with the Christ Child">'
           '<title>St. Anthony of Padua</title><path fill="%s" d="%s"/><path fill="#fdf5de" fill-rule="evenodd" d="%s"/><path fill="#d2ac4c" fill-rule="evenodd" d="%s"/></svg>') % (W, H, ink, disc, cream, gold)
    open(os.path.join(out, 'anthony-%s.svg' % name), 'w').write(svg)
print('wrote', len(INK), 'icons;', len(svg) // 1024, 'KB each')
