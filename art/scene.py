"""The first chapter's landscape: a mountain that has four faces in it, which are only rock until they wake.
blender -b -P scene.py -- preview [state] | bake
Everything is measured in metres; the camera stands at the origin looking along +Y."""
import bpy, bmesh, sys, os, math, json
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import head as HD
from noise3 import noised, fbm2, eroded, fbm3, noise3, sm

OUT = os.path.join(HERE, 'out')
W, H, HZ = 2048, 1200, 760            # picture, and the row of the horizon
FPX = 2200.0                          # focal length in px
CAM = np.array([0.0, 0.0, 7.0])
rng = np.random.default_rng(5)

# Each face: the pixel it sits at, its height in px, how it is turned (degrees, as seen: yaw to the
# viewer's right, pitch up, roll clockwise), how deep it is sunk (head units), and its own build.
FACES = [
    dict(key='o', px=(1132, 322), size=130, yaw=40, pitch=14, roll=-6, sink=0.02, jaw=9, purse=0.9, mw=0.0, mp=0.045, seed=3, brow=1.25, long=1.0, wide=1.0),
    dict(key='a', px=(1286, 500), size=138, yaw=30, pitch=6, roll=-9, sink=-0.12, jaw=31, purse=0.0, mw=0.35, mp=0.02, seed=11, brow=1.0, long=1.08, wide=0.94),
    dict(key='u', px=(772, 566), size=128, yaw=26, pitch=6, roll=-40, sink=0.0, jaw=3, purse=1.0, mw=0.0, mp=0.020, seed=17, brow=1.1, long=0.96, wide=1.06),
    dict(key='eo', px=(912, 404), size=132, yaw=-38, pitch=-10, roll=8, sink=0.02, jaw=17, purse=0.28, mw=0.0, mp=0.020, seed=23, brow=1.35, long=1.04, wide=1.0),
]


def ray(px, py):
    d = np.array([(px - W / 2) / FPX, 1.0, (HZ - py) / FPX])
    return d / np.linalg.norm(d)


# ------------------------------------------------------------------ terrain
def _h01(i):
    return (np.sin(i * 12.9898 + 4.1) * 43758.5453) % 1.0


def height(x, y):
    wx = x + 60 * fbm2(x / 420, y / 420, 4, 50); wy = y + 60 * fbm2(x / 420 + 9, y / 420, 4, 60)
    # the massif: one great block with two shoulders
    def hump(cx, cy, rx, ry, p=2.0):
        return np.exp(-(np.abs((wx - cx) / rx) ** p + np.abs((wy - cy) / ry) ** p))
    m = 1.0 * hump(40, 1330, 250, 300, 2.6) + 0.62 * hump(-260, 1300, 190, 260, 2.4) + 0.52 * hump(330, 1270, 170, 240, 2.4) + 0.22 * hump(0, 1200, 560, 330, 2.6)
    er = eroded(wx / 330 + 3.3, wy / 330, 9, 4)
    big = m * (140 + 290 * er)
    # gullies and ribs running down
    rib = 1 - np.abs(fbm2(wx / 74 + 0.5 * fbm2(x / 160, y / 160, 3, 33), wy / 300, 4, 30)) * 2.4
    big += m * 24 * rib * sm(20, 120, big)
    # beds of rock, tilted, standing up unevenly
    tilt = 0.10 * x + 0.05 * y + 26 * fbm2(x / 520, y / 520, 3, 72)
    step = 58.0
    q = (big + tilt) / step
    fl = np.floor(q); fr = q - fl
    lo = 0.22 + 0.22 * _h01(fl)
    ter = (fl + sm(lo, lo + 0.42, fr)) * step - tilt
    k = sm(30, 130, big) * (0.42 + 0.6 * fbm2(x / 150, y / 220, 3, 71))
    big = big + (ter - big) * np.clip(k, 0, 0.8)
    big += m * (8 * fbm2(x / 30, y / 30, 5, 80) + 5 * (1 - 2 * np.abs(fbm2(x / 15, y / 40, 4, 83))) + 2.2 * fbm2(x / 6, y / 6, 3, 81))
    # hills in front and to the sides, mountains far behind
    foot = 26 * np.maximum(0, eroded(x / 260 + 8, y / 260, 6, 20) - 0.42) * sm(430, 760, y) * (0.5 + 1.1 * sm(120, 620, np.abs(x)))
    back = sm(1700, 2600, y) * (90 + 330 * eroded(x / 900 + 2, y / 900 + 7, 8, 30)) * (0.5 + 0.6 * sm(0, 1300, np.abs(x + 150)))
    plain = 1.3 * fbm2(x / 70, y / 70, 4, 90) * sm(60, 200, y)
    # the knoll the human stands on
    knoll = 6.15 * np.exp(-((x / 26) ** 2 + ((y - 96) / 22) ** 2))
    return big + foot + back + plain + knoll


def grid_mesh(name, xs, ys):
    X, Y = np.meshgrid(xs, ys)
    Z = height(X, Y)
    n, mx = len(ys), len(xs)
    v = np.stack([X, Y, Z], -1).reshape(-1, 3)
    idx = np.arange(n * mx).reshape(n, mx)
    f = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
    me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f)) * 4)
    me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    me.update(); me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o, v, f


# ------------------------------------------------------------------ materials
def nodes(mat):
    mat.use_nodes = True
    t = mat.node_tree
    t.nodes.clear()
    return t, t.nodes, t.links


def rock_material():
    m = bpy.data.materials.new('rock')
    t, N, L = nodes(m)
    out = N.new('ShaderNodeOutputMaterial'); bsdf = N.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.92; bsdf.inputs['Specular IOR Level'].default_value = 0.15
    L.new(bsdf.outputs[0], out.inputs[0])
    geo = N.new('ShaderNodeNewGeometry')
    def noise(scale, detail=8, rough=0.6, dist=0.0, sx=1, sy=1, sz=1):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale * sx, scale * sy, scale * sz)
        L.new(geo.outputs['Position'], mp.inputs[0])
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        L.new(mp.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    def ramp(fac, stops):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        e[0].position, e[0].color = stops[0][0], (*stops[0][1], 1); e[1].position, e[1].color = stops[-1][0], (*stops[-1][1], 1)
        for p, c in stops[1:-1]:
            q = e.new(p); q.color = (*c, 1)
        L.new(fac, r.inputs[0]); return r.outputs[0]
    def mixc(a, b, fac, mode='MIX'):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode
        if isinstance(fac, float): x.inputs[0].default_value = fac
        else: L.new(fac, x.inputs[0])
        L.new(a, x.inputs[6]); L.new(b, x.inputs[7]); return x.outputs[2]
    def math_(op, a, b=None):
        x = N.new('ShaderNodeMath'); x.operation = op
        for i, q in enumerate((a, b)):
            if q is None: continue
            if isinstance(q, (int, float)): x.inputs[i].default_value = q
            else: L.new(q, x.inputs[i])
        return x.outputs[0]
    base = ramp(noise(0.012, 9, 0.62, 0.4), [(0.30, (0.095, 0.080, 0.070)), (0.46, (0.20, 0.165, 0.135)), (0.58, (0.29, 0.235, 0.185)), (0.72, (0.40, 0.335, 0.265))])
    strata = ramp(noise(0.05, 6, 0.65, 1.2, 0.10, 0.10, 1.6), [(0.36, (0.42, 0.37, 0.33)), (0.5, (0.9, 0.86, 0.8)), (0.64, (0.62, 0.55, 0.48))])
    streak = ramp(noise(0.16, 5, 0.6, 0.3, 1.0, 1.0, 0.10), [(0.40, (0.45, 0.44, 0.45)), (0.56, (1, 1, 1))])
    c = mixc(base, strata, 0.75, 'MULTIPLY'); c = mixc(c, streak, 0.7, 'MULTIPLY')
    fine = ramp(noise(0.9, 8, 0.7), [(0.3, (0.6, 0.6, 0.6)), (0.7, (1.25, 1.22, 1.2))])
    c = mixc(c, fine, 0.7, 'MULTIPLY')
    # scrub and grass where it is flat enough, and low
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sep.inputs[0])
    pos = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], pos.inputs[0])
    flat = math_('SUBTRACT', sep.outputs[2], math_('MULTIPLY', noise(0.04, 7, 0.65), 0.55))
    lowness = math_('MULTIPLY', pos.outputs[2], -0.0011)
    g = math_('ADD', flat, lowness)
    gf = N.new('ShaderNodeMapRange'); gf.inputs[1].default_value = 0.36; gf.inputs[2].default_value = 0.56; L.new(g, gf.inputs[0])
    grass = ramp(noise(0.03, 8, 0.65), [(0.3, (0.075, 0.072, 0.028)), (0.5, (0.135, 0.120, 0.048)), (0.72, (0.215, 0.175, 0.080))])
    tuft = ramp(noise(1.6, 6, 0.7), [(0.3, (0.5, 0.5, 0.5)), (0.7, (1.3, 1.3, 1.25))])
    grass = mixc(grass, tuft, 0.8, 'MULTIPLY')
    c = mixc(c, grass, gf.outputs[0])
    cav = N.new('ShaderNodeAttribute'); cav.attribute_name = 'cav'
    black = N.new('ShaderNodeRGB'); black.outputs[0].default_value = (0.004, 0.003, 0.003, 1)
    c = mixc(c, black.outputs[0], cav.outputs['Fac'])
    L.new(c, bsdf.inputs['Base Color'])
    h1 = noise(0.22, 9, 0.66); h2 = noise(1.5, 6, 0.65)
    hh = math_('ADD', math_('MULTIPLY', h1, 1.0), math_('MULTIPLY', h2, 0.22))
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.75; b.inputs['Distance'].default_value = 2.6
    L.new(hh, b.inputs['Height']); L.new(b.outputs[0], bsdf.inputs['Normal'])
    return m


def plain_material(name, col, rough=0.9):
    m = bpy.data.materials.new(name)
    t, N, L = nodes(m)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = 0.1
    L.new(b.outputs[0], out.inputs[0])
    r = N.new('ShaderNodeObjectInfo'); rp = N.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (*[c * 0.55 for c in col], 1); rp.color_ramp.elements[1].color = (*[c * 1.35 for c in col], 1)
    L.new(r.outputs['Random'], rp.inputs[0]); L.new(rp.outputs[0], b.inputs['Base Color'])
    return m


# ------------------------------------------------------------------ trees, boulders, grass
def tree_mesh(seed):
    r = np.random.default_rng(seed)
    V, F = [], []
    n = 9
    for k in range(7):
        z0 = 0.10 + k * 0.125; z1 = z0 + 0.24; rad = 0.235 * (1 - k / 7.6) * r.uniform(.85, 1.1)
        b = len(V)
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * (k % 2)) / n
            q = rad * r.uniform(0.62, 1.15)
            V.append((q * math.cos(a), q * math.sin(a), z0 + r.uniform(-.03, .02)))
        V.append((0, 0, z1))
        for i in range(n):
            F.append((b + i, b + (i + 1) % n, b + n))
    b = len(V)
    for i in range(5):
        a = 2 * math.pi * i / 5
        V += [(0.02 * math.cos(a), 0.02 * math.sin(a), 0), (0.012 * math.cos(a), 0.012 * math.sin(a), 0.3)]
    for i in range(5):
        F.append((b + 2 * i, b + 2 * ((i + 1) % 5), b + 2 * ((i + 1) % 5) + 1, b + 2 * i + 1))
    me = bpy.data.meshes.new('tree%d' % seed); me.from_pydata(V, [], F); me.update()
    return me


def grass_mesh(seed):
    r = np.random.default_rng(seed)
    V, F = [], []
    for i in range(26):
        a = r.uniform(0, 6.28); x, y = r.normal(0, .16, 2); h = r.uniform(.25, .7); l = r.uniform(.1, .35)
        dx, dy = math.cos(a), math.sin(a); b = len(V)
        V += [(x - dy * .012, y + dx * .012, 0), (x + dy * .012, y - dx * .012, 0), (x + dx * l * .4, y + dy * l * .4, h * .65), (x + dx * l, y + dy * l, h)]
        F += [(b, b + 1, b + 2), (b + 1, b + 3, b + 2)]
    me = bpy.data.meshes.new('grass%d' % seed); me.from_pydata(V, [], F); me.update()
    return me


def boulder_mesh(seed):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    me = bpy.data.meshes.new('b%d' % seed); bm.to_mesh(me); bm.free()
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    n = fbm3(v * 1.3 + seed * 7.1, 4, seed, True)[:, None]
    v = v * (0.8 + 0.4 * n) * np.array([1.2, 1, .75])
    me.vertices.foreach_set('co', v.ravel()); me.update()
    for p in me.polygons: p.use_smooth = True
    return me


def scatter(meshes, pts, scales, mat, col):
    for me in meshes:
        me.materials.clear(); me.materials.append(mat)
    for i, (p, s) in enumerate(zip(pts, scales)):
        o = bpy.data.objects.new('i', meshes[i % len(meshes)])
        o.location = p; o.scale = (s, s, s * rng.uniform(.85, 1.2)); o.rotation_euler = (rng.normal(0, .04), rng.normal(0, .04), rng.uniform(0, 6.28))
        col.objects.link(o)


# ------------------------------------------------------------------ the faces
def face_frame(F, bvh):
    """the point on the mountain a face sits at, its scale (m per head unit) and its axes in the world"""
    foot = (F['px'][0] + F.get('fx', 0), F['px'][1] + F['size'] * F.get('foot', 0.45))
    qs = [bvh.ray_cast(Vector(CAM), Vector(ray(foot[0] + dx * F['size'], foot[1] + dy * F['size'])))[0] for dx in (-.4, -.2, 0, .2, .4) for dy in (0, -.2, -.4)]
    q = min((np.array(h) for h in qs if h is not None), key=lambda h: h[1])
    d = ray(*F['px'])
    p = CAM + d * (q[1] / d[1])
    dist = p[1]
    scale = F['size'] / FPX * dist / 0.98
    yw, pt, rl = (math.radians(F[k]) for k in ('yaw', 'pitch', 'roll'))
    Rz = Matrix.Rotation(yw, 3, 'Z'); Rx = Matrix.Rotation(-pt, 3, 'X'); Ry = Matrix.Rotation(rl, 3, 'Y')
    R = np.array(Ry @ Rx @ Rz @ Matrix.Identity(3)) if False else np.array(Ry @ Rz @ Rx)
    return p, scale, R


def face_verts(F, base, state):
    """state: dict(jaw 0..1, clear 0..1). Head units, the middle of the face at the origin."""
    H0 = base
    j = state['jaw']
    v = HD.pose(H0, jaw=F['jaw'] * j, purse=F['purse'] * min(1, j), wide=F['mw'] * j, part=F['mp'] * j)
    v = v * np.array([F['wide'], 1.0, F['long']])
    n0 = H0['n0']
    # features stand out more than in life, as cut stone does
    soft = v.copy()
    A, B = H0['ea'], H0['eb']
    for _ in range(14):
        acc = np.zeros_like(soft); cnt = np.zeros(len(soft))
        np.add.at(acc, A, soft[B]); np.add.at(acc, B, soft[A]); np.add.at(cnt, A, 1); np.add.at(cnt, B, 1)
        soft = soft * 0.4 + 0.6 * acc / np.maximum(cnt, 1)[:, None]
    c = state['clear']
    sharp = 0.30 + 1.15 * c
    # the ears go first, then everything but the mouth
    ear = sm(0.30, 0.40, np.abs(v[:, 0])) * (1 - c)
    mouth = np.exp(-((v[:, 0] / 0.31) ** 4 + ((v[:, 2] - H0['mouth'] + 0.08 * state['jaw']) / 0.23) ** 4)) * (v[:, 1] < -0.1) * state['mouth']
    g = (sharp + 1.1 * mouth * (1 - c)) * (1 - 0.95 * ear)
    v = soft + (v - soft) * g[:, None]
    v[:, 0] *= 1 - 0.16 * ear
    # the brow
    zb = H0['nose'] + 0.235
    brow = np.exp(-((v[:, 2] - zb * F['long']) / 0.055) ** 2) * np.exp(-(v[:, 0] / 0.30) ** 4) * (v[:, 1] < -0.08)
    v[:, 1] -= 0.026 * (F['brow'] - 0.6) * brow
    # rock: noise in space (the same in every state, only more or less of it)
    q = v * 3.1 + F['seed']
    amp = 1 - c
    nrm = H0['nrm']
    big = fbm3(q, 5, F['seed'], True) - 0.10
    chunk = fbm3(v * np.array([7., 7., 4.5]) + F['seed'] * 1.7, 4, F['seed'] + 9, True)
    fine = fbm3(v * 22 + F['seed'], 3, F['seed'] + 20)
    hide = amp * (1 - 0.93 * mouth)
    lump = fbm3(v * 2.2 + F['seed'] * 3.3, 3, F['seed'] + 50)
    d = (0.10 * big + 0.055 * chunk) * (0.09 + 0.91 * hide) + 0.17 * lump * hide + 0.010 * fine * (0.55 + 0.45 * amp)
    # a worn half: what was the face's edge is only rock
    edge = sm(0.30, 0.52, np.abs(v[:, 0])) + sm(-0.30, -0.05, v[:, 2]) + sm(-0.95, -1.15, v[:, 2])
    d += (0.10 * fbm3(v * 4.3 + 3 + F['seed'], 4, 40, True)) * np.clip(edge, 0, 1)
    v = v + nrm * d[:, None]
    # and it is not quite the shape of a head
    chin = np.exp(-((v[:, 0] / 0.34) ** 2 + ((v[:, 2] + 0.98) / 0.16) ** 2)) * amp
    v = v + nrm * (0.09 * chin * fbm3(v * 5 + F['seed'], 3, 61))[:, None]
    warp = np.stack([fbm3(v * 1.6 + k * 9.1 + F['seed'], 3, 70 + k) for k in range(3)], 1)
    v = v + warp * np.array([0.13, 0.05, 0.11]) * hide[:, None]
    v = v - np.array([0, -0.22, -0.62 * F['long']])
    return v


def face_shape(F, base, state):
    """asleep everywhere but the mouth, or awake"""
    if state['clear'] >= 1 or state['mouth'] <= 0:
        return face_verts(F, base, dict(jaw=state['jaw'], mouth=0.0, clear=state['clear']))
    rest = face_verts(F, base, dict(jaw=0.0, mouth=0.0, clear=0.0))
    awake = face_verts(F, base, dict(jaw=state['jaw'], mouth=0.0, clear=1.0))
    t = base['v']
    M = np.exp(-((t[:, 0] / 0.27) ** 4 + ((t[:, 2] - base['mouth'] + 0.05) / 0.24) ** 4)) * (t[:, 1] < 0.3)
    M = sm(0.15, 0.7, M)[:, None] * state['mouth']
    return rest * (1 - M) + awake * M


def prepare_head():
    H0 = HD.prepare(HD.load(2))
    # finer, so the rock has something to sit on
    n0 = H0['n0']
    f = H0['f']
    keep = H0['v'][:, 2] > -1.22
    f = [p for p in f if all(keep[i] for i in p)]
    H0['f'] = f
    e = set()
    for p in f:
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            e.add((min(a, b), max(a, b)))
    e = np.array(sorted(e)); H0['ea'], H0['eb'] = e[:, 0], e[:, 1]
    v = H0['v']; nr = np.zeros_like(v)
    for p in f:
        n = np.cross(v[p[1]] - v[p[0]], v[p[2]] - v[p[0]])
        for i in p: nr[i] += n
    H0['nrm'] = nr / np.maximum(np.linalg.norm(nr, axis=1), 1e-9)[:, None]
    return H0


def build_face(F, base, frame, state, mat):
    p, s, R = frame
    v = face_shape(F, base, state)
    w = v @ R.T * s + p + np.array([0, 1, 0]) * F['sink'] * s
    o = HD.make('face_' + F['key'], w, base['f'])
    o.data.materials.append(mat)
    at = o.data.attributes.new('cav', 'FLOAT', 'POINT'); at.data.foreach_set('value', base['cav'] * state['jaw'])
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
    return o


def build_cover(F, base, frame, mat, name='face_cover'):
    p, s, R = frame
    r = np.random.default_rng(F['seed'] + 100)
    spots = [(-.21, .24), (.21, .22), (.0, .15), (.02, .42)]
    for i, (x, z) in enumerate(spots):
        size = r.uniform(0.115, 0.165)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
        me = bpy.data.meshes.new('cover'); bm.to_mesh(me); bm.free()
        v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
        v = v * np.array([r.uniform(.9, 1.6), .7, r.uniform(.7, 1.3)]) * (0.92 + 0.40 * fbm3(v * 1.1 + i * 5.3 + F['seed'], 3, i) + 0.12 * fbm3(v * np.array([2.4, 2.4, 1.2]), 3, 7, True))[:, None]
        c = np.array([x + r.normal(0, .03), -0.10 + 0.30 * x * x + r.normal(0, .02), z + r.normal(0, .03)])
        w = (v * size + c) @ R.T * s + p + np.array([0, 1, 0]) * F['sink'] * s
        me.vertices.foreach_set('co', w.ravel()); me.update()
        for q in me.polygons: q.use_smooth = True
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        me.materials.append(mat)


def build_crags(F, frame, mat):
    """the rock it belongs to: lumps round and behind it, reaching back into the mountain"""
    p, s, R = frame
    r = np.random.default_rng(F['seed'])
    for i in range(16):
        a = r.uniform(-0.5, math.pi + 0.5) if i < 11 else r.uniform(math.pi, 2 * math.pi)
        rad = r.uniform(0.44, 0.86)
        off = np.array([math.cos(a) * rad, r.uniform(0.28, 0.75), math.sin(a) * rad * 1.15])
        if i < 4:
            off = np.array([r.uniform(-.45, .45), r.uniform(0.55, 1.3), r.uniform(-.6, .75)])
        size = r.uniform(0.28, 0.5) * (1.25 if i < 4 else 1.0)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1)
        me = bpy.data.meshes.new('crag'); bm.to_mesh(me); bm.free()
        v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
        n = v.copy()
        v = v * np.array([r.uniform(.75, 1.15), r.uniform(.8, 1.2), r.uniform(.9, 1.6)])
        k = (v * size + off)
        v = v + n * (0.34 * fbm3(k * 2.1 + F['seed'], 4, F['seed']) + 0.20 * fbm3(k * np.array([4., 4., 2.0]), 4, 7, True) + 0.05 * fbm3(k * 14, 3, 8))[:, None]
        # never in front of the face itself
        u = v * size + off
        inside = sm(1.2, 0.7, np.hypot(u[:, 0] / 0.60, (u[:, 2] + 0.02) / 0.68) + 0.35 * fbm3(u * 2.6 + F['seed'], 3, 91))
        u[:, 1] += inside * np.maximum(0, 0.30 + 0.28 * fbm3(u * 3.1, 4, 92, True) - u[:, 1])
        v = (u - off) / size
        w = (v * size + off) * s + p + np.array([0, 1, 0]) * F['sink'] * s
        me.vertices.foreach_set('co', w.ravel()); me.update()
        for q in me.polygons: q.use_smooth = True
        o = bpy.data.objects.new('crag_' + F['key'], me); bpy.context.scene.collection.objects.link(o)
        me.materials.append(mat)


# ------------------------------------------------------------------ the human
def human(mat):
    """someone standing, in a long robe"""
    with bpy.data.libraries.load(HD.LIB) as (a, b):
        b.objects = ['GEO-body_male_realistic']
    o = b.objects[0]
    bpy.context.scene.collection.objects.link(o)
    for m in o.modifiers:
        if m.type == 'MULTIRES': m.levels = m.render_levels = min(1, m.total_levels)
    bpy.context.view_layer.update()
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh()
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    f = [tuple(p.vertices) for p in me.polygons]; ev.to_mesh_clear(); bpy.data.objects.remove(o)
    v = v - [(v[:, 0].min() + v[:, 0].max()) / 2, np.median(v[:, 1]), v[:, 2].min()]
    v *= 1.0 / v[:, 2].max()
    for sg in (1, -1): # arms down
        sh = np.array([0.105 * sg, 0, 0.805]); k = sm(0.095, 0.15, v[:, 0] * sg) * (v[:, 2] > 0.4)
        hand = v[np.argmax(v[:, 0] * sg)]
        ang = math.atan2(hand[2] - sh[2], (hand[0] - sh[0]) * sg); rot = (-math.radians(79) - ang) * k * sg
        q = v - sh
        v = sh + np.stack([q[:, 0] * np.cos(rot) - q[:, 2] * np.sin(rot), q[:, 1], q[:, 0] * np.sin(rot) + q[:, 2] * np.cos(rot)], 1)
    f = [p for p in f if not (max(v[i][2] for i in p) < 0.52 and min(abs(v[i][0]) for i in p) < 0.125)]
    n0 = len(v)
    n = 72; V = v.tolist(); F = list(f)
    prof = [(0.012, 0.128), (0.05, 0.124), (0.2, 0.112), (0.36, 0.104), (0.48, 0.100), (0.58, 0.093), (0.66, 0.098), (0.74, 0.108), (0.80, 0.104), (0.835, 0.074), (0.855, 0.042)]
    for z, q in prof:
        for i in range(n):
            a = 2 * math.pi * i / n
            fold = 1 + (0.11 * math.sin(a * 6 + z * 4) + 0.06 * math.sin(a * 11 + 1 + z * 6)) * max(0, 0.72 - z)
            V.append((q * fold * math.cos(a) * 1.12, q * fold * math.sin(a) * 0.80, z))
    for k in range(len(prof) - 1):
        for i in range(n):
            F.append((n0 + k * n + i, n0 + k * n + (i + 1) % n, n0 + (k + 1) * n + (i + 1) % n, n0 + (k + 1) * n + i))
    h = HD.make('human', np.array(V), F)
    h.data.materials.append(mat)
    skin = plain_material('skin', (0.30, 0.17, 0.11)); h.data.materials.append(skin)
    for p in h.data.polygons:
        if p.index < len(f): p.material_index = 1 if min(V[i][2] for i in p.vertices) > 0.845 or max(V[i][2] for i in p.vertices) < 0.47 else 0
    return h


# ------------------------------------------------------------------ everything
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    HD.gpu()
    s = bpy.context.scene
    rock = rock_material()
    # near ground finely, the massif finely, the rest coarsely
    massif, mv, mf = grid_mesh('massif', np.arange(-820, 820.1, 1.5), np.arange(860, 1700.1, 1.7))
    near, _, _ = grid_mesh('near', np.arange(-420, 420.1, 1.0), np.concatenate([np.arange(20, 200, 0.6), np.arange(200, 860.1, 2.0)]))
    ls, _, _ = grid_mesh('sideL', np.arange(-3600, -819, 9), np.arange(60, 1700.1, 9))
    rs, _, _ = grid_mesh('sideR', np.arange(820, 3600.1, 9), np.arange(60, 1700.1, 9))
    nl, _, _ = grid_mesh('nearL', np.arange(-820, -419, 4), np.arange(20, 861, 4))
    nr, _, _ = grid_mesh('nearR', np.arange(420, 821, 4), np.arange(20, 861, 4))
    far, _, _ = grid_mesh('far', np.arange(-5200, 5200.1, 16), np.arange(1700, 6500.1, 16))
    for o in (massif, near, ls, rs, nl, nr, far):
        o.data.materials.append(rock)
    bvh = BVHTree.FromPolygons(mv.tolist(), mf.tolist())
    base = prepare_head()
    frames = [face_frame(F, bvh) for F in FACES]
    for F, fr in zip(FACES, frames):
        build_crags(F, fr, rock)
    # rock just like it, with nothing in it
    for i, (x, y, size) in enumerate(DECOYS):
        F = dict(key='d%d' % i, px=(x, y), size=size, yaw=rng.uniform(-60, 60), pitch=rng.uniform(-10, 30), roll=rng.uniform(-70, 70), sink=0.05, seed=200 + i * 7, foot=0.4)
        fr = face_frame(F, bvh)
        build_crags(F, fr, rock); build_cover(F, base, fr, rock, 'decoy')
    # vegetation
    col = bpy.data.collections.new('veg'); s.collection.children.link(col)
    trees = [tree_mesh(i) for i in range(5)]
    tmat = plain_material('tree', (0.030, 0.044, 0.020))
    N = 60000
    x = rng.uniform(-900, 900, N); y = rng.uniform(420, 1500, N); z = height(x, y)
    e = 3.0
    slope = np.hypot(height(x + e, y) - z, height(x, y + e) - z) / e
    dens = 0.5 + 0.9 * fbm2(x / 95, y / 95, 4, 200)
    ok = (slope < 0.62) & (z < 150 + 40 * fbm2(x / 100, y / 100, 3, 210)) & (rng.uniform(0, 1, N) < np.clip(dens, 0, 1) * np.clip(1.15 - z / 190, 0.05, 1) * 0.6) & (z > 1.5)
    # leave the faces their light
    for F, (p, sc, R) in zip(FACES, frames):
        ok &= ~((np.abs(x - p[0]) < sc * 0.5) & (np.abs(y - p[1]) < sc * 1.1))
    pts = np.stack([x, y, z - 0.4], 1)[ok]
    print('TREES', len(pts))
    scatter(trees, pts, rng.uniform(8, 17, len(pts)), tmat, col)
    N = 26000
    x = rng.uniform(-60, 60, N); y = 22 + 150 * rng.uniform(0, 1, N) ** 1.7; z = height(x, y)
    ok = rng.uniform(0, 1, N) < 0.35 + 0.9 * fbm2(x / 14, y / 14, 3, 300)
    pts = np.stack([x, y, z], 1)[ok & (np.abs(x) < y * 0.52)]
    scatter([grass_mesh(i) for i in range(6)], pts, rng.uniform(0.35, 0.95, len(pts)), plain_material('grass', (0.17, 0.14, 0.06)), col)
    N = 220
    x = rng.uniform(-700, 700, N); y = rng.uniform(120, 1150, N); z = height(x, y)
    scatter([boulder_mesh(i) for i in range(5)], np.stack([x, y, z - .2], 1), rng.uniform(.4, 1.6, N) * (1 + y / 260), rock, col)
    hm = human(plain_material('cloth', (0.20, 0.075, 0.045)))
    hm.location = (0, 96, height(np.array([0.0]), np.array([96.0]))[0] - 0.04); hm.scale = (4.6,) * 3; hm.rotation_euler = (0, 0, math.radians(38))
    # camera: level, the horizon on its row
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); s.collection.objects.link(cam); s.camera = cam
    cam.location = CAM; cam.rotation_euler = (math.pi / 2, 0, 0)
    cd.sensor_width = 36; cd.lens = FPX / W * 36; cd.clip_end = 20000; cd.shift_y = (HZ - H / 2) / W
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    wd = bpy.data.worlds.new('w'); wd.use_nodes = True; s.world = wd
    sun = bpy.data.lights.new('sun', 'SUN'); so = bpy.data.objects.new('sun', sun); s.collection.objects.link(so)
    s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 2
    return dict(rock=rock, base=base, frames=frames, sun=so)


def set_faces(S, state):
    for o in [o for o in bpy.data.objects if o.name.startswith('face_')]:
        me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    for F, fr in zip(FACES, S['frames']):
        build_face(F, S['base'], fr, state, S['rock'])
        if state['clear'] < 0.5: build_cover(F, S['base'], fr, S['rock'])


def set_light(S, theta=None, sky=0.0, strength=3.2):
    """theta: degrees clockwise from the top of the sky; the sun stands a little before the mountain"""
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = sky
    S['sun'].hide_render = theta is None
    if theta is not None:
        a = math.radians(theta)
        to = Vector((math.sin(a), -0.62, max(0.035, math.cos(a)))).normalized()
        S['sun'].rotation_euler = (-to).to_track_quat('-Z', 'Y').to_euler()
        S['sun'].data.energy = strength; S['sun'].data.angle = math.radians(2.5)


# asleep; the mouth stirring; the mouth open in the rock; the face clear
STATES = {'A': dict(jaw=0.0, mouth=0.0, clear=0.0), 'B': dict(jaw=0.45, mouth=0.8, clear=0.0), 'C': dict(jaw=1.1, mouth=1.0, clear=0.0), 'D': dict(jaw=1.0, mouth=1.0, clear=1.0)}
DECOYS = [(560, 342, 104), (655, 474, 92), (1030, 520, 84), (1452, 342, 110), (1545, 478, 96), (430, 486, 88), (1035, 250, 78), (712, 352, 84), (1405, 585, 80), (575, 566, 76), (1178, 610, 74)]

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['preview']
    s = None
    S = build()
    s = bpy.context.scene
    if args[0] == 'preview':
        st = args[1] if len(args) > 1 else 'A'
        th = float(args[2]) if len(args) > 2 else -45
        set_faces(S, STATES[st]); set_light(S, th, sky=0.55)
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.62, .76, 1, 1)
        s.cycles.samples = 48
        s.render.filepath = os.path.join(OUT, 'preview_%s.png' % st)
        bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ baking: every place of the sun, one grey picture each
ANGLES = [-90 + 7.5 * i for i in range(25)]
REGION = (640, 190, 1424, 700)        # the part where the faces are, left top right bottom


def bake():
    s = bpy.context.scene
    s.render.use_persistent_data = True
    s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_depth = '16'
    s.cycles.samples = 72
    d = os.path.join(OUT, 'bake'); os.makedirs(d, exist_ok=True)
    def shot(name, region):
        s.render.use_border = s.render.use_crop_to_border = region
        s.render.resolution_percentage = 200 if region else 100
        if region:
            x0, y0, x1, y1 = REGION
            s.render.border_min_x, s.render.border_max_x = x0 / W, x1 / W
            s.render.border_min_y, s.render.border_max_y = 1 - y1 / H, 1 - y0 / H
        s.render.image_settings.color_mode = 'RGB' if region else 'RGBA'
        s.render.filepath = os.path.join(d, name + '.png')
        bpy.ops.render.render(write_still=True)
    for st in 'ABCD':
        set_faces(S, STATES[st])
        for i, th in enumerate(ANGLES + [None]):
            set_light(S, th, 0.8 if th is None else 0.0, 2.6); n = 'sky' if th is None else '%02d' % i
            if st == 'A': shot('L_' + n, False)
            shot('%s_%s' % (st, n), True)
        print('BAKED', st, flush=True)
    # how far away everything is, for the haze
    set_faces(S, STATES['A'])
    m = bpy.data.materials.new('depth'); t, N, L = nodes(m)
    o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); c = N.new('ShaderNodeCameraData'); q = N.new('ShaderNodeMath')
    q.operation = 'DIVIDE'; q.inputs[1].default_value = 6000
    L.new(c.outputs['View Distance'], q.inputs[0]); L.new(q.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0])
    bpy.context.view_layer.material_override = m
    set_light(S, None, 0.0); s.cycles.samples = 16; s.cycles.use_denoising = False
    shot('depth', False)


if __name__ == '__main__' and args[0] == 'bake':
    bake()


def plate():
    """the knoll without the human, under the sun at the top and under the sky; and where the human was"""
    s = bpy.context.scene
    s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'; s.render.image_settings.color_mode = 'RGB'
    s.cycles.samples = 160; s.render.use_border = s.render.use_crop_to_border = True; s.render.resolution_percentage = 200
    x0, y0, x1, y1 = PLATE
    s.render.border_min_x, s.render.border_max_x = x0 / W, x1 / W
    s.render.border_min_y, s.render.border_max_y = 1 - y1 / H, 1 - y0 / H
    d = os.path.join(OUT, 'bake')
    set_faces(S, STATES['A'])
    hm = bpy.data.objects['human']
    for hide in (False, True):
        hm.hide_render = hide
        for n, th in (('12', ANGLES[12]), ('sky', None)):
            set_light(S, th, 0.8 if th is None else 0.0, 2.6)
            s.render.filepath = os.path.join(d, 'P%d_%s.png' % (int(hide), n)); bpy.ops.render.render(write_still=True)


PLATE = (944, 640, 1104, 840)
if __name__ == '__main__' and args[0] == 'plate':
    plate()
