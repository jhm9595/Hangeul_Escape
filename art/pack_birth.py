"""What the birth of the marks needs beside the landscape: the knoll without the human, where the human
was, and the four awake faces as small pictures. Run after pack.py."""
import numpy as np, cv2, os
from PIL import Image
from pack import read, grey, save, chroma, O, B, SCALE
import re

src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scene.py'), encoding='utf8').read()
PLATE = tuple(map(int, re.search(r'PLATE = \((.*?)\)', src).group(1).split(',')))
x0, y0, x1, y1 = PLATE
a, b, sa, sb = read('P0_12'), read('P1_12'), read('P0_sky'), read('P1_sky')
save(np.concatenate([grey(b), grey(sb)], 0), 'plate', 90)
# the human: where the picture without them differs in colour as well as light
ca = sa / np.maximum(grey(sa), 1e-4)[..., None]
cb = sb / np.maximum(grey(sb), 1e-4)[..., None]
m = (np.abs(ca - cb).sum(-1) > 0.35).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
m = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)
# and the colour of the ground behind
g = np.clip(cb * 0.4, 0, 1)
pk = np.concatenate([g, m[..., None]], -1)
Image.fromarray((pk * 255 + .5).astype(np.uint8)).save(os.path.join(O, 'plate_c.webp'), quality=92, method=6, exact=True)
ys, xs = np.nonzero(m > .5)
print('human px', x0 + xs.min() / 2, y0 + ys.min() / 2, x0 + xs.max() / 2, y0 + ys.max() / 2, pk.shape)
# faces
RG = (640, 190)
F = {3: (1132, 322), 4: (1286, 500), 5: (772, 566), 6: (912, 404)}
lit, sk = grey(read('D_05')), grey(read('D_sky'))
for k, (fx, fy) in F.items():
    r = 104
    cxx, cyy = (fx - RG[0]) * 2, (fy - RG[1]) * 2
    R = 2 * r
    yy, xx = np.clip(np.arange(cyy - R, cyy + R), 0, lit.shape[0] - 1), np.clip(np.arange(cxx - R, cxx + R), 0, lit.shape[1] - 1)
    li, s = lit[np.ix_(yy, xx)], sk[np.ix_(yy, xx)]
    ch = cv2.resize(chroma[fy - r:fy + r, fx - r:fx + r].astype(np.float32), (2 * R, 2 * R)) / 0.4
    c = ch * (li[..., None] * np.array([3.4, 2.9, 2.3]) * 1.25 + s[..., None] * np.array([.5, .62, .8]) * .7)
    c = np.clip((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0, 1) ** (1 / 2.2)
    yg, xg = np.mgrid[-1:1:2j * R, -1:1:2j * R] if False else np.meshgrid(np.linspace(-1, 1, 2 * R), np.linspace(-1, 1, 2 * R), indexing='ij')
    al = np.clip((1 - np.hypot(xg, yg)) / 0.42, 0, 1); al = al * al * (3 - 2 * al)
    Image.fromarray((np.concatenate([c, al[..., None]], -1) * 255 + .5).astype(np.uint8)).resize((360, 360), Image.LANCZOS).save(os.path.join(O, 'f%d.webp' % k), quality=88, method=6)
