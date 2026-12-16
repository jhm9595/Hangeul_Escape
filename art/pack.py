"""Turns the bake into what the game loads (prototype/land/)."""
import os, glob, json, sys
import numpy as np
from PIL import Image
import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
B, O = os.path.join(HERE, 'out', 'bake'), os.path.join(HERE, '..', 'prototype', 'land')
os.makedirs(O, exist_ok=True)
SCALE = 0.4  # the linear value that is white


def read(n):
    im = cv2.imread(os.path.join(B, n + '.png'), cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535
    return im[..., [2, 1, 0] + ([3] if im.shape[2] == 4 else [])]


def grey(im):
    return im[..., :3] @ np.array([.2126, .7152, .0722], np.float32)


def save(g, name, q=86):
    v = np.clip(np.sqrt(np.clip(g, 0, None) / SCALE), 0, 1)
    v = v + (np.random.default_rng(1).random(v.shape) - .5) / 255
    Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(O, name + '.webp'), quality=q, method=6)


sky = read('L_sky')
L = np.maximum(grey(sky), 1e-4)
chroma = np.clip(sky[..., :3] / L[..., None] * 0.4, 0, 1)
chroma[sky[..., 3] < .5] = 0.4
Image.fromarray((chroma * 255 + .5).astype(np.uint8)).save(os.path.join(O, 'chroma.webp'), quality=88, method=6)
d = grey(read('depth'))
pk = np.zeros((*d.shape, 3), np.uint8)
pk[..., 0] = (np.clip(np.sqrt(d), 0, 1) * 255).astype(np.uint8); pk[..., 1] = (sky[..., 3] * 255).astype(np.uint8)
Image.fromarray(pk).save(os.path.join(O, 'depth.webp'), lossless=True, method=6)
peak = 0
for i in list(range(25)) + ['sky']:
    n = 'sky' if i == 'sky' else '%02d' % i
    g = grey(read('L_' + n)); peak = max(peak, float(np.percentile(g, 99.9)))
    save(g, 'a' + n, 80)
    save(np.concatenate([grey(read(s + '_' + n)) for s in 'ABCD'], 0), 's' + n, 70)
tot = sum(os.path.getsize(f) for f in glob.glob(os.path.join(O, '*')))
print('peak', peak, 'total MB', round(tot / 1e6, 1), len(os.listdir(O)))
