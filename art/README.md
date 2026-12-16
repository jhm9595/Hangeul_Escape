# The first chapter's landscape

Made with Blender 4.5 LTS (not in the repository) from code only.

- `scene.py`: terrain, rocks, trees, the human, the four faces; `blender -b -P scene.py -- preview A 60` or `-- bake`
- `head.py`: a head from Blender Studio's Human Base Meshes bundle 1.4.1 (CC0), with a jaw that opens
- `pack.py`: turns `out/bake` into `prototype/land/` (plain Python: numpy, opencv, Pillow)

Each face has four states: A asleep, B the mouth stirring, C open in the rock, D awake. Every state is lit from 25 places
of the sun (7.5 degrees apart) and by the sky; the game mixes them.
- `voices.mjs`: the mountain's four held voices (then ffmpeg to `prototype/land/v*.m4a`); `pack_birth.py`: plates and face pictures for the birth

Order: `scene.py -- bake`, `scene.py -- plate`, `pack.py`, `pack_birth.py`, `voices.mjs`.
