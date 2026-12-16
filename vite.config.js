// The page lives in prototype/ for now; the game's code and the vendored engine are in src/.
export default {
  worker: { format: "es" },
  build: { target: "esnext", rollupOptions: { input: "prototype/intro.html" } },
};
