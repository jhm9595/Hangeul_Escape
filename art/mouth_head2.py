"""The head in four lip poses as raw floats for prototype/mouth2.html."""
import sys, json, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
import head
H = head.prepare(head.load(2))
P = [dict(purse=0.32), dict(jaw=4, part=0.062, wide=0.35), dict(jaw=27, part=0.045)]
base = head.pose(H, **P[0])
tri = []
for p in H['f']:
    for i in range(1, len(p) - 1):
        tri.append((p[0], p[i], p[i + 1]))
tri = np.array(tri, np.uint32)
out = r'C:\secjob\Hanguel_Escape\prototype\mouth'
V = [head.pose(H, **k).astype(np.float32) for k in P]
with open(out + r'\head2.bin', 'wb') as f:
    for v in V: f.write(v.tobytes())
    f.write(H['cav'].astype(np.float32).tobytes()); f.write(H['r'].astype(np.float32).tobytes()); f.write(tri.tobytes())
mid = H['v'][:H['n0']]; m = mid[np.abs(mid[:, 0]) < 0.02]
json.dump({'n': len(base), 'n0': H['n0'], 'tris': len(tri), 'mouth': float(H['mouth']), 'nose': float(H['nose']), 'hinge': H['hinge'].tolist()}, open(out + r'\head2.json', 'w'))
print('HEAD', len(base), len(tri), H['mouth'], H['nose'], base.min(0), base.max(0), 'cav>.9', (H['cav'] > .9).sum())
f = m[(np.abs(m[:, 2] - H['mouth']) < 0.02)]
print('mouth front y', np.sort(f[:, 1])[:12], 'all', np.sort(f[:, 1])[-5:])
