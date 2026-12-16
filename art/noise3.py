"""Vectorised value noise (2D with derivatives, 3D), for terrain and rock."""
import numpy as np


def _h(ix, iy, iz, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 2147483647 + seed * 144665) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff
    return ((n ^ (n >> 15)) & 0xffffff) / 0xffffff


def noised(x, y, seed=0):
    """2D value noise in -1..1 and its derivatives"""
    i, j = np.floor(x), np.floor(y)
    f, g = x - i, y - j
    u = f * f * f * (f * (f * 6 - 15) + 10); du = 30 * f * f * (f * (f - 2) + 1)
    v = g * g * g * (g * (g * 6 - 15) + 10); dv = 30 * g * g * (g * (g - 2) + 1)
    z = np.zeros_like(i)
    a, b, c, d = _h(i, j, z, seed), _h(i + 1, j, z, seed), _h(i, j + 1, z, seed), _h(i + 1, j + 1, z, seed)
    k1, k2, k4 = b - a, c - a, a - b - c + d
    return (a + k1 * u + k2 * v + k4 * u * v) * 2 - 1, 2 * du * (k1 + k4 * v), 2 * dv * (k2 + k4 * u)


def fbm2(x, y, oct=5, seed=0, gain=0.5, lac=2.02):
    s, a, t = 0, 0.5, 0
    for o in range(oct):
        n, _, _ = noised(x, y, seed + o)
        s = s + a * n
        a *= gain
        x, y = (0.8 * x - 0.6 * y) * lac + 3.1, (0.6 * x + 0.8 * y) * lac - 1.7
    return s


def eroded(x, y, oct=9, seed=0):
    """fbm damped by its own slope: valleys smooth, ridges sharp"""
    s, a, dx, dy = 0, 0.5, 0, 0
    for o in range(oct):
        n, nx, ny = noised(x, y, seed + o)
        dx, dy = dx + nx, dy + ny
        s = s + a * (1 - np.abs(n)) / (1 + 0.28 * (dx * dx + dy * dy))
        a *= 0.5
        x, y = (0.8 * x - 0.6 * y) * 2.03 + 1.3, (0.6 * x + 0.8 * y) * 2.03 + 4.1
    return s


def noise3(p, seed=0):
    i = np.floor(p)
    f = p - i
    u = f * f * (3 - 2 * f)
    x, y, z = i[:, 0], i[:, 1], i[:, 2]
    def c(a, b, d):
        return _h(x + a, y + b, z + d, seed)
    l = lambda a, b, t: a + (b - a) * t
    return l(l(l(c(0, 0, 0), c(1, 0, 0), u[:, 0]), l(c(0, 1, 0), c(1, 1, 0), u[:, 0]), u[:, 1]),
             l(l(c(0, 0, 1), c(1, 0, 1), u[:, 0]), l(c(0, 1, 1), c(1, 1, 1), u[:, 0]), u[:, 1]), u[:, 2]) * 2 - 1


def fbm3(p, oct=4, seed=0, ridged=False):
    s, a = 0, 0.5
    for o in range(oct):
        n = noise3(p, seed + o)
        s = s + a * ((1 - 2 * np.abs(n)) if ridged else n)
        a *= 0.5
        p = p * 2.03 + 5.2
    return s


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
