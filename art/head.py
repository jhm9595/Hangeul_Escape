"""A human head (Blender Studio's human base meshes, CC0) as a plain array mesh, with a jaw that opens
and lips that purse. Used by scene.py; run alone it renders a test sheet."""
import bpy, math, heapq, sys
import numpy as np
from mathutils import Vector

LIB = r'C:\secjob\tools\humans\human-base-meshes-bundle-v1.4.1\human_base_meshes_bundle.blend'
NAME = 'GEO-head_animation_realistic'


def load(levels=2):
    """-> dict: verts (n,3) in head units (head height about 1, face to -Y), faces, jaw weight, and helpers."""
    with bpy.data.libraries.load(LIB) as (a, b):
        b.objects = [o for o in a.objects if o.startswith(NAME)]
    obs = {o.name: o for o in b.objects if o}
    head = obs[NAME]
    for o in obs.values():
        if not o.users_collection:
            bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    for m in head.modifiers:
        if m.type == 'MULTIRES':
            m.levels = m.render_levels = min(levels, m.total_levels)
    dg = bpy.context.evaluated_depsgraph_get()

    def grab(o):
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        mw = np.array(o.matrix_world)
        v = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', v)
        v = v.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]
        f = [tuple(p.vertices) for p in me.polygons]
        ev.to_mesh_clear()
        return v, f
    hv, hf = grab(head)
    eyes = [grab(o) for n, o in obs.items() if 'sclera' in n]
    for o in obs.values():
        bpy.data.objects.remove(o)
    n0 = len(hv)
    V, F = [hv], list(hf)
    off = n0
    for v, f in eyes:
        V.append(v)
        F += [tuple(i + off for i in p) for p in f]
        off += len(v)
    V = np.concatenate(V)
    # normalise: x centred, head (not bust) about one unit tall
    x0 = (hv[:, 0].min() + hv[:, 0].max()) / 2
    V[:, 0] -= x0
    z1 = hv[:, 2].max()
    front = hv[np.abs(hv[:, 0] - x0) < 0.012]
    k = 1 / 0.235
    V[:, 2] -= z1
    ycent = np.median(hv[hv[:, 2] > z1 - 0.1][:, 1])
    V[:, 1] -= ycent
    V *= k
    return {'v': V, 'f': F, 'n0': n0}


def adjacency(f, n):
    adj = [set() for _ in range(n)]
    for p in f:
        m = len(p)
        for i in range(m):
            a, b = p[i], p[(i + 1) % m]
            if a < n and b < n:
                adj[a].add(b)
                adj[b].add(a)
    return adj


def geodesic(v, adj, src):
    d = np.full(len(adj), np.inf)
    h = []
    for s in src:
        d[s] = 0
        heapq.heappush(h, (0.0, s))
    while h:
        q, i = heapq.heappop(h)
        if q > d[i]:
            continue
        for j in adj[i]:
            c = q + float(np.linalg.norm(v[i] - v[j]))
            if c < d[j]:
                d[j] = c
                heapq.heappush(h, (c, j))
    return d


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def landmarks(H):
    """along the middle of the face, from the profile"""
    v = H['v'][:H['n0']]
    mid = v[np.abs(v[:, 0]) < 0.02]
    mid = mid[mid[:, 1] < -0.1]
    zs = np.linspace(-1.15, -0.2, 190)
    prof = np.array([mid[np.abs(mid[:, 2] - z) < 0.012][:, 1].min() if (np.abs(mid[:, 2] - z) < 0.012).any() else np.nan for z in zs])
    nose = zs[np.nanargmin(prof)]
    return {'zs': zs, 'prof': prof, 'nose': nose}


def prepare(H):
    L = landmarks(H)
    zs, prof, nose = L['zs'], L['prof'], L['nose']
    below = (zs < nose - 0.10) & (zs > nose - 0.48)
    z, p = zs[below][::-1], prof[below][::-1]  # downwards
    # the mouth is the deepest notch between the two lips
    best, zm = -1, None
    for i in range(4, len(z) - 4):
        up, dn = np.nanmin(p[max(0, i - 14):i]), np.nanmin(p[i + 1:i + 15])
        notch = p[i] - max(up, dn)
        if notch > best and z[i] > nose - 0.33:
            best, zm = notch, z[i]
    H['mouth'], H['nose'] = zm, nose
    v = H['v'][:H['n0']]
    adj = adjacency(H['f'], H['n0'])
    def pick(zt):
        c = np.abs(v[:, 0]) * 2 + np.abs(v[:, 2] - zt) + (v[:, 1] - v[:, 1].min()) * 0.3
        return int(np.argmin(c))
    up, lo = pick(zm + 0.07), pick(zm - 0.10)
    du, dl = geodesic(v, adj, [up]), geodesic(v, adj, [lo])
    r = du / (du + dl + 1e-9)
    w = sm(0.42, 0.58, r)
    # only the jaw: not above the cheek line, fading into the neck and towards the ear
    hinge = np.array([0, 0.02, zm + 0.16])
    w *= sm(0.28, -0.10, v[:, 1])
    far = sm(zm - 0.62, zm - 0.40, v[:, 2])
    w *= far
    H['w'] = np.concatenate([w, np.zeros(len(H['v']) - H['n0'])])
    H['hinge'] = hinge
    rr = np.concatenate([r, np.full(len(H['v']) - H['n0'], 0.5)])
    H['r'] = rr
    # the inside of the mouth: what the closed face hides from in front
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons(v.tolist(), [p for p in H['f'] if max(p) < H['n0']])
    cav = np.zeros(len(H['v']))
    for i in np.nonzero((np.abs(v[:, 0]) < 0.20) & (np.abs(v[:, 2] - zm) < 0.16) & (v[:, 1] < 0.35))[0]:
        hit = bvh.ray_cast(Vector(v[i] - np.array([0, 0.004, 0])), Vector((0, -1, 0)))
        if hit[0] is not None and hit[3] > 0.012:
            cav[i] = min(1.0, hit[3] / 0.05)
    H['cav'] = cav
    return H


def pose(H, jaw=0.0, purse=0.0, wide=0.0, part=0.0):
    """jaw: degrees; purse: 0..1 lips drawn together and out; wide: corners apart; part: the lips
    themselves parted, in head units, rounder the more they are pursed"""
    v = H['v'].copy()
    w = H['w'][:, None]
    a = math.radians(jaw)
    q = v - H['hinge']
    rot = q.copy()
    rot[:, 1] = q[:, 1] * math.cos(a) - q[:, 2] * math.sin(a)
    rot[:, 2] = q[:, 1] * math.sin(a) + q[:, 2] * math.cos(a)
    v = v * (1 - w) + (rot + H['hinge']) * w
    zc = H['mouth'] - 0.13 * math.sin(a)
    tall = 0.075 + 0.16 * math.sin(a)
    under_nose = sm(H['nose'] - 0.02, H['nose'] - 0.08, v[:, 2])
    front = sm(0.06, -0.06, v[:, 1])
    lips = under_nose * front * np.exp(-((v[:, 0] / 0.20) ** 4 + ((v[:, 2] - zc) / (tall + 0.02)) ** 4))
    around = under_nose * front * np.exp(-((v[:, 0] / 0.22) ** 2 + ((v[:, 2] - zc) / (tall + 0.07)) ** 2))
    # the lips part: above goes up, below goes down, most in the middle
    if part:
        side = np.clip((H['r'] - 0.5) * 12, -1, 1)          # -1 above, 1 below
        wm = 0.135 * (1 - 0.42 * purse + 0.2 * wide)
        bow = np.sqrt(np.clip(1 - (v[:, 0] / (wm * 1.25)) ** 2, 0, 1))
        v[:, 2] -= part * side * bow * lips * np.where(side < 0, 0.62, 1.0)
    v[:, 0] *= 1 - 0.50 * purse * around + 0.24 * wide * around
    v[:, 1] -= 0.085 * purse * lips
    # drawn-in cheeks beside pursed lips
    ck = np.exp(-(((np.abs(v[:, 0]) - 0.24) / 0.09) ** 2 + ((v[:, 2] - zc) / 0.14) ** 2)) * front
    v[:, 1] += 0.035 * purse * ck
    return v


def make(name, v, f):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], f)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    for p in me.polygons:
        p.use_smooth = True
    return o


def gpu():
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'
    p.get_devices()
    for d in p.devices:
        d.use = d.type == 'OPTIX'
    s.cycles.device = 'GPU'


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gpu()
    H = prepare(load(2))
    print('HEAD', H['v'].min(0), H['v'].max(0), 'nose', H['nose'], 'mouth', H['mouth'], len(H['v']))
    s = bpy.context.scene
    V4 = [dict(jaw=9, purse=0.9, part=0.045), dict(jaw=30, wide=0.35, part=0.02), dict(jaw=3, purse=1.0, part=0.018), dict(jaw=17, purse=0.28, part=0.02)]
    for i, (kw, rz) in enumerate([(k, 0) for k in V4] + [(k, -55) for k in V4]):
        o = make('h%d' % i, pose(H, **kw), H['f'])
        o.location = (i * 1.35, 0, 0)
        o.rotation_euler = (0, 0, math.radians(rz))
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 10.9
    c = bpy.data.objects.new('c', cam); s.collection.objects.link(c); c.location = (4.7, -8, -0.55); c.rotation_euler = (math.pi / 2, 0, 0); s.camera = c
    l = bpy.data.lights.new('l', 'SUN'); l.energy = 4; lo = bpy.data.objects.new('l', l); lo.rotation_euler = (0.9, 0.2, -0.6); s.collection.objects.link(lo)
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .4, .5, 1); s.world = w
    s.render.resolution_x, s.render.resolution_y = 1960, 300
    s.cycles.samples = 32; s.render.filepath = r'C:\secjob\Hanguel_Escape\art\out\heads.png'
    bpy.ops.render.render(write_still=True)
