# Where this comes from

`engine/` and `src/chimera/` are taken from chimera-vocal-synth, MIT licensed (see `engine/LICENSE`).

- Source: https://github.com/jamesondh/chimera-vocal-synth
- Commit: 1061b9872ef02d9d1be41ee0794a6487559ceb20
- Taken: `crates/chimera`, `crates/chimera-wasm` (without tests and examples), and from `src/`: `wasm/`, `worklet/`,
  `ui/{analysis,body,colors,creatureVisuals}.ts`, `ui/render/{anatomy,geom,vector,profile,readouts,expression}.ts`

## Our changes

- `engine/Cargo.toml`: only the two crates above are workspace members.
- `src/chimera/ui/render/anatomy.ts`: see the comments marked `GAME`.
  - `draw` takes `game` (tongue colour; hides skull interior, handles and readouts), `resize` takes a frame to show.

The postures of our three marks are set in `src/game/chimera.ts`, not in the engine.
